-- Schéma Supabase du sujet 2 : réservations, rôles et règles métier.
-- À exécuter dans Supabase > SQL Editor (ou via la CLI : supabase db push). Rejouable : tout est « if not exists » / « create or replace ».
-- Les règles qui doivent être garanties même en cas de requêtes simultanées sont portées par la base (contraintes, triggers, verrous) ;
-- les règles « métier » (quota, délai d'annulation, droits) sont aussi vérifiées côté code (server/) et testées.
-- Rôles « façon Discord » (ticket T-14) : chaque personne a UN rôle ; un rôle porte une liste de permissions ;
-- le code et la RLS testent une PERMISSION (a_permission), jamais un nom de rôle.
-- Documentation lisible pour le front : doc-public/base-de-donnees.md.

create extension if not exists btree_gist;  -- nécessaire pour la contrainte d'exclusion (égalité + chevauchement)

-- ─── Types ───────────────────────────────────────────────────────────────────
do $$ begin
    create type statut_reservation as enum ('demandee', 'validee', 'refusee', 'annulee');
exception when duplicate_object then null; end $$;

-- ─── Rôles : une table plutôt qu'un type enum ───────────────────────────────
-- Pourquoi une table : on peut y ranger libellé, couleur (badge façon Discord) et quota,
-- et ajouter un rôle sans « ALTER TYPE … ADD VALUE » (inutilisable dans la transaction qui l'ajoute).
create table if not exists roles (
    code           text primary key check (code ~ '^[a-z_]+$'),
    libelle        text not null check (length(trim(libelle)) > 0),
    couleur        text not null check (couleur ~ '^#[0-9a-f]{6}$'),  -- couleur du badge affiché sur le profil
    quota_actives  integer not null check (quota_actives >= 0),       -- réservations actives (demandées + validées) au plus
    rang           integer not null unique                            -- ordre d'affichage, du moins au plus privilégié
);
-- Quotas imposés par l'énoncé : étudiant 2, enseignant 5. Gestionnaire et admin : pas de limite pratique.
insert into roles (code, libelle, couleur, quota_actives, rang) values
    ('etudiant',     'Étudiant',     '#3b82f6', 2,   1),
    ('enseignant',   'Enseignant',   '#10b981', 5,   2),
    ('gestionnaire', 'Gestionnaire', '#f59e0b', 100, 3),
    ('admin',        'Admin',        '#ef4444', 100, 4)
on conflict (code) do nothing;

-- ─── Permissions et attribution aux rôles ────────────────────────────────────
create table if not exists permissions (
    code         text primary key check (code ~ '^[a-z_]+$'),
    description  text not null
);
insert into permissions (code, description) values
    ('reserver',            'Demander une réservation'),
    ('reserver_salle_tp',   'Réserver une salle de TP'),
    ('valider_reservation', 'Valider ou refuser les demandes'),
    ('gerer_ressources',    'Créer, modifier, désactiver salles et matériel'),
    ('voir_historique',     'Consulter l''historique complet'),
    ('inviter',             'Inviter un étudiant ou un enseignant'),
    ('inviter_tout_role',   'Inviter un gestionnaire ou un admin'),
    ('gerer_roles',         'Changer le rôle d''une personne, désactiver un compte')
on conflict (code) do nothing;

create table if not exists permissions_role (
    role        text not null references roles (code) on delete cascade,
    permission  text not null references permissions (code) on delete cascade,
    primary key (role, permission)
);
insert into permissions_role (role, permission) values
    ('etudiant', 'reserver'),
    ('enseignant', 'reserver'), ('enseignant', 'reserver_salle_tp'),
    ('gestionnaire', 'reserver'), ('gestionnaire', 'reserver_salle_tp'), ('gestionnaire', 'valider_reservation'),
    ('gestionnaire', 'gerer_ressources'), ('gestionnaire', 'voir_historique'), ('gestionnaire', 'inviter'),
    ('admin', 'reserver'), ('admin', 'reserver_salle_tp'), ('admin', 'valider_reservation'), ('admin', 'gerer_ressources'),
    ('admin', 'voir_historique'), ('admin', 'inviter'), ('admin', 'inviter_tout_role'), ('admin', 'gerer_roles')
on conflict do nothing;

-- ─── Profils : un par compte Supabase Auth, porte LE rôle ────────────────────
create table if not exists profils (
    id         uuid primary key references auth.users (id) on delete cascade,
    nom        text not null check (length(trim(nom)) > 0),
    role       text not null default 'etudiant' references roles (code),
    -- Compte désactivé (personne partie) : il perd toutes ses permissions mais reste dans l'historique.
    actif      boolean not null default true,
    cree_le    timestamptz not null default now()
);

-- ─── Ressources : salles et matériel ─────────────────────────────────────────
create table if not exists ressources (
    id                  bigint generated always as identity primary key,
    nom                 text not null check (length(trim(nom)) > 0),
    type                text not null check (type in ('salle', 'materiel')),
    salle_tp            boolean not null default false,  -- réservée à la permission reserver_salle_tp
    validation_requise  boolean not null default false,  -- sinon acceptée automatiquement
    active              boolean not null default true,
    -- Seule une salle peut être une salle de TP (décision du 2026-12-03).
    constraint tp_seulement_salle check (not salle_tp or type = 'salle')
);

-- ─── Réservations ────────────────────────────────────────────────────────────
create table if not exists reservations (
    id            bigint generated always as identity primary key,
    ressource_id  bigint not null references ressources (id),
    utilisateur_id uuid not null references profils (id),
    debut         timestamptz not null,
    fin           timestamptz not null,
    statut        statut_reservation not null default 'demandee',
    cree_le       timestamptz not null default now(),
    -- Créneau de durée nulle ou négative interdit.
    constraint creneau_valide check (fin > debut),
    -- Pas de chevauchement sur une même ressource. '[)' : fin 10h et début 10h ne se chevauchent PAS.
    -- Les réservations refusées ou annulées libèrent le créneau. La contrainte tient aussi face à deux demandes simultanées.
    constraint pas_de_chevauchement exclude using gist (
        ressource_id with =,
        tstzrange(debut, fin, '[)') with &&
    ) where (statut in ('demandee', 'validee'))
);
create index if not exists reservations_utilisateur_idx on reservations (utilisateur_id, statut);

-- ─── Historiques : INSÉRER seulement, jamais modifier ni supprimer ──────────
create table if not exists historique (
    id               bigint generated always as identity primary key,
    reservation_id   bigint not null references reservations (id),
    ancien_statut    statut_reservation,            -- null à la création
    nouveau_statut   statut_reservation not null,
    acteur_id        uuid not null references profils (id),
    acteur_role      text not null references roles (code),  -- rôle AU MOMENT de l'action (le rôle d'un utilisateur peut changer)
    motif            text,
    horodatage       timestamptz not null default now()
);

-- Une ligne par changement de rôle (ticket T-14) : qui, quand, de quel rôle vers quel rôle, fait par qui.
create table if not exists historique_roles (
    id            bigint generated always as identity primary key,
    profil_id     uuid not null references profils (id),
    ancien_role   text not null references roles (code),
    nouveau_role  text not null references roles (code),
    acteur_id     uuid not null references profils (id),
    horodatage    timestamptz not null default now()
);

create or replace function interdire_modification_historique() returns trigger
language plpgsql as $$
begin
    raise exception 'L''historique est non modifiable (% interdit)', tg_op;
end $$;

-- Mêmes triggers sur les deux historiques : UPDATE, DELETE (par ligne) et TRUNCATE (par instruction) sont rejetés.
drop trigger if exists historique_immuable on historique;
create trigger historique_immuable before update or delete on historique
    for each row execute function interdire_modification_historique();
drop trigger if exists historique_sans_truncate on historique;
create trigger historique_sans_truncate before truncate on historique
    for each statement execute function interdire_modification_historique();
drop trigger if exists historique_roles_immuable on historique_roles;
create trigger historique_roles_immuable before update or delete on historique_roles
    for each row execute function interdire_modification_historique();
drop trigger if exists historique_roles_sans_truncate on historique_roles;
create trigger historique_roles_sans_truncate before truncate on historique_roles
    for each statement execute function interdire_modification_historique();

-- ─── Permissions : fonction de contrôle ──────────────────────────────────────
-- Vrai si le profil (par défaut l'utilisateur connecté) est ACTIF et que son rôle porte la permission.
-- Le rôle est relu à chaque appel : un rôle modifié s'applique immédiatement (cas limite « changement de rôle »).
-- security definer : lit profils et permissions_role sans déclencher la RLS de profils (sinon récursion de politique).
create or replace function a_permission(p_permission text, p_profil uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from profils p
        join permissions_role pr on pr.role = p.role
        where p.id = p_profil and p.actif and pr.permission = p_permission
    )
$$;

-- ─── Changement de rôle : un seul chemin, contrôlé et historisé ─────────────
-- Garde-fou : le rôle d'un profil ne peut changer QUE via changer_role(), même avec la clé secrète.
-- changer_role() lève un drapeau local à la transaction ; sans lui, la modification directe est refusée.
create or replace function proteger_role() returns trigger
language plpgsql as $$
begin
    if new.role is distinct from old.role and coalesce(current_setting('app.changement_role', true), '') <> 'on' then
        raise exception 'Le rôle ne se modifie que par changer_role()' using errcode = '42501';
    end if;
    return new;
end $$;

drop trigger if exists profils_role_protege on profils;
create trigger profils_role_protege before update of role on profils
    for each row execute function proteger_role();

-- Change le rôle de p_cible, à la demande de p_acteur. Appelée par l'API (clé secrète), qui passe l'acteur
-- authentifié ; jamais exposée au navigateur (droits retirés plus bas).
-- Règles : permission gerer_roles ; pas son propre rôle ; jamais zéro admin actif. Écrit historique_roles.
-- Concurrence : on verrouille les lignes des admins AVANT de vérifier quoi que ce soit, pour que deux admins
-- qui se rétrogradent en même temps passent l'un après l'autre (le second voit alors l'état à jour et est refusé).
create or replace function changer_role(p_acteur uuid, p_cible uuid, p_nouveau_role text) returns void
language plpgsql security definer set search_path = public as $$
declare
    v_ancien text;
begin
    if p_acteur is null or p_cible is null or p_nouveau_role is null then
        raise exception 'Paramètre manquant' using errcode = '22023';
    end if;
    perform 1 from profils where role = 'admin' order by id for update;  -- ordre fixe : évite les interblocages
    if not a_permission('gerer_roles', p_acteur) then
        raise exception 'Permission gerer_roles requise' using errcode = '42501';
    end if;
    if p_acteur = p_cible then
        raise exception 'Impossible de modifier son propre rôle' using errcode = 'P0001';
    end if;
    if not exists (select 1 from roles where code = p_nouveau_role) then
        raise exception 'Rôle inconnu : %', p_nouveau_role using errcode = '23503';
    end if;
    select role into v_ancien from profils where id = p_cible for update;
    if not found then
        raise exception 'Profil introuvable' using errcode = 'P0002';
    end if;
    if v_ancien = p_nouveau_role then
        return;  -- rien ne change : pas de ligne d'historique inutile
    end if;
    if v_ancien = 'admin' and not exists (select 1 from profils where role = 'admin' and actif and id <> p_cible) then
        raise exception 'Impossible de retirer le dernier admin' using errcode = 'P0001';
    end if;
    perform set_config('app.changement_role', 'on', true);   -- true = local à la transaction
    update profils set role = p_nouveau_role where id = p_cible;
    perform set_config('app.changement_role', 'off', true);
    insert into historique_roles (profil_id, ancien_role, nouveau_role, acteur_id)
    values (p_cible, v_ancien, p_nouveau_role, p_acteur);
end $$;

-- ─── Droits d'accès (GRANT) : le strict nécessaire, rôle PostgreSQL par rôle ───
-- Les projets Supabase récents n'accordent plus de droits automatiques sur les tables créées en SQL
-- (sans ces lignes : « permission denied for table … », même avec la clé secrète). On les donne explicitement :
--   service_role  = notre serveur (clé secrète) : tout, la RLS ne s'applique pas à lui ;
--   authenticated = utilisateur connecté (clé publique + jeton) : LECTURE seule, filtrée par la RLS ;
--                   toutes les écritures passent par notre API (ticket T-21) ;
--   anon          = visiteur non connecté : rien.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;  -- colonnes « identity » lors des INSERT
grant select on roles, permissions, permissions_role, profils, ressources, reservations, historique, historique_roles to authenticated;
revoke all on roles, permissions, permissions_role, profils, ressources, reservations, historique, historique_roles from anon;

-- a_permission : appelée par les politiques RLS (donc en tant qu'authenticated) et par le serveur.
revoke all on function a_permission(text, uuid) from public, anon;
grant execute on function a_permission(text, uuid) to authenticated, service_role;

-- Seul le serveur (rôle service_role de Supabase, utilisé par la clé secrète) peut appeler changer_role.
revoke all on function changer_role(uuid, uuid, text) from public, anon, authenticated;
grant execute on function changer_role(uuid, uuid, text) to service_role;

-- ─── Sécurité par ligne (RLS) : seconde ligne de défense derrière l'API ──────
alter table roles            enable row level security;
alter table permissions      enable row level security;
alter table permissions_role enable row level security;
alter table profils          enable row level security;
alter table ressources       enable row level security;
alter table reservations     enable row level security;
alter table historique       enable row level security;
alter table historique_roles enable row level security;

-- Référentiels (rôles, permissions) : lisibles par toute personne connectée, modifiables par personne (pas de politique d'écriture).
drop policy if exists roles_lecture on roles;
create policy roles_lecture on roles for select using (auth.uid() is not null);
drop policy if exists permissions_lecture on permissions;
create policy permissions_lecture on permissions for select using (auth.uid() is not null);
drop policy if exists permissions_role_lecture on permissions_role;
create policy permissions_role_lecture on permissions_role for select using (auth.uid() is not null);

-- Profils : chacun voit le sien ; ceux qui valident ou gèrent les rôles voient tout le monde (noms dans les listes).
drop policy if exists profils_lecture on profils;
create policy profils_lecture on profils for select
    using (id = auth.uid() or a_permission('valider_reservation') or a_permission('gerer_roles'));

drop policy if exists ressources_lecture on ressources;
create policy ressources_lecture on ressources for select using (auth.uid() is not null);
drop policy if exists ressources_gestion on ressources;
create policy ressources_gestion on ressources for all
    using (a_permission('gerer_ressources')) with check (a_permission('gerer_ressources'));

drop policy if exists reservations_lecture on reservations;
create policy reservations_lecture on reservations for select
    using (utilisateur_id = auth.uid() or a_permission('valider_reservation'));
-- Les créations et changements d'état passent par l'API (clé secrète SUPABASE_SECRET_KEY, ex-« service_role ») qui applique quota, droits et délai d'annulation.

drop policy if exists historique_lecture on historique;
create policy historique_lecture on historique for select using (a_permission('voir_historique'));
drop policy if exists historique_roles_lecture on historique_roles;
create policy historique_roles_lecture on historique_roles for select
    using (a_permission('gerer_roles') or a_permission('voir_historique'));

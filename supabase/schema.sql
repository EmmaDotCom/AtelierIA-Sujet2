-- Schéma Supabase du sujet 2 : réservations, rôles et règles métier.
-- À exécuter dans Supabase > SQL Editor (ou via la CLI : supabase db push). Rejouable : tout est « if not exists » / « create or replace ».
-- Les règles qui doivent être garanties même en cas de requêtes simultanées sont portées par la base (contraintes, triggers) ;
-- les règles « métier » (quota, délai d'annulation, droits) sont aussi vérifiées côté code (api/) et testées.

create extension if not exists btree_gist;  -- nécessaire pour la contrainte d'exclusion (égalité + chevauchement)

-- ─── Types ───────────────────────────────────────────────────────────────────
do $$ begin
    create type role_utilisateur as enum ('etudiant', 'enseignant', 'gestionnaire');
exception when duplicate_object then null; end $$;

do $$ begin
    create type statut_reservation as enum ('demandee', 'validee', 'refusee', 'annulee');
exception when duplicate_object then null; end $$;

-- ─── Profils : un par compte Supabase Auth, porte le rôle ────────────────────
create table if not exists profils (
    id         uuid primary key references auth.users (id) on delete cascade,
    nom        text not null check (length(trim(nom)) > 0),
    role       role_utilisateur not null default 'etudiant',
    cree_le    timestamptz not null default now()
);

-- ─── Quota de réservations actives par rôle (modifiable sans toucher au code) ─
create table if not exists quotas (
    role  role_utilisateur primary key,
    max_actives integer not null check (max_actives >= 0)
);
insert into quotas (role, max_actives) values ('etudiant', 2), ('enseignant', 5), ('gestionnaire', 100)
on conflict (role) do nothing;

-- ─── Ressources : salles et matériel ─────────────────────────────────────────
create table if not exists ressources (
    id                  bigint generated always as identity primary key,
    nom                 text not null check (length(trim(nom)) > 0),
    type                text not null check (type in ('salle', 'materiel')),
    salle_tp            boolean not null default false,  -- réservée aux enseignants
    validation_requise  boolean not null default false,  -- sinon acceptée automatiquement
    active              boolean not null default true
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

-- ─── Historique : INSÉRER seulement, jamais modifier ni supprimer ────────────
create table if not exists historique (
    id               bigint generated always as identity primary key,
    reservation_id   bigint not null references reservations (id),
    ancien_statut    statut_reservation,            -- null à la création
    nouveau_statut   statut_reservation not null,
    acteur_id        uuid not null references profils (id),
    acteur_role      role_utilisateur not null,     -- rôle AU MOMENT de l'action (le rôle d'un utilisateur peut changer)
    motif            text,
    horodatage       timestamptz not null default now()
);

create or replace function interdire_modification_historique() returns trigger
language plpgsql as $$
begin
    raise exception 'L''historique est non modifiable (% interdit)', tg_op;
end $$;

drop trigger if exists historique_immuable on historique;
create trigger historique_immuable before update or delete on historique
    for each row execute function interdire_modification_historique();
drop trigger if exists historique_sans_truncate on historique;
create trigger historique_sans_truncate before truncate on historique
    for each statement execute function interdire_modification_historique();

-- ─── Sécurité par ligne (RLS) ────────────────────────────────────────────────
alter table profils      enable row level security;
alter table quotas       enable row level security;
alter table ressources   enable row level security;
alter table reservations enable row level security;
alter table historique   enable row level security;

-- Rôle de l'utilisateur connecté (security definer : évite la récursion de politique sur profils).
create or replace function role_courant() returns role_utilisateur
language sql stable security definer set search_path = public as $$
    select role from profils where id = auth.uid()
$$;

drop policy if exists profils_lecture on profils;
create policy profils_lecture on profils for select using (id = auth.uid() or role_courant() = 'gestionnaire');

drop policy if exists quotas_lecture on quotas;
create policy quotas_lecture on quotas for select using (auth.uid() is not null);

drop policy if exists ressources_lecture on ressources;
create policy ressources_lecture on ressources for select using (auth.uid() is not null);
drop policy if exists ressources_gestion on ressources;
create policy ressources_gestion on ressources for all using (role_courant() = 'gestionnaire') with check (role_courant() = 'gestionnaire');

drop policy if exists reservations_lecture on reservations;
create policy reservations_lecture on reservations for select using (utilisateur_id = auth.uid() or role_courant() = 'gestionnaire');
-- Les créations et changements d'état passent par l'API (clé secrète SUPABASE_SECRET_KEY, ex-« service_role ») qui applique quota, droits et délai d'annulation.

drop policy if exists historique_lecture on historique;
create policy historique_lecture on historique for select using (role_courant() = 'gestionnaire');

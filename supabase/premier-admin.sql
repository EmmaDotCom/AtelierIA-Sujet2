-- Création du PREMIER compte admin (ticket T-22). Sans lui, personne ne peut créer d'autres comptes :
-- l'inscription libre n'existe pas et seuls un gestionnaire ou un admin créent des comptes (POST /api/comptes).
-- À faire UNE fois par projet Supabase (test, puis production), après supabase/schema.sql :
--   1. Supabase > Authentication > Users > « Add user » > « Create new user » :
--      e-mail, mot de passe de 10 caractères minimum, cocher « Auto Confirm User ».
--   2. Remplacer ci-dessous l'adresse et le nom, puis exécuter ce script dans le SQL Editor.
-- Rejouable : si le profil existe déjà, rien ne change (« on conflict do nothing »). Pour changer ensuite le rôle
-- d'un profil existant, passer par l'application (un autre admin) : la modification directe est bloquée par trigger.

insert into profils (id, nom, role)
select id, 'Prénom Nom', 'admin'
from auth.users
where email = 'adresse@exemple.fr'
on conflict (id) do nothing;

-- Vérification : doit afficher une ligne avec le rôle « admin ».
select p.nom, p.role, p.actif, u.email
from profils p join auth.users u on u.id = p.id
where u.email = 'adresse@exemple.fr';

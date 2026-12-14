-- Jeu de données de démonstration (ticket T-20) : quelques salles et du matériel.
-- Exécuté par `supabase start` / `supabase db reset` (config.jsonc, db.seed). Rejouable : ne rien insérer si une
-- ressource du même nom existe déjà. Les comptes de démonstration (un par rôle) sont créés par scripts/seed-demo.mjs,
-- car ils passent par l'API d'administration de l'authentification (jamais d'insertion directe dans auth.users).
-- Pas de donnée personnelle, pas de secret.

insert into ressources (nom, type, salle_tp, validation_requise)
select v.nom, v.type, v.salle_tp, v.validation_requise
from (values
    ('Salle A101',                'salle',    false, false),  -- acceptée automatiquement
    ('Salle A102',                'salle',    false, false),
    ('Amphithéâtre',              'salle',    false, true),   -- à valider par un gestionnaire
    ('Salle TP Informatique 1',   'salle',    true,  false),  -- réservée aux enseignants (reserver_salle_tp)
    ('Salle TP Réseau',           'salle',    true,  true),   -- salle de TP ET à valider
    ('Vidéoprojecteur portable',  'materiel', false, false),
    ('Ordinateur portable',       'materiel', false, false),
    ('Caméra de tournage',        'materiel', false, true)    -- matériel fragile : validation requise
) as v (nom, type, salle_tp, validation_requise)
where not exists (select 1 from ressources r where r.nom = v.nom);

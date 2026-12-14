# Note d'une page (BROUILLON : à relire et compléter par l'équipe)

## Ce qui fonctionne
- Rôles étudiant, enseignant, gestionnaire, admin ; un rôle par personne ; permissions vérifiées côté serveur.
- Réservations : pas de chevauchement (fin 10 h / début 10 h accepté), validation automatique ou manuelle selon la ressource, quota par rôle (étudiant 2, enseignant 5, modifiable par l'admin), annulation jusqu'à 24 h avant le début, historique non modifiable, salles de TP réservées aux enseignants.
- Gestion des ressources (création, modification, désactivation) et des quotas par l'API.
- Tests : unitaires, base (Supabase de test), bout en bout (Playwright) et lint.

## Ce qui ne fonctionne pas, ou pas encore
- Le cas « minuit » de l'énoncé est testé en base (une réservation à cheval sur minuit est correctement comparée) mais **impossible à produire par l'interface** : l'horaire est limité à 8 h-18 h (décision de l'équipe, lundi au vendredi, heure de Paris), donc aucun créneau ne franchit minuit.
- Inscription sur invitation par e-mail (T-16, bonus) : remplacée par la création de comptes par un gestionnaire ou un admin.
- Pas de capacité de salle : aucune colonne en base, le champ a été retiré du formulaire.

## Ce qui reste
- Faire tourner `npm run test:db` et `npm run test:e2e` en mode réel avant le rendu.
- Commits par ticket, décision sur `archive/emma`, préparation de l'audit oral.

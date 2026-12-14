# Bilan critique (BROUILLON : à relire, corriger et compléter par Xavier et Emma)

Ce brouillon a été rédigé par l'IA à partir du [CARNET.md](../CARNET.md). Les jugements ci-dessous doivent être confirmés ou corrigés par l'équipe avant le rendu.

## Ce que l'IA a apporté
- Un découpage en petits tickets (T-00 à T-29) avec plan validé avant le code, comme demandé par le sujet.
- Les règles métier écrites deux fois : en base (fonctions SQL `creer_reservation`, `changer_statut_reservation`) et en fonctions pures testées (`server/utils/regles/`), avec des tests sur les cas limites (bord à bord, durée nulle, quota, annulation à 24 h, demandes simultanées, changement de rôle).
- Un banc de tests de bout en bout avec rapport HTML et captures, qui a servi de filet à chaque fusion.
- Elle a relevé elle-même le conflit entre l'horaire 8 h-18 h et le cas « minuit » de l'énoncé.

## Ce que l'IA a mal fait (relevé dans le carnet)
- Hypothèses fausses : Nuxt répondant 405 (c'est 404), `new Date("2026-02-30")` accepté par V8 (devient le 2 mars), une route `/api` inconnue devenue 200 à cause de la page `[...slug]`.
- Oublis de configuration : droits `GRANT` absents du schéma Supabase, `@supabase/server` non installé, fixation de l'horloge du navigateur non appliquée au premier essai.
- Fragilités des tests : formulaires cliqués avant l'activation de Vue, sélecteurs `data-testid` tombant sur l'`<input>`, attentes de chargement manquantes.
- Entorses aux règles du projet : un `git mv` lancé malgré l'interdiction (détecté par `git status`).
- Chiffres : les jetons de certains tickets n'ont pas été mesurés à temps (voir le carnet) ; ne pas les inventer a priori.

## Ce que nous ferions autrement (à discuter)
- Relever l'heure de début de chaque ticket dès le départ, pour mesurer les jetons sans trou.
- Brancher le front sur l'API plus tôt, au lieu de maintenir longtemps des données factices en parallèle.
- Lancer `npm run test:db` à chaque ticket qui touche au schéma, pas seulement en fin de chaîne.

## Limites connues
- `test:db` n'a pas été exécuté dans la dernière session (pas de Docker disponible) : à lancer par l'équipe.
- Les commits sont à faire par l'humain, ticket par ticket.

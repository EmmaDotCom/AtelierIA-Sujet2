# TODO : actions issues de l'audit du 2026-12-14

Liste dérivée de l'audit du projet (voir [BACKLOG.md](BACKLOG.md) pour les critères des tickets). Cocher une case seulement quand ses tests passent.
Les points marqués **humain** ne peuvent pas être faits par l'IA (git, validation, relecture) : voir [CLAUDE.md](CLAUDE.md).

## 1. Livrables obligatoires du sujet
- [x] **Bilan critique** (1 à 2 pages) : ce que l'IA a apporté, ses erreurs, ce qu'on referait autrement (brouillon `doc-public/bilan-critique.md`, à relire ; source : colonne « Verdict » du carnet). Brouillon dans `doc-public/bilan-critique.md`, **à relire et compléter par l'humain**.
- [x] **Note d'une page** (T-11) : ce qui marche, ce qui ne marche pas, ce qui reste ; justification du 8 h-18 h face au cas « minuit ». Dans `doc-public/note-une-page.md`.
- [ ] Carnet : mesurer les jetons du ticket « Fusion front/back » (`session-tokens.mjs`) si les journaux existent encore ; renseigner la colonne « Commit » (**humain**).

## 2. Fonctionnalités manquantes
- [x] **Gestion des ressources** (T-27)
  - [x] Règles pures `server/utils/regles/ressources.js` + tests unitaires
  - [x] Accès aux données `server/utils/depots/ressources.js`
  - [x] Routes `POST /api/ressources`, `PATCH /api/ressources/:id`, `GET /api/ressources?toutes=1` (permission `gerer_ressources`)
  - [x] Pages `gestion/ressources` (liste, `nouvelle`, `[id]`) branchées sur l'API, formulaire sans « capacité » (pas de colonne en base)
  - [x] API simulée + scénario E2E 07 mis à jour
- [x] **Quotas par rôle** (`/gestion/roles`)
  - [x] Règle pure (entier de 1 à 1000) + tests unitaires
  - [x] Routes `GET /api/roles` et `PATCH /api/roles/:code` (permission `gerer_roles`)
  - [x] Carte « Quotas par rôle » branchée, API simulée, scénario E2E
- [x] **Cas limite « rôle modifié »** : un quota abaissé sous les réservations déjà actives bloque les NOUVELLES demandes sans toucher l'existant ; test unitaire et test de base
- [x] Marquer T-10 (bonus calendrier + export CSV) comme fait dans le backlog
- [ ] *(Bonus, décision humaine)* T-16 invitation par e-mail : à abandonner officiellement ou à planifier

## 3. Tests
- [x] `npm test` et `npm run lint` verts après chaque étape
- [x] `npm run test:e2e` complet (simulé et réel si `.env`), rapport lu
- [x] `npm run test:db` sur la base locale ou de test (Docker ou Supabase de test) : à lancer par l'humain si la base n'est pas disponible
- [ ] Dossier `archive/emma` : **décision humaine** (supprimer ou justifier) ; vérifier qu'il n'est ni testé ni linté

## 4. Documentation
- [x] BACKLOG : doublon T-22, tableau coupé avant T-28, statuts « en attente de vérification »
- [x] README : retirer `connexion-Emma` / `profil-Emma` et « JWKS facultative », ajouter `seed:demo`
- [ ] TODO.md (Emma) : cocher les étapes faites
- [x] `doc-public/documentation-projet.md` : routes ressources et rôles, pages branchées
- [x] Changelog à chaque modification

## 5. Git et rendu (**humain**)
- [ ] Découper les modifications en commits par ticket, relus et testés avant (règle « aucun commit sans relecture ni test »)
- [ ] Unifier les identités Git de Xavier (`xaviersanc` et `Xavier Sanchez`)
- [ ] Contrôle final des secrets (`.env` ignoré, clé secrète seulement dans `server/`)

## 6. Préparation de l'audit oral (**humain**)
- [ ] Relire `creer_reservation`, `changer_statut_reservation` et `server/utils/regles/reservations.js`
- [ ] Préparer « qu'est-ce que l'IA a le plus mal fait » à partir du carnet

# Documentation du projet : réservations, rôles et règles métier (sujet 2)

> Ce fichier explique **chaque partie du projet**. Il doit être mis à jour à chaque ajout ou changement d'une partie (règle dans [CLAUDE.md](../CLAUDE.md)).

## Objectif
Réserver des salles et du matériel par créneaux, avec trois rôles (étudiant, enseignant, gestionnaire) et des règles métier : pas de chevauchement, validation éventuelle, quota par rôle, annulation jusqu'à 24 h avant, historique non modifiable. Énoncé : `doc-public/Sujets - coder avec l'IA.pdf`.

## Stack
| Brique | Choix | Pourquoi |
|--------|-------|----------|
| Framework | Nuxt 4 (Vue 3), projet en modules ES (`"type": "module"`) | Front et API dans un seul projet, routage par fichiers, détecté automatiquement par Vercel |
| Front | Pages Vue dans `app/` | Composants lisibles, une page = un fichier |
| API | Routes serveur Nuxt dans `server/api/` (devenues fonctions serverless sur Vercel) | Les règles métier tournent côté serveur, pas dans le navigateur |
| Base de données | Supabase (PostgreSQL) | Contraintes SQL (chevauchement), RLS, authentification fournies |
| Tests | `node:test` (unitaires) + Playwright (E2E, Chromium ou Edge) | Rapport HTML avec captures |

## Arborescence
| Chemin | Rôle |
|--------|------|
| `app/app.vue` | Racine de l'application : affiche la page correspondant à l'URL. |
| `app/pages/` | Pages du site : un fichier = une route (`index.vue` → `/`, `connexion/index.vue` → `/connexion` (choix du profil), `connexion/[role].vue` → `/connexion/etudiant` etc., `tableau-de-bord.vue`, `ressources.vue`, `planning.vue`, `compte.vue`, `acces-refuse.vue`, `[...slug].vue` (page introuvable, 404), `reservations/` (`nouvelle` : formulaire et planning modifiable côte à côte, liste, `[id]`), `enseignant/salles-tp.vue`, `gestion/` (`demandes`, `planning`, `roles`, `ressources/`, `historique`), `charte-graphique.vue` → `/charte-graphique`, catalogue des variables et composants à tenir à jour). |
| `server/api/` | Routes d'API : un fichier = une route, le suffixe indique la méthode (`health.get.js` → `GET /api/health`). |
| `server/utils/` | Code serveur partagé : `supabase.js` (clients Supabase public et administrateur, lisent `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY`) et `health.js` (logique de santé, testable seule). Jamais envoyé au navigateur. |
| `app/components/` | Composants Vue réutilisables, un par fichier (règle dans CLAUDE.md) : `AppButton` (variantes), `AppChamp` (libellé + erreur, parent de `AppInput` et `AppSelect`), `AppCheckbox`, `AppBadge` (statut), `AppCard`, `AppHeader`, `AppNavbar`, `AppFooter`, `AppPlanning` (grille jour x heure, parent de `AppCreneau`, cliquable), `AppChoixRole` (choix du profil), `AppAlerte` (bandeaux), `AppTable` (tableau à cellules personnalisables par slot), `AppModal` (fenêtre ou volet latéral, `<dialog>` natif), `AppStat` (chiffre clé et barre de quota), `AppTimeline` (frise de l'historique), `AppSemaine`, `AppPagination`, `AppFormRessource` (formulaire partagé création et modification), `AppCreneauEditable` (bloc de la demande, glissable, enfant de `AppPlanning`). `AppButton` accepte `to` (lien) et `grand`. Nuxt les importe automatiquement. |
| `app/assets/css/charte.css` | Charte graphique : variables (couleurs `--c-*`, tailles `--t-*`, espacements `--esp-*`, rayon), classes de statut `.statut--*`, styles de base (texte, focus, champs). Chargée sur toutes les pages par `nuxt.config.ts`. |
| `app/middleware/acces.global.js` | Middleware exécuté à chaque navigation : redirige vers `/connexion` selon `redirection()` (`app/utils/acces.js`, testée seule). Tant que l'authentification n'existe pas (T-06), seules `/connexion`, `/connexion/<rôle>`, `/charte-graphique` et `/api/*` sont accessibles. |
| `app/utils/roles.js` | Les trois rôles (`etudiant`, `enseignant`, `gestionnaire`, comme le schéma SQL) et leur libellé. |
| `app/composables/useSession.js` | Session de MAQUETTE : le rôle choisi à la connexion est gardé dans un cookie. Ne prouve rien et ne donne aucun droit : remplacée par Supabase Auth au ticket T-06. |
| `app/utils/` (autres) | `dates.js` (semaines, jours, UTC), `creneaux.js` (durée nulle ou négative, minuit, chevauchement, annulation à 24 h), `reservations.js` (vérification d'une demande : quota, TP, conflit, validation auto ou manuelle), `menus.js` (menu par rôle), `csv.js` (export sûr), `glisser.js` (calcul du glisser-déposer et du clavier, toujours un créneau d'au moins 1 h dans la plage), `donnees-maquette.js` (données factices, à remplacer par l'API). Tous purs et testés sans Nuxt. Attention : Nuxt auto-importe les exports de ce dossier, deux fichiers ne doivent pas exporter le même nom. |
| `app/utils/statuts.js` | Liste des statuts de réservation (validée, demandée, refusée, annulée) et leur libellé, partagée par badges, créneaux et page de charte. |
| `public/` | (À créer au besoin) fichiers statiques servis tels quels : images, favicon. Rien de secret. |
| `nuxt.config.ts` | Configuration Nuxt : titre, langue, en-têtes de sécurité. |
| `supabase/schema.sql` | Schéma de la base : tables, contraintes, triggers, politiques RLS. |
| `test/unit/` | Tests unitaires des règles métier (`npm test`). |
| `test/e2e/` | Tests de bout en bout : `run.js` (lanceur), `harness.js` (démarre `nuxt dev` sur un port libre + navigateur), `report.js` (rapport), `scenarios/` (un fichier par parcours : redirection d'accueil, API santé, charte graphique, connexion, parcours étudiant, enseignant et gestionnaire ; `test/e2e/aides.js` = ouverture d'une session de maquette). |
| `test-results/e2e/` | Sorties des tests (ignoré par git) : `report.html`, `results.json`, captures. |
| `scripts/session-tokens.mjs` | Calcule les jetons consommés et le coût estimé par ticket, à partir des journaux locaux de Claude Code (`--since`, `--until`, `--json`). Lecture seule. Testé par `test/unit/session-tokens.test.js`. |
| `doc-public/` | Documents versionnés : sujets PDF et cette documentation. |
| `doc-prive/` | Documents privés, ignorés par git. |
| `vercel.json` | Indique à Vercel que le projet est Nuxt. |
| `eslint.config.js` | Règles de code NASA/JPL adaptées, pour le JS et les fichiers Vue. |
| `.env.example` | Liste commentée des variables d'environnement (modèle sans secret) : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (clé publique, soumise à la RLS), `SUPABASE_SECRET_KEY` (clé secrète, contourne la RLS, serveur uniquement), `SUPABASE_JWKS_URL` (facultative, future vérification des jetons). Les trois premières sont exigées par `/api/health`. |
| `CLAUDE.md` | Règles de travail pour l'IA (fichier d'instructions exigé par le sujet). |
| `CARNET.md` | Carnet de bord IA : une ligne par ticket. |
| `BACKLOG.md` | User stories et tickets avec critères d'acceptation. |
| `Changelog.md` | Journal de toutes les modifications, avec l'auteur (Xavier ou Emma). |

## Base de données (`supabase/schema.sql`)
- **profils** : un par compte Supabase Auth, porte le rôle.
- **quotas** : nombre maximal de réservations actives par rôle (étudiant 2, enseignant 5) ; modifiable sans toucher au code.
- **ressources** : salles et matériel ; `salle_tp` (réservée aux enseignants), `validation_requise` (sinon acceptation automatique).
- **reservations** : créneau `[debut, fin)`. La contrainte `creneau_valide` refuse durée nulle ou négative. La contrainte d'exclusion `pas_de_chevauchement` interdit deux réservations actives qui se recouvrent sur la même ressource ; l'intervalle est semi-ouvert, donc fin à 10 h et début à 10 h sont compatibles. Elle protège aussi contre deux demandes simultanées.
- **historique** : une ligne par changement d'état, avec le rôle de l'acteur *au moment de l'action*. Des triggers interdisent UPDATE, DELETE et TRUNCATE : l'historique est non modifiable.
- **RLS** : chaque utilisateur ne lit que ses réservations ; le gestionnaire lit tout. Les écritures passent par l'API (clé secrète `SUPABASE_SECRET_KEY`, ex-« service_role »), qui applique quota, droits et délai d'annulation.
- Les dates sont stockées en `timestamptz` (UTC) : le changement d'heure et le passage de minuit ne posent pas de problème de stockage.

## API (`server/api/`)
- `GET /api/health` : renvoie 200 si les trois variables Supabase sont définies, 503 sinon (liste les noms manquants, jamais les valeurs). Les autres méthodes sont refusées (404).
- Les routes métier (réservations, validation, annulation) seront ajoutées par tickets, voir `BACKLOG.md`.

## Connexion et rôles (sécurité)
- La page de connexion est unique (`/connexion/[role]`) : le rôle choisi n'est qu'une indication d'affichage et ne donne aucun droit. Le rôle réel est lu par le serveur dans la table `profils` après authentification ; si le profil choisi diffère du rôle du compte, la connexion est refusée (à implémenter avec T-06). Chaque route d'API vérifie le rôle réel à chaque requête, la RLS Supabase servant de filet final : modifier le rôle dans une requête ne donne donc aucun accès.

### Maquette des écrans (état actuel)
- Tous les écrans de chaque rôle existent sur **données factices** (`app/utils/donnees-maquette.js`, « maintenant » figé au 9 décembre 2026, 9 h UTC). Aucune base ni API n'est appelée.
- Connexion simulée : tout e-mail et mot de passe non vides ouvrent la session du profil choisi (cookie `maquette_role`). Les règles d'accès (`app/utils/acces.js`) ne font que guider le parcours : **la vraie protection viendra du serveur** (rôle lu dans `profils`).
- Les règles affichées (chevauchement, durée, quota, TP, annulation à 24 h) sont testées en unitaire mais seront refaites côté serveur (T-02 à T-07).
- Horaires de réservation : lundi au vendredi, 8 h - 19 h (`validerHoraires` dans `app/utils/creneaux.js`, constantes `HEURE_OUVERTURE` et `HEURE_FERMETURE`), vérifiés par `evaluerDemande` ; le serveur devra refaire ce contrôle.
- Planning modifiable (`/reservations/nouvelle`) : date, début et fin du formulaire sont l'unique source, le bloc du planning en est une vue ; glisser ou tirer un bord écrit dans ces champs. Pas d'une heure, plage 8 h - 22 h, 7 jours ; pas de créneau à cheval sur minuit dans cet écran (la règle est dans `creneaux.js`).
- Choix de la maquette : salles de TP visibles mais grisées pour un étudiant ; créneaux à l'heure entière ; planning des autres affiché « Occupé » sans nom ; « gestion de salle » de l'enseignant = consulter et réserver les salles de TP.

## Tests
- Unitaires (`npm test`) : `node:test`, sans serveur ; testent la logique pure (ex. `server/utils/health.js`).
- E2E (`npm run test:e2e`) : lancent `nuxt dev`, ouvrent un navigateur, enchaînent des étapes et des captures, puis écrivent `test-results/e2e/report.html`. Un scénario échoue aussi sur toute exception ou `console.error` de la page.

Les commandes détaillées (installation, configuration, lancement, tests, déploiement Vercel) sont dans le [README](../README.md).

## Cas limites à couvrir (énoncé)
Durée nulle ou négative, réservation à cheval sur minuit, changement d'heure, deux demandes simultanées sur le même créneau, utilisateur dont le rôle change. Chacun a son ticket dans `BACKLOG.md`.

## Charte graphique « Notepro »

Visuel de Pronote (bandeau d'en-tête, onglets, lignes fines, cartes légères) avec les couleurs de Pronote Campus relevées sur son logo : corail `#ff5657` (`--c-marque`, grandes surfaces seulement : le blanc dessus n'a que 3,1:1) et jaune `#ffcd05` (`--c-jaune`, bloc de la demande en cours). Les boutons et liens utilisent un corail plus foncé (`--c-accent`, `--c-accent-fonce`) pour un contraste AA. Les valeurs sont dans `app/assets/css/charte.css` et présentées sur `/charte-graphique`. Ce n'est pas une reproduction de l'interface officielle : seul le style général en est repris.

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
| `app/pages/` | Pages du site : un fichier = une route (`index.vue` → `/`). |
| `server/api/` | Routes d'API : un fichier = une route, le suffixe indique la méthode (`health.get.js` → `GET /api/health`). |
| `server/middleware/` | Code exécuté avant chaque requête serveur : `origine.js` refuse en 403 les modifications de `/api/*` venant d'une autre origine (CSRF). |
| `server/utils/` | Code serveur partagé, jamais envoyé au navigateur, importé explicitement : `supabase.js` (clients Supabase public et administrateur, lisent `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY`), `health.js` (logique de santé), `erreurs.js` (format d'erreur unique, traduction des erreurs PostgreSQL), `validation.js` (contrôle des entrées), `origine.js` (décision CSRF), `limiteur.js` (limite de tentatives). Tous purs et testables sans serveur, sauf `supabase.js`. À venir : `regles/` (règles métier pures) et `depots/` (seul endroit qui appelle Supabase). |
| `public/` | (À créer au besoin) fichiers statiques servis tels quels : images, favicon. Rien de secret. |
| `nuxt.config.ts` | Configuration Nuxt : titre, langue, en-têtes de sécurité. |
| `supabase/schema.sql` | Schéma de la base : tables, contraintes, triggers, politiques RLS. |
| `test/unit/` | Tests unitaires des règles métier (`npm test`). |
| `test/e2e/` | Tests de bout en bout : `run.js` (lanceur), `harness.js` (démarre `nuxt dev` sur un port libre + navigateur), `report.js` (rapport), `scenarios/` (un fichier par parcours : accueil, API santé, sécurité). |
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
| `TODO.md` | Liste de travail d'Emma (back-end et architecture), par étapes avec une vérification entre chacune. |
| `app/pages/*-Emma.vue` | (À venir) pages de test minimales créées par Emma pour vérifier le back-end ; le vrai front est fait par Xavier, qui les remplace. |
| `Changelog.md` | Journal de toutes les modifications, avec l'auteur (Xavier ou Emma). |

## Architecture (ticket T-13)

```mermaid
flowchart LR
    N["Navigateur<br/>pages app/<br/>(aucune clé Supabase)"]
    subgraph S["Serveur Nuxt (server/), sur Vercel"]
        M["middleware/<br/>origine.js<br/>(CSRF)"]
        R["api/<br/>routes minces"]
        U["utils/<br/>validation, erreurs,<br/>limiteur, regles/ (pures)"]
        D["utils/depots/<br/>accès aux données"]
    end
    B[("Supabase<br/>PostgreSQL + Auth<br/>contraintes, triggers, RLS")]
    N -- "fetch /api/* + cookie de session" --> M --> R
    R --> U
    R --> D
    D -- "clé secrète (serveur seulement)" --> B
```

Parcours d'une requête :
1. Le navigateur n'appelle que `/api/*`. Il ne connaît ni l'URL ni les clés de Supabase (ticket T-21).
2. `server/middleware/origine.js` refuse toute modification venant d'un autre site (403 `ORIGINE_REFUSEE`).
3. La route (`server/api/`) reste **mince** : elle lit la requête, vérifie l'utilisateur et ses permissions (T-15), valide les entrées (`validation.js`), puis appelle les règles métier et l'accès aux données.
4. Les **règles métier** (quota, 24 h, plage 8 h-18 h, permissions) sont des fonctions pures, testées sans base.
5. Seul l'**accès aux données** parle à Supabase. La base garantit ce qui doit tenir même en cas de requêtes simultanées : chevauchement, durée positive, historique non modifiable. La RLS reste active en seconde ligne de défense.

**Format d'erreur unique** (`server/utils/erreurs.js`). La logique lève une `ErreurApi(statut, code, message)`. La route la convertit avec `versErreurHttp()` pour `createError()` de Nuxt. Réponse JSON : `{ statusCode, statusMessage: code, message, data: { code } }`. Le `code` est stable, en majuscules, destiné au programme (par exemple au front de Xavier). Le `message` est en français, destiné à l'utilisateur. Les erreurs PostgreSQL connues sont traduites : `23P01` (chevauchement) → 409 `CRENEAU_PRIS`, `23514` → 400, `42501` (RLS) → 403, `P0001` (trigger) → 409. Toute erreur imprévue est journalisée côté serveur et renvoyée en 500 `ERREUR_INTERNE`, sans détail.

Codes déjà utilisés : `VALIDATION` (400), `HOTE_MANQUANT` (400), `ORIGINE_REFUSEE` (403), `TROP_DE_TENTATIVES` (429), `CRENEAU_PRIS`, `DONNEES_INVALIDES`, `DOUBLON`, `REFERENCE_INCONNUE`, `ACTION_INTERDITE`, `ACCES_REFUSE`, `INTROUVABLE`, `ERREUR_INTERNE`.

### Décisions d'architecture
| Décision | Raison |
|----------|--------|
| Le navigateur ne parle qu'à notre API, jamais directement à Supabase (T-21). | Aucune clé ni structure de la base n'est exposée. Toutes les règles sont appliquées à un seul endroit, côté serveur. |
| Session dans un cookie `httpOnly`, `Secure`, `SameSite=Lax` (mis en place avec T-15). | Le JavaScript de la page ne peut pas lire le jeton. Une faille XSS ne permet donc pas de le voler. |
| Contrôle de l'en-tête `Origin` sur les modifications. | Protège contre la falsification de requête (CSRF), en complément de `SameSite`. Une requête sans `Origin` (client non navigateur) est acceptée, car elle ne transporte pas le cookie d'une victime. |
| Règles métier en fonctions pures, séparées des routes et de Supabase. | Elles se testent en millisecondes, sans base. Elles s'expliquent ligne par ligne à l'audit. |
| Contraintes critiques portées par la base (exclusion, CHECK, triggers). | C'est la seule garantie face à deux demandes simultanées : un contrôle en JavaScript lirait un état déjà périmé. |
| RLS conservée malgré l'API intermédiaire. | C'est une seconde ligne de défense : si une route oublie un contrôle, la base refuse quand même. |
| Les fichiers de `server/utils/` n'importent rien de Nuxt. | Testables avec `node --test`. La dépendance `h3` de Nuxt n'est pas importable directement dans les tests. |
| Limite de tentatives en mémoire (`limiteur.js`). | C'est simple et sans service externe. **Limite connue** : sur Vercel, chaque instance a son compteur, donc la limite est approximative. Supabase Auth applique aussi ses propres limites. |
| Dates reçues en ISO 8601 **avec fuseau**, stockées en UTC (`timestamptz`). | Une heure sans fuseau est ambiguë au changement d'heure. Le contrôle refuse aussi les dates impossibles, comme le 31 février, que JavaScript ferait glisser au 3 mars sans erreur. |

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
- **Principe de sécurité (décision du 2026-12-03, ticket T-21)** : l'API est le seul intermédiaire entre le site et Supabase. Le navigateur n'appelle que `/api/*` et ne reçoit jamais de clé ni d'URL Supabase. La session est gardée dans un cookie `httpOnly`. La RLS reste active en seconde ligne de défense.

## Tests
- Unitaires (`npm test`) : `node:test`, sans serveur ; testent la logique pure (`health`, `erreurs`, `validation`, `origine`, `limiteur` dans `server/utils/`).
- E2E (`npm run test:e2e`) : lancent `nuxt dev`, ouvrent un navigateur, enchaînent des étapes et des captures, puis écrivent `test-results/e2e/report.html`. Un scénario échoue aussi sur toute exception ou `console.error` de la page. Le scénario `03-securite` vérifie qu'un `POST` d'une autre origine reçoit 403 et que le HTML et le JavaScript reçus par le navigateur ne contiennent aucune trace Supabase (noms de variables, préfixes de clés, domaine).

Les commandes détaillées (installation, configuration, lancement, tests, déploiement Vercel) sont dans le [README](../README.md).

## Cas limites à couvrir (énoncé)
Durée nulle ou négative, réservation à cheval sur minuit, changement d'heure, deux demandes simultanées sur le même créneau, utilisateur dont le rôle change. Chacun a son ticket dans `BACKLOG.md`.

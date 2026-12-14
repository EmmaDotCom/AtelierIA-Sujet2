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
| `archive/emma/` | Pages, composants, middleware et scénario E2E de test d'Emma (`connexion-Emma`, `profil-Emma`, `GestionRolesEmma`, `CreationCompteEmma`, `connecte.js`), remplacés par le front de Xavier. Hors de `app/` : Nuxt, le lint et les tests les ignorent. Voir `archive/emma/README.md` pour les remettre. |
| `app/components/AppFormCompte.vue` | Formulaire de création de compte (e-mail, nom, rôle, mot de passe provisoire de 10 caractères) ; émet `creer`, l'API refait les contrôles. Utilisé par `/gestion/comptes`. |
| `server/api/` | Routes d'API : un fichier = une route, le suffixe indique la méthode (`health.get.js` → `GET /api/health`). |
| `server/middleware/` | Code exécuté avant chaque requête serveur : `origine.js` refuse en 403 les modifications de `/api/*` venant d'une autre origine (CSRF). |
| `server/utils/` | Code serveur partagé, jamais envoyé au navigateur, importé explicitement : `supabase.js` (clients Supabase public et administrateur, lisent `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY`), `health.js` (logique de santé), `erreurs.js` (format d'erreur unique, traduction des erreurs PostgreSQL), `validation.js` (contrôle des entrées), `origine.js` (décision CSRF), `limiteur.js` (limite de tentatives), `cookies.js` (noms et options des cookies de session), `regles/roles.js` (règles des rôles et permissions), `regles/profil.js` (profil renvoyé au navigateur). Ces fichiers sont purs et testés sans serveur. Fichiers qui utilisent Nuxt ou Supabase, testés de bout en bout : `supabase.js`, `session.js` (cookies, vérification du jeton par `verifyCredentials` de `@supabase/server`, renouvellement, chargement du profil actif), `route.js` (enrobage des routes : format d'erreur unique, lecture du corps) et `depots/profils.js` (seul endroit qui lit et écrit profils, rôles et comptes dans Supabase). |
| `app/pages/` | Pages du site : un fichier = une route (`index.vue` → `/`, `connexion/index.vue` → `/connexion` (choix du profil), `connexion/[role].vue` → `/connexion/etudiant` etc., `tableau-de-bord.vue`, `ressources.vue`, `planning.vue`, `compte.vue`, `acces-refuse.vue`, `[...slug].vue` (page introuvable, 404), `reservations/` (`nouvelle` : formulaire et planning modifiable côte à côte, liste, `[id]`), `enseignant/salles-tp.vue`, `gestion/` (`demandes`, `planning`, `roles`, `ressources/`, `historique`), `charte-graphique.vue` → `/charte-graphique`, catalogue des variables et composants à tenir à jour). |
| `server/api/` | Routes d'API : un fichier = une route, le suffixe indique la méthode (`health.get.js` → `GET /api/health`). |
| `server/utils/` | Code serveur partagé : `supabase.js` (clients Supabase public et administrateur, lisent `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY`) et `health.js` (logique de santé, testable seule). Jamais envoyé au navigateur. |
| `app/components/` | Composants Vue réutilisables, un par fichier (règle dans CLAUDE.md) : `AppButton` (variantes), `AppChamp` (libellé + erreur, parent de `AppInput` et `AppSelect`), `AppCheckbox`, `AppBadge` (statut), `AppCard`, `AppHeader`, `AppNavbar`, `AppFooter`, `AppPlanning` (grille jour x heure, parent de `AppCreneau`, cliquable), `AppChoixRole` (choix du profil), `AppAlerte` (bandeaux), `AppTable` (tableau à cellules personnalisables par slot), `AppModal` (fenêtre ou volet latéral, `<dialog>` natif), `AppStat` (chiffre clé et barre de quota), `AppTimeline` (frise de l'historique), `AppSemaine`, `AppPagination`, `AppFormRessource` (formulaire partagé création et modification), `AppCreneauEditable` (bloc de la demande, glissable, enfant de `AppPlanning`). `AppButton` accepte `to` (lien) et `grand`. Nuxt les importe automatiquement. |
| `app/assets/css/charte.css` | Charte graphique : variables (couleurs `--c-*`, tailles `--t-*`, espacements `--esp-*`, rayon), classes de statut `.statut--*`, styles de base (texte, focus, champs). Chargée sur toutes les pages par `nuxt.config.ts`. |
| `app/middleware/acces.global.js` | Middleware exécuté à chaque navigation : redirige vers `/connexion` selon `redirection()` (`app/utils/acces.js`, testée seule). Tant que l'authentification n'existe pas (T-06), seules `/connexion`, `/connexion/<rôle>`, `/charte-graphique` et `/api/*` sont accessibles. |
| `app/utils/roles.js` | Les trois rôles (`etudiant`, `enseignant`, `gestionnaire`, comme le schéma SQL) et leur libellé. |
| `app/composables/useSession.js` | Session réelle : lit la personne connectée dans `GET /api/profil` (état partagé `useState`, une seule lecture), `ouvrir(email, motDePasse)` appelle `POST /api/auth/connexion`, `fermer()` appelle `POST /api/auth/deconnexion`. Les cookies de session sont `httpOnly` (invisibles pour la page). `utilisateur` garde un personnage factice du rôle (id des réservations de maquette) avec le vrai nom. |
| `app/utils/` (autres) | `dates.js` (semaines, jours, UTC), `creneaux.js` (durée nulle ou négative, minuit, chevauchement, annulation à 24 h), `reservations.js` (vérification d'une demande : quota, TP, conflit, validation auto ou manuelle), `menus.js` (menu par rôle), `csv.js` (export sûr), `glisser.js` (calcul du glisser-déposer et du clavier, toujours un créneau d'au moins 1 h dans la plage), `donnees-maquette.js` (données factices, à remplacer par l'API). Tous purs et testés sans Nuxt. Attention : Nuxt auto-importe les exports de ce dossier, deux fichiers ne doivent pas exporter le même nom. |
| `app/utils/statuts.js` | Liste des statuts de réservation (validée, demandée, refusée, annulée) et leur libellé, partagée par badges, créneaux et page de charte. |
| `public/` | (À créer au besoin) fichiers statiques servis tels quels : images, favicon. Rien de secret. |
| `nuxt.config.ts` | Configuration Nuxt : titre, langue, en-têtes de sécurité. |
| `supabase/schema.sql` | Schéma de la base : tables, contraintes, triggers, fonctions, politiques RLS. Rejouable. |
| `supabase/premier-admin.sql` | Donne le rôle admin au premier compte, créé à la main dans Supabase. À faire une fois par projet. |
| `doc-public/base-de-donnees.md` | Guide de la base pour le front (Xavier) : diagramme, colonnes, permissions, réponses prévues de l'API, codes d'erreur. |
| `test/db/` | Tests de la base (`npm run test:db`) sur le projet Supabase **de test**, via ses clés et `@supabase/supabase-js` : `garde.js` (refuse tout projet autre que `SUPABASE_PROJET_TEST`), `outils.js` (comptes de test, connexion réelle, nettoyage), `roles.test.js`. |
| `test/unit/` | Tests unitaires des règles métier (`npm test`). |
| `test/e2e/` | Tests de bout en bout : `run.js` (lanceur), `harness.js` (démarre `nuxt dev` sur un port libre + navigateur), `report.js` (rapport), `scenarios/` (un fichier par parcours : redirection d'accueil, API santé, charte graphique, connexion, parcours étudiant, enseignant et gestionnaire ; `test/e2e/aides.js` = ouverture d'une session de maquette). |
| `test-results/e2e/` | Sorties des tests (ignoré par git) : `report.html`, `results.json`, captures. |
| `scripts/session-tokens.mjs` | Calcule les jetons consommés et le coût estimé par ticket, à partir des journaux locaux de Claude Code (`--since`, `--until`, `--json`). Lecture seule. Testé par `test/unit/session-tokens.test.js`. |
| `doc-public/` | Documents versionnés : sujets PDF et cette documentation. |
| `doc-prive/` | Documents privés, ignorés par git. |
| `vercel.json` | Indique à Vercel que le projet est Nuxt. |
| `eslint.config.js` | Règles de code NASA/JPL adaptées, pour le JS et les fichiers Vue. |
| `.env.example` | Liste commentée des variables d'environnement (modèle sans secret) : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (clé publique, soumise à la RLS), `SUPABASE_SECRET_KEY` (clé secrète, contourne la RLS, serveur uniquement), `SUPABASE_JWKS_URL` (facultative, future vérification des jetons), `SUPABASE_PROJET_TEST` (identifiant du projet de test, vide en production : autorise `npm run test:db`). Les trois premières sont exigées par `/api/health`. |
| `CLAUDE.md` | Règles de travail pour l'IA (fichier d'instructions exigé par le sujet). |
| `CARNET.md` | Carnet de bord IA : une ligne par ticket. |
| `BACKLOG.md` | User stories et tickets avec critères d'acceptation. |
| `TODO-audit.md` | To-do issu de l'audit du 2026-12-14 (cases cochées au fur et à mesure) ; les points « humain » (commits, audit oral) restent à faire par l'équipe. |
| `TODO.md` | Liste de travail d'Emma (back-end et architecture), par étapes avec une vérification entre chacune. |
| `app/pages/gestion/comptes.vue` | Création de compte (gestionnaire : étudiant et enseignant ; admin : tous les rôles), `POST /api/comptes`. `gestion/roles.vue` (admin seul) lit `GET /api/profils` et envoie `PATCH /api/profils/:id/role`. |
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
Guide détaillé pour le front (diagramme des tables, colonnes, matrice des permissions, réponses de l'API) : [base-de-donnees.md](base-de-donnees.md).
- **roles** : une table plutôt qu'un type enum (ticket T-14). Chaque rôle a un code (`etudiant`, `enseignant`, `gestionnaire`, `admin`), un libellé, une couleur de badge (façon Discord), un quota de réservations actives (étudiant 2, enseignant 5) et un rang. Une table permet d'ajouter un rôle sans `ALTER TYPE … ADD VALUE`, inutilisable dans la transaction qui l'ajoute.
- **permissions** et **permissions_role** : liste des permissions et attribution à chaque rôle. Le code et la RLS testent une permission avec `a_permission(code)`, jamais un nom de rôle.
- **profils** : un par compte Supabase Auth, porte **un** rôle. `actif = false` désactive le compte : il perd toutes ses permissions, mais reste dans l'historique.
- **ressources** : salles et matériel ; `salle_tp` (permission `reserver_salle_tp`, réservé aux salles par la contrainte `tp_seulement_salle`), `validation_requise` (sinon acceptation automatique).
- **reservations** : créneau `[debut, fin)`. La contrainte `creneau_valide` refuse durée nulle ou négative. La contrainte d'exclusion `pas_de_chevauchement` interdit deux réservations actives qui se recouvrent sur la même ressource ; l'intervalle est semi-ouvert, donc fin à 10 h et début à 10 h sont compatibles. Elle protège aussi contre deux demandes simultanées.
- **historique** (changements de statut) et **historique_roles** (changements de rôle) : une ligne par changement, avec l'acteur. Des triggers interdisent UPDATE, DELETE et TRUNCATE : non modifiables.
- **creer_reservation(utilisateur, ressource, debut, fin, maintenant)** et **changer_statut_reservation(acteur, reservation, action, motif, maintenant)** : seuls chemins d'écriture des réservations (clé secrète uniquement). Elles verrouillent le profil ou la réservation (`for update`), contrôlent droits, ressource active (RQ003), salle de TP (RQ002), quota des réservations non terminées (RQ001), transitions (RQ005) et délai de 24 h (RQ004), puis écrivent la réservation et la ligne d'historique dans la même transaction. `maintenant` vaut `now()` ; il n'est passé que par les tests pour rejouer le délai de 24 h.
- **changer_role(acteur, cible, nouveau_role)** : seul chemin pour changer un rôle. Elle exige `gerer_roles`, refuse de modifier son propre rôle, garde toujours un admin actif, et écrit `historique_roles`. Elle verrouille les admins avant tout contrôle, pour que deux rétrogradations simultanées passent l'une après l'autre. Seul le serveur (`service_role`) peut l'appeler. Le trigger `profils_role_protege` refuse toute autre modification de `profils.role`, même avec la clé secrète.
- **RLS** : chacun ne lit que son profil et ses réservations. Les personnes qui valident (`valider_reservation`) voient les réservations et les profils. L'historique demande `voir_historique`. Les écritures passent par l'API (clé secrète `SUPABASE_SECRET_KEY`), qui applique quota, droits et délai d'annulation.
- **Droits (GRANT)** : les projets Supabase récents n'accordent plus de droits automatiques sur les tables créées en SQL. Le schéma les donne donc explicitement : `service_role` (notre serveur) a tous les droits ; `authenticated` a la lecture seule, filtrée par la RLS ; `anon` n'a rien.
- Les dates sont stockées en `timestamptz` (UTC) : le changement d'heure et le passage de minuit ne posent pas de problème de stockage.

## API (`server/api/`)
- `GET /api/health` : renvoie 200 si les trois variables Supabase sont définies, 503 sinon (liste les noms manquants, jamais les valeurs). Les autres méthodes sont refusées (404).
- `POST /api/auth/connexion` (T-15) : corps `{ email, motDePasse }`. Vérifie auprès de Supabase Auth et range la session dans deux cookies `httpOnly`, `SameSite=Lax`, `Secure` hors local : `resa_acces` (jeton, environ 1 h) et `resa_renouvellement` (30 jours, chemin `/api`). Renvoie le profil. Erreurs : 401 `IDENTIFIANTS_INVALIDES` (même message que l'adresse existe ou non), 403 `COMPTE_DESACTIVE`, 429 au-delà de 5 tentatives par minute (adresse IP + e-mail).
- `POST /api/auth/deconnexion` : révoque la session chez Supabase et efface les cookies.
- `GET /api/profil` : `{ id, nom, role: { code, libelle, couleur }, permissions, quota: { max, utilise, restant }, rolesAttribuables }`. 401 sans session.
- `GET /api/profils` : liste des profils (permission `gerer_roles`).
- `PATCH /api/profils/:id/role` : corps `{ role }`. Erreurs : 403 `PERMISSION_MANQUANTE`, 409 `PROPRE_ROLE` ou `DERNIER_ADMIN`, 404. Passe par `changer_role` dans la base, qui écrit l'historique.
- `POST /api/comptes` (T-22) : corps `{ email, nom, role, motDePasse }` (10 caractères minimum). Réservé à la permission `inviter`. Le gestionnaire crée des étudiants et des enseignants, l'admin tous les rôles (sinon 403 `ROLE_NON_AUTORISE`). Adresse déjà prise : 409 `EMAIL_DEJA_UTILISE`.
- **Session** : chaque route protégée appelle `exigerUtilisateur(event)`. Le jeton du cookie est vérifié (signature JWKS, émetteur, audience `authenticated`) et renouvelé automatiquement s'il a expiré. Le profil et les permissions sont **relus en base à chaque requête**, donc un changement de rôle ou une désactivation s'applique tout de suite.
- `GET /api/ressources?type=salle|materiel` (T-17) : ressources actives, avec `reservable` (faux pour une salle de TP sans la permission `reserver_salle_tp`).
- `GET /api/ressources?toutes=1` (T-27) : toutes les ressources, inactives comprises ; permission `gerer_ressources` (gestionnaire, admin).
- `POST /api/ressources` (T-27) : corps `{ nom, type, salleTp?, validationRequise?, active? }` ; défauts : non TP, validation automatique, active. Réponse 201. Règles dans `server/utils/regles/ressources.js` : nom de 1 à 100 caractères, type `salle` ou `materiel`, booléens stricts, seule une salle peut être une salle de TP (400 `VALIDATION`).
- `PATCH /api/ressources/:id` (T-27) : modification partielle (au moins un champ, sinon 400) ; 404 `INTROUVABLE` si la ressource n'existe pas. Un changement de règle (validation, TP) ne touche pas les réservations déjà faites.
- `GET /api/roles` et `PATCH /api/roles/:code` (T-05) : liste des rôles avec leur quota ; corps `{ quota }` (entier de 1 à 1000), permission `gerer_roles` (admin). Un quota abaissé sous le nombre de réservations actives bloque seulement les nouvelles demandes (la fonction SQL `creer_reservation` relit le quota à chaque demande), rien n'est annulé.
- `GET /api/ressources/:id/occupation?semaine=AAAA-MM-JJ` (T-18) : créneaux occupés (début, fin, statut) de la semaine lundi-dimanche à l'heure de Paris, **sans l'identité** des demandeurs. 400 si la date est mal formée ou inexistante, 404 si la ressource est absente ou inactive.
- `POST /api/reservations` (T-02 à T-06, T-19) : corps `{ ressourceId, debut, fin }` (ISO avec fuseau). Ordre des contrôles : session, permission `reserver`, entrées, créneau (durée positive ; lundi-vendredi, 8 h-18 h Paris ; heures pleines ; un seul jour), ressource (active, TP), quota ; puis `creer_reservation` refait quota et chevauchement dans une transaction (deux demandes simultanées : une seule passe). 201 `{ id, statut }` (« validee » sans validation requise, sinon « demandee »). Erreurs : 400 `CRENEAU_INVALIDE` ou `HORS_HORAIRES`, 403 `SALLE_TP_INTERDITE`, 404, 409 `CRENEAU_PRIS`, `QUOTA_ATTEINT`, `RESSOURCE_INACTIVE`.
- `GET /api/reservations` : les réservations de la personne ; avec `valider_reservation`, celles de tout le monde avec le nom du demandeur.
- `POST /api/reservations/:id/valider|refuser|annuler` (T-04, T-07) : corps facultatif `{ motif }`. Valider et refuser exigent `valider_reservation` et l'état « demandee ». Annuler : le propriétaire ou un valideur, depuis « demandee » ou « validee », jusqu'à 24 h avant le début (exactement 24 h : permis), sinon 409 `ANNULATION_TARDIVE`. Réservation d'un autre sans droit de validation : 404 (rien n'est révélé). 409 `TRANSITION_INTERDITE` si l'état ne le permet pas.
- `GET /api/reservations/:id/historique` et `GET /api/historique` (T-08) : changements d'état ; le second exige `voir_historique`. Lecture seule : aucune route ne modifie ni ne supprime l'historique.
- **Horaires** : le BACKLOG (décision d'Emma) fixe lundi-vendredi, 8 h-18 h, heure de Paris, heures pleines ; le serveur applique cette règle (`server/utils/regles/reservations.js`). Les écrans (`app/utils/creneaux.js`) appliquent la même plage 8 h-18 h.
- **Principe de sécurité (décision du 2026-12-03, ticket T-21)** : l'API est le seul intermédiaire entre le site et Supabase. Le navigateur n'appelle que `/api/*` et ne reçoit jamais de clé ni d'URL Supabase. La session est gardée dans un cookie `httpOnly`. La RLS reste active en seconde ligne de défense.

## Connexion et rôles (sécurité)
- La page de connexion est unique (`/connexion/[role]`) : le rôle choisi n'est qu'une indication d'affichage et ne donne aucun droit. Le rôle réel est lu par le serveur dans la table `profils` après authentification ; si le profil choisi diffère du rôle du compte, la connexion est refusée (à implémenter avec T-06). Chaque route d'API vérifie le rôle réel à chaque requête, la RLS Supabase servant de filet final : modifier le rôle dans une requête ne donne donc aucun accès.

### Maquette des écrans (état actuel)
- Les écrans de réservation (ressources, planning, mes réservations, détail, nouvelle demande, tableau de bord, salles de TP, demandes, emploi du temps et historique du gestionnaire) lisent l'**API** : `app/utils/appels.js` (appels `$fetch` contrôlés), `app/utils/adaptateurs.js` (instants ISO <-> jour et heure de Paris, créneaux anonymes, historique) et `app/composables/useCharge.js` (chargement côté navigateur au montage, message d'erreur affiché). Depuis le 2026-12-14, `gestion/ressources` (liste, création, modification via `chargerToutesRessources`, `creerRessource`, `modifierRessource`) et la carte des quotas de `gestion/roles` (`chargerRoles`, `changerQuota`) lisent aussi l'API. Seule `/charte-graphique` reste sur les données factices de `app/utils/donnees-maquette.js` (« maintenant » figé au 9 décembre 2026).
- Connexion réelle : l'e-mail et le mot de passe partent vers `POST /api/auth/connexion` ; si le rôle du compte diffère du profil choisi, la session est refermée avec un message. Le middleware global lit le profil via l'API, puis applique `app/utils/acces.js` (4 rôles ; `/gestion/roles` réservé à l'admin). Ces règles ne sont qu'un confort : la protection est celle de l'API. Restent factices tant que le back d'Emma ne les fournit pas : ressources, réservations, quotas par rôle, historique.
- Les règles affichées (chevauchement, durée, quota, TP, annulation à 24 h) servent de confort dans le formulaire ; le serveur les refait toutes et son refus est affiché tel quel. Le quota et les droits viennent du profil renvoyé par le serveur.
- Horaires de réservation : lundi au vendredi, 8 h - 18 h (`validerHoraires` dans `app/utils/creneaux.js`, constantes `HEURE_OUVERTURE` et `HEURE_FERMETURE`), vérifiés par `evaluerDemande` ; le serveur refait ce contrôle (heure de Paris).
- Planning modifiable (`/reservations/nouvelle`) : date, début et fin du formulaire sont l'unique source, le bloc du planning en est une vue ; glisser ou tirer un bord écrit dans ces champs. Pas d'une heure, plage 8 h - 22 h, 7 jours ; pas de créneau à cheval sur minuit dans cet écran (la règle est dans `creneaux.js`).
- Choix de la maquette : salles de TP visibles mais grisées pour un étudiant ; créneaux à l'heure entière ; planning des autres affiché « Occupé » sans nom ; « gestion de salle » de l'enseignant = consulter et réserver les salles de TP.

## Tests
- Unitaires (`npm test`) : `node:test`, sans serveur ; testent la logique pure (`health`, `erreurs`, `validation`, `origine`, `limiteur`, `regles/roles` dans `server/utils/`, et le garde-fou `test/db/garde.js`).
- Base locale Docker : `supabase/config.jsonc` (projet Supabase CLI, signup fermé, Studio, Realtime et Storage désactivés), `supabase/seed.sql` (ressources de démonstration), `scripts/seed-demo.mjs` (un compte par rôle). `SUPABASE_PROJET_TEST=local` désigne cette pile (garde-fou `test/db/garde.js`).
- Base (`npm run test:db`) : passe par l'API Supabase du projet **de test**, comme le serveur (clé secrète) et comme un utilisateur connecté (clé publique et vrai jeton, donc RLS réelle). Le schéma doit avoir été exécuté dans le SQL Editor de ce projet. Les comptes et données de test sont supprimés à la fin, sauf ce qu'un historique non modifiable référence. Un garde-fou refuse de tourner si `SUPABASE_URL` ne correspond pas à `SUPABASE_PROJET_TEST`. Couvre : matrice des permissions, quotas, `changer_role` (permission, soi-même, dernier admin, rôle inconnu), trigger de protection du rôle, historiques non modifiables, chevauchement, durée nulle, RLS.
- E2E : l'API simulée (`test/e2e/api-simulee.js` et `api-simulee-reservations.js`) rejoue les routes de comptes et de réservations avec les règles du serveur et une horloge figée au 9 décembre 2026 (le harness fige aussi celle du navigateur) ; les scénarios 05 à 07 et 09 ne tournent qu'en mode simulé, 08, 10 et 11 (réservation par l'interface sur la base locale) qu'en mode réel.
- E2E (`npm run test:e2e`) : lancent `nuxt dev`, ouvrent un navigateur, enchaînent des étapes et des captures, puis écrivent `test-results/e2e/report.html`. Un scénario échoue aussi sur toute exception ou `console.error` de la page. Un scénario peut déclarer `erreursConsoleAttendues` (motifs) pour les refus volontaires de l'API que Chrome écrit en console (« Failed to load resource : 401 ») : seules celles-là sont ignorées. Deux modes d'API (`harness.js`) : **simulée** (aucun `.env` : `test/e2e/api-simulee.js`, chargé comme middleware Nitro quand `E2E_API_SIMULEE=1`, réutilise les vraies règles de `server/utils/regles/`) ou **réelle** (un `.env` ou `.env.local` existe ; forcer avec `E2E_API=simulee|reelle`). Les scénarios 04 à 07 tournent dans les deux modes, le 09 (admin) en simulé seulement, le 08 en réel seulement. Le scénario `08-api-connexion` (version d'Emma adaptée aux pages de Xavier) crée de vrais comptes sur le projet Supabase de test (il charge `.env` et exige `SUPABASE_PROJET_TEST`) et vérifie : 401 sans session, renvoi vers la connexion, mauvais mot de passe, limite de tentatives (429), cookie `httpOnly` invisible pour `document.cookie`, 403 pour un étudiant qui change un rôle, déconnexion, changement de rôle par un admin depuis la page, 409 sur son propre rôle, création de compte (9 caractères → 400, 10 → 201, doublon → 409), gestionnaire limité aux rôles étudiant et enseignant, compte désactivé refusé. Le scénario `03-securite` vérifie qu'un `POST` d'une autre origine reçoit 403 et que le HTML et le JavaScript reçus par le navigateur ne contiennent aucune trace Supabase (noms de variables, préfixes de clés, domaine).

Fichiers de tests ajoutés : `test/unit/regles-reservations.test.js` (règles pures, changement d'heure, 24 h pile), `test/db/reservations.test.js` (fonctions SQL sur un vrai PostgreSQL : bord à bord, chevauchement, durée nulle ou négative, quota 2 et 5, TP, validation, annulation, simultanéité, changement de rôle) et le scénario E2E `10-api-reservations` (mode réel).

Les commandes détaillées (installation, configuration, lancement, tests, déploiement Vercel) sont dans le [README](../README.md).

## Cas limites à couvrir (énoncé)
Durée nulle ou négative, réservation à cheval sur minuit, changement d'heure, deux demandes simultanées sur le même créneau, utilisateur dont le rôle change. Chacun a son ticket dans `BACKLOG.md`.

## Charte graphique « Notepro »

Visuel de Pronote (bandeau d'en-tête, onglets, lignes fines, cartes légères) avec les couleurs de Pronote Campus relevées sur son logo : corail `#ff5657` (`--c-marque`, grandes surfaces seulement : le blanc dessus n'a que 3,1:1) et jaune `#ffcd05` (`--c-jaune`, bloc de la demande en cours). Les boutons et liens utilisent un corail plus foncé (`--c-accent`, `--c-accent-fonce`) pour un contraste AA. Les valeurs sont dans `app/assets/css/charte.css` et présentées sur `/charte-graphique`. Ce n'est pas une reproduction de l'interface officielle : seul le style général en est repris.

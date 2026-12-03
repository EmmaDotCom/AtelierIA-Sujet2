# Changelog

Journal de **toutes** les modifications du dépôt, du plus récent au plus ancien. Mis à jour à chaque modification (règle dans [CLAUDE.md](CLAUDE.md)).
Format de chaque ligne : `- [Auteur] description`. Auteur : **Xavier** ou **Emma** (la personne qui a demandé ou fait la modification, pas l'outil d'IA).

## [Non publié]

### 2026-12-03
- [Emma] Étape 0 (T-13 architecture, socle de T-21 sécurité) : `server/utils/erreurs.js` (format d'erreur unique, traduction des erreurs PostgreSQL), `validation.js` (contrôle des entrées, dates ISO avec fuseau, refus du 31 février), `origine.js` et `server/middleware/origine.js` (CSRF : 403 sur modification venant d'une autre origine), `limiteur.js` (limite de tentatives, 429) ; 4 fichiers de tests unitaires (+31 tests) et scénario E2E `03-securite` (origine, aucune trace Supabase dans le code client) ; `getRequestHeader` déclaré dans `eslint.config.js` ; section « Architecture » (diagramme Mermaid, parcours, format d'erreur, décisions) dans documentation-projet.md.
- [Emma] Correction de la décision « salles uniquement » : salles et matériel sont conservés (énoncé) ; T-17 devient « Choix d'une ressource » (`GET /api/ressources?type=`), T-18 « Calendrier d'une ressource » (`/api/ressources/:id/occupation`), seed avec du matériel (BACKLOG.md, TODO.md).
- [Emma] Hypothèses confirmées et passées en décisions (BACKLOG.md, TODO.md) : seul l'admin invite un gestionnaire ou un admin, calendrier pour les salles uniquement, créneaux d'une heure du lundi au vendredi (8 h-18 h), invitation valable 7 jours.
- [Emma] Ticket T-21 « API intermédiaire entre le site et Supabase » (sécurité) ajouté à BACKLOG.md et TODO.md (étape 0) : le navigateur n'appelle que `/api/*`, session en cookie `httpOnly`, contrôle de l'origine, limite de tentatives, RLS en seconde ligne de défense. T-15 et T-16 adaptés. Principe noté dans documentation-projet.md.
- [Emma] Ajout de TODO.md : tâches back-end et architecture d'Emma par étapes (T-13 à T-20 et règles T-01 à T-08), vérification par Emma entre chaque étape, pages de test suffixées « -Emma » (le front revient à Xavier) ; documentation-projet.md mise à jour (arborescence).
- [Emma] BACKLOG.md : tickets T-13 à T-20 ajoutés (architecture, rôles et permissions avec un seul rôle par personne et un rôle admin, authentification, inscription sur invitation, choix d'une salle, calendrier des disponibilités 8 h-18 h, demande depuis le calendrier, données de démonstration) ; user stories, décisions et hypothèses à confirmer ajoutées.
- [Emma] CARNET.md : ligne T-12 et lien du commit de Xavier (95616e7) restaurés après le merge `af00f53`, qui les avait supprimés ; liens des commits ajoutés (95616e7 pour T-00, 645989c pour T-12).
- [Emma] T-12 : passage au nouveau format de clés Supabase : `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY` remplacent `SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY` (`server/utils/supabase.js`, `server/utils/health.js`) ; `SUPABASE_JWKS_URL` ajoutée, facultative ; `.env.example` commenté ; tests unitaires adaptés (+2 cas) ; le scénario E2E `02-api-sante` détecte aussi les préfixes `sb_publishable_` / `sb_secret_` ; README, CLAUDE.md, documentation-projet.md et commentaire de `supabase/schema.sql` mis à jour.
- [Emma] Ajout de la dépendance `@supabase/server` (`package.json`, `package-lock.json`).
- [Xavier] Suivi des jetons et du coût par ticket : script `scripts/session-tokens.mjs` (+ tests), règle ajoutée dans CLAUDE.md, colonnes « Jetons » et « Coût estimé » dans CARNET.md.
- [Xavier] Clôture du ticket T-00 (initialisation du projet) dans CARNET.md, avec jetons, coût et erreurs de l'IA relevées.
- [Xavier] Migration vers Nuxt 4 : `app/` (pages Vue), `server/` (API et utilitaires Supabase), `nuxt.config.ts` ; projet passé en modules ES ; `api/` et `public/index.html` supprimés ; `vercel.json` réduit au framework Nuxt.
- [Xavier] Tests adaptés à Nuxt : le harnais E2E lance `nuxt dev`, nouveau scénario `02-api-sante`, ESLint avec `eslint-plugin-vue`.
- [Xavier] README complet (prérequis, installation, configuration, lancement, tests, déploiement Vercel) ; CLAUDE.md et documentation-projet.md mis à jour.
- [Xavier] Initialisation du projet : dossiers `doc-public/` (sujets PDF) et `doc-prive/` (ignoré par git), `.gitignore`, `package.json`, ESLint.
- [Xavier] Ajout de CLAUDE.md : règles NASA/JPL « Power of 10 », interdiction à l'IA d'utiliser git, tests obligatoires.
- [Xavier] Ajout du banc de tests : tests unitaires (`node:test`) et E2E (Playwright, Chromium ou Edge) avec rapport HTML et captures.
- [Xavier] Choix du sujet 2 (Réservations, rôles et règles métier) après lecture des énoncés.
- [Xavier] Mise en place Vercel (`vercel.json`, `public/`, `api/health.js`) et Supabase (`supabase/schema.sql`, `.env.example`, client dans `api/_lib/`).
- [Xavier] Ajout de Changelog.md, CARNET.md, BACKLOG.md et de la documentation `doc-public/documentation-projet.md`.

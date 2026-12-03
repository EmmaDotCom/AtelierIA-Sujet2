# Changelog

Journal de **toutes** les modifications du dépôt, du plus récent au plus ancien. Mis à jour à chaque modification (règle dans [CLAUDE.md](CLAUDE.md)).
Format de chaque ligne : `- [Auteur] description`. Auteur : **Xavier** ou **Emma** (la personne qui a demandé ou fait la modification, pas l'outil d'IA).

## [Non publié]

### 2026-12-03
- [Xavier] T-14 : titre et sous-titre de `/connexion` centrés ; dans `AppChoixRole`, les boutons de gauche se partagent toute la hauteur (flex) pour atteindre les limites du bouton de droite.
- [Xavier] T-14 : pages de connexion. `/connexion` (choix du profil : Enseignant et Gestionnaire empilés à gauche, barre verticale, grand bouton Étudiant à droite) et `/connexion/<rôle>` (e-mail et mot de passe, sans sélecteur de rôle ; envoi sans effet tant que T-06 n'est pas fait). Toute adresse redirige vers `/connexion` (middleware `app/middleware/acces.global.js`, règles dans `app/utils/acces.js`, hors `/charte-graphique` et `/api`). Nouveaux : `app/utils/roles.js`, composant `AppChoixRole`, pages `app/pages/connexion/`. Modifiés : `AppButton` (props `to` et `grand`), `AppHeader` (prop `sansNavigation`), `app/app.vue` (masque la navbar sur la connexion), page `/charte-graphique` (+ section choix du profil, bouton lien et grand). Tests : `test/unit/acces.test.js` (+7 cas), scénario `04-connexion`, scénario `01-accueil` réécrit (l'accueil redirige désormais vers la connexion).
- [Xavier] CLAUDE.md : règle « Jamais d'émoji » ajoutée aux conventions.
- [Xavier] T-13 : charte graphique minimale et page `/charte-graphique`. Nouveaux : `app/assets/css/charte.css` (variables couleurs, texte, espacements, statuts ; styles de base), `app/utils/statuts.js`, composants `AppButton`, `AppChamp`, `AppInput`, `AppSelect`, `AppCheckbox`, `AppBadge`, `AppCard`, `AppHeader`, `AppNavbar`, `AppFooter`, `AppPlanning`, `AppCreneau`, page `app/pages/charte-graphique.vue`, scénario E2E `03-charte-graphique`. Modifiés : `nuxt.config.ts` (chargement du CSS), `app/app.vue` (gabarit en-tête / pied de page), `app/pages/index.vue` (`<main>` → `<section>`), `test/e2e/run.js` (captures en page entière).
- [Xavier] CLAUDE.md : nouvelle section « Composants » (un composant par fichier, zéro duplication, parent / enfant sur confirmation humaine, tout composant ajouté à `/charte-graphique`).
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

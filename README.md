# AtelierIA-Sujet2

Projet de cours « Atelier Coder avec l'IA générative » (DEVE561), par Xavier et Emma.
**Sujet 2 : réservations de salles et de matériel, avec rôles (étudiant, enseignant, gestionnaire) et règles métier.**

Stack : [Nuxt 4](https://nuxt.com) (Vue 3), routes serveur Nuxt (`server/`), base [Supabase](https://supabase.com), déploiement [Vercel](https://vercel.com).

## Prérequis

- [Node.js](https://nodejs.org) 22 ou plus récent (`node --version`)
- Un navigateur Chromium ou Microsoft Edge (pour les tests E2E)
- Un projet Supabase (gratuit) pour la base de données

## Installation

```bash
git clone <url-du-depot>
cd AtelierIA-Sujet2
npm install
```

`npm install` installe aussi Nuxt et génère ses fichiers de types (`nuxt prepare`, lancé automatiquement).

## Configuration

1. Copier le modèle de variables d'environnement :
   ```bash
   cp .env.example .env        # Windows PowerShell : Copy-Item .env.example .env
   ```
2. Renseigner dans `.env` les valeurs de Supabase (Project Settings > API Keys) : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (clé `sb_publishable_…`, ex-« anon ») et `SUPABASE_SECRET_KEY` (clé `sb_secret_…`, ex-« service_role », serveur uniquement). `SUPABASE_JWKS_URL` est facultative pour l'instant (vérification des jetons, quand l'authentification sera codée). Vérifier avec `npm run dev` puis http://localhost:3000/api/health (200 = configuration complète, 503 = liste des variables manquantes). Le fichier `.env` est ignoré par git : ne jamais le commiter ni le coller dans un prompt IA.
3. Créer les tables : ouvrir Supabase > SQL Editor, coller le contenu de `supabase/schema.sql` et l'exécuter (le script peut être rejoué sans risque).
4. Créer le premier admin (personne ne peut s'inscrire seul ; les comptes sont créés par un gestionnaire ou un admin) : Supabase > Authentication > Users > *Add user* (e-mail, mot de passe de 10 caractères minimum, *Auto Confirm User*), puis exécuter `supabase/premier-admin.sql` dans le SQL Editor après y avoir mis l'adresse et le nom. Se connecter ensuite sur http://localhost:3000/connexion-Emma (page de test).

## Lancer l'application

```bash
npm run dev          # serveur de développement : http://localhost:3000
npm run build        # compilation de production
npm run preview      # exécute la version compilée
```

Vérifier la configuration : ouvrir http://localhost:3000/api/health (réponse 200 si les trois variables sont définies, 503 sinon).

## Tester

```bash
npm test             # tests unitaires (règles métier), rapides, sans réseau
npm run test:e2e     # tests de bout en bout dans un navigateur (Chromium, repli sur Edge)
npm run lint         # contrôle du style et des règles de code (doit être sans erreur)
npm run test:db      # tests de la base sur le projet Supabase DE TEST (voir ci-dessous)
```

### Base locale avec Docker (sans compte Supabase)
Docker Desktop doit tourner. La base locale est jetable et sert à tout tester sans toucher au cloud.
```bash
npx -y supabase@latest start        # télécharge les images la 1re fois (quelques minutes), config : supabase/config.jsonc
```
Puis, une seule fois :
1. Créer `.env` avec les valeurs affichées par `npx -y supabase@latest status -o env` : `SUPABASE_URL=http://127.0.0.1:54321`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, et `SUPABASE_PROJET_TEST=local`.
2. Appliquer le schéma et les données : `docker exec -i supabase_db_AtelierIA-Sujet2 psql -U postgres -v ON_ERROR_STOP=1 < supabase/schema.sql`, puis la même commande avec `supabase/seed.sql` (`supabase start` n'exécute pas `schema.sql` seul ; `schema.sql` et `seed.sql` se rejouent sans risque).
3. Créer un compte par rôle : `npm run seed:demo` (adresses `etudiant@`, `enseignant@`, `gestionnaire@`, `admin@demo.example.com`, mot de passe affiché par le script ; refuse toute base qui n'est pas locale ou de test).
Arrêter : `npx -y supabase@latest stop`.

### Tests de la base (`npm run test:db`)
Ils tournent sur le **projet Supabase de test** (celui de `SUPABASE_URL` dans `.env`), avec ses clés : aucun autre outil.
1. Dans le projet de test, ouvrir **SQL Editor**, coller `supabase/schema.sql` et l'exécuter.
2. Dans `.env`, renseigner les 4 variables de ce projet, plus `SUPABASE_PROJET_TEST=<ref>` : la partie `<ref>` de `https://<ref>.supabase.co` (ou `local` pour la base Docker ci-dessus).
3. Lancer `npm run test:db`.

Les tests créent de vrais comptes (`test-…@example.com`) et des données. Ils suppriment ce qui peut l'être à la fin. Les lignes d'historique, non modifiables par conception, et les comptes qu'elles citent restent dans la base de test. Garde-fou : si `SUPABASE_PROJET_TEST` est vide (production, Vercel) ou ne correspond pas à `SUPABASE_URL`, les tests refusent de tourner.

Le scénario E2E `08-api-connexion` (mode réel, détecté par la présence d'un `.env` ou `.env.local`) a besoin du projet Supabase de test (`.env` complet, `SUPABASE_PROJET_TEST` renseigné, `schema.sql` exécuté) : il y crée puis supprime ou désactive des comptes de test.
Le test E2E démarre lui-même l'application ; il produit un rapport avec captures d'écran : `test-results/e2e/report.html` (ouvrir dans le navigateur).
Sans `.env`, l'API est simulée (`test/e2e/api-simulee.js`) : aucun secret n'est requis ; forcer un mode avec `E2E_API=simulee` ou `E2E_API=reelle`.
Options : `npm run test:e2e -- --only=01-accueil`, `npm run test:e2e -- --headed` (navigateur visible) ; variables `E2E_BROWSER=msedge|chrome`, `CHROMIUM_PATH=<exécutable>`.
Si Chromium de Playwright n'est pas installé : `npx playwright install chromium` (sinon Edge est utilisé automatiquement sous Windows).

## Déployer sur Vercel

1. Sur vercel.com : *Add New > Project*, importer le dépôt (Nuxt est détecté automatiquement, aucun réglage de build).
2. Dans *Settings > Environment Variables*, ajouter `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY`.
3. Déployer, puis vérifier `https://<votre-domaine>/api/health`.

## Documentation

- [doc-public/documentation-projet.md](doc-public/documentation-projet.md) : explication de chaque partie du projet
- [CLAUDE.md](CLAUDE.md) : règles de travail pour l'IA
- [Changelog.md](Changelog.md) : journal des modifications (Xavier / Emma)
- [CARNET.md](CARNET.md) : carnet de bord IA
- [BACKLOG.md](BACKLOG.md) : user stories et tickets
- `doc-public/` : énoncé du sujet et du cours (PDF)

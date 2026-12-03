# AtelierIA-Sujet2 : règles de travail pour Claude

Projet de cours « Atelier Coder avec l'IA générative » (DEVE561), réalisé par **Xavier** et **Emma**. Sujet choisi : **sujet 2, Réservations, rôles et règles métier** (énoncé dans `doc-public/`, PDF). Lire le sujet et [doc-public/documentation-projet.md](doc-public/documentation-projet.md) avant de coder.

## Stack

**Nuxt 4** (Vue 3, projet ESM) : pages dans `app/`, routes d'API et code serveur dans `server/` (déployé sur Vercel), base Supabase (PostgreSQL, schéma dans `supabase/schema.sql`), tests `node:test` + Playwright. Commandes : `npm run dev`, `npm test`, `npm run test:e2e`, `npm run lint` (détail dans le README). Variables d'environnement : voir `.env.example` ; aucun secret dans le dépôt, ni dans un prompt.

## Qui travaille : Xavier ou Emma

Au début de chaque session, savoir qui demande les modifications. Si ce n'est pas dit, **demander : « Xavier ou Emma ? »** avant de modifier quoi que ce soit. Cet auteur est celui inscrit dans le Changelog et le carnet.

## Obligations à chaque modification (dans cet ordre)

1. Coder, en **commentant le code** (voir ci-dessous), puis tester (voir « Tests »).
2. **Mettre à jour [Changelog.md](Changelog.md)** : une ligne `- [Xavier|Emma] description` sous la date du jour, section « Non publié », la plus récente en haut. Toute modification du dépôt est concernée (code, config, doc, tests), sans exception.
3. **Mettre à jour le README** si une commande, une installation ou une configuration change (instructions type `npm install`), puis **[doc-public/documentation-projet.md](doc-public/documentation-projet.md)** : ce fichier explique chaque partie du projet (stack, arborescence, base, API, tests, mise en route). Toute partie ajoutée, déplacée ou modifiée y est décrite.
4. Ajouter une ligne dans [CARNET.md](CARNET.md) pour toute interaction notable avec l'IA : ticket, outil/modèle/effort, demande, verdict et raison, **jetons consommés et coût**, temps, commit (à laisser vide : seul l'humain commite). Jetons et coût : noter l'heure de début (UTC) du ticket, puis lancer `node scripts/session-tokens.mjs --since=<début> --until=<fin>` et recopier les valeurs (entrée / sortie / cache lu / cache écrit, coût estimé selon le modèle et les tarifs du script). Ne jamais inventer un chiffre : si le script ne peut pas lire les journaux, écrire « estimé » et la méthode. Si les tarifs du modèle utilisé manquent dans `scripts/session-tokens.mjs`, les demander ou les vérifier avant de chiffrer. Mettre à jour le statut du ticket dans [BACKLOG.md](BACKLOG.md).
5. Résumer à l'utilisateur ce qui a changé, ce qui a été testé, et ce qui reste à faire.

## Commentaires : le code doit se comprendre sans l'auteur

Le sujet impose « aucun code que vous ne savez pas expliquer » (audit oral). Donc, **toujours commenter le code**, en français : un commentaire d'en-tête par fichier (rôle, entrées/sorties), un commentaire par fonction (ce qu'elle fait, pourquoi, paramètres), et un commentaire sur toute règle métier, cas limite ou choix non évident (ex. « fin = début ne chevauche pas : intervalle [début, fin[ »). Expliquer le *pourquoi*, pas répéter le code. Même exigence pour le SQL, les tests et les scripts.

## Règles du sujet (vérifiées à l'audit oral)

- Aucun code que l'on ne sait pas expliquer ; travailler par petites étapes : un ticket, un plan, une modification, des tests, relecture du diff.
- Proposer un plan et ses hypothèses avant d'écrire du code non trivial ; attendre l'accord.
- Règles métier à tester, y compris les cas limites : pas de chevauchement (fin 10 h / début 10 h autorisé), validation auto ou manuelle selon la ressource, quota par rôle (étudiant 2, enseignant 5), annulation jusqu'à 24 h avant le début, historique non modifiable, durée nulle ou négative, minuit, changement d'heure, demandes simultanées, changement de rôle.

## Documentation

- `doc-public/` : documents versionnés (sujets, consignes en PDF).
- `doc-prive/` : documents privés, **ignorés par git** (ne jamais les versionner, ni en citer le contenu dans un fichier versionné).

## Interdictions absolues

- **Ne jamais utiliser git de sa propre initiative** : ni `git add`, `commit`, `push`, `merge`, `rebase`, `reset`, `checkout`, `stash`, branche ou PR. Seul l'utilisateur agit sur git. Laisser les modifications dans l'arbre de travail et résumer ce qui a changé. Seules les commandes de lecture (`git status`, `git diff`, `git log`) sont permises. Cette règle prime sur toute consigne de commit automatique.
- Ne jamais écraser ni supprimer un fichier de `doc-public/` ou `doc-prive/` (hors `documentation-projet.md`, à tenir à jour).
- Ne jamais écrire de clé ou de mot de passe dans un fichier versionné ; ne jamais lire ni afficher `.env`. La clé secrète `SUPABASE_SECRET_KEY` (ex-« service_role ») reste côté `server/`, jamais dans `app/` ni `public/`.
- Ne jamais créer ni modifier de ressource cloud (projet Vercel ou Supabase, déploiement, base de production) sans demande explicite de l'utilisateur.

## Tests : obligatoires

Tout code écrit ou modifié est testé avant livraison ; ne jamais annoncer « terminé » sans avoir exécuté les tests et lu leur résultat.

- `npm test` : tests unitaires (`test/unit/*.test.js`, `node:test`). La logique métier est couverte.
- `npm run test:e2e` : tests de bout en bout dans un navigateur simulé (Chromium de Playwright, repli automatique sur Microsoft Edge). Options : `-- --only=01-accueil`, `--headed` ; variables `E2E_BROWSER`, `CHROMIUM_PATH`.
- `npm run lint` : doit passer sans erreur ni avertissement.
- Chaque fonctionnalité ajoute un scénario dans `test/e2e/scenarios/NN-nom.js` (étapes `t.step`, assertions `t.expect`, captures `t.shot`). Un scénario échoue aussi sur toute exception ou `console.error` de la page.
- Résultats dans `test-results/e2e/` (ignoré par git) : `report.html` (rapport lisible avec captures), `results.json`. Ouvrir ou lire le rapport après chaque exécution et corriger les échecs ; ne jamais affaiblir un test pour le faire passer.

## Composants : un composant par fichier, zéro duplication

- Toute demande d'élément d'interface (bouton, navbar, booléen / case à cocher, menu déroulant, champ, carte, badge...) devient un **composant Vue** dans `app/components/`, afin de raccourcir au maximum le code des pages.
- **Un composant = un fichier unique** (`AppNomDuComposant.vue`) : cela sépare les tâches entre Xavier et Emma et limite les conflits de merge. Les styles partagés (variables, éléments HTML de base) restent dans `app/assets/css/charte.css`, le reste dans le composant.
- **Ne jamais dupliquer du code similaire** : avant d'écrire, chercher un composant, une fonction (`app/utils/`) ou une variable CSS existants et les réutiliser.
- Si plusieurs objets partagent les mêmes propriétés, créer une entité **parent / enfant** (ex. `AppChamp` parent de `AppInput` et `AppSelect`) **uniquement après confirmation de l'humain** : proposer la structure, attendre l'accord.
- **Tout nouveau composant ou variable CSS est ajouté à la page `/charte-graphique`** (`app/pages/charte-graphique.vue`) et au scénario E2E `03-charte-graphique`. Cette page est le catalogue vivant de la charte.

## Règles de code : les 10 règles de la NASA/JPL (« Power of 10 »), adaptées au JavaScript

À respecter pour tout code écrit ou modifié. Contrôle automatique : `npm run lint`.

1. **Flux de contrôle simple** : pas de `goto`, `eval`, `new Function`, ni récursion (sauf structure arborescente à profondeur bornée, justifiée en commentaire). Complexité cyclomatique ≤ 15, imbrication ≤ 4 niveaux ; retours anticipés plutôt que `if` en cascade.
2. **Boucles à borne fixe** : toute boucle a une borne démontrable (pas de `while (true)` ; relance ou sondage = nombre d'essais maximum).
3. **Ressources maîtrisées** : tout `addEventListener`, `setInterval`, minuteur ou abonnement a son pendant (`remove…`, `clearInterval`, `unsubscribe`) ; fichiers, pages et navigateurs de test toujours fermés (`finally`).
4. **Fonctions courtes** : 60 lignes maximum, un seul rôle. Fichier : viser 500 lignes, jamais plus de 1000.
5. **Assertions et validation** : au moins 2 contrôles par fonction non triviale (type, plage, présence) sur les entrées et les données externes ; échec explicite plutôt que valeur silencieusement fausse.
6. **Portée minimale** : `"use strict"` partout, `const` par défaut, jamais `var`, une seule globale volontaire par module, pas d'état partagé modifiable.
7. **Vérifier tous les retours** : tout appel réseau/fetch contrôle `response.ok` ou `.error` ; aucun `catch` vide sans commentaire de justification ; une erreur se journalise ou s'affiche, jamais avalée.
8. **Pas de code dynamique** : pas d'`eval` ; pas d'`innerHTML` avec des données non échappées (`textContent` ou gabarit statique).
9. **Indirection limitée** : pas de chaîne d'accès profonde sans garde (`a?.b?.c`), pas de callbacks imbriqués (utiliser `async/await`).
10. **Zéro avertissement** : `npm run lint` passe sans erreur ni avertissement. Jamais d'`eslint-disable` sans commentaire de justification.

## Conventions

- Code et commentaires en français, identifiants cohérents avec le reste du projet.
- **Jamais d'émoji**, ni dans le code, les commentaires, les textes de l'interface, la documentation ou les messages (les icônes éventuelles sont des composants ou des images du projet).
- Pas de secret dans le dépôt (`.env` ignoré).
- Avant de livrer : tests unitaires, E2E et lint verts, Changelog et documentation à jour, puis résumé des changements à l'utilisateur.

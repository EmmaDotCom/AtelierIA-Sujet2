# Carnet de bord IA

Une ligne par ticket, remplie au fil de l'eau (obligatoire : une interaction notable avec l'IA = une ligne).
Verdict : **accepté** (tel quel), **corrigé** (résultat modifié) ou **rejeté** (jeté) : toujours avec la raison.
Ne jamais coller de secret, clé d'API, mot de passe ou donnée personnelle dans un prompt.

## Jetons et coût (obligatoire à chaque ticket)

Pour chaque ticket, relever les jetons consommés et le coût :

```bash
node scripts/session-tokens.mjs --since=<heure de début du ticket en UTC, ex. 2026-12-03T08:17:00Z> --until=<heure de fin>
```

Le script lit les journaux locaux de Claude Code (propres à chaque poste) et sort : appels, jetons d'entrée, de sortie, de cache lu/écrit, et le coût estimé. Recopier ces valeurs dans le tableau.
Tarifs (dollars par million de jetons, source : référence API Anthropic, cache du 2026-11-03, **à revérifier**) : Sonnet 5.5 = 2 entrée, 10 sortie, 0,10 cache lu ; l'écriture de cache est comptée 2 x l'entrée (1 h) ou 1,25 x (5 min), hypothèse standard. Le coût est une **estimation** : seule la facture ou l'abonnement fait foi. Un ticket mené avec un autre outil (Copilot, Codex…) sans journal lisible : indiquer « estimé » et la méthode.

## Tableau

| Ticket | Auteur | Outil, modèle, effort | Ce que j'ai demandé | Verdict et raison | Jetons (entrée / sortie / cache lu / cache écrit) | Coût estimé | Temps estimé → réel | Commit |
|--------|--------|-----------------------|---------------------|-------------------|--------------------------------------------------|-------------|---------------------|--------|
| T-00 | Xavier | Claude Code, Sonnet 5.5, effort par défaut | Initialiser le projet : dossiers doc, CLAUDE.md, banc de test E2E avec rapport HTML, lecture des sujets, Changelog/carnet/backlog, Vercel + Supabase, migration Nuxt | **Corrigé** : structure acceptée après 3 corrections de l'IA (voir ci-dessous). À relire par l'équipe avant le commit | 76 / 45 831 / 3 156 399 / 145 964 (35 appels, hors dernier échange) | ≈ 1,36 $ | ? → ≈ 35 min (de 08:17 à 08:52 UTC, 2026-12-03) | [95616e7](https://github.com/EmmaDotCom/AtelierIA-Sujet2/commit/95616e798060e3f6e4b24f582077cc197b8da409) |
| T-12 | Emma | Claude Code, Opus 5.5, effort par défaut | Vérifier l'installation de `@supabase/server`, configurer `.env`, puis adopter les nouveaux noms de clés Supabase (publishable / secret) dans le code, les tests et la doc | **Accepté** après plan validé par Emma ; cause du 503 trouvée : `.env` aux nouveaux noms alors que le code lisait les anciens. Relu et commité par Emma | 28 / 6 963 / 834 654 / 17 167 (13 appels, de 10:19 à 10:21 UTC ; échanges de diagnostic précédents non comptés) | ≈ 0,44 $ (tarifs Opus 5.5 du script, à revérifier) | ? → ≈ 35 min avec le diagnostic (09:45 à 10:21 UTC, 2026-12-03) | [645989c](https://github.com/EmmaDotCom/AtelierIA-Sujet2/commit/645989c3ff071af2e3f955cefdcefbdd748cd916) |
| T-13 | Xavier | Claude Code, Sonnet 5.5, effort par défaut | Charte graphique minimale (connexion, planning, formulaire, boutons, header, navbar, footer, paramètres), page `/charte-graphique`, règle « composants » dans CLAUDE.md | **Accepté** après plan validé ; rendu vérifié sur capture. Corrections de l'IA : `useHead` non reconnu par le lint (import `#imports`), capture E2E limitée au haut de page (passée en page entière) | 26 / 18 873 / 918 822 / 33 349 (12 appels, depuis 11:00 UTC ; dernier échange non compté) | ≈ 0,41 $ (tarifs Sonnet 5.5 du script) | ? → ≈ 10 min (11:00 à 11:10 UTC, 2026-12-03) | |
| T-14 | Xavier | Claude Code, Sonnet 5.5, effort par défaut | Pages de connexion par profil (choix à gauche / droite, formulaire sans sélecteur), redirection initiale vers `/connexion`, question de sécurité (une page ou une par rôle), règle « pas d'émoji » | **Accepté** après plan et trois choix validés. Corrections de l'IA : le middleware redirigeait aussi `POST /api/health` (test d'API cassé, `/api` exclu), le libellé « Étudiant » n'était pas centré (priorité CSS d'`AppButton`) | 16 / 14 440 / 740 719 / 15 364 (7 appels, depuis 11:28 UTC, heure de début estimée ; dernier échange non compté) | ≈ 0,28 $ (tarifs Sonnet 5.5 du script) | ? → ≈ 15 min (estimé) | |
| T-15 à T-18 | Xavier | Claude Code, Sonnet 5.5, effort par défaut | Réaliser le to-do des pages (maquette) en suivant : lire le projet, lire la tâche, coder, tests unitaires, tests E2E, vérification, correction, notes | **Accepté** après vérification des captures. Corrections de l'IA : doublon d'auto-import Nuxt `quotaUtilise` (le « warning » de l'écran, vu au build), dates inexistantes acceptées par V8 (2026-02-30), `/api/...` inconnue devenue 200 à cause de la page `[...slug]`, sélecteurs E2E faux (`data-testid` tombe sur l'`<input>`), téléchargement CSV qui plantait Playwright (remplacé par une interception) | 78 / 99 533 / 7 886 125 / 230 295 (38 appels, depuis 13:10 UTC ; dernier échange non compté) | ≈ 2,71 $ (tarifs Sonnet 5.5 du script) | ? → ≈ 25 min (estimé) | |
| T-19 | Xavier | Claude Code, Sonnet 5.5, effort par défaut | Page de nouvelle réservation : formulaire à gauche (1/3), planning à droite (2/3), créneaux pris en gris, demande colorée, modification par le formulaire ou en glisser-déposer avec bords début et fin | **Accepté** après vérification des captures. Écarts décidés par l'IA, annoncés : pas d'une heure, case « lendemain » retirée de ce formulaire, ajout du clavier. Corrections : rendu trop serré (texte coupé, boutons empilés) vu sur capture, pastilles de légende qui dupliquaient les couleurs de statut | 24 / 35 266 / 2 823 358 / 40 167 (10 appels, depuis 13:40 UTC estimé ; dernier échange non compté) | ≈ 0,80 $ (tarifs Sonnet 5.5 du script) | ? → ≈ 15 min (estimé) | |

### Détail T-15 à T-18 : points d'attention
- La session de maquette (cookie) et le middleware d'accès ne sécurisent rien : à remplacer par Supabase Auth, avec contrôle du rôle côté serveur (T-06).
- Les règles d'affichage (`creneaux.js`, `reservations.js`) devront être refaites côté serveur ; les tests unitaires serviront de modèle.
- Un test E2E échoue sur tout `console.error` : un vrai document 404 en génère un, d'où une navigation interne pour cette vérification, plus un contrôle du code HTTP par requête.
- Un test en cours d'écriture a trouvé un vrai défaut : V8 accepte « 2026-02-30 » (devient le 2 mars) ; `versMillisecondes` relit maintenant la date pour la comparer.
- Les tests E2E tournent avec `NUXT_IGNORE_LOCK=1` tant qu'un serveur de dev est déjà lancé sur le poste.

### Détail T-12 : points d'attention
- Les tests E2E ne démarraient pas tant que le `npm run dev` d'Emma tournait (verrou Nuxt « Another Nuxt dev server is already running ») : lancés avec `NUXT_IGNORE_LOCK=1`, sans arrêter son serveur.
- Chromium de Playwright absent sur ce Mac (et pas d'Edge) : tests lancés avec `E2E_BROWSER=chrome` (Google Chrome installé).
- L'IA n'a jamais lu `.env` : le diagnostic s'est fait par `/api/health` (noms des variables manquantes) et la taille du fichier.

### Détail T-00 : ce que l'IA a mal fait, et comment c'est apparu
- Elle a supposé que Nuxt répond **405** aux méthodes non GET : le test E2E a montré **404**. Commentaire et test corrigés.
- Le scénario d'accueil attendait `networkidle`, jamais atteint car le serveur de dev Nuxt garde une connexion ouverte (timeout au test) : remplacé par l'attente du titre.
- Elle a lancé un `git mv`, interdit par les règles du projet (aucun effet, car fichier non suivi) : détecté par `git status`, règle rappelée.

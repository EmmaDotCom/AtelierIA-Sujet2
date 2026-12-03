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
| T-13 à T-20 (planification) | Emma | Claude Code, Opus 5.5, effort par défaut | Faire une todo pour la partie back : rôles façon Discord (étudiant, professeur, gestionnaire, admin), calendrier 8 h-18 h par salle avec demande de réservation, inscription sur invitation par e-mail, architecture du projet | **Accepté** après questions : un rôle par personne, calendrier par salle sans identité, invitation par gestionnaire et admin. L'IA a relevé le conflit entre 8 h-18 h et le cas « minuit » de l'énoncé, ajouté aux hypothèses. Aucun code écrit | 16 / 9 859 / 286 710 / 16 422 (6 appels, de 10:58 à 11:05 UTC ; heure de début approximative) | ≈ 0,39 $ (tarifs Opus 5.5 du script, à revérifier) | ? → ≈ 10 min | |
| TODO.md | Emma | Claude Code, Opus 5.5, effort par défaut | Créer TODO.md avec les tâches back-end par étapes, une vérification d'Emma entre chaque étape, des pages de test simples suffixées « -Emma » (front = Xavier) | **Accepté**, à relire par Emma | 2 / 2 888 / 69 932 / 408 (1 appel journalisé à 11:16 UTC ; partiel, les derniers appels n'étaient pas encore écrits) | ≈ 0,08 $ (partiel) | ? → ≈ 2 min (11:15 à 11:17 UTC) | |
| T-21 (planification) | Emma | Claude Code, Opus 5.5, effort par défaut | Ajouter une API entre Supabase et le site pour la sécurité | **Accepté**, à relire par Emma. L'IA a constaté que le navigateur n'appelait déjà pas Supabase, puis a précisé ce que cela implique : session en cookie `httpOnly`, protection CSRF, limite de tentatives, RLS conservée. Aucun code écrit | 6 / 3 785 / 151 527 / 1 628 (2 appels de 11:22 à 11:22 UTC ; partiel) | ≈ 0,12 $ (partiel) | ? → ≈ 2 min | |
| T-13 + T-21 (étape 0) | Emma | Claude Code, Opus 5.5, effort par défaut | Réaliser l'étape 0 selon le plan validé : architecture (doc et diagramme), format d'erreur, validation, protection CSRF par l'origine, limiteur, test « aucune clé côté navigateur » | **En attente de vérification par Emma**. Tests : 37 unitaires, 3 E2E, lint verts. L'IA a corrigé elle-même un défaut repéré pendant les tests : `new Date("2026-02-31")` glisse au 3 mars sans erreur, d'où un contrôle du jour du calendrier et un test | 38 / 28 935 / 1 846 195 / 44 044 (17 appels, de 11:29 à 11:35 UTC) | ≈ 1,30 $ (tarifs Opus 5.5 du script, à revérifier) | ? → ≈ 6 min | |

### Détail T-12 : points d'attention
- Les tests E2E ne démarraient pas tant que le `npm run dev` d'Emma tournait (verrou Nuxt « Another Nuxt dev server is already running ») : lancés avec `NUXT_IGNORE_LOCK=1`, sans arrêter son serveur.
- Chromium de Playwright absent sur ce Mac (et pas d'Edge) : tests lancés avec `E2E_BROWSER=chrome` (Google Chrome installé).
- L'IA n'a jamais lu `.env` : le diagnostic s'est fait par `/api/health` (noms des variables manquantes) et la taille du fichier.

### Détail T-00 : ce que l'IA a mal fait, et comment c'est apparu
- Elle a supposé que Nuxt répond **405** aux méthodes non GET : le test E2E a montré **404**. Commentaire et test corrigés.
- Le scénario d'accueil attendait `networkidle`, jamais atteint car le serveur de dev Nuxt garde une connexion ouverte (timeout au test) : remplacé par l'attente du titre.
- Elle a lancé un `git mv`, interdit par les règles du projet (aucun effet, car fichier non suivi) : détecté par `git status`, règle rappelée.

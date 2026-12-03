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

### Détail T-00 : ce que l'IA a mal fait, et comment c'est apparu
- Elle a supposé que Nuxt répond **405** aux méthodes non GET : le test E2E a montré **404**. Commentaire et test corrigés.
- Le scénario d'accueil attendait `networkidle`, jamais atteint car le serveur de dev Nuxt garde une connexion ouverte (timeout au test) : remplacé par l'attente du titre.
- Elle a lancé un `git mv`, interdit par les règles du projet (aucun effet, car fichier non suivi) : détecté par `git status`, règle rappelée.

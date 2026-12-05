# Base de données : guide pour le front

> Rédigé par Emma (back-end) pour Xavier (front), le 2026-12-03. Source de vérité : [`supabase/schema.sql`](../supabase/schema.sql).
> Mis à jour à chaque changement du schéma.

## À retenir en premier

- **Le front ne lit jamais la base directement.** Il n'appelle que notre API `/api/*` (ticket T-21). Ce document sert à comprendre les données que l'API va renvoyer, pas à écrire des requêtes Supabase.
- **Une personne a un seul rôle**, à la manière de Discord : le rôle a un libellé et une couleur de badge, et porte une liste de **permissions**. Pour afficher ou masquer un bouton, teste une **permission** (ex. `valider_reservation`), jamais un nom de rôle.
- **Les heures sont en UTC dans la base** (`timestamptz`). L'API les renvoie en ISO 8601 avec fuseau (`2026-12-07T07:00:00Z`). Le front les affiche à l'heure de Paris.
- **Un créneau est `[début, fin[`** : une réservation qui finit à 10 h et une autre qui commence à 10 h ne se chevauchent pas.

## Schéma des tables

```mermaid
erDiagram
    roles ||--o{ permissions_role : "porte"
    permissions ||--o{ permissions_role : "accordée par"
    roles ||--o{ profils : "attribué à"
    profils ||--o{ reservations : "demande"
    ressources ||--o{ reservations : "réservée par"
    reservations ||--o{ historique : "trace"
    profils ||--o{ historique_roles : "change de rôle"

    roles {
        text code PK "etudiant, enseignant, gestionnaire, admin"
        text libelle "Étudiant…"
        text couleur "#3b82f6"
        int quota_actives "2, 5, 100, 100"
        int rang "ordre d'affichage"
    }
    permissions {
        text code PK
        text description
    }
    permissions_role {
        text role FK
        text permission FK
    }
    profils {
        uuid id PK "= compte Supabase Auth"
        text nom
        text role FK
        bool actif
        timestamptz cree_le
    }
    ressources {
        bigint id PK
        text nom
        text type "salle | materiel"
        bool salle_tp "salle seulement"
        bool validation_requise
        bool active
    }
    reservations {
        bigint id PK
        bigint ressource_id FK
        uuid utilisateur_id FK
        timestamptz debut
        timestamptz fin
        statut statut "demandee | validee | refusee | annulee"
        timestamptz cree_le
    }
    historique {
        bigint id PK
        bigint reservation_id FK
        statut ancien_statut
        statut nouveau_statut
        uuid acteur_id FK
        text acteur_role
        text motif
        timestamptz horodatage
    }
    historique_roles {
        bigint id PK
        uuid profil_id FK
        text ancien_role
        text nouveau_role
        uuid acteur_id FK
        timestamptz horodatage
    }
```

## Tables, colonne par colonne

| Table | Colonne | Signification pour l'affichage |
|-------|---------|--------------------------------|
| `roles` | `code` | Identifiant technique : `etudiant`, `enseignant`, `gestionnaire`, `admin`. |
| | `libelle`, `couleur` | Texte et couleur du badge de rôle sur le profil (façon Discord). |
| | `quota_actives` | Nombre maximal de réservations actives (demandées et validées) : 2 pour un étudiant, 5 pour un enseignant. |
| | `rang` | Ordre d'affichage, du moins au plus privilégié. |
| `profils` | `nom`, `role` | Nom affiché et code du rôle. |
| | `actif` | `false` = compte désactivé : la personne ne peut plus rien faire, mais reste visible dans l'historique. |
| `ressources` | `type` | `salle` ou `materiel` : sert d'onglet ou de filtre dans la liste. |
| | `salle_tp` | Salle de TP, réservable seulement avec la permission `reserver_salle_tp` (pas les étudiants). À afficher comme « non réservable » pour eux. |
| | `validation_requise` | `true` : la demande passe d'abord par « demandée » et attend un gestionnaire. `false` : elle est « validée » tout de suite. |
| | `active` | `false` = ressource retirée : ne plus la proposer. |
| `reservations` | `debut`, `fin` | Créneau `[début, fin[` en UTC. Créneaux d'1 h, du lundi au vendredi, de 8 h à 18 h (heure de Paris). |
| | `statut` | `demandee` → `validee` ou `refusee` ; `annulee` si la personne annule (jusqu'à 24 h avant). Seules `demandee` et `validee` occupent le créneau. |
| `historique` | toutes | Journal des changements de statut, **non modifiable**. Visible avec `voir_historique`. |
| `historique_roles` | toutes | Journal des changements de rôle, **non modifiable**. |

## Rôles et permissions

| Permission | Ce qu'elle débloque dans l'interface | Étudiant | Enseignant | Gestionnaire | Admin |
|------------|--------------------------------------|:-:|:-:|:-:|:-:|
| `reserver` | Bouton « Réserver » sur un créneau libre | ✓ | ✓ | ✓ | ✓ |
| `reserver_salle_tp` | Réserver une salle de TP | | ✓ | ✓ | ✓ |
| `valider_reservation` | Écran des demandes : valider ou refuser | | | ✓ | ✓ |
| `gerer_ressources` | Ajouter, modifier, désactiver salles et matériel | | | ✓ | ✓ |
| `voir_historique` | Écran de l'historique complet | | | ✓ | ✓ |
| `inviter` | Inviter un étudiant ou un enseignant | | | ✓ | ✓ |
| `inviter_tout_role` | Inviter aussi un gestionnaire ou un admin | | | | ✓ |
| `gerer_roles` | Changer le rôle d'une personne, désactiver un compte | | | | ✓ |

Règles appliquées par la base, que le front n'a pas besoin de refaire :
- personne ne peut changer son propre rôle ;
- il reste toujours au moins un admin actif ;
- tout changement de rôle est écrit dans `historique_roles` ;
- un rôle modifié s'applique tout de suite, sans reconnexion.

## Ce que l'API renvoie (✓ = disponible ; le reste est prévisionnel)

| Route | Étape | Réponse (forme) |
|-------|-------|-----------------|
| ✓ `POST /api/auth/connexion` | 2a (T-15) | corps `{ email, motDePasse }` ; réponse : le profil (comme `GET /api/profil`). La session est dans des cookies `httpOnly` : le front n'a **aucun jeton** à gérer, `$fetch('/api/…')` suffit |
| ✓ `POST /api/auth/deconnexion` | 2a | `{ deconnecte: true }` |
| ✓ `GET /api/profil` | 2a (T-15) | `{ id, nom, role: { code, libelle, couleur }, permissions: [codes], quota: { max, utilise, restant }, rolesAttribuables: [codes] }`. 401 `NON_CONNECTE` sans session |
| ✓ `GET /api/profils` | 2a | `[{ id, nom, actif, role: { code, libelle, couleur } }]` (permission `gerer_roles`) |
| ✓ `PATCH /api/profils/:id/role` | 2a | corps `{ role }` ; réponse : le profil mis à jour |
| ✓ `POST /api/comptes` | 2a (T-22) | corps `{ email, nom, role, motDePasse }` (10 caractères min.) ; le `role` doit être dans `rolesAttribuables` du profil ; réponse 201 `{ id, email, nom, role }` |
| `POST /api/invitations` | bonus (T-16) | corps `{ email, role }` : invitation par e-mail, si le temps le permet |
| `GET /api/ressources?type=salle` | 4 (T-17) | `[{ id, nom, type, salle_tp, validation_requise, reservable }]` |
| `GET /api/ressources/:id/occupation?semaine=AAAA-MM-JJ` | 4 (T-18) | `[{ debut, fin, statut }]`, **sans** l'identité de la personne qui a réservé |
| `POST /api/reservations` | 4 (T-19) | corps `{ ressource_id, debut, fin }` ; réponse : la réservation avec son statut |

## Erreurs : toujours la même forme

```json
{ "statusCode": 409, "statusMessage": "CRENEAU_PRIS", "message": "Ce créneau est déjà réservé pour cette ressource.", "data": { "code": "CRENEAU_PRIS" } }
```
Affiche `message` à l'utilisateur. Utilise `data.code` dans le code du front (par exemple pour griser un créneau sur `CRENEAU_PRIS`).

| Code | Statut | Quand |
|------|--------|-------|
| `VALIDATION` | 400 | Champ manquant ou invalide (le message nomme le champ) |
| `PERMISSION_MANQUANTE`, `ACCES_REFUSE` | 403 | Pas la permission |
| `ORIGINE_REFUSEE` | 403 | Requête envoyée depuis un autre site |
| `INTROUVABLE` | 404 | Élément inexistant |
| `CRENEAU_PRIS` | 409 | Chevauchement avec une réservation existante |
| `PROPRE_ROLE`, `DERNIER_ADMIN` | 409 | Changement de rôle interdit |
| `NON_CONNECTE` | 401 | Pas de session (rediriger vers la connexion) |
| `IDENTIFIANTS_INVALIDES` | 401 | Mauvais e-mail ou mot de passe |
| `COMPTE_DESACTIVE` | 403 | Compte désactivé |
| `ROLE_NON_AUTORISE` | 403 | Création d'un compte avec un rôle que l'on n'a pas le droit d'attribuer |
| `EMAIL_DEJA_UTILISE` | 409 | Adresse déjà associée à un compte |
| `TROP_DE_TENTATIVES` | 429 | Trop d'essais (connexion, invitations) |
| `ERREUR_INTERNE` | 500 | Problème serveur (détail seulement dans les journaux du serveur) |

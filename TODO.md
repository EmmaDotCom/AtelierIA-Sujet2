# TODO : partie back-end et architecture (Emma, branche `dev-emma`)

Liste de travail d'Emma, dérivée de [BACKLOG.md](BACKLOG.md) (critères d'acceptation détaillés là-bas).
Cocher une case seulement quand ses tests passent **et** qu'Emma a validé.

## Règles de travail

- **Une étape à la fois.** À la fin de chaque étape, l'IA s'arrête, résume ce qui a été fait et testé, et **demande une vérification à Emma** avant de passer à l'étape suivante. Pas de nouvelle étape sans son accord.
- **Le front appartient à Xavier.** Emma ne crée que des **pages de test très simples**, juste pour vérifier que le back fonctionne (tests E2E et vérification à la main).
- **Pages de test marquées « -Emma »** pour éviter les conflits avec les pages de Xavier :
  - nom de fichier suffixé : `app/pages/ressources-Emma.vue` → route `/ressources-Emma` ;
  - commentaire d'en-tête : `<!-- Page de test créée par Emma : à remplacer par la page de Xavier -->` ;
  - aucun style travaillé, aucun composant partagé modifié ; Xavier peut les supprimer quand sa page existe.
- À chaque étape : code commenté, `npm test`, `npm run test:e2e` et `npm run lint` passent, Changelog, documentation et CARNET à jour (voir [CLAUDE.md](CLAUDE.md)).

## Étape 0 : cadre (validée par Emma le 2026-12-03)
- [x] **T-13 Architecture** : diagramme Mermaid dans `doc-public/documentation-projet.md` ; couches pages → routes `server/api/` → règles métier pures (`server/utils/`) → accès Supabase ; format d'erreur unique ; décisions avec leur raison ; clé secrète seulement dans `server/`.
- [ ] **T-21 API intermédiaire entre le site et Supabase (sécurité)** : le navigateur ne parle **qu'à notre API** (`/api/*`), jamais directement à Supabase.
  - [x] Aucune clé ni URL Supabase dans le code envoyé au navigateur (pas de `@supabase/supabase-js` dans `app/`, rien dans `runtimeConfig.public`) ; vérifié par un test qui cherche ces valeurs dans le build client
  - [x] *(fait avec T-15)* Connexion via `POST /api/auth/connexion` : le serveur appelle Supabase Auth et pose la session dans un **cookie `httpOnly`, `Secure`, `SameSite=Lax`** (le JavaScript de la page ne voit jamais le jeton) ; `POST /api/auth/deconnexion` l'efface
  - [x] Protection CSRF : les routes qui modifient (`POST`, `PATCH`, `DELETE`) vérifient l'en-tête `Origin`
  - [x] Limite de tentatives (branchée sur la connexion et la création de comptes) sur la connexion et sur l'envoi d'invitations (contre le forçage de mot de passe et le spam)
  - [x] Validation de chaque entrée (types, plages, identifiants) avant tout appel à Supabase ; réponses filtrées (jamais de colonne interne, d'e-mail d'un autre utilisateur ni de message d'erreur brut de la base)
  - [x] La RLS reste active en **seconde ligne de défense** : si une route oublie une vérification, la base refuse quand même
- [x] ✋ Vérification Emma

## Étape 1 : base de données (validée par Emma le 2026-12-03 ; routes et page profil reportées à l'étape 2)
- [x] **T-01 Modèle de données** (`npm run test:db` 9/9 sur le projet de test, 2026-12-03) : *Emma* exécute `schema.sql` dans le projet Supabase de test, renseigne `.env` (dont `SUPABASE_PROJET_TEST`) et lance `npm run test:db` ; schéma exécuté, RLS active, historique non modifiable.
- [ ] **T-14 Rôles et permissions** (façon Discord, un seul rôle par personne)
  - [x] Ajouter `admin` : table `roles` (code, libellé, couleur, quota) à la place du type enum
  - [x] Table `permissions_role` (`reserver`, `reserver_salle_tp`, `valider_reservation`, `gerer_ressources`, `inviter`, `gerer_roles`, `voir_historique`, + `inviter_tout_role`) et fonction `a_permission()`
  - [x] Seul l'admin change un rôle ; ni son propre rôle, ni le dernier admin
  - [x] `historique_roles` non modifiable ; rôle relu en base à chaque requête
  - [ ] *(étape 2)* Profil : nom, rôle, quota restant — `GET /api/profil`, `PATCH /api/profils/:id/role`
  - [ ] *(étape 2)* Page de test `profil-Emma.vue`
- [x] **Partager la base avec Xavier** (document prêt ; il le reçoit quand Emma pousse) pour qu'il adapte le front : `doc-public/base-de-donnees.md` (diagramme des tables, colonnes, matrice rôles × permissions, données renvoyées par l'API), transmis par git ; accès au projet Supabase à lui donner par Emma si besoin
- [x] ✋ Vérification Emma

## Étape 2a : connexion, session, profil, création de comptes (faite le 2026-12-03, en attente de vérification)
Décisions d'Emma (2026-12-03) : mot de passe de 10 caractères minimum ; jeton d'environ 1 h renouvelé automatiquement, cookie de renouvellement de 30 jours ; invitation par e-mail repoussée en **bonus** (étape 2b, à la fin).
- [x] **T-15 Authentification** : connexion par notre API, session en cookies `httpOnly` ; jeton vérifié côté serveur (`verifyCredentials` de `@supabase/server`) et renouvelé automatiquement ; 401 sans session, 403 sans permission ou compte désactivé ; déconnexion ; limite de 5 tentatives par minute. Page de test `connexion-Emma.vue`.
- [x] **T-14 (fin)** `GET /api/profil`, `GET /api/profils`, `PATCH /api/profils/:id/role` ; page de test `profil-Emma.vue`.
- [x] **T-22 Création de comptes** (remplace l'invitation tant qu'elle n'est pas faite) : `POST /api/comptes` réservé à la permission `inviter` ; gestionnaire → étudiant ou enseignant, admin → tous les rôles ; mot de passe provisoire de 10 caractères minimum.
- [x] Script `supabase/premier-admin.sql` (premier compte admin), documenté dans le README.
- [ ] ✋ Vérification Emma

## Étape 2b (BONUS, à la fin si le temps le permet) : invitation par e-mail
- [ ] **T-16 Inscription sur invitation**
  - [ ] `POST /api/invitations` (permission `inviter` : gestionnaire pour étudiant/enseignant, admin pour tous les rôles ; gestionnaire qui invite un gestionnaire ou un admin → 403)
  - [ ] Table `invitations` : expiration 7 jours, usage unique, le rôle vient de l'invitation
  - [ ] Le lien de l'e-mail mène à notre site, qui transmet le jeton à `POST /api/auth/activer` (vérifié côté serveur) ; le mot de passe est défini via notre API, jamais directement auprès de Supabase
  - [ ] Pages de test `invitation-Emma.vue`, `mot-de-passe-Emma.vue`
  - [ ] Script SQL de création du premier admin (documenté dans le README)
  - [ ] *À faire par Emma dans Supabase* : désactiver l'inscription libre, configurer le SMTP et les URL de redirection
- [ ] ✋ Vérification Emma

## Étape 3 : règles métier de réservation (énoncé)
- [ ] **T-02 Chevauchement** : fin 10 h / début 10 h autorisé ; demandes simultanées : une seule passe
- [ ] **T-03 Créneau invalide** : durée nulle ou négative, minuit, changement d'heure
- [ ] **T-04 Validation auto ou manuelle**
- [ ] **T-05 Quota** : étudiant 2, enseignant 5 ; annuler libère une place
- [ ] **T-06 Droits par rôle** : salle de TP, validation, changement de rôle
- [ ] **T-07 Annulation** jusqu'à 24 h avant (exactement 24 h : OK)
- [ ] **T-08 Historique** : une ligne par changement d'état, non modifiable
- [ ] ✋ Vérification Emma

## Étape 4 : parcours de réservation
- [ ] **T-17 Choix d'une ressource** (salle ou matériel) : `GET /api/ressources?type=` ; page de test `ressources-Emma.vue`
- [ ] **T-18 Calendrier d'une ressource** : `GET /api/ressources/:id/occupation?semaine=` ; lundi-vendredi, 8 h-18 h, heure de Paris ; créneaux occupés sans l'identité ; page de test `calendrier-Emma.vue`
- [ ] **T-19 Demande depuis le calendrier** : `POST /api/reservations` ; refus hors 8 h-18 h ; messages clairs
- [ ] ✋ Vérification Emma

## Étape 5 : données et tests
- [ ] **T-20 Seed et base de test** : quelques salles (dont TP et à validation) et du matériel, un compte par rôle ; tests unitaires et E2E pour T-14 à T-19
- [ ] ✋ Vérification Emma

## Hors de ma partie
- T-09 Interface : **Xavier** (il remplace les pages `-Emma`).
- T-10 Bonus : couvert par T-18.
- T-11 Note d'une page : à la fin, avec la justification 8 h-18 h face au cas « minuit ».

## Décisions confirmées par Emma (2026-12-03)
- [x] Le gestionnaire invite des étudiants et des enseignants ; seul l'admin invite un gestionnaire ou un autre admin.
- [x] Salles **et** matériel, comme dans l'énoncé : chaque ressource a son calendrier (correction d'Emma, d'abord comprise comme « salles uniquement »).
- [x] Créneaux d'une heure, du lundi au vendredi, de 8 h à 18 h.
- [x] Invitation valable 7 jours.

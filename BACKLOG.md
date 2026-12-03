# Backlog : sujet 2 (Réservations, rôles et règles métier)

Un ticket = un objectif + des critères d'acceptation testables. Statut : à faire / en cours / fait.

## User stories
- Étudiant : demander une réservation, voir et annuler les siennes.
- Enseignant : idem, quota plus élevé, accès aux salles de TP.
- Gestionnaire : valider ou refuser les demandes, gérer les ressources, consulter l'historique complet.

## Tickets
| Id | Titre | Critères d'acceptation | Statut |
|----|-------|------------------------|--------|
| T-01 | Modèle de données et Supabase | Schéma exécuté, RLS active, historique non modifiable (UPDATE/DELETE rejetés) | à faire |
| T-02 | Chevauchement | 8h-10h puis 10h-12h : OK ; 8h-10h puis 9h-11h : refusé avec message clair ; deux demandes simultanées : une seule passe | à faire |
| T-03 | Créneau invalide | Durée nulle ou négative refusée ; réservation à cheval sur minuit acceptée ; changement d'heure géré (stockage UTC) | à faire |
| T-04 | Validation auto ou manuelle | Ressource sans validation : statut « validée » ; avec validation : « demandée » puis valider/refuser par un gestionnaire | à faire |
| T-05 | Quota par rôle | Étudiant 2, enseignant 5 actives ; la 3e demande étudiante est refusée ; annuler libère une place | à faire |
| T-06 | Droits par rôle | Étudiant : refus sur salle de TP ; seul le gestionnaire valide/refuse ; rôle modifié : nouveaux droits appliqués | à faire |
| T-07 | Annulation | Possible jusqu'à 24 h avant le début (exactement 24 h : OK) ; refus au-delà avec message | à faire |
| T-08 | Historique | Chaque changement d'état écrit une ligne ; aucune modification ni suppression possible | à faire |
| T-09 | Interface | Écrans par rôle, utilisables sans explication | à faire |
| T-10 | Bonus au choix | Calendrier hebdomadaire, récurrence ou export CSV | à faire |
| T-11 | Note d'une page | Ce qui marche / ne marche pas / reste à faire (partie du bilan critique) | à faire |
| T-12 | Clés Supabase au nouveau format | Le serveur lit `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY` ; `/api/health` renvoie 200 quand URL + 2 clés sont présentes, 503 avec la liste sinon ; anciens noms non acceptés ; aucune clé dans la réponse | fait |
| T-13 | Charte graphique minimale | Variables CSS (couleurs, texte, espacements, statuts) ; composants bouton, champ, liste déroulante, case à cocher, badge, carte, header, navbar, footer, planning ; page `/charte-graphique` qui les présente tous ; un composant par fichier | fait |
| T-14 | Pages de connexion par profil | `/` redirige vers `/connexion` ; trois profils (étudiant, enseignant, gestionnaire) menant à `/connexion/<rôle>` sans sélecteur ; rôle inconnu renvoyé au choix ; header sans navbar. Reste à faire dans T-06 : l'authentification réelle, avec contrôle serveur du rôle du compte contre le profil choisi | fait (interface) |
| T-15 | Composants de la maquette | Alerte, tableau, fenêtre et volet, chiffre clé, frise, semaine, pagination, formulaire de ressource ; présents dans `/charte-graphique` ; règles de créneaux testées | fait |
| T-16 | Pages communes | Tableau de bord par rôle, ressources avec filtres, planning (autres créneaux anonymes), compte (rôle en lecture seule), accès refusé, page introuvable | fait (interface) |
| T-17 | Parcours étudiant et enseignant | Demande avec messages d'erreur (chevauchement, durée, quota, TP), mes réservations (annulation, bouton grisé à moins de 24 h), détail avec historique, salles de TP | fait (interface) |
| T-18 | Parcours gestionnaire | Demandes (valider, refuser avec motif), emploi du temps avec volet, rôles et quotas, ressources (liste, création, modification), historique en lecture seule avec export CSV | fait (interface) |

Pour T-14 à T-18, « fait (interface) » = écrans et règles d'affichage sur données factices. Reste à brancher sur Supabase et sur le serveur (T-01 à T-08), et à remplacer la session de maquette par Supabase Auth (T-06).
| T-19 | Réservation sur planning modifiable | Formulaire (1/3) et planning (2/3) synchronisés ; créneaux pris en gris ; demande colorée, rouge en conflit ; déplacement et bords début / fin à la souris, au doigt et au clavier | fait (interface) |

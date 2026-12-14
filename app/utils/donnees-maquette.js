// Données FACTICES pour la maquette des écrans (aucune base, aucun appel réseau). À remplacer par les routes d'API
// (tickets T-01 à T-08) : chaque page lit ce fichier à un seul endroit, le remplacement sera donc local.
// Les heures sont des entiers (créneaux à l'heure entière). « Maintenant » est figé pour que l'affichage soit toujours le même.
"use strict";

import { annulationPossible } from "./creneaux.js";
import { bornesDe, quotaUtilise as quotaDe } from "./reservations.js";
import { libelleJour, indexJour, ajouterJours } from "./dates.js";

// Instant de référence de la maquette : mercredi 9 décembre 2026, 09 h (UTC).
export const MAINTENANT = "2026-12-09T09:00";
export const LUNDI_MAQUETTE = "2026-12-07"; // semaine affichée par défaut dans les plannings
export const QUOTAS = { etudiant: 2, enseignant: 5, gestionnaire: 100, admin: 100 };
const STATUTS_ACTIFS = ["validee", "demandee"];

export const RESSOURCES = [
    { id: 1, nom: "Salle A", type: "salle", capacite: 30, tp: false, validation: false, active: true },
    { id: 2, nom: "Salle B", type: "salle", capacite: 24, tp: false, validation: false, active: true },
    { id: 3, nom: "Labo TP 1", type: "salle", capacite: 16, tp: true, validation: false, active: true },
    { id: 4, nom: "Labo TP 2", type: "salle", capacite: 16, tp: true, validation: true, active: true },
    { id: 5, nom: "Projecteur", type: "materiel", capacite: 5, tp: false, validation: false, active: true },
    { id: 6, nom: "Ordinateurs portables", type: "materiel", capacite: 10, tp: false, validation: true, active: true },
    { id: 7, nom: "Caméra", type: "materiel", capacite: 2, tp: false, validation: true, active: false }
];

export const UTILISATEURS = [
    { id: 1, nom: "Camille Martin", email: "camille.martin@exemple.fr", role: "etudiant" },
    { id: 2, nom: "Léo Petit", email: "leo.petit@exemple.fr", role: "etudiant" },
    { id: 3, nom: "Marc Durand", email: "marc.durand@exemple.fr", role: "enseignant" },
    { id: 4, nom: "Sophie Bernard", email: "sophie.bernard@exemple.fr", role: "gestionnaire" },
    { id: 5, nom: "Nadia Haddad", email: "nadia.haddad@exemple.fr", role: "enseignant" }
];

// Personnage factice associé à chaque rôle : il fait le lien entre la personne réellement connectée (API) et les réservations
// FACTICES de ce fichier, qui n'existent pas encore côté serveur (étape 3 du TODO d'Emma). L'admin reprend le personnage du gestionnaire.
export const UTILISATEUR_PAR_ROLE = { etudiant: UTILISATEURS[0], enseignant: UTILISATEURS[2], gestionnaire: UTILISATEURS[3], admin: UTILISATEURS[3] };

// Réservations : date « AAAA-MM-JJ », début et fin en heures entières. Aucune ne chevauche une autre de la même ressource.
export const RESERVATIONS = [
    { id: 120, ressourceId: 2, utilisateurId: 1, date: "2026-12-02", debut: 8, fin: 9, statut: "refusee", motif: "Révision" },
    { id: 124, ressourceId: 1, utilisateurId: 1, date: "2026-12-11", debut: 8, fin: 10, statut: "validee", motif: "Travail de groupe" },
    { id: 125, ressourceId: 5, utilisateurId: 1, date: "2026-12-11", debut: 9, fin: 11, statut: "annulee", motif: "Présentation" },
    { id: 133, ressourceId: 2, utilisateurId: 1, date: "2026-12-01", debut: 8, fin: 9, statut: "validee", motif: "Révision" },
    { id: 126, ressourceId: 3, utilisateurId: 3, date: "2026-12-08", debut: 14, fin: 16, statut: "validee", motif: "TP réseaux" },
    { id: 127, ressourceId: 4, utilisateurId: 3, date: "2026-12-09", debut: 14, fin: 16, statut: "demandee", motif: "TP bases de données" },
    { id: 128, ressourceId: 4, utilisateurId: 5, date: "2026-12-11", debut: 10, fin: 12, statut: "demandee", motif: "TP Linux" },
    { id: 129, ressourceId: 1, utilisateurId: 2, date: "2026-12-07", debut: 8, fin: 10, statut: "validee", motif: "Projet" },
    { id: 130, ressourceId: 1, utilisateurId: 2, date: "2026-12-08", debut: 10, fin: 12, statut: "validee", motif: "Projet" },
    { id: 131, ressourceId: 2, utilisateurId: 2, date: "2026-12-10", debut: 16, fin: 18, statut: "annulee", motif: "Réunion" },
    { id: 134, ressourceId: 2, utilisateurId: 3, date: "2026-12-10", debut: 8, fin: 10, statut: "validee", motif: "Cours" },
    { id: 135, ressourceId: 2, utilisateurId: 3, date: "2026-12-10", debut: 10, fin: 12, statut: "validee", motif: "Cours" },
    { id: 136, ressourceId: 2, utilisateurId: 3, date: "2026-12-11", debut: 8, fin: 10, statut: "validee", motif: "Cours" },
    { id: 132, ressourceId: 6, utilisateurId: 2, date: "2026-12-11", debut: 14, fin: 16, statut: "demandee", motif: "Atelier" }
];

// Historique non modifiable : une ligne par changement d'état, avec le rôle de l'acteur AU MOMENT de l'action.
export const HISTORIQUE = [
    { id: 1, quand: "2026-12-02 10:02", acteurId: 1, acteurRole: "etudiant", action: "demande", reservationId: 120 },
    { id: 2, quand: "2026-12-02 10:40", acteurId: 4, acteurRole: "gestionnaire", action: "refus", reservationId: 120 },
    { id: 3, quand: "2026-12-04 09:15", acteurId: 1, acteurRole: "etudiant", action: "demande", reservationId: 124 },
    { id: 4, quand: "2026-12-04 09:15", acteurId: 1, acteurRole: "etudiant", action: "validation", reservationId: 124 },
    { id: 5, quand: "2026-12-04 11:00", acteurId: 1, acteurRole: "etudiant", action: "demande", reservationId: 125 },
    { id: 6, quand: "2026-12-05 08:30", acteurId: 1, acteurRole: "etudiant", action: "annulation", reservationId: 125 },
    { id: 7, quand: "2026-12-06 16:20", acteurId: 3, acteurRole: "enseignant", action: "demande", reservationId: 127 },
    { id: 8, quand: "2026-12-07 08:05", acteurId: 5, acteurRole: "enseignant", action: "demande", reservationId: 128 },
    { id: 9, quand: "2026-12-07 08:10", acteurId: 2, acteurRole: "etudiant", action: "demande", reservationId: 132 },
    { id: 10, quand: "2026-12-07 14:00", acteurId: 2, acteurRole: "etudiant", action: "annulation", reservationId: 131 }
];

export const LIBELLES_ACTION = { demande: "Demande", validation: "Validation", refus: "Refus", annulation: "Annulation" };

export function ressourcePar(id) {
    return RESSOURCES.find((r) => r.id === id);
}

export function utilisateurPar(id) {
    return UTILISATEURS.find((u) => u.id === id);
}

// Début d'une réservation au format « AAAA-MM-JJTHH:MM » (pour les règles de creneaux.js).
export function debutDe(reservation) {
    return bornesDe(reservation).debut;
}

export function reservationsDe(utilisateurId) {
    return RESERVATIONS.filter((r) => r.utilisateurId === utilisateurId);
}

// Quota actuellement utilisé par un utilisateur (nom distinct de quotaUtilise de reservations.js : Nuxt auto-importe les deux).
export function quotaActuel(utilisateurId) {
    return quotaDe(RESERVATIONS, utilisateurId, MAINTENANT);
}

// Peut-on encore annuler ? Réservation active et au moins 24 h avant le début.
export function peutAnnuler(reservation) {
    return STATUTS_ACTIFS.includes(reservation.statut) && annulationPossible(debutDe(reservation), MAINTENANT);
}

// Contexte attendu par evaluerDemande() (app/utils/reservations.js) pour un utilisateur donné.
export function contexteDemande(role, utilisateurId) {
    return { role, utilisateurId, ressources: RESSOURCES, reservations: RESERVATIONS, quotas: QUOTAS, maintenant: MAINTENANT };
}

// Une réservation prête à afficher dans un tableau : noms au lieu des identifiants, jour et horaire lisibles.
export function decrire(reservation) {
    return {
        ...reservation,
        ressource: ressourcePar(reservation.ressourceId).nom,
        demandeur: utilisateurPar(reservation.utilisateurId).nom,
        jour: libelleJour(reservation.date),
        horaire: `${reservation.debut} h - ${reservation.fin} h`
    };
}

// Créneaux de la semaine (lundi à vendredi) au format d'AppPlanning.
//   options.utilisateurId + options.anonymes : les réservations ACTIVES des autres s'affichent « Occupé », sans nom ni statut.
//   options.avecDemandeur : ajoute le nom du demandeur au titre (vue du gestionnaire).
//   options.ressourceId : ne garde que cette ressource ; options.nbJours : 5 (lundi à vendredi, par défaut) ou 7.
export function creneauxDeLaSemaine(lundi, options = {}) {
    const dernier = ajouterJours(lundi, (options.nbJours ?? 5) - 1);
    const creneaux = [];
    for (const r of RESERVATIONS) {
        const dansLaSemaine = r.date >= lundi && r.date <= dernier && (options.ressourceId === undefined || r.ressourceId === options.ressourceId);
        const autre = options.anonymes && r.utilisateurId !== options.utilisateurId;
        if (!dansLaSemaine || (autre && !STATUTS_ACTIFS.includes(r.statut))) {
            continue;
        }
        const nom = ressourcePar(r.ressourceId).nom;
        const titre = autre ? "Occupé" : (options.avecDemandeur ? `${nom} - ${utilisateurPar(r.utilisateurId).nom}` : nom);
        creneaux.push({ id: r.id, ressourceId: r.ressourceId, jour: indexJour(r.date), debut: r.debut, fin: r.fin, titre, statut: autre ? "annulee" : r.statut });
    }
    return creneaux;
}

// Règles d'une demande de réservation, sans Nuxt ni base : tout est passé en paramètre (testable seul).
// Sert à AFFICHER les messages du formulaire. Le serveur refera ces contrôles (tickets T-02 à T-07) : l'interface ne protège rien.
// Une réservation : { id, ressourceId, utilisateurId, date: "AAAA-MM-JJ", debut, fin (heures entières), statut }.
"use strict";

import { chevauche, validerCreneau, validerHoraires } from "./creneaux.js";

const STATUTS_ACTIFS = ["validee", "demandee"];

function heure(h) {
    return String(h).padStart(2, "0");
}

// Bornes d'une réservation au format « AAAA-MM-JJTHH:MM ».
export function bornesDe(reservation) {
    return { debut: `${reservation.date}T${heure(reservation.debut)}:00`, fin: `${reservation.date}T${heure(reservation.fin)}:00` };
}

// Vrai si la réservation compte dans le quota : statut actif (validée ou demandée) et pas encore terminée.
export function compteDansLeQuota(reservation, maintenant) {
    return STATUTS_ACTIFS.includes(reservation.statut) && bornesDe(reservation).fin > maintenant;
}

// Nombre de réservations qui comptent dans le quota de cet utilisateur.
export function quotaUtilise(reservations, utilisateurId, maintenant) {
    return reservations.filter((r) => r.utilisateurId === utilisateurId && compteDansLeQuota(r, maintenant)).length;
}

// Première réservation active de la même ressource qui recouvre le créneau demandé, ou undefined.
export function trouverConflit(creneau, ressourceId, reservations) {
    return reservations.find((r) => r.ressourceId === ressourceId && STATUTS_ACTIFS.includes(r.statut) && chevauche(creneau, bornesDe(r)));
}

// Vérifie une demande et retourne { erreurs: { champ: message }, statut }.
//   demande  : { ressourceId, debut, fin } (debut et fin « AAAA-MM-JJTHH:MM »)
//   contexte : { role, utilisateurId, ressources, reservations, quotas, maintenant }
// statut = « validee » (ressource sans validation) ou « demandee » (validation du gestionnaire requise) si aucune erreur, sinon null.
export function evaluerDemande(demande, contexte) {
    if (!demande || !contexte) {
        throw new TypeError("demande et contexte sont obligatoires");
    }
    const erreurs = {};
    const ressource = contexte.ressources.find((r) => r.id === demande.ressourceId);
    if (!ressource || !ressource.active) {
        erreurs.ressource = "Choisissez une ressource disponible.";
        return { erreurs, statut: null };
    }
    if (ressource.tp && contexte.role === "etudiant") {
        erreurs.ressource = `${ressource.nom} est réservée aux enseignants.`;
    }
    // Créneau valide d'abord, puis horaires (lundi-vendredi, 8 h - 19 h) : validerHoraires suppose des dates correctes.
    const messageCreneau = validerCreneau(demande.debut, demande.fin) || validerHoraires(demande.debut, demande.fin);
    if (messageCreneau) {
        erreurs.fin = messageCreneau;
    }
    if (quotaUtilise(contexte.reservations, contexte.utilisateurId, contexte.maintenant) >= contexte.quotas[contexte.role]) {
        erreurs.quota = `Quota atteint (${contexte.quotas[contexte.role]} / ${contexte.quotas[contexte.role]}). Annulez une réservation pour en demander une autre.`;
    }
    if (!erreurs.fin) {
        const conflit = trouverConflit(demande, ressource.id, contexte.reservations);
        if (conflit) {
            erreurs.debut = `${ressource.nom} est déjà réservée de ${conflit.debut} h à ${conflit.fin} h ce jour-là.`;
        }
    }
    return Object.keys(erreurs).length > 0 ? { erreurs, statut: null } : { erreurs, statut: ressource.validation ? "demandee" : "validee" };
}

// Règles sur les créneaux, sans Nuxt ni base (donc testables seules). Les dates sont « AAAA-MM-JJTHH:MM », lues en UTC.
// Ces fonctions servent à l'affichage (messages du formulaire, bouton Annuler). Le serveur refera les mêmes contrôles
// (tickets T-02, T-03, T-07) : ce qui est affiché ici ne remplace jamais la vérification côté serveur.
"use strict";

const FORMAT_HEURE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const MS_PAR_HEURE = 3_600_000;
export const DELAI_ANNULATION_HEURES = 24;

// « 2026-12-10T08:00 » -> millisecondes UTC. Lève une erreur si le format ou la date est faux.
export function versMillisecondes(texte) {
    if (typeof texte !== "string" || !FORMAT_HEURE.test(texte)) {
        throw new TypeError(`date et heure invalides : ${texte}`);
    }
    const ms = Date.parse(`${texte}:00Z`);
    // V8 « corrige » 2026-02-30 en 2 mars : on exige que la date relue soit identique à celle saisie.
    if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 16) !== texte) {
        throw new RangeError(`date et heure inexistantes : ${texte}`);
    }
    return ms;
}

// Retourne un message d'erreur pour un créneau invalide, ou « » s'il est valide.
// Durée nulle ou négative refusée ; fin le lendemain (passage de minuit) acceptée car la fin porte sa propre date.
export function validerCreneau(debut, fin) {
    let debutMs;
    let finMs;
    try {
        debutMs = versMillisecondes(debut);
        finMs = versMillisecondes(fin);
    } catch {
        return "Renseignez une date et des heures valides."; // saisie incomplète : message pour l'utilisateur, pas une erreur du programme
    }
    if (finMs === debutMs) {
        return "La durée ne peut pas être nulle.";
    }
    return finMs < debutMs ? "La fin doit être après le début." : "";
}

// Horaires de réservation : du lundi au vendredi, de 8 h à 18 h, heure de Paris, comme le serveur (la fin peut tomber à 18 h pile, le début au plus tard à 17 h).
export const HEURE_OUVERTURE = 8;
export const HEURE_FERMETURE = 18;

// Message d'erreur si le créneau sort des horaires (week-end, avant 8 h, après 18 h, ou sur deux jours), sinon « ».
// À appeler après validerCreneau : les dates sont alors déjà connues pour valides.
export function validerHoraires(debut, fin) {
    const d = new Date(versMillisecondes(debut));
    const f = new Date(versMillisecondes(fin));
    const jourSemaine = d.getUTCDay(); // 0 = dimanche, 6 = samedi
    if (jourSemaine === 0 || jourSemaine === 6) {
        return "Les réservations se font du lundi au vendredi.";
    }
    const memeJour = debut.slice(0, 10) === fin.slice(0, 10);
    const heureFin = f.getUTCHours() + f.getUTCMinutes() / 60;
    if (!memeJour || d.getUTCHours() < HEURE_OUVERTURE || heureFin > HEURE_FERMETURE) {
        return `Les réservations se font entre ${HEURE_OUVERTURE} h et ${HEURE_FERMETURE} h.`;
    }
    return "";
}

// Vrai si deux créneaux se recouvrent. Intervalle [début, fin[ : fin à 10 h et début à 10 h ne se chevauchent pas.
export function chevauche(a, b) {
    return versMillisecondes(a.debut) < versMillisecondes(b.fin) && versMillisecondes(b.debut) < versMillisecondes(a.fin);
}

// Vrai si l'annulation est encore permise : au moins 24 h avant le début (exactement 24 h : permis).
export function annulationPossible(debut, maintenant) {
    return versMillisecondes(debut) - versMillisecondes(maintenant) >= DELAI_ANNULATION_HEURES * MS_PAR_HEURE;
}

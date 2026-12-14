// Règles métier des réservations (tickets T-02 à T-08, T-19), en fonctions PURES : aucune base, aucun réseau.
// Entrées : instants (objets Date, donc UTC) et objets simples lus en base par l'API.
// Sorties : une valeur, ou une ErreurApi avec un message clair. Le serveur donne ainsi un message précis AVANT d'appeler
// Supabase ; la base (creer_reservation, changer_statut_reservation, contraintes) reste la garantie finale,
// y compris pour deux demandes simultanées.
"use strict";

import { ErreurApi } from "../erreurs.js";

// Décision d'Emma (BACKLOG, 2026-12-03) : créneaux du lundi au vendredi, de 8 h à 18 h, à l'heure de Paris.
export const HEURE_OUVERTURE = 8;
export const HEURE_FERMETURE = 18;
// Annulation possible jusqu'à 24 h avant le début, exactement 24 h compris.
export const DELAI_ANNULATION_MS = 24 * 3_600_000;
const FUSEAU = "Europe/Paris";
const MS_PAR_HEURE = 3_600_000;

// Formateur partagé : décompose un instant en année, mois, jour, heure, minute et jour de la semaine à Paris.
// Intl gère le changement d'heure (le dernier dimanche de mars et d'octobre) : on ne calcule jamais le décalage à la main.
const FORMAT_PARIS = new Intl.DateTimeFormat("en-GB", {
    timeZone: FUSEAU, hourCycle: "h23", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
});
const JOURS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };

// Vérifie qu'un argument est un objet Date valide (erreur de programmation sinon, pas de l'utilisateur).
function exigerInstant(valeur, nom) {
    if (!(valeur instanceof Date) || Number.isNaN(valeur.getTime())) {
        throw new TypeError(`${nom} doit être une Date valide`);
    }
}

// Heure « murale » de Paris pour un instant : { jour (0 = dimanche), date "AAAA-MM-JJ", minutes depuis minuit }.
export function heureParis(instant) {
    exigerInstant(instant, "instant");
    const parties = Object.fromEntries(FORMAT_PARIS.formatToParts(instant).map((p) => [p.type, p.value]));
    return {
        jour: JOURS[parties.weekday],
        date: `${parties.year}-${parties.month}-${parties.day}`,
        minutes: Number(parties.hour) * 60 + Number(parties.minute)
    };
}

// Contrôle le créneau d'une demande : durée positive, heures entières, un seul jour, lundi-vendredi, 8 h-18 h (Paris).
// Un créneau à cheval sur minuit ne peut pas respecter ces horaires : il est refusé ici (la base, elle, l'accepterait).
export function verifierCreneau(debut, fin) {
    exigerInstant(debut, "debut");
    exigerInstant(fin, "fin");
    if (fin.getTime() <= debut.getTime()) {
        throw new ErreurApi(400, "CRENEAU_INVALIDE", fin.getTime() === debut.getTime()
            ? "La durée ne peut pas être nulle." : "La fin doit être après le début.");
    }
    const d = heureParis(debut);
    const f = heureParis(fin);
    if (d.jour === 0 || d.jour === 6) {
        throw new ErreurApi(400, "HORS_HORAIRES", "Les réservations se font du lundi au vendredi.");
    }
    if (d.date !== f.date || d.minutes < HEURE_OUVERTURE * 60 || f.minutes > HEURE_FERMETURE * 60) {
        throw new ErreurApi(400, "HORS_HORAIRES", `Les réservations se font entre ${HEURE_OUVERTURE} h et ${HEURE_FERMETURE} h (heure de Paris).`);
    }
    // Créneaux à l'heure entière (BACKLOG) : minutes nulles et durée multiple d'une heure.
    if (d.minutes % 60 !== 0 || (fin.getTime() - debut.getTime()) % MS_PAR_HEURE !== 0) {
        throw new ErreurApi(400, "CRENEAU_INVALIDE", "Les créneaux commencent et finissent à l'heure pile.");
    }
}

// Une ressource inactive ne se réserve pas ; une salle de TP exige la permission reserver_salle_tp.
// ressource : { id, nom, salle_tp, active } ; permissions : codes de l'acteur.
export function verifierRessourceReservable(ressource, permissions) {
    if (!ressource || typeof ressource.nom !== "string" || !Array.isArray(permissions)) {
        throw new TypeError("ressource et permissions attendues");
    }
    if (!ressource.active) {
        throw new ErreurApi(409, "RESSOURCE_INACTIVE", "Cette ressource n'est plus disponible.");
    }
    if (ressource.salle_tp && !permissions.includes("reserver_salle_tp")) {
        throw new ErreurApi(403, "SALLE_TP_INTERDITE", `${ressource.nom} est réservée aux enseignants.`);
    }
}

// Quota : refuse si la personne a déjà autant de réservations actives que son rôle le permet.
export function verifierQuota(actives, quotaMax) {
    if (!Number.isInteger(actives) || actives < 0 || !Number.isInteger(quotaMax) || quotaMax < 0) {
        throw new TypeError("actives et quotaMax doivent être des entiers positifs ou nuls");
    }
    if (actives >= quotaMax) {
        throw new ErreurApi(409, "QUOTA_ATTEINT", `Quota atteint (${actives} sur ${quotaMax}). Annulez une réservation pour en demander une autre.`);
    }
}

// Statut d'une nouvelle réservation : acceptation automatique, ou demande à valider par un gestionnaire.
export function statutInitial(ressource) {
    if (!ressource || typeof ressource.validation_requise !== "boolean") {
        throw new TypeError("ressource avec validation_requise attendue");
    }
    return ressource.validation_requise ? "demandee" : "validee";
}

// Vrai si l'annulation est encore permise : début - maintenant >= 24 h (exactement 24 h : permis).
export function annulationPossible(debut, maintenant) {
    exigerInstant(debut, "debut");
    exigerInstant(maintenant, "maintenant");
    return debut.getTime() - maintenant.getTime() >= DELAI_ANNULATION_MS;
}

// Contrôle d'une action sur une réservation, avant l'appel à la base. reservation : { statut, utilisateur_id, debut } ;
// acteur : { id, permissions }. Retourne le statut d'arrivée. Mêmes règles que changer_statut_reservation.
export function verifierAction(action, reservation, acteur, maintenant) {
    if (!reservation || !acteur || typeof acteur.id !== "string" || !Array.isArray(acteur.permissions)) {
        throw new TypeError("reservation et acteur (id, permissions) attendus");
    }
    if (action === "valider" || action === "refuser") {
        return verifierDecision(action, reservation, acteur);
    }
    if (action !== "annuler") {
        throw new ErreurApi(400, "VALIDATION", "Action inconnue : valider, refuser ou annuler.");
    }
    if (reservation.utilisateur_id !== acteur.id && !acteur.permissions.includes("valider_reservation")) {
        throw new ErreurApi(403, "PERMISSION_MANQUANTE", "Cette réservation n'est pas la vôtre.");
    }
    if (!["demandee", "validee"].includes(reservation.statut)) {
        throw new ErreurApi(409, "TRANSITION_INTERDITE", "Cette réservation ne peut plus être annulée.");
    }
    if (!annulationPossible(new Date(reservation.debut), maintenant)) {
        throw new ErreurApi(409, "ANNULATION_TARDIVE", "Annulation impossible moins de 24 h avant le début.");
    }
    return "annulee";
}

// Valider ou refuser : permission valider_reservation, et uniquement une demande en attente.
function verifierDecision(action, reservation, acteur) {
    if (!acteur.permissions.includes("valider_reservation")) {
        throw new ErreurApi(403, "PERMISSION_MANQUANTE", "Vous n'avez pas le droit d'effectuer cette action.");
    }
    if (reservation.statut !== "demandee") {
        throw new ErreurApi(409, "TRANSITION_INTERDITE", "Seule une demande en attente peut être validée ou refusée.");
    }
    return action === "valider" ? "validee" : "refusee";
}

// Instant du minuit de Paris pour un jour « AAAA-MM-JJ » (existant). Minuit de Paris = minuit UTC moins 1 h (hiver) ou 2 h (été) :
// on teste les deux et on garde celui qui tombe vraiment à 00:00 ce jour-là, ce qui gère le changement d'heure sans calcul de décalage.
function minuitParis(jour) {
    const [a, m, j] = jour.split("-").map(Number);
    const minuitUtc = Date.UTC(a, m - 1, j);
    for (const decalageH of [1, 2]) {
        const candidat = new Date(minuitUtc - decalageH * MS_PAR_HEURE);
        const h = heureParis(candidat);
        if (h.date === jour && h.minutes === 0) {
            return candidat;
        }
    }
    throw new RangeError(`minuit de Paris introuvable pour ${jour}`);
}

// Fenêtre « lundi 00:00 (Paris) inclus -> lundi suivant 00:00 exclu » de la semaine qui contient le jour donné.
// jour : « AAAA-MM-JJ ». Sert au calendrier d'une ressource (T-18) ; la semaine du changement d'heure dure 167 ou 169 h.
export function fenetreSemaine(jour) {
    if (typeof jour !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) {
        throw new ErreurApi(400, "VALIDATION", "Le paramètre « semaine » doit être une date AAAA-MM-JJ.");
    }
    const midi = new Date(`${jour}T12:00:00Z`);
    if (Number.isNaN(midi.getTime()) || midi.toISOString().slice(0, 10) !== jour) {
        throw new ErreurApi(400, "VALIDATION", "Le paramètre « semaine » n'est pas une date existante.");
    }
    const ecartLundi = (midi.getUTCDay() + 6) % 7; // lundi = 0 ... dimanche = 6
    const lundi = new Date(midi.getTime() - ecartLundi * 24 * MS_PAR_HEURE);
    const suivant = new Date(lundi.getTime() + 7 * 24 * MS_PAR_HEURE);
    return {
        lundi: lundi.toISOString().slice(0, 10),
        depuis: minuitParis(lundi.toISOString().slice(0, 10)),
        jusqua: minuitParis(suivant.toISOString().slice(0, 10))
    };
}

// Adaptateurs entre les données de l'API (/api/*) et les formes utilisées par les pages et les composants (AppPlanning, AppTable...).
// Auto-importé par Nuxt (dossier app/utils). Fonctions pures, sans Nuxt ni réseau : testées par test/unit/adaptateurs.test.js.
// Pourquoi : l'API renvoie des instants (ISO, UTC) ; l'interface raisonne en « jour + heure entière, heure de Paris », comme les
// horaires d'ouverture (lundi-vendredi, 8 h - 18 h, heure de Paris : décision du BACKLOG, appliquée aussi par le serveur).
"use strict";

import { annulationPossible } from "./creneaux.js";
import { libelleJour, indexJour } from "./dates.js";

const FUSEAU = "Europe/Paris";
const STATUTS_ACTIFS = ["validee", "demandee"];
// h23 : minuit vaut 00 et non 24 (sinon « 24 » apparaît selon les moteurs).
const FORMAT_PARIS = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});

// Libellé de chaque action de l'historique (clé = action déduite des statuts, voir actionDe).
export const ACTIONS_HISTORIQUE = { demande: "Demande", validation: "Validation", refus: "Refus", annulation: "Annulation" };

// Décompose un instant (Date ou texte ISO) en heure de Paris : { date: "AAAA-MM-JJ", heure, minutes }.
export function partiesParis(instant) {
    const ms = new Date(instant).getTime();
    if (Number.isNaN(ms)) {
        throw new TypeError(`instant invalide : ${instant}`);
    }
    const p = Object.fromEntries(FORMAT_PARIS.formatToParts(ms).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour), minutes: Number(p.minute) };
}

// « AAAA-MM-JJTHH:MM » (heure de Paris) de l'instant : format attendu par les règles d'affichage de creneaux.js.
export function texteParis(instant) {
    const { date, heure, minutes } = partiesParis(instant);
    return `${date}T${String(heure).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

// Décalage de Paris par rapport à UTC (en ms) à un instant donné : 1 h l'hiver, 2 h l'été (changement d'heure).
function decalageParis(ms) {
    const p = partiesParis(ms);
    return Date.parse(`${p.date}T${String(p.heure).padStart(2, "0")}:${String(p.minutes).padStart(2, "0")}:00Z`) - Math.floor(ms / 60_000) * 60_000;
}

// Instant ISO (UTC) correspondant à « date, heure entière » à Paris : ce que l'API de création attend.
// Deux passes : la première estime le décalage, la seconde le corrige si le changement d'heure tombe entre les deux.
export function parisVersIso(date, heure) {
    if (typeof date !== "string" || !Number.isInteger(heure) || heure < 0 || heure > 23) {
        throw new TypeError("date (AAAA-MM-JJ) et heure entière (0 à 23) attendues");
    }
    const naif = Date.parse(`${date}T${String(heure).padStart(2, "0")}:00:00Z`);
    if (Number.isNaN(naif)) {
        throw new RangeError(`date invalide : ${date}`);
    }
    const estimation = naif - decalageParis(naif);
    return new Date(naif - decalageParis(estimation)).toISOString();
}

// Vrai si l'annulation est encore permise pour ce début (instant ISO) : au moins 24 h avant. Le serveur refait ce contrôle.
export function annulable(debutIso, maintenant = new Date()) {
    return annulationPossible(texteParis(debutIso), texteParis(maintenant));
}

// Libellé « 8 h - 10 h » d'un créneau en heures entières.
export function libelleHoraire(debut, fin) {
    return `${debut} h - ${fin} h`;
}

// Ressource de l'API -> forme d'affichage { id, nom, type, tp, validation, reservable }.
// `reservable` vient du serveur (droit de réserver cette ressource) ; l'API ne renvoie que les ressources actives.
export function versRessource(r) {
    if (!r || !Number.isInteger(r.id) || typeof r.nom !== "string") {
        throw new TypeError("ressource de l'API invalide");
    }
    return { id: r.id, nom: r.nom, type: r.type, tp: Boolean(r.salle_tp), validation: Boolean(r.validation_requise), reservable: r.reservable !== false, active: r.active !== false };
}

// Réservation de l'API -> ligne prête à afficher : noms, jour lisible, heures entières de Paris, indicateur d'annulation.
// Les créneaux sont à l'heure entière (règle du serveur) : debut et fin sont donc des entiers.
export function versReservation(r, maintenant = new Date()) {
    if (!r || !Number.isInteger(r.id) || !r.debut || !r.fin) {
        throw new TypeError("réservation de l'API invalide");
    }
    const d = partiesParis(r.debut);
    const f = partiesParis(r.fin);
    return {
        id: r.id,
        ressourceId: r.ressource_id,
        utilisateurId: r.utilisateur_id,
        date: d.date,
        debut: d.heure,
        fin: f.heure === 0 ? 24 : f.heure,
        statut: r.statut,
        ressource: r.ressource?.nom ?? "",
        demandeur: r.demandeur?.nom ?? "",
        demandeurRole: r.demandeur?.role ?? "",
        jour: libelleJour(d.date),
        horaire: libelleHoraire(d.heure, f.heure === 0 ? 24 : f.heure),
        annulable: STATUTS_ACTIFS.includes(r.statut) && annulable(r.debut, maintenant),
        debutIso: r.debut
    };
}

// Réservation affichée -> créneau d'AppPlanning { id, ressourceId, jour (0 = lundi), debut, fin, titre, statut }.
export function versCreneau(reservation, titre) {
    return { id: reservation.id, ressourceId: reservation.ressourceId, jour: indexJour(reservation.date), debut: reservation.debut, fin: reservation.fin, titre, statut: reservation.statut };
}

// Créneaux occupés d'une ressource (réponse de /api/ressources/:id/occupation) -> créneaux anonymes d'AppPlanning (« Occupé », gris).
// Le serveur ne donne jamais l'identité de la personne : rien à masquer côté page.
export function versOccupation(ressourceId, creneaux) {
    if (!Number.isInteger(ressourceId) || !Array.isArray(creneaux)) {
        throw new TypeError("ressourceId et tableau de créneaux attendus");
    }
    return creneaux.map((c, i) => {
        const d = partiesParis(c.debut);
        const f = partiesParis(c.fin);
        return { id: `occ-${ressourceId}-${i}`, ressourceId, date: d.date, jour: indexJour(d.date), debut: d.heure, fin: f.heure === 0 ? 24 : f.heure, titre: "Occupé", statut: "annulee", utilisateurId: null };
    });
}

// Action de l'historique déduite du changement de statut : création (ancien statut absent), validation, refus ou annulation.
export function actionDe(ligne) {
    if (!ligne || typeof ligne.nouveau_statut !== "string") {
        throw new TypeError("ligne d'historique invalide");
    }
    if (!ligne.ancien_statut) {
        return "demande";
    }
    return { validee: "validation", refusee: "refus", annulee: "annulation" }[ligne.nouveau_statut] ?? "demande";
}

// Date et heure de Paris lisibles « AAAA-MM-JJ HH:MM » d'une ligne d'historique.
function quand(horodatage) {
    return texteParis(horodatage).replace("T", " ");
}

// Ligne d'historique de l'API -> { id, reservationId, quand, action, libelleAction, acteur, acteurRole, motif }.
export function versHistorique(h) {
    const action = actionDe(h);
    return {
        id: h.id,
        reservationId: h.reservation_id,
        quand: quand(h.horodatage),
        action,
        libelleAction: ACTIONS_HISTORIQUE[action],
        acteurNom: h.acteur?.nom ?? "",
        acteurRole: h.acteur_role,
        motif: h.motif ?? ""
    };
}

// Fusionne, pour une semaine, les créneaux anonymes des autres (versOccupation) et mes réservations détaillées (versReservation).
// Un créneau anonyme qui correspond à l'une de mes réservations actives (même ressource, même jour, même début) est retiré :
// il serait affiché deux fois (une fois « Occupé », une fois avec mon titre et mon statut).
//   occupations : créneaux anonymes (toutes ressources) ; miennes : mes réservations déjà dans la semaine affichée.
export function fusionnerPlanning(occupations, miennes) {
    if (!Array.isArray(occupations) || !Array.isArray(miennes)) {
        throw new TypeError("occupations et miennes doivent être des tableaux");
    }
    const actives = miennes.filter((r) => STATUTS_ACTIFS.includes(r.statut));
    const doublon = (o) => actives.some((r) => r.ressourceId === o.ressourceId && r.date === o.date && r.debut === o.debut);
    return [...occupations.filter((o) => !doublon(o)), ...miennes.map((r) => versCreneau(r, r.ressource))];
}

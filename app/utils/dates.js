// Calculs de dates au format « AAAA-MM-JJ », en UTC : pas de décalage dû au fuseau ni au changement d'heure.
// Auto-importé par Nuxt (dossier app/utils). Sert aux plannings et à la navigation par semaine.
"use strict";

const MS_PAR_JOUR = 86_400_000;
const FORMAT_ISO = /^\d{4}-\d{2}-\d{2}$/;

// Convertit « AAAA-MM-JJ » en Date UTC. Refuse tout ce qui n'est pas une date réelle (ex. 2026-02-30).
export function analyserDate(iso) {
    if (typeof iso !== "string" || !FORMAT_ISO.test(iso)) {
        throw new TypeError(`date invalide : ${iso}`);
    }
    const date = new Date(`${iso}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || formaterDate(date) !== iso) {
        throw new RangeError(`date inexistante : ${iso}`);
    }
    return date;
}

// Date UTC -> « AAAA-MM-JJ ».
export function formaterDate(date) {
    return date.toISOString().slice(0, 10);
}

// Ajoute (ou retire, si négatif) des jours entiers à une date ISO.
export function ajouterJours(iso, jours) {
    if (!Number.isInteger(jours)) {
        throw new TypeError("jours doit être un entier");
    }
    return formaterDate(new Date(analyserDate(iso).getTime() + jours * MS_PAR_JOUR));
}

// Vrai si le texte est une date « AAAA-MM-JJ » réelle (sert à ne pas planter pendant la saisie d'un champ date).
export function estDateValide(iso) {
    try {
        analyserDate(iso);
        return true;
    } catch {
        return false; // saisie en cours ou incomplète : ce n'est pas une erreur du programme
    }
}

// Nombre de jours entre deux dates ISO (positif si `fin` est après `debut`).
export function ecartJours(debut, fin) {
    return Math.round((analyserDate(fin).getTime() - analyserDate(debut).getTime()) / MS_PAR_JOUR);
}

// Lundi de la semaine qui contient la date (la semaine commence le lundi).
export function lundiDe(iso) {
    const jourSemaine = analyserDate(iso).getUTCDay(); // 0 = dimanche
    return ajouterJours(iso, -((jourSemaine + 6) % 7));
}

// Index du jour dans la semaine (0 = lundi ... 6 = dimanche) ; sert à placer un créneau dans le planning.
export function indexJour(iso) {
    return (analyserDate(iso).getUTCDay() + 6) % 7;
}

const FORMAT_COURT = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const FORMAT_JOUR = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

// « jeu. 10 déc. » pour l'affichage d'un jour.
export function libelleJour(iso) {
    return FORMAT_JOUR.format(analyserDate(iso));
}

// « Semaine du 7 déc. au 11 déc. 2026 » (du lundi au vendredi) à partir du lundi.
export function libelleSemaine(lundi) {
    const vendredi = ajouterJours(lundi, 4);
    return `Semaine du ${FORMAT_COURT.format(analyserDate(lundi))} au ${FORMAT_COURT.format(analyserDate(vendredi))} ${analyserDate(vendredi).getUTCFullYear()}`;
}

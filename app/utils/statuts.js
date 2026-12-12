// Statuts d'une réservation et leur libellé affiché. Auto-importé par Nuxt (dossier app/utils).
// Une seule liste pour les badges, les créneaux du planning et la page /charte-graphique : ajouter un statut ici,
// puis sa couleur dans app/assets/css/charte.css (classe .statut--<clé>).
"use strict";

export const LIBELLES_STATUT = {
    validee: "Validée",
    demandee: "Demandée",
    refusee: "Refusée",
    annulee: "Annulée"
};

// Vrai si `statut` est l'un des statuts connus (sert de validateur de prop Vue).
export function estStatut(statut) {
    return typeof statut === "string" && Object.hasOwn(LIBELLES_STATUT, statut);
}

// Type de bandeau (AppAlerte) -> classe de couleur de statut : une seule palette pour badges, créneaux et bandeaux.
export const CLASSE_ALERTE = {
    succes: "statut--validee",
    info: "statut--annulee",
    avertissement: "statut--demandee",
    erreur: "statut--refusee"
};

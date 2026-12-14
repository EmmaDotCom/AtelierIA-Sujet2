// Menu de navigation de chaque rôle (un seul endroit). Auto-importé par Nuxt (dossier app/utils).
// Le menu n'est qu'un confort d'affichage : l'accès aux pages est décidé par app/utils/acces.js, la vraie protection par l'API.
"use strict";

const COMMUN_DEBUT = [{ to: "/tableau-de-bord", libelle: "Tableau de bord" }];
const COMPTE = { to: "/compte", libelle: "Compte" };
// Écrans de gestion communs au gestionnaire et à l'admin (permissions valider_reservation, gerer_ressources, voir_historique, inviter).
const GESTION = [
    { to: "/gestion/demandes", libelle: "Demandes" },
    { to: "/gestion/planning", libelle: "Planning" },
    { to: "/gestion/ressources", libelle: "Ressources" },
    { to: "/gestion/historique", libelle: "Historique" },
    { to: "/gestion/comptes", libelle: "Comptes" }
];

export const MENUS = {
    etudiant: [
        ...COMMUN_DEBUT,
        { to: "/ressources", libelle: "Ressources" },
        { to: "/planning", libelle: "Planning" },
        { to: "/reservations", libelle: "Mes réservations" },
        COMPTE
    ],
    enseignant: [
        ...COMMUN_DEBUT,
        { to: "/ressources", libelle: "Ressources" },
        { to: "/planning", libelle: "Planning" },
        { to: "/reservations", libelle: "Mes réservations" },
        { to: "/enseignant/salles-tp", libelle: "Salles de TP" },
        COMPTE
    ],
    gestionnaire: [...COMMUN_DEBUT, ...GESTION, COMPTE],
    // L'admin a tout ce qu'a le gestionnaire, plus la gestion des rôles (permission gerer_roles).
    admin: [...COMMUN_DEBUT, ...GESTION, { to: "/gestion/roles", libelle: "Rôles" }, COMPTE]
};

// Menu de navigation de chaque rôle (un seul endroit). Auto-importé par Nuxt (dossier app/utils).
// Le menu n'est qu'un confort d'affichage : l'accès réel aux pages est contrôlé par app/utils/acces.js (et, plus tard, par le serveur).
"use strict";

const COMMUN_DEBUT = [{ to: "/tableau-de-bord", libelle: "Tableau de bord" }];
const COMPTE = { to: "/compte", libelle: "Compte" };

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
    gestionnaire: [
        ...COMMUN_DEBUT,
        { to: "/gestion/demandes", libelle: "Demandes" },
        { to: "/gestion/planning", libelle: "Planning" },
        { to: "/gestion/ressources", libelle: "Ressources" },
        { to: "/gestion/roles", libelle: "Rôles" },
        { to: "/gestion/historique", libelle: "Historique" },
        COMPTE
    ]
};

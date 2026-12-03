// Règles d'accès aux pages, sans dépendance à Nuxt (donc testables seules) : utilisées par le middleware app/middleware/acces.global.js.
// ATTENTION : tant que l'authentification Supabase n'existe pas (ticket T-06), le rôle vient d'un cookie de MAQUETTE
// (app/composables/useSession.js). Ces règles ne protègent donc rien : elles montrent seulement le parcours de chaque rôle.
// La vraie protection sera faite côté serveur (rôle lu dans la table profils, jamais envoyé par le navigateur).
"use strict";

import { estRole } from "./roles.js";

export const PAGE_CONNEXION = "/connexion";
export const PAGE_ACCUEIL = "/tableau-de-bord";
export const PAGE_REFUS = "/acces-refuse";
const PAGES_LIBRES = ["/charte-graphique"]; // accessibles sans connexion (outil de développement)

// Préfixes réservés à certains rôles : tout le reste est ouvert à tout utilisateur connecté.
const REGLES = [
    { prefixe: "/gestion", roles: ["gestionnaire"] },
    { prefixe: "/enseignant", roles: ["enseignant"] },
    { prefixe: "/reservations", roles: ["etudiant", "enseignant"] }
];

// Retire le « / » final (« /connexion/ » = « /connexion ») ; la racine reste « / ».
function normaliser(chemin) {
    if (typeof chemin !== "string" || !chemin.startsWith("/")) {
        throw new TypeError("chemin invalide : doit commencer par /");
    }
    return chemin.length > 1 ? chemin.replace(/\/+$/, "") : chemin;
}

function sousChemin(chemin, prefixe) {
    return chemin === prefixe || chemin.startsWith(`${prefixe}/`);
}

// Vrai pour /connexion et /connexion/<n'importe quoi> : sert à masquer la navigation dans l'en-tête.
export function estPageConnexion(chemin) {
    return sousChemin(normaliser(chemin), PAGE_CONNEXION);
}

// Décision pour un visiteur non connecté : seules la connexion (choix, puis rôle connu), la charte et /api sont libres.
function redirectionVisiteur(propre) {
    if (PAGES_LIBRES.includes(propre) || propre === PAGE_CONNEXION || sousChemin(propre, "/api")) {
        return null;
    }
    const segments = propre.split("/"); // ["", "connexion", "etudiant"]
    if (segments[1] === "connexion" && segments.length === 3 && estRole(segments[2])) {
        return null;
    }
    return PAGE_CONNEXION;
}

// Retourne le chemin vers lequel rediriger, ou null si la page demandée est autorisée.
// `role` : rôle de la session de maquette (null si personne n'est connecté).
export function redirection(chemin, role = null) {
    const propre = normaliser(chemin);
    if (role !== null && !estRole(role)) {
        throw new TypeError("rôle invalide");
    }
    if (sousChemin(propre, "/api")) {
        return null; // les routes d'API ne sont pas des pages : le serveur gère ses propres erreurs (404, 405...)
    }
    if (role === null) {
        return redirectionVisiteur(propre);
    }
    if (propre === "/") {
        return PAGE_ACCUEIL;
    }
    const regle = REGLES.find((r) => sousChemin(propre, r.prefixe));
    return regle && !regle.roles.includes(role) ? PAGE_REFUS : null;
}

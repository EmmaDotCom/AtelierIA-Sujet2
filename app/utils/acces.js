// Règles d'accès aux pages, sans dépendance à Nuxt (donc testables seules) : utilisées par le middleware app/middleware/acces.global.js.
// Tant que l'authentification Supabase n'existe pas (ticket T-06), personne n'est connecté : toute page sauf la connexion
// et la charte graphique renvoie vers /connexion.
"use strict";

import { estRole } from "./roles.js";

export const PAGE_CONNEXION = "/connexion";
const PAGES_LIBRES = ["/charte-graphique"]; // accessibles sans connexion (outil de développement)

// Retire le « / » final (« /connexion/ » = « /connexion ») ; la racine reste « / ».
function normaliser(chemin) {
    if (typeof chemin !== "string" || !chemin.startsWith("/")) {
        throw new TypeError("chemin invalide : doit commencer par /");
    }
    return chemin.length > 1 ? chemin.replace(/\/+$/, "") : chemin;
}

// Vrai pour /connexion et /connexion/<n'importe quoi> : sert à masquer la navigation dans l'en-tête.
export function estPageConnexion(chemin) {
    const propre = normaliser(chemin);
    return propre === PAGE_CONNEXION || propre.startsWith(`${PAGE_CONNEXION}/`);
}

// Retourne le chemin vers lequel rediriger, ou null si la page demandée est autorisée.
// /connexion/<rôle> est valide pour un rôle connu seulement ; un rôle inconnu revient au choix du profil.
export function redirection(chemin) {
    const propre = normaliser(chemin);
    if (PAGES_LIBRES.includes(propre) || propre === PAGE_CONNEXION) {
        return null;
    }
    // Les routes d'API ne sont pas des pages : leur protection est faite côté serveur (une redirection masquerait leurs erreurs 404 / 405).
    if (propre === "/api" || propre.startsWith("/api/")) {
        return null;
    }
    const segments = propre.split("/"); // ["", "connexion", "etudiant"]
    if (segments[1] === "connexion" && segments.length === 3 && estRole(segments[2])) {
        return null;
    }
    return PAGE_CONNEXION;
}

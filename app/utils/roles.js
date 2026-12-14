// Rôles des utilisateurs : mêmes codes que la table `roles` de supabase/schema.sql (du moins au plus privilégié).
// Auto-importé par Nuxt (dossier app/utils). Le rôle affiché sur la page de connexion n'est qu'une indication :
// le rôle réel vient toujours du serveur (GET /api/profil, table profils), jamais du navigateur.
"use strict";

export const LIBELLES_ROLE = {
    etudiant: "Étudiant",
    enseignant: "Enseignant",
    gestionnaire: "Gestionnaire",
    admin: "Administrateur"
};

// Rôles qui administrent le site (écrans /gestion) : le gestionnaire et l'admin ; seul l'admin gère les rôles.
export const ROLES_GESTION = ["gestionnaire", "admin"];

// Vrai si `role` est un rôle connu (Object.hasOwn évite que « constructor » ou « __proto__ » passent pour des rôles).
export function estRole(role) {
    return typeof role === "string" && Object.hasOwn(LIBELLES_ROLE, role);
}

// Vrai si ce rôle a accès aux écrans de gestion (demandes, planning, ressources, historique, comptes).
export function estRoleGestion(role) {
    return ROLES_GESTION.includes(role);
}

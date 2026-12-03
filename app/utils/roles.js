// Rôles des utilisateurs : mêmes clés que l'énumération `role_utilisateur` de supabase/schema.sql.
// Auto-importé par Nuxt (dossier app/utils). Le rôle affiché sur la page de connexion n'est qu'une indication :
// le rôle réel vient toujours du serveur (table profils), jamais du navigateur.
"use strict";

export const LIBELLES_ROLE = {
    etudiant: "Étudiant",
    enseignant: "Enseignant",
    gestionnaire: "Gestionnaire"
};

// Vrai si `role` est un rôle connu (Object.hasOwn évite que « constructor » ou « __proto__ » passent pour des rôles).
export function estRole(role) {
    return typeof role === "string" && Object.hasOwn(LIBELLES_ROLE, role);
}

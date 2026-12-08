// Règles métier des rôles et permissions (ticket T-14), en fonctions PURES : aucune base, aucun réseau.
// Entrées : des objets simples déjà lus en base par l'API (profil de l'acteur avec ses permissions, profil visé…).
// Sorties : une valeur, ou une ErreurApi avec un message clair pour l'utilisateur.
// La base applique les mêmes règles (supabase/schema.sql : changer_role, a_permission) : ici on donne un message
// précis AVANT d'appeler Supabase ; la base reste la garantie finale, y compris en cas de requêtes simultanées.
import { ErreurApi } from "../erreurs.js";

// Les 4 rôles, du moins au plus privilégié (même ordre que la colonne roles.rang).
export const ROLES = ["etudiant", "enseignant", "gestionnaire", "admin"];

// Rôles qu'une permission d'invitation autorise à attribuer (décision d'Emma du 2026-12-03).
const ROLES_INVITATION_SIMPLE = ["etudiant", "enseignant"];

// Vérifie la forme d'une liste de permissions (tableau de codes texte).
function verifierPermissions(permissions) {
    if (!Array.isArray(permissions) || permissions.some((p) => typeof p !== "string")) {
        throw new TypeError("permissions doit être un tableau de textes");
    }
}

// Vrai si la liste de permissions contient `code`. Le code teste une permission, jamais un nom de rôle.
export function aPermission(permissions, code) {
    verifierPermissions(permissions);
    if (typeof code !== "string" || code === "") {
        throw new TypeError("code de permission obligatoire");
    }
    return permissions.includes(code);
}

// Lève une ErreurApi 403 si la permission manque.
export function exigerPermission(permissions, code) {
    if (!aPermission(permissions, code)) {
        throw new ErreurApi(403, "PERMISSION_MANQUANTE", "Vous n'avez pas le droit d'effectuer cette action.");
    }
}

// Rôles qu'une personne peut attribuer par invitation, selon ses permissions.
// inviter_tout_role (admin) : les 4 rôles ; inviter (gestionnaire) : étudiant et enseignant ; sinon : aucun.
export function rolesInvitables(permissions) {
    verifierPermissions(permissions);
    if (permissions.includes("inviter_tout_role")) {
        return [...ROLES];
    }
    if (permissions.includes("inviter")) {
        return [...ROLES_INVITATION_SIMPLE];
    }
    return [];
}

// Contrôle un changement de rôle avant de l'envoyer à la base (fonction SQL changer_role).
// acteur : { id, permissions } ; cible : { id, role } ; nouveauRole : code ; adminsActifs : nombre d'admins actifs.
// Retourne { change: false } si le rôle est déjà le bon (rien à faire), { change: true } sinon ; lève une ErreurApi si refusé.
export function verifierChangementRole({ acteur, cible, nouveauRole, adminsActifs }) {
    if (!acteur || typeof acteur.id !== "string" || !cible || typeof cible.id !== "string") {
        throw new TypeError("acteur et cible doivent avoir un id");
    }
    if (!Number.isInteger(adminsActifs) || adminsActifs < 0) {
        throw new TypeError("adminsActifs doit être un entier positif ou nul");
    }
    exigerPermission(acteur.permissions, "gerer_roles");
    if (!ROLES.includes(nouveauRole)) {
        throw new ErreurApi(400, "VALIDATION", `Rôle inconnu. Rôles possibles : ${ROLES.join(", ")}.`);
    }
    if (acteur.id === cible.id) {
        throw new ErreurApi(409, "PROPRE_ROLE", "Vous ne pouvez pas modifier votre propre rôle.");
    }
    if (cible.role === nouveauRole) {
        return { change: false };
    }
    // Retirer le rôle admin à quelqu'un alors qu'il est le seul admin actif laisserait le site sans administrateur.
    if (cible.role === "admin" && adminsActifs <= 1) {
        throw new ErreurApi(409, "DERNIER_ADMIN", "Impossible de retirer le rôle du dernier admin.");
    }
    return { change: true };
}

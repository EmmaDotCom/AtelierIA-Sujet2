// Mise en forme du profil renvoyé au navigateur (GET /api/profil, connexion). Pur : testé par test/unit/profil.test.js.
// Entrée : les données lues en base (profil, rôle, permissions, nombre de réservations actives).
// Sortie : uniquement ce dont le front a besoin ; jamais de colonne interne ni de donnée d'un autre utilisateur.
import { rolesInvitables } from "./roles.js";

// Construit le profil public. `profil` : { id, nom, actif, role: { code, libelle, couleur, quota_actives } } ;
// `permissions` : codes accordés ; `reservationsActives` : nombre de réservations demandées ou validées.
export function formaterProfil({ profil, permissions, reservationsActives }) {
    if (!profil || typeof profil.id !== "string" || !profil.role || typeof profil.role.code !== "string") {
        throw new TypeError("profil complet attendu (id et rôle)");
    }
    if (!Array.isArray(permissions) || !Number.isInteger(reservationsActives) || reservationsActives < 0) {
        throw new TypeError("permissions (tableau) et reservationsActives (entier ≥ 0) attendus");
    }
    const max = profil.role.quota_actives;
    return {
        id: profil.id,
        nom: profil.nom,
        role: { code: profil.role.code, libelle: profil.role.libelle, couleur: profil.role.couleur },
        permissions: [...permissions].sort(),
        // Quota restant affiché sur le profil (énoncé : étudiant 2, enseignant 5). Jamais négatif à l'affichage.
        quota: { max, utilise: reservationsActives, restant: Math.max(0, max - reservationsActives) },
        // Rôles que cette personne peut attribuer en créant un compte (vide si elle ne peut pas en créer).
        rolesAttribuables: rolesInvitables(permissions)
    };
}

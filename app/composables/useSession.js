// Session de MAQUETTE : mémorise le rôle choisi à la connexion dans un cookie, pour pouvoir parcourir les écrans de chaque rôle.
// Elle ne prouve rien (n'importe qui peut écrire ce cookie) et ne donne aucun droit réel : elle sera remplacée par Supabase Auth
// (ticket T-06), où le rôle sera lu côté serveur. Entrées/sorties : { role, utilisateur, ouvrir(role), fermer() }.
import { computed } from "vue";
import { useCookie } from "#imports";
import { estRole } from "~/utils/roles.js";
import { UTILISATEUR_PAR_ROLE } from "~/utils/donnees-maquette.js";

const DUREE_SESSION_S = 8 * 3600;

export function useSession() {
    const cookie = useCookie("maquette_role", { sameSite: "lax", path: "/", maxAge: DUREE_SESSION_S });
    // Un cookie modifié à la main (valeur inconnue) est traité comme « personne de connecté ».
    const role = computed(() => (estRole(cookie.value) ? cookie.value : null));
    const utilisateur = computed(() => (role.value ? UTILISATEUR_PAR_ROLE[role.value] : null));

    // Ouvre la session avec ce rôle (vérifié) ; lève une erreur si le rôle est inconnu.
    function ouvrir(nouveauRole) {
        if (!estRole(nouveauRole)) {
            throw new TypeError(`rôle inconnu : ${nouveauRole}`);
        }
        cookie.value = nouveauRole;
    }

    // Ferme la session (supprime le cookie).
    function fermer() {
        cookie.value = null;
    }

    return { role, utilisateur, ouvrir, fermer };
}

// POST /api/auth/deconnexion (ticket T-15) : ferme la session.
// Révoque les jetons de renouvellement chez Supabase (la session ne peut plus être prolongée, même si un cookie
// a été copié), puis efface les cookies. Répond toujours 200 : se déconnecter sans être connecté n'est pas une erreur.
import { definirRoute } from "../../utils/route.js";
import { createAdminClient } from "../../utils/supabase.js";
import { COOKIE_ACCES } from "../../utils/cookies.js";
import { effacerSession } from "../../utils/session.js";

export default definirRoute(async (event) => {
    const jeton = getCookie(event, COOKIE_ACCES);
    if (jeton) {
        const { error } = await createAdminClient().auth.admin.signOut(jeton);
        // Jeton déjà expiré ou révoqué : rien à révoquer, ce n'est pas bloquant ; on le note côté serveur.
        if (error) {
            console.warn("[api] déconnexion : révocation impossible :", error.message);
        }
    }
    effacerSession(event);
    return { deconnecte: true };
});

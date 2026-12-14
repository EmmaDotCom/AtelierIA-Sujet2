// GET /api/historique (ticket T-08) : historique complet des changements d'état, en lecture seule.
// Permission voir_historique (gestionnaire, admin). Erreurs : 401 NON_CONNECTE, 403 PERMISSION_MANQUANTE.
import { definirRoute } from "../utils/route.js";
import { exigerUtilisateur } from "../utils/session.js";
import { exigerPermission } from "../utils/regles/roles.js";
import { listerHistorique } from "../utils/depots/reservations.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "voir_historique");
    return listerHistorique();
});

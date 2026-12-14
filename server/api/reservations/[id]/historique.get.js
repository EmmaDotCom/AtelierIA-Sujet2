// GET /api/reservations/:id/historique : changements d'état d'une réservation (frise de la page de détail).
// Visible par la personne qui a réservé et par celles qui ont voir_historique. Les autres reçoivent 404 (rien n'est révélé).
import { definirRoute } from "../../../utils/route.js";
import { exigerUtilisateur } from "../../../utils/session.js";
import { exigerIdentifiant } from "../../../utils/validation.js";
import { ErreurApi } from "../../../utils/erreurs.js";
import { chargerReservation, listerHistoriqueReservation } from "../../../utils/depots/reservations.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    const id = exigerIdentifiant(getRouterParam(event, "id"), "id");
    const reservation = await chargerReservation(id);
    const autorise = reservation && (reservation.utilisateur_id === acteur.id || acteur.permissions.includes("voir_historique"));
    if (!autorise) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette réservation n'existe pas.");
    }
    return listerHistoriqueReservation(id);
});

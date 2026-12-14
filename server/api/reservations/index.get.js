// GET /api/reservations : les réservations de la personne connectée ; avec la permission valider_reservation,
// celles de tout le monde (écran des demandes), avec le nom du demandeur. Erreur : 401 NON_CONNECTE.
import { definirRoute } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { listerReservations } from "../../utils/depots/reservations.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    const toutes = acteur.permissions.includes("valider_reservation");
    return listerReservations({ utilisateurId: acteur.id, toutes });
});

// POST /api/reservations/:id/valider | refuser | annuler (tickets T-04, T-07, T-08). Corps facultatif : { motif }.
// Les règles (permission, état de départ, 24 h) sont contrôlées ici pour un message clair, puis refaites et appliquées par
// changer_statut_reservation (SQL) avec verrou et ligne d'historique dans la même transaction.
// Réponse : { id, statut } après le changement. Erreurs : 401, 403, 404 INTROUVABLE, 409 TRANSITION_INTERDITE / ANNULATION_TARDIVE.
import { definirRoute, lireCorps } from "../../../utils/route.js";
import { exigerUtilisateur } from "../../../utils/session.js";
import { exigerChoix, exigerIdentifiant, exigerTexte } from "../../../utils/validation.js";
import { ErreurApi } from "../../../utils/erreurs.js";
import { verifierAction } from "../../../utils/regles/reservations.js";
import { chargerReservation, changerStatut } from "../../../utils/depots/reservations.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    const action = exigerChoix(getRouterParam(event, "action"), "action", ["valider", "refuser", "annuler"]);
    const id = exigerIdentifiant(getRouterParam(event, "id"), "id");
    const corps = await lireCorps(event).catch(() => ({}));
    const motif = corps.motif === undefined || corps.motif === null ? null : exigerTexte(corps.motif, "motif", 500);
    const reservation = await chargerReservation(id);
    // Réservation d'un autre sans droit de validation : même réponse qu'une réservation absente (on ne révèle rien).
    if (!reservation || (reservation.utilisateur_id !== acteur.id && !acteur.permissions.includes("valider_reservation"))) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette réservation n'existe pas.");
    }
    const statut = verifierAction(action, reservation, acteur, new Date());
    await changerStatut({ acteurId: acteur.id, reservationId: id, action, motif });
    return { id, statut };
});

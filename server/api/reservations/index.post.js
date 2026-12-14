// POST /api/reservations (ticket T-19) : demande de réservation. Corps : { ressourceId, debut, fin } (dates ISO avec fuseau).
// Contrôles dans l'ordre : connecté, permission reserver, entrées, créneau (durée, horaires 8 h-18 h Paris), ressource
// (active, salle de TP), quota. Puis creer_reservation (SQL) refait quota et chevauchement dans UNE transaction :
// deux demandes simultanées sur le même créneau ou le même quota n'en laissent passer qu'une.
// Réponse 201 : { id, statut } ; statut « validee » (ressource sans validation) ou « demandee ».
// Erreurs : 400 VALIDATION / CRENEAU_INVALIDE / HORS_HORAIRES, 403, 404 INTROUVABLE, 409 CRENEAU_PRIS / QUOTA_ATTEINT.
import { definirRoute, lireCorps } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { exigerDate, exigerIdentifiant } from "../../utils/validation.js";
import { ErreurApi } from "../../utils/erreurs.js";
import { exigerPermission } from "../../utils/regles/roles.js";
import { statutInitial, verifierCreneau, verifierQuota, verifierRessourceReservable } from "../../utils/regles/reservations.js";
import { chargerRessource, compterActives, creerReservation } from "../../utils/depots/reservations.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "reserver");
    const corps = await lireCorps(event);
    const ressourceId = exigerIdentifiant(corps.ressourceId, "ressourceId");
    const debut = exigerDate(corps.debut, "debut");
    const fin = exigerDate(corps.fin, "fin");
    verifierCreneau(debut, fin);
    const ressource = await chargerRessource(ressourceId);
    if (!ressource) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    verifierRessourceReservable(ressource, acteur.permissions);
    verifierQuota(await compterActives(acteur.id), acteur.role.quota_actives);
    const id = await creerReservation({ utilisateurId: acteur.id, ressourceId, debut, fin });
    setResponseStatus(event, 201);
    return { id, statut: statutInitial(ressource) };
});

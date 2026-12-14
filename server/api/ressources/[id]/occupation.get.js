// GET /api/ressources/:id/occupation?semaine=AAAA-MM-JJ (ticket T-18) : créneaux occupés de la semaine (lundi-dimanche, heure de Paris).
// Renvoie { ressource, semaine, creneaux: [{ debut, fin, statut }] } : jamais l'identité de la personne qui a réservé.
// Erreurs : 401 NON_CONNECTE, 400 VALIDATION, 404 INTROUVABLE.
import { definirRoute } from "../../../utils/route.js";
import { exigerUtilisateur } from "../../../utils/session.js";
import { exigerIdentifiant } from "../../../utils/validation.js";
import { ErreurApi } from "../../../utils/erreurs.js";
import { fenetreSemaine } from "../../../utils/regles/reservations.js";
import { chargerRessource, listerOccupation } from "../../../utils/depots/reservations.js";

export default definirRoute(async (event) => {
    await exigerUtilisateur(event);
    const id = exigerIdentifiant(getRouterParam(event, "id"), "id");
    const semaine = getQuery(event).semaine;
    const fenetre = fenetreSemaine(typeof semaine === "string" ? semaine : new Date().toISOString().slice(0, 10));
    const ressource = await chargerRessource(id);
    if (!ressource || !ressource.active) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    const creneaux = await listerOccupation(id, fenetre.depuis, fenetre.jusqua);
    return {
        ressource: { id: ressource.id, nom: ressource.nom, type: ressource.type, salle_tp: ressource.salle_tp },
        semaine: fenetre.lundi,
        creneaux
    };
});

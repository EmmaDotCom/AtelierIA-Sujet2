// GET /api/ressources (ticket T-17) : ressources actives (salles et matériel), filtrables par `?type=salle` ou `?type=materiel`.
// Chaque ressource indique `reservable` : faux pour une salle de TP si la personne n'a pas reserver_salle_tp.
// `?toutes=1` (permission gerer_ressources) renvoie aussi les ressources inactives, sans le champ `reservable` (écran de gestion).
// Erreurs : 401 NON_CONNECTE, 403 (toutes=1 sans permission), 400 VALIDATION (type inconnu).
import { definirRoute } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { exigerChoix } from "../../utils/validation.js";
import { listerRessources } from "../../utils/depots/reservations.js";
import { listerToutesRessources } from "../../utils/depots/ressources.js";
import { exigerPermission } from "../../utils/regles/roles.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    const brut = getQuery(event).type;
    const type = brut === undefined ? undefined : exigerChoix(brut, "type", ["salle", "materiel"]);
    // ?toutes=1 : liste de gestion, inactives comprises (permission gerer_ressources) ; sinon seulement les actives.
    if (getQuery(event).toutes === "1") {
        exigerPermission(acteur.permissions, "gerer_ressources");
        return listerToutesRessources();
    }
    const ressources = await listerRessources(type);
    return ressources.map((r) => ({
        ...r,
        reservable: !r.salle_tp || acteur.permissions.includes("reserver_salle_tp")
    }));
});

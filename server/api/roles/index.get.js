// GET /api/roles (ticket T-05) : les rôles avec leur quota de réservations actives, pour l'écran « Quotas par rôle ».
// Réservé à la permission gerer_roles. Réponse : [{ code, libelle, couleur, quota_actives }], du moins au plus privilégié.
import { definirRoute } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { exigerPermission } from "../../utils/regles/roles.js";
import { listerRoles } from "../../utils/depots/ressources.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "gerer_roles");
    return listerRoles();
});

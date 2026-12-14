// PATCH /api/roles/:code (ticket T-05) : change le quota de réservations actives d'un rôle. Corps : { quota } (entier de 1 à 1000).
// Réservé à la permission gerer_roles (admin). Cas limite « le rôle change » : les réservations déjà actives sont conservées ;
// le nouveau quota ne s'applique qu'aux NOUVELLES demandes (creer_reservation relit le quota à chaque demande).
// Réponse : le rôle à jour. Erreurs : 401, 403, 400 VALIDATION, 404 INTROUVABLE.
import { definirRoute, lireCorps } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { ErreurApi } from "../../utils/erreurs.js";
import { exigerPermission } from "../../utils/regles/roles.js";
import { exigerCodeRole, exigerQuota } from "../../utils/regles/ressources.js";
import { mettreAJourQuota } from "../../utils/depots/ressources.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "gerer_roles");
    const code = exigerCodeRole(getRouterParam(event, "code"));
    const { quota } = await lireCorps(event);
    const role = await mettreAJourQuota(code, exigerQuota(quota));
    if (!role) {
        throw new ErreurApi(404, "INTROUVABLE", "Ce rôle n'existe pas.");
    }
    return role;
});

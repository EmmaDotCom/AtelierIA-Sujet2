// PATCH /api/profils/:id/role (ticket T-14) : change le rôle d'une personne. Corps : { role }.
// Contrôles dans l'ordre : connecté et actif, permission gerer_roles, rôle connu, pas son propre rôle,
// jamais le dernier admin (messages clairs) ; la base refait ces contrôles et écrit l'historique (changer_role).
// Réponse : le profil de la personne visée après le changement.
import { definirRoute, lireCorps } from "../../../utils/route.js";
import { exigerUtilisateur } from "../../../utils/session.js";
import { exigerUuid } from "../../../utils/validation.js";
import { ErreurApi } from "../../../utils/erreurs.js";
import { verifierChangementRole } from "../../../utils/regles/roles.js";
import { chargerProfil, compterAdminsActifs, changerRole } from "../../../utils/depots/profils.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    const cibleId = exigerUuid(getRouterParam(event, "id"), "id");
    const { role } = await lireCorps(event);
    const cible = await chargerProfil(cibleId);
    if (!cible) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette personne n'existe pas.");
    }
    const { change } = verifierChangementRole({
        acteur, cible: { id: cible.id, role: cible.role.code }, nouveauRole: role, adminsActifs: await compterAdminsActifs()
    });
    if (change) {
        await changerRole(acteur.id, cible.id, role);
    }
    return chargerProfil(cible.id);
});

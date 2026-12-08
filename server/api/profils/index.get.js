// GET /api/profils (ticket T-14) : liste des personnes, pour l'écran de gestion des rôles.
// Réservé à la permission gerer_roles. Réponse : [{ id, nom, actif, role: { code, libelle, couleur } }].
import { definirRoute } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { exigerPermission } from "../../utils/regles/roles.js";
import { listerProfils } from "../../utils/depots/profils.js";

export default definirRoute(async (event) => {
    const utilisateur = await exigerUtilisateur(event);
    exigerPermission(utilisateur.permissions, "gerer_roles");
    return listerProfils();
});

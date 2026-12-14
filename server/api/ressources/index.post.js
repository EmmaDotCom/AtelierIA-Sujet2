// POST /api/ressources (ticket T-27) : crée une salle ou un matériel. Réservé à la permission gerer_ressources.
// Corps : { nom, type: "salle" | "materiel", salleTp?, validationRequise?, active? } ; une salle de TP doit être une salle.
// Réponse 201 : la ressource créée { id, nom, type, salle_tp, validation_requise, active }.
// Erreurs : 401 NON_CONNECTE, 403 PERMISSION_MANQUANTE, 400 VALIDATION.
import { definirRoute, lireCorps } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { exigerPermission } from "../../utils/regles/roles.js";
import { validerCreationRessource } from "../../utils/regles/ressources.js";
import { insererRessource } from "../../utils/depots/ressources.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "gerer_ressources");
    const ressource = validerCreationRessource(await lireCorps(event));
    const creee = await insererRessource(ressource);
    setResponseStatus(event, 201);
    return creee;
});

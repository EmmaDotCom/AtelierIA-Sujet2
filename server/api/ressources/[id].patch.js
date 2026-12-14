// PATCH /api/ressources/:id (ticket T-27) : modifie une ressource (nom, type, salle de TP, validation, active). Réservé à gerer_ressources.
// Corps partiel : seuls les champs présents changent. Désactiver (active: false) retire la ressource des choix sans toucher
// aux réservations existantes ni à leur historique (qui ne peut pas être supprimé).
// Réponse : la ressource à jour. Erreurs : 401, 403, 400 VALIDATION, 404 INTROUVABLE.
import { definirRoute, lireCorps } from "../../utils/route.js";
import { exigerUtilisateur } from "../../utils/session.js";
import { exigerIdentifiant } from "../../utils/validation.js";
import { ErreurApi } from "../../utils/erreurs.js";
import { exigerPermission } from "../../utils/regles/roles.js";
import { fusionnerRessource } from "../../utils/regles/ressources.js";
import { chargerRessource } from "../../utils/depots/reservations.js";
import { mettreAJourRessource } from "../../utils/depots/ressources.js";

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "gerer_ressources");
    const id = exigerIdentifiant(getRouterParam(event, "id"), "id");
    const corps = await lireCorps(event);
    const existante = await chargerRessource(id);
    if (!existante) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    const miseAJour = await mettreAJourRessource(id, fusionnerRessource(existante, corps));
    if (!miseAJour) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    return miseAJour;
});

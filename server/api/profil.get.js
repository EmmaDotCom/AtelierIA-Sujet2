// GET /api/profil (tickets T-14, T-15) : profil de la personne connectée.
// Réponse : { id, nom, role: { code, libelle, couleur }, permissions, quota: { max, utilise, restant }, rolesAttribuables }.
// Erreurs : 401 NON_CONNECTE, 403 COMPTE_DESACTIVE.
import { definirRoute } from "../utils/route.js";
import { exigerUtilisateur } from "../utils/session.js";
import { formaterProfil } from "../utils/regles/profil.js";
import { compterReservationsActives } from "../utils/depots/profils.js";

export default definirRoute(async (event) => {
    const utilisateur = await exigerUtilisateur(event);
    return formaterProfil({ profil: utilisateur, permissions: utilisateur.permissions, reservationsActives: await compterReservationsActives(utilisateur.id) });
});

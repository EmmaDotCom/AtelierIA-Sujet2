// POST /api/auth/connexion (ticket T-15) : connexion par e-mail et mot de passe.
// Corps : { email, motDePasse }. Réponse 200 : le profil public (jamais les jetons, rangés dans des cookies httpOnly).
// Erreurs : 400 VALIDATION, 401 IDENTIFIANTS_INVALIDES (message unique), 403 COMPTE_DESACTIVE, 429 TROP_DE_TENTATIVES.
import { definirRoute, lireCorps } from "../../utils/route.js";
import { exigerEmail, exigerTexte } from "../../utils/validation.js";
import { creerLimiteur, exigerTentative } from "../../utils/limiteur.js";
import { connecter, poserSession, chargerUtilisateurActif } from "../../utils/session.js";
import { formaterProfil } from "../../utils/regles/profil.js";
import { compterReservationsActives } from "../../utils/depots/profils.js";

// 5 tentatives par minute pour un même couple (adresse IP, e-mail) : freine le forçage de mot de passe
// sans bloquer toute une salle derrière la même IP. Limite approximative sur Vercel (voir limiteur.js).
const limiteur = creerLimiteur({ maxTentatives: 5, fenetreMs: 60_000 });

export default definirRoute(async (event) => {
    const corps = await lireCorps(event);
    const email = exigerEmail(corps.email);
    // À la connexion, pas de longueur minimale : on vérifie seulement qu'un mot de passe est fourni.
    const motDePasse = exigerTexte(corps.motDePasse, "motDePasse", 200);
    exigerTentative(limiteur, `connexion:${getRequestIP(event, { xForwardedFor: true }) ?? "inconnue"}:${email}`);
    const session = await connecter(email, motDePasse);
    poserSession(event, session);
    // Compte désactivé ou sans profil : 403, et les cookies tout juste posés sont effacés.
    const utilisateur = await chargerUtilisateurActif(event, session.user.id);
    return formaterProfil({ profil: utilisateur, permissions: utilisateur.permissions, reservationsActives: await compterReservationsActives(utilisateur.id) });
});

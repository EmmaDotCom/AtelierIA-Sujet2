// POST /api/comptes (ticket T-22) : un gestionnaire ou un admin crée le compte d'une personne.
// Remplace l'invitation par e-mail (bonus, étape 2b) : l'inscription libre reste impossible.
// Corps : { email, nom, role, motDePasse } (mot de passe provisoire, 10 caractères minimum).
// Réponse 201 : { id, email, nom, role }. Erreurs : 400 VALIDATION, 403 PERMISSION_MANQUANTE ou ROLE_NON_AUTORISE,
// 409 EMAIL_DEJA_UTILISE, 429 TROP_DE_TENTATIVES.
import { definirRoute, lireCorps } from "../utils/route.js";
import { exigerUtilisateur } from "../utils/session.js";
import { exigerEmail, exigerTexte, exigerMotDePasse } from "../utils/validation.js";
import { ErreurApi } from "../utils/erreurs.js";
import { exigerPermission, rolesInvitables } from "../utils/regles/roles.js";
import { creerLimiteur, exigerTentative } from "../utils/limiteur.js";
import { creerCompte } from "../utils/depots/profils.js";

// 30 créations par heure et par personne : largement assez pour une rentrée, freine un script abusif.
const limiteur = creerLimiteur({ maxTentatives: 30, fenetreMs: 3_600_000 });

export default definirRoute(async (event) => {
    const acteur = await exigerUtilisateur(event);
    exigerPermission(acteur.permissions, "inviter");
    const corps = await lireCorps(event);
    const email = exigerEmail(corps.email);
    const nom = exigerTexte(corps.nom, "nom", 100);
    const motDePasse = exigerMotDePasse(corps.motDePasse);
    // Gestionnaire : étudiant ou enseignant seulement ; admin : tous les rôles (décision du 2026-12-03).
    if (!rolesInvitables(acteur.permissions).includes(corps.role)) {
        throw new ErreurApi(403, "ROLE_NON_AUTORISE", "Vous ne pouvez pas créer un compte avec ce rôle.");
    }
    exigerTentative(limiteur, `comptes:${acteur.id}`);
    const id = await creerCompte({ email, nom, role: corps.role, motDePasse });
    setResponseStatus(event, 201);
    return { id, email, nom, role: corps.role };
});

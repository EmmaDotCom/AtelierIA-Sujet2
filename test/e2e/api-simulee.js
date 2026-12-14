// API SIMULÉE pour les tests de bout en bout (E2E) sans projet Supabase : même contrat que les routes de server/api/
// (connexion, déconnexion, profil, profils, changement de rôle, création de compte), avec des personnes fictives gardées en mémoire.
// Chargée comme middleware Nitro par nuxt.config.ts UNIQUEMENT quand la variable E2E_API_SIMULEE vaut 1 (posée par test/e2e/harness.js
// quand aucun .env n'existe). Elle n'est jamais chargée en production. Les règles métier ne sont pas réécrites : on réutilise les fonctions
// pures de server/utils/regles/ (verifierChangementRole, rolesInvitables, formaterProfil), donc le front est testé contre les vraies règles.
// Fonctions h3 (createError, getCookie, readBody...) : auto-importées par Nitro, comme dans server/ (voir les globales d'eslint.config.js).
// Les routes des ressources, réservations et de l'historique sont dans api-simulee-reservations.js.
// Session simulée : cookie « e2e_profil » (id de la personne) ; les tests le posent directement (voir aides.js) ou passent par la connexion.
import { ErreurApi } from "../../server/utils/erreurs.js";
import { formaterProfil } from "../../server/utils/regles/profil.js";
import { MOT_DE_PASSE, PERSONNES, id } from "./api-simulee-donnees.js";
import { agirSimule, compterActivesSimule, creerRessourceSimule, creerSimule, listerToutesSimule, modifierRessourceSimule, historiqueReservationSimule, historiqueSimule, listerReservationsSimule, listerRessourcesSimule, occupationSimule } from "./api-simulee-reservations.js";
import { exigerPermission, rolesInvitables, verifierChangementRole } from "../../server/utils/regles/roles.js";
import { exigerCodeRole, exigerQuota } from "../../server/utils/regles/ressources.js";

const COOKIE = "e2e_profil";

// Rôles du schéma (table roles) : libellé, couleur, quota d'actives.
const ROLES = {
    etudiant: { code: "etudiant", libelle: "Étudiant", couleur: "#2563eb", quota_actives: 2 },
    enseignant: { code: "enseignant", libelle: "Enseignant", couleur: "#16a34a", quota_actives: 5 },
    gestionnaire: { code: "gestionnaire", libelle: "Gestionnaire", couleur: "#d97706", quota_actives: 100 },
    admin: { code: "admin", libelle: "Administrateur", couleur: "#7c3aed", quota_actives: 100 }
};
// Permissions de chaque rôle (matrice de doc-public/base-de-donnees.md).
const BASE = ["reserver"];
const GESTION = ["valider_reservation", "gerer_ressources", "voir_historique", "inviter"];
const PERMISSIONS = {
    etudiant: BASE,
    enseignant: [...BASE, "reserver_salle_tp"],
    gestionnaire: [...BASE, "reserver_salle_tp", ...GESTION],
    admin: [...BASE, "reserver_salle_tp", ...GESTION, "inviter_tout_role", "gerer_roles"]
};

// Copie modifiable des personnes (les changements de rôle et les créations vivent le temps du serveur de test).
const PROFILS = PERSONNES.map((p) => ({ ...p }));

// Erreur au format de l'API réelle : { statusCode, statusMessage: code, message, data: { code } }.
function refuser(statut, code, message) {
    const e = new ErreurApi(statut, code, message);
    return createError({ statusCode: e.statut, statusMessage: e.code, message: e.message, data: { code: e.code } });
}

// Convertit une ErreurApi levée par les règles réutilisées en erreur HTTP, sans toucher aux autres exceptions.
function enHttp(erreur) {
    return erreur instanceof ErreurApi ? refuser(erreur.statut, erreur.code, erreur.message) : erreur;
}

// Profil complet (avec permissions) de la personne d'identifiant `idProfil`, ou 401 / 403 comme l'API réelle.
function chargerPersonne(idProfil) {
    const p = PROFILS.find((x) => x.id === idProfil);
    if (!p) {
        throw refuser(401, "NON_CONNECTE", "Vous devez être connecté.");
    }
    if (!p.actif) {
        throw refuser(403, "COMPTE_DESACTIVE", "Ce compte est désactivé ou n'a pas de profil. Contactez un gestionnaire.");
    }
    return { id: p.id, nom: p.nom, actif: p.actif, role: ROLES[p.role], permissions: PERMISSIONS[p.role] };
}

// Personne identifiée par le cookie de session simulée.
function personneConnectee(event) {
    return chargerPersonne(getCookie(event, COOKIE));
}

function profilPublic(u) {
    return formaterProfil({ profil: u, permissions: u.permissions, reservationsActives: compterActivesSimule(u.id) });
}

function connexion(event, corps) {
    const p = PROFILS.find((x) => x.email === String(corps.email).trim().toLowerCase());
    if (!p || corps.motDePasse !== MOT_DE_PASSE) {
        throw refuser(401, "IDENTIFIANTS_INVALIDES", "E-mail ou mot de passe incorrect.");
    }
    const personne = chargerPersonne(p.id); // 403 si le compte est désactivé, comme l'API réelle (aucun cookie posé)
    setCookie(event, COOKIE, p.id, { httpOnly: true, sameSite: "lax", path: "/" });
    return profilPublic(personne);
}

// Liste des personnes (GET /api/profils), réservée à gerer_roles.
function lister(event) {
    exigerPermission(personneConnectee(event).permissions, "gerer_roles");
    return PROFILS.map((p) => ({ id: p.id, nom: p.nom, actif: p.actif, role: { code: p.role, libelle: ROLES[p.role].libelle, couleur: ROLES[p.role].couleur } }));
}

// Changement de rôle (PATCH /api/profils/:id/role) avec les règles réelles : permission, propre rôle, dernier admin.
async function changerRole(event, cibleId) {
    const acteur = personneConnectee(event);
    const cible = PROFILS.find((p) => p.id === cibleId);
    if (!cible) {
        throw refuser(404, "INTROUVABLE", "Cette personne n'existe pas.");
    }
    const { role } = await readBody(event);
    const adminsActifs = PROFILS.filter((p) => p.role === "admin" && p.actif).length;
    const { change } = verifierChangementRole({ acteur, cible: { id: cible.id, role: cible.role }, nouveauRole: role, adminsActifs });
    if (change) {
        cible.role = role;
    }
    return { id: cible.id, nom: cible.nom, actif: cible.actif, role: ROLES[cible.role] };
}

// Création de compte (POST /api/comptes) : permission inviter, rôle attribuable, mot de passe de 10 caractères, e-mail unique.
async function creerCompte(event) {
    const acteur = personneConnectee(event);
    exigerPermission(acteur.permissions, "inviter");
    const { email, nom, role, motDePasse } = await readBody(event);
    if (typeof motDePasse !== "string" || motDePasse.length < 10) {
        throw refuser(400, "VALIDATION", "Le mot de passe doit contenir au moins 10 caractères.");
    }
    if (!rolesInvitables(acteur.permissions).includes(role)) {
        throw refuser(403, "ROLE_NON_AUTORISE", "Vous ne pouvez pas créer un compte avec ce rôle.");
    }
    if (PROFILS.some((p) => p.email === String(email).toLowerCase())) {
        throw refuser(409, "EMAIL_DEJA_UTILISE", "Cette adresse e-mail est déjà utilisée.");
    }
    const cree = { id: id(100 + PROFILS.length), email: String(email).toLowerCase(), nom, actif: true, role };
    PROFILS.push(cree);
    setResponseStatus(event, 201);
    return { id: cree.id, email: cree.email, nom, role };
}

// Routes de gestion et de liste des ressources (GET, POST /api/ressources, PATCH /api/ressources/:id) ; undefined sinon.
async function routeRessources(event, chemin, methode, acteur) {
    if (methode === "GET" && chemin === "/api/ressources") {
        return getQuery(event).toutes === "1" ? listerToutesSimule(acteur) : listerRessourcesSimule(acteur);
    }
    if (methode === "POST" && chemin === "/api/ressources") {
        const creee = creerRessourceSimule(acteur, await readBody(event));
        setResponseStatus(event, 201);
        return creee;
    }
    const modifiee = methode === "PATCH" ? /^\/api\/ressources\/(\d+)$/.exec(chemin) : null;
    if (modifiee) {
        return modifierRessourceSimule(acteur, Number(modifiee[1]), await readBody(event));
    }
    return undefined;
}

// Routes des ressources, réservations et historique ; retourne undefined si le chemin n'en fait pas partie.
async function routeReservations(event, chemin, methode) {
    const acteur = personneConnectee(event);
    const ressource = await routeRessources(event, chemin, methode, acteur);
    if (ressource !== undefined) {
        return ressource;
    }
    const occupation = methode === "GET" ? /^\/api\/ressources\/(\d+)\/occupation$/.exec(chemin) : null;
    if (occupation) {
        return occupationSimule(Number(occupation[1]), getQuery(event).semaine);
    }
    if (methode === "GET" && chemin === "/api/reservations") {
        return listerReservationsSimule(acteur);
    }
    if (methode === "POST" && chemin === "/api/reservations") {
        const resultat = creerSimule(acteur, await readBody(event));
        setResponseStatus(event, 201);
        return resultat;
    }
    const historique = methode === "GET" ? /^\/api\/reservations\/(\d+)\/historique$/.exec(chemin) : null;
    if (historique) {
        return historiqueReservationSimule(acteur, Number(historique[1]));
    }
    const action = methode === "POST" ? /^\/api\/reservations\/(\d+)\/(valider|refuser|annuler)$/.exec(chemin) : null;
    if (action) {
        return agirSimule(acteur, Number(action[1]), action[2], await readBody(event).catch(() => ({})));
    }
    return methode === "GET" && chemin === "/api/historique" ? historiqueSimule(acteur) : undefined;
}

// Rôles et quotas : GET /api/roles et PATCH /api/roles/:code (permission gerer_roles), comme les vraies routes.
async function routeRoles(event, chemin, methode) {
    const acteur = personneConnectee(event);
    exigerPermission(acteur.permissions, "gerer_roles");
    if (methode === "GET") {
        return Object.values(ROLES).map(({ code, libelle, couleur, quota_actives: quota }) => ({ code, libelle, couleur, quota_actives: quota }));
    }
    const code = exigerCodeRole(chemin.split("/")[3]);
    const { quota } = await readBody(event);
    ROLES[code].quota_actives = exigerQuota(quota);
    return { ...ROLES[code] };
}

// Routes des comptes, de la session et des rôles ; retourne undefined si le chemin n'en fait pas partie.
async function routeComptes(event, chemin, methode) {
    if (methode === "GET" && chemin === "/api/profil") {
        return profilPublic(personneConnectee(event));
    }
    if (methode === "POST" && chemin === "/api/auth/connexion") {
        return connexion(event, await readBody(event));
    }
    if (methode === "POST" && chemin === "/api/auth/deconnexion") {
        deleteCookie(event, COOKIE, { path: "/" });
        return { deconnecte: true };
    }
    if (methode === "GET" && chemin === "/api/profils") {
        return lister(event);
    }
    const roleVise = methode === "PATCH" ? /^\/api\/profils\/([^/]+)\/role$/.exec(chemin) : null;
    if (roleVise) {
        return changerRole(event, roleVise[1]);
    }
    return methode === "POST" && chemin === "/api/comptes" ? creerCompte(event) : undefined;
}

// Aiguillage : retourne undefined (la requête continue vers les vraies routes) pour tout ce qui n'est pas simulé.
export default defineEventHandler(async (event) => {
    const chemin = (event.path ?? "").split("?")[0];
    const methode = event.method;
    try {
        if (chemin === "/api/roles" || /^\/api\/roles\/[^/]+$/.test(chemin)) {
            return await routeRoles(event, chemin, methode);
        }
        const reservations = chemin.startsWith("/api/ressources") || chemin.startsWith("/api/reservations") || chemin === "/api/historique";
        return reservations ? await routeReservations(event, chemin, methode) : await routeComptes(event, chemin, methode);
    } catch (erreur) {
        throw enHttp(erreur);
    }
});

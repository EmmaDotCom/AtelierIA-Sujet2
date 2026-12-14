// Session de l'utilisateur côté serveur (tickets T-15 et T-21) : cookies httpOnly, vérification du jeton,
// renouvellement automatique, chargement du profil et des permissions.
// Utilise les fonctions de Nuxt (getCookie, setCookie…, disponibles sans import dans server/) : testé de bout en bout
// par test/e2e/scenarios/08-api-connexion.js ; la logique pure est dans cookies.js et regles/ (tests unitaires).
import { createClient } from "@supabase/supabase-js";
import { verifyCredentials } from "@supabase/server/core";
import { requireEnv } from "./supabase.js";
import { ErreurApi } from "./erreurs.js";
import { COOKIE_ACCES, COOKIE_RENOUVELLEMENT, DUREE_RENOUVELLEMENT_S, optionsCookie } from "./cookies.js";
import { chargerProfil, permissionsDuRole } from "./depots/profils.js";

// Le cookie de renouvellement n'est envoyé qu'à l'API : les pages n'en ont pas besoin.
const CHEMIN_RENOUVELLEMENT = "/api";

// Client Supabase « public » (clé publishable) pour les opérations d'authentification (connexion, renouvellement).
function clientAuth() {
    return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_PUBLISHABLE_KEY"), {
        auth: { persistSession: false, autoRefreshToken: false }
    });
}

// Range une session Supabase dans les deux cookies httpOnly. `session` : { access_token, refresh_token, expires_in }.
export function poserSession(event, session) {
    if (!session || typeof session.access_token !== "string" || typeof session.refresh_token !== "string") {
        throw new TypeError("session Supabase incomplète");
    }
    const hote = getRequestHeader(event, "host") ?? "";
    const dureeAcces = Number.isInteger(session.expires_in) ? session.expires_in : 3600;
    setCookie(event, COOKIE_ACCES, session.access_token, optionsCookie({ hote, dureeSecondes: dureeAcces }));
    setCookie(event, COOKIE_RENOUVELLEMENT, session.refresh_token,
        optionsCookie({ hote, dureeSecondes: DUREE_RENOUVELLEMENT_S, chemin: CHEMIN_RENOUVELLEMENT }));
}

// Efface les deux cookies (déconnexion, compte désactivé, session invalide).
export function effacerSession(event) {
    const hote = getRequestHeader(event, "host") ?? "";
    deleteCookie(event, COOKIE_ACCES, optionsCookie({ hote, dureeSecondes: 0 }));
    deleteCookie(event, COOKIE_RENOUVELLEMENT, optionsCookie({ hote, dureeSecondes: 0, chemin: CHEMIN_RENOUVELLEMENT }));
}

// Vérifie un jeton d'accès : signature (clés publiques JWKS du projet), expiration, émetteur et audience.
// Retourne l'id de l'utilisateur, ou null si le jeton est absent, expiré ou falsifié.
async function verifierJeton(jeton) {
    if (typeof jeton !== "string" || jeton === "") {
        return null;
    }
    const { data, error } = await verifyCredentials({ token: jeton, apikey: null }, {
        auth: "user",
        audience: "authenticated",
        issuer: `${requireEnv("SUPABASE_URL")}/auth/v1`
    });
    return error ? null : (data?.userClaims?.id ?? null);
}

// Obtient une nouvelle session à partir du cookie de renouvellement, et la range dans les cookies.
// Retourne le nouvel id utilisateur, ou null si le renouvellement est impossible (jeton révoqué, expiré).
async function renouveler(event) {
    const jeton = getCookie(event, COOKIE_RENOUVELLEMENT);
    if (!jeton) {
        return null;
    }
    const { data, error } = await clientAuth().auth.refreshSession({ refresh_token: jeton });
    if (error || !data?.session) {
        return null;
    }
    poserSession(event, data.session);
    return verifierJeton(data.session.access_token);
}

// Identifiant de l'utilisateur connecté, ou null. Renouvelle la session si le jeton d'accès a expiré.
export async function lireUtilisateur(event) {
    const id = await verifierJeton(getCookie(event, COOKIE_ACCES));
    return id ?? renouveler(event);
}

// Exige un utilisateur connecté, actif, et renvoie son profil complet avec ses permissions (relues en base).
// 401 NON_CONNECTE : pas de session valide ; 403 COMPTE_DESACTIVE : compte désactivé ou sans profil.
export async function exigerUtilisateur(event) {
    const id = await lireUtilisateur(event);
    if (!id) {
        effacerSession(event);
        throw new ErreurApi(401, "NON_CONNECTE", "Vous devez être connecté.");
    }
    return chargerUtilisateurActif(event, id);
}

// Charge le profil ACTIF de l'utilisateur `id` avec ses permissions ; sinon efface la session et lève une 403.
// Utilisée aussi juste après la connexion, avec l'id renvoyé par Supabase Auth.
export async function chargerUtilisateurActif(event, id) {
    if (typeof id !== "string" || id === "") {
        throw new TypeError("id utilisateur obligatoire");
    }
    const profil = await chargerProfil(id);
    if (!profil || !profil.actif) {
        effacerSession(event);
        throw new ErreurApi(403, "COMPTE_DESACTIVE", "Ce compte est désactivé ou n'a pas de profil. Contactez un gestionnaire.");
    }
    return { ...profil, permissions: await permissionsDuRole(profil.role.code) };
}

// Connexion par e-mail et mot de passe auprès de Supabase Auth. Retourne la session, ou lève une 401.
// Message volontairement identique pour « adresse inconnue » et « mauvais mot de passe » :
// on ne révèle pas quelles adresses ont un compte.
export async function connecter(email, motDePasse) {
    const { data, error } = await clientAuth().auth.signInWithPassword({ email, password: motDePasse });
    if (error || !data?.session) {
        throw new ErreurApi(401, "IDENTIFIANTS_INVALIDES", "E-mail ou mot de passe incorrect.");
    }
    return data.session;
}

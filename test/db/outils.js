// Outils communs des tests de base (npm run test:db), exécutés sur le projet Supabase DE TEST via ses clés (.env).
// Aucun autre outil : on passe par l'API de Supabase comme le fera le serveur (clé secrète) et comme un utilisateur
// connecté (clé publique + vrai jeton de connexion), ce qui teste aussi la RLS réelle.
// Conséquence : les données créées restent dans la base de test. On supprime ce qui peut l'être à la fin ;
// les lignes d'historique (non modifiables par conception) et les comptes qu'elles référencent restent.
import { randomUUID, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { verifierBaseDeTest } from "./garde.js";

// Préfixe des comptes créés par les tests : repérables et sans risque de collision avec un vrai compte.
const DOMAINE_TEST = "example.com";

// Lit une variable d'environnement obligatoire.
// Refuse aussi un caractère non ASCII (ex. « … » ou « • » d'une clé masquée copiée telle quelle) :
// sinon Node échoue plus loin avec un message obscur (« Cannot convert argument to a ByteString »).
// Le message donne le NOM et la position, jamais la valeur (secret).
function exiger(nom) {
    const valeur = process.env[nom];
    if (typeof valeur !== "string" || valeur.trim() === "") {
        throw new Error(`Variable manquante dans .env : ${nom}`);
    }
    const position = [...valeur].findIndex((c) => c.charCodeAt(0) > 127);
    if (position >= 0) {
        throw new Error(`${nom} contient un caractère spécial à la position ${position} (« … » ou « • » ?) : clé incomplète ou masquée, la recopier en entier depuis Supabase > API Keys.`);
    }
    return valeur.trim();
}

// Crée le contexte de test : client « serveur » (clé secrète) après le garde-fou anti-production,
// puis vérifie que le schéma a bien été exécuté sur le projet de test.
export async function preparer() {
    const url = verifierBaseDeTest({ urlSupabase: process.env.SUPABASE_URL, refTest: process.env.SUPABASE_PROJET_TEST });
    const options = { auth: { persistSession: false, autoRefreshToken: false } };
    const publique = exiger("SUPABASE_PUBLISHABLE_KEY");  // vérifiée dès le départ, avant tout appel réseau
    const serveur = createClient(url, exiger("SUPABASE_SECRET_KEY"), options);
    const { error } = await serveur.from("roles").select("code").limit(1);
    // 42501 : la table existe mais les droits (GRANT) manquent : schéma ancien, à réexécuter en entier.
    if (error?.code === "42501") {
        throw new Error("Droits manquants sur les tables (permission denied) : réexécuter TOUT supabase/schema.sql dans le SQL Editor (section « Droits d'accès »).");
    }
    if (error) {
        throw new Error(`Schéma absent ou inaccessible sur le projet de test (exécuter supabase/schema.sql dans le SQL Editor) : ${error.message}`);
    }
    return { url, serveur, publique, options, crees: [] };
}

// Crée un vrai compte Supabase Auth (adresse confirmée, aucun e-mail envoyé) et son profil avec le rôle demandé.
// Retourne { id, email, motDePasse }. Le compte est noté dans ctx.crees pour le nettoyage.
export async function creerUtilisateur(ctx, role, { actif = true } = {}) {
    if (!ctx?.serveur || typeof role !== "string") {
        throw new TypeError("contexte et rôle obligatoires");
    }
    const email = `test-${role}-${randomUUID()}@${DOMAINE_TEST}`;
    const motDePasse = randomBytes(18).toString("base64url");
    const { data, error } = await ctx.serveur.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (error) {
        throw new Error(`création du compte de test impossible : ${error.message}`);
    }
    const id = data.user.id;
    ctx.crees.push(id);
    const profil = await ctx.serveur.from("profils").insert({ id, nom: `Test ${role}`, role, actif });
    if (profil.error) {
        throw new Error(`création du profil de test impossible : ${profil.error.message}`);
    }
    return { id, email, motDePasse };
}

// Ouvre une session « utilisateur » : connexion par mot de passe avec la clé publique, puis client portant son jeton.
// Les requêtes de ce client sont soumises à la RLS, exactement comme pour un vrai utilisateur.
export async function seConnecter(ctx, utilisateur) {
    const anonyme = createClient(ctx.url, ctx.publique, ctx.options);
    const { data, error } = await anonyme.auth.signInWithPassword({ email: utilisateur.email, password: utilisateur.motDePasse });
    if (error) {
        throw new Error(`connexion du compte de test impossible : ${error.message}`);
    }
    const entetes = { global: { headers: { Authorization: `Bearer ${data.session.access_token}` } } };
    return createClient(ctx.url, ctx.publique, { ...ctx.options, ...entetes });
}

// Nettoyage best effort : supprime les comptes créés (le profil suit par « on delete cascade »).
// Un compte référencé par un historique non modifiable ne peut pas être supprimé : c'est voulu ; il est désactivé.
export async function nettoyer(ctx) {
    if (!ctx?.serveur) {
        return;
    }
    const conserves = [];
    for (const id of ctx.crees) {
        const { error } = await ctx.serveur.auth.admin.deleteUser(id);
        if (error) {
            conserves.push(id);
        }
    }
    if (conserves.length > 0) {
        // Comptes gardés : on les DÉSACTIVE, pour qu'ils ne comptent plus (dernier admin, listes) et ne puissent rien faire.
        const { error } = await ctx.serveur.from("profils").update({ actif: false }).in("id", conserves);
        if (error) {
            console.error("[test:db] désactivation des comptes conservés impossible :", error.message);
        }
        console.log(`[test:db] ${conserves.length} compte(s) de test conservé(s) (historique non modifiable), désactivé(s).`);
    }
}

// Vérifie qu'un résultat Supabase est une erreur avec le code PostgreSQL attendu (ex. « 23P01 »).
export function attendreErreur(resultat, codeAttendu) {
    if (!resultat?.error) {
        throw new Error(`la requête aurait dû échouer (code ${codeAttendu})`);
    }
    if (resultat.error.code !== codeAttendu) {
        throw new Error(`code attendu ${codeAttendu}, reçu ${resultat.error.code} : ${resultat.error.message}`);
    }
}

// Vérifie qu'un résultat Supabase n'est PAS une erreur, et renvoie ses données.
export function attendreSucces(resultat, contexte) {
    if (resultat?.error) {
        throw new Error(`${contexte} : ${resultat.error.code} ${resultat.error.message}`);
    }
    return resultat.data;
}

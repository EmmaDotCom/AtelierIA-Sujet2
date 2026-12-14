// Accès aux données des profils, rôles et comptes (tickets T-14, T-15, T-22).
// Seule couche qui parle à Supabase pour ces données, avec la clé secrète (serveur uniquement).
// Toute erreur Supabase est traduite en ErreurApi (message français, jamais le message brut de la base).
// Testé de bout en bout par test/e2e/scenarios/08-api-connexion.js (sur le projet Supabase de test).
import { createAdminClient } from "../supabase.js";
import { ErreurApi, traduireErreurBase } from "../erreurs.js";

// Lève l'erreur traduite si un résultat Supabase en contient une, sinon renvoie ses données (règle NASA n°7).
function verifier(resultat) {
    if (resultat.error) {
        throw traduireErreurBase(resultat.error);
    }
    return resultat.data;
}

// Charge un profil avec son rôle complet, ou null s'il n'existe pas.
// Forme : { id, nom, actif, role: { code, libelle, couleur, quota_actives } }.
export async function chargerProfil(id) {
    if (typeof id !== "string" || id === "") {
        throw new TypeError("id de profil obligatoire");
    }
    const ligne = verifier(await createAdminClient().from("profils")
        .select("id, nom, actif, role:roles(code, libelle, couleur, quota_actives)")
        .eq("id", id).maybeSingle());
    return ligne ?? null;
}

// Codes des permissions portées par un rôle. Relu à chaque requête : un changement de rôle s'applique tout de suite.
export async function permissionsDuRole(codeRole) {
    if (typeof codeRole !== "string" || codeRole === "") {
        throw new TypeError("code de rôle obligatoire");
    }
    const lignes = verifier(await createAdminClient().from("permissions_role").select("permission").eq("role", codeRole));
    return lignes.map((l) => l.permission);
}

// Nombre de réservations actives (demandées ou validées) d'une personne PAS ENCORE terminées : base du quota.
// Même définition que creer_reservation (SQL) : une réservation passée ne compte plus.
export async function compterReservationsActives(id) {
    if (typeof id !== "string" || id === "") {
        throw new TypeError("id de profil obligatoire");
    }
    const { count, error } = await createAdminClient().from("reservations")
        .select("id", { count: "exact", head: true })
        .eq("utilisateur_id", id).in("statut", ["demandee", "validee"]).gt("fin", new Date().toISOString());
    if (error) {
        throw traduireErreurBase(error);
    }
    return count ?? 0;
}

// Liste de tous les profils (écran de gestion des rôles), triés par nom.
export async function listerProfils() {
    return verifier(await createAdminClient().from("profils")
        .select("id, nom, actif, role:roles(code, libelle, couleur)").order("nom"));
}

// Nombre d'admins actifs : sert à refuser la rétrogradation du dernier admin avec un message clair.
export async function compterAdminsActifs() {
    const { count, error } = await createAdminClient().from("profils")
        .select("id", { count: "exact", head: true }).eq("role", "admin").eq("actif", true);
    if (error) {
        throw traduireErreurBase(error);
    }
    return count ?? 0;
}

// Change un rôle par la fonction SQL changer_role (seul chemin autorisé, qui écrit l'historique).
export async function changerRole(acteurId, cibleId, nouveauRole) {
    if (![acteurId, cibleId, nouveauRole].every((v) => typeof v === "string" && v !== "")) {
        throw new TypeError("acteur, cible et rôle obligatoires");
    }
    verifier(await createAdminClient().rpc("changer_role", { p_acteur: acteurId, p_cible: cibleId, p_nouveau_role: nouveauRole }));
}

// Crée un compte Supabase Auth (adresse confirmée d'office, aucun e-mail envoyé) puis son profil.
// Si le profil ne peut pas être créé, le compte Auth est supprimé : pas de compte « à moitié » créé.
// Retourne l'id du nouveau compte.
export async function creerCompte({ email, nom, role, motDePasse }) {
    if (![email, nom, role, motDePasse].every((v) => typeof v === "string" && v !== "")) {
        throw new TypeError("email, nom, rôle et mot de passe obligatoires");
    }
    const admin = createAdminClient();
    const cree = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (cree.error) {
        // Code renvoyé par Supabase Auth quand l'adresse a déjà un compte.
        if (cree.error.code === "email_exists" || cree.error.status === 422) {
            throw new ErreurApi(409, "EMAIL_DEJA_UTILISE", "Un compte existe déjà avec cette adresse e-mail.");
        }
        throw traduireErreurBase(cree.error);
    }
    const id = cree.data.user.id;
    const profil = await admin.from("profils").insert({ id, nom, role });
    if (profil.error) {
        const annulation = await admin.auth.admin.deleteUser(id);
        if (annulation.error) {
            console.error("[api] compte Auth orphelin à supprimer à la main :", id, annulation.error.message);
        }
        throw traduireErreurBase(profil.error);
    }
    return id;
}

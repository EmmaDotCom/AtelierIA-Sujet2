// Tests de la base (tickets T-01 et T-14) sur le projet Supabase DE TEST, via ses clés (.env) :
// rôles, permissions, changement de rôle, historiques non modifiables, chevauchement et RLS réelle.
// Lancer : npm run test:db (après avoir exécuté supabase/schema.sql sur le projet de test, voir README).
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { preparer, creerUtilisateur, seConnecter, nettoyer, attendreErreur, attendreSucces } from "./outils.js";

let ctx;
before(async () => { ctx = await preparer(); });
after(async () => { await nettoyer(ctx); });

// Permissions d'un profil selon la fonction SQL a_permission (liste triée des codes accordés).
async function permissionsDe(id) {
    const toutes = attendreSucces(await ctx.serveur.from("permissions").select("code").order("code"), "lecture des permissions");
    const accordees = [];
    for (const { code } of toutes) {
        const ok = attendreSucces(await ctx.serveur.rpc("a_permission", { p_permission: code, p_profil: id }), "a_permission");
        if (ok) {
            accordees.push(code);
        }
    }
    return accordees;
}

// Crée une ressource de test et renvoie son id (supprimée par l'appelant).
async function creerRessource(champs) {
    const data = attendreSucces(await ctx.serveur.from("ressources").insert({ nom: "Ressource de test", ...champs }).select("id").single(), "création ressource");
    return data.id;
}

test("rôles et quotas : 4 rôles, étudiant 2 et enseignant 5 (énoncé)", async () => {
    const roles = attendreSucces(await ctx.serveur.from("roles").select("code, quota_actives").order("rang"), "lecture des rôles");
    assert.deepEqual(roles, [
        { code: "etudiant", quota_actives: 2 }, { code: "enseignant", quota_actives: 5 },
        { code: "gestionnaire", quota_actives: 100 }, { code: "admin", quota_actives: 100 }
    ]);
});

test("permissions par rôle : matrice attendue ; compte désactivé : aucune", async () => {
    assert.deepEqual(await permissionsDe((await creerUtilisateur(ctx, "etudiant")).id), ["reserver"]);
    assert.deepEqual(await permissionsDe((await creerUtilisateur(ctx, "enseignant")).id), ["reserver", "reserver_salle_tp"]);
    const gestionnaire = await permissionsDe((await creerUtilisateur(ctx, "gestionnaire")).id);
    assert.ok(gestionnaire.includes("inviter") && !gestionnaire.includes("inviter_tout_role") && !gestionnaire.includes("gerer_roles"));
    assert.equal((await permissionsDe((await creerUtilisateur(ctx, "admin")).id)).length, 8, "l'admin a les 8 permissions");
    assert.deepEqual(await permissionsDe((await creerUtilisateur(ctx, "admin", { actif: false })).id), []);
});

test("changer_role : un admin change un étudiant en enseignant ; effet immédiat et historique écrit", async () => {
    const admin = await creerUtilisateur(ctx, "admin");
    const etudiant = await creerUtilisateur(ctx, "etudiant");
    attendreSucces(await ctx.serveur.rpc("changer_role", { p_acteur: admin.id, p_cible: etudiant.id, p_nouveau_role: "enseignant" }), "changer_role");
    const profil = attendreSucces(await ctx.serveur.from("profils").select("role").eq("id", etudiant.id).single(), "lecture profil");
    assert.equal(profil.role, "enseignant");
    assert.ok((await permissionsDe(etudiant.id)).includes("reserver_salle_tp"), "nouveaux droits sans reconnexion");
    const h = attendreSucces(await ctx.serveur.from("historique_roles").select("ancien_role, nouveau_role, acteur_id").eq("profil_id", etudiant.id), "historique");
    assert.deepEqual(h, [{ ancien_role: "etudiant", nouveau_role: "enseignant", acteur_id: admin.id }]);
});

test("changer_role : refus sans permission, sur soi-même, rôle inconnu, profil inexistant", async () => {
    const admin = await creerUtilisateur(ctx, "admin");
    const gestionnaire = await creerUtilisateur(ctx, "gestionnaire");
    const etudiant = await creerUtilisateur(ctx, "etudiant");
    const changer = (acteur, cible, role) => ctx.serveur.rpc("changer_role", { p_acteur: acteur, p_cible: cible, p_nouveau_role: role });
    attendreErreur(await changer(gestionnaire.id, etudiant.id, "admin"), "42501");
    attendreErreur(await changer(admin.id, admin.id, "etudiant"), "P0001");
    attendreErreur(await changer(admin.id, etudiant.id, "roi"), "23503");
    attendreErreur(await changer(admin.id, "00000000-0000-4000-8000-000000000000", "etudiant"), "P0002");
});

test("rôle modifié directement (sans changer_role) : refusé, même avec la clé secrète", async () => {
    const etudiant = await creerUtilisateur(ctx, "etudiant");
    attendreErreur(await ctx.serveur.from("profils").update({ role: "admin" }).eq("id", etudiant.id), "42501");
});

test("historiques non modifiables : UPDATE et DELETE rejetés", async () => {
    const admin = await creerUtilisateur(ctx, "admin");
    const etudiant = await creerUtilisateur(ctx, "etudiant");
    attendreSucces(await ctx.serveur.rpc("changer_role", { p_acteur: admin.id, p_cible: etudiant.id, p_nouveau_role: "enseignant" }), "changer_role");
    attendreErreur(await ctx.serveur.from("historique_roles").update({ nouveau_role: "admin" }).eq("profil_id", etudiant.id), "P0001");
    attendreErreur(await ctx.serveur.from("historique_roles").delete().eq("profil_id", etudiant.id), "P0001");
    const salle = await creerRessource({ type: "salle" });
    const resa = attendreSucces(await ctx.serveur.from("reservations")
        .insert({ ressource_id: salle, utilisateur_id: etudiant.id, debut: "2030-01-07T08:00:00Z", fin: "2030-01-07T09:00:00Z" })
        .select("id").single(), "réservation");
    attendreSucces(await ctx.serveur.from("historique")
        .insert({ reservation_id: resa.id, nouveau_statut: "demandee", acteur_id: etudiant.id, acteur_role: "enseignant" }), "historique");
    attendreErreur(await ctx.serveur.from("historique").update({ motif: "falsifié" }).eq("reservation_id", resa.id), "P0001");
    attendreErreur(await ctx.serveur.from("historique").delete().eq("reservation_id", resa.id), "P0001");
});

test("réservations : fin 10 h / début 10 h accepté ; chevauchement, durée nulle et matériel « TP » refusés", async () => {
    const enseignant = await creerUtilisateur(ctx, "enseignant");
    const salle = await creerRessource({ type: "salle" });
    const reserver = (debut, fin) => ctx.serveur.from("reservations").insert({ ressource_id: salle, utilisateur_id: enseignant.id, debut, fin });
    try {
        attendreSucces(await reserver("2030-01-07T08:00:00Z", "2030-01-07T10:00:00Z"), "8 h-10 h");
        attendreSucces(await reserver("2030-01-07T10:00:00Z", "2030-01-07T12:00:00Z"), "10 h-12 h, bord à bord");
        attendreErreur(await reserver("2030-01-07T09:00:00Z", "2030-01-07T11:00:00Z"), "23P01");
        attendreErreur(await reserver("2030-01-07T14:00:00Z", "2030-01-07T14:00:00Z"), "23514");
        attendreErreur(await ctx.serveur.from("ressources").insert({ nom: "Vidéoprojecteur", type: "materiel", salle_tp: true }), "23514");
    } finally {
        // Ces réservations ne sont dans aucun historique : on les supprime, puis la salle.
        await ctx.serveur.from("reservations").delete().eq("ressource_id", salle);
        await ctx.serveur.from("ressources").delete().eq("id", salle);
    }
});

test("RLS : un étudiant connecté ne voit que son profil, aucun historique, et ne peut pas appeler changer_role", async () => {
    const admin = await creerUtilisateur(ctx, "admin");
    const etudiant = await creerUtilisateur(ctx, "etudiant");
    attendreSucces(await ctx.serveur.rpc("changer_role", { p_acteur: admin.id, p_cible: etudiant.id, p_nouveau_role: "enseignant" }), "changer_role");
    const session = await seConnecter(ctx, etudiant);
    const profils = attendreSucces(await session.from("profils").select("id"), "profils vus par l'étudiant");
    assert.deepEqual(profils.map((p) => p.id), [etudiant.id]);
    assert.equal(attendreSucces(await session.from("historique_roles").select("id"), "historique vu").length, 0);
    attendreErreur(await session.rpc("changer_role", { p_acteur: etudiant.id, p_cible: etudiant.id, p_nouveau_role: "admin" }), "42501");
});

test("RLS : un gestionnaire connecté voit les profils des autres", async () => {
    const etudiant = await creerUtilisateur(ctx, "etudiant");
    const gestionnaire = await creerUtilisateur(ctx, "gestionnaire");
    const session = await seConnecter(ctx, gestionnaire);
    const vus = attendreSucces(await session.from("profils").select("id").in("id", [etudiant.id, gestionnaire.id]), "profils vus");
    assert.equal(vus.length, 2);
});

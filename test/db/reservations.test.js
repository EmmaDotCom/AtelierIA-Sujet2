// Tests de la base pour les réservations (tickets T-02 à T-08, T-19) : fonctions SQL creer_reservation et
// changer_statut_reservation, sur la base DE TEST (.env). Cas limites de l'énoncé : bord à bord, chevauchement,
// durée nulle ou négative, quota 2 / 5, salle de TP, validation automatique ou manuelle, annulation à 24 h pile,
// historique, demandes simultanées, changement de rôle.
// Les dates sont en 2030 (loin du présent) ; l'horloge est passée par p_maintenant pour tester le délai de 24 h sans attendre.
// Les ressources de test sont désactivées à la fin (les réservations ont un historique non supprimable).
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { preparer, creerUtilisateur, nettoyer, attendreErreur, attendreSucces } from "./outils.js";

let ctx;
const ressourcesCreees = [];
before(async () => { ctx = await preparer(); });
after(async () => {
    if (ctx && ressourcesCreees.length > 0) {
        await ctx.serveur.from("ressources").update({ active: false }).in("id", ressourcesCreees);
    }
    await nettoyer(ctx);
});

// Crée une ressource de test (inscrite pour désactivation finale) et renvoie son id.
async function creerRessource(champs = {}) {
    const ligne = { nom: "Ressource test reservations", type: "salle", ...champs };
    const data = attendreSucces(await ctx.serveur.from("ressources").insert(ligne).select("id").single(), "création ressource");
    ressourcesCreees.push(data.id);
    return data.id;
}

// Appelle creer_reservation ; retourne le résultat Supabase brut (data = id, ou error).
const creer = (utilisateur, ressource, debut, fin, maintenant = "2029-12-01T00:00:00Z") => ctx.serveur.rpc("creer_reservation", {
    p_utilisateur: utilisateur, p_ressource: ressource, p_debut: debut, p_fin: fin, p_maintenant: maintenant
});
// Appelle changer_statut_reservation.
const changer = (acteur, reservation, action, maintenant = "2029-12-01T00:00:00Z") => ctx.serveur.rpc("changer_statut_reservation", {
    p_acteur: acteur, p_reservation: reservation, p_action: action, p_motif: null, p_maintenant: maintenant
});
const statutDe = async (id) => attendreSucces(await ctx.serveur.from("reservations").select("statut").eq("id", id).single(), "lecture statut").statut;
const historiqueDe = async (id) => attendreSucces(await ctx.serveur.from("historique").select("ancien_statut, nouveau_statut, acteur_role").eq("reservation_id", id).order("id"), "historique");

test("bord à bord accepté (10 h / 10 h), chevauchement refusé, durée nulle ou négative refusée", async () => {
    const u = await creerUtilisateur(ctx, "enseignant");
    const salle = await creerRessource();
    attendreSucces(await creer(u.id, salle, "2030-01-07T08:00:00Z", "2030-01-07T10:00:00Z"), "8 h-10 h");
    attendreSucces(await creer(u.id, salle, "2030-01-07T10:00:00Z", "2030-01-07T11:00:00Z"), "10 h-11 h bord à bord");
    attendreErreur(await creer(u.id, salle, "2030-01-07T09:00:00Z", "2030-01-07T09:30:00Z"), "23P01");
    attendreErreur(await creer(u.id, salle, "2030-01-07T14:00:00Z", "2030-01-07T14:00:00Z"), "23514");
    attendreErreur(await creer(u.id, salle, "2030-01-07T15:00:00Z", "2030-01-07T14:00:00Z"), "23514");
});

test("validation automatique ou manuelle selon la ressource ; première ligne d'historique écrite", async () => {
    const u = await creerUtilisateur(ctx, "enseignant");
    const libre = await creerRessource();
    const aValider = await creerRessource({ validation_requise: true });
    const r1 = attendreSucces(await creer(u.id, libre, "2030-01-08T08:00:00Z", "2030-01-08T09:00:00Z"), "salle libre");
    const r2 = attendreSucces(await creer(u.id, aValider, "2030-01-08T08:00:00Z", "2030-01-08T09:00:00Z"), "salle à valider");
    assert.equal(await statutDe(r1), "validee");
    assert.equal(await statutDe(r2), "demandee");
    assert.deepEqual(await historiqueDe(r2), [{ ancien_statut: null, nouveau_statut: "demandee", acteur_role: "enseignant" }]);
});

test("quota : étudiant 2, troisième refusée (RQ001) ; une annulation libère une place ; enseignant 5", async () => {
    const etu = await creerUtilisateur(ctx, "etudiant");
    const salle = await creerRessource();
    const a = attendreSucces(await creer(etu.id, salle, "2030-01-09T08:00:00Z", "2030-01-09T09:00:00Z"), "1re");
    attendreSucces(await creer(etu.id, salle, "2030-01-09T09:00:00Z", "2030-01-09T10:00:00Z"), "2e");
    attendreErreur(await creer(etu.id, salle, "2030-01-09T10:00:00Z", "2030-01-09T11:00:00Z"), "RQ001");
    attendreSucces(await changer(etu.id, a, "annuler"), "annulation");
    attendreSucces(await creer(etu.id, salle, "2030-01-09T10:00:00Z", "2030-01-09T11:00:00Z"), "3e après annulation");
    const ens = await creerUtilisateur(ctx, "enseignant");
    for (let h = 8; h < 13; h++) {
        attendreSucces(await creer(ens.id, salle, `2030-01-10T${String(h).padStart(2, "0")}:00:00Z`, `2030-01-10T${String(h + 1).padStart(2, "0")}:00:00Z`), `enseignant ${h}`);
    }
    attendreErreur(await creer(ens.id, salle, "2030-01-10T13:00:00Z", "2030-01-10T14:00:00Z"), "RQ001");
});

test("une réservation passée ne compte plus dans le quota (fin avant « maintenant »)", async () => {
    const etu = await creerUtilisateur(ctx, "etudiant");
    const salle = await creerRessource();
    attendreSucces(await creer(etu.id, salle, "2030-02-04T08:00:00Z", "2030-02-04T09:00:00Z", "2030-01-01T00:00:00Z"), "1re");
    attendreSucces(await creer(etu.id, salle, "2030-02-04T09:00:00Z", "2030-02-04T10:00:00Z", "2030-01-01T00:00:00Z"), "2e");
    // Le 5 février, ces deux réservations sont terminées : le quota est libre.
    attendreSucces(await creer(etu.id, salle, "2030-02-06T08:00:00Z", "2030-02-06T09:00:00Z", "2030-02-05T00:00:00Z"), "après la fin des deux");
});

test("salle de TP : refusée à l'étudiant (RQ002), acceptée à l'enseignant ; ressource inactive refusée (RQ003)", async () => {
    const tp = await creerRessource({ salle_tp: true });
    const etu = await creerUtilisateur(ctx, "etudiant");
    const ens = await creerUtilisateur(ctx, "enseignant");
    attendreErreur(await creer(etu.id, tp, "2030-01-11T08:00:00Z", "2030-01-11T09:00:00Z"), "RQ002");
    attendreSucces(await creer(ens.id, tp, "2030-01-11T08:00:00Z", "2030-01-11T09:00:00Z"), "enseignant en TP");
    const morte = await creerRessource({ active: false });
    attendreErreur(await creer(ens.id, morte, "2030-01-11T08:00:00Z", "2030-01-11T09:00:00Z"), "RQ003");
});

test("annulation : exactement 24 h avant accepté, 1 seconde de moins refusée (RQ004) ; historique écrit", async () => {
    const u = await creerUtilisateur(ctx, "etudiant");
    const salle = await creerRessource();
    const r = attendreSucces(await creer(u.id, salle, "2030-01-14T09:00:00Z", "2030-01-14T10:00:00Z"), "réservation");
    attendreErreur(await changer(u.id, r, "annuler", "2030-01-13T09:00:01Z"), "RQ004");
    assert.equal(await statutDe(r), "validee");
    attendreSucces(await changer(u.id, r, "annuler", "2030-01-13T09:00:00Z"), "annulation à 24 h pile");
    assert.equal(await statutDe(r), "annulee");
    assert.deepEqual((await historiqueDe(r)).map((h) => h.nouveau_statut), ["validee", "annulee"]);
    // Déjà annulée : plus de transition possible.
    attendreErreur(await changer(u.id, r, "annuler", "2030-01-01T00:00:00Z"), "RQ005");
});

test("valider et refuser : réservé à la permission valider_reservation, depuis « demandee » seulement", async () => {
    const etu = await creerUtilisateur(ctx, "etudiant");
    const autre = await creerUtilisateur(ctx, "etudiant");
    const gest = await creerUtilisateur(ctx, "gestionnaire");
    const salle = await creerRessource({ validation_requise: true });
    const r1 = attendreSucces(await creer(etu.id, salle, "2030-01-15T08:00:00Z", "2030-01-15T09:00:00Z"), "demande 1");
    const r2 = attendreSucces(await creer(etu.id, salle, "2030-01-15T09:00:00Z", "2030-01-15T10:00:00Z"), "demande 2");
    attendreErreur(await changer(etu.id, r1, "valider"), "42501");           // l'étudiant ne valide pas sa propre demande (droit manquant)
    attendreSucces(await changer(gest.id, r1, "valider"), "validation");
    attendreSucces(await changer(gest.id, r2, "refuser"), "refus");
    assert.equal(await statutDe(r1), "validee");
    assert.equal(await statutDe(r2), "refusee");
    attendreErreur(await changer(gest.id, r1, "valider"), "RQ005");          // plus « demandee »
    attendreErreur(await changer(autre.id, r1, "annuler"), "42501");         // l'annulation d'un tiers est interdite (droit manquant)
    assert.deepEqual((await historiqueDe(r1)).map((h) => h.acteur_role), ["etudiant", "gestionnaire"]);
});

test("demandes simultanées : même créneau -> une seule gagne ; même quota -> pas plus de 2 pour un étudiant", async () => {
    const salle = await creerRessource();
    const e1 = await creerUtilisateur(ctx, "enseignant");
    const e2 = await creerUtilisateur(ctx, "enseignant");
    const course = await Promise.all([e1, e2, e1, e2].map((u) => creer(u.id, salle, "2030-01-16T08:00:00Z", "2030-01-16T09:00:00Z")));
    assert.equal(course.filter((r) => !r.error).length, 1, "une seule réservation du même créneau");
    assert.ok(course.filter((r) => r.error).every((r) => r.error.code === "23P01"));
    const etu = await creerUtilisateur(ctx, "etudiant");
    const rafale = await Promise.all([8, 9, 10, 11, 12].map((h) => creer(etu.id, salle, `2030-01-17T${String(h).padStart(2, "0")}:00:00Z`, `2030-01-17T${String(h + 1).padStart(2, "0")}:00:00Z`)));
    assert.equal(rafale.filter((r) => !r.error).length, 2, "quota de 2 respecté malgré 5 demandes en même temps");
});

test("changement de rôle : le nouveau quota s'applique tout de suite (étudiant promu enseignant : 3e acceptée)", async () => {
    const admin = await creerUtilisateur(ctx, "admin");
    const u = await creerUtilisateur(ctx, "etudiant");
    const salle = await creerRessource();
    attendreSucces(await creer(u.id, salle, "2030-01-18T08:00:00Z", "2030-01-18T09:00:00Z"), "1re");
    attendreSucces(await creer(u.id, salle, "2030-01-18T09:00:00Z", "2030-01-18T10:00:00Z"), "2e");
    attendreErreur(await creer(u.id, salle, "2030-01-18T10:00:00Z", "2030-01-18T11:00:00Z"), "RQ001");
    attendreSucces(await ctx.serveur.rpc("changer_role", { p_acteur: admin.id, p_cible: u.id, p_nouveau_role: "enseignant" }), "promotion");
    attendreSucces(await creer(u.id, salle, "2030-01-18T10:00:00Z", "2030-01-18T11:00:00Z"), "3e après promotion");
});

test("les fonctions sont réservées à la clé secrète : un utilisateur connecté ne peut pas les appeler", async () => {
    const u = await creerUtilisateur(ctx, "etudiant");
    const { seConnecter } = await import("./outils.js");
    const session = await seConnecter(ctx, u);
    const salle = await creerRessource();
    attendreErreur(await session.rpc("creer_reservation", { p_utilisateur: u.id, p_ressource: salle, p_debut: "2030-01-21T08:00:00Z", p_fin: "2030-01-21T09:00:00Z" }), "42501");
});

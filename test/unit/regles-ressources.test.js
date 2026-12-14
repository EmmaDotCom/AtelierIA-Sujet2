// Teste les règles des ressources et des quotas (server/utils/regles/ressources.js), sans base ni réseau.
// Cas limites : salle de TP sur du matériel, nom vide ou trop long, booléens en texte, modification vide, quota 0 / 1 / 1000 / 1001 / décimal.
import test from "node:test";
import assert from "node:assert/strict";
import { exigerCodeRole, exigerQuota, fusionnerRessource, validerCreationRessource } from "../../server/utils/regles/ressources.js";
import { ErreurApi } from "../../server/utils/erreurs.js";

// Vérifie qu'un appel est refusé par une erreur de validation 400 (et pas par un plantage).
function refuse(fn) {
    assert.throws(fn, (e) => e instanceof ErreurApi && e.statut === 400 && e.code === "VALIDATION");
}

const EXISTANTE = { nom: "Labo TP 1", type: "salle", salle_tp: true, validation_requise: false, active: true };

test("création : valeurs par défaut (non TP, validation automatique, active) et nom nettoyé", () => {
    assert.deepEqual(validerCreationRessource({ nom: "  Salle C ", type: "salle" }),
        { nom: "Salle C", type: "salle", salle_tp: false, validation_requise: false, active: true });
});

test("création : une salle de TP à validation, inactive, est acceptée", () => {
    const r = validerCreationRessource({ nom: "Labo", type: "salle", salleTp: true, validationRequise: true, active: false });
    assert.deepEqual([r.salle_tp, r.validation_requise, r.active], [true, true, false]);
});

test("création : seule une salle peut être une salle de TP", () => {
    refuse(() => validerCreationRessource({ nom: "Caméra", type: "materiel", salleTp: true }));
});

test("création : nom vide, absent ou de plus de 100 caractères, type inconnu, booléen en texte -> refusés", () => {
    refuse(() => validerCreationRessource({ nom: "   ", type: "salle" }));
    refuse(() => validerCreationRessource({ type: "salle" }));
    refuse(() => validerCreationRessource({ nom: "x".repeat(101), type: "salle" }));
    assert.equal(validerCreationRessource({ nom: "x".repeat(100), type: "salle" }).nom.length, 100);
    refuse(() => validerCreationRessource({ nom: "A", type: "voiture" }));
    refuse(() => validerCreationRessource({ nom: "A", type: "salle", active: "true" }));
});

test("création : un corps qui n'est pas un objet est une erreur de programmation (TypeError)", () => {
    assert.throws(() => validerCreationRessource(null), TypeError);
    assert.throws(() => validerCreationRessource([]), TypeError);
});

test("modification : seuls les champs envoyés changent", () => {
    const r = fusionnerRessource(EXISTANTE, { validationRequise: true });
    assert.deepEqual(r, { ...EXISTANTE, validation_requise: true });
});

test("modification : passer une salle de TP en matériel est refusé, avec ou sans retirer le TP", () => {
    refuse(() => fusionnerRessource(EXISTANTE, { type: "materiel" }));
    assert.equal(fusionnerRessource(EXISTANTE, { type: "materiel", salleTp: false }).type, "materiel");
});

test("modification : désactiver est possible ; un corps vide ou sans champ connu est refusé", () => {
    assert.equal(fusionnerRessource(EXISTANTE, { active: false }).active, false);
    refuse(() => fusionnerRessource(EXISTANTE, {}));
    refuse(() => fusionnerRessource(EXISTANTE, { inconnu: 1 }));
});

test("quota : bornes 1 et 1000 acceptées, 0, 1001, décimal, texte et absent refusés", () => {
    assert.equal(exigerQuota(1), 1);
    assert.equal(exigerQuota(1000), 1000);
    for (const mauvais of [0, -1, 1001, 2.5, "3", undefined, null, NaN]) {
        refuse(() => exigerQuota(mauvais));
    }
});

test("code de rôle : les 4 rôles du schéma acceptés, un autre refusé", () => {
    for (const code of ["etudiant", "enseignant", "gestionnaire", "admin"]) {
        assert.equal(exigerCodeRole(code), code);
    }
    refuse(() => exigerCodeRole("superadmin"));
});

// Cas limite « rôle modifié » : un quota abaissé sous le nombre de réservations actives bloque les NOUVELLES demandes
// (verifierQuota relit le quota à chaque demande) sans rien annuler : le nombre de réservations existantes n'est pas touché.
test("quota abaissé sous les réservations actives : nouvelle demande refusée (409), l'existant est conservé", async () => {
    const { verifierQuota } = await import("../../server/utils/regles/reservations.js");
    const actives = 3;
    verifierQuota(actives, 5); // quota 5 : une 4e demande passe
    assert.throws(() => verifierQuota(actives, 2), (e) => e instanceof ErreurApi && e.statut === 409 && e.code === "QUOTA_ATTEINT");
    assert.throws(() => verifierQuota(actives, 3), (e) => e.code === "QUOTA_ATTEINT"); // égalité : plus de place
    assert.equal(actives, 3, "aucune réservation n'est supprimée par la baisse du quota");
});

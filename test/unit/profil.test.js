// Teste la mise en forme du profil renvoyé au navigateur (server/utils/regles/profil.js).
import test from "node:test";
import assert from "node:assert/strict";
import { formaterProfil } from "../../server/utils/regles/profil.js";

const ETUDIANT = { id: "u1", nom: "Léa", actif: true, role: { code: "etudiant", libelle: "Étudiant", couleur: "#3b82f6", quota_actives: 2 } };

test("profil étudiant : badge, permissions triées, quota restant, aucun rôle attribuable", () => {
    const p = formaterProfil({ profil: ETUDIANT, permissions: ["reserver"], reservationsActives: 1 });
    assert.deepEqual(p, {
        id: "u1", nom: "Léa",
        role: { code: "etudiant", libelle: "Étudiant", couleur: "#3b82f6" },
        permissions: ["reserver"],
        quota: { max: 2, utilise: 1, restant: 1 },
        rolesAttribuables: []
    });
});

test("pas de colonne interne exposée (actif, quota_actives restent côté serveur)", () => {
    const p = formaterProfil({ profil: ETUDIANT, permissions: [], reservationsActives: 0 });
    assert.equal("actif" in p, false);
    assert.equal("quota_actives" in p.role, false);
});

test("quota dépassé (ex. après un changement de rôle) : restant affiché à 0, jamais négatif", () => {
    assert.equal(formaterProfil({ profil: ETUDIANT, permissions: [], reservationsActives: 4 }).quota.restant, 0);
});

test("gestionnaire : peut attribuer étudiant et enseignant", () => {
    const gestionnaire = { ...ETUDIANT, role: { ...ETUDIANT.role, code: "gestionnaire", quota_actives: 100 } };
    assert.deepEqual(formaterProfil({ profil: gestionnaire, permissions: ["inviter", "reserver"], reservationsActives: 0 }).rolesAttribuables, ["etudiant", "enseignant"]);
});

test("entrées invalides -> erreur explicite", () => {
    assert.throws(() => formaterProfil({ profil: { id: "u1" }, permissions: [], reservationsActives: 0 }), TypeError);
    assert.throws(() => formaterProfil({ profil: ETUDIANT, permissions: [], reservationsActives: -1 }), TypeError);
});

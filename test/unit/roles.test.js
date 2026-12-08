// Teste les règles des rôles et permissions (server/utils/regles/roles.js), sans base de données.
import test from "node:test";
import assert from "node:assert/strict";
import { ROLES, aPermission, exigerPermission, rolesInvitables, verifierChangementRole } from "../../server/utils/regles/roles.js";
import { ErreurApi } from "../../server/utils/erreurs.js";

// Permissions de l'admin, identiques à supabase/schema.sql (permissions_role).
const PERMS_ADMIN = ["reserver", "reserver_salle_tp", "valider_reservation", "gerer_ressources", "voir_historique", "inviter", "inviter_tout_role", "gerer_roles"];
const PERMS_GESTIONNAIRE = ["reserver", "reserver_salle_tp", "valider_reservation", "gerer_ressources", "voir_historique", "inviter"];
const ADMIN = { id: "a1", permissions: PERMS_ADMIN };

// Vérifie qu'un appel lève une ErreurApi avec ce statut et ce code.
function refuse(fn, statut, code) {
    assert.throws(fn, (e) => e instanceof ErreurApi && e.statut === statut && e.code === code);
}

test("aPermission / exigerPermission : teste une permission, pas un rôle", () => {
    assert.equal(aPermission(["reserver"], "reserver"), true);
    assert.equal(aPermission(["reserver"], "reserver_salle_tp"), false);
    refuse(() => exigerPermission(["reserver"], "gerer_roles"), 403, "PERMISSION_MANQUANTE");
    assert.throws(() => aPermission("reserver", "reserver"), TypeError);
});

test("rolesInvitables : admin -> 4 rôles, gestionnaire -> étudiant et enseignant, étudiant -> aucun", () => {
    assert.deepEqual(rolesInvitables(PERMS_ADMIN), ROLES);
    assert.deepEqual(rolesInvitables(PERMS_GESTIONNAIRE), ["etudiant", "enseignant"]);
    assert.deepEqual(rolesInvitables(["reserver"]), []);
});

test("rolesInvitables : la liste renvoyée est une copie (pas d'état partagé modifiable)", () => {
    rolesInvitables(PERMS_ADMIN).push("pirate");
    assert.deepEqual(ROLES, ["etudiant", "enseignant", "gestionnaire", "admin"]);
});

test("changement de rôle : admin change un étudiant en enseignant", () => {
    const r = verifierChangementRole({ acteur: ADMIN, cible: { id: "e1", role: "etudiant" }, nouveauRole: "enseignant", adminsActifs: 1 });
    assert.deepEqual(r, { change: true });
});

test("changement de rôle : même rôle -> rien à faire (pas d'historique inutile)", () => {
    const r = verifierChangementRole({ acteur: ADMIN, cible: { id: "e1", role: "etudiant" }, nouveauRole: "etudiant", adminsActifs: 1 });
    assert.deepEqual(r, { change: false });
});

test("changement de rôle : sans gerer_roles (gestionnaire) -> 403", () => {
    const gestionnaire = { id: "g1", permissions: PERMS_GESTIONNAIRE };
    refuse(() => verifierChangementRole({ acteur: gestionnaire, cible: { id: "e1", role: "etudiant" }, nouveauRole: "enseignant", adminsActifs: 1 }), 403, "PERMISSION_MANQUANTE");
});

test("changement de rôle : son propre rôle -> 409 PROPRE_ROLE", () => {
    refuse(() => verifierChangementRole({ acteur: ADMIN, cible: { id: "a1", role: "admin" }, nouveauRole: "etudiant", adminsActifs: 3 }), 409, "PROPRE_ROLE");
});

test("changement de rôle : dernier admin -> 409 DERNIER_ADMIN ; avec 2 admins -> permis", () => {
    const cible = { id: "a2", role: "admin" };
    refuse(() => verifierChangementRole({ acteur: ADMIN, cible, nouveauRole: "gestionnaire", adminsActifs: 1 }), 409, "DERNIER_ADMIN");
    assert.deepEqual(verifierChangementRole({ acteur: ADMIN, cible, nouveauRole: "gestionnaire", adminsActifs: 2 }), { change: true });
});

test("changement de rôle : rôle inconnu -> 400 ; paramètres invalides -> TypeError", () => {
    refuse(() => verifierChangementRole({ acteur: ADMIN, cible: { id: "e1", role: "etudiant" }, nouveauRole: "roi", adminsActifs: 1 }), 400, "VALIDATION");
    assert.throws(() => verifierChangementRole({ acteur: ADMIN, cible: null, nouveauRole: "etudiant", adminsActifs: 1 }), TypeError);
    assert.throws(() => verifierChangementRole({ acteur: ADMIN, cible: { id: "e1" }, nouveauRole: "etudiant", adminsActifs: -1 }), TypeError);
});

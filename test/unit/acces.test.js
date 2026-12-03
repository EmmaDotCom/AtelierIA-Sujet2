// Tests des règles d'accès aux pages (app/utils/acces.js) et des rôles (app/utils/roles.js).
import test from "node:test";
import assert from "node:assert/strict";
import { redirection, estPageConnexion } from "../../app/utils/acces.js";
import { estRole } from "../../app/utils/roles.js";

test("redirection : la racine et toute page inconnue renvoient vers /connexion", () => {
    assert.equal(redirection("/"), "/connexion");
    assert.equal(redirection("/reservations"), "/connexion");
});

test("redirection : connexion, charte graphique et rôles valides sont libres (avec ou sans « / » final)", () => {
    assert.equal(redirection("/connexion"), null);
    assert.equal(redirection("/connexion/"), null);
    assert.equal(redirection("/charte-graphique"), null);
    for (const role of ["etudiant", "enseignant", "gestionnaire"]) {
        assert.equal(redirection(`/connexion/${role}`), null);
    }
});

test("redirection : les routes /api ne sont pas redirigées (le serveur gère ses propres erreurs)", () => {
    assert.equal(redirection("/api/health"), null);
    assert.equal(redirection("/apiary"), "/connexion");
});

test("redirection : rôle inconnu, rôle de prototype ou chemin trop profond -> /connexion", () => {
    assert.equal(redirection("/connexion/admin"), "/connexion");
    assert.equal(redirection("/connexion/constructor"), "/connexion");
    assert.equal(redirection("/connexion/etudiant/extra"), "/connexion");
});

test("redirection : chemin invalide -> erreur explicite", () => {
    assert.throws(() => redirection("connexion"), TypeError);
    assert.throws(() => redirection(undefined), TypeError);
});

test("estPageConnexion : vrai seulement sous /connexion", () => {
    assert.equal(estPageConnexion("/connexion"), true);
    assert.equal(estPageConnexion("/connexion/etudiant"), true);
    assert.equal(estPageConnexion("/connexions"), false);
    assert.equal(estPageConnexion("/"), false);
});

test("estRole : les trois rôles du schéma, rien d'autre", () => {
    assert.equal(estRole("etudiant"), true);
    assert.equal(estRole("gestionnaire"), true);
    assert.equal(estRole("organisateur"), false);
    assert.equal(estRole("__proto__"), false);
    assert.equal(estRole(42), false);
});

// Tests des règles d'accès aux pages (app/utils/acces.js), des rôles et des menus.
import test from "node:test";
import assert from "node:assert/strict";
import { redirection, estPageConnexion } from "../../app/utils/acces.js";
import { estRole, estRoleGestion, LIBELLES_ROLE } from "../../app/utils/roles.js";
import { MENUS } from "../../app/utils/menus.js";

test("visiteur : la racine et toute page inconnue renvoient vers /connexion", () => {
    assert.equal(redirection("/"), "/connexion");
    assert.equal(redirection("/reservations"), "/connexion");
    assert.equal(redirection("/gestion/roles"), "/connexion");
});

test("visiteur : connexion, charte graphique et rôles valides sont libres (avec ou sans « / » final)", () => {
    assert.equal(redirection("/connexion"), null);
    assert.equal(redirection("/connexion/"), null);
    assert.equal(redirection("/charte-graphique"), null);
    for (const role of Object.keys(LIBELLES_ROLE)) {
        assert.equal(redirection(`/connexion/${role}`), null);
    }
});

test("visiteur : rôle inconnu, rôle de prototype ou chemin trop profond -> /connexion", () => {
    assert.equal(redirection("/connexion/administrateur"), "/connexion");
    assert.equal(redirection("/connexion/constructor"), "/connexion");
    assert.equal(redirection("/connexion/etudiant/extra"), "/connexion");
});

test("les routes /api ne sont jamais redirigées (le serveur gère ses propres erreurs)", () => {
    assert.equal(redirection("/api/health"), null);
    assert.equal(redirection("/api/health", "etudiant"), null);
    assert.equal(redirection("/apiary"), "/connexion");
});

test("connecté : la racine mène au tableau de bord", () => {
    for (const role of Object.keys(LIBELLES_ROLE)) {
        assert.equal(redirection("/", role), "/tableau-de-bord");
    }
});

test("étudiant : pas de pages de gestion ni de salles de TP enseignant", () => {
    assert.equal(redirection("/gestion/demandes", "etudiant"), "/acces-refuse");
    assert.equal(redirection("/gestion", "etudiant"), "/acces-refuse");
    assert.equal(redirection("/enseignant/salles-tp", "etudiant"), "/acces-refuse");
    assert.equal(redirection("/reservations/nouvelle", "etudiant"), null);
    assert.equal(redirection("/planning", "etudiant"), null);
});

test("enseignant : salles de TP et réservations oui, gestion non", () => {
    assert.equal(redirection("/enseignant/salles-tp", "enseignant"), null);
    assert.equal(redirection("/reservations", "enseignant"), null);
    assert.equal(redirection("/gestion/roles", "enseignant"), "/acces-refuse");
});

test("gestionnaire : gestion oui, mais pas les rôles (admin seul) ni les réservations personnelles ni les salles enseignant", () => {
    assert.equal(redirection("/gestion/historique", "gestionnaire"), null);
    assert.equal(redirection("/gestion/comptes", "gestionnaire"), null);
    assert.equal(redirection("/gestion/roles", "gestionnaire"), "/acces-refuse");
    assert.equal(redirection("/gestion/roles/", "gestionnaire"), "/acces-refuse");
    assert.equal(redirection("/reservations/nouvelle", "gestionnaire"), "/acces-refuse");
    assert.equal(redirection("/enseignant/salles-tp", "gestionnaire"), "/acces-refuse");
    assert.equal(redirection("/gestionnaire-x", "gestionnaire"), null, "« /gestion » ne doit pas attraper « /gestionnaire-x »");
});

test("admin : toute la gestion dont les rôles, mais ni réservations personnelles ni salles enseignant", () => {
    for (const page of ["/gestion/demandes", "/gestion/historique", "/gestion/comptes", "/gestion/roles", "/gestion/ressources/3"]) {
        assert.equal(redirection(page, "admin"), null, page);
    }
    assert.equal(redirection("/reservations/nouvelle", "admin"), "/acces-refuse");
    assert.equal(redirection("/enseignant/salles-tp", "admin"), "/acces-refuse");
});

test("étudiant et enseignant : pas d'écran des rôles", () => {
    assert.equal(redirection("/gestion/roles", "etudiant"), "/acces-refuse");
    assert.equal(redirection("/gestion/roles", "enseignant"), "/acces-refuse");
});

test("connecté : une page inconnue est laissée à la page 404", () => {
    assert.equal(redirection("/n-importe-quoi", "etudiant"), null);
});

test("chemin ou rôle invalide -> erreur explicite", () => {
    assert.throws(() => redirection("connexion"), TypeError);
    assert.throws(() => redirection(undefined), TypeError);
    assert.throws(() => redirection("/", "organisateur"), TypeError);
});

test("estPageConnexion : vrai seulement sous /connexion", () => {
    assert.equal(estPageConnexion("/connexion"), true);
    assert.equal(estPageConnexion("/connexion/etudiant"), true);
    assert.equal(estPageConnexion("/connexions"), false);
    assert.equal(estPageConnexion("/"), false);
});

test("estRole : les quatre rôles du schéma, rien d'autre", () => {
    assert.equal(estRole("etudiant"), true);
    assert.equal(estRole("gestionnaire"), true);
    assert.equal(estRole("admin"), true);
    assert.equal(estRole("organisateur"), false);
    assert.equal(estRole("__proto__"), false);
    assert.equal(estRole(42), false);
});

test("estRoleGestion : gestionnaire et admin seulement", () => {
    assert.deepEqual(Object.keys(LIBELLES_ROLE).filter(estRoleGestion), ["gestionnaire", "admin"]);
    assert.equal(estRoleGestion(undefined), false);
});

test("menus : seul l'admin a le lien Rôles ; l'admin a tout le menu du gestionnaire", () => {
    const liens = (role) => MENUS[role].map((l) => l.to);
    assert.ok(liens("admin").includes("/gestion/roles"));
    for (const role of ["etudiant", "enseignant", "gestionnaire"]) {
        assert.ok(!liens(role).includes("/gestion/roles"), role);
    }
    for (const lien of liens("gestionnaire")) {
        assert.ok(liens("admin").includes(lien), `l'admin doit aussi avoir ${lien}`);
    }
});

test("menus : chaque rôle a un menu, et chaque lien du menu est autorisé pour ce rôle", () => {
    for (const role of Object.keys(LIBELLES_ROLE)) {
        assert.ok(MENUS[role].length > 0, `menu vide pour ${role}`);
        for (const lien of MENUS[role]) {
            assert.equal(redirection(lien.to, role), null, `${role} ne peut pas ouvrir son propre lien ${lien.to}`);
        }
    }
});

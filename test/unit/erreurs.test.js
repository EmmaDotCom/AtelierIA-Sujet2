// Teste le format d'erreur unique (server/utils/erreurs.js) : construction, traduction des erreurs PostgreSQL,
// et conversion vers la réponse HTTP sans fuite d'information.
import test from "node:test";
import assert from "node:assert/strict";
import { ErreurApi, traduireErreurBase, versErreurHttp } from "../../server/utils/erreurs.js";

test("ErreurApi : garde statut, code et message", () => {
    const erreur = new ErreurApi(409, "CRENEAU_PRIS", "Déjà réservé.");
    assert.equal(erreur.statut, 409);
    assert.equal(erreur.code, "CRENEAU_PRIS");
    assert.equal(erreur.message, "Déjà réservé.");
    assert.ok(erreur instanceof Error);
});

test("ErreurApi : paramètres invalides -> erreur de programmation explicite", () => {
    assert.throws(() => new ErreurApi(200, "OK", "pas une erreur"), TypeError);
    assert.throws(() => new ErreurApi(400, "minuscules", "message"), TypeError);
    assert.throws(() => new ErreurApi(400, "CODE", "   "), TypeError);
});

test("traduireErreurBase : chevauchement (23P01) -> 409 CRENEAU_PRIS", () => {
    const erreur = traduireErreurBase({ code: "23P01", message: "conflicting key value violates exclusion constraint \"pas_de_chevauchement\"" });
    assert.equal(erreur.statut, 409);
    assert.equal(erreur.code, "CRENEAU_PRIS");
    // Le message brut de PostgreSQL (nom de contrainte) ne doit pas ressortir.
    assert.ok(!erreur.message.includes("pas_de_chevauchement"));
});

test("traduireErreurBase : durée nulle ou négative (23514) -> 400, RLS (42501) -> 403, historique (P0001) -> 409", () => {
    assert.equal(traduireErreurBase({ code: "23514" }).statut, 400);
    assert.equal(traduireErreurBase({ code: "42501" }).code, "ACCES_REFUSE");
    assert.equal(traduireErreurBase({ code: "P0001" }).code, "ACTION_INTERDITE");
});

test("traduireErreurBase : code inconnu ou absent -> 500 générique", () => {
    assert.equal(traduireErreurBase({ code: "XX000", message: "secret interne" }).code, "ERREUR_INTERNE");
    assert.equal(traduireErreurBase({}).statut, 500);
    assert.throws(() => traduireErreurBase(null), TypeError);
});

test("versErreurHttp : ErreurApi -> objet createError avec code en statusMessage et message français", () => {
    const journal = [];
    const http = versErreurHttp(new ErreurApi(403, "ORIGINE_REFUSEE", "Requête refusée."), (...a) => journal.push(a));
    assert.deepEqual(http, { statusCode: 403, statusMessage: "ORIGINE_REFUSEE", message: "Requête refusée.", data: { code: "ORIGINE_REFUSEE" } });
    assert.equal(journal.length, 0, "une erreur prévue n'est pas journalisée comme un bug");
});

test("versErreurHttp : erreur inattendue -> journalisée côté serveur, 500 sans détail vers le navigateur", () => {
    const journal = [];
    const http = versErreurHttp(new Error("mot de passe de la base : xyz"), (...a) => journal.push(a));
    assert.equal(http.statusCode, 500);
    assert.equal(http.data.code, "ERREUR_INTERNE");
    assert.ok(!http.message.includes("xyz"));
    assert.equal(journal.length, 1, "l'erreur n'est pas avalée (règle NASA n°7)");
});

test("traduireErreurBase : codes des règles de réservation RQ001 à RQ005 (quota, TP, inactive, tardive, transition)", () => {
    const attendus = {
        RQ001: [409, "QUOTA_ATTEINT"], RQ002: [403, "SALLE_TP_INTERDITE"], RQ003: [409, "RESSOURCE_INACTIVE"],
        RQ004: [409, "ANNULATION_TARDIVE"], RQ005: [409, "TRANSITION_INTERDITE"]
    };
    for (const [code, [statut, codeApi]] of Object.entries(attendus)) {
        const erreur = traduireErreurBase({ code, message: "message SQL brut" });
        assert.equal(erreur.statut, statut, code);
        assert.equal(erreur.code, codeApi, code);
        assert.ok(!erreur.message.includes("SQL"), "le message brut de la base ne doit pas ressortir");
    }
});

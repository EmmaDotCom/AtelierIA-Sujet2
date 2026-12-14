// Tests des aides d'appel à l'API (app/utils/api.js) : message, code et statut d'une erreur de $fetch.
import test from "node:test";
import assert from "node:assert/strict";
import { codeErreur, messageErreur, statutErreur } from "../../app/utils/api.js";

// Erreur telle que la fabrique $fetch (ofetch) : statusCode + corps JSON de l'API dans `data`.
const erreurApi = { statusCode: 409, data: { statusCode: 409, statusMessage: "EMAIL_DEJA_UTILISE", message: "Cette adresse e-mail est déjà utilisée.", data: { code: "EMAIL_DEJA_UTILISE" } } };

test("messageErreur : message français de l'API s'il existe, sinon le message par défaut", () => {
    assert.equal(messageErreur(erreurApi, "Échec."), "Cette adresse e-mail est déjà utilisée.");
    assert.equal(messageErreur(new Error("réseau coupé"), "Échec."), "Échec.");
    assert.equal(messageErreur(undefined, "Échec."), "Échec.");
    assert.equal(messageErreur({ data: { message: "" } }, "Échec."), "Échec.");
});

test("messageErreur : un message par défaut est obligatoire", () => {
    assert.throws(() => messageErreur(erreurApi), TypeError);
    assert.throws(() => messageErreur(erreurApi, ""), TypeError);
});

test("codeErreur : code stable de l'API, ou null", () => {
    assert.equal(codeErreur(erreurApi), "EMAIL_DEJA_UTILISE");
    assert.equal(codeErreur({ data: { statusMessage: "NON_CONNECTE" } }), "NON_CONNECTE");
    assert.equal(codeErreur(new Error("x")), null);
    assert.equal(codeErreur(null), null);
});

test("statutErreur : statut HTTP entier, ou null si la requête n'a pas abouti", () => {
    assert.equal(statutErreur(erreurApi), 409);
    assert.equal(statutErreur({ response: { status: 401 } }), 401);
    assert.equal(statutErreur(new Error("réseau coupé")), null);
    assert.equal(statutErreur({ statusCode: "401" }), null);
});

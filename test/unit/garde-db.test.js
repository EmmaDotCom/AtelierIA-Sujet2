// Teste le garde-fou des tests de base (test/db/garde.js) : ils ne tournent que sur le projet Supabase de test.
import test from "node:test";
import assert from "node:assert/strict";
import { refProjet, verifierBaseDeTest } from "../../test/db/garde.js";

const URL_TEST = "https://projettest123.supabase.co";

test("refProjet : extrait l'identifiant du projet, null sinon", () => {
    assert.equal(refProjet(URL_TEST), "projettest123");
    assert.equal(refProjet(`${URL_TEST}/`), "projettest123");
    // Pile Docker locale : identifiant « local » ; un autre port ou un autre hôte http reste refusé.
    assert.equal(refProjet("http://localhost:54321"), "local");
    assert.equal(refProjet("http://127.0.0.1:54321/"), "local");
    assert.equal(refProjet("http://127.0.0.1:9999"), null);
    assert.equal(refProjet("http://exemple.local:54321"), null);
    assert.equal(refProjet(undefined), null);
});

test("SUPABASE_URL = projet de test déclaré : accepté", () => {
    assert.equal(verifierBaseDeTest({ urlSupabase: URL_TEST, refTest: "projettest123" }), URL_TEST);
});

test("SUPABASE_URL = autre projet (production) : refusé", () => {
    assert.throws(() => verifierBaseDeTest({ urlSupabase: "https://projetprod999.supabase.co", refTest: "projettest123" }), /projet de test/);
});

test("projet de test non déclaré ou URL absente : refusé avec un message explicite", () => {
    assert.throws(() => verifierBaseDeTest({ urlSupabase: URL_TEST, refTest: "" }), /SUPABASE_PROJET_TEST/);
    assert.throws(() => verifierBaseDeTest({ urlSupabase: undefined, refTest: "projettest123" }), /SUPABASE_URL/);
    // Piège : un domaine qui contient l'identifiant sans être Supabase.
    assert.throws(() => verifierBaseDeTest({ urlSupabase: "https://projettest123.supabase.co.pirate.example", refTest: "projettest123" }), /SUPABASE_URL/);
});

// Teste la logique de santé (server/utils/health.js) sans réseau ni Supabase.
import test from "node:test";
import assert from "node:assert/strict";
import { computeHealth } from "../../server/utils/health.js";

test("health : tout est présent -> ok", () => {
    const env = { SUPABASE_URL: "u", SUPABASE_PUBLISHABLE_KEY: "a", SUPABASE_SECRET_KEY: "s" };
    assert.deepEqual(computeHealth(env), { ok: true, missing: [] });
});

test("health : variable vide ou absente -> listée comme manquante", () => {
    const result = computeHealth({ SUPABASE_URL: "u", SUPABASE_PUBLISHABLE_KEY: "  " });
    assert.equal(result.ok, false);
    assert.deepEqual(result.missing, ["SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]);
});

test("health : SUPABASE_JWKS_URL absente -> non bloquante (facultative tant que l'authentification n'est pas codée)", () => {
    const env = { SUPABASE_URL: "u", SUPABASE_PUBLISHABLE_KEY: "p", SUPABASE_SECRET_KEY: "s" };
    assert.equal(computeHealth(env).ok, true);
});

test("health : anciens noms (ANON_KEY, SERVICE_ROLE_KEY) -> ne suffisent plus, nouveaux noms signalés manquants", () => {
    const result = computeHealth({ SUPABASE_URL: "u", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s" });
    assert.deepEqual(result.missing, ["SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]);
});

test("health : entrée invalide -> erreur explicite", () => {
    assert.throws(() => computeHealth(null), TypeError);
});

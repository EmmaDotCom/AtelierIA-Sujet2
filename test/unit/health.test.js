// Teste la logique de santé (server/utils/health.js) sans réseau ni Supabase.
import test from "node:test";
import assert from "node:assert/strict";
import { computeHealth } from "../../server/utils/health.js";

test("health : tout est présent -> ok", () => {
    const env = { SUPABASE_URL: "u", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s" };
    assert.deepEqual(computeHealth(env), { ok: true, missing: [] });
});

test("health : variable vide ou absente -> listée comme manquante", () => {
    const result = computeHealth({ SUPABASE_URL: "u", SUPABASE_ANON_KEY: "  " });
    assert.equal(result.ok, false);
    assert.deepEqual(result.missing, ["SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]);
});

test("health : entrée invalide -> erreur explicite", () => {
    assert.throws(() => computeHealth(null), TypeError);
});

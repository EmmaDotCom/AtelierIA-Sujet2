// Teste le calcul de jetons et de coût (scripts/session-tokens.mjs) avec des chiffres simples vérifiables à la main.
import test from "node:test";
import assert from "node:assert/strict";
import { sumUsage, costOf, logsDir } from "../../scripts/session-tokens.mjs";

test("sumUsage : additionne par modèle et ignore les entrées sans usage", () => {
    const total = sumUsage([
        { model: "claude-sonnet-5-5", usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 100 } },
        { model: "claude-sonnet-5-5", usage: { input_tokens: 1, output_tokens: 2 } },
        { model: "claude-sonnet-5-5" }
    ])["claude-sonnet-5-5"];
    assert.equal(total.calls, 2);
    assert.equal(total.input, 11);
    assert.equal(total.output, 7);
    assert.equal(total.cacheRead, 100);
});

test("costOf : 1 M jetons d'entrée + 1 M de sortie Sonnet 5.5 = 2 $ + 10 $", () => {
    const total = { input: 1_000_000, output: 1_000_000, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
    assert.equal(costOf("claude-sonnet-5-5", total), 12);
});

test("costOf : écriture de cache 1 h = 2 x le prix d'entrée ; modèle inconnu -> null", () => {
    const total = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 1_000_000 };
    assert.equal(costOf("claude-sonnet-5-5", total), 4);
    assert.equal(costOf("modele-inconnu", total), null);
});

test("sumUsage : entrée invalide -> erreur explicite ; logsDir remplace les caractères spéciaux", () => {
    assert.throws(() => sumUsage(null), TypeError);
    assert.match(logsDir("C:\\Users\\Xavier\\Mon Projet"), /C--Users-Xavier-Mon-Projet$/);
});

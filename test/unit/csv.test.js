// Tests de l'export CSV (app/utils/csv.js) : guillemets, séparateur et protection contre l'injection de formules.
import test from "node:test";
import assert from "node:assert/strict";
import { celluleCsv, versCsv } from "../../app/utils/csv.js";

test("celluleCsv : guillemets doublés, valeurs vides", () => {
    assert.equal(celluleCsv('dit "bonjour"'), '"dit ""bonjour"""');
    assert.equal(celluleCsv(null), '""');
    assert.equal(celluleCsv(42), '"42"');
});

test("celluleCsv : une formule de tableur est neutralisée", () => {
    assert.equal(celluleCsv("=SOMME(A1:A2)"), "\"'=SOMME(A1:A2)\"");
    assert.equal(celluleCsv("@cmd"), "\"'@cmd\"");
    assert.equal(celluleCsv("-1+1"), "\"'-1+1\"");
});

test("versCsv : en-têtes, lignes, séparateur « ; »", () => {
    const texte = versCsv([{ cle: "a", libelle: "A" }, { cle: "b", libelle: "B" }], [{ a: 1, b: "x;y" }]);
    assert.equal(texte, '"A";"B"\r\n"1";"x;y"');
});

test("versCsv : entrées invalides -> erreur explicite", () => {
    assert.throws(() => versCsv([], []), TypeError);
    assert.throws(() => versCsv([{ cle: "a", libelle: "A" }], null), TypeError);
});

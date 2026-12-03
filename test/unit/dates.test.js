// Tests des calculs de dates (app/utils/dates.js) : semaine du lundi, passage de mois et d'année, dates invalides.
import test from "node:test";
import assert from "node:assert/strict";
import { analyserDate, ajouterJours, lundiDe, indexJour, libelleSemaine, libelleJour } from "../../app/utils/dates.js";

test("ajouterJours : franchit le mois, l'année et le changement d'heure sans décalage", () => {
    assert.equal(ajouterJours("2026-12-31", 1), "2027-01-01");
    assert.equal(ajouterJours("2026-03-28", 1), "2026-03-29"); // jour du passage à l'heure d'été (Europe)
    assert.equal(ajouterJours("2026-03-29", 1), "2026-03-30");
    assert.equal(ajouterJours("2026-12-07", -7), "2026-11-30");
});

test("lundiDe : lundi, dimanche et milieu de semaine", () => {
    assert.equal(lundiDe("2026-12-07"), "2026-12-07"); // lundi
    assert.equal(lundiDe("2026-12-10"), "2026-12-07"); // jeudi
    assert.equal(lundiDe("2026-12-13"), "2026-12-07"); // dimanche : appartient à la semaine qui finit
});

test("indexJour : lundi = 0, dimanche = 6", () => {
    assert.equal(indexJour("2026-12-07"), 0);
    assert.equal(indexJour("2026-12-11"), 4);
    assert.equal(indexJour("2026-12-13"), 6);
});

test("libellés en français", () => {
    assert.equal(libelleJour("2026-12-10"), "jeu. 10 déc.");
    assert.equal(libelleSemaine("2026-12-07"), "Semaine du 7 déc. au 11 déc. 2026");
});

test("dates invalides : erreur explicite", () => {
    assert.throws(() => analyserDate("2026-02-30"), RangeError);
    assert.throws(() => analyserDate("10/12/2026"), TypeError);
    assert.throws(() => ajouterJours("2026-12-07", 1.5), TypeError);
});

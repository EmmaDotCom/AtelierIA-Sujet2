// Tests du glisser-déposer (app/utils/glisser.js) : le résultat reste valide quel que soit le geste.
import test from "node:test";
import assert from "node:assert/strict";
import { appliquerGeste, appliquerTouche } from "../../app/utils/glisser.js";
import { ecartJours, estDateValide } from "../../app/utils/dates.js";
import { creneauxDeLaSemaine } from "../../app/utils/donnees-maquette.js";

const LIMITES = { heureDebut: 8, heureFin: 22, nbJours: 7 };
const base = { jour: 3, debut: 10, fin: 12 };

test("déplacer : change l'heure et le jour, garde la durée", () => {
    assert.deepEqual(appliquerGeste("deplacer", base, 2, 4, LIMITES), { jour: 4, debut: 12, fin: 14 });
    assert.deepEqual(appliquerGeste("deplacer", base, -1, 0, LIMITES), { jour: 0, debut: 9, fin: 11 });
});

test("déplacer : bloqué aux limites de la plage et des jours", () => {
    assert.deepEqual(appliquerGeste("deplacer", base, -50, -3, LIMITES), { jour: 0, debut: 8, fin: 10 });
    assert.deepEqual(appliquerGeste("deplacer", base, 50, 99, LIMITES), { jour: 6, debut: 20, fin: 22 });
});

test("bord du haut : change le début sans jamais dépasser fin - 1 h", () => {
    assert.equal(appliquerGeste("debut", base, -1, 3, LIMITES).debut, 9);
    assert.equal(appliquerGeste("debut", base, 5, 3, LIMITES).debut, 11, "durée minimale 1 h");
    assert.equal(appliquerGeste("debut", base, -99, 3, LIMITES).debut, 8);
});

test("bord du bas : change la fin sans jamais passer sous début + 1 h ni la plage", () => {
    assert.equal(appliquerGeste("fin", base, 2, 3, LIMITES).fin, 14);
    assert.equal(appliquerGeste("fin", base, -5, 3, LIMITES).fin, 11, "durée minimale 1 h");
    assert.equal(appliquerGeste("fin", base, 99, 3, LIMITES).fin, 22);
});

test("geste invalide -> erreur explicite", () => {
    assert.throws(() => appliquerGeste("tourner", base, 1, 1, LIMITES), TypeError);
    assert.throws(() => appliquerGeste("deplacer", base, 1.5, 1, LIMITES), TypeError);
    assert.throws(() => appliquerGeste("deplacer", { jour: 0, debut: 10, fin: 10 }, 1, 0, LIMITES), TypeError);
});

test("clavier : flèches = déplacer, Maj + flèches = fin, autre touche ignorée", () => {
    assert.deepEqual(appliquerTouche("ArrowDown", false, base, LIMITES), { jour: 3, debut: 11, fin: 13 });
    assert.deepEqual(appliquerTouche("ArrowUp", true, base, LIMITES), { jour: 3, debut: 10, fin: 11 });
    assert.deepEqual(appliquerTouche("ArrowRight", false, base, LIMITES), { jour: 4, debut: 10, fin: 12 });
    assert.deepEqual(appliquerTouche("ArrowLeft", false, { jour: 0, debut: 10, fin: 12 }, LIMITES), { jour: 0, debut: 10, fin: 12 });
    assert.equal(appliquerTouche("a", false, base, LIMITES), null);
});

test("dates : estDateValide et ecartJours", () => {
    assert.equal(estDateValide("2026-12-10"), true);
    assert.equal(estDateValide("2026-12-"), false);
    assert.equal(estDateValide(""), false);
    assert.equal(ecartJours("2026-12-07", "2026-12-14"), 7);
    assert.equal(ecartJours("2026-12-14", "2026-12-07"), -7);
    assert.equal(ecartJours("2026-03-28", "2026-03-30"), 2, "changement d'heure sans effet");
});

test("planning d'une ressource sur 7 jours : seulement cette ressource, tout en « Occupé »", () => {
    const creneaux = creneauxDeLaSemaine("2026-12-07", { anonymes: true, utilisateurId: null, ressourceId: 1, nbJours: 7 });
    assert.ok(creneaux.length >= 3);
    assert.ok(creneaux.every((c) => c.ressourceId === 1 && c.titre === "Occupé" && c.statut === "annulee"));
    assert.equal(creneauxDeLaSemaine("2026-12-07", { ressourceId: 1 }).some((c) => c.jour > 4), false);
});

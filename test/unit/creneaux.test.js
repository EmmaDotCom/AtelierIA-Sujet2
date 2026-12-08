// Tests des règles de créneaux (app/utils/creneaux.js) : les cas limites de l'énoncé du sujet 2.
import test from "node:test";
import assert from "node:assert/strict";
import { validerCreneau, validerHoraires, chevauche, annulationPossible } from "../../app/utils/creneaux.js";

test("validerCreneau : un créneau normal est valide", () => {
    assert.equal(validerCreneau("2026-12-10T08:00", "2026-12-10T10:00"), "");
});

test("validerCreneau : durée nulle et durée négative refusées", () => {
    assert.match(validerCreneau("2026-12-10T08:00", "2026-12-10T08:00"), /nulle/);
    assert.match(validerCreneau("2026-12-10T10:00", "2026-12-10T08:00"), /après le début/);
});

test("validerCreneau : passage de minuit accepté (la fin porte la date du lendemain)", () => {
    assert.equal(validerCreneau("2026-12-10T23:00", "2026-12-11T01:00"), "");
});

test("validerCreneau : saisie incomplète ou date inexistante -> message, pas de plantage", () => {
    assert.match(validerCreneau("", "2026-12-10T10:00"), /valides/);
    assert.match(validerCreneau("2026-02-30T08:00", "2026-03-01T10:00"), /valides/);
});

test("chevauche : fin 10 h et début 10 h ne se chevauchent pas ; 8-10 et 9-11 oui", () => {
    const a = { debut: "2026-12-10T08:00", fin: "2026-12-10T10:00" };
    assert.equal(chevauche(a, { debut: "2026-12-10T10:00", fin: "2026-12-10T12:00" }), false);
    assert.equal(chevauche(a, { debut: "2026-12-10T09:00", fin: "2026-12-10T11:00" }), true);
    assert.equal(chevauche({ debut: "2026-12-10T09:00", fin: "2026-12-10T11:00" }, a), true, "symétrique");
});

test("chevauche : un créneau inclus dans un autre se chevauche", () => {
    assert.equal(chevauche({ debut: "2026-12-10T08:00", fin: "2026-12-10T18:00" }, { debut: "2026-12-10T12:00", fin: "2026-12-10T13:00" }), true);
});

test("annulationPossible : exactement 24 h = permis, 23 h 59 = refusé", () => {
    assert.equal(annulationPossible("2026-12-10T09:00", "2026-12-09T09:00"), true);
    assert.equal(annulationPossible("2026-12-10T08:59", "2026-12-09T09:00"), false);
    assert.equal(annulationPossible("2026-12-20T08:00", "2026-12-09T09:00"), true);
});

test("validerHoraires : lundi-vendredi 8 h-19 h accepté, bornes comprises (début 8 h, fin 19 h)", () => {
    assert.equal(validerHoraires("2026-12-07T08:00", "2026-12-07T19:00"), "");
    assert.equal(validerHoraires("2026-12-11T18:00", "2026-12-11T19:00"), "");
});

test("validerHoraires : avant 8 h, après 19 h et sur deux jours refusés", () => {
    assert.match(validerHoraires("2026-12-08T07:00", "2026-12-08T09:00"), /entre 8 h et 19 h/);
    assert.match(validerHoraires("2026-12-08T18:00", "2026-12-08T20:00"), /entre 8 h et 19 h/);
    assert.match(validerHoraires("2026-12-08T18:00", "2026-12-09T01:00"), /entre 8 h et 19 h/);
});

test("validerHoraires : samedi et dimanche refusés", () => {
    assert.match(validerHoraires("2026-12-12T10:00", "2026-12-12T12:00"), /lundi au vendredi/);
    assert.match(validerHoraires("2026-12-13T10:00", "2026-12-13T12:00"), /lundi au vendredi/);
});

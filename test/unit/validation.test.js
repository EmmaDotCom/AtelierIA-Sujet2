// Teste les contrôles d'entrée (server/utils/validation.js) : valeurs valides, vides, de mauvais type, et cas limites.
import test from "node:test";
import assert from "node:assert/strict";
import { exigerIdentifiant, exigerTexte, exigerEmail, exigerDate, exigerChoix } from "../../server/utils/validation.js";
import { ErreurApi } from "../../server/utils/erreurs.js";

// Vérifie qu'un appel est refusé par une erreur de validation 400 (et pas par un plantage).
function refuse(fn) {
    assert.throws(fn, (e) => e instanceof ErreurApi && e.statut === 400 && e.code === "VALIDATION");
}

test("exigerIdentifiant : nombre ou texte positif accepté", () => {
    assert.equal(exigerIdentifiant(12, "id"), 12);
    assert.equal(exigerIdentifiant("12", "id"), 12);
});

test("exigerIdentifiant : zéro, négatif, décimal, texte, injection -> refusés", () => {
    for (const mauvais of [0, -1, 1.5, "abc", "", "1; drop table", "01", null, undefined]) {
        refuse(() => exigerIdentifiant(mauvais, "id"));
    }
});

test("exigerTexte : nettoie les espaces, refuse vide et trop long", () => {
    assert.equal(exigerTexte("  Salle A  ", "nom"), "Salle A");
    refuse(() => exigerTexte("   ", "nom"));
    refuse(() => exigerTexte(42, "nom"));
    refuse(() => exigerTexte("x".repeat(11), "nom", 10));
    assert.equal(exigerTexte("x".repeat(10), "nom", 10).length, 10, "pile à la limite : accepté");
});

test("exigerEmail : met en minuscules, refuse les formes invalides", () => {
    assert.equal(exigerEmail(" Emma@Ecole.FR "), "emma@ecole.fr");
    for (const mauvais of ["", "emma", "emma@", "@ecole.fr", "emma@ecole", "a b@ecole.fr", 5, `${"a".repeat(250)}@x.fr`]) {
        refuse(() => exigerEmail(mauvais));
    }
});

test("exigerDate : ISO avec fuseau accepté (Z ou décalage)", () => {
    assert.equal(exigerDate("2026-12-03T08:00:00Z", "debut").toISOString(), "2026-12-03T08:00:00.000Z");
    // 9 h à Paris en hiver = 8 h UTC.
    assert.equal(exigerDate("2026-12-03T09:00+01:00", "debut").toISOString(), "2026-12-03T08:00:00.000Z");
});

test("exigerDate : sans fuseau, date impossible ou mauvais type -> refusés", () => {
    // Sans fuseau : ambigu (heure locale de qui ?), donc refusé.
    refuse(() => exigerDate("2026-12-03T08:00:00", "debut"));
    refuse(() => exigerDate("2026-13-40T08:00:00Z", "debut"));
    // Piège JavaScript : sans contrôle, le 31 février deviendrait silencieusement le 3 mars.
    refuse(() => exigerDate("2026-02-31T08:00:00Z", "debut"));
    refuse(() => exigerDate("2026-02-29T08:00:00Z", "debut")); // 2026 n'est pas bissextile
    assert.equal(exigerDate("2028-02-29T08:00:00Z", "debut").getUTCDate(), 29, "2028 est bissextile");
    refuse(() => exigerDate("2026-12-03T25:00:00Z", "debut"));
    refuse(() => exigerDate("demain", "debut"));
    refuse(() => exigerDate(Date.now(), "debut"));
});

test("exigerChoix : valeur de la liste acceptée, autre refusée", () => {
    assert.equal(exigerChoix("salle", "type", ["salle", "materiel"]), "salle");
    refuse(() => exigerChoix("cuisine", "type", ["salle", "materiel"]));
    assert.throws(() => exigerChoix("salle", "type", []), TypeError);
});

test("nom de champ absent -> erreur de programmation (TypeError), pas une erreur utilisateur", () => {
    assert.throws(() => exigerIdentifiant(1, ""), TypeError);
});

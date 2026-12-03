// Teste la protection CSRF (server/utils/origine.js) : quelles requêtes passent selon méthode, origine et hôte.
import test from "node:test";
import assert from "node:assert/strict";
import { origineAutorisee } from "../../server/utils/origine.js";

const HOTE = "reservations.fr";

test("lecture (GET, HEAD, OPTIONS) : toujours acceptée, même d'une autre origine", () => {
    for (const methode of ["GET", "head", "OPTIONS"]) {
        assert.equal(origineAutorisee({ methode, origine: "https://malveillant.example", hote: HOTE }), true);
    }
});

test("modification depuis notre site : acceptée (port compris)", () => {
    assert.equal(origineAutorisee({ methode: "POST", origine: "https://reservations.fr", hote: HOTE }), true);
    assert.equal(origineAutorisee({ methode: "DELETE", origine: "http://127.0.0.1:3000", hote: "127.0.0.1:3000" }), true);
});

test("modification depuis une autre origine : refusée", () => {
    for (const methode of ["POST", "PATCH", "PUT", "DELETE"]) {
        assert.equal(origineAutorisee({ methode, origine: "https://malveillant.example", hote: HOTE }), false);
    }
    // Même nom mais autre port : autre origine.
    assert.equal(origineAutorisee({ methode: "POST", origine: "http://127.0.0.1:4000", hote: "127.0.0.1:3000" }), false);
    // Sous-domaine piège : « reservations.fr.malveillant.example » n'est pas notre hôte.
    assert.equal(origineAutorisee({ methode: "POST", origine: "https://reservations.fr.malveillant.example", hote: HOTE }), false);
});

test("origine « null » ou mal formée : refusée", () => {
    assert.equal(origineAutorisee({ methode: "POST", origine: "null", hote: HOTE }), false);
    assert.equal(origineAutorisee({ methode: "POST", origine: "pas une url", hote: HOTE }), false);
});

test("sans en-tête Origin (client non navigateur) : acceptée, la session sera vérifiée par la route", () => {
    assert.equal(origineAutorisee({ methode: "POST", origine: undefined, hote: HOTE }), true);
    assert.equal(origineAutorisee({ methode: "POST", origine: "", hote: HOTE }), true);
});

test("paramètres manquants : erreur explicite", () => {
    assert.throws(() => origineAutorisee({ methode: "", origine: "x", hote: HOTE }), TypeError);
    assert.throws(() => origineAutorisee({ methode: "POST", origine: "x", hote: "" }), TypeError);
});

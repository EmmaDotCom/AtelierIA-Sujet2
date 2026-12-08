// Teste les options des cookies de session (server/utils/cookies.js).
import test from "node:test";
import assert from "node:assert/strict";
import { estHoteLocal, optionsCookie, DUREE_RENOUVELLEMENT_S } from "../../server/utils/cookies.js";

test("estHoteLocal : localhost, 127.0.0.1 et [::1] (avec ou sans port) ; pas un vrai domaine", () => {
    for (const hote of ["localhost", "localhost:3000", "127.0.0.1:4123", "[::1]:3000"]) {
        assert.equal(estHoteLocal(hote), true, hote);
    }
    for (const hote of ["reservations.vercel.app", "localhost.pirate.example", "127.0.0.1.pirate.example"]) {
        assert.equal(estHoteLocal(hote), false, hote);
    }
    assert.throws(() => estHoteLocal(""), TypeError);
});

test("optionsCookie : toujours httpOnly et SameSite=Lax ; Secure partout sauf en local", () => {
    const prod = optionsCookie({ hote: "reservations.vercel.app", dureeSecondes: 3600 });
    assert.deepEqual(prod, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 3600 });
    assert.equal(optionsCookie({ hote: "localhost:3000", dureeSecondes: 3600 }).secure, false);
});

test("optionsCookie : chemin et durée du cookie de renouvellement (30 jours, /api)", () => {
    const o = optionsCookie({ hote: "site.fr", dureeSecondes: DUREE_RENOUVELLEMENT_S, chemin: "/api" });
    assert.equal(o.maxAge, 2_592_000);
    assert.equal(o.path, "/api");
});

test("optionsCookie : paramètres invalides -> erreur explicite", () => {
    assert.throws(() => optionsCookie({ hote: "site.fr", dureeSecondes: -1 }), TypeError);
    assert.throws(() => optionsCookie({ hote: "site.fr", dureeSecondes: 10, chemin: "api" }), TypeError);
});

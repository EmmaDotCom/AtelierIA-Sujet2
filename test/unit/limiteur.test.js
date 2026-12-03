// Teste la limite de tentatives (server/utils/limiteur.js) avec une horloge simulée : aucune attente réelle.
import test from "node:test";
import assert from "node:assert/strict";
import { creerLimiteur, exigerTentative } from "../../server/utils/limiteur.js";
import { ErreurApi } from "../../server/utils/erreurs.js";

// Horloge manipulable par le test : `horloge.t` est l'instant courant en millisecondes.
function creerHorloge() {
    const horloge = { t: 0 };
    return { horloge, maintenant: () => horloge.t };
}

test("dernière tentative permise acceptée, la suivante refusée", () => {
    const { maintenant } = creerHorloge();
    const limiteur = creerLimiteur({ maxTentatives: 3, fenetreMs: 1000, maintenant });
    assert.equal(limiteur.tenter("a").restant, 2);
    limiteur.tenter("a");
    assert.equal(limiteur.tenter("a").autorise, true, "3e tentative : encore permise");
    const refus = limiteur.tenter("a");
    assert.equal(refus.autorise, false, "4e tentative : refusée");
    assert.equal(refus.reessayerDansMs, 1000);
});

test("les clés sont indépendantes", () => {
    const { maintenant } = creerHorloge();
    const limiteur = creerLimiteur({ maxTentatives: 1, fenetreMs: 1000, maintenant });
    limiteur.tenter("a");
    assert.equal(limiteur.tenter("b").autorise, true);
});

test("remise à zéro pile à la fin de la fenêtre (bord inclus)", () => {
    const { horloge, maintenant } = creerHorloge();
    const limiteur = creerLimiteur({ maxTentatives: 1, fenetreMs: 1000, maintenant });
    limiteur.tenter("a");
    horloge.t = 999;
    assert.equal(limiteur.tenter("a").autorise, false, "1 ms avant la fin : encore bloqué");
    horloge.t = 1000;
    assert.equal(limiteur.tenter("a").autorise, true, "à 1000 ms : nouvelle fenêtre");
});

test("mémoire bornée : jamais plus de maxCles clés suivies", () => {
    const { maintenant } = creerHorloge();
    const limiteur = creerLimiteur({ maxTentatives: 1, fenetreMs: 1000, maxCles: 3, maintenant });
    for (const cle of ["a", "b", "c", "d", "e"]) {
        limiteur.tenter(cle);
    }
    assert.equal(limiteur.taille(), 3);
});

test("mémoire pleine : les fenêtres expirées sont retirées en premier", () => {
    const { horloge, maintenant } = creerHorloge();
    const limiteur = creerLimiteur({ maxTentatives: 1, fenetreMs: 1000, maxCles: 2, maintenant });
    limiteur.tenter("a");
    limiteur.tenter("b");
    horloge.t = 2000;
    limiteur.tenter("c");
    assert.equal(limiteur.taille(), 1, "a et b expirées sont retirées, il ne reste que c");
});

test("exigerTentative : lève une ErreurApi 429 au-delà de la limite", () => {
    const { maintenant } = creerHorloge();
    const limiteur = creerLimiteur({ maxTentatives: 1, fenetreMs: 60000, maintenant });
    exigerTentative(limiteur, "connexion:1.2.3.4");
    assert.throws(
        () => exigerTentative(limiteur, "connexion:1.2.3.4"),
        (e) => e instanceof ErreurApi && e.statut === 429 && e.message.includes("60 s")
    );
});

test("paramètres invalides : erreur explicite", () => {
    assert.throws(() => creerLimiteur({ maxTentatives: 0, fenetreMs: 1000 }), TypeError);
    assert.throws(() => creerLimiteur({ maxTentatives: 1, fenetreMs: -1 }), TypeError);
    assert.throws(() => creerLimiteur({ maxTentatives: 1, fenetreMs: 1000 }).tenter(""), TypeError);
    assert.throws(() => exigerTentative(null, "a"), TypeError);
});

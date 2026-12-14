// Tests des adaptateurs API -> affichage (app/utils/adaptateurs.js) : heure de Paris, changement d'heure, formes des réservations,
// créneaux anonymes, action de l'historique, fusion du planning. Fonctions pures : aucun réseau.
import test from "node:test";
import assert from "node:assert/strict";
import { actionDe, annulable, fusionnerPlanning, parisVersIso, partiesParis, texteParis, versHistorique, versOccupation, versReservation, versRessource } from "../../app/utils/adaptateurs.js";

test("partiesParis : hiver UTC+1, été UTC+2", () => {
    assert.deepEqual(partiesParis("2026-12-10T07:00:00Z"), { date: "2026-12-10", heure: 8, minutes: 0 });
    assert.deepEqual(partiesParis("2026-07-01T06:00:00Z"), { date: "2026-07-01", heure: 8, minutes: 0 });
});

test("partiesParis : minuit à Paris vaut heure 0 (et non 24), et le jour change", () => {
    assert.deepEqual(partiesParis("2026-12-10T23:00:00Z"), { date: "2026-12-11", heure: 0, minutes: 0 });
});

test("partiesParis : un instant invalide est refusé", () => {
    assert.throws(() => partiesParis("pas une date"), TypeError);
});

test("texteParis : format AAAA-MM-JJTHH:MM attendu par creneaux.js", () => {
    assert.equal(texteParis("2026-12-10T07:05:00Z"), "2026-12-10T08:05");
});

test("parisVersIso : 8 h à Paris en hiver = 07:00 UTC, en été = 06:00 UTC", () => {
    assert.equal(parisVersIso("2026-12-10", 8), "2026-12-10T07:00:00.000Z");
    assert.equal(parisVersIso("2026-07-01", 8), "2026-07-01T06:00:00.000Z");
});

test("parisVersIso : le jour du changement d'heure de printemps (29 mars 2026), 8 h est en heure d'été", () => {
    assert.equal(parisVersIso("2026-03-29", 8), "2026-03-29T06:00:00.000Z");
    assert.equal(parisVersIso("2026-03-28", 8), "2026-03-28T07:00:00.000Z"); // la veille : encore l'heure d'hiver
});

test("parisVersIso : aller-retour avec partiesParis pour chaque heure ouvrée, hiver et été", () => {
    for (const jour of ["2026-12-10", "2026-07-01", "2026-10-25", "2026-03-29"]) {
        for (let heure = 8; heure <= 18; heure++) {
            const { date, heure: relue } = partiesParis(parisVersIso(jour, heure));
            assert.equal(date, jour);
            assert.equal(relue, heure);
        }
    }
});

test("parisVersIso : entrées invalides refusées", () => {
    assert.throws(() => parisVersIso("2026-12-10", 24), TypeError);
    assert.throws(() => parisVersIso("2026-12-10", 8.5), TypeError);
    assert.throws(() => parisVersIso("2026-13-45", 8), RangeError);
});

test("annulable : au moins 24 h avant le début (exactement 24 h : permis)", () => {
    const maintenant = new Date("2026-12-09T08:00:00Z");
    assert.equal(annulable("2026-12-10T08:00:00Z", maintenant), true);
    assert.equal(annulable("2026-12-10T07:59:00Z", maintenant), false);
});

const brute = {
    id: 7, ressource_id: 3, utilisateur_id: "u1", debut: "2026-12-10T07:00:00+00:00", fin: "2026-12-10T09:00:00+00:00", statut: "validee",
    ressource: { nom: "Salle A101", type: "salle" }, demandeur: { nom: "Camille", role: "etudiant" }
};

test("versReservation : jour et heures de Paris, noms, annulation possible", () => {
    const r = versReservation(brute, new Date("2026-12-09T07:00:00Z"));
    assert.equal(r.date, "2026-12-10");
    assert.equal(r.debut, 8);
    assert.equal(r.fin, 10);
    assert.equal(r.horaire, "8 h - 10 h");
    assert.equal(r.ressource, "Salle A101");
    assert.equal(r.demandeur, "Camille");
    assert.equal(r.annulable, true);
});

test("versReservation : une réservation annulée ou refusée n'est jamais annulable ; fin à minuit = 24", () => {
    assert.equal(versReservation({ ...brute, statut: "annulee" }, new Date("2026-12-01T00:00:00Z")).annulable, false);
    assert.equal(versReservation({ ...brute, fin: "2026-12-10T23:00:00Z" }, new Date()).fin, 24);
});

test("versReservation : une réponse inventée est refusée", () => {
    assert.throws(() => versReservation({}), TypeError);
    assert.throws(() => versReservation(null), TypeError);
});

test("versRessource : champs de l'API traduits (salle de TP, validation requise)", () => {
    const r = versRessource({ id: 4, nom: "Salle TP", type: "salle", salle_tp: true, validation_requise: true, reservable: false });
    assert.deepEqual(r, { id: 4, nom: "Salle TP", type: "salle", tp: true, validation: true, reservable: false, active: true });
    assert.throws(() => versRessource({ nom: "sans id" }), TypeError);
});

test("versOccupation : créneaux anonymes (« Occupé »), jamais d'identité", () => {
    const [c] = versOccupation(3, [{ debut: "2026-12-10T07:00:00Z", fin: "2026-12-10T09:00:00Z", statut: "validee" }]);
    assert.equal(c.titre, "Occupé");
    assert.equal(c.utilisateurId, null);
    assert.equal(c.jour, 3); // jeudi
    assert.equal(c.debut, 8);
    assert.equal(c.fin, 10);
    assert.throws(() => versOccupation("3", []), TypeError);
});

test("actionDe : création, validation, refus, annulation", () => {
    assert.equal(actionDe({ ancien_statut: null, nouveau_statut: "demandee" }), "demande");
    assert.equal(actionDe({ ancien_statut: null, nouveau_statut: "validee" }), "demande");
    assert.equal(actionDe({ ancien_statut: "demandee", nouveau_statut: "validee" }), "validation");
    assert.equal(actionDe({ ancien_statut: "demandee", nouveau_statut: "refusee" }), "refus");
    assert.equal(actionDe({ ancien_statut: "validee", nouveau_statut: "annulee" }), "annulation");
    assert.throws(() => actionDe({}), TypeError);
});

test("versHistorique : date de Paris, libellé, acteur et motif", () => {
    const h = versHistorique({ id: 1, reservation_id: 7, ancien_statut: "demandee", nouveau_statut: "refusee", acteur_role: "gestionnaire", motif: "Salle fermée", horodatage: "2026-12-10T09:30:00Z", acteur: { nom: "Sophie" } });
    assert.equal(h.quand, "2026-12-10 10:30");
    assert.equal(h.libelleAction, "Refus");
    assert.equal(h.acteurNom, "Sophie");
    assert.equal(h.motif, "Salle fermée");
});

test("fusionnerPlanning : mon créneau n'apparaît pas aussi en « Occupé »", () => {
    const miennes = [versReservation(brute, new Date())];
    const occupations = [
        ...versOccupation(3, [{ debut: "2026-12-10T07:00:00Z", fin: "2026-12-10T09:00:00Z" }]), // le mien
        ...versOccupation(3, [{ debut: "2026-12-10T10:00:00Z", fin: "2026-12-10T11:00:00Z" }]) // un autre
    ];
    const creneaux = fusionnerPlanning(occupations, miennes);
    assert.equal(creneaux.length, 2);
    assert.equal(creneaux.filter((c) => c.titre === "Occupé").length, 1);
    assert.equal(creneaux.filter((c) => c.titre === "Salle A101").length, 1);
    assert.throws(() => fusionnerPlanning(null, []), TypeError);
});

test("fusionnerPlanning : ma réservation annulée libère le créneau anonyme d'un autre au même horaire", () => {
    const annulee = versReservation({ ...brute, statut: "annulee" }, new Date());
    const occupations = versOccupation(3, [{ debut: "2026-12-10T07:00:00Z", fin: "2026-12-10T09:00:00Z" }]);
    assert.equal(fusionnerPlanning(occupations, [annulee]).filter((c) => c.titre === "Occupé").length, 1);
});

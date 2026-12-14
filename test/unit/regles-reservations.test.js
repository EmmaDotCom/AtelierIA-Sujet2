// Tests des règles de réservation côté serveur (server/utils/regles/reservations.js), sans base ni réseau.
// Couvre les cas limites de l'énoncé : durée nulle ou négative, minuit, changement d'heure, 24 h pile, quota, TP, droits.
"use strict";

import test from "node:test";
import assert from "node:assert/strict";
import {
    annulationPossible, fenetreSemaine, heureParis, statutInitial, verifierAction, verifierCreneau, verifierQuota,
    verifierRessourceReservable
} from "../../server/utils/regles/reservations.js";

const d = (iso) => new Date(iso);
// Vérifie qu'une fonction lève une ErreurApi avec ce code.
const refuse = (fonction, code) => assert.throws(fonction, (e) => e.name === "ErreurApi" && e.code === code);

test("heureParis : hiver UTC+1, été UTC+2", () => {
    assert.deepEqual(heureParis(d("2026-12-14T07:00:00Z")), { jour: 1, date: "2026-12-14", minutes: 480 });
    assert.deepEqual(heureParis(d("2026-07-06T06:00:00Z")), { jour: 1, date: "2026-07-06", minutes: 480 });
});

test("créneau : 8 h-10 h un lundi accepté, hiver comme été (heure de Paris)", () => {
    verifierCreneau(d("2026-12-14T07:00:00Z"), d("2026-12-14T09:00:00Z"));
    verifierCreneau(d("2026-07-06T06:00:00Z"), d("2026-07-06T08:00:00Z"));
});

test("créneau : durée nulle -> CRENEAU_INVALIDE, durée négative -> CRENEAU_INVALIDE", () => {
    refuse(() => verifierCreneau(d("2026-12-14T09:00:00Z"), d("2026-12-14T09:00:00Z")), "CRENEAU_INVALIDE");
    refuse(() => verifierCreneau(d("2026-12-14T10:00:00Z"), d("2026-12-14T09:00:00Z")), "CRENEAU_INVALIDE");
});

test("créneau : avant 8 h, après 18 h, week-end -> HORS_HORAIRES ; 17 h-18 h accepté (fin pile)", () => {
    refuse(() => verifierCreneau(d("2026-12-14T06:00:00Z"), d("2026-12-14T08:00:00Z")), "HORS_HORAIRES"); // 7 h Paris
    refuse(() => verifierCreneau(d("2026-12-14T16:00:00Z"), d("2026-12-14T18:00:00Z")), "HORS_HORAIRES"); // fin 19 h Paris
    refuse(() => verifierCreneau(d("2026-12-12T09:00:00Z"), d("2026-12-12T10:00:00Z")), "HORS_HORAIRES"); // samedi
    refuse(() => verifierCreneau(d("2026-12-13T09:00:00Z"), d("2026-12-13T10:00:00Z")), "HORS_HORAIRES"); // dimanche
    verifierCreneau(d("2026-12-14T16:00:00Z"), d("2026-12-14T17:00:00Z")); // 17 h-18 h Paris
});

test("créneau : à cheval sur minuit refusé (horaires), et la même heure UTC n'est pas la même heure Paris", () => {
    refuse(() => verifierCreneau(d("2026-12-14T22:00:00Z"), d("2026-12-15T01:00:00Z")), "HORS_HORAIRES");
    // 07:00Z = 8 h Paris en hiver (accepté) mais 9 h en été ; 06:00Z = 8 h en été et 7 h en hiver (refusé).
    refuse(() => verifierCreneau(d("2026-12-14T06:00:00Z"), d("2026-12-14T07:00:00Z")), "HORS_HORAIRES");
});

test("créneau : l'heure pile est exigée (8 h 30 et 1 h 30 refusés)", () => {
    refuse(() => verifierCreneau(d("2026-12-14T07:30:00Z"), d("2026-12-14T08:30:00Z")), "CRENEAU_INVALIDE");
    refuse(() => verifierCreneau(d("2026-12-14T07:00:00Z"), d("2026-12-14T08:30:00Z")), "CRENEAU_INVALIDE");
});

test("créneau : argument qui n'est pas une Date -> TypeError (erreur de programmation)", () => {
    assert.throws(() => verifierCreneau("2026-12-14", d("2026-12-14T09:00:00Z")), TypeError);
});

test("changement d'heure : la semaine du 29 mars 2026 dure 167 h, celle du 25 octobre 2026 dure 169 h", () => {
    const printemps = fenetreSemaine("2026-03-25");
    assert.equal(printemps.lundi, "2026-03-23");
    assert.equal(printemps.depuis.toISOString(), "2026-03-22T23:00:00.000Z");
    assert.equal(printemps.jusqua.toISOString(), "2026-03-29T22:00:00.000Z");
    assert.equal((printemps.jusqua - printemps.depuis) / 3_600_000, 167);
    const automne = fenetreSemaine("2026-10-22");
    assert.equal((automne.jusqua - automne.depuis) / 3_600_000, 169);
});

test("changement d'heure : 8 h Paris le lundi suivant le passage à l'heure d'été est bien 06:00Z", () => {
    verifierCreneau(d("2026-03-30T06:00:00Z"), d("2026-03-30T07:00:00Z"));
    refuse(() => verifierCreneau(d("2026-03-30T05:00:00Z"), d("2026-03-30T06:00:00Z")), "HORS_HORAIRES");
});

test("fenetreSemaine : un dimanche appartient à la semaine qui le précède ; date impossible ou mal formée -> VALIDATION", () => {
    assert.equal(fenetreSemaine("2026-12-13").lundi, "2026-12-07");
    assert.equal(fenetreSemaine("2026-12-14").lundi, "2026-12-14");
    refuse(() => fenetreSemaine("2026-02-30"), "VALIDATION");
    refuse(() => fenetreSemaine("14/12/2026"), "VALIDATION");
    refuse(() => fenetreSemaine(undefined), "VALIDATION");
});

test("annulation : exactement 24 h avant -> permise ; 1 ms de moins -> refusée", () => {
    const debut = d("2026-12-15T09:00:00.000Z");
    assert.equal(annulationPossible(debut, d("2026-12-14T09:00:00.000Z")), true);
    assert.equal(annulationPossible(debut, d("2026-12-14T09:00:00.001Z")), false);
    assert.equal(annulationPossible(debut, d("2026-12-10T09:00:00.000Z")), true);
});

test("quota : étudiant 2 (1 active OK, 2 actives refusé), enseignant 5 ; annuler libère une place", () => {
    verifierQuota(1, 2);
    refuse(() => verifierQuota(2, 2), "QUOTA_ATTEINT");
    verifierQuota(4, 5);
    refuse(() => verifierQuota(5, 5), "QUOTA_ATTEINT");
    verifierQuota(1, 2); // après une annulation, 2 -> 1 : de nouveau permis
    assert.throws(() => verifierQuota(-1, 2), TypeError);
});

test("ressource : salle de TP refusée sans reserver_salle_tp, acceptée avec ; inactive refusée", () => {
    const tp = { nom: "Salle TP 1", salle_tp: true, active: true };
    refuse(() => verifierRessourceReservable(tp, ["reserver"]), "SALLE_TP_INTERDITE");
    verifierRessourceReservable(tp, ["reserver", "reserver_salle_tp"]);
    verifierRessourceReservable({ nom: "Salle A", salle_tp: false, active: true }, ["reserver"]);
    refuse(() => verifierRessourceReservable({ nom: "Vieille salle", salle_tp: false, active: false }, ["reserver"]), "RESSOURCE_INACTIVE");
});

test("statut initial : « validee » sans validation requise, « demandee » avec", () => {
    assert.equal(statutInitial({ validation_requise: false }), "validee");
    assert.equal(statutInitial({ validation_requise: true }), "demandee");
    assert.throws(() => statutInitial({}), TypeError);
});

const maintenant = d("2026-12-10T09:00:00Z");
const reservation = { statut: "validee", utilisateur_id: "u1", debut: "2026-12-14T09:00:00Z" };
const etudiant = { id: "u1", permissions: ["reserver"] };
const autre = { id: "u2", permissions: ["reserver"] };
const gestionnaire = { id: "g1", permissions: ["reserver", "valider_reservation"] };

test("action annuler : propriétaire OK ; autre étudiant 403 ; gestionnaire OK ; moins de 24 h -> ANNULATION_TARDIVE", () => {
    assert.equal(verifierAction("annuler", reservation, etudiant, maintenant), "annulee");
    refuse(() => verifierAction("annuler", reservation, autre, maintenant), "PERMISSION_MANQUANTE");
    assert.equal(verifierAction("annuler", reservation, gestionnaire, maintenant), "annulee");
    refuse(() => verifierAction("annuler", { ...reservation, debut: "2026-12-11T08:00:00Z" }, etudiant, maintenant), "ANNULATION_TARDIVE");
});

test("action annuler : une réservation refusée ou déjà annulée ne s'annule plus", () => {
    refuse(() => verifierAction("annuler", { ...reservation, statut: "refusee" }, etudiant, maintenant), "TRANSITION_INTERDITE");
    refuse(() => verifierAction("annuler", { ...reservation, statut: "annulee" }, etudiant, maintenant), "TRANSITION_INTERDITE");
});

test("actions valider et refuser : seulement par un valideur, seulement depuis « demandee »", () => {
    const demande = { ...reservation, statut: "demandee" };
    assert.equal(verifierAction("valider", demande, gestionnaire, maintenant), "validee");
    assert.equal(verifierAction("refuser", demande, gestionnaire, maintenant), "refusee");
    refuse(() => verifierAction("valider", demande, etudiant, maintenant), "PERMISSION_MANQUANTE");
    refuse(() => verifierAction("valider", reservation, gestionnaire, maintenant), "TRANSITION_INTERDITE");
    refuse(() => verifierAction("supprimer", demande, gestionnaire, maintenant), "VALIDATION");
});

test("changement de rôle : les permissions de l'acteur lues à l'instant décident (étudiant promu gestionnaire peut valider)", () => {
    const demande = { ...reservation, statut: "demandee" };
    refuse(() => verifierAction("valider", demande, { id: "u1", permissions: ["reserver"] }, maintenant), "PERMISSION_MANQUANTE");
    assert.equal(verifierAction("valider", demande, { id: "u1", permissions: ["reserver", "valider_reservation"] }, maintenant), "validee");
});

// Tests de la vérification d'une demande (app/utils/reservations.js) : chevauchement, quota, salle de TP, validation auto ou manuelle.
import test from "node:test";
import assert from "node:assert/strict";
import { evaluerDemande, quotaUtilise, trouverConflit } from "../../app/utils/reservations.js";
import { creneauxDeLaSemaine, contexteDemande, UTILISATEUR_PAR_ROLE } from "../../app/utils/donnees-maquette.js";

const camille = UTILISATEUR_PAR_ROLE.etudiant; // 1 réservation active sur un quota de 2
const marc = UTILISATEUR_PAR_ROLE.enseignant;
const demande = (ressourceId, debut, fin) => ({ ressourceId, debut, fin });

test("demande valide sur une ressource sans validation -> validée tout de suite", () => {
    const r = evaluerDemande(demande(1, "2026-12-14T08:00", "2026-12-14T10:00"), contexteDemande("etudiant", camille.id));
    assert.deepEqual(r.erreurs, {});
    assert.equal(r.statut, "validee");
});

test("ressource avec validation -> statut « demandée »", () => {
    const r = evaluerDemande(demande(6, "2026-12-14T08:00", "2026-12-14T10:00"), contexteDemande("etudiant", camille.id));
    assert.equal(r.statut, "demandee");
});

test("chevauchement : 9-11 sur Salle A déjà prise 8-10 le 11 déc. -> refusé avec le créneau en conflit", () => {
    const r = evaluerDemande(demande(1, "2026-12-11T09:00", "2026-12-11T11:00"), contexteDemande("etudiant", camille.id));
    assert.equal(r.statut, null);
    assert.match(r.erreurs.debut, /Salle A est déjà réservée de 8 h à 10 h/);
});

test("fin 10 h / début 10 h : pas de chevauchement", () => {
    const r = evaluerDemande(demande(1, "2026-12-11T10:00", "2026-12-11T12:00"), contexteDemande("etudiant", camille.id));
    assert.deepEqual(r.erreurs, {});
});

test("une réservation annulée ne bloque plus le créneau", () => {
    const r = evaluerDemande(demande(5, "2026-12-11T09:00", "2026-12-11T11:00"), contexteDemande("etudiant", camille.id));
    assert.deepEqual(r.erreurs, {}, "la 125 est annulée");
    assert.equal(trouverConflit(demande(5, "2026-12-11T09:00", "2026-12-11T11:00"), 5, contexteDemande("etudiant", 1).reservations), undefined);
});

test("durée nulle ou négative -> erreur sur la fin ; passage de minuit refusé par les horaires (validerCreneau l'accepte, voir creneaux.test.js)", () => {
    const c = contexteDemande("etudiant", camille.id);
    assert.match(evaluerDemande(demande(1, "2026-12-14T08:00", "2026-12-14T08:00"), c).erreurs.fin, /nulle/);
    assert.match(evaluerDemande(demande(1, "2026-12-14T10:00", "2026-12-14T08:00"), c).erreurs.fin, /après le début/);
    assert.match(evaluerDemande(demande(1, "2026-12-14T23:00", "2026-12-15T01:00"), c).erreurs.fin, /entre 8 h et 19 h/);
});

test("salle de TP : refusée à l'étudiant, acceptée à l'enseignant", () => {
    assert.match(evaluerDemande(demande(3, "2026-12-14T08:00", "2026-12-14T10:00"), contexteDemande("etudiant", camille.id)).erreurs.ressource, /enseignants/);
    assert.equal(evaluerDemande(demande(3, "2026-12-14T08:00", "2026-12-14T10:00"), contexteDemande("enseignant", marc.id)).statut, "validee");
});

test("ressource inactive ou inconnue -> refusée", () => {
    const c = contexteDemande("etudiant", camille.id);
    assert.ok(evaluerDemande(demande(7, "2026-12-14T08:00", "2026-12-14T10:00"), c).erreurs.ressource);
    assert.ok(evaluerDemande(demande(99, "2026-12-14T08:00", "2026-12-14T10:00"), c).erreurs.ressource);
});

test("quota atteint : la 3e demande d'un étudiant est refusée (quota de 2), message explicite", () => {
    const c = contexteDemande("etudiant", camille.id);
    c.reservations = [...c.reservations, { id: 900, ressourceId: 2, utilisateurId: camille.id, date: "2026-12-15", debut: 8, fin: 9, statut: "demandee" }];
    assert.equal(quotaUtilise(c.reservations, camille.id, c.maintenant), 2);
    const r = evaluerDemande(demande(1, "2026-12-14T08:00", "2026-12-14T10:00"), c);
    assert.match(r.erreurs.quota, /Quota atteint \(2 \/ 2\)/);
    assert.equal(r.statut, null);
});

test("quota : annuler une réservation libère une place ; une réservation terminée ne compte plus", () => {
    const c = contexteDemande("etudiant", camille.id);
    const avec = [...c.reservations, { id: 901, ressourceId: 2, utilisateurId: camille.id, date: "2026-12-15", debut: 8, fin: 9, statut: "demandee" }];
    assert.equal(quotaUtilise(avec, camille.id, c.maintenant), 2);
    assert.equal(quotaUtilise(avec.map((r) => (r.id === 901 ? { ...r, statut: "annulee" } : r)), camille.id, c.maintenant), 1);
    assert.equal(quotaUtilise(c.reservations, camille.id, "2026-12-30T00:00"), 0, "toutes terminées");
});

test("rôle qui change : le quota suit le nouveau rôle", () => {
    const c = contexteDemande("enseignant", camille.id); // même utilisateur, devenu enseignant : quota 5
    assert.equal(evaluerDemande(demande(1, "2026-12-14T08:00", "2026-12-14T10:00"), c).statut, "validee");
});

test("paramètres absents -> erreur explicite", () => {
    assert.throws(() => evaluerDemande(null, {}), TypeError);
});

test("planning : les créneaux des autres sont anonymes, les miens détaillés", () => {
    const creneaux = creneauxDeLaSemaine("2026-12-07", { utilisateurId: camille.id, anonymes: true });
    const mien = creneaux.find((c) => c.id === 124);
    assert.equal(mien.titre, "Salle A");
    assert.equal(mien.statut, "validee");
    const autre = creneaux.find((c) => c.id === 129);
    assert.equal(autre.titre, "Occupé");
    assert.equal(autre.statut, "annulee");
    assert.equal(creneaux.some((c) => c.id === 131), false, "la réservation annulée d'un autre n'apparaît pas");
    assert.equal(creneauxDeLaSemaine("2026-12-07", { avecDemandeur: true }).find((c) => c.id === 124).titre, "Salle A - Camille Martin");
});

test("evaluerDemande : un samedi ou un créneau après 19 h est refusé (horaires lundi-vendredi, 8 h-19 h)", () => {
    const samedi = evaluerDemande(demande(1, "2026-12-12T10:00", "2026-12-12T12:00"), contexteDemande("etudiant", camille.id));
    assert.equal(samedi.statut, null);
    assert.match(samedi.erreurs.fin, /lundi au vendredi/);
    const tard = evaluerDemande(demande(1, "2026-12-14T18:00", "2026-12-14T20:00"), contexteDemande("etudiant", camille.id));
    assert.match(tard.erreurs.fin, /entre 8 h et 19 h/);
});

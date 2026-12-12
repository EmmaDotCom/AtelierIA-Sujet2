// Cohérence des données factices de la maquette : si elles se contredisent, les écrans montrent des situations impossibles.
import test from "node:test";
import assert from "node:assert/strict";
import { RESERVATIONS, RESSOURCES, UTILISATEURS, HISTORIQUE, QUOTAS, quotaActuel, peutAnnuler, debutDe, UTILISATEUR_PAR_ROLE } from "../../app/utils/donnees-maquette.js";
import { chevauche } from "../../app/utils/creneaux.js";
import { LIBELLES_STATUT } from "../../app/utils/statuts.js";

const fin = (r) => `${r.date}T${String(r.fin).padStart(2, "0")}:00`;

test("aucune réservation active ne chevauche une autre de la même ressource", () => {
    const actives = RESERVATIONS.filter((r) => ["validee", "demandee"].includes(r.statut));
    for (const a of actives) {
        for (const b of actives.filter((x) => x.id > a.id && x.ressourceId === a.ressourceId)) {
            assert.equal(chevauche({ debut: debutDe(a), fin: fin(a) }, { debut: debutDe(b), fin: fin(b) }), false, `${a.id} et ${b.id} se chevauchent`);
        }
    }
});

test("références valides : ressources, utilisateurs, statuts, historique", () => {
    for (const r of RESERVATIONS) {
        assert.ok(RESSOURCES.some((x) => x.id === r.ressourceId), `ressource inconnue pour ${r.id}`);
        assert.ok(UTILISATEURS.some((u) => u.id === r.utilisateurId), `utilisateur inconnu pour ${r.id}`);
        assert.ok(Object.hasOwn(LIBELLES_STATUT, r.statut), `statut inconnu pour ${r.id}`);
        assert.ok(r.debut < r.fin, `durée invalide pour ${r.id}`);
    }
    for (const h of HISTORIQUE) {
        assert.ok(RESERVATIONS.some((r) => r.id === h.reservationId), `historique orphelin ${h.id}`);
    }
});

test("quota : l'étudiant connecté a une place libre, jamais plus que son quota", () => {
    const camille = UTILISATEUR_PAR_ROLE.etudiant;
    assert.equal(quotaActuel(camille.id), 1);
    for (const u of UTILISATEURS) {
        assert.ok(quotaActuel(u.id) <= QUOTAS[u.role], `${u.nom} dépasse son quota`);
    }
});

test("annulation : 127 commence dans moins de 24 h (refusée), 124 et 132 sont annulables, une annulée ne l'est plus", () => {
    const parId = (id) => RESERVATIONS.find((r) => r.id === id);
    assert.equal(peutAnnuler(parId(127)), false);
    assert.equal(peutAnnuler(parId(124)), true);
    assert.equal(peutAnnuler(parId(132)), true);
    assert.equal(peutAnnuler(parId(125)), false);
});

test("l'enseignant connecté a plus de réservations actives que le quota d'un étudiant (cas « rôle qui change »)", () => {
    const marc = UTILISATEUR_PAR_ROLE.enseignant;
    assert.ok(quotaActuel(marc.id) > QUOTAS.etudiant, "sert à montrer l'avertissement de la page des rôles");
    assert.ok(quotaActuel(marc.id) <= QUOTAS.enseignant);
});

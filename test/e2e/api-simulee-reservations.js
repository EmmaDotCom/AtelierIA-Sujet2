// Partie « ressources, réservations, historique » de l'API simulée des tests E2E (voir api-simulee.js, qui l'aiguille).
// Mêmes routes et mêmes formes de réponse que server/api/ressources, server/api/reservations et server/api/historique.get.js ;
// les règles ne sont pas réécrites : on réutilise celles de server/utils/regles/reservations.js (créneau, ressource, quota,
// transitions, 24 h, fenêtre de semaine). Seul le chevauchement est refait ici, car la vraie contrainte vit dans PostgreSQL.
// Les données reprennent celles de la maquette (ids 120 à 136, Salle A...) pour que les scénarios gardent leurs repères.
// Horloge : « maintenant » est FIGÉ au mercredi 9 décembre 2026, 09 h à Paris (le harness fige aussi l'horloge du navigateur).
// Décembre = heure d'hiver : Paris = UTC + 1 pour toutes les données de ce fichier.
// Les fonctions lèvent des ErreurApi (traduites en réponse HTTP par api-simulee.js) ; aucune dépendance à h3.
import { ErreurApi } from "../../server/utils/erreurs.js";
import { exigerPermission } from "../../server/utils/regles/roles.js";
import { fenetreSemaine, statutInitial, verifierAction, verifierCreneau, verifierQuota, verifierRessourceReservable } from "../../server/utils/regles/reservations.js";
import { validerCreationRessource, fusionnerRessource } from "../../server/utils/regles/ressources.js";
import { id as idPersonne, PERSONNES } from "./api-simulee-donnees.js";

// Instant simulé du serveur : mercredi 9 décembre 2026, 09 h à Paris = 08 h UTC.
export const MAINTENANT = new Date("2026-12-09T08:00:00Z");
const DECALAGE_PARIS_MS = 3_600_000; // décembre : UTC + 1
const ACTIFS = ["demandee", "validee"];

// Ressources de la maquette (la Caméra, inactive, n'est jamais renvoyée par l'API, comme la vraie route).
const RESSOURCES = [
    { id: 1, nom: "Salle A", type: "salle", salle_tp: false, validation_requise: false, active: true },
    { id: 2, nom: "Salle B", type: "salle", salle_tp: false, validation_requise: false, active: true },
    { id: 3, nom: "Labo TP 1", type: "salle", salle_tp: true, validation_requise: false, active: true },
    { id: 4, nom: "Labo TP 2", type: "salle", salle_tp: true, validation_requise: true, active: true },
    { id: 5, nom: "Projecteur", type: "materiel", salle_tp: false, validation_requise: false, active: true },
    { id: 6, nom: "Ordinateurs portables", type: "materiel", salle_tp: false, validation_requise: true, active: true },
    { id: 7, nom: "Caméra", type: "materiel", salle_tp: false, validation_requise: true, active: false }
];

// Instant UTC d'une heure « murale » de Paris en décembre : date « AAAA-MM-JJ », heure entière.
function instant(date, heure) {
    const [a, m, j] = date.split("-").map(Number);
    return new Date(Date.UTC(a, m - 1, j, heure) - DECALAGE_PARIS_MS);
}

// Réservations de départ : [id, ressource, personne (1 à 5), date, début, fin, statut]. Aucune ne chevauche une autre.
const DEPART = [
    [120, 2, 1, "2026-12-02", 8, 9, "refusee"], [124, 1, 1, "2026-12-11", 8, 10, "validee"], [125, 5, 1, "2026-12-11", 9, 11, "annulee"],
    [133, 2, 1, "2026-12-01", 8, 9, "validee"], [126, 3, 3, "2026-12-08", 14, 16, "validee"], [127, 4, 3, "2026-12-09", 14, 16, "demandee"],
    [128, 4, 5, "2026-12-11", 10, 12, "demandee"], [129, 1, 2, "2026-12-07", 8, 10, "validee"], [130, 1, 2, "2026-12-08", 10, 12, "validee"],
    [131, 2, 2, "2026-12-10", 16, 18, "annulee"], [134, 2, 3, "2026-12-10", 8, 10, "validee"], [135, 2, 3, "2026-12-10", 10, 12, "validee"],
    [136, 2, 3, "2026-12-11", 8, 10, "validee"], [132, 6, 2, "2026-12-11", 14, 16, "demandee"]
];
const RESERVATIONS = DEPART.map(([id, ressourceId, personne, date, debut, fin, statut]) => ({
    id, ressource_id: ressourceId, utilisateur_id: idPersonne(personne), debut: instant(date, debut).toISOString(), fin: instant(date, fin).toISOString(),
    statut, cree_le: instant("2026-12-01", 8).toISOString()
}));

// Historique de départ : [personne, rôle de l'acteur, date, heure, minutes, ancien statut, nouveau statut, réservation].
const TRANSITIONS = {
    demande: [null, "demandee"], validation: ["demandee", "validee"], refus: ["demandee", "refusee"], annulation: ["validee", "annulee"]
};
const DEPART_HISTORIQUE = [
    [1, "etudiant", "2026-12-02", 10, 2, "demande", 120], [4, "gestionnaire", "2026-12-02", 10, 40, "refus", 120],
    [1, "etudiant", "2026-12-04", 9, 15, "demande", 124], [1, "etudiant", "2026-12-04", 9, 15, "validation", 124],
    [1, "etudiant", "2026-12-04", 11, 0, "demande", 125], [1, "etudiant", "2026-12-05", 8, 30, "annulation", 125],
    [3, "enseignant", "2026-12-06", 16, 20, "demande", 127], [5, "enseignant", "2026-12-07", 8, 5, "demande", 128],
    [2, "etudiant", "2026-12-07", 8, 10, "demande", 132], [2, "etudiant", "2026-12-07", 14, 0, "annulation", 131]
];
const HISTORIQUE = DEPART_HISTORIQUE.map(([personne, role, date, h, min, action, reservationId], i) => ({
    id: i + 1, reservation_id: reservationId, ancien_statut: TRANSITIONS[action][0], nouveau_statut: TRANSITIONS[action][1],
    acteur_role: role, motif: null, horodatage: new Date(instant(date, h).getTime() + min * 60_000).toISOString(), acteur_id: idPersonne(personne)
}));

// Nom d'une personne à partir de son identifiant (les noms viennent de la liste simulée des personnes).
function personne(idProfil) {
    return PERSONNES.find((p) => p.id === idProfil);
}

// Nombre de réservations actives pas encore terminées d'une personne : base du quota (comme compterActives du serveur).
export function compterActivesSimule(idProfil) {
    return RESERVATIONS.filter((r) => r.utilisateur_id === idProfil && ACTIFS.includes(r.statut) && new Date(r.fin) > MAINTENANT).length;
}

// GET /api/ressources : ressources actives, avec « reservable » selon la permission de salle de TP.
export function listerRessourcesSimule(acteur) {
    return RESSOURCES.filter((r) => r.active).map((r) => ({ id: r.id, nom: r.nom, type: r.type, salle_tp: r.salle_tp, validation_requise: r.validation_requise, reservable: !r.salle_tp || acteur.permissions.includes("reserver_salle_tp") }));
}

// GET /api/ressources?toutes=1 : toutes les ressources, inactives comprises (permission gerer_ressources).
export function listerToutesSimule(acteur) {
    exigerPermission(acteur.permissions, "gerer_ressources");
    return RESSOURCES.map((r) => ({ id: r.id, nom: r.nom, type: r.type, salle_tp: r.salle_tp, validation_requise: r.validation_requise, active: r.active }));
}

// POST /api/ressources : création, mêmes règles que le serveur (validerCreationRessource).
export function creerRessourceSimule(acteur, corps) {
    exigerPermission(acteur.permissions, "gerer_ressources");
    const ressource = { id: Math.max(...RESSOURCES.map((r) => r.id)) + 1, ...validerCreationRessource(corps) };
    RESSOURCES.push(ressource);
    return ressource;
}

// PATCH /api/ressources/:id : modification partielle, mêmes règles que le serveur (fusionnerRessource).
export function modifierRessourceSimule(acteur, ressourceId, corps) {
    exigerPermission(acteur.permissions, "gerer_ressources");
    const existante = RESSOURCES.find((r) => r.id === ressourceId);
    if (!existante) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    Object.assign(existante, fusionnerRessource(existante, corps));
    return { ...existante };
}

// GET /api/ressources/:id/occupation?semaine= : créneaux actifs de la semaine, sans identité.
export function occupationSimule(ressourceId, semaine) {
    const ressource = RESSOURCES.find((r) => r.id === ressourceId && r.active);
    if (!ressource) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    const fenetre = fenetreSemaine(semaine ?? MAINTENANT.toISOString().slice(0, 10));
    const creneaux = RESERVATIONS.filter((r) => r.ressource_id === ressourceId && ACTIFS.includes(r.statut)
        && new Date(r.debut) < fenetre.jusqua && new Date(r.fin) > fenetre.depuis)
        .sort((a, b) => a.debut.localeCompare(b.debut)).map((r) => ({ debut: r.debut, fin: r.fin, statut: r.statut }));
    return { ressource: { id: ressource.id, nom: ressource.nom, type: ressource.type, salle_tp: ressource.salle_tp }, semaine: fenetre.lundi, creneaux };
}

// GET /api/reservations : les siennes, ou toutes pour un valideur ; la plus récente d'abord ; nom et rôle du demandeur inclus.
export function listerReservationsSimule(acteur) {
    const voitTout = acteur.permissions.includes("valider_reservation");
    return RESERVATIONS.filter((r) => voitTout || r.utilisateur_id === acteur.id)
        .sort((a, b) => b.debut.localeCompare(a.debut))
        .map((r) => ({
            ...r,
            ressource: { nom: RESSOURCES.find((x) => x.id === r.ressource_id).nom, type: RESSOURCES.find((x) => x.id === r.ressource_id).type },
            demandeur: { nom: personne(r.utilisateur_id).nom, role: personne(r.utilisateur_id).role }
        }));
}

// Ajoute une ligne d'historique (non modifiable : on n'ajoute jamais, on ne change jamais une ligne existante).
function journaliser(acteur, reservationId, ancien, nouveau, motif) {
    HISTORIQUE.push({
        id: HISTORIQUE.length + 1, reservation_id: reservationId, ancien_statut: ancien, nouveau_statut: nouveau,
        acteur_role: acteur.role.code, motif: motif ?? null, horodatage: MAINTENANT.toISOString(), acteur_id: acteur.id
    });
}

// Chevauchement sur la même ressource entre réservations actives, intervalle [début, fin[ : fin 10 h / début 10 h ne se chevauchent pas.
function chevauche(ressourceId, debut, fin) {
    return RESERVATIONS.some((r) => r.ressource_id === ressourceId && ACTIFS.includes(r.statut) && new Date(r.debut) < fin && new Date(r.fin) > debut);
}

// Lit une date ISO du corps ; 400 VALIDATION sinon.
function lireDate(valeur, nom) {
    const d = typeof valeur === "string" ? new Date(valeur) : null;
    if (!d || Number.isNaN(d.getTime())) {
        throw new ErreurApi(400, "VALIDATION", `${nom} doit être une date ISO valide.`);
    }
    return d;
}

// POST /api/reservations : mêmes contrôles et même ordre que la vraie route (créneau, ressource, quota, chevauchement).
export function creerSimule(acteur, corps) {
    exigerPermission(acteur.permissions, "reserver");
    if (!Number.isInteger(corps?.ressourceId)) {
        throw new ErreurApi(400, "VALIDATION", "ressourceId doit être un entier.");
    }
    const debut = lireDate(corps.debut, "debut");
    const fin = lireDate(corps.fin, "fin");
    verifierCreneau(debut, fin);
    const ressource = RESSOURCES.find((r) => r.id === corps.ressourceId);
    if (!ressource) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette ressource n'existe pas.");
    }
    verifierRessourceReservable(ressource, acteur.permissions);
    verifierQuota(compterActivesSimule(acteur.id), acteur.role.quota_actives);
    if (chevauche(ressource.id, debut, fin)) {
        throw new ErreurApi(409, "CRENEAU_PRIS", "Ce créneau est déjà pris pour cette ressource.");
    }
    const statut = statutInitial(ressource);
    const id = Math.max(...RESERVATIONS.map((r) => r.id)) + 1;
    RESERVATIONS.push({ id, ressource_id: ressource.id, utilisateur_id: acteur.id, debut: debut.toISOString(), fin: fin.toISOString(), statut, cree_le: MAINTENANT.toISOString() });
    journaliser(acteur, id, null, statut);
    return { id, statut };
}

// POST /api/reservations/:id/(valider|refuser|annuler) : règles réelles (verifierAction), puis changement et journal.
export function agirSimule(acteur, id, action, corps) {
    const reservation = RESERVATIONS.find((r) => r.id === id);
    if (!reservation || (reservation.utilisateur_id !== acteur.id && !acteur.permissions.includes("valider_reservation"))) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette réservation n'existe pas.");
    }
    const statut = verifierAction(action, reservation, acteur, MAINTENANT);
    const ancien = reservation.statut;
    reservation.statut = statut;
    journaliser(acteur, id, ancien, statut, typeof corps?.motif === "string" ? corps.motif : null);
    return { id, statut };
}

// Ligne d'historique telle que la renvoie l'API : l'acteur devient { nom }, l'identifiant interne disparaît.
function publier({ acteur_id: acteurId, ...ligne }) {
    return { ...ligne, acteur: { nom: personne(acteurId).nom } };
}

// GET /api/reservations/:id/historique : de la plus ancienne ligne à la plus récente ; 404 si ce n'est pas la sienne (sans droit).
export function historiqueReservationSimule(acteur, id) {
    const reservation = RESERVATIONS.find((r) => r.id === id);
    if (!reservation || (reservation.utilisateur_id !== acteur.id && !acteur.permissions.includes("voir_historique"))) {
        throw new ErreurApi(404, "INTROUVABLE", "Cette réservation n'existe pas.");
    }
    return HISTORIQUE.filter((h) => h.reservation_id === id).map((h) => { const { reservation_id: reservationId, ...reste } = h; return publier({ ...reste, reservationId }); });
}

// GET /api/historique : tout l'historique, du plus récent au plus ancien (permission voir_historique).
export function historiqueSimule(acteur) {
    exigerPermission(acteur.permissions, "voir_historique");
    return [...HISTORIQUE].sort((a, b) => b.horodatage.localeCompare(a.horodatage) || b.id - a.id).map(publier);
}

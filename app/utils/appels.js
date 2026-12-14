// Appels de l'interface vers notre API de réservations (/api/ressources, /api/reservations, /api/historique), auto-importé par Nuxt.
// Le navigateur ne parle qu'à notre API, jamais à Supabase. Chaque fonction renvoie des données déjà adaptées à l'affichage
// (voir adaptateurs.js) et laisse remonter l'erreur de l'API (la page affiche son message avec messageErreur).
// À appeler côté navigateur uniquement (onMounted) : les cookies de session sont envoyés automatiquement.
"use strict";

import { versHistorique, versOccupation, versReservation, versRessource } from "./adaptateurs.js";

// Vérifie qu'une réponse est bien un tableau : une réponse inattendue (panne, page d'erreur) ne doit pas passer pour « aucune donnée ».
function tableau(reponse, nom) {
    if (!Array.isArray(reponse)) {
        throw new TypeError(`réponse inattendue de l'API (${nom})`);
    }
    return reponse;
}

// Ressources réservables ou non, actives (GET /api/ressources).
export async function chargerRessources() {
    return tableau(await $fetch("/api/ressources"), "ressources").map(versRessource);
}

// Créneaux occupés d'une ressource pour la semaine commençant ce lundi (GET /api/ressources/:id/occupation), anonymes.
export async function chargerOccupation(ressourceId, lundi) {
    const reponse = await $fetch(`/api/ressources/${ressourceId}/occupation`, { query: { semaine: lundi } });
    return versOccupation(ressourceId, reponse.creneaux);
}

// Réservations de la personne connectée, ou de tout le monde pour un gestionnaire (GET /api/reservations).
export async function chargerReservations() {
    const maintenant = new Date();
    return tableau(await $fetch("/api/reservations"), "réservations").map((r) => versReservation(r, maintenant));
}

// Historique complet (GET /api/historique, gestionnaire) : plus récent d'abord.
export async function chargerHistorique() {
    return tableau(await $fetch("/api/historique"), "historique").map(versHistorique).sort((a, b) => b.id - a.id);
}

// Historique d'une réservation (GET /api/reservations/:id/historique) : chronologique.
export async function chargerHistoriqueReservation(id) {
    return tableau(await $fetch(`/api/reservations/${id}/historique`), "historique de la réservation").map(versHistorique);
}

// Crée une demande (POST /api/reservations) : `debut` et `fin` sont des instants ISO. Renvoie { id, statut } ; le statut dépend de la ressource.
export async function envoyerDemande({ ressourceId, debut, fin }) {
    if (!Number.isInteger(ressourceId) || typeof debut !== "string" || typeof fin !== "string") {
        throw new TypeError("ressourceId (entier), debut et fin (ISO) attendus");
    }
    return $fetch("/api/reservations", { method: "POST", body: { ressourceId, debut, fin } });
}

// Valide, refuse ou annule une réservation (POST /api/reservations/:id/:action). Le motif est facultatif (refus : exigé par l'interface).
export async function agirSurReservation(id, action, motif) {
    if (!["valider", "refuser", "annuler"].includes(action)) {
        throw new RangeError(`action inconnue : ${action}`);
    }
    return $fetch(`/api/reservations/${id}/${action}`, { method: "POST", body: motif ? { motif } : {} });
}

// Toutes les ressources, inactives comprises (GET /api/ressources?toutes=1, permission gerer_ressources) : écran de gestion.
export async function chargerToutesRessources() {
    return tableau(await $fetch("/api/ressources", { query: { toutes: 1 } }), "ressources").map(versRessource);
}

// Corps de l'API pour une ressource saisie dans le formulaire { nom, type, tp, validation, active }.
function corpsRessource(r) {
    if (!r || typeof r.nom !== "string" || typeof r.type !== "string") {
        throw new TypeError("ressource du formulaire invalide");
    }
    return { nom: r.nom, type: r.type, salleTp: Boolean(r.tp), validationRequise: Boolean(r.validation), active: Boolean(r.active) };
}

// Crée une ressource (POST /api/ressources). Une salle de TP doit être une salle : le serveur refuse sinon, le message est affiché.
export async function creerRessource(saisie) {
    return versRessource(await $fetch("/api/ressources", { method: "POST", body: corpsRessource(saisie) }));
}

// Modifie une ressource (PATCH /api/ressources/:id).
export async function modifierRessource(id, saisie) {
    if (!Number.isInteger(id)) {
        throw new TypeError("id de ressource entier attendu");
    }
    return versRessource(await $fetch(`/api/ressources/${id}`, { method: "PATCH", body: corpsRessource(saisie) }));
}

// Rôles avec leur quota (GET /api/roles, permission gerer_roles) : { code, libelle, couleur, quota_actives }.
export async function chargerRoles() {
    return tableau(await $fetch("/api/roles"), "rôles");
}

// Change le quota d'un rôle (PATCH /api/roles/:code) ; les réservations déjà actives sont conservées.
export async function changerQuota(code, quota) {
    if (typeof code !== "string" || !Number.isInteger(quota)) {
        throw new TypeError("code de rôle et quota entier attendus");
    }
    return $fetch(`/api/roles/${code}`, { method: "PATCH", body: { quota } });
}

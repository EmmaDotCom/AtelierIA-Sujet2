// Accès aux données des ressources, réservations et historique (tickets T-17, T-18, T-19, T-08).
// Seule couche qui parle à Supabase pour ces données, avec la clé secrète (serveur uniquement).
// Les écritures passent par les fonctions SQL creer_reservation et changer_statut_reservation (quota, chevauchement et
// historique dans une seule transaction). Toute erreur Supabase est traduite en ErreurApi (jamais le message brut).
// Testé par test/db/reservations.test.js (base de test) et de bout en bout par l'API.
"use strict";

import { createAdminClient } from "../supabase.js";
import { traduireErreurBase } from "../erreurs.js";

// Lève l'erreur traduite si un résultat Supabase en contient une, sinon renvoie ses données (règle NASA n°7).
function verifier(resultat) {
    if (resultat.error) {
        throw traduireErreurBase(resultat.error);
    }
    return resultat.data;
}

// Ressources actives (salles et matériel), filtrables par type ("salle" ou "materiel"), triées par nom.
export async function listerRessources(type) {
    if (type !== undefined && type !== "salle" && type !== "materiel") {
        throw new TypeError("type doit être « salle » ou « materiel »");
    }
    let requete = createAdminClient().from("ressources")
        .select("id, nom, type, salle_tp, validation_requise").eq("active", true).order("nom");
    if (type) {
        requete = requete.eq("type", type);
    }
    return verifier(await requete);
}

// Une ressource (active ou non), ou null si elle n'existe pas.
export async function chargerRessource(id) {
    if (!Number.isInteger(id) || id < 1) {
        throw new TypeError("id de ressource entier positif attendu");
    }
    const ligne = verifier(await createAdminClient().from("ressources")
        .select("id, nom, type, salle_tp, validation_requise, active").eq("id", id).maybeSingle());
    return ligne ?? null;
}

// Créneaux occupés d'une ressource entre deux instants : début, fin, statut, JAMAIS l'identité de la personne (T-18).
export async function listerOccupation(ressourceId, depuis, jusqua) {
    if (!Number.isInteger(ressourceId) || !(depuis instanceof Date) || !(jusqua instanceof Date)) {
        throw new TypeError("ressourceId (entier), depuis et jusqua (Date) attendus");
    }
    return verifier(await createAdminClient().from("reservations")
        .select("debut, fin, statut").eq("ressource_id", ressourceId).in("statut", ["demandee", "validee"])
        .lt("debut", jusqua.toISOString()).gt("fin", depuis.toISOString()).order("debut"));
}

// Nombre de réservations actives (demandées ou validées) PAS ENCORE terminées : base du quota, comme creer_reservation.
export async function compterActives(utilisateurId, maintenant = new Date()) {
    if (typeof utilisateurId !== "string" || utilisateurId === "") {
        throw new TypeError("id de profil obligatoire");
    }
    const { count, error } = await createAdminClient().from("reservations")
        .select("id", { count: "exact", head: true })
        .eq("utilisateur_id", utilisateurId).in("statut", ["demandee", "validee"]).gt("fin", maintenant.toISOString());
    if (error) {
        throw traduireErreurBase(error);
    }
    return count ?? 0;
}

// Crée une réservation par la fonction SQL ; retourne l'identifiant créé.
export async function creerReservation({ utilisateurId, ressourceId, debut, fin }) {
    if (typeof utilisateurId !== "string" || !Number.isInteger(ressourceId) || !(debut instanceof Date) || !(fin instanceof Date)) {
        throw new TypeError("utilisateurId, ressourceId (entier), debut et fin (Date) attendus");
    }
    return verifier(await createAdminClient().rpc("creer_reservation", {
        p_utilisateur: utilisateurId, p_ressource: ressourceId, p_debut: debut.toISOString(), p_fin: fin.toISOString()
    }));
}

// Une réservation avec sa ressource, ou null. Sert à contrôler les droits avant de décider.
export async function chargerReservation(id) {
    if (!Number.isInteger(id) || id < 1) {
        throw new TypeError("id de réservation entier positif attendu");
    }
    const ligne = verifier(await createAdminClient().from("reservations")
        .select("id, ressource_id, utilisateur_id, debut, fin, statut, ressource:ressources(nom)").eq("id", id).maybeSingle());
    return ligne ?? null;
}

// Réservations d'une personne (les siennes) ou de toutes (valideurs), de la plus récente à la plus ancienne.
// Un valideur voit aussi le nom du demandeur ; une personne simple ne voit que les siennes.
export async function listerReservations({ utilisateurId, toutes }) {
    let requete = createAdminClient().from("reservations")
        .select("id, ressource_id, utilisateur_id, debut, fin, statut, cree_le, ressource:ressources(nom, type), demandeur:profils(nom, role)")
        .order("debut", { ascending: false }).limit(500);
    if (!toutes) {
        if (typeof utilisateurId !== "string" || utilisateurId === "") {
            throw new TypeError("utilisateurId obligatoire quand toutes est faux");
        }
        requete = requete.eq("utilisateur_id", utilisateurId);
    }
    return verifier(await requete);
}

// Applique valider, refuser ou annuler par la fonction SQL (verrou, 24 h, historique dans la même transaction).
export async function changerStatut({ acteurId, reservationId, action, motif }) {
    if (typeof acteurId !== "string" || !Number.isInteger(reservationId) || typeof action !== "string") {
        throw new TypeError("acteurId, reservationId (entier) et action attendus");
    }
    verifier(await createAdminClient().rpc("changer_statut_reservation", {
        p_acteur: acteurId, p_reservation: reservationId, p_action: action, p_motif: motif ?? null
    }));
}

// Historique complet des changements d'état (permission voir_historique), du plus récent au plus ancien.
export async function listerHistorique() {
    return verifier(await createAdminClient().from("historique")
        .select("id, reservation_id, ancien_statut, nouveau_statut, acteur_role, motif, horodatage, acteur:profils(nom)")
        .order("horodatage", { ascending: false }).order("id", { ascending: false }).limit(500));
}

// Historique d'une réservation précise, du plus ancien au plus récent.
export async function listerHistoriqueReservation(reservationId) {
    if (!Number.isInteger(reservationId) || reservationId < 1) {
        throw new TypeError("id de réservation entier positif attendu");
    }
    return verifier(await createAdminClient().from("historique")
        .select("id, ancien_statut, nouveau_statut, acteur_role, motif, horodatage, acteur:profils(nom)")
        .eq("reservation_id", reservationId).order("id"));
}

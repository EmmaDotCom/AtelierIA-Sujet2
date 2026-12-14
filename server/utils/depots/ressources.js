// Accès aux données pour la gestion des ressources et des quotas (tickets T-27 et T-05).
// Seule couche qui parle à Supabase pour ces écritures, avec la clé secrète (serveur uniquement) : les droits sont contrôlés par la route.
// Toute erreur Supabase est traduite en ErreurApi (jamais le message brut de la base).
// Lecture publique des ressources actives : voir depots/reservations.js (listerRessources).
"use strict";

import { createAdminClient } from "../supabase.js";
import { traduireErreurBase } from "../erreurs.js";

// Colonnes renvoyées pour une ressource de gestion (toutes, y compris `active`).
const COLONNES = "id, nom, type, salle_tp, validation_requise, active";

// Lève l'erreur traduite si un résultat Supabase en contient une, sinon renvoie ses données (règle NASA n°7).
function verifier(resultat) {
    if (resultat.error) {
        throw traduireErreurBase(resultat.error);
    }
    return resultat.data;
}

// Toutes les ressources, actives ou non (écran de gestion), triées par nom.
export async function listerToutesRessources() {
    return verifier(await createAdminClient().from("ressources").select(COLONNES).order("nom"));
}

// Crée une ressource (champs déjà validés par regles/ressources.js) ; renvoie la ligne créée.
export async function insererRessource(ressource) {
    if (ressource === null || typeof ressource !== "object" || typeof ressource.nom !== "string") {
        throw new TypeError("ressource validée attendue");
    }
    return verifier(await createAdminClient().from("ressources").insert(ressource).select(COLONNES).single());
}

// Remplace les champs d'une ressource existante ; renvoie la ligne à jour, ou null si l'id n'existe pas.
export async function mettreAJourRessource(id, ressource) {
    if (!Number.isInteger(id) || id < 1 || ressource === null || typeof ressource !== "object") {
        throw new TypeError("id entier positif et ressource validée attendus");
    }
    const ligne = verifier(await createAdminClient().from("ressources").update(ressource).eq("id", id).select(COLONNES).maybeSingle());
    return ligne ?? null;
}

// Les rôles avec leur quota (écran « Quotas par rôle »), du moins au plus privilégié.
export async function listerRoles() {
    return verifier(await createAdminClient().from("roles").select("code, libelle, couleur, quota_actives").order("rang"));
}

// Change le quota d'un rôle ; renvoie le rôle à jour, ou null si le code n'existe pas.
// Les réservations déjà actives ne sont pas touchées : creer_reservation relit le quota à chaque nouvelle demande.
export async function mettreAJourQuota(codeRole, quota) {
    if (typeof codeRole !== "string" || codeRole === "" || !Number.isInteger(quota)) {
        throw new TypeError("code de rôle et quota entier attendus");
    }
    const ligne = verifier(await createAdminClient().from("roles").update({ quota_actives: quota }).eq("code", codeRole)
        .select("code, libelle, couleur, quota_actives").maybeSingle());
    return ligne ?? null;
}

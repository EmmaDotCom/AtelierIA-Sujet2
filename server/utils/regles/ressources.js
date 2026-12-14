// Règles métier des ressources et des quotas (tickets T-27 et T-05), en fonctions PURES : aucune base, aucun réseau.
// Entrées : le corps JSON envoyé par le navigateur (donnée externe, donc non fiable) et, pour une modification, la ressource existante.
// Sorties : un objet aux noms de colonnes de la table `ressources`, ou une ErreurApi 400 avec un message clair.
// La base applique les mêmes garde-fous (contrainte tp_seulement_salle, nom non vide) : ici on donne un message précis avant.
// Testé par test/unit/regles-ressources.test.js.
"use strict";

import { ErreurApi } from "../erreurs.js";
import { exigerChoix, exigerTexte } from "../validation.js";
import { ROLES } from "./roles.js";

// Bornes du quota de réservations actives : au moins 1 (0 interdirait toute réservation), au plus 1000 (borne de bon sens).
export const QUOTA_MIN = 1;
export const QUOTA_MAX = 1000;
// Longueur maximale du nom d'une ressource.
const NOM_MAX = 100;

// Exige un booléen strict (« true » en texte serait une erreur de saisie, pas une valeur à deviner).
function exigerBooleen(valeur, nom) {
    if (typeof valeur !== "boolean") {
        throw new ErreurApi(400, "VALIDATION", `Le champ « ${nom} » doit être vrai ou faux.`);
    }
    return valeur;
}

// Vérifie qu'un objet de ressource respecte la règle « seule une salle peut être une salle de TP » (décision du 2026-12-03).
function verifierCoherence(ressource) {
    if (ressource.salle_tp && ressource.type !== "salle") {
        throw new ErreurApi(400, "VALIDATION", "Seule une salle peut être une salle de TP.");
    }
    return ressource;
}

// Création : nom et type obligatoires ; les autres champs valent par défaut non TP, validation automatique, active.
// Entrée : corps { nom, type, salleTp?, validationRequise?, active? }. Sortie : { nom, type, salle_tp, validation_requise, active }.
export function validerCreationRessource(corps) {
    if (corps === null || typeof corps !== "object" || Array.isArray(corps)) {
        throw new TypeError("corps de ressource (objet) attendu");
    }
    return verifierCoherence({
        nom: exigerTexte(corps.nom, "nom", NOM_MAX),
        type: exigerChoix(corps.type, "type", ["salle", "materiel"]),
        salle_tp: corps.salleTp === undefined ? false : exigerBooleen(corps.salleTp, "salleTp"),
        validation_requise: corps.validationRequise === undefined ? false : exigerBooleen(corps.validationRequise, "validationRequise"),
        active: corps.active === undefined ? true : exigerBooleen(corps.active, "active")
    });
}

// Modification partielle : seuls les champs présents changent. Renvoie la ressource complète fusionnée (même forme que la création).
// Au moins un champ est exigé : une modification vide est une erreur de l'appelant, pas un succès silencieux.
// `existante` : la ressource lue en base { nom, type, salle_tp, validation_requise, active }.
export function fusionnerRessource(existante, corps) {
    if (existante === null || typeof existante !== "object" || corps === null || typeof corps !== "object" || Array.isArray(corps)) {
        throw new TypeError("ressource existante et corps (objets) attendus");
    }
    const champs = ["nom", "type", "salleTp", "validationRequise", "active"];
    if (!champs.some((c) => corps[c] !== undefined)) {
        throw new ErreurApi(400, "VALIDATION", "Aucune modification envoyée.");
    }
    return verifierCoherence({
        nom: corps.nom === undefined ? existante.nom : exigerTexte(corps.nom, "nom", NOM_MAX),
        type: corps.type === undefined ? existante.type : exigerChoix(corps.type, "type", ["salle", "materiel"]),
        salle_tp: corps.salleTp === undefined ? existante.salle_tp : exigerBooleen(corps.salleTp, "salleTp"),
        validation_requise: corps.validationRequise === undefined ? existante.validation_requise : exigerBooleen(corps.validationRequise, "validationRequise"),
        active: corps.active === undefined ? existante.active : exigerBooleen(corps.active, "active")
    });
}

// Code de rôle connu (parmi les 4 rôles du schéma).
export function exigerCodeRole(valeur) {
    return exigerChoix(valeur, "role", ROLES);
}

// Quota de réservations actives : entier de QUOTA_MIN à QUOTA_MAX. Un décimal ou un texte est refusé (pas d'arrondi silencieux).
// Le quota abaissé sous le nombre de réservations déjà actives ne les supprime pas : il bloque seulement les nouvelles demandes.
export function exigerQuota(valeur) {
    if (!Number.isInteger(valeur) || valeur < QUOTA_MIN || valeur > QUOTA_MAX) {
        throw new ErreurApi(400, "VALIDATION", `Le quota doit être un entier de ${QUOTA_MIN} à ${QUOTA_MAX}.`);
    }
    return valeur;
}

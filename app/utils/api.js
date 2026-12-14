// Aides pour parler à notre API (/api/*), auto-importées par Nuxt (dossier app/utils).
// Le navigateur ne parle qu'à notre API, jamais à Supabase (ticket T-21). Toute erreur de l'API a la même forme :
// { statusCode, statusMessage: <code>, message: <phrase française>, data: { code } } (voir server/utils/erreurs.js).
"use strict";

// Texte à montrer à l'utilisateur pour une erreur attrapée autour d'un $fetch.
// `erreur` : l'exception ; `defaut` : phrase utilisée si l'API n'a pas répondu (réseau coupé, panne) ou n'a pas donné de message.
export function messageErreur(erreur, defaut) {
    if (typeof defaut !== "string" || defaut === "") {
        throw new TypeError("message par défaut obligatoire");
    }
    const message = erreur?.data?.message;
    return typeof message === "string" && message !== "" ? message : defaut;
}

// Code stable de l'erreur de l'API (ex. « NON_CONNECTE », « EMAIL_DEJA_UTILISE »), ou null s'il n'y en a pas.
export function codeErreur(erreur) {
    const code = erreur?.data?.data?.code ?? erreur?.data?.statusMessage;
    return typeof code === "string" ? code : null;
}

// Statut HTTP de l'erreur (401, 403...), ou null si la requête n'a pas abouti (réseau coupé).
export function statutErreur(erreur) {
    const statut = erreur?.statusCode ?? erreur?.response?.status;
    return Number.isInteger(statut) ? statut : null;
}

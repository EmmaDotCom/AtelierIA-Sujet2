// Enrobage commun des routes d'API (ticket T-13) : toute erreur levée dans une route devient une réponse
// au format unique (voir erreurs.js). Une ErreurApi garde son statut et son message ; une erreur imprévue
// est journalisée côté serveur et renvoyée en 500 sans détail.
import { ErreurApi, versErreurHttp } from "./erreurs.js";

// Crée un gestionnaire de route Nuxt à partir d'une fonction async (event) => réponse.
export function definirRoute(traitement) {
    if (typeof traitement !== "function") {
        throw new TypeError("traitement doit être une fonction");
    }
    return defineEventHandler(async (event) => {
        try {
            return await traitement(event);
        } catch (erreur) {
            throw createError(versErreurHttp(erreur));
        }
    });
}

// Lit le corps JSON d'une requête et vérifie que c'est un objet (et pas un tableau, un texte ou rien).
export async function lireCorps(event) {
    // JSON mal formé : readBody échoue ; on le traite comme un corps absent (même réponse 400 claire).
    const corps = await readBody(event).catch(() => null);
    if (corps === null || typeof corps !== "object" || Array.isArray(corps)) {
        throw new ErreurApi(400, "VALIDATION", "Le corps de la requête doit être un objet JSON.");
    }
    return corps;
}

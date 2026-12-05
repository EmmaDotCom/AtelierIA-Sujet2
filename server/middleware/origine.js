// Middleware serveur Nuxt (ticket T-21) : s'exécute AVANT chaque route, y compris les routes inexistantes.
// Refuse en 403 toute requête de modification (POST, PATCH, PUT, DELETE) vers /api/* venant d'une autre origine.
// La décision est prise par la fonction pure origineAutorisee() ; ce fichier ne fait que brancher Nuxt dessus.
import { origineAutorisee } from "../utils/origine.js";
import { ErreurApi, versErreurHttp } from "../utils/erreurs.js";

export default defineEventHandler((event) => {
    // Seule l'API est concernée : les pages ne reçoivent que des GET.
    if (!event.path.startsWith("/api/")) {
        return;
    }
    const hote = getRequestHeader(event, "host");
    // Sans en-tête Host, impossible de comparer : requête anormale, refusée explicitement.
    if (!hote) {
        throw createError(versErreurHttp(new ErreurApi(400, "HOTE_MANQUANT", "Requête invalide : en-tête Host absent.")));
    }
    const autorisee = origineAutorisee({ methode: event.method, origine: getRequestHeader(event, "origin"), hote });
    if (!autorisee) {
        throw createError(versErreurHttp(new ErreurApi(403, "ORIGINE_REFUSEE", "Requête refusée : elle ne provient pas de ce site.")));
    }
    // Ne rien renvoyer : la requête continue vers la route.
});

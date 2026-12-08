// Noms et options des cookies de session (tickets T-15 et T-21). Pur : testé par test/unit/cookies.test.js.
// La session Supabase est rangée dans DEUX cookies que le JavaScript de la page ne peut pas lire (httpOnly) :
//   - COOKIE_ACCES : le jeton d'accès (JWT), environ 1 h, envoyé à tout le site ;
//   - COOKIE_RENOUVELLEMENT : le jeton de renouvellement, 30 jours, envoyé seulement à l'API (/api),
//     pour obtenir un nouveau jeton d'accès quand le premier expire.

export const COOKIE_ACCES = "resa_acces";
export const COOKIE_RENOUVELLEMENT = "resa_renouvellement";
// Durée du cookie de renouvellement : 30 jours (décision d'Emma du 2026-12-03).
export const DUREE_RENOUVELLEMENT_S = 30 * 24 * 3600;

// Vrai si l'hôte est la machine locale (développement, tests). Ex. « localhost:3000 », « 127.0.0.1:4123 », « [::1]:3000 ».
export function estHoteLocal(hote) {
    if (typeof hote !== "string" || hote === "") {
        throw new TypeError("hôte obligatoire");
    }
    return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(hote);
}

// Options d'un cookie de session.
// httpOnly : invisible pour le JavaScript de la page (une faille XSS ne peut pas voler la session) ;
// secure : envoyé seulement en HTTPS, sauf en local où le site tourne en HTTP ;
// sameSite « lax » : pas envoyé par les requêtes de modification venant d'un autre site (complète le contrôle d'origine).
export function optionsCookie({ hote, dureeSecondes, chemin = "/" }) {
    if (!Number.isInteger(dureeSecondes) || dureeSecondes < 0) {
        throw new TypeError("dureeSecondes doit être un entier positif ou nul");
    }
    if (typeof chemin !== "string" || !chemin.startsWith("/")) {
        throw new TypeError("chemin doit commencer par /");
    }
    return { httpOnly: true, secure: !estHoteLocal(hote), sameSite: "lax", path: chemin, maxAge: dureeSecondes };
}

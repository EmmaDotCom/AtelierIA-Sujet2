// Format d'erreur unique de l'API (ticket T-13).
// Entrées : un statut HTTP, un code stable (MAJUSCULES, lisible par le front de Xavier) et un message en français.
// Sorties : une ErreurApi (levée par la logique métier) puis, à la frontière HTTP, un objet pour createError() de Nuxt.
// Ce fichier n'importe rien de Nuxt : il reste testable avec `node --test`, sans serveur (test/unit/erreurs.test.js).
//
// Réponse JSON vue par le navigateur : { statusCode, statusMessage: <code>, message: <message français>, data: { code } }.
// Le code sert au programme, le message à l'humain. Jamais de message brut de PostgreSQL : il peut révéler
// des noms de tables, de contraintes ou des données (règle de sécurité T-21).

// Erreur « prévue » : une règle métier ou un contrôle d'entrée a refusé la demande.
export class ErreurApi extends Error {
    // statut : code HTTP 4xx/5xx ; code : identifiant stable en MAJUSCULES ; message : phrase pour l'utilisateur.
    constructor(statut, code, message) {
        super(message);
        if (!Number.isInteger(statut) || statut < 400 || statut > 599) {
            throw new TypeError(`statut HTTP d'erreur invalide : ${statut}`);
        }
        if (typeof code !== "string" || !/^[A-Z][A-Z0-9_]*$/.test(code)) {
            throw new TypeError(`code d'erreur invalide : ${code}`);
        }
        if (typeof message !== "string" || message.trim() === "") {
            throw new TypeError("message d'erreur obligatoire");
        }
        this.name = "ErreurApi";
        this.statut = statut;
        this.code = code;
    }
}

// Codes d'erreur PostgreSQL / PostgREST que l'on sait expliquer à l'utilisateur.
// Source : https://www.postgresql.org/docs/current/errcodes-appendix.html et codes « PGRST » de PostgREST.
const ERREURS_BASE = {
    // Contrainte d'exclusion « pas_de_chevauchement » : un autre créneau actif recouvre celui-ci.
    // Couvre aussi deux demandes simultanées : la base n'en laisse passer qu'une.
    "23P01": [409, "CRENEAU_PRIS", "Ce créneau est déjà réservé pour cette ressource."],
    // Contrainte CHECK, ex. « creneau_valide » (fin > début) : durée nulle ou négative.
    "23514": [400, "DONNEES_INVALIDES", "Les données envoyées ne respectent pas les règles (par exemple, une fin avant le début)."],
    "23505": [409, "DOUBLON", "Cet élément existe déjà."],
    "23503": [400, "REFERENCE_INCONNUE", "Un élément lié est introuvable."],
    // RAISE EXCEPTION d'un trigger, ex. tentative de modifier l'historique.
    "P0001": [409, "ACTION_INTERDITE", "Cette action est interdite."],
    // Refus de la sécurité par ligne (RLS) ou d'un droit SQL.
    "42501": [403, "ACCES_REFUSE", "Vous n'avez pas le droit d'effectuer cette action."],
    // Paramètre invalide ou manquant passé à une fonction SQL (ex. changer_role sans rôle).
    "22023": [400, "VALIDATION", "Un paramètre est manquant ou invalide."],
    // Fonction SQL qui ne trouve pas l'élément demandé (ex. changer_role sur un profil inexistant).
    "P0002": [404, "INTROUVABLE", "Élément introuvable."],
    // Codes propres aux fonctions creer_reservation et changer_statut_reservation (supabase/schema.sql).
    "RQ001": [409, "QUOTA_ATTEINT", "Quota de réservations atteint : annulez une réservation pour en demander une autre."],
    "RQ002": [403, "SALLE_TP_INTERDITE", "Cette salle de TP est réservée aux enseignants."],
    "RQ003": [409, "RESSOURCE_INACTIVE", "Cette ressource n'est plus disponible."],
    "RQ004": [409, "ANNULATION_TARDIVE", "Annulation impossible moins de 24 h avant le début."],
    "RQ005": [409, "TRANSITION_INTERDITE", "Cette réservation ne peut pas passer à cet état."],
    // PostgREST : .single() n'a trouvé aucune ligne.
    "PGRST116": [404, "INTROUVABLE", "Élément introuvable."]
};

// Traduit une erreur renvoyée par Supabase ({ code, message, details }) en ErreurApi.
// Code inconnu → 500 générique : le détail ne part jamais vers le navigateur.
export function traduireErreurBase(erreur) {
    if (erreur === null || typeof erreur !== "object") {
        throw new TypeError("erreur Supabase attendue (objet)");
    }
    const connue = typeof erreur.code === "string" ? ERREURS_BASE[erreur.code] : undefined;
    if (!connue) {
        return new ErreurApi(500, "ERREUR_INTERNE", "Erreur interne, réessayez plus tard.");
    }
    const [statut, code, message] = connue;
    return new ErreurApi(statut, code, message);
}

// Prépare l'objet à passer à createError() de Nuxt, pour n'importe quelle erreur attrapée par une route.
// - ErreurApi : renvoyée telle quelle (statut, code, message prévus).
// - Toute autre erreur (bug, panne réseau) : journalisée côté serveur (règle NASA n°7 : jamais avalée)
//   puis remplacée par un 500 générique, pour ne rien divulguer au navigateur.
// journal : fonction de journalisation, injectable pour les tests (console.error par défaut).
export function versErreurHttp(erreur, journal = console.error) {
    if (typeof journal !== "function") {
        throw new TypeError("journal doit être une fonction");
    }
    const finale = erreur instanceof ErreurApi ? erreur : new ErreurApi(500, "ERREUR_INTERNE", "Erreur interne, réessayez plus tard.");
    if (!(erreur instanceof ErreurApi)) {
        journal("[api] erreur inattendue :", erreur);
    }
    // statusMessage part dans la ligne de statut HTTP : on y met le code (ASCII), pas le message accentué.
    return { statusCode: finale.statut, statusMessage: finale.code, message: finale.message, data: { code: finale.code } };
}

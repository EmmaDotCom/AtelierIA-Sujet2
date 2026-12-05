// Contrôles des entrées de l'API (tickets T-13 et T-21).
// Toute donnée venant du navigateur (corps, paramètres d'URL, query) passe par ici AVANT d'atteindre Supabase.
// Chaque fonction renvoie la valeur nettoyée, ou lève une ErreurApi 400 « VALIDATION » avec un message en français.
// Pur : aucune dépendance à Nuxt ni au réseau (testé par test/unit/validation.test.js).
import { ErreurApi } from "./erreurs.js";

// Longueur maximale d'une adresse e-mail (RFC 5321) : borne aussi le travail de l'expression régulière.
const EMAIL_MAX = 254;
// Forme simple d'une adresse : quelque chose@domaine.extension, sans espace. La vraie preuve reste l'e-mail reçu.
const EMAIL_FORME = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Date ISO 8601 AVEC fuseau (Z ou ±hh:mm) : une heure sans fuseau serait ambiguë au changement d'heure.
const DATE_ISO_AVEC_FUSEAU = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// Lève l'erreur de validation commune, avec le nom du champ fautif.
function refuser(nom, attendu) {
    return new ErreurApi(400, "VALIDATION", `Le champ « ${nom} » ${attendu}.`);
}

// Vérifie le nom de champ passé par le code appelant (erreur de programmation, pas de l'utilisateur).
function verifierNom(nom) {
    if (typeof nom !== "string" || nom === "") {
        throw new TypeError("nom de champ obligatoire");
    }
}

// Identifiant numérique strictement positif (ex. id de ressource), accepté en nombre ou en texte (« 12 » dans une URL).
export function exigerIdentifiant(valeur, nom) {
    verifierNom(nom);
    const texte = typeof valeur === "number" ? String(valeur) : valeur;
    if (typeof texte !== "string" || !/^[1-9]\d{0,14}$/.test(texte)) {
        throw refuser(nom, "doit être un identifiant entier positif");
    }
    return Number(texte);
}

// Texte non vide après suppression des espaces, de longueur bornée (évite les corps énormes).
export function exigerTexte(valeur, nom, longueurMax = 200) {
    verifierNom(nom);
    if (!Number.isInteger(longueurMax) || longueurMax < 1) {
        throw new TypeError("longueurMax doit être un entier positif");
    }
    if (typeof valeur !== "string" || valeur.trim() === "") {
        throw refuser(nom, "est obligatoire");
    }
    const propre = valeur.trim();
    if (propre.length > longueurMax) {
        throw refuser(nom, `ne doit pas dépasser ${longueurMax} caractères`);
    }
    return propre;
}

// Adresse e-mail, renvoyée en minuscules (deux casses = même boîte, évite les doublons d'invitation).
export function exigerEmail(valeur, nom = "email") {
    verifierNom(nom);
    if (typeof valeur !== "string" || valeur.length > EMAIL_MAX) {
        throw refuser(nom, "doit être une adresse e-mail valide");
    }
    const propre = valeur.trim().toLowerCase();
    if (!EMAIL_FORME.test(propre)) {
        throw refuser(nom, "doit être une adresse e-mail valide");
    }
    return propre;
}

// Date-heure ISO 8601 avec fuseau, renvoyée en objet Date (instant UTC, stocké tel quel en timestamptz).
export function exigerDate(valeur, nom) {
    verifierNom(nom);
    if (typeof valeur !== "string" || !DATE_ISO_AVEC_FUSEAU.test(valeur)) {
        throw refuser(nom, "doit être une date ISO avec fuseau (ex. 2026-12-03T08:00:00Z)");
    }
    const date = new Date(valeur);
    // La forme peut être juste mais la date impossible. Piège : JavaScript refuse « 25 h » (NaN)
    // mais fait GLISSER le 31 février au 3 mars sans erreur : on vérifie donc aussi le jour du calendrier.
    if (Number.isNaN(date.getTime()) || !jourExiste(valeur)) {
        throw refuser(nom, "n'est pas une date existante");
    }
    return date;
}

// Vérifie que l'année-mois-jour écrits au début de la chaîne existent dans le calendrier (années bissextiles comprises).
function jourExiste(texteIso) {
    const [annee, mois, jour] = texteIso.slice(0, 10).split("-").map(Number);
    const verif = new Date(Date.UTC(annee, mois - 1, jour));
    return verif.getUTCFullYear() === annee && verif.getUTCMonth() === mois - 1 && verif.getUTCDate() === jour;
}

// Identifiant de compte Supabase (UUID), ex. l'id d'un profil dans une URL. Renvoyé en minuscules.
export function exigerUuid(valeur, nom) {
    verifierNom(nom);
    if (typeof valeur !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valeur)) {
        throw refuser(nom, "doit être un identifiant de compte valide");
    }
    return valeur.toLowerCase();
}

// Longueurs du mot de passe : 10 au moins (décision d'Emma du 2026-12-03), 72 au plus
// (au-delà, l'algorithme de hachage bcrypt utilisé par Supabase ignore la suite).
export const MOT_DE_PASSE_MIN = 10;
export const MOT_DE_PASSE_MAX = 72;

// Mot de passe d'un NOUVEAU compte (création, changement). Pas de suppression des espaces : ils comptent.
// À la connexion, on ne vérifie pas la longueur minimale (un ancien compte peut avoir un mot de passe plus court).
export function exigerMotDePasse(valeur, nom = "motDePasse") {
    verifierNom(nom);
    if (typeof valeur !== "string" || valeur.length < MOT_DE_PASSE_MIN) {
        throw refuser(nom, `doit contenir au moins ${MOT_DE_PASSE_MIN} caractères`);
    }
    if (valeur.length > MOT_DE_PASSE_MAX) {
        throw refuser(nom, `ne doit pas dépasser ${MOT_DE_PASSE_MAX} caractères`);
    }
    return valeur;
}

// Valeur parmi une liste fermée (ex. type de ressource « salle » ou « materiel »).
export function exigerChoix(valeur, nom, choix) {
    verifierNom(nom);
    if (!Array.isArray(choix) || choix.length === 0) {
        throw new TypeError("choix doit être une liste non vide");
    }
    if (!choix.includes(valeur)) {
        throw refuser(nom, `doit valoir : ${choix.join(", ")}`);
    }
    return valeur;
}

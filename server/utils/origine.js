// Protection CSRF par contrôle de l'en-tête Origin (ticket T-21).
// Risque couvert : un site malveillant ouvert dans le même navigateur envoie un formulaire vers notre API ;
// le navigateur y joindrait le cookie de session. Le navigateur ajoute toujours l'en-tête Origin à ces requêtes
// et le site malveillant ne peut pas le falsifier : on refuse donc toute modification venant d'une autre origine.
// Pur : appelé par server/middleware/origine.js, testé par test/unit/origine.test.js.

// Méthodes « sûres » : elles ne modifient rien (lecture), donc pas de risque CSRF.
const METHODES_LECTURE = ["GET", "HEAD", "OPTIONS"];

// Indique si une requête est acceptable du point de vue de son origine.
// methode : verbe HTTP ; origine : en-tête Origin (peut être absent) ; hote : en-tête Host du serveur (ex. « site.fr:3000 »).
// Retourne true si la requête peut continuer.
export function origineAutorisee({ methode, origine, hote }) {
    if (typeof methode !== "string" || methode === "") {
        throw new TypeError("méthode HTTP obligatoire");
    }
    if (typeof hote !== "string" || hote === "") {
        throw new TypeError("hôte obligatoire");
    }
    if (METHODES_LECTURE.includes(methode.toUpperCase())) {
        return true;
    }
    // Pas d'en-tête Origin : ce n'est pas un navigateur (curl, script, test). Il n'y a pas de cookie
    // de victime à détourner, donc pas de CSRF ; la route vérifiera quand même la session (T-15).
    if (origine === undefined || origine === null || origine === "") {
        return true;
    }
    // « null » : origine masquée (iframe sandbox, fichier local) : on refuse par prudence.
    if (origine === "null") {
        return false;
    }
    try {
        // On compare l'hôte (nom + port) : https://site.fr:3000 → « site.fr:3000 ».
        return new URL(origine).host === hote.toLowerCase();
    } catch {
        // En-tête Origin mal formé : impossible de le vérifier, donc refusé (pas d'erreur 500).
        return false;
    }
}

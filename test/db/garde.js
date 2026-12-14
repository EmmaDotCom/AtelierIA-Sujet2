// Garde-fou des tests de base de données : ils créent de vrais comptes et des données (dont des lignes
// d'historique non supprimables), donc ils ne doivent tourner QUE sur le projet Supabase de test.
// Pur (aucun réseau) : testé par test/unit/garde-db.test.js.
// Entrées : urlSupabase = SUPABASE_URL (.env) ; refTest = SUPABASE_PROJET_TEST (.env), identifiant du projet de test.
// Sortie : l'URL validée ; sinon une Error au message explicite.

// Extrait l'identifiant de projet Supabase d'une URL « https://<ref>.supabase.co ». null si la forme ne correspond pas.
export function refProjet(urlSupabase) {
    if (typeof urlSupabase !== "string" || urlSupabase === "") {
        return null;
    }
    // Pile Docker locale (supabase start) : http://127.0.0.1:54321 ou localhost, identifiant « local ».
    // Elle est jetable (supabase db reset), donc sans risque pour la production.
    if (/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/i.test(urlSupabase.trim())) {
        return "local";
    }
    const trouve = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/i.exec(urlSupabase.trim());
    return trouve ? trouve[1].toLowerCase() : null;
}

// Autorise les tests seulement si SUPABASE_URL désigne exactement le projet déclaré comme projet de test.
// Accord explicite : sur la production, SUPABASE_PROJET_TEST est vide, donc les tests sont refusés.
export function verifierBaseDeTest({ urlSupabase, refTest }) {
    if (typeof refTest !== "string" || refTest.trim() === "") {
        throw new Error("SUPABASE_PROJET_TEST vide : les tests de base ne tournent que sur un projet déclaré « de test » (voir README, « Tests de la base »).");
    }
    const ref = refProjet(urlSupabase);
    if (!ref) {
        throw new Error("SUPABASE_URL manquante ou mal formée (attendu : https://<ref>.supabase.co ou http://127.0.0.1:54321 en local).");
    }
    if (ref !== refTest.trim().toLowerCase()) {
        throw new Error("SUPABASE_URL ne désigne pas le projet de test (SUPABASE_PROJET_TEST) : tests refusés pour protéger la base.");
    }
    return urlSupabase.trim();
}

// Logique de santé de l'API, séparée de la route pour pouvoir être testée sans serveur (test/unit/health.test.js).

// Variables d'environnement indispensables au fonctionnement avec Supabase (noms du nouveau format de clés).
// SUPABASE_JWKS_URL n'y figure pas : elle ne servira qu'à vérifier les jetons des utilisateurs (authentification, pas encore codée).
export const REQUIRED_ENV = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"];

// Calcule l'état de santé à partir d'un objet d'environnement (injectable pour les tests).
// Retourne { ok, missing } : `missing` ne contient que des NOMS de variables, jamais leurs valeurs.
export function computeHealth(env) {
    if (typeof env !== "object" || env === null) {
        throw new TypeError("env doit être un objet");
    }
    const missing = REQUIRED_ENV.filter((name) => typeof env[name] !== "string" || env[name].trim() === "");
    return { ok: missing.length === 0, missing };
}

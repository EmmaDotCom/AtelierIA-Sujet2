// Fabrique des clients Supabase, réservée au serveur (dossier server/).
// Nuxt n'expose jamais server/ au navigateur : la clé service_role y reste secrète.
import { createClient } from "@supabase/supabase-js";

// Lit une variable d'environnement obligatoire ; échoue explicitement si elle manque (règle NASA n°5).
export function requireEnv(name) {
    const value = process.env[name];
    if (typeof value !== "string" || value.trim() === "") {
        throw new Error(`Variable d'environnement manquante : ${name}`);
    }
    return value;
}

// Client « anon » : respecte la sécurité par ligne (RLS). À utiliser avec le jeton de l'utilisateur connecté.
export function createAnonClient() {
    return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
}

// Client « service_role » : contourne la RLS. Réservé aux opérations serveur de confiance (ex. écrire l'historique).
export function createAdminClient() {
    return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
}

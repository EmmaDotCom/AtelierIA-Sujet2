// Crée un compte de démonstration par rôle (étudiant, enseignant, gestionnaire, admin) sur la base désignée par .env (ticket T-20).
// Usage : node --env-file=.env scripts/seed-demo.mjs        (ou : npm run seed:demo)
// Sécurité : refuse de tourner si SUPABASE_URL n'est pas la pile locale (http://127.0.0.1:54321) ou le projet déclaré
// « de test » (SUPABASE_PROJET_TEST) : jamais de comptes de démonstration (mot de passe connu) en production.
// Rejouable : un compte déjà présent est ignoré. Le mot de passe de démonstration est affiché à la fin (il n'est pas secret :
// il ne vaut que pour une base locale ou de test). Aucune clé n'est écrite ni affichée.
"use strict";

import { createClient } from "@supabase/supabase-js";
import { verifierBaseDeTest } from "../test/db/garde.js";

const MOT_DE_PASSE_DEMO = "demo-motdepasse-2026";
const COMPTES = [
    { email: "etudiant@demo.example.com", nom: "Etudiant Démo", role: "etudiant" },
    { email: "enseignant@demo.example.com", nom: "Enseignant Démo", role: "enseignant" },
    { email: "gestionnaire@demo.example.com", nom: "Gestionnaire Démo", role: "gestionnaire" },
    { email: "admin@demo.example.com", nom: "Admin Démo", role: "admin" }
];

// Lit une variable obligatoire, sans jamais afficher sa valeur.
function exiger(nom) {
    const valeur = process.env[nom];
    if (typeof valeur !== "string" || valeur.trim() === "") {
        throw new Error(`Variable manquante dans .env : ${nom}`);
    }
    return valeur.trim();
}

// Crée un compte et son profil ; renvoie "créé" ou "déjà présent".
async function creerCompte(client, compte) {
    const { data, error } = await client.auth.admin.createUser({ email: compte.email, password: MOT_DE_PASSE_DEMO, email_confirm: true });
    if (error) {
        if (/already|exists|registered/i.test(error.message)) {
            return "déjà présent";
        }
        throw new Error(`${compte.email} : ${error.message}`);
    }
    const profil = await client.from("profils").insert({ id: data.user.id, nom: compte.nom, role: compte.role });
    if (profil.error) {
        throw new Error(`profil de ${compte.email} : ${profil.error.message}`);
    }
    return "créé";
}

async function main() {
    const url = verifierBaseDeTest({ urlSupabase: process.env.SUPABASE_URL, refTest: process.env.SUPABASE_PROJET_TEST });
    const client = createClient(url, exiger("SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
    for (const compte of COMPTES) {
        console.log(`${compte.role.padEnd(13)} ${compte.email} : ${await creerCompte(client, compte)}`);
    }
    console.log(`Mot de passe de démonstration : ${MOT_DE_PASSE_DEMO}`);
}

main().catch((erreur) => {
    console.error(erreur.message);
    process.exitCode = 1;
});

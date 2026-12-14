// Outils partagés par les scénarios E2E (hors du dossier scenarios/ : ce n'est pas un scénario).
// Deux modes pour l'API (voir harness.js, `t.mode`) : « simulee » (personnes fictives de api-simulee.js, aucun secret)
// ou « reelle » (.env détecté : vrais comptes créés sur le projet Supabase de test, puis supprimés à la fin du scénario).
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./harness.js";
import { COMPTE_PAR_ROLE, PERSONNE_PAR_ROLE } from "./api-simulee-donnees.js";

// Charge .env puis .env.local dans l'environnement du lanceur de tests (le serveur Nuxt, lui, les lit seul).
// Sert uniquement au mode « reelle », pour créer les comptes de test avec les clés du projet de test.
function chargerEnv() {
    for (const nom of [".env", ".env.local"]) {
        const fichier = path.join(ROOT, nom);
        if (fs.existsSync(fichier)) {
            process.loadEnvFile(fichier);
        }
    }
}

// Identifiants d'un compte du rôle donné : fictif (mode simulé) ou créé à l'instant sur la base de test (mode réel, supprimé à la fin).
export async function comptePour(t, role) {
    if (t.mode === "simulee") {
        return COMPTE_PAR_ROLE[role];
    }
    chargerEnv();
    const { preparer, creerUtilisateur, nettoyer } = await import("../db/outils.js");
    const ctx = await preparer();
    t.nettoyages.push(() => nettoyer(ctx));
    return creerUtilisateur(ctx, role);
}

// Ouvre une session du rôle donné SANS passer par le formulaire : cookie de session simulée, ou connexion par l'API en mode réel.
export async function ouvrirSession(t, role) {
    if (t.mode === "simulee") {
        await t.page.context().addCookies([{ name: "e2e_profil", value: PERSONNE_PAR_ROLE[role], url: t.base }]);
        return;
    }
    const compte = await comptePour(t, role);
    const reponse = await t.page.request.fetch(`${t.base}api/auth/connexion`, { method: "POST", data: { email: compte.email, motDePasse: compte.motDePasse } });
    if (!reponse.ok()) {
        throw new Error(`connexion du compte de test impossible : ${reponse.status()}`);
    }
}

// Ouvre une page avec une session du rôle donné, puis attend que Vue ait fini d'hydrater la page : un clic avant ce moment serait ignoré.
export async function ouvrirEnTantQue(t, role, chemin) {
    await ouvrirSession(t, role);
    return ouvrir(t, chemin);
}

// Ouvre une page (sans toucher à la session) et attend l'hydratation.
export async function ouvrir(t, chemin) {
    const response = await t.page.goto(`${t.base}${chemin.replace(/^\//, "")}`, { waitUntil: "load" });
    await attendreHydratation(t);
    return response;
}

// Attend la fin de l'hydratation Nuxt (le mode développement expose window.useNuxtApp) ; sinon courte pause de repli.
export async function attendreHydratation(t) {
    try {
        await t.page.waitForFunction(() => window.useNuxtApp && !window.useNuxtApp().isHydrating, null, { timeout: 15000 });
    } catch {
        await t.page.waitForTimeout(800); // repli : l'API n'est pas exposée (mode production)
    }
}

// Chemin (sans domaine) de la page courante.
export function chemin(t) {
    return new URL(t.page.url()).pathname;
}

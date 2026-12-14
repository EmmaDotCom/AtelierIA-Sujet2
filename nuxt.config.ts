// Configuration Nuxt du projet (réservations, rôles et règles métier).
// Nuxt détecte seul Vercel au déploiement : aucun « preset » à indiquer.
import { fileURLToPath } from "node:url";

// Tests E2E sans Supabase : test/e2e/harness.js pose E2E_API_SIMULEE=1 (seulement si aucun .env n'existe). Le middleware
// test/e2e/api-simulee.js remplace alors les routes de connexion et de profils par des données fictives. Sans cette variable
// (production, développement normal), la liste est vide : aucun code de test n'est chargé.
const apiSimulee = process.env.E2E_API_SIMULEE === "1"
    ? [{ middleware: true, handler: fileURLToPath(new URL("./test/e2e/api-simulee.js", import.meta.url)).replaceAll("\\", "/") }]
    : [];

export default defineNuxtConfig({
    compatibilityDate: "2026-12-01",
    devtools: { enabled: false },
    // Charte graphique : variables et styles de base, chargés sur toutes les pages.
    css: ["~/assets/css/charte.css"],
    // Titre et langue de toutes les pages.
    app: {
        head: {
            htmlAttrs: { lang: "fr" },
            title: "Notepro",
            link: [{ rel: "icon", href: "data:," }]
        }
    },
    // externals.inline : sans cela, Nitro (dev, Windows) laisse l'import du fichier de données de l'API simulée en externe,
    // avec un chemin relatif faux (C:/Users/test/...), et toute page répond 500. Inliner le dossier le fait entrer dans le bundle.
    nitro: { handlers: apiSimulee, externals: { inline: apiSimulee.length > 0 ? [/api-simulee/] : [] } },
    // En-têtes de sécurité appliqués à toutes les routes (page et API).
    routeRules: {
        "/**": {
            headers: {
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
                "Referrer-Policy": "strict-origin-when-cross-origin"
            }
        }
    }
});

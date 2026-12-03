// Configuration Nuxt du projet (réservations, rôles et règles métier).
// Nuxt détecte seul Vercel au déploiement : aucun « preset » à indiquer.
export default defineNuxtConfig({
    compatibilityDate: "2026-12-01",
    devtools: { enabled: false },
    // Charte graphique : variables et styles de base, chargés sur toutes les pages.
    css: ["~/assets/css/charte.css"],
    // Titre et langue de toutes les pages.
    app: {
        head: {
            htmlAttrs: { lang: "fr" },
            title: "Réservations",
            link: [{ rel: "icon", href: "data:," }]
        }
    },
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

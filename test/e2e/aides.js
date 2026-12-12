// Outils partagés par les scénarios E2E (hors du dossier scenarios/ : ce n'est pas un scénario).

// Ouvre une page avec une session de maquette du rôle donné (cookie « maquette_role », voir app/composables/useSession.js),
// puis attend que Vue ait fini d'hydrater la page : un clic avant ce moment serait ignoré.
export async function ouvrirEnTantQue(t, role, chemin) {
    await t.page.context().addCookies([{ name: "maquette_role", value: role, url: t.base }]);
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

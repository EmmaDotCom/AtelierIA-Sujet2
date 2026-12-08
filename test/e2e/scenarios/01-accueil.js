// Test de fumée : la première adresse du site redirige vers la page de connexion, qui se charge sans erreur.

export default {
    title: "Accueil : redirection vers la connexion",
    async run(t) {
        await t.step("chargement de la page", async () => {
            const response = await t.page.goto(t.base, { waitUntil: "load" });
            await t.page.locator("[data-testid=titre]").waitFor({ timeout: 15000 }); // attend l'affichage du composant Vue
            t.expect(response.ok(), `statut HTTP ${response.status()}`);
            await t.shot("accueil", "Première page après redirection");
        });
        await t.step("redirigé vers /connexion", async () => {
            t.expect(new URL(t.page.url()).pathname === "/connexion", `adresse inattendue : ${t.page.url()}`);
            const titre = await t.page.locator("[data-testid=titre]").textContent();
            t.expect(titre.includes("Se connecter"), `titre inattendu : ${titre}`);
        });
    }
};

// Test de fumée : la page d'accueil se charge sans erreur et affiche son titre.

export default {
    title: "Page d'accueil",
    async run(t) {
        await t.step("chargement de la page", async () => {
            const response = await t.page.goto(t.base, { waitUntil: "load" });
            await t.page.locator("[data-testid=titre]").waitFor({ timeout: 15000 }); // attend l'affichage du composant Vue
            t.expect(response.ok(), `statut HTTP ${response.status()}`);
            await t.shot("accueil", "Page d'accueil après chargement");
        });
        await t.step("titre visible", async () => {
            const titre = await t.page.locator("[data-testid=titre]").textContent();
            t.expect(titre.includes("Atelier IA"), `titre inattendu : ${titre}`);
        });
    }
};


// Page /charte-graphique : elle se charge sans erreur, la charte CSS est appliquée et chaque composant est présenté.
// Un scénario échoue aussi sur toute exception ou console.error (dont les avertissements de props invalides).

const SECTIONS = ["couleurs", "typo", "espacements", "boutons", "choix-role", "formulaire", "badges", "planning", "structure"];

export default {
    title: "Page /charte-graphique",
    async run(t) {
        await t.step("chargement de la page", async () => {
            const response = await t.page.goto(`${t.base}charte-graphique`, { waitUntil: "load" });
            await t.page.locator("[data-testid=titre-charte]").waitFor({ timeout: 15000 });
            t.expect(response.ok(), `statut HTTP ${response.status()}`);
        });
        await t.step("toutes les sections sont présentes", async () => {
            for (const nom of SECTIONS) {
                const nombre = await t.page.locator(`[data-testid=section-${nom}]`).count();
                t.expect(nombre === 1, `section « ${nom} » : ${nombre} trouvée(s)`);
            }
        });
        await t.step("la charte CSS est appliquée", async () => {
            const accent = await t.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--c-accent").trim());
            t.expect(accent === "#2563eb", `variable --c-accent inattendue : « ${accent} »`);
            const fond = await t.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
            t.expect(fond === "rgb(248, 250, 252)", `fond du body inattendu : ${fond}`);
        });
        await t.step("couleurs lues dans le CSS et affichées", async () => {
            await t.page.locator("[data-testid=section-couleurs] small", { hasText: "#2563eb" }).waitFor({ timeout: 5000 });
        });
        await t.step("boutons, champs et statuts", async () => {
            t.expect(await t.page.locator("[data-testid=section-boutons] button").count() === 5, "5 boutons attendus (3 variantes, désactivé, grand) ; le lien est un <a>");
            t.expect(await t.page.locator("[data-testid=section-boutons] button:disabled").count() === 1, "1 bouton désactivé attendu");
            t.expect(await t.page.getByLabel("Adresse e-mail").count() === 1, "le libellé doit être lié au champ e-mail");
            t.expect(await t.page.locator("[role=alert]").count() === 1, "1 message d'erreur attendu");
            t.expect(await t.page.locator("[data-testid=section-badges] .badge").count() === 4, "4 statuts attendus");
        });
        await t.step("planning : 4 créneaux", async () => {
            t.expect(await t.page.locator("[data-testid=section-planning] .creneau").count() === 4, "4 créneaux attendus");
        });
        await t.step("navigation : lien courant marqué", async () => {
            const courant = await t.page.locator("nav a[aria-current=page]").textContent();
            t.expect(courant.trim() === "Charte graphique", `lien courant inattendu : ${courant}`);
            await t.shot("charte", "Page /charte-graphique");
        });
    }
};

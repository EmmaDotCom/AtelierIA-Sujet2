// Page /charte-graphique : elle se charge sans erreur, la charte CSS est appliquée et chaque composant est présenté.
// Un scénario échoue aussi sur toute exception ou console.error (dont les avertissements de props invalides).

const SECTIONS = ["couleurs", "typo", "espacements", "boutons", "choix-role", "formulaire-compte", "formulaire", "badges", "planning", "planning-edition", "alertes", "stats", "tableau", "frise", "modale", "structure"];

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
            t.expect(accent === "#d42f3a", `variable --c-accent inattendue : « ${accent} »`);
            const marque = await t.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--c-marque").trim());
            t.expect(marque === "#ff5657", `couleur de marque (logo Campus) inattendue : « ${marque} »`);
            const fond = await t.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
            t.expect(fond === "rgb(253, 246, 245)", `fond du body inattendu : ${fond}`);
        });
        await t.step("couleurs lues dans le CSS et affichées", async () => {
            await t.page.locator("[data-testid=section-couleurs] small", { hasText: "#ff5657" }).waitFor({ timeout: 5000 });
        });
        await t.step("boutons, champs et statuts", async () => {
            t.expect(await t.page.locator("[data-testid=section-boutons] button").count() === 5, "5 boutons attendus (3 variantes, désactivé, grand) ; le lien est un <a>");
            t.expect(await t.page.locator("[data-testid=section-boutons] button:disabled").count() === 1, "1 bouton désactivé attendu");
            t.expect(await t.page.locator("[data-testid=section-formulaire]").getByLabel("Adresse e-mail").count() === 1, "le libellé doit être lié au champ e-mail");
            t.expect(await t.page.locator("[data-testid=section-formulaire-compte] select option").count() === 2, "AppFormCompte : 2 rôles proposés");
            t.expect(await t.page.locator("[data-testid=section-formulaire] [role=alert]").count() === 1, "1 message d'erreur attendu");
            t.expect(await t.page.locator("[data-testid=section-badges] .badge").count() === 4, "4 statuts attendus");
        });
        await t.step("planning : 4 créneaux", async () => {
            t.expect(await t.page.locator("[data-testid=section-planning] .creneau").count() === 4, "4 créneaux attendus");
        });
        await t.step("alertes, tableau, stats", async () => {
            t.expect(await t.page.locator("[data-testid=section-alertes] [role=alert]").count() === 1, "1 alerte d'erreur attendue");
            t.expect(await t.page.locator("[data-testid=section-tableau] tbody tr").count() === 3, "2 lignes + la ligne « vide »");
            t.expect(await t.page.locator("[role=progressbar]").count() === 1, "1 barre de progression attendue");
        });
        await t.step("semaine suivante, fenêtre et volet", async () => {
            await t.page.locator("[data-testid=semaine-suivante]").click();
            const libelle = await t.page.locator("[data-testid=semaine-libelle]").textContent();
            t.expect(libelle.includes("14 déc."), `semaine inattendue : ${libelle}`);
            await t.page.locator("[data-testid=ouvrir-modale]").click();
            await t.page.getByRole("dialog").getByText("Annuler la réservation ?").waitFor({ timeout: 5000 });
            await t.page.keyboard.press("Escape");
            await t.page.getByRole("dialog").waitFor({ state: "hidden", timeout: 5000 });
            await t.page.locator("[data-testid=ouvrir-volet]").click();
            await t.page.getByRole("dialog").getByText("Détail du créneau").waitFor({ timeout: 5000 });
            await t.page.getByRole("button", { name: "Fermer la fenêtre" }).click();
            await t.page.getByRole("dialog").waitFor({ state: "hidden", timeout: 5000 });
        });
        await t.step("navigation : lien courant marqué", async () => {
            // Sans session, l'en-tête n'a pas de navigation (elle dépend du rôle).
            t.expect(await t.page.locator("header nav").count() === 0, "pas de navigation sans session");
            await t.shot("charte", "Page /charte-graphique");
        });
    }
};

// Connexion : choix du profil (3 boutons, pas de navigation dans l'en-tête), formulaire sans sélecteur de rôle,
// redirections (racine et rôle inconnu).

const chemin = (t) => new URL(t.page.url()).pathname;

export default {
    title: "Connexion par profil",
    async run(t) {
        await t.step("choix du profil sans navigation", async () => {
            await t.page.goto(t.base, { waitUntil: "load" });
            await t.page.locator("[data-testid=role-etudiant]").waitFor({ timeout: 15000 });
            for (const role of ["etudiant", "enseignant", "gestionnaire"]) {
                t.expect(await t.page.locator(`[data-testid=role-${role}]`).count() === 1, `bouton « ${role} » manquant`);
            }
            t.expect(await t.page.locator("header nav").count() === 0, "l'en-tête ne doit pas avoir de navigation");
            t.expect(await t.page.locator("[role=separator]").count() === 1, "séparateur vertical attendu");
            await t.shot("choix-profil", "Choix du profil");
        });
        await t.step("les deux boutons de gauche sont l'un au-dessus de l'autre, l'élève à droite", async () => {
            const boite = (role) => t.page.locator(`[data-testid=role-${role}]`).boundingBox();
            const [ens, ges, etu] = await Promise.all([boite("enseignant"), boite("gestionnaire"), boite("etudiant")]);
            t.expect(ens.y + ens.height < ges.y, "un espace est attendu entre les deux boutons de gauche");
            t.expect(etu.x > ens.x + ens.width, "le bouton Étudiant doit être à droite de la barre");
        });
        await t.step("formulaire du profil choisi, sans sélecteur", async () => {
            await t.page.locator("[data-testid=role-etudiant]").click();
            await t.page.locator("[data-testid=titre]", { hasText: "Étudiant" }).waitFor({ timeout: 10000 });
            t.expect(chemin(t) === "/connexion/etudiant", `adresse inattendue : ${t.page.url()}`);
            t.expect(await t.page.locator("select").count() === 0, "aucun sélecteur de rôle attendu");
            t.expect(await t.page.getByLabel("Adresse e-mail").count() === 1, "champ e-mail attendu");
            t.expect(await t.page.getByLabel("Mot de passe").count() === 1, "champ mot de passe attendu");
            await t.shot("formulaire", "Formulaire de connexion Étudiant");
        });
        await t.step("envoi : message tant que la connexion n'existe pas", async () => {
            await t.page.getByLabel("Adresse e-mail").fill("a@b.fr");
            await t.page.getByLabel("Mot de passe").fill("x");
            await t.page.getByRole("button", { name: "Se connecter" }).click();
            await t.page.locator("[data-testid=message]").waitFor({ timeout: 5000 });
        });
        await t.step("rôle inconnu et autre page : retour à /connexion", async () => {
            await t.page.goto(`${t.base}connexion/administrateur`, { waitUntil: "load" });
            await t.page.locator("[data-testid=role-etudiant]").waitFor({ timeout: 15000 });
            t.expect(chemin(t) === "/connexion", `adresse inattendue : ${t.page.url()}`);
        });
    }
};

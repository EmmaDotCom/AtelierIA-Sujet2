// Connexion : choix du profil (3 boutons, pas de navigation dans l'en-tête), formulaire sans sélecteur de rôle,
// ouverture de la session de maquette et redirections (racine et rôle inconnu).
import { attendreHydratation, chemin, ouvrir } from "../aides.js";

export default {
    title: "Connexion par profil",
    async run(t) {
        await t.step("choix du profil sans navigation", async () => {
            await ouvrir(t, "");
            await t.page.locator("[data-testid=role-etudiant]").waitFor({ timeout: 15000 });
            for (const role of ["etudiant", "enseignant", "gestionnaire"]) {
                t.expect(await t.page.locator(`[data-testid=role-${role}]`).count() === 1, `bouton « ${role} » manquant`);
            }
            t.expect(await t.page.locator("header nav").count() === 0, "l'en-tête ne doit pas avoir de navigation");
            t.expect(await t.page.locator("[role=separator]").count() === 1, "séparateur vertical attendu");
            await t.shot("choix-profil", "Choix du profil");
        });
        await t.step("les deux boutons de gauche se partagent la hauteur du bouton de droite", async () => {
            const boite = (role) => t.page.locator(`[data-testid=role-${role}]`).boundingBox();
            const [ens, ges, etu] = await Promise.all([boite("enseignant"), boite("gestionnaire"), boite("etudiant")]);
            t.expect(ens.y + ens.height < ges.y, "un espace est attendu entre les deux boutons de gauche");
            t.expect(Math.abs(ens.y - etu.y) < 2 && Math.abs(ges.y + ges.height - (etu.y + etu.height)) < 2, "les boutons de gauche doivent atteindre le haut et le bas du bouton de droite");
            t.expect(etu.x > ens.x + ens.width, "le bouton Étudiant doit être à droite de la barre");
        });
        await t.step("formulaire du profil choisi, sans sélecteur", async () => {
            await t.page.locator("[data-testid=role-etudiant]").click();
            await t.page.locator("[data-testid=titre]", { hasText: "Étudiant" }).waitFor({ timeout: 10000 });
            await attendreHydratation(t);
            t.expect(chemin(t) === "/connexion/etudiant", `adresse inattendue : ${t.page.url()}`);
            t.expect(await t.page.locator("select").count() === 0, "aucun sélecteur de rôle attendu");
            await t.shot("formulaire", "Formulaire de connexion Étudiant");
        });
        await t.step("champs vides : message d'erreur, pas de connexion", async () => {
            await t.page.getByRole("button", { name: "Se connecter" }).click();
            await t.page.locator("[data-testid=erreur-connexion]").waitFor({ timeout: 5000 });
            t.expect(chemin(t) === "/connexion/etudiant", "ne doit pas quitter la page");
        });
        await t.step("champs remplis : tableau de bord avec navigation du rôle", async () => {
            await t.page.getByLabel("Adresse e-mail").fill("camille@exemple.fr");
            await t.page.getByLabel("Mot de passe").fill("motdepasse");
            await t.page.getByRole("button", { name: "Se connecter" }).click();
            await t.page.waitForURL("**/tableau-de-bord", { timeout: 10000 });
            await t.page.locator("[data-testid=profil]", { hasText: "Étudiant" }).waitFor({ timeout: 5000 });
            t.expect(await t.page.locator("header nav a").count() === 5, "5 liens attendus pour un étudiant");
        });
        await t.step("rôle inconnu : retour à /connexion après déconnexion", async () => {
            await t.page.context().clearCookies();
            await ouvrir(t, "connexion/administrateur");
            await t.page.locator("[data-testid=role-etudiant]").waitFor({ timeout: 15000 });
            t.expect(chemin(t) === "/connexion", `adresse inattendue : ${t.page.url()}`);
        });
    }
};

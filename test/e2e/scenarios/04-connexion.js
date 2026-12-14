// Connexion par profil, branchée sur l'API (POST /api/auth/connexion) : choix du profil (3 boutons + lien administrateur, pas de navigation
// dans l'en-tête), formulaire sans sélecteur de rôle, refus d'un mauvais mot de passe ou d'un compte d'un autre rôle, ouverture de la session,
// déconnexion et redirections (racine et rôle inconnu). Mode simulé ou réel de l'API : voir test/e2e/harness.js.
import { attendreHydratation, chemin, comptePour, ouvrir } from "../aides.js";

const attendre = (t, testid) => t.page.locator(`[data-testid=${testid}]`).waitFor({ timeout: 15000 });

// Remplit le formulaire de connexion affiché et l'envoie.
async function remplirEtEnvoyer(t, compte, motDePasse = compte.motDePasse) {
    await t.page.getByLabel("Adresse e-mail").fill(compte.email);
    await t.page.getByLabel("Mot de passe").fill(motDePasse);
    await t.page.getByRole("button", { name: "Se connecter" }).click();
}

// Choix du profil : boutons, mise en page, lien administrateur.
async function etapesChoixProfil(t) {
    await t.step("choix du profil sans navigation", async () => {
        await ouvrir(t, "");
        await attendre(t, "role-etudiant");
        for (const role of ["etudiant", "enseignant", "gestionnaire", "admin"]) {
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
}

// Refus : champs vides, mauvais mot de passe (message de l'API), compte d'un autre rôle (session refermée).
async function etapesRefus(t) {
    await t.step("champs vides : message d'erreur, pas de connexion", async () => {
        await t.page.getByRole("button", { name: "Se connecter" }).click();
        await attendre(t, "erreur-connexion");
        t.expect(chemin(t) === "/connexion/etudiant", "ne doit pas quitter la page");
    });
    const etudiant = await comptePour(t, "etudiant");
    await t.step("mauvais mot de passe : message de l'API, pas de session", async () => {
        await remplirEtEnvoyer(t, etudiant, "mauvais-mot-de-passe");
        await t.page.locator("[data-testid=erreur-connexion]", { hasText: "incorrect" }).waitFor({ timeout: 15000 });
        t.expect(chemin(t) === "/connexion/etudiant", "ne doit pas quitter la page");
        t.expect((await t.page.request.get(`${t.base}api/profil`)).status() === 401, "aucune session ne doit être ouverte");
    });
    await t.step("compte étudiant sur le formulaire gestionnaire : refusé, session refermée", async () => {
        await ouvrir(t, "connexion/gestionnaire");
        await remplirEtEnvoyer(t, etudiant);
        await t.page.locator("[data-testid=erreur-connexion]", { hasText: "n'est pas un compte gestionnaire" }).waitFor({ timeout: 15000 });
        t.expect((await t.page.request.get(`${t.base}api/profil`)).status() === 401, "la session ouverte à tort doit être refermée");
        await t.shot("mauvais-profil", "Compte d'un autre rôle refusé");
    });
}

// Succès : tableau de bord avec la navigation du rôle, déconnexion, accès administrateur.
async function etapesSucces(t) {
    await t.step("bon profil : tableau de bord avec navigation du rôle", async () => {
        await ouvrir(t, "connexion/etudiant");
        await remplirEtEnvoyer(t, await comptePour(t, "etudiant"));
        await t.page.waitForURL("**/tableau-de-bord", { timeout: 15000 });
        await t.page.locator("[data-testid=profil]", { hasText: "Étudiant" }).waitFor({ timeout: 5000 });
        t.expect(await t.page.locator("header nav a").count() === 5, "5 liens attendus pour un étudiant");
    });
    await t.step("déconnexion : retour au choix du profil, session fermée", async () => {
        await ouvrir(t, "compte");
        await t.page.locator("[data-testid=deconnexion]").click();
        await t.page.waitForURL("**/connexion", { timeout: 15000 });
        t.expect((await t.page.request.get(`${t.base}api/profil`)).status() === 401, "la session doit être fermée");
    });
    await t.step("administrateur : lien dédié, tableau de bord avec 8 liens dont Rôles", async () => {
        await ouvrir(t, "connexion");
        await t.page.locator("[data-testid=role-admin]").click();
        await t.page.locator("[data-testid=titre]", { hasText: "Administrateur" }).waitFor({ timeout: 10000 });
        await attendreHydratation(t);
        await remplirEtEnvoyer(t, await comptePour(t, "admin"));
        await t.page.waitForURL("**/tableau-de-bord", { timeout: 15000 });
        t.expect(await t.page.locator("header nav a").count() === 8, "8 liens attendus pour un admin");
        t.expect(await t.page.locator("header nav a", { hasText: "Rôles" }).count() === 1, "lien Rôles attendu");
    });
}

export default {
    title: "Connexion par profil",
    // Refus volontaires de l'API (401) : Chrome les écrit en console, ce n'est pas un défaut.
    erreursConsoleAttendues: [/Failed to load resource: the server responded with a status of (401|403)/],
    async run(t) {
        await etapesChoixProfil(t);
        await etapesRefus(t);
        await etapesSucces(t);
        await t.step("rôle inconnu : retour à /connexion", async () => {
            await t.page.request.post(`${t.base}api/auth/deconnexion`);
            await ouvrir(t, "connexion/administrateur");
            await attendre(t, "role-etudiant");
            t.expect(chemin(t) === "/connexion", `adresse inattendue : ${t.page.url()}`);
        });
    }
};

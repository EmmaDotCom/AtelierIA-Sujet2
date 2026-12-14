// Connexion, session, profil, rôles et création de comptes (tickets T-14, T-15, T-21, T-22), de bout en bout,
// sur le projet Supabase DE TEST (.env, garde-fou SUPABASE_PROJET_TEST) avec de vrais comptes créés puis nettoyés.
// Version d'Emma (archive/emma/test/e2e/scenarios/04-connexion.js) adaptée aux pages de Xavier : connexion par /connexion/<rôle>,
// profil sur /compte, rôles sur /gestion/roles. Ne tourne qu'avec un .env (mode « reelle » de l'API, voir test/e2e/harness.js).
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../harness.js";
import { attendreHydratation } from "../aides.js";
import { preparer, creerUtilisateur, nettoyer } from "../../db/outils.js";

// Appelle l'API avec les cookies du navigateur de test ; renvoie { statut, corps }.
async function api(t, methode, chemin, donnees) {
    const reponse = await t.page.request.fetch(`${t.base}${chemin}`, { method: methode, data: donnees });
    const corps = await reponse.json().catch(() => null);
    return { statut: reponse.status(), corps };
}

// Remplit et envoie le formulaire de connexion du profil étudiant.
async function formulaireConnexion(t, email, motDePasse) {
    await t.page.goto(`${t.base}connexion/etudiant`, { waitUntil: "load" });
    await attendreHydratation(t); // un clic avant la fin de l'hydratation serait ignoré
    await t.page.getByLabel("Adresse e-mail").fill(email);
    await t.page.getByLabel("Mot de passe").fill(motDePasse);
    await t.page.getByRole("button", { name: "Se connecter" }).click();
}

// Sans session : API en 401, page protégée renvoyée vers la connexion, mauvais mot de passe refusé, limite de tentatives.
async function etapesSansSession(t, etudiant) {
    await t.step("sans session : GET /api/profil -> 401 NON_CONNECTE", async () => {
        const r = await api(t, "GET", "api/profil");
        t.expect(r.statut === 401 && r.corps?.data?.code === "NON_CONNECTE", `reçu ${r.statut} ${r.corps?.data?.code}`);
    });
    await t.step("page protégée sans session : renvoi vers /connexion", async () => {
        await t.page.goto(`${t.base}compte`, { waitUntil: "load" });
        t.expect(new URL(t.page.url()).pathname === "/connexion", `URL inattendue : ${t.page.url()}`);
    });
    await t.step("mauvais mot de passe : message français, pas de session", async () => {
        await formulaireConnexion(t, etudiant.email, "mauvais-mot-de-passe");
        const texte = await t.page.locator("[data-testid=erreur-connexion]").textContent({ timeout: 15000 });
        t.expect(texte.includes("incorrect"), `message inattendu : ${texte}`);
        await t.shot("connexion-refusee", "Mauvais mot de passe : message d'erreur de l'API");
    });
    await t.step("6e tentative en 1 minute sur la même adresse : 429 TROP_DE_TENTATIVES", async () => {
        const inconnue = `inconnue-${Date.now()}@example.com`;
        const statuts = [];
        for (let i = 0; i < 6; i += 1) {
            statuts.push((await api(t, "POST", "api/auth/connexion", { email: inconnue, motDePasse: "x" })).statut);
        }
        t.expect(statuts.slice(0, 5).every((s) => s === 401) && statuts[5] === 429, `statuts : ${statuts.join(", ")}`);
    });
}

// Étudiant connecté par la page : profil affiché, cookie httpOnly, pas le droit de changer un rôle, déconnexion.
async function etapesEtudiant(t, etudiant, admin) {
    await t.step("connexion étudiant par la page : tableau de bord, puis profil avec rôle et quota 0 / 2", async () => {
        await formulaireConnexion(t, etudiant.email, etudiant.motDePasse);
        await t.page.waitForURL("**/tableau-de-bord", { timeout: 15000 });
        await t.page.goto(`${t.base}compte`, { waitUntil: "load" });
        const role = await t.page.locator("[data-testid=role]").textContent({ timeout: 15000 });
        t.expect(role === "Étudiant", `rôle : ${role}`);
        t.expect((await t.page.locator("[data-testid=quota]").textContent()).includes("0 / 2"), "quota 0 / 2 attendu");
        t.expect(await t.page.locator("header nav a", { hasText: "Rôles" }).count() === 0, "pas de gestion des rôles pour un étudiant");
        await t.shot("profil-etudiant", "Profil d'un étudiant connecté : rôle, quota, permissions");
    });
    await t.step("cookie de session httpOnly, SameSite=Lax (invisible pour le JavaScript de la page)", async () => {
        const cookie = (await t.context.cookies()).find((c) => c.name === "resa_acces");
        t.expect(cookie?.httpOnly === true && cookie?.sameSite === "Lax", `cookie : ${JSON.stringify(cookie)}`);
        t.expect(!(await t.page.evaluate(() => document.cookie)).includes("resa_acces"), "document.cookie ne doit pas voir la session");
    });
    await t.step("étudiant qui change un rôle : 403 PERMISSION_MANQUANTE", async () => {
        const r = await api(t, "PATCH", `api/profils/${admin.id}/role`, { role: "etudiant" });
        t.expect(r.statut === 403 && r.corps?.data?.code === "PERMISSION_MANQUANTE", `reçu ${r.statut} ${r.corps?.data?.code}`);
    });
    await t.step("déconnexion : retour à la connexion, puis 401", async () => {
        await t.page.locator("[data-testid=deconnexion]").click();
        await t.page.waitForURL("**/connexion", { timeout: 15000 });
        t.expect((await api(t, "GET", "api/profil")).statut === 401, "la session doit être fermée");
    });
}

// Admin : change un rôle par la page, ne peut pas changer le sien, crée des comptes (règles du mot de passe et doublon).
async function etapesAdmin(t, ctx, admin, etudiant) {
    await t.step("admin : change l'étudiant en enseignant depuis la page", async () => {
        t.expect((await api(t, "POST", "api/auth/connexion", { email: admin.email, motDePasse: admin.motDePasse })).statut === 200, "connexion admin");
        await t.page.goto(`${t.base}gestion/roles`, { waitUntil: "load" });
        await attendreHydratation(t);
        await t.page.locator(`[data-testid="modifier-${etudiant.id}"]`).click({ timeout: 15000 });
        await t.page.locator("[data-testid=choix-role]").selectOption("enseignant");
        await t.page.locator("[data-testid=confirmer-role]").click();
        await t.page.locator("[data-testid=message]", { hasText: "Rôle de Test etudiant : Enseignant." }).waitFor({ timeout: 15000 });
        // Ligne repérée par l'identifiant du compte (le bouton « modifier-<id> ») : plusieurs comptes de test gardent le même nom.
        const ligne = t.page.locator("[data-testid=tableau-roles] tbody tr").filter({ has: t.page.locator(`[data-testid="modifier-${etudiant.id}"]`) });
        t.expect((await ligne.textContent()).includes("Enseignant"), "rôle affiché après changement");
        await t.shot("gestion-roles", "Admin : rôle de l'étudiant passé à Enseignant");
    });
    await t.step("admin : son propre rôle -> 409 PROPRE_ROLE", async () => {
        const r = await api(t, "PATCH", `api/profils/${admin.id}/role`, { role: "etudiant" });
        t.expect(r.statut === 409 && r.corps?.data?.code === "PROPRE_ROLE", `reçu ${r.statut} ${r.corps?.data?.code}`);
    });
    await t.step("création de compte : 9 caractères -> 400, 10 -> 201, même adresse -> 409", async () => {
        const email = `cree-${Date.now()}@example.com`;
        const corps = { email, nom: "Compte créé", role: "admin" };
        t.expect((await api(t, "POST", "api/comptes", { ...corps, motDePasse: "123456789" })).statut === 400, "9 caractères refusés");
        const cree = await api(t, "POST", "api/comptes", { ...corps, motDePasse: "1234567890" });
        t.expect(cree.statut === 201, `création : ${cree.statut} ${cree.corps?.message}`);
        ctx.crees.push(cree.corps?.id);
        const doublon = await api(t, "POST", "api/comptes", { ...corps, motDePasse: "1234567890" });
        t.expect(doublon.statut === 409 && doublon.corps?.data?.code === "EMAIL_DEJA_UTILISE", `doublon : ${doublon.statut}`);
    });
}

// Gestionnaire : limité à étudiant/enseignant ; compte désactivé : connexion refusée.
async function etapesGestionnaireEtDesactive(t, ctx, gestionnaire, desactive) {
    await t.step("gestionnaire : créer un admin -> 403 ROLE_NON_AUTORISE ; un enseignant -> 201", async () => {
        await api(t, "POST", "api/auth/deconnexion");
        t.expect((await api(t, "POST", "api/auth/connexion", { email: gestionnaire.email, motDePasse: gestionnaire.motDePasse })).statut === 200, "connexion gestionnaire");
        const corps = { email: `cree-g-${Date.now()}@example.com`, nom: "Par gestionnaire", motDePasse: "1234567890" };
        const admin = await api(t, "POST", "api/comptes", { ...corps, role: "admin" });
        t.expect(admin.statut === 403 && admin.corps?.data?.code === "ROLE_NON_AUTORISE", `reçu ${admin.statut} ${admin.corps?.data?.code}`);
        const enseignant = await api(t, "POST", "api/comptes", { ...corps, role: "enseignant" });
        t.expect(enseignant.statut === 201, `reçu ${enseignant.statut}`);
        ctx.crees.push(enseignant.corps?.id);
    });
    await t.step("compte désactivé : connexion refusée (403 COMPTE_DESACTIVE), aucun cookie gardé", async () => {
        await api(t, "POST", "api/auth/deconnexion");
        const r = await api(t, "POST", "api/auth/connexion", { email: desactive.email, motDePasse: desactive.motDePasse });
        t.expect(r.statut === 403 && r.corps?.data?.code === "COMPTE_DESACTIVE", `reçu ${r.statut} ${r.corps?.data?.code}`);
        t.expect(!(await t.context.cookies()).some((c) => c.name === "resa_acces"), "aucun cookie de session");
    });
}

export default {
    title: "API réelle : connexion, session, rôles et création de comptes (projet Supabase de test)",
    mode: "reelle",
    // Refus volontaires de l'API (401, 403, 409, 429) : Chrome les écrit en console, ce n'est pas un défaut.
    erreursConsoleAttendues: [/Failed to load resource: the server responded with a status of (401|403|409|429)/],
    async run(t) {
        // Le lanceur E2E ne lit pas .env ; le serveur Nuxt, lui, le lit seul. On le charge pour créer les comptes de test.
        const fichierEnv = path.join(ROOT, ".env");
        if (fs.existsSync(fichierEnv)) {
            process.loadEnvFile(fichierEnv);
        }
        const ctx = await preparer();
        try {
            const etudiant = await creerUtilisateur(ctx, "etudiant");
            const admin = await creerUtilisateur(ctx, "admin");
            const gestionnaire = await creerUtilisateur(ctx, "gestionnaire");
            const desactive = await creerUtilisateur(ctx, "enseignant", { actif: false });
            await etapesSansSession(t, etudiant);
            await etapesEtudiant(t, etudiant, admin);
            await etapesAdmin(t, ctx, admin, etudiant);
            await etapesGestionnaireEtDesactive(t, ctx, gestionnaire, desactive);
        } finally {
            ctx.crees = ctx.crees.filter(Boolean);
            await nettoyer(ctx);
        }
    }
};

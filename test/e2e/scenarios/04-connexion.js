// Connexion, session, profil, rôles et création de comptes (tickets T-14, T-15, T-21, T-22), de bout en bout,
// sur le projet Supabase DE TEST (.env, garde-fou SUPABASE_PROJET_TEST) avec de vrais comptes créés puis nettoyés.
// Pages utilisées : pages de test d'Emma (connexion-Emma, profil-Emma).
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../harness.js";
import { preparer, creerUtilisateur, nettoyer } from "../../db/outils.js";

// Appelle l'API avec les cookies du navigateur de test ; renvoie { statut, corps }.
async function api(t, methode, chemin, donnees) {
    const reponse = await t.page.request.fetch(`${t.base}${chemin}`, { method: methode, data: donnees });
    const corps = await reponse.json().catch(() => null);
    return { statut: reponse.status(), corps };
}

// Remplit et envoie le formulaire de la page de connexion de test.
async function formulaireConnexion(t, email, motDePasse) {
    await t.page.goto(`${t.base}connexion-Emma`, { waitUntil: "load" });
    // Attend que la page soit prête (bouton activé après le montage de Vue) avant de remplir le formulaire.
    await t.page.locator("[data-testid=valider]:enabled").waitFor({ timeout: 15000 });
    await t.page.locator("[data-testid=email]").fill(email);
    await t.page.locator("[data-testid=mot-de-passe]").fill(motDePasse);
    await t.page.locator("[data-testid=valider]").click();
}

// Sans session : API en 401, page protégée renvoyée vers la connexion, mauvais mot de passe refusé, limite de tentatives.
async function etapesSansSession(t, etudiant) {
    await t.step("sans session : GET /api/profil -> 401 NON_CONNECTE", async () => {
        const r = await api(t, "GET", "api/profil");
        t.expect(r.statut === 401 && r.corps?.data?.code === "NON_CONNECTE", `reçu ${r.statut} ${r.corps?.data?.code}`);
    });
    await t.step("page protégée sans session : renvoi vers /connexion-Emma", async () => {
        await t.page.goto(`${t.base}profil-Emma`, { waitUntil: "load" });
        t.expect(t.page.url().endsWith("/connexion-Emma"), `URL inattendue : ${t.page.url()}`);
    });
    await t.step("mauvais mot de passe : message français, pas de session", async () => {
        await formulaireConnexion(t, etudiant.email, "mauvais-mot-de-passe");
        const texte = await t.page.locator("[data-testid=erreur]").textContent({ timeout: 15000 });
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
    await t.step("connexion étudiant par la page : profil, badge et quota 0 / 2", async () => {
        await formulaireConnexion(t, etudiant.email, etudiant.motDePasse);
        await t.page.waitForURL("**/profil-Emma", { timeout: 15000 });
        const badge = await t.page.locator("[data-testid=badge-role]").textContent({ timeout: 15000 });
        t.expect(badge === "Étudiant", `badge : ${badge}`);
        t.expect((await t.page.locator("[data-testid=quota]").textContent()).includes("0 / 2"), "quota 0 / 2 attendu");
        t.expect(await t.page.locator("[data-testid=table-profils]").count() === 0, "la gestion des rôles ne doit pas s'afficher");
        await t.shot("profil-etudiant", "Profil d'un étudiant connecté : badge de rôle, quota");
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
        await t.page.waitForURL("**/connexion-Emma", { timeout: 15000 });
        t.expect((await api(t, "GET", "api/profil")).statut === 401, "la session doit être fermée");
    });
}

// Admin : change un rôle par la page, ne peut pas changer le sien, crée des comptes (règles du mot de passe et doublon).
async function etapesAdmin(t, ctx, admin, etudiant) {
    await t.step("admin : change l'étudiant en enseignant depuis la page", async () => {
        t.expect((await api(t, "POST", "api/auth/connexion", { email: admin.email, motDePasse: admin.motDePasse })).statut === 200, "connexion admin");
        await t.page.goto(`${t.base}profil-Emma`, { waitUntil: "load" });
        const ligne = t.page.locator(`[data-testid="profil-${etudiant.id}"]`);
        await ligne.locator("[data-testid=choix-role]").selectOption("enseignant", { timeout: 15000 });
        await ligne.locator("[data-testid=appliquer-role]").click();
        await t.page.locator("[data-testid=message]", { hasText: "Rôle mis à jour" }).waitFor({ timeout: 15000 });
        t.expect(await ligne.locator("[data-testid=role-actuel]").textContent() === "Enseignant", "rôle affiché après changement");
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
    title: "Connexion, session, rôles et création de comptes (projet Supabase de test)",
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

// Parcours administrateur (API SIMULÉE, voir test/e2e/api-simulee.js) : gestion des rôles branchée sur GET /api/profils et
// PATCH /api/profils/:id/role (règles réelles de server/utils/regles/roles.js), quotas (GET et PATCH /api/roles), création de comptes avec tous les rôles
// et message d'erreur de l'API (e-mail déjà utilisé). Le même parcours sur la vraie base est dans 08-api-connexion.js.
import { chemin, ouvrir, ouvrirEnTantQue } from "../aides.js";

const attendre = (t, testid) => t.page.locator(`[data-testid=${testid}]`).waitFor({ timeout: 15000 });
const NADIA = "00000000-0000-4000-8000-000000000005"; // enseignante fictive, rôle rétabli à la fin du scénario
const ALEX = "00000000-0000-4000-8000-000000000006"; // l'admin connecté : ne peut pas changer son propre rôle

// Rôles : liste réelle, son propre rôle verrouillé, changement et rétablissement.
async function etapesRoles(t) {
    await t.step("tableau de bord et menu de l'administrateur", async () => {
        await ouvrirEnTantQue(t, "admin", "tableau-de-bord");
        await t.page.getByText("Demandes en attente").first().waitFor({ timeout: 15000 });
        t.expect(await t.page.locator("header nav a").count() === 8, "8 liens attendus");
        t.expect(await t.page.locator("[data-testid=profil]", { hasText: "Alex Admin (Administrateur)" }).count() === 1, "nom réel et rôle dans l'en-tête");
    });
    await t.step("rôles : liste des personnes lue dans l'API, son propre rôle verrouillé", async () => {
        await ouvrir(t, "gestion/roles");
        await attendre(t, "tableau-roles");
        await t.page.locator(`[data-testid=modifier-${NADIA}]`).waitFor({ timeout: 15000 });
        t.expect((await t.page.locator("[data-testid=tableau-roles] tbody tr").count()) >= 7, "au moins 7 personnes");
        t.expect(await t.page.locator(`[data-testid=modifier-${ALEX}]`).isDisabled(), "le bouton de son propre rôle doit être désactivé");
        await t.shot("roles", "Rôles : liste réelle des personnes");
    });
    await t.step("rôles : changement d'un rôle, puis rétablissement", async () => {
        for (const [role, libelle] of [["etudiant", "Étudiant"], ["enseignant", "Enseignant"]]) {
            await t.page.locator(`[data-testid=modifier-${NADIA}]`).click();
            await t.page.locator("[data-testid=choix-role]").selectOption(role);
            await attendre(t, "avertissement");
            await t.page.locator("[data-testid=confirmer-role]").click();
            await t.page.locator("[data-testid=message]", { hasText: `Rôle de Nadia Haddad : ${libelle}.` }).waitFor({ timeout: 15000 });
            const ligne = t.page.locator("[data-testid=tableau-roles] tbody tr", { hasText: "Nadia Haddad" });
            t.expect((await ligne.textContent()).includes(libelle), `rôle ${libelle} attendu dans la liste`);
        }
        await t.shot("roles-change", "Rôle changé puis rétabli, avec le journal de la visite");
    });
    await t.step("quotas : valeur invalide refusée, puis enregistrée par l'API et rétablie", async () => {
        await t.page.locator("[data-testid=quota-etudiant]").fill("0");
        await t.page.locator("[data-testid=quota-enregistrer]").click();
        await t.page.getByText("Chaque quota doit être un entier d'au moins 1.").waitFor({ timeout: 5000 });
        for (const valeur of ["3", "2"]) {
            await t.page.locator("[data-testid=quota-etudiant]").fill(valeur);
            await t.page.locator("[data-testid=quota-enregistrer]").click();
            await t.page.locator("[data-testid=message]", { hasText: "Quotas enregistrés." }).waitFor({ timeout: 15000 });
            t.expect(await t.page.locator("[data-testid=quota-etudiant]").inputValue() === valeur, `quota étudiant ${valeur} relu depuis l'API`);
        }
    });
}

// Comptes : les 4 rôles proposés, création, puis refus d'une adresse déjà utilisée (message de l'API).
async function etapesComptes(t) {
    await t.step("comptes : l'admin peut attribuer les 4 rôles", async () => {
        await ouvrir(t, "gestion/comptes");
        await attendre(t, "compte-creer");
        t.expect(await t.page.locator("[data-testid=compte-role] option").count() === 4, "4 rôles attribuables par un admin");
    });
    await t.step("comptes : création réussie, puis même adresse refusée par l'API", async () => {
        const remplir = async () => {
            await t.page.locator("[data-testid=compte-email]").fill("nouveau.compte@exemple.fr");
            await t.page.locator("[data-testid=compte-nom]").fill("Nouveau Compte");
            await t.page.locator("[data-testid=compte-mdp]").fill("1234567890");
            await t.page.locator("[data-testid=compte-creer]").click();
        };
        await remplir();
        await t.page.locator("[data-testid=message]", { hasText: "Compte créé pour nouveau.compte@exemple.fr" }).waitFor({ timeout: 15000 });
        await remplir();
        await t.page.locator("[data-testid=erreur]", { hasText: "déjà utilisée" }).waitFor({ timeout: 15000 });
        await t.shot("comptes", "Création de compte : adresse déjà utilisée");
    });
    await t.step("compte : profil réel, déconnexion", async () => {
        await ouvrir(t, "compte");
        await attendre(t, "role");
        t.expect((await t.page.locator("[data-testid=role]").textContent()) === "Administrateur", "rôle affiché");
        t.expect((await t.page.locator("[data-testid=permissions]").textContent()).includes("gerer_roles"), "permissions de l'API affichées");
        await t.page.locator("[data-testid=deconnexion]").click();
        await t.page.waitForURL("**/connexion", { timeout: 15000 });
        await ouvrir(t, "gestion/roles");
        t.expect(chemin(t) === "/connexion", "sans session, l'écran des rôles renvoie à la connexion");
    });
}

export default {
    title: "Parcours administrateur (API simulée)",
    mode: "simulee",
    // Une visite sans session déclenche un 401 volontaire sur /api/profil.
    erreursConsoleAttendues: [/Failed to load resource: the server responded with a status of (401|403|409)/],
    async run(t) {
        await etapesRoles(t);
        await etapesComptes(t);
    }
};

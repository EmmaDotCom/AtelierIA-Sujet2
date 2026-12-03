// Parcours gestionnaire : demandes, emploi du temps, rôles et quotas, ressources, historique (lecture seule, export CSV).
import { chemin, ouvrir, ouvrirEnTantQue } from "../aides.js";

const attendre = (t, testid) => t.page.locator(`[data-testid=${testid}]`).waitFor({ timeout: 15000 });
const lignes = (t, testid) => t.page.locator(`[data-testid=${testid}] tbody tr`).count();

// Partie 1 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie1(t) {
    await t.step("tableau de bord et menu du gestionnaire", async () => {
        await ouvrirEnTantQue(t, "gestionnaire", "tableau-de-bord");
        await t.page.getByText("Demandes en attente").first().waitFor({ timeout: 15000 });
        t.expect(await t.page.locator("header nav a").count() === 7, "7 liens attendus");
        await t.shot("tableau-de-bord", "Tableau de bord gestionnaire");
    });
    await t.step("demandes : valider, refuser (motif obligatoire)", async () => {
        await ouvrir(t, "gestion/demandes");
        await attendre(t, "tableau-demandes");
        t.expect(await lignes(t, "tableau-demandes") === 3, "3 demandes en attente");
        await t.page.locator("[data-testid=valider-127]").click();
        await attendre(t, "message");
        t.expect(await lignes(t, "tableau-demandes") === 2, "2 demandes après validation");
        await t.page.locator("[data-testid=refuser-128]").click();
        await t.page.locator("[data-testid=confirmer-refus]").click();
        await t.page.getByText("Indiquez le motif du refus.").waitFor({ timeout: 5000 });
        await t.page.locator("[data-testid=champ-motif]").fill("Salle indisponible");
        await t.page.locator("[data-testid=confirmer-refus]").click();
        await t.page.getByRole("dialog").waitFor({ state: "hidden", timeout: 5000 });
        t.expect(await lignes(t, "tableau-demandes") === 1, "1 demande après refus");
    });
    await t.step("emploi du temps : volet de détail au clic, filtre par ressource", async () => {
        await ouvrir(t, "gestion/planning");
        await attendre(t, "planning");
        await t.page.locator("[data-testid=planning] .creneau", { hasText: "Labo TP 2" }).first().click();
        await attendre(t, "detail");
        t.expect(await t.page.locator("[data-testid=detail-valider]").count() === 1, "une demande peut être validée depuis le volet");
        await t.shot("planning-volet", "Emploi du temps avec volet");
        await t.page.locator("[data-testid=detail-valider]").click();
        await t.page.getByRole("dialog").waitFor({ state: "hidden", timeout: 5000 });
        await t.page.locator("[data-testid=filtre-ressource]").selectOption({ label: "Salle B" });
        const nombre = await t.page.locator("[data-testid=planning] .creneau").count();
        t.expect(nombre === 3, `3 créneaux Salle B attendus, trouvés : ${nombre}`);
    });
}

// Partie 2 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie2(t) {
    await t.step("rôles : avertissement de quota au changement de rôle, puis journal", async () => {
        await ouvrir(t, "gestion/roles");
        await attendre(t, "tableau-roles");
        await t.page.locator("[data-testid=modifier-3]").click();
        await t.page.locator("[data-testid=choix-role]").selectOption("etudiant");
        await attendre(t, "avertissement");
        await t.page.locator("[data-testid=confirmer-role]").click();
        await attendre(t, "message");
        t.expect((await t.page.locator("[data-testid=tableau-roles]").textContent()).includes("Marc Durand"), "Marc Durand dans le tableau");
        await t.shot("roles", "Rôles et quotas");
    });
    await t.step("quotas : valeur invalide refusée", async () => {
        await t.page.locator("[data-testid=quota-etudiant]").fill("0");
        await t.page.getByRole("button", { name: "Enregistrer" }).click();
        await t.page.getByText("Chaque quota doit être un entier d'au moins 1.").waitFor({ timeout: 5000 });
    });
    await t.step("ressources : liste, création invalide puis valide, modification, introuvable", async () => {
        await ouvrir(t, "gestion/ressources");
        await attendre(t, "tableau-ressources");
        t.expect(await lignes(t, "tableau-ressources") === 7, "7 ressources");
        await ouvrir(t, "gestion/ressources/nouvelle");
        await t.page.locator("[data-testid=enregistrer]").click();
        await t.page.getByText("Le nom est obligatoire.").waitFor({ timeout: 5000 });
        await t.page.locator("[data-testid=champ-nom]").fill("Salle C");
        await t.page.locator("[data-testid=enregistrer]").click();
        await attendre(t, "message");
        await ouvrir(t, "gestion/ressources/3");
        t.expect(await t.page.locator("[data-testid=champ-nom]").inputValue() === "Labo TP 1", "formulaire prérempli");
        await ouvrir(t, "gestion/ressources/99");
        await attendre(t, "introuvable");
    });
}

// Partie 3 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie3(t) {
    await t.step("historique : lecture seule, filtre, pagination, export CSV", async () => {
        await ouvrir(t, "gestion/historique");
        await attendre(t, "bandeau");
        t.expect(await lignes(t, "tableau-historique") === 5, "5 lignes par page");
        t.expect(await t.page.locator("[data-testid=tableau-historique] button").count() === 0, "aucun bouton d'édition dans l'historique");
        await t.page.getByRole("button", { name: "2", exact: true }).click();
        t.expect(await lignes(t, "tableau-historique") === 5, "page 2 : 5 lignes");
        await t.page.locator("[data-testid=filtre-action]").selectOption({ label: "Annulation" });
        t.expect(await lignes(t, "tableau-historique") === 2, "2 annulations");
        // Un vrai téléchargement fait planter Playwright 1.49 sous Edge (cible de page fermée) : on intercepte le lien et le Blob dans la page.
        await t.page.evaluate(() => {
            const creer = URL.createObjectURL.bind(URL);
            URL.createObjectURL = (blob) => { window.__csv = blob; return creer(blob); };
            HTMLAnchorElement.prototype.click = function capter() { window.__nomFichier = this.download; };
        });
        await t.page.locator("[data-testid=export-csv]").click();
        t.expect(await t.page.evaluate(() => window.__nomFichier) === "historique.csv", "nom du fichier exporté");
        const contenu = await t.page.evaluate(() => window.__csv.text());
        t.expect(contenu.includes("Date et heure (UTC)") && contenu.split("\r\n").length === 3, "CSV : en-tête + 2 lignes filtrées");
        await t.shot("historique", "Historique filtré");
    });
    await t.step("pas d'accès aux réservations personnelles", async () => {
        await ouvrir(t, "reservations/nouvelle");
        await attendre(t, "acces-refuse");
        t.expect(chemin(t) === "/acces-refuse", "redirigé vers l'accès refusé");
    });
}

export default {
    title: "Parcours gestionnaire",
    async run(t) {
        await partie1(t);
        await partie2(t);
        await partie3(t);
    }
};

// Parcours gestionnaire : demandes, emploi du temps, ressources, historique (lecture seule, export CSV), création de comptes
// (étudiant et enseignant seulement) et refus de l'écran des rôles, réservé à l'administrateur (voir 09-parcours-admin.js).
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
        await t.page.getByText("Demande 128 refusée.").waitFor({ timeout: 5000 }); // le refus passe par l'API, puis la liste est relue
        t.expect(await lignes(t, "tableau-demandes") === 1, "1 demande après refus");
    });
    await t.step("emploi du temps : volet de détail au clic, filtre par ressource", async () => {
        await ouvrir(t, "gestion/planning");
        await attendre(t, "planning");
        await t.page.locator("[data-testid=planning] .creneau", { hasText: "Ordinateurs portables" }).first().click(); // 132 : encore en attente (127 et 128 viennent d'être traitées)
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
    await t.step("rôles : écran réservé à l'administrateur, accès refusé au gestionnaire", async () => {
        await ouvrir(t, "gestion/roles");
        await attendre(t, "acces-refuse");
        t.expect(chemin(t) === "/acces-refuse", `adresse inattendue : ${chemin(t)}`);
        t.expect(await t.page.locator("header nav a", { hasText: "Rôles" }).count() === 0, "pas de lien Rôles pour un gestionnaire");
    });
    await t.step("comptes : seulement étudiant et enseignant, champs contrôlés avant l'envoi", async () => {
        await ouvrir(t, "gestion/comptes");
        await attendre(t, "compte-creer");
        t.expect(await t.page.locator("[data-testid=compte-role] option").count() === 2, "2 rôles attribuables par un gestionnaire");
        await t.page.locator("[data-testid=compte-creer]").click();
        await t.page.getByText("Saisissez une adresse e-mail valide.").waitFor({ timeout: 5000 });
        await t.page.getByText("Le nom est obligatoire.").waitFor({ timeout: 5000 });
        await t.page.getByText("au moins 10 caractères").waitFor({ timeout: 5000 });
        await t.shot("comptes", "Création de compte : erreurs de saisie");
    });
    await t.step("ressources : liste, création invalide, refus du serveur, création valide, modification, introuvable", async () => {
        await ouvrir(t, "gestion/ressources");
        await attendre(t, "tableau-ressources");
        t.expect(await lignes(t, "tableau-ressources") === 7, "7 ressources (inactives comprises)");
        await ouvrir(t, "gestion/ressources/nouvelle");
        await t.page.locator("[data-testid=enregistrer]").click();
        await t.page.getByText("Le nom est obligatoire.").waitFor({ timeout: 5000 });
        await t.page.locator("[data-testid=champ-nom]").fill("Salle C");
        await t.page.getByLabel("Type").selectOption("materiel");
        await t.page.getByLabel("Salle de TP").check();
        t.tolerer(/status of 400/); // refus volontaire du serveur : le message doit s'afficher, la console le signale
        await t.page.locator("[data-testid=enregistrer]").click();
        await t.page.locator("[data-testid=erreur]", { hasText: "Seule une salle peut être une salle de TP." }).waitFor({ timeout: 15000 });
        await t.page.getByLabel("Type").selectOption("salle");
        await t.page.locator("[data-testid=enregistrer]").click();
        await t.page.locator("[data-testid=message]", { hasText: "Ressource « Salle C » enregistrée." }).waitFor({ timeout: 15000 });
        await t.shot("ressource-creee", "Ressource créée par l'API");
        await ouvrir(t, "gestion/ressources");
        await attendre(t, "tableau-ressources");
        t.expect(await lignes(t, "tableau-ressources") === 8, "8 ressources après la création");
        await ouvrir(t, "gestion/ressources/3");
        t.expect(await t.page.locator("[data-testid=champ-nom]").inputValue() === "Labo TP 1", "formulaire prérempli");
        await t.page.locator("[data-testid=champ-nom]").fill("Labo TP 1 bis");
        await t.page.locator("[data-testid=enregistrer]").click();
        await t.page.locator("[data-testid=message]", { hasText: "Ressource « Labo TP 1 bis » mise à jour." }).waitFor({ timeout: 15000 });
        await t.page.locator("[data-testid=champ-nom]").fill("Labo TP 1");
        await t.page.locator("[data-testid=enregistrer]").click();
        await t.page.locator("[data-testid=message]", { hasText: "Ressource « Labo TP 1 » mise à jour." }).waitFor({ timeout: 15000 });
        await ouvrir(t, "gestion/ressources/99");
        await attendre(t, "introuvable");
    });
}

// Partie 3 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie3(t) {
    await t.step("historique : lecture seule, filtre, pagination, export CSV", async () => {
        await ouvrir(t, "gestion/historique");
        await attendre(t, "bandeau");
        await t.page.locator("[data-testid=tableau-historique] tbody tr").first().waitFor({ timeout: 15000 }); // l'historique arrive de l'API
        t.expect(await lignes(t, "tableau-historique") === 5, "5 lignes par page");
        t.expect(await t.page.locator("[data-testid=tableau-historique] button").count() === 0, "aucun bouton d'édition dans l'historique");
        await t.page.getByRole("button", { name: "2", exact: true }).click();
        t.expect(await lignes(t, "tableau-historique") === 5, "page 2 : 5 lignes");
        await t.page.locator("[data-testid=filtre-action]").selectOption({ label: "Annulation" });
        // Le serveur simulé garde son état d'un scénario à l'autre (le 05 annule aussi une réservation) : on ne fige donc pas le
        // nombre d'annulations (2 seul, 3 après le 05), on exige qu'il y en ait au moins 2 et que toutes les lignes en soient.
        await t.page.waitForFunction(() => [...document.querySelectorAll("[data-testid=tableau-historique] tbody tr")].every((tr) => tr.textContent.includes("Annulation")), null, { timeout: 5000 });
        const nb = await lignes(t, "tableau-historique");
        t.expect(nb >= 2 && nb <= 5, `au moins 2 annulations, toutes filtrées (${nb})`);
        // Un vrai téléchargement fait planter Playwright 1.49 sous Edge (cible de page fermée) : on intercepte le lien et le Blob dans la page.
        await t.page.evaluate(() => {
            const creer = URL.createObjectURL.bind(URL);
            URL.createObjectURL = (blob) => { window.__csv = blob; return creer(blob); };
            HTMLAnchorElement.prototype.click = function capter() { window.__nomFichier = this.download; };
        });
        await t.page.locator("[data-testid=export-csv]").click();
        t.expect(await t.page.evaluate(() => window.__nomFichier) === "historique.csv", "nom du fichier exporté");
        const contenu = await t.page.evaluate(() => window.__csv.text());
        t.expect(contenu.includes("Date et heure (Paris)") && contenu.split("\r\n").length === nb + 1, "CSV : en-tête + les lignes filtrées");
        await t.shot("historique", "Historique filtré");
    });
    await t.step("pas d'accès aux réservations personnelles", async () => {
        await ouvrir(t, "reservations/nouvelle");
        await attendre(t, "acces-refuse");
        t.expect(chemin(t) === "/acces-refuse", "redirigé vers l'accès refusé");
    });
}

export default {
    mode: "simulee", // s'appuie sur les données fixes de l'API simulée (ids 124, 129...), absentes d'une vraie base
    title: "Parcours gestionnaire",
    async run(t) {
        await partie1(t);
        await partie2(t);
        await partie3(t);
    }
};

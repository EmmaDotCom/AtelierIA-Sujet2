// Parcours étudiant : tableau de bord, ressources, demande de réservation (règles métier), mes réservations (annulation), planning,
// détail, compte et accès refusé.
import { chemin, ouvrirEnTantQue, ouvrir } from "../aides.js";

const attendre = (t, testid) => t.page.locator(`[data-testid=${testid}]`).waitFor({ timeout: 15000 });

// Partie 1 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie1(t) {
    await t.step("tableau de bord : quota 1 / 2 et menu de l'étudiant", async () => {
        await ouvrirEnTantQue(t, "etudiant", "tableau-de-bord");
        await attendre(t, "stat-quota");
        t.expect((await t.page.locator("[data-testid=stat-quota]").textContent()).includes("1 / 2"), "quota attendu : 1 / 2");
        t.expect(await t.page.locator("header nav a").count() === 5, "5 liens");
        t.expect(await t.page.locator("header nav a", { hasText: "Salles de TP" }).count() === 0, "pas de salles de TP pour un étudiant");
        await t.shot("tableau-de-bord", "Tableau de bord étudiant");
    });
    await t.step("ressources : salles de TP grisées, recherche", async () => {
        await ouvrir(t, "ressources");
        await attendre(t, "liste-ressources");
        t.expect(await t.page.locator("[data-testid=reservee-ens]").count() === 2, "2 salles de TP réservées aux enseignants");
        await t.page.locator("[data-testid=recherche]").fill("projecteur");
        await t.page.locator("[data-testid=liste-ressources] section").first().waitFor();
        t.expect(await t.page.locator("[data-testid=liste-ressources] section").count() === 1, "1 résultat pour « projecteur »");
    });
    await t.step("demande : le formulaire et le planning partagent la mise en page 1/3 - 2/3", async () => {
        await ouvrir(t, "reservations/nouvelle");
        await attendre(t, "selection");
        const formulaire = await t.page.locator("form").boundingBox();
        const planning = await t.page.locator("[data-testid=planning]").boundingBox();
        t.expect(formulaire.x < planning.x, "formulaire à gauche, planning à droite");
        t.expect(planning.width > 1.5 * formulaire.width, `planning environ 2 fois plus large (formulaire ${formulaire.width}, planning ${planning.width})`);
        await t.page.locator("[data-testid=planning] .creneau").first().waitFor({ timeout: 15000 }); // l'occupation arrive de l'API
        t.expect(await t.page.locator("[data-testid=planning] .creneau").count() >= 3, "créneaux déjà pris affichés");
        t.expect(await t.page.locator("[data-testid=planning] .creneau.statut--annulee").count() >= 3, "les créneaux pris sont en gris");
        t.expect(await t.page.locator("[data-testid=selection].statut--selection").count() === 1, "la demande est colorée (bleu) tant qu'elle est valide");
        await t.shot("editeur", "Formulaire et planning");
    });
    await t.step("formulaire -> planning : chevauchement signalé et bloc rouge", async () => {
        await t.page.locator("[data-testid=champ-date]").fill("2026-12-11");
        await t.page.locator("[data-testid=champ-debut]").selectOption("9");
        await t.page.locator("[data-testid=champ-fin]").selectOption("11");
        await t.page.getByText("Salle A est déjà réservée de 8 h à 10 h").waitFor({ timeout: 5000 });
        t.expect(await t.page.locator("[data-testid=selection].statut--refusee").count() === 1, "le bloc devient rouge en cas de conflit");
        await t.shot("conflit", "Chevauchement refusé");
    });
    await t.step("durée nulle refusée, fin 10 h / début 10 h acceptée", async () => {
        await t.page.locator("[data-testid=champ-debut]").selectOption("10");
        await t.page.locator("[data-testid=champ-fin]").selectOption("10");
        await t.page.getByText("La durée ne peut pas être nulle.").waitFor({ timeout: 5000 });
        await t.page.locator("[data-testid=champ-fin]").selectOption("12");
        t.expect(await t.page.locator("[data-testid=selection].statut--selection").count() === 1, "valide : bloc bleu (10 h après la fin de 8-10)");
    });
}

// Partie 2 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie2(t) {
    await t.step("planning -> formulaire : déplacer le bloc à la souris", async () => {
        await t.page.locator("[data-testid=champ-date]").fill("2026-12-10");
        const bloc = await t.page.locator("[data-testid=selection]").boundingBox();
        const colonne = async (nom) => t.page.locator("[data-testid=planning] > div", { hasText: new RegExp(`^${nom}$`) }).first().boundingBox();
        const vendredi = await colonne("Ven");
        await t.page.mouse.move(bloc.x + bloc.width / 2, bloc.y + bloc.height / 2);
        await t.page.mouse.down();
        await t.page.mouse.move(vendredi.x + vendredi.width / 2, bloc.y + bloc.height / 2, { steps: 8 });
        await t.page.mouse.up();
        t.expect(await t.page.locator("[data-testid=champ-date]").inputValue() === "2026-12-11", "la date suit le jour où le bloc est déposé");
    });
    await t.step("planning -> formulaire : tirer les bords et glisser vers le haut", async () => {
        const heures = t.page.locator("[data-testid=planning] > div", { hasText: /^\d+ h$/ });
        const h1 = await heures.nth(0).boundingBox();
        const h2 = await heures.nth(1).boundingBox();
        const ligne = h2.y - h1.y;
        const deplacer = async (testid, dy) => {
            const boite = await t.page.locator(`[data-testid=${testid}]`).boundingBox();
            await t.page.mouse.move(boite.x + boite.width / 2, boite.y + boite.height / 2);
            await t.page.mouse.down();
            await t.page.mouse.move(boite.x + boite.width / 2, boite.y + boite.height / 2 + dy, { steps: 6 });
            await t.page.mouse.up();
        };
        await deplacer("bord-fin", ligne); // fin 12 -> 13
        t.expect(await t.page.locator("[data-testid=champ-fin]").inputValue() === "13", "le bord du bas change la fin");
        await deplacer("bord-debut", ligne); // début 10 -> 11
        t.expect(await t.page.locator("[data-testid=champ-debut]").inputValue() === "11", "le bord du haut change le début");
        await deplacer("selection", -3 * ligne); // 11-13 -> 8-10 : conflit avec la réservation 124 (8-10) du vendredi
        t.expect(await t.page.locator("[data-testid=champ-debut]").inputValue() === "8", "glisser vers le haut change le début");
        await t.page.getByText("Salle A est déjà réservée de 8 h à 10 h").waitFor({ timeout: 5000 });
        t.expect(await t.page.locator("[data-testid=selection].statut--refusee").count() === 1, "bloc rouge sur le conflit");
    });
    await t.step("clavier : flèche bas déplace d'une heure, Maj + flèche bas allonge", async () => {
        await t.page.locator("[data-testid=selection]").focus();
        await t.page.keyboard.press("ArrowDown");
        t.expect(await t.page.locator("[data-testid=champ-debut]").inputValue() === "9", "flèche bas : début 9 h");
        await t.page.keyboard.press("Shift+ArrowDown");
        t.expect(await t.page.locator("[data-testid=champ-fin]").inputValue() === "12", "Maj + flèche bas : fin 12 h");
    });
}

// Partie 3 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie3(t) {
    await t.step("horaires : samedi refusé, plage 8 h - 18 h, 5 colonnes", async () => {
        await t.page.locator("[data-testid=champ-date]").fill("2026-12-12");
        await t.page.getByText("Les réservations se font du lundi au vendredi.").waitFor({ timeout: 5000 });
        t.expect(await t.page.locator("[data-testid=selection]").count() === 0, "pas de bloc un samedi");
        t.expect(await t.page.locator("[data-testid=champ-fin] option").last().textContent() === "18 h", "la fin au plus tard à 18 h");
        t.expect(await t.page.locator(".planning__jour").count() === 5, "5 jours affichés");
        await t.page.locator("[data-testid=champ-date]").fill("2026-12-14");
    });
    await t.step("envoi : confirmation obligatoire, puis demande validée", async () => {
        await t.page.locator("[data-testid=champ-date]").fill("2026-12-14");
        await t.page.locator("[data-testid=envoyer]").click();
        await t.page.getByText("Confirmez avoir lu les règles d'annulation.").waitFor({ timeout: 5000 });
        await t.page.locator("[data-testid=champ-confirme]").check();
        await t.page.locator("[data-testid=envoyer]").click();
        await t.page.locator("[data-testid=resultat]").waitFor({ timeout: 5000 });
        t.expect((await t.page.locator("[data-testid=resultat]").textContent()).includes("Réservation validée"), "salle sans validation : validée tout de suite");
    });
    await t.step("mes réservations : 124 annulable, annulation confirmée libère le quota", async () => {
        await ouvrir(t, "reservations");
        await attendre(t, "annuler-124"); // la liste arrive de l'API
        t.expect(await t.page.locator("[data-testid=annuler-124]").isEnabled(), "124 (dans plus de 24 h) doit être annulable");
        await t.page.locator("[data-testid=annuler-124]").click();
        await t.page.getByRole("dialog").getByText("Annuler la réservation ?").waitFor({ timeout: 5000 });
        await t.page.locator("[data-testid=confirmer-annulation]").click();
        await attendre(t, "message");
        // Le quota se recharge après le message : on attend la valeur du serveur plutôt que de la lire tout de suite.
        await t.page.waitForFunction(() => document.querySelector("[data-testid=stat-quota]")?.textContent.includes("1 / 2"), null, { timeout: 5000 }).catch(() => undefined); // le contrôle suivant tranche
        t.expect((await t.page.locator("[data-testid=stat-quota]").textContent()).includes("1 / 2"), "quota attendu : 1 / 2 (la demande envoyée + 124 annulée)");
        await t.shot("mes-reservations", "Mes réservations après annulation");
    });
    await t.step("planning : créneaux des autres anonymes", async () => {
        await ouvrir(t, "planning");
        await attendre(t, "planning");
        await t.page.locator("[data-testid=planning] .creneau", { hasText: "Occupé" }).first().waitFor({ timeout: 15000 }); // arrive après mes réservations
        t.expect(await t.page.locator("[data-testid=planning] .creneau", { hasText: "Occupé" }).count() > 0, "des créneaux « Occupé » attendus");
        t.expect(await t.page.locator("[data-testid=planning]", { hasText: "Léo" }).count() === 0, "aucun nom d'autre utilisateur");
    });
    await t.step("détail : historique d'une réservation à moi, introuvable si à un autre", async () => {
        await ouvrir(t, "reservations/124");
        await t.page.getByText("Historique (non modifiable)").waitFor({ timeout: 5000 });
        t.expect(await t.page.locator("ol li").count() === 3, "3 événements pour la réservation 124 (demande, validation, et l'annulation faite plus haut)");
        await ouvrir(t, "reservations/129");
        await attendre(t, "introuvable");
    });
    await t.step("accès refusé à la gestion, page introuvable ailleurs", async () => {
        await ouvrir(t, "gestion/demandes");
        await attendre(t, "acces-refuse");
        t.expect(chemin(t) === "/acces-refuse", `adresse inattendue : ${chemin(t)}`);
        // Navigation interne (sans chargement de document) : un vrai 404 de document est signalé par le navigateur comme console.error.
        await t.page.evaluate(() => window.useNuxtApp().$router.push("/page-qui-n-existe-pas"));
        await attendre(t, "introuvable");
        // Chargement serveur : le code HTTP doit être 404 (et non 200) ; une route /api inconnue aussi.
        const reponse = await t.page.request.get(`${t.base}page-qui-n-existe-pas`);
        t.expect(reponse.status() === 404 && (await reponse.text()).includes("Page introuvable"), `404 attendu, reçu ${reponse.status()}`);
        t.expect((await t.page.request.get(`${t.base}api/inconnue`)).status() === 404, "/api inconnue : 404 attendu");
    });
}

// Partie 4 du parcours (découpée pour respecter la limite de 60 lignes par fonction).
async function partie4(t) {
    await t.step("compte : rôle en lecture seule, déconnexion", async () => {
        await ouvrir(t, "compte");
        t.expect((await t.page.locator("[data-testid=role]").textContent()) === "Étudiant", "rôle affiché");
        t.expect(await t.page.getByLabel("Rôle").count() === 0, "le rôle ne doit pas être modifiable ici");
        await t.page.locator("[data-testid=deconnexion]").click();
        await t.page.waitForURL("**/connexion", { timeout: 10000 });
    });
}

export default {
    mode: "simulee", // s'appuie sur les données fixes de l'API simulée (ids 124, 129...), absentes d'une vraie base
    title: "Parcours étudiant",
    async run(t) {
        await partie1(t);
        await partie2(t);
        await partie3(t);
        await partie4(t);
    }
};

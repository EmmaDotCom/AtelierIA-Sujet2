// Parcours enseignant : salles de TP, quota plus élevé, réservation d'une salle de TP, annulation refusée à moins de 24 h.
import { ouvrirEnTantQue, ouvrir } from "../aides.js";

const attendre = (t, testid) => t.page.locator(`[data-testid=${testid}]`).waitFor({ timeout: 15000 });

export default {
    mode: "simulee", // s'appuie sur les données fixes de l'API simulée (ids 124, 129...), absentes d'une vraie base
    title: "Parcours enseignant",
    async run(t) {
        await t.step("tableau de bord : quota sur 5, menu avec Salles de TP", async () => {
            await ouvrirEnTantQue(t, "enseignant", "tableau-de-bord");
            await attendre(t, "stat-quota");
            t.expect((await t.page.locator("[data-testid=stat-quota]").textContent()).includes("4 / 5"), "quota attendu : 4 / 5");
            t.expect(await t.page.locator("header nav a", { hasText: "Salles de TP" }).count() === 1, "lien Salles de TP attendu");
        });
        await t.step("salles de TP : deux salles et mes réservations", async () => {
            await ouvrir(t, "enseignant/salles-tp");
            await attendre(t, "salle-3");
            t.expect(await t.page.locator("[data-testid^=salle-]").count() === 2, "2 salles de TP");
            await t.shot("salles-tp", "Salles de TP");
        });
        await t.step("ressources : les salles de TP sont réservables", async () => {
            await ouvrir(t, "ressources");
            await attendre(t, "liste-ressources");
            t.expect(await t.page.locator("[data-testid=reservee-ens]").count() === 0, "aucune mention « réservée aux enseignants »");
            t.expect(await t.page.locator("[data-testid=reserver-3]").count() === 1, "bouton Réserver sur Labo TP 1");
        });
        await t.step("demande d'une salle de TP : acceptée", async () => {
            await ouvrir(t, "reservations/nouvelle");
            await t.page.locator("[data-testid=champ-ressource]").selectOption({ label: "Labo TP 1" });
            await t.page.locator("[data-testid=champ-date]").fill("2026-12-14");
            await t.page.locator("[data-testid=champ-confirme]").check();
            await t.page.locator("[data-testid=envoyer]").click();
            await attendre(t, "resultat");
        });
        await t.step("annulation : 127 commence dans moins de 24 h, bouton désactivé", async () => {
            await ouvrir(t, "reservations");
            await attendre(t, "annuler-127");
            t.expect(await t.page.locator("[data-testid=annuler-127]").isDisabled(), "annulation impossible à moins de 24 h");
            t.expect(await t.page.locator("[data-testid=annuler-136]").isEnabled(), "136 (11 déc.) est annulable");
        });
        await t.step("pas d'accès à la gestion", async () => {
            await ouvrir(t, "gestion/roles");
            await attendre(t, "acces-refuse");
        });
    }
};

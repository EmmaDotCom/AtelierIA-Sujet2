// Parcours de réservation par l'INTERFACE, sur la vraie base de test (mode « reelle », .env requis) : un étudiant demande une
// ressource à validation manuelle, un gestionnaire la valide dans « Demandes », l'étudiant la voit validée puis l'annule.
// Les scénarios 05 à 07 couvrent les mêmes écrans avec des données fixes (API simulée) ; celui-ci prouve que les pages sont
// bien branchées sur la vraie API (fuseau de Paris, quota du serveur, statuts). Compte, ressource et réservation sont créés
// pour le scénario (noms uniques) ; la ressource est désactivée et les comptes supprimés à la fin.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../harness.js";
import { preparer, creerUtilisateur, nettoyer } from "../../db/outils.js";
import { ouvrir } from "../aides.js";

const attendre = (t, testid) => t.page.locator(`[data-testid=${testid}]`).waitFor({ timeout: 15000 });

// Appelle l'API avec les cookies du navigateur de test ; renvoie le statut HTTP.
async function appel(t, chemin, donnees) {
    const reponse = await t.page.request.fetch(`${t.base}${chemin}`, { method: "POST", data: donnees });
    return reponse.status();
}

// Ouvre la session d'un compte de test (ferme d'abord la précédente : un seul jeu de cookies dans le navigateur).
async function connecter(t, compte) {
    await appel(t, "api/auth/deconnexion");
    const statut = await appel(t, "api/auth/connexion", { email: compte.email, motDePasse: compte.motDePasse });
    t.expect(statut === 200, `connexion ${compte.email} : ${statut}`);
}

// Un mercredi dans au moins trois semaines (« AAAA-MM-JJ ») : assez loin pour rester annulable (24 h) et hors des données du seed.
function mercrediLointain() {
    const base = new Date(Date.now() + 21 * 86_400_000);
    const jour = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + ((3 - base.getUTCDay() + 7) % 7)));
    return jour.toISOString().slice(0, 10);
}

// L'étudiant remplit le formulaire pour la ressource à valider et envoie : la demande reste « en attente ».
async function demander(t, c) {
    await t.step("étudiant : demande d'une ressource à validation manuelle", async () => {
        await connecter(t, c.etudiant);
        await ouvrir(t, `reservations/nouvelle?ressource=${c.ressource.id}`);
        await attendre(t, "champ-ressource");
        await t.page.locator("[data-testid=champ-date]").fill(c.jour);
        await t.page.locator("[data-testid=champ-debut]").selectOption("10");
        await t.page.locator("[data-testid=champ-fin]").selectOption("12");
        await t.page.locator("[data-testid=champ-confirme]").check();
        await t.page.locator("[data-testid=envoyer]").click();
        await attendre(t, "resultat");
        t.expect((await t.page.locator("[data-testid=resultat]").textContent()).includes("Demande envoyée"), "ressource à valider : demande en attente");
        await t.shot("demande", "Demande envoyée");
    });
    await t.step("étudiant : la demande est dans « Mes réservations », quota 1 / 2", async () => {
        await ouvrir(t, "reservations");
        const ligne = t.page.locator("tbody tr", { hasText: c.ressource.nom });
        await ligne.waitFor({ timeout: 15000 });
        t.expect((await ligne.textContent()).includes("Demandée"), "statut Demandée");
        t.expect((await t.page.locator("[data-testid=stat-quota]").textContent()).includes("1 / 2"), "quota 1 / 2 (valeur du serveur)");
    });
}

// Le gestionnaire valide la demande ; l'étudiant la voit validée, l'annule, et son quota est libéré.
async function traiter(t, c) {
    await t.step("gestionnaire : valide la demande", async () => {
        await connecter(t, c.gestionnaire);
        await ouvrir(t, "gestion/demandes");
        const ligne = t.page.locator("tbody tr", { hasText: c.ressource.nom });
        await ligne.waitFor({ timeout: 15000 });
        await ligne.getByRole("button", { name: "Valider" }).click();
        await attendre(t, "message");
        t.expect(await t.page.locator("tbody tr", { hasText: c.ressource.nom }).count() === 0, "la demande quitte la liste");
        await t.shot("demandes", "Demande validée");
    });
    await t.step("étudiant : réservation validée, annulation, quota libéré", async () => {
        await connecter(t, c.etudiant);
        await ouvrir(t, "reservations");
        const ligne = t.page.locator("tbody tr", { hasText: c.ressource.nom });
        await ligne.waitFor({ timeout: 15000 });
        t.expect((await ligne.textContent()).includes("Validée"), "statut Validée");
        await ligne.getByRole("button", { name: "Annuler" }).click();
        await t.page.locator("[data-testid=confirmer-annulation]").click();
        await attendre(t, "message");
        await t.page.waitForFunction(() => document.querySelector("[data-testid=stat-quota]")?.textContent.includes("0 / 2"), null, { timeout: 10000 });
    });
}

export default {
    mode: "reelle", // exige la vraie base de test (comptes réels, fuseau et quota calculés par le serveur)
    title: "Parcours de réservation par l'interface (base réelle)",
    async run(t) {
        const fichierEnv = path.join(ROOT, ".env");
        if (fs.existsSync(fichierEnv)) {
            process.loadEnvFile(fichierEnv);
        }
        const ctx = await preparer();
        ctx.ressources = [];
        try {
            const nom = `E2E UI ${Date.now()}`;
            const { data, error } = await ctx.serveur.from("ressources").insert({ type: "salle", nom, validation_requise: true }).select("id").single();
            if (error) {
                throw new Error(`ressource de test impossible : ${error.message}`);
            }
            ctx.ressources.push(data.id);
            const c = { ressource: { id: data.id, nom }, jour: mercrediLointain() };
            c.etudiant = await creerUtilisateur(ctx, "etudiant");
            c.gestionnaire = await creerUtilisateur(ctx, "gestionnaire");
            await demander(t, c);
            await traiter(t, c);
        } finally {
            if (ctx.ressources.length > 0) {
                await ctx.serveur.from("ressources").update({ active: false }).in("id", ctx.ressources);
            }
            await nettoyer(ctx);
        }
    }
};

// Ressources, réservations, validation, annulation et historique (tickets T-17, T-18, T-19, T-04, T-07, T-08) de bout en bout,
// en appelant l'API réelle avec de vrais comptes sur la base DE TEST (.env). Ne tourne qu'avec un .env (mode « reelle »).
// Les ressources sont créées pour le scénario (noms uniques) puis désactivées : aucune collision entre exécutions.
// Dates : un mercredi dans environ trois semaines, créneaux de 8 h à 18 h heure de Paris (règle d'Emma, voir BACKLOG).
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../harness.js";
import { preparer, creerUtilisateur, nettoyer } from "../../db/outils.js";
import { heureParis } from "../../../server/utils/regles/reservations.js";

// Appelle l'API avec les cookies du navigateur de test ; renvoie { statut, corps }.
async function api(t, methode, chemin, donnees) {
    const reponse = await t.page.request.fetch(`${t.base}${chemin}`, { method: methode, data: donnees });
    const corps = await reponse.json().catch(() => null);
    return { statut: reponse.status(), corps };
}

// Ouvre la session d'un compte (ferme d'abord la précédente : un seul jeu de cookies dans le navigateur de test).
async function connecter(t, compte) {
    await api(t, "POST", "api/auth/deconnexion");
    const r = await api(t, "POST", "api/auth/connexion", { email: compte.email, motDePasse: compte.motDePasse });
    t.expect(r.statut === 200, `connexion ${compte.email} : ${r.statut}`);
}

// Instant ISO du créneau « heure de Paris » : jour = mercredi à J+21 environ, heure = heure murale de Paris (décalage 1 h ou 2 h).
function creneau(decalageJours, heure, duree = 1) {
    const base = new Date(Date.now() + decalageJours * 86_400_000);
    const jour = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + ((3 - base.getUTCDay() + 7) % 7), 0));
    const versUtc = (h) => {
        for (const decalage of [1, 2]) {
            const candidat = new Date(jour.getTime() + (h - decalage) * 3_600_000);
            if (heureParis(candidat).minutes === h * 60 && heureParis(candidat).date === jour.toISOString().slice(0, 10)) {
                return candidat.toISOString();
            }
        }
        throw new Error("heure de Paris introuvable");
    };
    return { debut: versUtc(heure), fin: versUtc(heure + duree), jour: jour.toISOString().slice(0, 10) };
}

// Crée une ressource de test (clé secrète) et renvoie son id.
async function ressource(ctx, champs) {
    const nom = `E2E ${champs.nom} ${Date.now()}`;
    const { data, error } = await ctx.serveur.from("ressources").insert({ type: "salle", ...champs, nom }).select("id").single();
    if (error) {
        throw new Error(`ressource de test impossible : ${error.message}`);
    }
    ctx.ressources.push(data.id);
    return { id: data.id, nom };
}

// Étapes d'un étudiant : liste, créneaux refusés, TP, quota, occupation, annulation.
async function etapesEtudiant(t, c) {
    const { libre, tp } = c;
    await t.step("sans session : GET /api/ressources -> 401", async () => {
        await api(t, "POST", "api/auth/deconnexion");
        t.expect((await api(t, "GET", "api/ressources")).statut === 401, "401 attendu");
    });
    await connecter(t, c.etudiant);
    await t.step("liste des ressources : la salle de TP est marquée non réservable pour un étudiant", async () => {
        const r = await api(t, "GET", "api/ressources?type=salle");
        const sallesTp = r.corps.find((x) => x.id === tp.id);
        t.expect(r.statut === 200 && r.corps.some((x) => x.id === libre.id), "salle libre listée");
        t.expect(sallesTp?.reservable === false, "TP non réservable");
        t.expect((await api(t, "GET", "api/ressources?type=bidon")).statut === 400, "type inconnu -> 400");
    });
    await t.step("créneaux invalides : durée nulle, 7 h, dimanche, 8 h 30 -> 400", async () => {
        const h = creneau(21, 8);
        const code = async (debut, fin) => (await api(t, "POST", "api/reservations", { ressourceId: libre.id, debut, fin })).corps?.data?.code;
        t.expect(await code(h.debut, h.debut) === "CRENEAU_INVALIDE", "durée nulle");
        t.expect(await code(h.fin, h.debut) === "CRENEAU_INVALIDE", "durée négative");
        const tot = creneau(21, 7);
        t.expect(await code(tot.debut, tot.fin) === "HORS_HORAIRES", "7 h");
        const demi = new Date(new Date(h.debut).getTime() + 1_800_000).toISOString();
        t.expect(await code(demi, new Date(new Date(demi).getTime() + 3_600_000).toISOString()) === "CRENEAU_INVALIDE", "8 h 30");
        const dimanche = new Date(new Date(h.debut).getTime() + 4 * 86_400_000).toISOString();
        t.expect(await code(dimanche, new Date(new Date(dimanche).getTime() + 3_600_000).toISOString()) === "HORS_HORAIRES", "dimanche");
    });
    await t.step("réservation d'une salle libre : 201 validée ; même créneau -> 409 CRENEAU_PRIS ; bord à bord accepté", async () => {
        const a = creneau(21, 8);
        const r = await api(t, "POST", "api/reservations", { ressourceId: libre.id, debut: a.debut, fin: a.fin });
        t.expect(r.statut === 201 && r.corps.statut === "validee", `reçu ${r.statut} ${JSON.stringify(r.corps)}`);
        c.premiere = r.corps.id;
        const doublon = await api(t, "POST", "api/reservations", { ressourceId: libre.id, debut: a.debut, fin: a.fin });
        t.expect(doublon.statut === 409 && doublon.corps?.data?.code === "CRENEAU_PRIS", `reçu ${doublon.statut}`);
        const b = creneau(21, 9);
        t.expect((await api(t, "POST", "api/reservations", { ressourceId: libre.id, debut: b.debut, fin: b.fin })).statut === 201, "9 h-10 h après 8 h-9 h");
    });
    await t.step("quota étudiant : 2 actives, la 3e -> 409 QUOTA_ATTEINT ; salle de TP -> 403 SALLE_TP_INTERDITE", async () => {
        const x = creneau(21, 10);
        const quota = await api(t, "POST", "api/reservations", { ressourceId: libre.id, debut: x.debut, fin: x.fin });
        t.expect(quota.statut === 409 && quota.corps?.data?.code === "QUOTA_ATTEINT", `reçu ${quota.statut} ${quota.corps?.data?.code}`);
        const interdit = await api(t, "POST", "api/reservations", { ressourceId: tp.id, debut: x.debut, fin: x.fin });
        t.expect(interdit.statut === 403 && interdit.corps?.data?.code === "SALLE_TP_INTERDITE", `reçu ${interdit.statut} ${interdit.corps?.data?.code}`);
    });
    await t.step("occupation de la semaine : les créneaux sans identité du demandeur", async () => {
        const r = await api(t, "GET", `api/ressources/${libre.id}/occupation?semaine=${creneau(21, 8).jour}`);
        t.expect(r.statut === 200 && r.corps.creneaux.length === 2, `créneaux : ${JSON.stringify(r.corps)}`);
        t.expect(!JSON.stringify(r.corps).includes(c.etudiant.id), "aucune identité exposée");
        t.expect((await api(t, "GET", `api/ressources/${libre.id}/occupation?semaine=2026-02-30`)).statut === 400, "date impossible -> 400");
    });
    await t.step("annulation par le propriétaire : 200 annulée, place de quota libérée ; autre personne : 404", async () => {
        const r = await api(t, "POST", `api/reservations/${c.premiere}/annuler`, { motif: "Changement de plan" });
        t.expect(r.statut === 200 && r.corps.statut === "annulee", `reçu ${r.statut} ${JSON.stringify(r.corps)}`);
        const x = creneau(21, 10);
        t.expect((await api(t, "POST", "api/reservations", { ressourceId: libre.id, debut: x.debut, fin: x.fin })).statut === 201, "quota libéré");
        const autre = await ctx_autre(t, c);
        t.expect(autre === 404, `réservation d'un autre : ${autre}`);
    });
}

// Un autre étudiant tente d'annuler la réservation du premier : l'API répond 404 (rien n'est révélé).
async function ctx_autre(t, c) {
    await connecter(t, c.etudiant2);
    const r = await api(t, "POST", `api/reservations/${c.premiere}/annuler`);
    await connecter(t, c.etudiant);
    return r.statut;
}

// Validation manuelle, historique, annulation tardive.
async function etapesValidation(t, c) {
    const x = creneau(22, 8);
    await t.step("ressource à valider : l'étudiant obtient « demandee » et ne peut pas valider", async () => {
        await connecter(t, c.etudiant2);
        const r = await api(t, "POST", "api/reservations", { ressourceId: c.manuelle.id, debut: x.debut, fin: x.fin });
        t.expect(r.statut === 201 && r.corps.statut === "demandee", `reçu ${r.statut} ${JSON.stringify(r.corps)}`);
        c.demande = r.corps.id;
        const refus = await api(t, "POST", `api/reservations/${c.demande}/valider`);
        t.expect(refus.statut === 403, `reçu ${refus.statut}`);
        t.expect((await api(t, "GET", "api/historique")).statut === 403, "historique complet interdit à l'étudiant");
    });
    await t.step("gestionnaire : voit la demande, la valide ; une 2e validation -> 409 TRANSITION_INTERDITE", async () => {
        await connecter(t, c.gestionnaire);
        const liste = await api(t, "GET", "api/reservations");
        t.expect(liste.corps.some((r) => r.id === c.demande), "demande visible du gestionnaire");
        const ok = await api(t, "POST", `api/reservations/${c.demande}/valider`);
        t.expect(ok.statut === 200 && ok.corps.statut === "validee", `reçu ${ok.statut}`);
        const encore = await api(t, "POST", `api/reservations/${c.demande}/valider`);
        t.expect(encore.statut === 409 && encore.corps?.data?.code === "TRANSITION_INTERDITE", `reçu ${encore.statut}`);
    });
    await t.step("historique : gestionnaire voit les 2 lignes de la réservation (demandée puis validée)", async () => {
        const r = await api(t, "GET", `api/reservations/${c.demande}/historique`);
        t.expect(r.statut === 200 && r.corps.length === 2, `reçu ${r.statut} ${JSON.stringify(r.corps)}`);
        t.expect(r.corps[1].nouveau_statut === "validee" && r.corps[1].acteur_role === "gestionnaire", "dernière ligne : validée par un gestionnaire");
        const tout = await api(t, "GET", "api/historique");
        t.expect(tout.statut === 200 && tout.corps.some((h) => h.reservation_id === c.demande), "historique complet");
    });
    await t.step("annulation à moins de 24 h -> 409 ANNULATION_TARDIVE", async () => {
        const proche = new Date(Date.now() + 2 * 3_600_000);
        const fin = new Date(proche.getTime() + 3_600_000);
        const { data, error } = await c.ctx.serveur.rpc("creer_reservation", { p_utilisateur: c.etudiant2.id, p_ressource: c.libre.id, p_debut: proche.toISOString(), p_fin: fin.toISOString() });
        t.expect(!error, `création directe : ${error?.message}`);
        await connecter(t, c.etudiant2);
        const r = await api(t, "POST", `api/reservations/${data}/annuler`);
        t.expect(r.statut === 409 && r.corps?.data?.code === "ANNULATION_TARDIVE", `reçu ${r.statut} ${r.corps?.data?.code}`);
    });
}

// Un enseignant peut réserver la salle de TP ; son quota est 5.
async function etapesEnseignant(t, c) {
    await t.step("enseignant : salle de TP acceptée", async () => {
        await connecter(t, c.enseignant);
        const x = creneau(23, 8);
        const r = await api(t, "POST", "api/reservations", { ressourceId: c.tp.id, debut: x.debut, fin: x.fin });
        t.expect(r.statut === 201, `reçu ${r.statut} ${JSON.stringify(r.corps)}`);
    });
}

export default {
    title: "API réelle : ressources, réservations, quota, validation, annulation, historique (base de test)",
    mode: "reelle",
    erreursConsoleAttendues: [/Failed to load resource: the server responded with a status of (400|401|403|404|409)/],
    async run(t) {
        const fichierEnv = path.join(ROOT, ".env");
        if (fs.existsSync(fichierEnv)) {
            process.loadEnvFile(fichierEnv);
        }
        const ctx = await preparer();
        ctx.ressources = [];
        try {
            const c = { ctx };
            c.etudiant = await creerUtilisateur(ctx, "etudiant");
            c.etudiant2 = await creerUtilisateur(ctx, "etudiant");
            c.enseignant = await creerUtilisateur(ctx, "enseignant");
            c.gestionnaire = await creerUtilisateur(ctx, "gestionnaire");
            c.libre = await ressource(ctx, { nom: "Salle libre" });
            c.manuelle = await ressource(ctx, { nom: "Salle à valider", validation_requise: true });
            c.tp = await ressource(ctx, { nom: "Salle TP", salle_tp: true });
            await etapesEtudiant(t, c);
            await etapesValidation(t, c);
            await etapesEnseignant(t, c);
        } finally {
            if (ctx.ressources.length > 0) {
                await ctx.serveur.from("ressources").update({ active: false }).in("id", ctx.ressources);
            }
            await nettoyer(ctx);
        }
    }
};

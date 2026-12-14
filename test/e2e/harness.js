// Socle des tests de bout en bout : démarre le serveur de développement Nuxt (vraie application, API comprise)
// puis pilote Chromium (Playwright, repli sur Microsoft Edge). Chaque scénario reçoit une session neuve (contexte + page).
// Deux modes pour l'API (connexion, profils, rôles) :
//   - « simulee » (par défaut, aucun secret requis) : test/e2e/api-simulee.js remplace ces routes par des données fictives ;
//   - « reelle » : un fichier .env ou .env.local existe, Nuxt le lit seul et l'API parle au projet Supabase DE TEST
//     (les comptes de test sont créés puis supprimés ; le garde-fou SUPABASE_PROJET_TEST refuse la production).
// Forcer un mode : variable E2E_API=simulee ou E2E_API=reelle.

import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const { chromium } = playwright;
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const OUT = path.join(ROOT, "test-results", "e2e");
// Erreurs réseau attendues (ressources externes hors ligne) : ne comptent pas comme des défauts.
const IGNORED_CONSOLE = /ERR_FAILED|ERR_BLOCKED|ERR_INTERNET|net::/;
const SERVER_START_TRIES = 120; // borne fixe : 120 essais x 1 s = 2 minutes maximum pour que Nuxt démarre

// Mode de l'API pour cette exécution : variable E2E_API si elle est valide, sinon « reelle » si un .env ou .env.local existe.
export function modeApi() {
    const force = process.env.E2E_API;
    if (force === "simulee" || force === "reelle") {
        return force;
    }
    return [".env", ".env.local"].some((nom) => fs.existsSync(path.join(ROOT, nom))) ? "reelle" : "simulee";
}

// Trouve un port libre : on laisse l'OS en choisir un, puis on le libère.
function freePort() {
    return new Promise((resolve, reject) => {
        const probe = net.createServer();
        probe.on("error", reject);
        probe.listen(0, "127.0.0.1", () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });
}

// Attend que l'URL réponde (borné par SERVER_START_TRIES) ; échoue explicitement sinon.
async function waitForServer(url, child) {
    for (let attempt = 0; attempt < SERVER_START_TRIES; attempt += 1) {
        if (child.exitCode !== null) {
            throw new Error(`Le serveur Nuxt s'est arrêté (code ${child.exitCode})`);
        }
        try {
            const response = await fetch(url);
            if (response.ok) {
                return;
            }
        } catch {
            // serveur pas encore prêt : on réessaie à la prochaine itération
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw new Error(`Le serveur Nuxt n'a pas répondu sur ${url}`);
}

// Lance `nuxt dev` sur un port libre. L'arrêt tue tout l'arbre de processus (Nuxt crée des processus enfants).
async function startServer(mode) {
    const port = await freePort();
    const nuxt = path.join(ROOT, "node_modules", "nuxt", "bin", "nuxt.mjs");
    const child = spawn(process.execPath, [nuxt, "dev", "--port", String(port), "--host", "127.0.0.1"], {
        cwd: ROOT, stdio: "ignore", env: { ...process.env, NUXT_TELEMETRY_DISABLED: "1", E2E_API_SIMULEE: mode === "simulee" ? "1" : "0" }
    });
    const base = `http://127.0.0.1:${port}/`;
    try {
        await waitForServer(base, child);
    } catch (error) {
        stopServer(child);
        throw error;
    }
    return { child, base };
}

function stopServer(child) {
    if (child.exitCode !== null) {
        return;
    }
    if (process.platform === "win32") {
        execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
        return;
    }
    child.kill("SIGTERM");
}

// Navigateur : CHROMIUM_PATH (exécutable), E2E_BROWSER=msedge|chrome, sinon Chromium de Playwright puis repli sur Edge.
function launchBrowser() {
    const headless = process.env.E2E_HEADED !== "1";
    if (process.env.CHROMIUM_PATH) {
        return chromium.launch({ headless, executablePath: process.env.CHROMIUM_PATH });
    }
    if (process.env.E2E_BROWSER) {
        return chromium.launch({ headless, channel: process.env.E2E_BROWSER });
    }
    return chromium.launch({ headless }).catch((error) => {
        if (!/Executable doesn't exist/.test(error.message)) {
            throw error;
        }
        console.log("Chromium de Playwright absent : repli sur Microsoft Edge.");
        return chromium.launch({ headless, channel: "msedge" });
    });
}

// Ouvre une session de test : contexte neuf, page, collecte des exceptions et des console.error.
export async function openSession(run) {
    const context = await run.browser.newContext({ viewport: { width: 1280, height: 800 } });
    // Mode simulé : l'horloge du navigateur est figée au même instant que celle de l'API simulée (mercredi 9 décembre 2026, 09 h à Paris),
    // pour que la semaine affichée, les 24 h d'annulation et le quota soient toujours ceux des données de test. Mode réel : horloge vraie.
    if (run.mode === "simulee") {
        await context.clock.setFixedTime(new Date("2026-12-09T08:00:00Z"));
    }
    const page = await context.newPage();
    const errors = [];
    // Erreurs de console ATTENDUES par un scénario (refus volontaire de l'API, ex. 400 testé) : `t.tolerer(/motif/)` les ajoute.
    const tolerees = [];
    page.on("pageerror", (error) => errors.push({ kind: "exception", text: error.message }));
    page.on("console", (message) => {
        if (message.type() === "error" && !IGNORED_CONSOLE.test(message.text()) && !tolerees.some((motif) => motif.test(message.text()))) {
            errors.push({ kind: "console.error", text: message.text() });
        }
    });
    // nettoyages : fonctions async à exécuter à la fin du scénario (ex. supprimer les comptes créés en mode « reelle »).
    return { page, context, errors, tolerer: (motif) => tolerees.push(motif), base: run.base, mode: run.mode, nettoyages: [], close: () => context.close() };
}

// Démarre serveur + navigateur ; `stop` ferme les deux (toujours appelé dans un `finally` par run.js).
export async function startRun() {
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.mkdirSync(OUT, { recursive: true });
    const mode = modeApi();
    const { child, base } = await startServer(mode);
    let browser;
    try {
        browser = await launchBrowser();
    } catch (error) {
        stopServer(child);
        throw error;
    }
    return { browser, base, mode, stop: async () => { await browser.close(); stopServer(child); } };
}

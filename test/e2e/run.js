// Lanceur des tests de bout en bout : `npm run test:e2e [-- --only=des,battlemap] [--headed]`.
// Chaque scénario (scenarios/*.js) tourne dans une session neuve ; résultats dans test-results/e2e/ :
//   results.json (machine), report.html (humain), <scénario>/*.png (captures décrites dans results.json).
// Code de sortie : 0 tout passe, 1 au moins un défaut, 2 plantage du lanceur.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { OUT, startRun, openSession } from "./harness.js";
import { writeReports } from "./report.js";

const SCENARIO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "scenarios");

function parseArgs(argv) {
    const only = argv.find((arg) => arg.startsWith("--only="));
    if (argv.includes("--headed")) {
        process.env.E2E_HEADED = "1";
    }
    return { only: only ? only.slice(7).split(",").filter(Boolean) : [] };
}

async function loadScenarios(only) {
    const files = fs.readdirSync(SCENARIO_DIR).filter((file) => file.endsWith(".js")).sort();
    const all = [];
    for (const file of files) {
        const module = await import(pathToFileURL(path.join(SCENARIO_DIR, file)).href);
        all.push({ id: file.replace(/\.js$/, ""), ...module.default });
    }
    const unknown = only.filter((id) => !all.some((scenario) => scenario.id === id));
    if (unknown.length > 0) {
        throw new Error(`scénario inconnu : ${unknown.join(", ")} (disponibles : ${all.map((scenario) => scenario.id).join(", ")})`);
    }
    return only.length > 0 ? all.filter((scenario) => only.includes(scenario.id)) : all;
}

// Outils donnés à un scénario : étapes chronométrées, assertion, capture décrite.
function makeTools(scenario, session, result) {
    fs.mkdirSync(path.join(OUT, scenario.id), { recursive: true });
    const tools = {
        ...session,
        expect(condition, message) {
            if (!condition) {
                throw new Error(message);
            }
        },
        async step(name, fn) {
            const started = Date.now();
            const entry = { name, status: "ok", ms: 0 };
            result.steps.push(entry);
            try {
                await fn();
            } catch (error) {
                entry.status = "echec";
                entry.error = String(error?.message || error).slice(0, 500);
            }
            entry.ms = Date.now() - started;
        },
        async shot(name, description) {
            const file = `${scenario.id}/${name.replace(/[^a-z0-9_-]/gi, "_")}.png`;
            await session.page.screenshot({ path: path.join(OUT, file), fullPage: true }); // page entière : les longues pages (charte graphique) sont vues en entier
            result.screenshots.push({ file, name, description: description || "" });
        }
    };
    return tools;
}

// Exécute les nettoyages enregistrés par le scénario (comptes de test...) ; une erreur est affichée, jamais avalée.
async function nettoyerSession(session) {
    for (const nettoyage of session.nettoyages) {
        try {
            await nettoyage();
        } catch (error) {
            console.error("nettoyage impossible :", error);
        }
    }
}

// Un scénario peut se limiter à un mode de l'API (« simulee » ou « reelle », voir harness.js) ; sans `mode`, il tourne dans les deux.
function convientAuMode(scenario, mode) {
    return scenario.mode === undefined || scenario.mode === mode;
}

async function runScenario(run, scenario) {
    const result = { id: scenario.id, title: scenario.title, status: "ok", steps: [], screenshots: [], errors: [], ms: 0 };
    const started = Date.now();
    let session = null;
    try {
        session = await openSession(run);
        await scenario.run(makeTools(scenario, session, result));
    } catch (error) {
        result.steps.push({ name: "scénario", status: "echec", ms: 0, error: String(error?.stack || error).slice(0, 800) });
    }
    if (session) {
        await nettoyerSession(session);
        // Un scénario peut déclarer des erreurs console ATTENDUES (ex. Chrome écrit « Failed to load resource : 401 »
        // quand l'API refuse volontairement une requête). Seules celles-là sont ignorées ; toute autre fait échouer.
        const attendues = Array.isArray(scenario.erreursConsoleAttendues) ? scenario.erreursConsoleAttendues : [];
        result.errors = session.errors.filter((e) => !attendues.some((motif) => motif.test(e.text)));
        await session.close();
    }
    result.ms = Date.now() - started;
    result.status = result.steps.some((step) => step.status !== "ok") || result.errors.length > 0 ? "echec" : "ok";
    console.log(`${result.status === "ok" ? "OK    " : "ECHEC "} ${scenario.id} (${result.ms} ms, ${result.screenshots.length} capture(s))`);
    result.steps.filter((step) => step.status !== "ok").forEach((step) => console.log(`       - ${step.name} : ${step.error}`));
    result.errors.forEach((error) => console.log(`       - [${error.kind}] ${error.text.slice(0, 200)}`));
    return result;
}

async function main() {
    const { only } = parseArgs(process.argv.slice(2));
    const scenarios = await loadScenarios(only);
    const run = await startRun();
    console.log(`API pour les tests : ${run.mode === "reelle" ? "réelle (.env détecté, projet Supabase de test)" : "simulée (aucun .env)"}`);
    const results = [];
    try {
        for (const scenario of scenarios) {
            if (convientAuMode(scenario, run.mode)) {
                results.push(await runScenario(run, scenario));
            } else {
                console.log(`IGNORE ${scenario.id} (réservé au mode « ${scenario.mode} » de l'API)`);
            }
        }
    } finally {
        await run.stop();
    }
    const summary = writeReports(results);
    console.log(`\n${summary.passed}/${summary.total} scénario(s) réussi(s), ${summary.screenshots} capture(s) → ${path.relative(process.cwd(), path.join(OUT, "report.html"))}`);
    process.exitCode = summary.failed > 0 ? 1 : 0;
}

main().then(() => process.exit(process.exitCode || 0), (error) => {
    console.error(error);
    process.exit(2);
});

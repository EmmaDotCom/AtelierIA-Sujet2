// Calcule les jetons (tokens) consommés par Claude Code et leur coût, à partir des journaux de session locaux.
// Usage : node scripts/session-tokens.mjs [--since=2026-12-03T08:17:00Z] [--until=ISO] [--json]
//   --since / --until : bornes (UTC) pour isoler UN ticket ; sans borne = toutes les sessions du projet.
// Lecture seule : ne modifie rien. Les journaux sont dans ~/.claude/projects/<chemin-du-projet>/*.jsonl (propres à chaque poste).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Tarifs en dollars par million de jetons. Source : tableau des modèles de la référence API Anthropic (cache du 2026-11-03).
// À REVÉRIFIER avant un chiffrage officiel. Écriture de cache : hypothèse standard 1,25 x l'entrée (5 min) ou 2 x (1 h).
export const PRICES = {
    "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
    "claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2 },
    "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
    "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01 },
    "claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2 }
};
const CACHE_WRITE_5M = 1.25;
const CACHE_WRITE_1H = 2;

// Additionne les usages d'une liste de { model, usage }. Retourne les totaux par modèle.
// Valide ses entrées (règle NASA n°5) : une usage absente est ignorée, un modèle sans tarif est signalé.
export function sumUsage(entries) {
    if (!Array.isArray(entries)) {
        throw new TypeError("entries doit être un tableau");
    }
    const byModel = {};
    for (const { model, usage } of entries) {
        if (!usage || typeof model !== "string") {
            continue;
        }
        const total = byModel[model] ?? { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
        const detail = usage.cache_creation ?? {};
        total.calls += 1;
        total.input += usage.input_tokens ?? 0;
        total.output += usage.output_tokens ?? 0;
        total.cacheRead += usage.cache_read_input_tokens ?? 0;
        // Si le détail 5 min / 1 h manque, on compte toute l'écriture de cache au tarif 5 min.
        total.cacheWrite1h += detail.ephemeral_1h_input_tokens ?? 0;
        total.cacheWrite5m += detail.ephemeral_5m_input_tokens ?? (detail.ephemeral_1h_input_tokens === undefined ? (usage.cache_creation_input_tokens ?? 0) : 0);
        byModel[model] = total;
    }
    return byModel;
}

// Coût en dollars d'un total (un modèle). Retourne null si le modèle n'a pas de tarif connu.
export function costOf(model, total) {
    const price = PRICES[model];
    if (!price) {
        return null;
    }
    const perToken = 1 / 1_000_000;
    return perToken * (
        total.input * price.input + total.output * price.output + total.cacheRead * price.cacheRead
        + total.cacheWrite5m * price.input * CACHE_WRITE_5M + total.cacheWrite1h * price.input * CACHE_WRITE_1H
    );
}

// Dossier des journaux Claude Code pour ce projet : le chemin du projet avec tout caractère non alphanumérique remplacé par « - ».
export function logsDir(projectPath) {
    return path.join(os.homedir(), ".claude", "projects", projectPath.replace(/[^a-zA-Z0-9]/g, "-"));
}

// Lit les journaux .jsonl et renvoie les appels du modèle dans la fenêtre [since, until].
// Un même message peut apparaître sur plusieurs lignes (un bloc par ligne) : on le dédoublonne par identifiant, en gardant la dernière.
export function readEntries(dir, since, until) {
    if (!fs.existsSync(dir)) {
        throw new Error(`Journaux introuvables : ${dir}`);
    }
    const byId = new Map();
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".jsonl"))) {
        for (const line of fs.readFileSync(path.join(dir, file), "utf8").split("\n")) {
            const entry = parseLine(line);
            if (entry && (!since || entry.time >= since) && (!until || entry.time <= until)) {
                byId.set(entry.id, entry);
            }
        }
    }
    return [...byId.values()];
}

// Transforme une ligne de journal en { id, time, model, usage }, ou null si ce n'est pas un appel du modèle.
function parseLine(line) {
    let record;
    try {
        record = JSON.parse(line);
    } catch {
        return null; // ligne vide ou tronquée : ignorée volontairement
    }
    const message = record?.message;
    if (record?.type !== "assistant" || !message?.usage) {
        return null;
    }
    return { id: message.id ?? record.uuid, time: record.timestamp, model: message.model, usage: message.usage };
}

// Affiche un tableau lisible, prêt à recopier dans CARNET.md.
function report(byModel, json) {
    const rows = Object.entries(byModel).map(([model, total]) => ({ model, ...total, cost: costOf(model, total) }));
    if (json) {
        console.log(JSON.stringify(rows, null, 2));
        return;
    }
    for (const row of rows) {
        const cache = row.cacheWrite5m + row.cacheWrite1h;
        const cost = row.cost === null ? "tarif inconnu" : `${row.cost.toFixed(2)} $`;
        console.log(`${row.model} : ${row.calls} appels | entrée ${row.input} | sortie ${row.output} | cache lu ${row.cacheRead} | cache écrit ${cache} | coût ≈ ${cost}`);
    }
}

function main() {
    const args = process.argv.slice(2);
    const option = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
    const entries = readEntries(logsDir(process.cwd()), option("since"), option("until"));
    report(sumUsage(entries), args.includes("--json"));
}

// Ne s'exécute que lancé directement (pas quand les tests importent le fichier).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main();
}

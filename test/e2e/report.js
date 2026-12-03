// Écrit results.json (analyse automatique) et report.html (lecture humaine, captures incluses).

import fs from "node:fs";
import path from "node:path";
import { OUT } from "./harness.js";

const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char]);

function renderScenario(result) {
    const steps = result.steps.map((step) => `<li class="${step.status}">${escapeHtml(step.name)} <small>${step.ms} ms</small>${step.error ? `<pre>${escapeHtml(step.error)}</pre>` : ""}</li>`).join("");
    const errors = result.errors.map((error) => `<li class="echec">[${escapeHtml(error.kind)}] ${escapeHtml(error.text)}</li>`).join("");
    const shots = result.screenshots.map((shot) => `<figure><a href="${escapeHtml(shot.file)}"><img loading="lazy" src="${escapeHtml(shot.file)}" alt=""></a><figcaption><b>${escapeHtml(shot.name)}</b><br>${escapeHtml(shot.description)}</figcaption></figure>`).join("");
    return `<section class="${result.status}"><h2>${result.status === "ok" ? "✔" : "✘"} ${escapeHtml(result.title || result.id)} <small>${result.ms} ms</small></h2><ul>${steps}${errors}</ul><div class="shots">${shots}</div></section>`;
}

function renderHtml(results, summary) {
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport E2E</title><style>
body{font:14px sans-serif;background:#f4f4f4;color:#111;margin:16px}section{background:#fff;border:1px solid #bbb;margin:0 0 16px;padding:8px 12px}
section.echec{border-color:#b00}.ok{color:#060}.echec{color:#b00}li{margin:2px 0}pre{white-space:pre-wrap;margin:2px 0}
.shots{display:flex;flex-wrap:wrap;gap:8px}figure{margin:0;width:300px}img{width:300px;border:1px solid #888}figcaption{font-size:12px}small{color:#666}
</style></head><body><h1>Rapport E2E : ${summary.passed}/${summary.total} réussi(s), ${summary.screenshots} capture(s)</h1><p><small>${escapeHtml(summary.date)}</small></p>${results.map(renderScenario).join("")}</body></html>`;
}

export function writeReports(results) {
    const summary = {
        total: results.length,
        passed: results.filter((result) => result.status === "ok").length,
        failed: results.filter((result) => result.status !== "ok").length,
        screenshots: results.reduce((sum, result) => sum + result.screenshots.length, 0),
        date: new Date().toISOString()
    };
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ summary, results }, null, 2));
    fs.writeFileSync(path.join(OUT, "report.html"), renderHtml(results, summary));
    return summary;
}

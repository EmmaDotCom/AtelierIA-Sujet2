// Vérifie l'API intermédiaire (ticket T-21) dans la vraie application :
// 1) une modification venant d'une autre origine est refusée (CSRF), une lecture non ;
// 2) le code envoyé au navigateur (HTML + JavaScript) ne contient aucune clé ni URL Supabase.

// Traces d'une configuration Supabase qui ne doivent JAMAIS atteindre le navigateur :
// noms de variables, préfixes des nouvelles clés, début d'un JWT (anciennes clés), domaine Supabase.
const TRACES_SUPABASE = /SUPABASE_|sb_publishable_|sb_secret_|eyJhbGci|supabase\.co/;

// Teste le contrôle d'origine sur une route existante (/api/health).
async function etapesOrigine(t) {
    const url = `${t.base}api/health`;
    await t.step("POST depuis une autre origine : 403 ORIGINE_REFUSEE", async () => {
        const reponse = await t.page.request.post(url, { headers: { Origin: "https://malveillant.example" } });
        t.expect(reponse.status() === 403, `attendu 403, reçu ${reponse.status()}`);
        const corps = await reponse.json();
        t.expect(corps?.data?.code === "ORIGINE_REFUSEE", `code inattendu : ${JSON.stringify(corps?.data)}`);
        t.expect(typeof corps.message === "string" && corps.message.includes("ce site"), "message français attendu");
    });
    await t.step("POST depuis notre site : pas bloqué par l'origine", async () => {
        const origine = new URL(t.base).origin;
        const reponse = await t.page.request.post(url, { headers: { Origin: origine } });
        // /api/health n'accepte pas POST (404) : l'important est que ce ne soit pas un refus d'origine.
        t.expect(reponse.status() !== 403, `refus inattendu (${reponse.status()})`);
    });
    await t.step("GET depuis une autre origine : accepté (lecture)", async () => {
        const reponse = await t.page.request.get(url, { headers: { Origin: "https://malveillant.example" } });
        t.expect([200, 503].includes(reponse.status()), `statut inattendu : ${reponse.status()}`);
    });
}

// Charge la page d'accueil en collectant tout le JavaScript reçu, puis y cherche des traces Supabase.
async function etapeCodeClient(t) {
    await t.step("aucune trace Supabase dans le HTML ni le JavaScript du navigateur", async () => {
        const scripts = [];
        const collecter = (reponse) => {
            if (/javascript/.test(reponse.headers()["content-type"] ?? "")) {
                scripts.push(reponse);
            }
        };
        t.page.on("response", collecter);
        try {
            const reponse = await t.page.goto(t.base, { waitUntil: "load" });
            await t.page.locator("[data-testid=titre]").waitFor({ timeout: 15000 });
            const html = await reponse.text();
            t.expect(!TRACES_SUPABASE.test(html), "le HTML contient une trace Supabase");
            const textes = await Promise.all(scripts.map((s) => s.text()));
            const fautifs = scripts.filter((s, i) => TRACES_SUPABASE.test(textes[i])).map((s) => s.url());
            t.expect(scripts.length > 0, "aucun script collecté : le test ne vérifierait rien");
            t.expect(fautifs.length === 0, `trace Supabase dans : ${fautifs.join(", ")}`);
        } finally {
            t.page.off("response", collecter); // règle NASA n°3 : tout écouteur ajouté est retiré
        }
    });
}

export default {
    title: "Sécurité : API intermédiaire (origine, aucune clé côté navigateur)",
    async run(t) {
        await etapesOrigine(t);
        await etapeCodeClient(t);
    }
};

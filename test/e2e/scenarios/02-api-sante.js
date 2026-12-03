// Vérifie la route serveur GET /api/health : forme de la réponse et cohérence entre statut HTTP et variables manquantes.
// Le résultat dépend de la présence d'un fichier .env (200 si les 3 variables Supabase sont définies, 503 sinon) : les deux cas sont valides.

export default {
    title: "API /api/health",
    async run(t) {
        await t.step("réponse JSON cohérente", async () => {
            const response = await t.page.request.get(`${t.base}api/health`);
            const body = await response.json();
            t.expect([200, 503].includes(response.status()), `statut inattendu : ${response.status()}`);
            t.expect(Array.isArray(body.missing), "le champ « missing » doit être un tableau");
            t.expect(body.ok === (response.status() === 200), "« ok » doit correspondre au statut HTTP");
            t.expect(body.ok === (body.missing.length === 0), "« ok » doit être vrai seulement si rien ne manque");
        });
        await t.step("aucune valeur secrète exposée", async () => {
            const text = await (await t.page.request.get(`${t.base}api/health`)).text();
            // eyJ = début des anciennes clés (JWT) ; sb_publishable_ / sb_secret_ = préfixes des nouvelles clés Supabase.
            t.expect(!/eyJ|sb_publishable_|sb_secret_|supabase\.co/.test(text), "la réponse ne doit contenir ni clé ni URL Supabase");
        });
        await t.step("méthode non GET refusée", async () => {
            const response = await t.page.request.post(`${t.base}api/health`);
            t.expect([404, 405].includes(response.status()), `POST devrait être refusé (404 ou 405), reçu ${response.status()}`);
        });
    }
};

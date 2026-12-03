// GET /api/health : vérifie que l'API répond et que la configuration Supabase est présente.
// Le suffixe « .get » limite la route à la méthode GET : Nuxt répond 404 aux autres méthodes (pas de route correspondante).
import { computeHealth } from "../utils/health.js";

export default defineEventHandler((event) => {
    const health = computeHealth(process.env);
    // 503 si la configuration est incomplète : pratique pour une sonde de supervision.
    setResponseStatus(event, health.ok ? 200 : 503);
    return health;
});

// Middleware global Nuxt : appliqué à chaque navigation. La décision est prise par redirection() (app/utils/acces.js).
// Il lit d'abord la personne connectée dans l'API (une seule fois, puis l'état est conservé : voir useSession.js).
// Sans session : retour à /connexion. Avec session : page d'accueil du rôle ou « accès refusé ».
import { defineNuxtRouteMiddleware, navigateTo } from "#imports";
import { redirection } from "~/utils/acces.js";
import { useSession } from "~/composables/useSession.js";

export default defineNuxtRouteMiddleware(async (to) => {
    const session = useSession();
    await session.charger();
    const cible = redirection(to.path, session.role.value);
    if (cible) {
        return navigateTo(cible);
    }
});

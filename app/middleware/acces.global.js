// Middleware global Nuxt : appliqué à chaque navigation. La décision est prise par redirection() (app/utils/acces.js).
// Sans session de maquette : retour à /connexion. Avec session : page d'accueil du rôle ou « accès refusé ».
import { defineNuxtRouteMiddleware, navigateTo } from "#imports";
import { redirection } from "~/utils/acces.js";
import { useSession } from "~/composables/useSession.js";

export default defineNuxtRouteMiddleware((to) => {
    const { role } = useSession();
    const cible = redirection(to.path, role.value);
    if (cible) {
        return navigateTo(cible);
    }
});

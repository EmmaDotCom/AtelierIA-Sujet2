// Middleware global Nuxt : appliqué à chaque navigation. La décision est prise par redirection() (app/utils/acces.js).
// L'utilisateur arrive donc d'abord sur /connexion, quelle que soit l'adresse demandée.
import { defineNuxtRouteMiddleware, navigateTo } from "#imports";
import { redirection } from "~/utils/acces.js";

export default defineNuxtRouteMiddleware((to) => {
    const cible = redirection(to.path);
    if (cible) {
        return navigateTo(cible);
    }
});

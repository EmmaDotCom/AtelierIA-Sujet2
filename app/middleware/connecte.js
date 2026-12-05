// Middleware de page (ticket T-15) : une page qui le déclare (definePageMeta({ middleware: "connecte" }))
// n'est accessible qu'à une personne connectée ; sinon, renvoi vers la page de connexion.
// Fichier COMMUN avec le front de Xavier : il peut l'utiliser sur ses pages ou le remplacer.
// Ce contrôle sert seulement au confort (éviter d'afficher une page vide) : la vraie protection est côté API,
// qui répond 401 à toute requête sans session valide.
import { defineNuxtRouteMiddleware, navigateTo, useRequestFetch } from "#imports";

export default defineNuxtRouteMiddleware(async () => {
    // useRequestFetch transmet les cookies du navigateur quand la page est rendue côté serveur.
    const requete = useRequestFetch();
    try {
        await requete("/api/profil");
    } catch (erreur) {
        // 401 (pas connecté) ou 403 (compte désactivé) : on renvoie vers la connexion ; autre erreur : on la laisse voir.
        const statut = erreur?.statusCode ?? erreur?.response?.status;
        if (statut === 401 || statut === 403) {
            return navigateTo("/connexion-Emma");
        }
        throw erreur;
    }
});

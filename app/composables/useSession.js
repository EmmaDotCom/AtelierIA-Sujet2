// Session de l'utilisateur côté page : lit la personne connectée dans l'API (GET /api/profil), jamais dans un cookie lisible.
// La session elle-même est dans des cookies httpOnly posés par le serveur (POST /api/auth/connexion) : le JavaScript de la page
// ne les voit pas, donc une faille XSS ne peut pas les voler. Le rôle vient de la table profils (lu par le serveur à chaque requête).
// Entrées/sorties : { role, profil, utilisateur, charger(forcer), ouvrir(email, motDePasse), fermer() }.
//   role : code du rôle ("etudiant"...) ou null si personne n'est connecté ;
//   profil : profil réel renvoyé par l'API (id, nom, role, permissions, quota, rolesAttribuables) ou null ;
//   utilisateur : { id, nom } de la personne connectée (id réel du profil, celui des réservations) ; null si personne n'est connecté.
import { computed } from "vue";
import { useRequestFetch, useState } from "#imports";
import { estRole } from "~/utils/roles.js";
import { statutErreur } from "~/utils/api.js";

export function useSession() {
    // useRequestFetch transmet les cookies du navigateur quand la page est rendue côté serveur ; sur le navigateur, c'est $fetch.
    // Il doit être appelé ici, pendant l'initialisation, pas plus tard (contexte Nuxt disponible seulement à ce moment).
    const requete = useRequestFetch();
    // État partagé par toute l'application et transmis du serveur au navigateur (évite de relire le profil à l'hydratation).
    const etat = useState("session", () => ({ charge: false, profil: null }));

    // Un rôle inconnu (API plus récente que le front, donnée corrompue) est traité comme « personne de connecté ».
    const role = computed(() => (estRole(etat.value.profil?.role?.code) ? etat.value.profil.role.code : null));
    const profil = computed(() => (role.value ? etat.value.profil : null));
    const utilisateur = computed(() => (role.value ? { id: etat.value.profil.id, nom: etat.value.profil.nom } : null));

    // Lit le profil dans l'API, une seule fois (sauf `forcer`). 401 (pas connecté) et 403 (compte désactivé) = personne de connecté.
    // Toute autre erreur (panne) est journalisée et traitée comme non connecté, sans mémoriser ce résultat : on réessaiera.
    async function charger(forcer = false) {
        if (etat.value.charge && !forcer) {
            return;
        }
        try {
            etat.value = { charge: true, profil: await requete("/api/profil") };
        } catch (erreur) {
            const statut = statutErreur(erreur);
            if (statut === 401 || statut === 403) {
                etat.value = { charge: true, profil: null };
                return;
            }
            console.error("[session] profil indisponible :", erreur);
            etat.value = { charge: false, profil: null };
        }
    }

    // Connecte la personne : l'API vérifie l'e-mail et le mot de passe, pose les cookies et renvoie le profil.
    // Lève l'erreur de l'API (ex. 401 « E-mail ou mot de passe incorrect », 429 trop de tentatives) : la page affiche son message.
    async function ouvrir(email, motDePasse) {
        if (typeof email !== "string" || email.trim() === "" || typeof motDePasse !== "string" || motDePasse === "") {
            throw new TypeError("e-mail et mot de passe obligatoires");
        }
        const connecte = await requete("/api/auth/connexion", { method: "POST", body: { email: email.trim(), motDePasse } });
        etat.value = { charge: true, profil: connecte };
        return connecte;
    }

    // Ferme la session : l'API révoque les jetons et efface les cookies. Si l'appel échoue, la personne reste connectée (erreur relancée).
    async function fermer() {
        await requete("/api/auth/deconnexion", { method: "POST" });
        etat.value = { charge: true, profil: null };
    }

    return { role, profil, utilisateur, charger, ouvrir, fermer };
}

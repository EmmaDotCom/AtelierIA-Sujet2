// Limite de tentatives par « fenêtre fixe » (ticket T-21) : contre le forçage de mot de passe et le spam d'invitations.
// Usage (T-15, T-16) : const limiteur = creerLimiteur({ maxTentatives: 5, fenetreMs: 60_000 });
//                      exigerTentative(limiteur, `connexion:${ip}`);  // lève une ErreurApi 429 au-delà
//
// LIMITE CONNUE : les compteurs sont en mémoire. Sur Vercel, chaque instance du serveur a sa propre mémoire
// et peut redémarrer : la limite est donc approximative (une par instance). C'est un frein, pas une garantie ;
// Supabase Auth applique en plus ses propres limites. Une limite exacte demanderait un stockage partagé.
// Pur et déterministe (horloge injectable) : testé par test/unit/limiteur.test.js.
import { ErreurApi } from "./erreurs.js";

// Crée un limiteur indépendant.
// maxTentatives : tentatives permises par fenêtre ; fenetreMs : durée de la fenêtre ;
// maxCles : nombre de clés suivies au plus (borne la mémoire, règle NASA n°3) ; maintenant : horloge (tests).
export function creerLimiteur({ maxTentatives, fenetreMs, maxCles = 10000, maintenant = Date.now }) {
    if (!Number.isInteger(maxTentatives) || maxTentatives < 1) {
        throw new TypeError("maxTentatives doit être un entier ≥ 1");
    }
    if (!Number.isInteger(fenetreMs) || fenetreMs < 1) {
        throw new TypeError("fenetreMs doit être un entier ≥ 1");
    }
    if (!Number.isInteger(maxCles) || maxCles < 1 || typeof maintenant !== "function") {
        throw new TypeError("maxCles doit être un entier ≥ 1 et maintenant une fonction");
    }
    // clé → { debut, compte }. Une Map garde l'ordre d'insertion : la première clé est la plus ancienne.
    const compteurs = new Map();

    // Fait de la place quand la Map est pleine : retire d'abord les fenêtres expirées,
    // puis, si tout est encore actif, la clé la plus ancienne. Boucle bornée par maxCles.
    function faireDeLaPlace(instant) {
        for (const [cle, entree] of compteurs) {
            if (instant - entree.debut >= fenetreMs) {
                compteurs.delete(cle);
            }
        }
        if (compteurs.size >= maxCles) {
            compteurs.delete(compteurs.keys().next().value);
        }
    }

    // Enregistre une tentative pour `cle` et dit si elle est permise.
    // Retourne { autorise, restant, reessayerDansMs }.
    function tenter(cle) {
        if (typeof cle !== "string" || cle === "") {
            throw new TypeError("clé de limitation obligatoire");
        }
        const instant = maintenant();
        let entree = compteurs.get(cle);
        // Nouvelle fenêtre si la clé est inconnue ou si sa fenêtre est terminée (bord inclus : à fenetreMs pile, on repart à zéro).
        if (!entree || instant - entree.debut >= fenetreMs) {
            if (!entree && compteurs.size >= maxCles) {
                faireDeLaPlace(instant);
            }
            entree = { debut: instant, compte: 0 };
            compteurs.set(cle, entree);
        }
        entree.compte += 1;
        const autorise = entree.compte <= maxTentatives;
        return {
            autorise,
            restant: Math.max(0, maxTentatives - entree.compte),
            reessayerDansMs: autorise ? 0 : fenetreMs - (instant - entree.debut)
        };
    }

    return { tenter, taille: () => compteurs.size };
}

// Raccourci pour les routes : compte une tentative et lève une ErreurApi 429 si la limite est dépassée.
export function exigerTentative(limiteur, cle) {
    if (!limiteur || typeof limiteur.tenter !== "function") {
        throw new TypeError("limiteur invalide");
    }
    const resultat = limiteur.tenter(cle);
    if (!resultat.autorise) {
        const secondes = Math.ceil(resultat.reessayerDansMs / 1000);
        throw new ErreurApi(429, "TROP_DE_TENTATIVES", `Trop de tentatives. Réessayez dans ${secondes} s.`);
    }
    return resultat;
}

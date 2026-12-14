// Chargement de données d'une page : lance `charger` à l'affichage (navigateur seulement) et expose l'état.
// Entrée : `charger` (async), qui remplit les refs de la page ; `defaut` (phrase affichée si l'API ne donne pas de message).
// Sortie : { chargement (ref booléen), erreur (ref texte, vide si tout va bien), recharger() }.
// Pourquoi côté navigateur : les données dépendent de la session et de l'heure ; un rendu serveur n'apporterait rien et
// ferait différer les deux rendus (semaine affichée, annulation possible) au moment de l'hydratation.
"use strict";

import { onMounted, ref } from "vue";
import { messageErreur } from "~/utils/api.js";

export function useCharge(charger, defaut = "Chargement impossible. Réessayez.") {
    if (typeof charger !== "function") {
        throw new TypeError("charger doit être une fonction");
    }
    const chargement = ref(true);
    const erreur = ref("");

    // Relance le chargement ; l'erreur de l'API est affichée (jamais avalée) et journalisée.
    async function recharger() {
        chargement.value = true;
        try {
            await charger();
            erreur.value = "";
        } catch (e) {
            console.warn("[chargement]", e);
            erreur.value = messageErreur(e, defaut);
        } finally {
            chargement.value = false;
        }
    }

    onMounted(recharger);
    return { chargement, erreur, recharger };
}

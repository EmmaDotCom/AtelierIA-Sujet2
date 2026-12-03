<!-- Bloc modifiable du planning (enfant de AppPlanning) : la réservation en cours de saisie.
     v-model = { jour, debut, fin } (heures entières). Souris ou doigt : glisser le bloc pour le déplacer, tirer le bord du haut ou du bas
     pour changer le début ou la fin. Clavier : flèches = déplacer, Maj + haut / bas = changer la fin.
     Props : heureDebut, heureFin, nbJours (limites, voir app/utils/glisser.js), valide (bleu si vrai, rouge si conflit ou invalide), titre.
     Mesures : le composant lit la grille de son parent (lignes .planning__heure, colonnes .planning__jour) au début du geste.
     Aucun écouteur global : les événements sont posés dans le gabarit et la souris est « capturée » par le bloc pendant le geste. -->
<script setup>
import { ref } from "vue";
import { appliquerGeste, appliquerTouche } from "~/utils/glisser.js";

const props = defineProps({
    heureDebut: { type: Number, default: 8 },
    heureFin: { type: Number, default: 18 },
    nbJours: { type: Number, default: 5 },
    valide: { type: Boolean, default: true },
    titre: { type: String, default: "Ma réservation" }
});
const valeur = defineModel({ type: Object, required: true });
const racine = ref(null);
let geste = null; // geste en cours : { mode, y, depart, hauteur, colonnes } ; null au repos

const limites = () => ({ heureDebut: props.heureDebut, heureFin: props.heureFin, nbJours: props.nbJours });

// Mesure la grille du parent : hauteur d'une heure et position horizontale de chaque jour. Null si la grille est introuvable.
function mesurer() {
    const grille = racine.value?.parentElement;
    const heures = grille?.querySelectorAll(".planning__heure");
    const jours = grille?.querySelectorAll(".planning__jour");
    if (!heures?.length || !jours?.length) {
        return null;
    }
    const premiere = heures[0].getBoundingClientRect();
    const hauteur = heures.length > 1 ? heures[1].getBoundingClientRect().top - premiere.top : premiere.height;
    return { hauteur, colonnes: Array.from(jours, (jour) => jour.getBoundingClientRect()) };
}

// Index du jour sous le pointeur ; au-delà des bords, on reste sur la première ou la dernière colonne.
function colonneSous(x, colonnes) {
    const index = colonnes.findIndex((colonne) => x < colonne.right);
    return index === -1 ? colonnes.length - 1 : index;
}

// Début d'un geste (mode : deplacer, debut ou fin) : on retient le point de départ et on capture le pointeur.
function commencer(mode, evenement) {
    if (evenement.pointerType === "mouse" && evenement.button !== 0) {
        return; // seul le bouton principal déplace
    }
    const mesure = mesurer();
    if (!mesure) {
        return;
    }
    geste = { mode, y: evenement.clientY, depart: { ...valeur.value }, ...mesure };
    evenement.currentTarget.setPointerCapture(evenement.pointerId);
    evenement.preventDefault();
}

// Pendant le geste : décalage en heures entières (arrondi) et colonne visée, puis nouvelle valeur si elle a changé.
function bouger(evenement) {
    if (!geste) {
        return;
    }
    const lignes = Math.round((evenement.clientY - geste.y) / geste.hauteur);
    const jour = colonneSous(evenement.clientX, geste.colonnes);
    const suivante = appliquerGeste(geste.mode, geste.depart, lignes, jour, limites());
    if (suivante.jour !== valeur.value.jour || suivante.debut !== valeur.value.debut || suivante.fin !== valeur.value.fin) {
        valeur.value = suivante;
    }
}

function terminer() {
    geste = null; // le navigateur relâche la capture tout seul à la fin du geste
}

// Clavier : voir appliquerTouche() ; les touches non gérées gardent leur effet normal (Tab...).
function toucher(evenement) {
    const suivante = appliquerTouche(evenement.key, evenement.shiftKey, valeur.value, limites());
    if (suivante) {
        evenement.preventDefault();
        valeur.value = suivante;
    }
}
</script>

<template>
    <div
        ref="racine" :class="['bloc', valide ? 'statut--selection' : 'statut--refusee']" tabindex="0" role="group" data-testid="selection"
        :aria-label="`${titre} : de ${valeur.debut} h à ${valeur.fin} h`"
        @pointerdown="commencer('deplacer', $event)" @pointermove="bouger" @pointerup="terminer" @pointercancel="terminer" @keydown="toucher">
        <span class="bloc__bord bloc__bord--haut" data-testid="bord-debut" @pointerdown.stop="commencer('debut', $event)" />
        <strong>{{ titre }}</strong>
        <span>{{ valeur.debut }}–{{ valeur.fin }} h</span>
        <span class="bloc__bord bloc__bord--bas" data-testid="bord-fin" @pointerdown.stop="commencer('fin', $event)" />
    </div>
</template>

<style scoped>
.bloc {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    margin: 1px var(--esp-1);
    padding: var(--esp-1) var(--esp-2);
    border: 2px solid var(--statut-bord);
    border-radius: var(--rayon);
    background: var(--statut-fond);
    color: var(--statut-texte);
    font-size: var(--t-s);
    cursor: grab;
    touch-action: none; /* le doigt déplace le bloc au lieu de faire défiler la page */
    user-select: none;
    white-space: nowrap;
}
.bloc:active { cursor: grabbing; }
/* Bords tirables : une bande de 10 px aux extrémités, avec une petite poignée au centre. */
.bloc__bord { position: absolute; left: 0; right: 0; height: 10px; cursor: ns-resize; touch-action: none; }
.bloc__bord::after { content: ""; position: absolute; top: 3px; left: 50%; width: 1.5rem; height: 3px; transform: translateX(-50%); border-radius: 2px; background: var(--statut-bord); }
.bloc__bord--haut { top: 0; }
.bloc__bord--bas { bottom: 0; }
</style>

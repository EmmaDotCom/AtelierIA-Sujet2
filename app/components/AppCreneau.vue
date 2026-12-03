<!-- Un créneau réservé dans le planning (enfant de AppPlanning). Props : titre, statut, heures (texte court, ex. « 9–11 h »), cliquable (devient un bouton qui émet `choisir`).
     La position dans la grille est donnée par le parent via l'attribut style. Couleurs : classe .statut--<statut> (charte.css). -->
<script setup>
import { estStatut } from "~/utils/statuts.js";

defineProps({
    titre: { type: String, required: true },
    statut: { type: String, required: true, validator: estStatut },
    heures: { type: String, default: "" },
    cliquable: { type: Boolean, default: false }
});
defineEmits(["choisir"]);
</script>

<template>
    <component :is="cliquable ? 'button' : 'div'" :type="cliquable ? 'button' : undefined" :class="['creneau', `statut--${statut}`, { 'creneau--cliquable': cliquable }]" @click="cliquable && $emit('choisir')">
        <strong>{{ titre }}</strong>
        <span v-if="heures">{{ heures }}</span>
    </component>
</template>

<style scoped>
.creneau {
    z-index: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    margin: 1px var(--esp-1);
    padding: var(--esp-1) var(--esp-2);
    border-left: 4px solid var(--statut-bord);
    border-radius: var(--rayon);
    background: var(--statut-fond);
    color: var(--statut-texte);
    font-size: var(--t-s);
    text-align: left;
    white-space: nowrap; /* colonnes étroites : le texte est coupé plutôt que renvoyé à la ligne */
    text-overflow: ellipsis;
}
.creneau--cliquable { border-top: 0; border-right: 0; border-bottom: 0; font-family: inherit; cursor: pointer; }
.creneau--cliquable:hover { filter: brightness(0.95); }
</style>

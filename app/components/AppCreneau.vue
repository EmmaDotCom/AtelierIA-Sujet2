<!-- Un créneau réservé dans le planning (enfant de AppPlanning). Props : titre, statut, heures (texte, ex. « 9 h – 11 h »).
     La position dans la grille est donnée par le parent via l'attribut style. Couleurs : classe .statut--<statut> (charte.css). -->
<script setup>
import { estStatut } from "~/utils/statuts.js";

defineProps({
    titre: { type: String, required: true },
    statut: { type: String, required: true, validator: estStatut },
    heures: { type: String, default: "" }
});
</script>

<template>
    <div :class="['creneau', `statut--${statut}`]">
        <strong>{{ titre }}</strong>
        <span v-if="heures">{{ heures }}</span>
    </div>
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
}
</style>

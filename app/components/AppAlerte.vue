<!-- Bandeau d'information. Props : type (succes | info | avertissement | erreur), titre (facultatif). Le message est le slot.
     Les couleurs sont celles des statuts (charte.css) : succès = validée, avertissement = demandée, erreur = refusée, info = annulée.
     Une erreur est annoncée tout de suite aux lecteurs d'écran (role alert), les autres types poliment (role status). -->
<script setup>
import { computed } from "vue";
import { CLASSE_ALERTE } from "~/utils/statuts.js";


const props = defineProps({
    type: { type: String, default: "info", validator: (v) => Object.hasOwn(CLASSE_ALERTE, v) },
    titre: { type: String, default: "" }
});
const classe = computed(() => CLASSE_ALERTE[props.type]);
</script>

<template>
    <div :class="['alerte', classe]" :role="type === 'erreur' ? 'alert' : 'status'">
        <strong v-if="titre">{{ titre }}</strong>
        <div><slot /></div>
    </div>
</template>

<style scoped>
.alerte { margin-bottom: var(--esp-3); padding: var(--esp-2) var(--esp-3); border: 1px solid var(--statut-bord); border-left-width: 4px; border-radius: var(--rayon); background: var(--statut-fond); color: var(--statut-texte); }
</style>

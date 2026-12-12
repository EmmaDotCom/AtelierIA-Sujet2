<!-- Navigation par semaine. v-model = lundi de la semaine affichée (« AAAA-MM-JJ »). Boutons précédente / suivante.
     Le libellé vient de libelleSemaine() (app/utils/dates.js). -->
<script setup>
import { libelleSemaine, ajouterJours } from "~/utils/dates.js";

const lundi = defineModel({ type: String, required: true });

// Décale la semaine affichée de n semaines (-1 ou +1).
function decaler(semaines) {
    lundi.value = ajouterJours(lundi.value, 7 * semaines);
}
</script>

<template>
    <div class="semaine">
        <AppButton variante="secondaire" data-testid="semaine-precedente" aria-label="Semaine précédente" @click="decaler(-1)">Précédente</AppButton>
        <strong data-testid="semaine-libelle">{{ libelleSemaine(lundi) }}</strong>
        <AppButton variante="secondaire" data-testid="semaine-suivante" aria-label="Semaine suivante" @click="decaler(1)">Suivante</AppButton>
    </div>
</template>

<style scoped>
.semaine { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); margin-bottom: var(--esp-3); }
</style>

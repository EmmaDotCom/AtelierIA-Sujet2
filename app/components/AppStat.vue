<!-- Chiffre clé dans une carte. Props : libelle, valeur (texte affiché), courant et maximum (facultatifs : si les deux sont donnés,
     une barre de progression montre courant / maximum, par exemple le quota 1 / 2). Le slot sert à ajouter un bouton ou un lien. -->
<script setup>
import { computed } from "vue";

const props = defineProps({
    libelle: { type: String, required: true },
    valeur: { type: String, required: true },
    courant: { type: Number, default: null },
    maximum: { type: Number, default: null }
});
// Pourcentage borné entre 0 et 100 (maximum nul ou courant au-delà : pas de valeur absurde) ; null = pas de barre.
const pourcentage = computed(() => {
    if (props.courant === null || !(props.maximum > 0)) {
        return null;
    }
    return Math.min(100, Math.max(0, Math.round((props.courant / props.maximum) * 100)));
});
</script>

<template>
    <div class="stat">
        <span class="stat__libelle">{{ libelle }}</span>
        <strong class="stat__valeur">{{ valeur }}</strong>
        <div v-if="pourcentage !== null" class="stat__barre" role="progressbar" :aria-valuenow="courant" aria-valuemin="0" :aria-valuemax="maximum" :aria-label="libelle">
            <div class="stat__rempli" :style="{ width: `${pourcentage}%` }" />
        </div>
        <slot />
    </div>
</template>

<style scoped>
.stat { display: flex; flex-direction: column; gap: var(--esp-1); padding: var(--esp-3); border: 1px solid var(--c-bordure); border-radius: var(--rayon); background: var(--c-surface); }
.stat__libelle { color: var(--c-texte-doux); font-size: var(--t-s); }
.stat__valeur { font-size: var(--t-xl); line-height: 1.2; }
.stat__barre { height: 0.5rem; border-radius: 999px; background: var(--c-bordure); overflow: hidden; }
.stat__rempli { height: 100%; background: var(--c-accent); }
</style>

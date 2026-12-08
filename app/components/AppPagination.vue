<!-- Pagination. v-model = page courante (à partir de 1) ; prop : total (nombre de pages, de 1 à 100).
     Un bouton par page (borné par total) plus précédent / suivant désactivés aux extrémités. -->
<script setup>
import { computed } from "vue";

const props = defineProps({ total: { type: Number, required: true, validator: (n) => Number.isInteger(n) && n >= 1 && n <= 100 } });
const page = defineModel({ type: Number, default: 1 });
const pages = computed(() => Array.from({ length: props.total }, (_, i) => i + 1));

// Change de page en restant entre 1 et total.
function aller(numero) {
    page.value = Math.min(props.total, Math.max(1, numero));
}
</script>

<template>
    <nav class="pagination" aria-label="Pagination">
        <AppButton variante="secondaire" :disabled="page <= 1" @click="aller(page - 1)">Précédent</AppButton>
        <AppButton
            v-for="numero in pages" :key="numero" :variante="numero === page ? 'primaire' : 'secondaire'"
            :aria-current="numero === page ? 'page' : undefined" @click="aller(numero)">{{ numero }}</AppButton>
        <AppButton variante="secondaire" :disabled="page >= total" @click="aller(page + 1)">Suivant</AppButton>
    </nav>
</template>

<style scoped>
.pagination { display: flex; flex-wrap: wrap; gap: var(--esp-2); margin-top: var(--esp-3); }
</style>

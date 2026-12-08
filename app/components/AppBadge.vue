<!-- Pastille de statut d'une réservation. Prop : statut (voir app/utils/statuts.js). Le texte est le libellé du statut ;
     les couleurs viennent de la classe .statut--<statut> (charte.css). -->
<script setup>
import { LIBELLES_STATUT, estStatut } from "~/utils/statuts.js";

defineProps({ statut: { type: String, required: true, validator: estStatut } });
</script>

<template>
    <span :class="['badge', `statut--${statut}`]">{{ LIBELLES_STATUT[statut] }}</span>
</template>

<style scoped>
.badge {
    display: inline-block;
    padding: 0 var(--esp-2);
    border: 1px solid var(--statut-bord);
    border-radius: 999px;
    background: var(--statut-fond);
    color: var(--statut-texte);
    font-size: var(--t-s);
    font-weight: 600;
}
</style>

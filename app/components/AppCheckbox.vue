<!-- Case à cocher (booléen). v-model = true / false ; le libellé est fourni par le slot ; autres attributs (disabled...) sur l'<input>.
     Style de la case dans charte.css. -->
<script setup>
defineOptions({ inheritAttrs: false });
const coche = defineModel({ type: Boolean, default: false });
</script>

<template>
    <label class="case">
        <input v-model="coche" type="checkbox" v-bind="$attrs">
        <span><slot /></span>
    </label>
</template>

<style scoped>
.case { display: flex; align-items: center; gap: var(--esp-2); margin-bottom: var(--esp-3); cursor: pointer; }
</style>

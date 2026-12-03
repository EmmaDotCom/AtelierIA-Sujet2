<!-- Menu déroulant. v-model = valeur choisie ; props : label, options ([{ valeur, libelle }]), erreur.
     Les autres attributs (required, disabled...) sont posés sur le <select>. Style dans charte.css ; libellé et erreur dans AppChamp. -->
<script setup>
import { useId } from "vue";

defineOptions({ inheritAttrs: false });
defineProps({
    label: { type: String, required: true },
    // Chaque option doit avoir une valeur et un libellé ; sinon Vue avertit en développement.
    options: {
        type: Array, required: true,
        validator: (liste) => liste.every((o) => typeof o?.valeur === "string" && typeof o?.libelle === "string")
    },
    erreur: { type: String, default: "" }
});
const valeur = defineModel({ type: String, default: "" });
const id = useId();
</script>

<template>
    <AppChamp :id="id" :label="label" :erreur="erreur">
        <select :id="id" v-model="valeur" v-bind="$attrs"
                :aria-invalid="erreur ? 'true' : undefined" :aria-describedby="erreur ? `${id}-erreur` : undefined">
            <option v-for="option in options" :key="option.valeur" :value="option.valeur">{{ option.libelle }}</option>
        </select>
    </AppChamp>
</template>

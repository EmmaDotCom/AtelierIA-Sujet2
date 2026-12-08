<!-- Champ de saisie (texte, e-mail, mot de passe, date...). v-model = valeur ; props : label, type, erreur.
     Les autres attributs (required, disabled, placeholder, autocomplete...) sont posés sur l'<input> lui-même.
     Le style de l'<input> est dans charte.css ; libellé et erreur dans AppChamp. -->
<script setup>
import { useId } from "vue";

defineOptions({ inheritAttrs: false });
defineProps({
    label: { type: String, required: true },
    type: { type: String, default: "text" },
    erreur: { type: String, default: "" }
});
const valeur = defineModel({ type: String, default: "" });
const id = useId(); // identifiant unique, identique côté serveur et navigateur
</script>

<template>
    <AppChamp :id="id" :label="label" :erreur="erreur">
        <input :id="id" v-model="valeur" :type="type" v-bind="$attrs"
               :aria-invalid="erreur ? 'true' : undefined" :aria-describedby="erreur ? `${id}-erreur` : undefined">
    </AppChamp>
</template>

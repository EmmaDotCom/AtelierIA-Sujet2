<!-- Enveloppe commune des champs de formulaire : libellé, contrôle (slot) et message d'erreur.
     Props : id (celui du contrôle, pour lier le libellé), label, erreur (texte ; vide = pas d'erreur).
     Parent de AppInput et AppSelect : le libellé et l'erreur ne sont écrits qu'ici. L'erreur porte l'id `<id>-erreur`. -->
<script setup>
defineProps({
    id: { type: String, required: true },
    label: { type: String, required: true },
    erreur: { type: String, default: "" }
});
</script>

<template>
    <div class="champ">
        <label :for="id">{{ label }}</label>
        <slot />
        <p v-if="erreur" :id="`${id}-erreur`" class="champ__erreur" role="alert">{{ erreur }}</p>
    </div>
</template>

<style scoped>
.champ { display: flex; flex-direction: column; gap: var(--esp-1); margin-bottom: var(--esp-3); }
label { font-size: var(--t-s); font-weight: 600; }
.champ__erreur { margin: 0; color: var(--c-erreur); font-size: var(--t-s); }
</style>

<!-- Bouton de la charte. Props : variante (primaire | secondaire | danger), type (button | submit), disabled.
     Le contenu du bouton est fourni par le slot ; le clic est transmis tel quel (attribut @click du parent). -->
<script setup>
defineProps({
    variante: { type: String, default: "primaire", validator: (v) => ["primaire", "secondaire", "danger"].includes(v) },
    type: { type: String, default: "button" },
    disabled: { type: Boolean, default: false }
});
</script>

<template>
    <button :type="type" :disabled="disabled" :class="['btn', `btn--${variante}`]">
        <slot />
    </button>
</template>

<style scoped>
.btn {
    padding: var(--esp-2) var(--esp-4);
    border: 1px solid transparent;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}
.btn--primaire { background: var(--c-accent); color: var(--c-accent-texte); }
.btn--primaire:hover:not(:disabled) { background: var(--c-accent-fonce); }
.btn--secondaire { background: var(--c-surface); color: var(--c-texte); border-color: var(--c-bordure); }
.btn--secondaire:hover:not(:disabled) { background: var(--c-fond); border-color: var(--c-texte-doux); }
.btn--danger { background: var(--c-erreur); color: var(--c-accent-texte); }
.btn--danger:hover:not(:disabled) { filter: brightness(0.9); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>

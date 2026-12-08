<!-- Bouton de la charte. Props : variante (primaire | secondaire | danger), type (button | submit), disabled,
     grand (plus haut, texte plus grand, pleine largeur), to (si fourni, c'est un lien vers cette page, avec le même aspect).
     Le contenu est fourni par le slot ; le clic est transmis tel quel (attribut @click du parent). -->
<script setup>
import { computed, resolveComponent } from "vue";

const props = defineProps({
    variante: { type: String, default: "primaire", validator: (v) => ["primaire", "secondaire", "danger"].includes(v) },
    type: { type: String, default: "button" },
    disabled: { type: Boolean, default: false },
    grand: { type: Boolean, default: false },
    to: { type: String, default: "" }
});

// Lien Nuxt si `to` est fourni, sinon vrai bouton. Les attributs propres à chaque cas sont calculés ici.
const element = computed(() => (props.to ? resolveComponent("NuxtLink") : "button"));
const attributs = computed(() => (props.to ? { to: props.to } : { type: props.type, disabled: props.disabled }));
</script>

<template>
    <component :is="element" v-bind="attributs" :class="['btn', `btn--${variante}`, { 'btn--grand': grand }]">
        <slot />
    </component>
</template>

<style scoped>
.btn {
    display: inline-block;
    padding: var(--esp-2) var(--esp-4);
    border: 1px solid transparent;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 600;
    text-align: center;
    text-decoration: none;
    cursor: pointer;
}
.btn--grand { width: 100%; padding: var(--esp-4); font-size: var(--t-l); }
.btn--primaire { background: var(--c-accent); color: var(--c-accent-texte); }
.btn--primaire:hover:not(:disabled) { background: var(--c-accent-fonce); }
.btn--secondaire { background: var(--c-surface); color: var(--c-texte); border-color: var(--c-bordure); }
.btn--secondaire:hover:not(:disabled) { background: var(--c-fond); border-color: var(--c-texte-doux); }
.btn--danger { background: var(--c-erreur); color: var(--c-accent-texte); }
.btn--danger:hover:not(:disabled) { filter: brightness(0.9); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>

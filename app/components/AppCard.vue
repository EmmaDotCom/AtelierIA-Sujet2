<!-- Carte : bloc blanc avec bordure. Prop facultative : titre (affiché en <h2>). Le contenu est le slot. -->
<script setup>
defineProps({ titre: { type: String, default: "" } });
</script>

<template>
    <section class="carte">
        <h2 v-if="titre">{{ titre }}</h2>
        <slot />
    </section>
</template>

<style scoped>
.carte {
    margin-bottom: var(--esp-4);
    padding: var(--esp-4);
    border: 1px solid var(--c-ligne);
    border-radius: var(--rayon);
    background: var(--c-surface);
    box-shadow: 0 1px 3px rgb(59 36 32 / 8%); /* carte posée sur le fond, comme les blocs de Pronote */
}
</style>

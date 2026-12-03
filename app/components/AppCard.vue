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
    border: 1px solid var(--c-bordure);
    border-radius: var(--rayon);
    background: var(--c-surface);
}
</style>

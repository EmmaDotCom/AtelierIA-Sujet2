<!-- Barre de navigation. Prop : liens ([{ to, libelle }]). Le lien de la page courante est souligné (aria-current).
     Passe en colonne sous 600 px de large (seul point de rupture de la charte). -->
<script setup>
defineProps({
    liens: {
        type: Array, required: true,
        validator: (liste) => liste.every((l) => typeof l?.to === "string" && typeof l?.libelle === "string")
    }
});
</script>

<template>
    <nav aria-label="Navigation principale">
        <ul>
            <li v-for="lien in liens" :key="lien.to"><NuxtLink :to="lien.to">{{ lien.libelle }}</NuxtLink></li>
        </ul>
    </nav>
</template>

<style scoped>
ul { display: flex; gap: var(--esp-3); margin: 0; padding: 0; list-style: none; }
a { color: var(--c-texte); text-decoration: none; font-weight: 600; }
a:hover { color: var(--c-accent-fonce); }
a[aria-current="page"] { color: var(--c-accent-fonce); text-decoration: underline; text-underline-offset: 0.3em; }
@media (max-width: 600px) { ul { flex-direction: column; gap: var(--esp-1); } }
</style>

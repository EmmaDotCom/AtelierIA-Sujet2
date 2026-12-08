<!-- Frise chronologique (historique d'une réservation), du plus ancien au plus récent.
     Prop : evenements ([{ id, quand, titre, detail }]). Lecture seule : aucun bouton, l'historique n'est pas modifiable. -->
<script setup>
defineProps({
    evenements: {
        type: Array, required: true,
        validator: (liste) => liste.every((e) => typeof e?.quand === "string" && typeof e?.titre === "string")
    }
});
</script>

<template>
    <ol class="frise">
        <li v-for="evenement in evenements" :key="evenement.id" class="frise__evenement">
            <time class="frise__quand">{{ evenement.quand }}</time>
            <strong>{{ evenement.titre }}</strong>
            <span v-if="evenement.detail" class="frise__detail">{{ evenement.detail }}</span>
        </li>
    </ol>
</template>

<style scoped>
.frise { margin: 0; padding: 0 0 0 var(--esp-3); border-left: 2px solid var(--c-bordure); list-style: none; }
.frise__evenement { position: relative; display: flex; flex-direction: column; padding-bottom: var(--esp-3); }
.frise__evenement::before { content: ""; position: absolute; left: calc(-1 * var(--esp-3) - 6px); top: 0.4rem; width: 10px; height: 10px; border-radius: 50%; background: var(--c-accent); }
.frise__quand { color: var(--c-texte-doux); font-size: var(--t-s); }
.frise__detail { color: var(--c-texte-doux); font-size: var(--t-s); }
</style>

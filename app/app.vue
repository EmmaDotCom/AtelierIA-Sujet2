<!-- Racine de l'application : gabarit commun (en-tête, contenu de la page correspondant à l'URL, pied de page). -->
<script setup>
import { useRoute } from "#imports";
import { estPageConnexion } from "~/utils/acces.js";

const route = useRoute();
</script>

<template>
    <div class="site">
        <AppHeader :sans-navigation="estPageConnexion(route.path)" />
        <main class="conteneur site__contenu">
            <NuxtPage />
        </main>
        <AppFooter />
    </div>
</template>

<style>
/* Le pied de page reste en bas de l'écran même quand la page est courte. */
.site { display: flex; flex-direction: column; min-height: 100vh; }
.site__contenu { flex: 1; padding-block: var(--esp-4); }
</style>

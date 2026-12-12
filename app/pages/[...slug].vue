<!-- Page « introuvable » : prend toute adresse qu'aucune autre page ne gère (les visiteurs non connectés sont redirigés avant).
     Une adresse /api/... inconnue reste une vraie erreur 404 (pas une page HTML avec le code 200) : les clients de l'API s'y fient. -->
<script setup>
import { createError, setResponseStatus, useHead, useRequestEvent, useRoute } from "#imports";

useHead({ title: "Page introuvable" });
if (useRoute().path.startsWith("/api")) {
    throw createError({ statusCode: 404, statusMessage: "Not Found" });
}
const evenement = useRequestEvent(); // défini seulement lors du rendu serveur
if (evenement) {
    setResponseStatus(evenement, 404);
}
</script>

<template>
    <AppCard titre="Page introuvable" data-testid="introuvable">
        <p>Cette page n'existe pas.</p>
        <AppButton to="/tableau-de-bord">Retour au tableau de bord</AppButton>
    </AppCard>
</template>

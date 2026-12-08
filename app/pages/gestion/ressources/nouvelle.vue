<!-- Gestionnaire : création d'une ressource (formulaire partagé AppFormRessource). MAQUETTE : rien n'est enregistré. -->
<script setup>
import { ref } from "vue";
import { useHead } from "#imports";

useHead({ title: "Nouvelle ressource" });
const message = ref("");
</script>

<template>
    <div>
        <h1 data-testid="titre">Nouvelle ressource</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppFormRessource titre="Informations" @enregistrer="(r) => (message = `Ressource « ${r.nom} » enregistrée (maquette).`)" />
    </div>
</template>

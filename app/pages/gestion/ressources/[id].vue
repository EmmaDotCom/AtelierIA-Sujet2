<!-- Gestionnaire : modification d'une ressource existante (formulaire partagé AppFormRessource). Identifiant inconnu : message d'erreur. -->
<script setup>
import { ref } from "vue";
import { useHead, useRoute } from "#imports";
import { RESSOURCES } from "~/utils/donnees-maquette.js";

useHead({ title: "Modifier la ressource" });
const route = useRoute();
const ressource = RESSOURCES.find((r) => String(r.id) === route.params.id) ?? null;
const message = ref("");
</script>

<template>
    <div>
        <h1 data-testid="titre">Modifier la ressource</h1>
        <AppAlerte v-if="!ressource" type="erreur" data-testid="introuvable">Cette ressource n'existe pas.</AppAlerte>
        <template v-else>
            <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
            <AppFormRessource :ressource="ressource" :titre="ressource.nom" @enregistrer="(r) => (message = `Ressource « ${r.nom} » mise à jour (maquette).`)" />
        </template>
    </div>
</template>

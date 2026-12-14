<!-- Gestionnaire : création d'une ressource (formulaire partagé AppFormRessource), enregistrée par POST /api/ressources.
     Une erreur du serveur (par exemple « seule une salle peut être une salle de TP ») est affichée telle quelle. -->
<script setup>
import { ref } from "vue";
import { useHead } from "#imports";
import { creerRessource } from "~/utils/appels.js";
import { messageErreur } from "~/utils/api.js";

useHead({ title: "Nouvelle ressource" });
const message = ref("");
const erreur = ref("");

// Envoie la ressource saisie à l'API ; succès et échec sont annoncés, jamais avalés.
async function enregistrer(saisie) {
    message.value = "";
    erreur.value = "";
    try {
        const creee = await creerRessource(saisie);
        message.value = `Ressource « ${creee.nom} » enregistrée.`;
    } catch (e) {
        erreur.value = messageErreur(e, "Enregistrement impossible.");
    }
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Nouvelle ressource</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur">{{ erreur }}</AppAlerte>
        <AppFormRessource titre="Informations" @enregistrer="enregistrer" />
    </div>
</template>

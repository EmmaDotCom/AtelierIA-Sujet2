<!-- Gestionnaire : modification d'une ressource existante (formulaire partagé AppFormRessource), enregistrée par PATCH /api/ressources/:id.
     La ressource est cherchée dans la liste de gestion (GET /api/ressources?toutes=1). Identifiant inconnu : message d'erreur. -->
<script setup>
import { ref } from "vue";
import { useHead, useRoute } from "#imports";
import { chargerToutesRessources, modifierRessource } from "~/utils/appels.js";
import { messageErreur } from "~/utils/api.js";
import { useCharge } from "~/composables/useCharge.js";

useHead({ title: "Modifier la ressource" });
const route = useRoute();
const ressource = ref(null);
const message = ref("");
const erreurEnvoi = ref("");
const { chargement, erreur } = useCharge(async () => {
    const toutes = await chargerToutesRessources();
    ressource.value = toutes.find((r) => String(r.id) === route.params.id) ?? null;
}, "Ressource indisponible.");

// Envoie les valeurs saisies à l'API ; le message du serveur est affiché en cas de refus.
async function enregistrer(saisie) {
    message.value = "";
    erreurEnvoi.value = "";
    try {
        const misAJour = await modifierRessource(ressource.value.id, saisie);
        message.value = `Ressource « ${misAJour.nom} » mise à jour.`;
    } catch (e) {
        erreurEnvoi.value = messageErreur(e, "Enregistrement impossible.");
    }
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Modifier la ressource</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur">{{ erreur }}</AppAlerte>
        <p v-else-if="chargement">Chargement...</p>
        <AppAlerte v-else-if="!ressource" type="erreur" data-testid="introuvable">Cette ressource n'existe pas.</AppAlerte>
        <template v-else>
            <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
            <AppAlerte v-if="erreurEnvoi" type="erreur" data-testid="erreur-envoi">{{ erreurEnvoi }}</AppAlerte>
            <AppFormRessource :ressource="ressource" :titre="ressource.nom" @enregistrer="enregistrer" />
        </template>
    </div>
</template>

<!-- Gestionnaire : liste des ressources (salles et matériel) avec leurs règles (salle de TP, validation requise, état).
     Les données viennent de GET /api/ressources?toutes=1 (inactives comprises, permission gerer_ressources). -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { chargerToutesRessources } from "~/utils/appels.js";
import { useCharge } from "~/composables/useCharge.js";

useHead({ title: "Gestion des ressources" });
const COLONNES = [{ cle: "nom", libelle: "Nom" }, { cle: "type", libelle: "Type" }, { cle: "tp", libelle: "TP" }, { cle: "validation", libelle: "Validation" }, { cle: "etat", libelle: "État" }, { cle: "action", libelle: "Action" }];
const ressources = ref([]);
const { chargement, erreur } = useCharge(async () => { ressources.value = await chargerToutesRessources(); }, "Liste des ressources indisponible.");

const lignes = computed(() => ressources.value.map((r) => ({
    ...r, type: r.type === "salle" ? "Salle" : "Matériel", tp: r.tp ? "oui" : "non", validation: r.validation ? "manuelle" : "automatique", etat: r.active ? "Active" : "Inactive"
})));
</script>

<template>
    <div>
        <div class="entete-section">
            <h1 data-testid="titre">Ressources</h1>
            <AppButton to="/gestion/ressources/nouvelle" data-testid="nouvelle">Nouvelle ressource</AppButton>
        </div>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur">{{ erreur }}</AppAlerte>
        <p v-if="chargement">Chargement des ressources...</p>
        <AppTable v-else :colonnes="COLONNES" :lignes="lignes" legende="Ressources" data-testid="tableau-ressources">
            <template #cell-action="{ ligne }"><AppButton :to="`/gestion/ressources/${ligne.id}`" variante="secondaire">Modifier</AppButton></template>
        </AppTable>
    </div>
</template>

<style scoped>
.entete-section { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); }
</style>

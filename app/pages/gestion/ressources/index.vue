<!-- Gestionnaire : liste des ressources (salles et matériel) avec leurs règles (salle de TP, validation requise, état). -->
<script setup>
import { useHead } from "#imports";
import { RESSOURCES } from "~/utils/donnees-maquette.js";

useHead({ title: "Gestion des ressources" });
const COLONNES = [{ cle: "nom", libelle: "Nom" }, { cle: "type", libelle: "Type" }, { cle: "tp", libelle: "TP" }, { cle: "validation", libelle: "Validation" }, { cle: "etat", libelle: "État" }, { cle: "action", libelle: "Action" }];
const lignes = RESSOURCES.map((r) => ({
    ...r, type: r.type === "salle" ? "Salle" : "Matériel", tp: r.tp ? "oui" : "non", validation: r.validation ? "manuelle" : "automatique", etat: r.active ? "Active" : "Inactive"
}));
</script>

<template>
    <div>
        <div class="entete-section">
            <h1 data-testid="titre">Ressources</h1>
            <AppButton to="/gestion/ressources/nouvelle" data-testid="nouvelle">Nouvelle ressource</AppButton>
        </div>
        <AppTable :colonnes="COLONNES" :lignes="lignes" legende="Ressources" data-testid="tableau-ressources">
            <template #cell-action="{ ligne }"><AppButton :to="`/gestion/ressources/${ligne.id}`" variante="secondaire">Modifier</AppButton></template>
        </AppTable>
    </div>
</template>

<style scoped>
.entete-section { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); }
</style>

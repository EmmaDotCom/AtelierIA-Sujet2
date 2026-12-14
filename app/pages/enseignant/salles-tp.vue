<!-- Salles de TP (enseignant) : état du jour de chaque salle, accès au planning et à la demande, liste de mes réservations de TP.
     « Gestion de salle » côté enseignant = consulter et réserver les salles de TP (les gérer reste au gestionnaire).
     Données lues dans l'API : ressources, occupation de la semaine (anonyme) et mes réservations. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useCharge } from "~/composables/useCharge.js";
import { chargerOccupation, chargerReservations, chargerRessources } from "~/utils/appels.js";
import { partiesParis } from "~/utils/adaptateurs.js";
import { lundiDe } from "~/utils/dates.js";

useHead({ title: "Salles de TP" });
const salles = ref([]);
const occupations = ref({}); // id de salle -> créneaux occupés AUJOURD'HUI
const mes = ref([]);
const COLONNES = [{ cle: "ressource", libelle: "Salle" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "statut", libelle: "Statut" }];
const { erreur } = useCharge(async () => {
    const aujourdhui = partiesParis(new Date()).date;
    salles.value = (await chargerRessources()).filter((r) => r.tp);
    const semaines = await Promise.all(salles.value.map((s) => chargerOccupation(s.id, lundiDe(aujourdhui))));
    occupations.value = Object.fromEntries(salles.value.map((s, i) => [s.id, semaines[i].filter((c) => c.date === aujourdhui)]));
    mes.value = await chargerReservations();
}, "Impossible de charger les salles de TP.");

// Mes réservations de salles de TP seulement.
const mesReservations = computed(() => mes.value.filter((r) => salles.value.some((s) => s.id === r.ressourceId)));
</script>

<template>
    <div>
        <h1 data-testid="titre">Salles de TP</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <div class="cartes">
            <AppCard v-for="salle in salles" :key="salle.id" :titre="salle.nom" :data-testid="`salle-${salle.id}`">
                <p>{{ salle.validation ? "Validation requise" : "Acceptation automatique" }}</p>
                <p v-if="(occupations[salle.id] ?? []).length === 0">Aujourd'hui : libre</p>
                <p v-for="(c, i) in occupations[salle.id]" :key="i">Aujourd'hui : {{ c.debut }} h - {{ c.fin }} h réservée</p>
                <div class="ligne"><AppButton to="/planning" variante="secondaire">Planning</AppButton><AppButton :to="`/reservations/nouvelle?ressource=${salle.id}`">Réserver</AppButton></div>
            </AppCard>
        </div>
        <h2>Mes réservations de salles de TP</h2>
        <AppTable :colonnes="COLONNES" :lignes="mesReservations" vide="Aucune réservation de salle de TP." legende="Mes réservations de salles de TP">
            <template #cell-statut="{ ligne }"><AppBadge :statut="ligne.statut" /></template>
        </AppTable>
    </div>
</template>

<style scoped>
.cartes { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--esp-3); }
.ligne { display: flex; flex-wrap: wrap; gap: var(--esp-2); }
</style>

<!-- Salles de TP (enseignant) : état du jour de chaque salle, accès au planning et à la demande, liste de mes réservations de TP.
     « Gestion de salle » côté enseignant = consulter et réserver les salles de TP (les gérer reste au gestionnaire). Données factices. -->
<script setup>
import { computed } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { MAINTENANT, RESERVATIONS, RESSOURCES, decrire, reservationsDe } from "~/utils/donnees-maquette.js";

useHead({ title: "Salles de TP" });
const { utilisateur } = useSession();
const salles = RESSOURCES.filter((r) => r.tp && r.active);
const aujourdhui = MAINTENANT.slice(0, 10);
const COLONNES = [{ cle: "ressource", libelle: "Salle" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "statut", libelle: "Statut" }];

// Réservations du jour d'une salle, pour afficher « libre » ou les horaires pris.
const duJour = (salle) => RESERVATIONS.filter((r) => r.ressourceId === salle.id && r.date === aujourdhui && ["validee", "demandee"].includes(r.statut));
const mesReservations = computed(() => reservationsDe(utilisateur.value.id).filter((r) => salles.some((s) => s.id === r.ressourceId)).map(decrire));
</script>

<template>
    <div>
        <h1 data-testid="titre">Salles de TP</h1>
        <div class="cartes">
            <AppCard v-for="salle in salles" :key="salle.id" :titre="salle.nom" :data-testid="`salle-${salle.id}`">
                <p>{{ salle.capacite }} places, {{ salle.validation ? "validation requise" : "acceptation automatique" }}</p>
                <p v-if="duJour(salle).length === 0">Aujourd'hui : libre</p>
                <p v-for="r in duJour(salle)" :key="r.id">Aujourd'hui : {{ r.debut }} h - {{ r.fin }} h réservée</p>
                <div class="ligne"><AppButton to="/planning" variante="secondaire">Planning</AppButton><AppButton to="/reservations/nouvelle">Réserver</AppButton></div>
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

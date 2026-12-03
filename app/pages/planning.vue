<!-- Planning hebdomadaire des ressources, pour étudiants et enseignants. Mes réservations sont détaillées ; celles des autres
     apparaissent « Occupé » sans nom ni statut (confidentialité). Données factices. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { LUNDI_MAQUETTE, creneauxDeLaSemaine } from "~/utils/donnees-maquette.js";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Planning" });
const { utilisateur } = useSession();
const lundi = ref(LUNDI_MAQUETTE);
const creneaux = computed(() => creneauxDeLaSemaine(lundi.value, { utilisateurId: utilisateur.value.id, anonymes: true }));
</script>

<template>
    <div>
        <h1 data-testid="titre">Planning</h1>
        <AppSemaine v-model="lundi" />
        <AppCard>
            <AppPlanning :creneaux="creneaux" data-testid="planning" />
            <p class="legende">Légende : <AppBadge v-for="(libelle, cle) in LIBELLES_STATUT" :key="cle" :statut="cle" /> Les créneaux « Occupé » sont ceux d'autres personnes.</p>
        </AppCard>
    </div>
</template>

<style scoped>
.legende { display: flex; flex-wrap: wrap; align-items: center; gap: var(--esp-2); margin: var(--esp-3) 0 0; font-size: var(--t-s); }
</style>

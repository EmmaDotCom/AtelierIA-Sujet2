<!-- Planning hebdomadaire des ressources, pour étudiants et enseignants. Mes réservations sont détaillées ; celles des autres
     apparaissent « Occupé » sans nom ni statut (confidentialité : le serveur ne renvoie jamais l'identité). Semaine courante au départ. -->
<script setup>
import { computed, ref, watch } from "vue";
import { useHead } from "#imports";
import { useCharge } from "~/composables/useCharge.js";
import { chargerOccupation, chargerReservations, chargerRessources } from "~/utils/appels.js";
import { fusionnerPlanning } from "~/utils/adaptateurs.js";
import { ajouterJours, lundiDe } from "~/utils/dates.js";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Planning" });
const lundi = ref(null); // fixé au chargement : la semaine courante dépend de l'horloge du navigateur
const occupations = ref([]);
const miennes = ref([]);
const ressources = ref([]);
const { erreur, recharger } = useCharge(async () => {
    lundi.value ??= lundiDe(new Date().toISOString().slice(0, 10)); // relancé à chaque changement de semaine : ne pas revenir à aujourd'hui
    ressources.value = await chargerRessources();
    miennes.value = await chargerReservations();
    await chargerSemaine();
}, "Impossible de charger le planning.");

// Lit les créneaux occupés de chaque ressource pour la semaine affichée (une requête par ressource, en parallèle).
async function chargerSemaine() {
    const parRessource = await Promise.all(ressources.value.map((r) => chargerOccupation(r.id, lundi.value)));
    occupations.value = parRessource.flat();
}
watch(lundi, (nouveau, ancien) => { if (ancien) { recharger(); } });

const creneaux = computed(() => {
    const dernier = lundi.value ? ajouterJours(lundi.value, 4) : "";
    const dansLaSemaine = miennes.value.filter((r) => lundi.value && r.date >= lundi.value && r.date <= dernier);
    return fusionnerPlanning(occupations.value.filter((o) => o.jour < 5), dansLaSemaine);
});
</script>

<template>
    <div>
        <h1 data-testid="titre">Planning</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <AppSemaine v-if="lundi" v-model="lundi" />
        <AppCard>
            <AppPlanning :creneaux="creneaux" data-testid="planning" />
            <p class="legende">Légende : <AppBadge v-for="(libelle, cle) in LIBELLES_STATUT" :key="cle" :statut="cle" /> Les créneaux « Occupé » sont ceux d'autres personnes.</p>
        </AppCard>
    </div>
</template>

<style scoped>
.legende { display: flex; flex-wrap: wrap; align-items: center; gap: var(--esp-2); margin: var(--esp-3) 0 0; font-size: var(--t-s); }
</style>

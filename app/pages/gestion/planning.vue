<!-- Gestionnaire : administration de l'emploi du temps. Toutes les ressources, noms visibles, filtres, volet de détail au clic sur
     un créneau avec valider / refuser / annuler. MAQUETTE : les actions changent l'écran seulement (états gardés dans `etats`). -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { LUNDI_MAQUETTE, RESSOURCES, RESERVATIONS, creneauxDeLaSemaine, decrire } from "~/utils/donnees-maquette.js";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Emploi du temps" });
const lundi = ref(LUNDI_MAQUETTE);
const ressource = ref("toutes");
const statut = ref("tous");
const avecRefusees = ref(false);
const etats = ref({}); // id de réservation -> statut modifié par une action du gestionnaire
const choisi = ref(null);
const volet = ref(false);

const OPTIONS_RESSOURCES = [{ valeur: "toutes", libelle: "Toutes les ressources" }, ...RESSOURCES.map((r) => ({ valeur: String(r.id), libelle: r.nom }))];
const OPTIONS_STATUTS = [{ valeur: "tous", libelle: "Tous les statuts" }, ...Object.entries(LIBELLES_STATUT).map(([valeur, libelle]) => ({ valeur, libelle }))];

// Créneaux de la semaine avec les statuts modifiés, puis filtrés (les refusés et annulés sont cachés tant que la case n'est pas cochée).
const creneaux = computed(() => creneauxDeLaSemaine(lundi.value, { avecDemandeur: true })
    .map((c) => ({ ...c, statut: etats.value[c.id] ?? c.statut }))
    .filter((c) => (ressource.value === "toutes" || String(c.ressourceId) === ressource.value)
        && (statut.value === "tous" || c.statut === statut.value)
        && (avecRefusees.value || !["refusee", "annulee"].includes(c.statut))));
const detail = computed(() => {
    const brute = RESERVATIONS.find((r) => r.id === choisi.value);
    return brute ? { ...decrire(brute), statut: etats.value[brute.id] ?? brute.statut } : null;
});

function ouvrir(id) {
    choisi.value = id;
    volet.value = true;
}

// Applique un nouveau statut à la réservation ouverte et referme le volet.
function changer(nouveauStatut) {
    etats.value = { ...etats.value, [choisi.value]: nouveauStatut };
    volet.value = false;
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Emploi du temps (administration)</h1>
        <AppSemaine v-model="lundi" />
        <div class="filtres">
            <AppSelect v-model="ressource" label="Ressource" :options="OPTIONS_RESSOURCES" data-testid="filtre-ressource" />
            <AppSelect v-model="statut" label="Statut" :options="OPTIONS_STATUTS" />
            <AppCheckbox v-model="avecRefusees">Afficher les refusées et annulées</AppCheckbox>
        </div>
        <AppCard><AppPlanning :creneaux="creneaux" cliquable data-testid="planning" @choisir="ouvrir" /></AppCard>
        <AppModal v-model="volet" titre="Détail du créneau" cote="droite">
            <div v-if="detail" data-testid="detail">
                <p><AppBadge :statut="detail.statut" /></p>
                <p>{{ detail.ressource }}<br>{{ detail.jour }}, {{ detail.horaire }}<br>{{ detail.demandeur }}</p>
                <div class="actions">
                    <AppButton v-if="detail.statut === 'demandee'" data-testid="detail-valider" @click="changer('validee')">Valider</AppButton>
                    <AppButton v-if="detail.statut === 'demandee'" variante="danger" @click="changer('refusee')">Refuser</AppButton>
                    <AppButton v-if="['validee', 'demandee'].includes(detail.statut)" variante="secondaire" @click="changer('annulee')">Annuler la réservation</AppButton>
                </div>
            </div>
        </AppModal>
    </div>
</template>

<style scoped>
.filtres { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--esp-3); align-items: end; }
.actions { display: flex; flex-wrap: wrap; gap: var(--esp-2); }
</style>

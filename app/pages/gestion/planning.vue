<!-- Gestionnaire : administration de l'emploi du temps. Toutes les réservations (GET /api/reservations), noms visibles, filtres, volet de
     détail au clic sur un créneau avec valider / refuser / annuler (POST /api/reservations/:id/:action). Le serveur décide : son refus
     (droit manquant, annulation tardive, transition interdite) est affiché dans la page. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useCharge } from "~/composables/useCharge.js";
import { agirSurReservation, chargerReservations, chargerRessources } from "~/utils/appels.js";
import { messageErreur } from "~/utils/api.js";
import { versCreneau } from "~/utils/adaptateurs.js";
import { ajouterJours, lundiDe } from "~/utils/dates.js";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Emploi du temps" });
const lundi = ref(null); // semaine courante, fixée au chargement (horloge du navigateur)
const ressource = ref("toutes");
const statut = ref("tous");
const avecRefusees = ref(false);
const choisi = ref(null);
const volet = ref(false);
const reservations = ref([]);
const ressources = ref([]);
const erreurAction = ref("");
const { erreur, recharger } = useCharge(async () => {
    lundi.value ??= lundiDe(new Date().toISOString().slice(0, 10));
    [reservations.value, ressources.value] = await Promise.all([chargerReservations(), chargerRessources()]);
}, "Impossible de charger l'emploi du temps.");

const OPTIONS_RESSOURCES = computed(() => [{ valeur: "toutes", libelle: "Toutes les ressources" }, ...ressources.value.map((r) => ({ valeur: String(r.id), libelle: r.nom }))]);
const OPTIONS_STATUTS = [{ valeur: "tous", libelle: "Tous les statuts" }, ...Object.entries(LIBELLES_STATUT).map(([valeur, libelle]) => ({ valeur, libelle }))];

// Créneaux de la semaine (lundi à vendredi), puis filtrés : les refusés et annulés sont cachés tant que la case n'est pas cochée.
const creneaux = computed(() => {
    const dernier = lundi.value ? ajouterJours(lundi.value, 4) : "";
    return reservations.value
        .filter((r) => lundi.value && r.date >= lundi.value && r.date <= dernier)
        .filter((r) => (ressource.value === "toutes" || String(r.ressourceId) === ressource.value)
            && (statut.value === "tous" || r.statut === statut.value)
            && (avecRefusees.value || !["refusee", "annulee"].includes(r.statut)))
        .map((r) => versCreneau(r, `${r.ressource} - ${r.demandeur}`));
});
const detail = computed(() => reservations.value.find((r) => r.id === choisi.value) ?? null);

function ouvrir(id) {
    choisi.value = id;
    erreurAction.value = "";
    volet.value = true;
}

// Applique l'action à la réservation ouverte : le serveur répond, puis la liste est relue et le volet se referme.
async function changer(action) {
    try {
        await agirSurReservation(choisi.value, action);
        erreurAction.value = "";
        volet.value = false;
        await recharger();
    } catch (e) {
        erreurAction.value = messageErreur(e, "L'action a échoué. Réessayez.");
        volet.value = false;
    }
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Emploi du temps (administration)</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <AppAlerte v-if="erreurAction" type="erreur" data-testid="erreur-action">{{ erreurAction }}</AppAlerte>
        <AppSemaine v-if="lundi" v-model="lundi" />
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
                    <AppButton v-if="detail.statut === 'demandee'" data-testid="detail-valider" @click="changer('valider')">Valider</AppButton>
                    <AppButton v-if="detail.statut === 'demandee'" variante="danger" data-testid="detail-refuser" @click="changer('refuser')">Refuser</AppButton>
                    <AppButton v-if="['validee', 'demandee'].includes(detail.statut)" variante="secondaire" data-testid="detail-annuler" @click="changer('annuler')">Annuler la réservation</AppButton>
                </div>
            </div>
        </AppModal>
    </div>
</template>

<style scoped>
.filtres { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--esp-3); align-items: end; }
.actions { display: flex; flex-wrap: wrap; gap: var(--esp-2); }
</style>

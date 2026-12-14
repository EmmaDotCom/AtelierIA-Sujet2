<!-- Gestionnaire : historique complet, LECTURE SEULE (aucun bouton modifier ou supprimer : il est non modifiable par conception).
     Données : GET /api/historique (permission voir_historique) et GET /api/reservations (pour la ressource de chaque ligne).
     Filtres, pagination (5 lignes par page) et export CSV des lignes filtrées. Le rôle affiché est celui de l'acteur au moment de l'action. -->
<script setup>
import { computed, ref, watch } from "vue";
import { useHead } from "#imports";
import { useCharge } from "~/composables/useCharge.js";
import { chargerHistorique, chargerReservations, chargerRessources } from "~/utils/appels.js";
import { ACTIONS_HISTORIQUE } from "~/utils/adaptateurs.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { versCsv } from "~/utils/csv.js";

useHead({ title: "Historique" });
const PAR_PAGE = 5;
const COLONNES = [{ cle: "quand", libelle: "Date et heure (Paris)" }, { cle: "acteur", libelle: "Acteur (rôle à ce moment)" }, { cle: "libelleAction", libelle: "Action" }, { cle: "reservation", libelle: "Réservation" }];
const OPTIONS_ACTIONS = [{ valeur: "toutes", libelle: "Toutes les actions" }, ...Object.entries(ACTIONS_HISTORIQUE).map(([valeur, libelle]) => ({ valeur, libelle }))];

const action = ref("toutes");
const ressource = ref("toutes");
const utilisateur = ref("");
const page = ref(1);
const ressources = ref([]);
const toutes = ref([]);

// Lignes lisibles (noms au lieu d'identifiants), de la plus récente à la plus ancienne (l'API les trie déjà ainsi).
const { erreur } = useCharge(async () => {
    const [historique, reservations, liste] = await Promise.all([chargerHistorique(), chargerReservations(), chargerRessources()]);
    ressources.value = liste;
    const parId = new Map(reservations.map((r) => [r.id, r]));
    toutes.value = historique.map((h) => ({
        ...h,
        acteur: `${h.acteurNom} (${(LIBELLES_ROLE[h.acteurRole] ?? h.acteurRole).toLowerCase()})`,
        ressourceId: parId.get(h.reservationId)?.ressourceId,
        reservation: `#${h.reservationId} ${parId.get(h.reservationId)?.ressource ?? ""}`.trim()
    }));
}, "Impossible de charger l'historique.");

const OPTIONS_RESSOURCES = computed(() => [{ valeur: "toutes", libelle: "Toutes les ressources" }, ...ressources.value.map((r) => ({ valeur: String(r.id), libelle: r.nom }))]);
const filtrees = computed(() => toutes.value.filter((l) => (action.value === "toutes" || l.action === action.value)
    && (ressource.value === "toutes" || String(l.ressourceId) === ressource.value)
    && l.acteur.toLowerCase().includes(utilisateur.value.trim().toLowerCase())));
const total = computed(() => Math.max(1, Math.ceil(filtrees.value.length / PAR_PAGE)));
const visibles = computed(() => filtrees.value.slice((page.value - 1) * PAR_PAGE, page.value * PAR_PAGE));
watch([action, ressource, utilisateur], () => { page.value = 1; }); // un filtre change : retour à la première page

// Télécharge les lignes filtrées en CSV ; l'adresse temporaire est libérée juste après le clic.
function exporter() {
    const adresse = URL.createObjectURL(new Blob([versCsv(COLONNES, filtrees.value)], { type: "text/csv;charset=utf-8" }));
    const lien = document.createElement("a");
    lien.href = adresse;
    lien.download = "historique.csv";
    lien.click();
    URL.revokeObjectURL(adresse);
}
</script>

<template>
    <div>
        <div class="entete-section">
            <h1 data-testid="titre">Historique</h1>
            <AppButton variante="secondaire" data-testid="export-csv" @click="exporter">Exporter en CSV</AppButton>
        </div>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <AppAlerte type="info" data-testid="bandeau">Historique non modifiable : aucune ligne ne peut être changée ni supprimée.</AppAlerte>
        <div class="filtres">
            <AppSelect v-model="action" label="Action" :options="OPTIONS_ACTIONS" data-testid="filtre-action" />
            <AppSelect v-model="ressource" label="Ressource" :options="OPTIONS_RESSOURCES" />
            <AppInput v-model="utilisateur" label="Utilisateur" data-testid="filtre-utilisateur" />
        </div>
        <AppTable :colonnes="COLONNES" :lignes="visibles" vide="Aucune ligne ne correspond." legende="Historique" data-testid="tableau-historique" />
        <AppPagination v-model="page" :total="total" />
    </div>
</template>

<style scoped>
.entete-section { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); }
.filtres { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--esp-3); }
</style>

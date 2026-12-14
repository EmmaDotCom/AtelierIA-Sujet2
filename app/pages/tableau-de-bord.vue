<!-- Tableau de bord, différent selon le rôle de la personne connectée : quota et prochaines réservations (étudiant, enseignant),
     demandes en attente et dernières actions (gestionnaire, admin). Données lues dans l'API (réservations, ressources, historique). -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { useCharge } from "~/composables/useCharge.js";
import { chargerHistorique, chargerReservations, chargerRessources } from "~/utils/appels.js";
import { partiesParis } from "~/utils/adaptateurs.js";
import { LIBELLES_ROLE, estRoleGestion } from "~/utils/roles.js";

useHead({ title: "Tableau de bord" });
const { role, utilisateur, profil } = useSession();
const estGestionnaire = computed(() => estRoleGestion(role.value)); // gestionnaire ou admin : tableau de bord de gestion
const reservations = ref([]);
const ressources = ref([]);
const historique = ref([]);
const ACTIFS = ["validee", "demandee"];
const aujourdhui = ref(""); // date du jour à Paris, fixée au chargement (horloge du navigateur)

// Un gestionnaire lit tout (réservations de tout le monde, ressources, historique) ; les autres, leurs seules réservations.
const { erreur } = useCharge(async () => {
    aujourdhui.value = partiesParis(new Date()).date;
    reservations.value = await chargerReservations();
    if (estGestionnaire.value) {
        [ressources.value, historique.value] = await Promise.all([chargerRessources(), chargerHistorique()]);
    }
}, "Impossible de charger le tableau de bord.");

const COLONNES = [{ cle: "ressource", libelle: "Ressource" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "statut", libelle: "Statut" }];
const prochaines = computed(() => reservations.value.filter((r) => r.date >= aujourdhui.value && ACTIFS.includes(r.statut)));
const utilise = computed(() => profil.value?.quota?.utilise ?? 0);
const maximum = computed(() => profil.value?.quota?.max ?? 0);
const enAttente = computed(() => reservations.value.filter((r) => r.statut === "demandee").length);
const duJour = computed(() => reservations.value.filter((r) => r.date === aujourdhui.value && ACTIFS.includes(r.statut)).length);
const dernieres = computed(() => historique.value.slice(0, 4));
</script>

<template>
    <div v-if="utilisateur">
        <h1 data-testid="titre">Bonjour {{ utilisateur.nom.split(" ")[0] }}</h1>
        <p>Profil : {{ LIBELLES_ROLE[role] }}</p>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>

        <div v-if="!estGestionnaire">
            <div class="grille">
                <AppStat libelle="Quota de réservations" :valeur="`${utilise} / ${maximum} actives`" :courant="utilise" :maximum="maximum" data-testid="stat-quota" />
                <AppStat libelle="À venir" :valeur="`${prochaines.length} réservation(s)`" />
                <AppStat libelle="Annulables" :valeur="`${prochaines.filter((r) => r.annulable).length} réservation(s)`" />
            </div>
            <div class="entete-section">
                <h2>Prochaines réservations</h2>
                <AppButton to="/reservations/nouvelle">Nouvelle demande</AppButton>
            </div>
            <AppTable :colonnes="COLONNES" :lignes="prochaines" vide="Aucune réservation à venir." legende="Prochaines réservations">
                <template #cell-statut="{ ligne }"><AppBadge :statut="ligne.statut" /></template>
            </AppTable>
        </div>

        <div v-else>
            <div class="grille">
                <AppStat libelle="Demandes en attente" :valeur="String(enAttente)"><AppButton to="/gestion/demandes" variante="secondaire">Traiter</AppButton></AppStat>
                <AppStat libelle="Réservations aujourd'hui" :valeur="String(duJour)"><AppButton to="/gestion/planning" variante="secondaire">Voir</AppButton></AppStat>
                <AppStat libelle="Ressources actives" :valeur="String(ressources.length)"><AppButton to="/gestion/ressources" variante="secondaire">Gérer</AppButton></AppStat>
            </div>
            <h2 class="titre-section">Dernières actions</h2>
            <AppCard>
                <ul class="actions">
                    <li v-for="h in dernieres" :key="h.id">{{ h.quand }} : {{ h.acteurNom }}, {{ h.libelleAction.toLowerCase() }} (réservation {{ h.reservationId }})</li>
                </ul>
            </AppCard>
        </div>
    </div>
</template>

<style scoped>
.grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: var(--esp-3); margin-bottom: var(--esp-4); }
.entete-section { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); }
.titre-section { margin-top: var(--esp-4); }
.actions { margin: 0; padding-left: var(--esp-4); }
</style>

<!-- Tableau de bord, différent selon le rôle de la session de maquette : quota et prochaines réservations (étudiant, enseignant),
     demandes en attente et dernières actions (gestionnaire). Données factices (app/utils/donnees-maquette.js). -->
<script setup>
import { computed } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { HISTORIQUE, LIBELLES_ACTION, MAINTENANT, QUOTAS, RESERVATIONS, RESSOURCES, decrire, peutAnnuler, quotaActuel, reservationsDe, utilisateurPar } from "~/utils/donnees-maquette.js";

useHead({ title: "Tableau de bord" });
const { role, utilisateur } = useSession();
const estGestionnaire = computed(() => role.value === "gestionnaire");

const COLONNES = [{ cle: "ressource", libelle: "Ressource" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "statut", libelle: "Statut" }];
const prochaines = computed(() => reservationsDe(utilisateur.value.id).filter((r) => r.date >= MAINTENANT.slice(0, 10) && ["validee", "demandee"].includes(r.statut)).map(decrire));
const quota = computed(() => QUOTAS[role.value]);
const enAttente = RESERVATIONS.filter((r) => r.statut === "demandee").length;
const aujourdhui = RESERVATIONS.filter((r) => r.date === MAINTENANT.slice(0, 10) && ["validee", "demandee"].includes(r.statut)).length;
const actives = RESSOURCES.filter((r) => r.active).length;
const dernieres = [...HISTORIQUE].reverse().slice(0, 4);
</script>

<template>
    <div v-if="utilisateur">
        <h1 data-testid="titre">Bonjour {{ utilisateur.nom.split(" ")[0] }}</h1>
        <p>Profil : {{ LIBELLES_ROLE[role] }}</p>

        <div v-if="!estGestionnaire">
            <div class="grille">
                <AppStat libelle="Quota de réservations" :valeur="`${quotaActuel(utilisateur.id)} / ${quota} actives`" :courant="quotaActuel(utilisateur.id)" :maximum="quota" data-testid="stat-quota" />
                <AppStat libelle="À venir" :valeur="`${prochaines.length} réservation(s)`" />
                <AppStat libelle="Annulables" :valeur="`${prochaines.filter(peutAnnuler).length} réservation(s)`" />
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
                <AppStat libelle="Réservations aujourd'hui" :valeur="String(aujourdhui)"><AppButton to="/gestion/planning" variante="secondaire">Voir</AppButton></AppStat>
                <AppStat libelle="Ressources actives" :valeur="String(actives)"><AppButton to="/gestion/ressources" variante="secondaire">Gérer</AppButton></AppStat>
            </div>
            <h2 class="titre-section">Dernières actions</h2>
            <AppCard>
                <ul class="actions">
                    <li v-for="h in dernieres" :key="h.id">{{ h.quand }} : {{ utilisateurPar(h.acteurId).nom }}, {{ LIBELLES_ACTION[h.action].toLowerCase() }} (réservation {{ h.reservationId }})</li>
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

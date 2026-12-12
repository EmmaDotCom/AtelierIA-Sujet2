<!-- Mes réservations : liste filtrable, quota, annulation avec confirmation. Le bouton Annuler est grisé moins de 24 h avant le début
     (règle : annulationPossible dans app/utils/creneaux.js). MAQUETTE : l'annulation ne change que l'écran. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { MAINTENANT, QUOTAS, decrire, peutAnnuler, reservationsDe } from "~/utils/donnees-maquette.js";
import { compteDansLeQuota } from "~/utils/reservations.js";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Mes réservations" });
const { role, utilisateur } = useSession();
const statut = ref("tous");
const lignes = ref(reservationsDe(utilisateur.value.id).map(decrire));
const aAnnuler = ref(null);
const modale = ref(false);
const message = ref("");

const COLONNES = [{ cle: "ressource", libelle: "Ressource" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "statut", libelle: "Statut" }, { cle: "action", libelle: "Action" }];
const FILTRES = [{ valeur: "tous", libelle: "Tous les statuts" }, ...Object.entries(LIBELLES_STATUT).map(([valeur, libelle]) => ({ valeur, libelle }))];
const affichees = computed(() => lignes.value.filter((l) => statut.value === "tous" || l.statut === statut.value));
// Quota utilisé : suit l'écran (une annulation confirmée libère tout de suite une place).
const actives = computed(() => lignes.value.filter((l) => compteDansLeQuota(l, MAINTENANT)).length);

// Ouvre la confirmation d'annulation pour cette ligne.
function demanderAnnulation(ligne) {
    aAnnuler.value = ligne;
    modale.value = true;
}

// Confirme : la ligne passe à « annulée » (écran seulement) et libère une place de quota.
function confirmerAnnulation() {
    const ligne = lignes.value.find((l) => l.id === aAnnuler.value.id);
    ligne.statut = "annulee";
    message.value = `Réservation ${ligne.ressource} du ${ligne.jour} annulée.`;
    modale.value = false;
}
</script>

<template>
    <div>
        <div class="entete-section">
            <h1 data-testid="titre">Mes réservations</h1>
            <AppButton to="/reservations/nouvelle">Nouvelle demande</AppButton>
        </div>
        <AppStat libelle="Quota" :valeur="`${actives} / ${QUOTAS[role]} actives`" :courant="actives" :maximum="QUOTAS[role]" data-testid="stat-quota" />
        <AppSelect v-model="statut" label="Filtrer par statut" :options="FILTRES" />
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppTable :colonnes="COLONNES" :lignes="affichees" vide="Aucune réservation." legende="Mes réservations">
            <template #cell-ressource="{ ligne }"><NuxtLink :to="`/reservations/${ligne.id}`">{{ ligne.ressource }}</NuxtLink></template>
            <template #cell-statut="{ ligne }"><AppBadge :statut="ligne.statut" /></template>
            <template #cell-action="{ ligne }">
                <AppButton v-if="['validee', 'demandee'].includes(ligne.statut)" variante="secondaire" :disabled="!peutAnnuler(ligne)" :title="peutAnnuler(ligne) ? '' : 'Annulation impossible moins de 24 h avant le début.'" :data-testid="`annuler-${ligne.id}`" @click="demanderAnnulation(ligne)">Annuler</AppButton>
                <span v-else>-</span>
            </template>
        </AppTable>
        <p class="aide">Une réservation ne peut plus être annulée moins de 24 h avant son début.</p>
        <AppModal v-model="modale" titre="Annuler la réservation ?">
            <p v-if="aAnnuler">{{ aAnnuler.ressource }}, {{ aAnnuler.jour }}, {{ aAnnuler.horaire }}</p>
            <template #actions>
                <AppButton variante="secondaire" @click="modale = false">Garder</AppButton>
                <AppButton variante="danger" data-testid="confirmer-annulation" @click="confirmerAnnulation">Oui, annuler</AppButton>
            </template>
        </AppModal>
    </div>
</template>

<style scoped>
.entete-section { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); }
.aide { color: var(--c-texte-doux); font-size: var(--t-s); }
</style>

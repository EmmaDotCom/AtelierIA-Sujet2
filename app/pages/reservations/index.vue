<!-- Mes réservations (GET /api/reservations) : liste filtrable, quota, annulation avec confirmation (POST .../annuler).
     Le bouton Annuler est grisé moins de 24 h avant le début (annulable() dans app/utils/adaptateurs.js) ; le serveur refait le contrôle
     et son refus (ANNULATION_TARDIVE) est affiché tel quel. Le quota vient du profil renvoyé par le serveur. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { useCharge } from "~/composables/useCharge.js";
import { agirSurReservation, chargerReservations } from "~/utils/appels.js";
import { messageErreur } from "~/utils/api.js";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Mes réservations" });
const { profil, charger: chargerSession } = useSession();
const statut = ref("tous");
const lignes = ref([]);
const aAnnuler = ref(null);
const modale = ref(false);
const message = ref("");
const erreurAction = ref("");
const { chargement, erreur, recharger } = useCharge(async () => { lignes.value = await chargerReservations(); }, "Impossible de charger vos réservations.");

const COLONNES = [{ cle: "ressource", libelle: "Ressource" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "statut", libelle: "Statut" }, { cle: "action", libelle: "Action" }];
const FILTRES = [{ valeur: "tous", libelle: "Tous les statuts" }, ...Object.entries(LIBELLES_STATUT).map(([valeur, libelle]) => ({ valeur, libelle }))];
const affichees = computed(() => lignes.value.filter((l) => statut.value === "tous" || l.statut === statut.value));
const utilise = computed(() => profil.value?.quota?.utilise ?? 0);
const maximum = computed(() => profil.value?.quota?.max ?? 0);

// Ouvre la confirmation d'annulation pour cette ligne.
function demanderAnnulation(ligne) {
    aAnnuler.value = ligne;
    erreurAction.value = "";
    modale.value = true;
}

// Confirme : le serveur annule (il vérifie le délai de 24 h), puis on relit la liste et le quota. Son refus est affiché.
async function confirmerAnnulation() {
    const ligne = aAnnuler.value;
    try {
        await agirSurReservation(ligne.id, "annuler");
        message.value = `Réservation ${ligne.ressource} du ${ligne.jour} annulée.`;
        erreurAction.value = "";
        modale.value = false;
        await Promise.all([recharger(), chargerSession(true)]);
    } catch (e) {
        erreurAction.value = messageErreur(e, "L'annulation a échoué. Réessayez.");
        modale.value = false;
    }
}
</script>

<template>
    <div>
        <div class="entete-section">
            <h1 data-testid="titre">Mes réservations</h1>
            <AppButton to="/reservations/nouvelle">Nouvelle demande</AppButton>
        </div>
        <AppStat libelle="Quota" :valeur="`${utilise} / ${maximum} actives`" :courant="utilise" :maximum="maximum" data-testid="stat-quota" />
        <AppSelect v-model="statut" label="Filtrer par statut" :options="FILTRES" />
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <AppAlerte v-if="erreurAction" type="erreur" data-testid="erreur-action">{{ erreurAction }}</AppAlerte>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppTable :colonnes="COLONNES" :lignes="affichees" :vide="chargement ? 'Chargement...' : 'Aucune réservation.'" legende="Mes réservations">
            <template #cell-ressource="{ ligne }"><NuxtLink :to="`/reservations/${ligne.id}`">{{ ligne.ressource }}</NuxtLink></template>
            <template #cell-statut="{ ligne }"><AppBadge :statut="ligne.statut" /></template>
            <template #cell-action="{ ligne }">
                <AppButton v-if="['validee', 'demandee'].includes(ligne.statut)" variante="secondaire" :disabled="!ligne.annulable" :title="ligne.annulable ? '' : 'Annulation impossible moins de 24 h avant le début.'" :data-testid="`annuler-${ligne.id}`" @click="demanderAnnulation(ligne)">Annuler</AppButton>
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

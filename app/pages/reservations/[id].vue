<!-- Détail d'une réservation et son historique (frise, lecture seule). Le rôle affiché dans l'historique est celui de l'acteur
     AU MOMENT de l'action (il peut avoir changé depuis). Le serveur ne renvoie que les réservations visibles par la personne
     (les siennes ; toutes pour un gestionnaire) : un identifiant inconnu ou d'un autre affiche un message au lieu d'une page vide. -->
<script setup>
import { computed, ref } from "vue";
import { useHead, useRoute } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { useCharge } from "~/composables/useCharge.js";
import { chargerHistoriqueReservation, chargerReservations } from "~/utils/appels.js";
import { LIBELLES_ROLE, estRoleGestion } from "~/utils/roles.js";

useHead({ title: "Réservation" });
const route = useRoute();
const { role } = useSession();
const reservation = ref(null);
const historique = ref([]);
const { chargement, erreur } = useCharge(async () => {
    const toutes = await chargerReservations();
    reservation.value = toutes.find((r) => String(r.id) === route.params.id) ?? null;
    historique.value = reservation.value ? await chargerHistoriqueReservation(reservation.value.id) : [];
}, "Impossible de charger la réservation.");
const evenements = computed(() => historique.value.map((h) => ({
    id: h.id, quand: h.quand, titre: h.libelleAction, detail: `par ${h.acteurNom} (${LIBELLES_ROLE[h.acteurRole]?.toLowerCase() ?? h.acteurRole})${h.motif ? `, motif : ${h.motif}` : ""}`
})));
</script>

<template>
    <div>
        <h1 data-testid="titre">Réservation {{ route.params.id }}</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <AppAlerte v-else-if="!chargement && !reservation" type="erreur" data-testid="introuvable">Cette réservation n'existe pas ou ne vous est pas accessible.</AppAlerte>
        <div v-else-if="reservation" class="deux-colonnes">
            <AppCard titre="Détail">
                <p><AppBadge :statut="reservation.statut" /></p>
                <p>Ressource : {{ reservation.ressource }}<br>Jour : {{ reservation.jour }}<br>Horaire : {{ reservation.horaire }}<br>Demandeur : {{ reservation.demandeur }}</p>
                <p v-if="['validee', 'demandee'].includes(reservation.statut) && !reservation.annulable" class="aide">Annulation impossible moins de 24 h avant le début.</p>
            </AppCard>
            <AppCard titre="Historique (non modifiable)"><AppTimeline :evenements="evenements" /></AppCard>
        </div>
        <AppButton :to="estRoleGestion(role) ? '/gestion/historique' : '/reservations'" variante="secondaire">Retour</AppButton>
    </div>
</template>

<style scoped>
.deux-colonnes { display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: var(--esp-4); align-items: start; }
.aide { color: var(--c-texte-doux); font-size: var(--t-s); }
</style>

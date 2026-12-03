<!-- Détail d'une réservation et son historique (frise, lecture seule). Le rôle affiché dans l'historique est celui de l'acteur
     AU MOMENT de l'action (il peut avoir changé depuis). Un identifiant inconnu affiche un message au lieu d'une page vide. -->
<script setup>
import { computed } from "vue";
import { useHead, useRoute } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { HISTORIQUE, LIBELLES_ACTION, RESERVATIONS, decrire, peutAnnuler, utilisateurPar } from "~/utils/donnees-maquette.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";

useHead({ title: "Réservation" });
const route = useRoute();
const { role, utilisateur } = useSession();
const brute = RESERVATIONS.find((r) => String(r.id) === route.params.id);
// Un étudiant ou un enseignant ne voit que ses réservations ; le gestionnaire voit tout.
const visible = computed(() => brute && (role.value === "gestionnaire" || brute.utilisateurId === utilisateur.value.id));
const reservation = computed(() => (visible.value ? decrire(brute) : null));
const evenements = computed(() => HISTORIQUE.filter((h) => h.reservationId === brute?.id).map((h) => ({
    id: h.id, quand: h.quand, titre: LIBELLES_ACTION[h.action], detail: `par ${utilisateurPar(h.acteurId).nom} (${LIBELLES_ROLE[h.acteurRole].toLowerCase()})`
})));
</script>

<template>
    <div>
        <h1 data-testid="titre">Réservation {{ route.params.id }}</h1>
        <AppAlerte v-if="!reservation" type="erreur" data-testid="introuvable">Cette réservation n'existe pas ou ne vous est pas accessible.</AppAlerte>
        <div v-else class="deux-colonnes">
            <AppCard titre="Détail">
                <p><AppBadge :statut="reservation.statut" /></p>
                <p>Ressource : {{ reservation.ressource }}<br>Jour : {{ reservation.jour }}<br>Horaire : {{ reservation.horaire }}<br>Demandeur : {{ reservation.demandeur }}<br>Motif : {{ reservation.motif }}</p>
                <AppButton v-if="['validee', 'demandee'].includes(reservation.statut)" variante="secondaire" :disabled="!peutAnnuler(reservation)">Annuler</AppButton>
            </AppCard>
            <AppCard titre="Historique (non modifiable)"><AppTimeline :evenements="evenements" /></AppCard>
        </div>
        <AppButton :to="role === 'gestionnaire' ? '/gestion/historique' : '/reservations'" variante="secondaire">Retour</AppButton>
    </div>
</template>

<style scoped>
.deux-colonnes { display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: var(--esp-4); align-items: start; }
</style>

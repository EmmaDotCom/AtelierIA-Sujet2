<!-- Gestionnaire : demandes en attente à valider ou refuser (GET /api/reservations, puis POST .../valider ou .../refuser).
     Refuser demande un motif (inscrit dans l'historique). Une demande ne peut pas être en conflit avec une réservation validée : la base
     interdit tout chevauchement entre réservations actives (contrainte pas_de_chevauchement), donc aucun contrôle n'est refait ici. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useCharge } from "~/composables/useCharge.js";
import { agirSurReservation, chargerReservations } from "~/utils/appels.js";
import { messageErreur } from "~/utils/api.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";

useHead({ title: "Demandes à traiter" });
const COLONNES = [{ cle: "demandeur", libelle: "Demandeur" }, { cle: "role", libelle: "Rôle" }, { cle: "ressource", libelle: "Ressource" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "action", libelle: "Action" }];

const lignes = ref([]);
const message = ref("");
const erreurAction = ref("");
const aRefuser = ref(null);
const modale = ref(false);
const motif = ref("");
const erreurMotif = ref("");
const total = computed(() => lignes.value.length);
const { erreur, recharger } = useCharge(async () => {
    const toutes = await chargerReservations();
    lignes.value = toutes.filter((r) => r.statut === "demandee").map((r) => ({ ...r, role: LIBELLES_ROLE[r.demandeurRole] ?? r.demandeurRole }));
}, "Impossible de charger les demandes.");

// Exécute valider ou refuser côté serveur, affiche son message en cas de refus, puis relit la liste.
async function traiter(ligne, action, texteSucces, texteMotif) {
    try {
        await agirSurReservation(ligne.id, action, texteMotif);
        await recharger(); // liste à jour AVANT d'afficher le message de succès
        message.value = texteSucces;
        erreurAction.value = "";
    } catch (e) {
        erreurAction.value = messageErreur(e, "L'action a échoué. Réessayez.");
    }
}

const valider = (ligne) => traiter(ligne, "valider", `Demande ${ligne.id} validée.`);

function ouvrirRefus(ligne) {
    aRefuser.value = ligne;
    motif.value = "";
    erreurMotif.value = "";
    modale.value = true;
}

// Le refus exige un motif (il sera inscrit dans l'historique).
async function confirmerRefus() {
    if (motif.value.trim() === "") {
        erreurMotif.value = "Indiquez le motif du refus.";
        return;
    }
    const ligne = aRefuser.value;
    modale.value = false;
    await traiter(ligne, "refuser", `Demande ${ligne.id} refusée.`, motif.value.trim());
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Demandes en attente ({{ total }})</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <AppAlerte v-if="erreurAction" type="erreur" data-testid="erreur-action">{{ erreurAction }}</AppAlerte>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppTable :colonnes="COLONNES" :lignes="lignes" vide="Aucune demande en attente." legende="Demandes en attente" data-testid="tableau-demandes">
            <template #cell-action="{ ligne }">
                <div class="actions">
                    <AppButton :data-testid="`valider-${ligne.id}`" @click="valider(ligne)">Valider</AppButton>
                    <AppButton variante="danger" :data-testid="`refuser-${ligne.id}`" @click="ouvrirRefus(ligne)">Refuser</AppButton>
                </div>
            </template>
        </AppTable>
        <AppModal v-model="modale" titre="Refuser la demande">
            <AppInput v-model="motif" label="Motif du refus" :erreur="erreurMotif" data-testid="champ-motif" />
            <template #actions>
                <AppButton variante="secondaire" @click="modale = false">Annuler</AppButton>
                <AppButton variante="danger" data-testid="confirmer-refus" @click="confirmerRefus">Refuser</AppButton>
            </template>
        </AppModal>
    </div>
</template>

<style scoped>
.actions { display: flex; flex-wrap: wrap; gap: var(--esp-2); }
</style>

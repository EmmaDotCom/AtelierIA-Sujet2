<!-- Gestionnaire : demandes en attente à valider ou refuser. Refuser demande un motif. Une demande qui entre en conflit avec une
     réservation déjà validée ne peut plus être validée. MAQUETTE : l'écran seul change, rien n'est enregistré. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { RESERVATIONS, decrire, utilisateurPar } from "~/utils/donnees-maquette.js";
import { bornesDe, trouverConflit } from "~/utils/reservations.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";

useHead({ title: "Demandes à traiter" });
const COLONNES = [{ cle: "demandeur", libelle: "Demandeur" }, { cle: "role", libelle: "Rôle" }, { cle: "ressource", libelle: "Ressource" }, { cle: "jour", libelle: "Jour" }, { cle: "horaire", libelle: "Horaire" }, { cle: "action", libelle: "Action" }];

const lignes = ref(RESERVATIONS.filter((r) => r.statut === "demandee").map((r) => ({ ...decrire(r), role: LIBELLES_ROLE[utilisateurPar(r.utilisateurId).role] })));
const message = ref("");
const aRefuser = ref(null);
const modale = ref(false);
const motif = ref("");
const erreurMotif = ref("");
const total = computed(() => lignes.value.length);

// Conflit avec une réservation déjà validée de la même ressource (la demande elle-même est exclue).
const enConflit = (ligne) => Boolean(trouverConflit(bornesDe(ligne), ligne.ressourceId, RESERVATIONS.filter((r) => r.id !== ligne.id && r.statut === "validee")));
const retirer = (ligne) => { lignes.value = lignes.value.filter((l) => l.id !== ligne.id); };

function valider(ligne) {
    retirer(ligne);
    message.value = `Demande ${ligne.id} validée.`;
}

function ouvrirRefus(ligne) {
    aRefuser.value = ligne;
    motif.value = "";
    erreurMotif.value = "";
    modale.value = true;
}

// Le refus exige un motif (il sera inscrit dans l'historique).
function confirmerRefus() {
    if (motif.value.trim() === "") {
        erreurMotif.value = "Indiquez le motif du refus.";
        return;
    }
    retirer(aRefuser.value);
    message.value = `Demande ${aRefuser.value.id} refusée.`;
    modale.value = false;
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Demandes en attente ({{ total }})</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppTable :colonnes="COLONNES" :lignes="lignes" vide="Aucune demande en attente." legende="Demandes en attente" data-testid="tableau-demandes">
            <template #cell-action="{ ligne }">
                <div class="actions">
                    <AppButton :disabled="enConflit(ligne)" :data-testid="`valider-${ligne.id}`" @click="valider(ligne)">Valider</AppButton>
                    <AppButton variante="danger" :data-testid="`refuser-${ligne.id}`" @click="ouvrirRefus(ligne)">Refuser</AppButton>
                </div>
                <small v-if="enConflit(ligne)">Conflit avec une réservation validée.</small>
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

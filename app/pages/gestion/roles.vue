<!-- Gestionnaire : administration des rôles et des quotas. Changer le rôle d'un utilisateur applique le nouveau quota aux NOUVELLES
     demandes ; ses réservations existantes sont conservées (cas limite « rôle qui change » du sujet). MAQUETTE : écran seulement. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { MAINTENANT, QUOTAS, UTILISATEURS, quotaActuel } from "~/utils/donnees-maquette.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";

useHead({ title: "Rôles et quotas" });
const COLONNES = [{ cle: "nom", libelle: "Utilisateur" }, { cle: "email", libelle: "E-mail" }, { cle: "role", libelle: "Rôle" }, { cle: "actives", libelle: "Actives" }, { cle: "action", libelle: "Action" }];
const OPTIONS_ROLES = Object.entries(LIBELLES_ROLE).map(([valeur, libelle]) => ({ valeur, libelle }));

const utilisateurs = ref(UTILISATEURS.map((u) => ({ ...u })));
const quotas = ref({ ...QUOTAS });
const recherche = ref("");
const choisi = ref(null);
const nouveauRole = ref("etudiant");
const modale = ref(false);
const journal = ref([{ id: 1, texte: "2026-12-01 09:00 : Nadia Haddad, étudiante devenue enseignante (par Sophie Bernard)." }]);
const message = ref("");
const saisie = ref({ etudiant: String(QUOTAS.etudiant), enseignant: String(QUOTAS.enseignant) });
const erreurQuota = ref("");

const lignes = computed(() => utilisateurs.value
    .filter((u) => u.nom.toLowerCase().includes(recherche.value.trim().toLowerCase()))
    .map((u) => ({ ...u, actives: `${quotaActuel(u.id)} / ${quotas.value[u.role]}` })));
// Avertissement affiché dans la fenêtre : le nouveau quota est inférieur aux réservations déjà actives.
const depassement = computed(() => choisi.value !== null && quotaActuel(choisi.value.id) > quotas.value[nouveauRole.value]);

function ouvrir(ligne) {
    choisi.value = ligne;
    nouveauRole.value = ligne.role;
    modale.value = true;
}

// Applique le nouveau rôle et l'inscrit au journal (lecture seule).
function confirmer() {
    const cible = utilisateurs.value.find((u) => u.id === choisi.value.id);
    journal.value = [...journal.value, { id: journal.value.length + 1, texte: `${MAINTENANT.replace("T", " ")} : ${cible.nom}, ${LIBELLES_ROLE[cible.role].toLowerCase()} devenu ${LIBELLES_ROLE[nouveauRole.value].toLowerCase()} (par Sophie Bernard).` }];
    cible.role = nouveauRole.value;
    message.value = `Rôle de ${cible.nom} : ${LIBELLES_ROLE[nouveauRole.value]}.`;
    modale.value = false;
}

// Les quotas doivent être des entiers d'au moins 1.
function enregistrerQuotas() {
    const e = Number(saisie.value.etudiant);
    const p = Number(saisie.value.enseignant);
    if (![e, p].every((n) => Number.isInteger(n) && n >= 1)) {
        erreurQuota.value = "Chaque quota doit être un entier d'au moins 1.";
        return;
    }
    erreurQuota.value = "";
    quotas.value = { ...quotas.value, etudiant: e, enseignant: p };
    message.value = "Quotas enregistrés.";
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Rôles et quotas</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppInput v-model="recherche" label="Rechercher un utilisateur" data-testid="recherche" />
        <AppTable :colonnes="COLONNES" :lignes="lignes" legende="Utilisateurs" data-testid="tableau-roles">
            <template #cell-role="{ ligne }">{{ LIBELLES_ROLE[ligne.role] }}</template>
            <template #cell-action="{ ligne }"><AppButton variante="secondaire" :data-testid="`modifier-${ligne.id}`" @click="ouvrir(ligne)">Modifier</AppButton></template>
        </AppTable>
        <AppModal v-model="modale" titre="Modifier le rôle">
            <AppSelect v-model="nouveauRole" label="Rôle" :options="OPTIONS_ROLES" data-testid="choix-role" />
            <AppAlerte v-if="depassement" type="avertissement" data-testid="avertissement">
                Cet utilisateur a {{ quotaActuel(choisi.id) }} réservation(s) active(s), plus que le quota du nouveau rôle ({{ quotas[nouveauRole] }}).
                Elles sont conservées, mais il ne pourra pas en demander d'autres tant qu'il est au-dessus du quota.
            </AppAlerte>
            <template #actions>
                <AppButton variante="secondaire" @click="modale = false">Annuler</AppButton>
                <AppButton data-testid="confirmer-role" @click="confirmer">Confirmer</AppButton>
            </template>
        </AppModal>
        <AppCard titre="Quotas par rôle">
            <form novalidate class="quotas" @submit.prevent="enregistrerQuotas">
                <AppInput v-model="saisie.etudiant" label="Étudiant" type="number" data-testid="quota-etudiant" />
                <AppInput v-model="saisie.enseignant" label="Enseignant" type="number" :erreur="erreurQuota" data-testid="quota-enseignant" />
                <AppButton type="submit">Enregistrer</AppButton>
            </form>
        </AppCard>
        <AppCard titre="Journal des changements de rôle (lecture seule)"><ul><li v-for="ligne in journal" :key="ligne.id">{{ ligne.texte }}</li></ul></AppCard>
    </div>
</template>

<style scoped>
.quotas { display: flex; flex-wrap: wrap; align-items: end; gap: var(--esp-3); }
</style>

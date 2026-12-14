<!-- Administrateur : gestion des rôles (permission gerer_roles, réservée au rôle admin ; voir REGLES dans app/utils/acces.js).
     La liste des personnes vient de GET /api/profils, le changement de rôle part vers PATCH /api/profils/:id/role. L'API (et la base)
     refusent les cas interdits avec un message clair : son propre rôle, le dernier admin... ; ce message est affiché tel quel.
     Les réservations déjà faites sont conservées au changement de rôle ; le nouveau quota s'applique aux NOUVELLES demandes (cas limite du sujet).
     Les quotas viennent de GET /api/roles et s'enregistrent par PATCH /api/roles/:code. Le journal des changements de rôle reste limité à cette visite. -->
<script setup>
import { computed, onMounted, ref } from "vue";
import { useHead } from "#imports";
import { changerQuota, chargerRoles } from "~/utils/appels.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { messageErreur } from "~/utils/api.js";
import { useSession } from "~/composables/useSession.js";

useHead({ title: "Rôles et quotas" });
const COLONNES = [{ cle: "nom", libelle: "Utilisateur" }, { cle: "role", libelle: "Rôle" }, { cle: "etat", libelle: "Compte" }, { cle: "action", libelle: "Action" }];
const OPTIONS_ROLES = Object.entries(LIBELLES_ROLE).map(([valeur, libelle]) => ({ valeur, libelle }));

const { profil } = useSession();
const utilisateurs = ref([]);
const quotas = ref({});
const recherche = ref("");
const choisi = ref(null);
const nouveauRole = ref("etudiant");
const modale = ref(false);
const journal = ref([]);
const message = ref("");
const erreur = ref("");
const saisie = ref({ etudiant: "", enseignant: "" });
const erreurQuota = ref("");

const lignes = computed(() => utilisateurs.value
    .filter((u) => u.nom.toLowerCase().includes(recherche.value.trim().toLowerCase()))
    .map((u) => ({ ...u, etat: u.actif ? "Actif" : "Désactivé" })));

// Charge la liste des personnes et les quotas depuis l'API (réservée à gerer_roles : 403 sinon, message affiché).
async function charger() {
    try {
        utilisateurs.value = await $fetch("/api/profils");
        const roles = await chargerRoles();
        quotas.value = Object.fromEntries(roles.map((r) => [r.code, r.quota_actives]));
        saisie.value = { etudiant: String(quotas.value.etudiant ?? ""), enseignant: String(quotas.value.enseignant ?? "") };
    } catch (e) {
        erreur.value = messageErreur(e, "Liste des personnes indisponible.");
    }
}

function ouvrir(ligne) {
    choisi.value = ligne;
    nouveauRole.value = ligne.role.code;
    modale.value = true;
}

// Envoie le nouveau rôle à l'API ; elle refuse son propre rôle, un rôle inconnu et le retrait du dernier admin.
async function confirmer() {
    const cible = choisi.value;
    erreur.value = "";
    message.value = "";
    try {
        await $fetch(`/api/profils/${cible.id}/role`, { method: "PATCH", body: { role: nouveauRole.value } });
        // Recharger AVANT d'annoncer le succès : le message ne doit apparaître qu'avec la liste à jour.
        await charger();
        journal.value = [...journal.value, { id: journal.value.length + 1, texte: `${cible.nom} : ${cible.role.libelle} devenu ${LIBELLES_ROLE[nouveauRole.value]} (par ${profil.value.nom}).` }];
        message.value = `Rôle de ${cible.nom} : ${LIBELLES_ROLE[nouveauRole.value]}.`;
    } catch (e) {
        erreur.value = messageErreur(e, "Changement de rôle impossible.");
    } finally {
        modale.value = false;
    }
}

// Les quotas doivent être des entiers d'au moins 1 ; chaque quota modifié part vers l'API, qui refait le contrôle.
// Les réservations déjà actives sont conservées : le nouveau quota ne joue que pour les nouvelles demandes.
async function enregistrerQuotas() {
    const e = Number(saisie.value.etudiant);
    const p = Number(saisie.value.enseignant);
    if (![e, p].every((n) => Number.isInteger(n) && n >= 1)) {
        erreurQuota.value = "Chaque quota doit être un entier d'au moins 1.";
        return;
    }
    erreurQuota.value = "";
    message.value = "";
    erreur.value = "";
    try {
        for (const [code, valeur] of [["etudiant", e], ["enseignant", p]]) {
            if (quotas.value[code] !== valeur) {
                await changerQuota(code, valeur);
            }
        }
        await charger();
        message.value = "Quotas enregistrés.";
    } catch (err) {
        erreur.value = messageErreur(err, "Enregistrement des quotas impossible.");
    }
}

onMounted(charger);
</script>

<template>
    <div>
        <h1 data-testid="titre">Rôles et quotas</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur">{{ erreur }}</AppAlerte>
        <AppInput v-model="recherche" label="Rechercher un utilisateur" data-testid="recherche" />
        <AppTable :colonnes="COLONNES" :lignes="lignes" legende="Utilisateurs" data-testid="tableau-roles">
            <template #cell-role="{ ligne }">{{ ligne.role.libelle }}</template>
            <template #cell-action="{ ligne }">
                <AppButton variante="secondaire" :disabled="ligne.id === profil?.id" :data-testid="`modifier-${ligne.id}`" @click="ouvrir(ligne)">Modifier</AppButton>
            </template>
        </AppTable>
        <AppModal v-model="modale" titre="Modifier le rôle">
            <AppSelect v-model="nouveauRole" label="Rôle" :options="OPTIONS_ROLES" data-testid="choix-role" />
            <AppAlerte type="info" data-testid="avertissement">
                Les réservations déjà faites sont conservées. Le quota du nouveau rôle ({{ quotas[nouveauRole] }} réservation(s) active(s)) s'applique aux nouvelles demandes.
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
                <AppButton type="submit" data-testid="quota-enregistrer">Enregistrer</AppButton>
            </form>
        </AppCard>
        <AppCard titre="Changements de rôle de cette visite (lecture seule)">
            <p v-if="journal.length === 0">Aucun changement pour le moment.</p>
            <ul v-else><li v-for="ligne in journal" :key="ligne.id">{{ ligne.texte }}</li></ul>
        </AppCard>
    </div>
</template>

<style scoped>
.quotas { display: flex; flex-wrap: wrap; align-items: end; gap: var(--esp-3); }
</style>

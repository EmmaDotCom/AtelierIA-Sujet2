<!-- Paramètres du compte : profil réel (nom, rôle, quota, permissions), préférences et déconnexion. Le rôle est affiché en lecture seule :
     il se change uniquement par un administrateur (/gestion/roles). Le nom, le rôle, le quota et les permissions viennent de l'API (GET /api/profil).
     Pas encore côté serveur (affichage seulement, rien n'est sauvegardé) : changement du mot de passe et préférences. -->
<script setup>
import { ref } from "vue";
import { navigateTo, useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { messageErreur } from "~/utils/api.js";

useHead({ title: "Mon compte" });
const { role, profil, fermer } = useSession();
const actuel = ref("");
const nouveau = ref("");
const confirmation = ref("");
const rappel = ref(true);
const refusees = ref(true);
const message = ref("");
const erreurMotDePasse = ref("");
const erreurSession = ref("");

// Le nouveau mot de passe doit être renseigné, assez long et identique à sa confirmation.
// Le serveur n'a pas encore de route de changement de mot de passe : seul le contrôle est réel.
function changerMotDePasse() {
    erreurMotDePasse.value = "";
    if (nouveau.value.length < 10) {
        erreurMotDePasse.value = "Le nouveau mot de passe doit contenir au moins 10 caractères.";
    } else if (nouveau.value !== confirmation.value) {
        erreurMotDePasse.value = "La confirmation ne correspond pas.";
    } else {
        message.value = "Le changement de mot de passe n'est pas encore disponible côté serveur (rien n'a été modifié).";
    }
}

// Ferme la session (l'API révoque les jetons) et revient au choix du profil.
async function deconnecter() {
    erreurSession.value = "";
    try {
        await fermer();
        await navigateTo("/connexion");
    } catch (erreur) {
        erreurSession.value = messageErreur(erreur, "Déconnexion impossible, réessayez.");
    }
}
</script>

<template>
    <div v-if="profil" class="compte">
        <h1 data-testid="titre">Mon compte</h1>
        <AppAlerte v-if="message" type="avertissement" data-testid="message">{{ message }}</AppAlerte>
        <AppCard titre="Profil">
            <p>Nom : <strong data-testid="nom">{{ profil.nom }}</strong></p>
            <p>Rôle : <strong data-testid="role">{{ LIBELLES_ROLE[role] }}</strong> (modifiable uniquement par un administrateur)</p>
            <p data-testid="quota">Réservations actives : {{ profil.quota.utilise }} / {{ profil.quota.max }} (reste {{ profil.quota.restant }})</p>
            <p data-testid="permissions">Permissions : {{ profil.permissions.join(", ") }}</p>
        </AppCard>
        <AppCard titre="Mot de passe">
            <form novalidate @submit.prevent="changerMotDePasse">
                <AppInput v-model="actuel" label="Mot de passe actuel" type="password" autocomplete="current-password" />
                <AppInput v-model="nouveau" label="Nouveau mot de passe" type="password" autocomplete="new-password" :erreur="erreurMotDePasse" />
                <AppInput v-model="confirmation" label="Confirmer le nouveau mot de passe" type="password" autocomplete="new-password" />
                <AppButton type="submit">Changer le mot de passe</AppButton>
            </form>
        </AppCard>
        <AppCard titre="Préférences">
            <AppCheckbox v-model="rappel">Rappel avant une réservation</AppCheckbox>
            <AppCheckbox v-model="refusees">Afficher les créneaux refusés</AppCheckbox>
        </AppCard>
        <AppCard titre="Session">
            <AppAlerte v-if="erreurSession" type="erreur" data-testid="erreur-session">{{ erreurSession }}</AppAlerte>
            <AppButton variante="danger" data-testid="deconnexion" @click="deconnecter">Se déconnecter</AppButton>
        </AppCard>
    </div>
</template>

<style scoped>
.compte { max-width: 40rem; }
</style>

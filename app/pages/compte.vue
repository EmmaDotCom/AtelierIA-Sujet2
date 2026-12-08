<!-- Paramètres du compte : profil, mot de passe, préférences, déconnexion. Le rôle est affiché en lecture seule : il se change
     uniquement dans /gestion/roles. MAQUETTE : l'enregistrement affiche un bandeau, rien n'est sauvegardé. -->
<script setup>
import { ref } from "vue";
import { navigateTo, useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";

useHead({ title: "Mon compte" });
const { role, utilisateur, fermer } = useSession();
const nom = ref(utilisateur.value.nom);
const email = ref(utilisateur.value.email);
const actuel = ref("");
const nouveau = ref("");
const confirmation = ref("");
const rappel = ref(true);
const refusees = ref(true);
const message = ref("");
const erreurMotDePasse = ref("");

function enregistrerProfil() {
    message.value = "Profil enregistré (maquette : rien n'est sauvegardé).";
}

// Le nouveau mot de passe doit être renseigné, assez long et identique à sa confirmation.
function changerMotDePasse() {
    erreurMotDePasse.value = "";
    if (nouveau.value.length < 8) {
        erreurMotDePasse.value = "Le nouveau mot de passe doit contenir au moins 8 caractères.";
    } else if (nouveau.value !== confirmation.value) {
        erreurMotDePasse.value = "La confirmation ne correspond pas.";
    } else {
        message.value = "Mot de passe changé (maquette).";
    }
}

// Ferme la session de maquette et revient au choix du profil.
async function deconnecter() {
    fermer();
    await navigateTo("/connexion");
}
</script>

<template>
    <div class="compte">
        <h1 data-testid="titre">Mon compte</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppCard titre="Profil">
            <form novalidate @submit.prevent="enregistrerProfil">
                <AppInput v-model="nom" label="Nom" />
                <AppInput v-model="email" label="Adresse e-mail" type="email" />
                <p>Rôle : <strong data-testid="role">{{ LIBELLES_ROLE[role] }}</strong> (modifiable uniquement par un gestionnaire)</p>
                <AppButton type="submit">Enregistrer</AppButton>
            </form>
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
            <AppButton variante="danger" data-testid="deconnexion" @click="deconnecter">Se déconnecter</AppButton>
        </AppCard>
    </div>
</template>

<style scoped>
.compte { max-width: 40rem; }
</style>

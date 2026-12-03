<!-- Formulaire de connexion pour le profil choisi (rôle dans l'adresse). Pas de sélecteur de rôle : il est déjà choisi.
     Sécurité : le rôle de l'adresse ne donne AUCUN droit. Le serveur devra comparer ce choix au rôle réel du compte
     (table profils) et refuser si différent (ticket T-06). Un rôle inconnu est renvoyé vers /connexion par le middleware. -->
<script setup>
import { computed, ref } from "vue";
import { useRoute } from "#imports";
import { LIBELLES_ROLE } from "~/utils/roles.js";

const route = useRoute();
const libelle = computed(() => LIBELLES_ROLE[route.params.role] ?? "");
const email = ref("");
const motDePasse = ref("");
const message = ref("");

// Pas encore d'API de connexion : le formulaire l'indique au lieu de faire semblant (voir T-06 dans BACKLOG.md).
function envoyer() {
    message.value = "La connexion n'est pas encore disponible : elle sera ajoutée avec la gestion des comptes (ticket T-06).";
}
</script>

<template>
    <section class="connexion">
        <h1 data-testid="titre">Connexion {{ libelle }}</h1>
        <form @submit.prevent="envoyer">
            <AppInput v-model="email" label="Adresse e-mail" type="email" autocomplete="email" required />
            <AppInput v-model="motDePasse" label="Mot de passe" type="password" autocomplete="current-password" required />
            <p v-if="message" role="status" data-testid="message">{{ message }}</p>
            <div class="connexion__actions">
                <AppButton type="submit">Se connecter</AppButton>
                <AppButton to="/connexion" variante="secondaire">Changer de profil</AppButton>
            </div>
        </form>
    </section>
</template>

<style scoped>
.connexion { max-width: 26rem; margin-inline: auto; }
.connexion__actions { display: flex; flex-wrap: wrap; gap: var(--esp-3); }
</style>

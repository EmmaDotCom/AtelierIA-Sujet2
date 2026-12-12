<!-- Formulaire de connexion pour le profil choisi (rôle dans l'adresse). Pas de sélecteur de rôle : il est déjà choisi.
     MAQUETTE : tout e-mail et mot de passe non vides ouvrent une session de maquette avec ce rôle (cookie, voir useSession.js).
     Sécurité : le rôle de l'adresse ne donne AUCUN droit réel. Avec Supabase Auth (ticket T-06), le serveur comparera ce choix au
     rôle du compte (table profils) et refusera si différent. Un rôle inconnu est renvoyé vers /connexion par le middleware. -->
<script setup>
import { computed, ref } from "vue";
import { navigateTo, useRoute } from "#imports";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { PAGE_ACCUEIL } from "~/utils/acces.js";
import { useSession } from "~/composables/useSession.js";

const route = useRoute();
const session = useSession();
const libelle = computed(() => LIBELLES_ROLE[route.params.role] ?? "");
const email = ref("");
const motDePasse = ref("");
const erreur = ref("");

// Ouvre la session de maquette puis va au tableau de bord. Champs vides : message sous le formulaire.
async function envoyer() {
    if (email.value.trim() === "" || motDePasse.value === "") {
        erreur.value = "Renseignez votre e-mail et votre mot de passe.";
        return;
    }
    session.ouvrir(route.params.role);
    await navigateTo(PAGE_ACCUEIL);
}
</script>

<template>
    <section class="connexion">
        <h1 data-testid="titre">Connexion {{ libelle }}</h1>
        <form novalidate @submit.prevent="envoyer">
            <AppInput v-model="email" label="Adresse e-mail" type="email" autocomplete="email" required />
            <AppInput v-model="motDePasse" label="Mot de passe" type="password" autocomplete="current-password" required />
            <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-connexion">{{ erreur }}</AppAlerte>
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

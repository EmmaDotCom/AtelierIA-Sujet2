<!-- Formulaire de connexion pour le profil choisi (rôle dans l'adresse). Pas de sélecteur de rôle : il est déjà choisi.
     L'e-mail et le mot de passe sont envoyés à notre API (POST /api/auth/connexion, via useSession), qui les vérifie auprès de Supabase
     et pose la session dans des cookies httpOnly. Le profil choisi ne donne AUCUN droit : si le rôle réel du compte est différent,
     la session qui vient d'être ouverte est refermée aussitôt et un message l'explique. Un rôle inconnu est renvoyé vers /connexion par le middleware. -->
<script setup>
import { computed, ref } from "vue";
import { navigateTo, useRoute } from "#imports";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { PAGE_ACCUEIL } from "~/utils/acces.js";
import { messageErreur } from "~/utils/api.js";
import { useSession } from "~/composables/useSession.js";

const route = useRoute();
const session = useSession();
const libelle = computed(() => LIBELLES_ROLE[route.params.role] ?? "");
const email = ref("");
const motDePasse = ref("");
const erreur = ref("");
const enCours = ref(false);

// Ouvre la session puis va au tableau de bord. Champs vides ou API qui refuse : message sous le formulaire.
async function envoyer() {
    if (email.value.trim() === "" || motDePasse.value === "") {
        erreur.value = "Renseignez votre e-mail et votre mot de passe.";
        return;
    }
    erreur.value = "";
    enCours.value = true;
    try {
        const profil = await session.ouvrir(email.value, motDePasse.value);
        if (profil.role.code !== route.params.role) {
            // Compte d'un autre rôle que le profil choisi : on referme la session ouverte à l'instant.
            await session.fermer();
            erreur.value = `Ce compte n'est pas un compte ${libelle.value.toLowerCase()}. Choisissez votre profil.`;
            return;
        }
        await navigateTo(PAGE_ACCUEIL);
    } catch (e) {
        erreur.value = messageErreur(e, "Connexion impossible, réessayez.");
    } finally {
        enCours.value = false;
    }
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
                <AppButton type="submit" :disabled="enCours">Se connecter</AppButton>
                <AppButton to="/connexion" variante="secondaire">Changer de profil</AppButton>
            </div>
        </form>
    </section>
</template>

<style scoped>
.connexion { max-width: 26rem; margin-inline: auto; }
.connexion__actions { display: flex; flex-wrap: wrap; gap: var(--esp-3); }
</style>

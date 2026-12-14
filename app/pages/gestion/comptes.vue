<!-- Gestionnaire et admin : création du compte d'une personne (permission inviter), POST /api/comptes. L'inscription libre n'existe pas.
     Les rôles proposés viennent de l'API (rolesAttribuables du profil) : le gestionnaire crée des étudiants et des enseignants,
     l'admin tous les rôles. L'API refuse tout le reste (403) et un e-mail déjà utilisé (409) ; son message est affiché tel quel. -->
<script setup>
import { ref } from "vue";
import { useHead } from "#imports";
import { messageErreur } from "~/utils/api.js";
import { useSession } from "~/composables/useSession.js";

useHead({ title: "Créer un compte" });
const { profil } = useSession();
const formulaire = ref(null);
const message = ref("");
const erreur = ref("");
const enCours = ref(false);

// Envoie la création à l'API ; succès : bandeau et formulaire vidé ; échec : message français de l'API.
async function creer(donnees) {
    message.value = "";
    erreur.value = "";
    enCours.value = true;
    try {
        const cree = await $fetch("/api/comptes", { method: "POST", body: donnees });
        message.value = `Compte créé pour ${cree.email} (${cree.role}).`;
        formulaire.value?.reinitialiser();
    } catch (e) {
        erreur.value = messageErreur(e, "Création du compte impossible.");
    } finally {
        enCours.value = false;
    }
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Créer un compte</h1>
        <AppAlerte v-if="message" type="succes" data-testid="message">{{ message }}</AppAlerte>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur">{{ erreur }}</AppAlerte>
        <AppCard v-if="profil && profil.rolesAttribuables.length > 0" titre="Nouveau compte">
            <AppFormCompte ref="formulaire" :roles="profil.rolesAttribuables" :en-cours="enCours" @creer="creer" />
        </AppCard>
        <AppAlerte v-else type="info">Votre rôle ne permet pas de créer de compte.</AppAlerte>
    </div>
</template>

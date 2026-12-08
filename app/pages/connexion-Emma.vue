<!-- Page de test créée par Emma : à remplacer par la page de Xavier. -->
<!-- Connexion (ticket T-15) : envoie e-mail et mot de passe à POST /api/auth/connexion, qui pose les cookies de session ;
     en cas de succès, ouvre la page profil de test. Aucun style : sert seulement à vérifier le back-end. -->
<template>
    <main>
        <h1>Connexion (page de test -Emma)</h1>
        <form data-testid="form-connexion" @submit.prevent="seConnecter">
            <p><label>E-mail <input v-model="email" data-testid="email" type="email" autocomplete="username" required></label></p>
            <p><label>Mot de passe <input v-model="motDePasse" data-testid="mot-de-passe" type="password" autocomplete="current-password" required></label></p>
            <button type="submit" data-testid="valider" :disabled="enCours || !pret">Se connecter</button>
        </form>
        <p v-if="erreur" data-testid="erreur" role="alert">{{ erreur }}</p>
    </main>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { navigateTo } from "#imports";

const email = ref("");
const motDePasse = ref("");
const erreur = ref("");
const enCours = ref(false);
// Faux tant que Vue n'a pas pris la main sur la page rendue par le serveur : un clic trop tôt enverrait
// le formulaire « à l'ancienne » (rechargement de page) au lieu d'appeler l'API.
const pret = ref(false);
onMounted(() => { pret.value = true; });

// Envoie les identifiants à notre API (jamais directement à Supabase) et affiche le message d'erreur français reçu.
async function seConnecter() {
    erreur.value = "";
    enCours.value = true;
    try {
        await $fetch("/api/auth/connexion", { method: "POST", body: { email: email.value, motDePasse: motDePasse.value } });
        await navigateTo("/profil-Emma");
    } catch (e) {
        erreur.value = e?.data?.message ?? "Connexion impossible, réessayez.";
    } finally {
        enCours.value = false;
    }
}
</script>

<!-- Formulaire de création de compte (permission inviter), partagé par la page /gestion/comptes et la charte graphique.
     Props : roles (codes de rôle que la personne connectée peut attribuer, renvoyés par GET /api/profil), enCours (bloque le bouton pendant l'envoi).
     Émet `creer` avec { email, nom, role, motDePasse } si les champs sont valides ; l'API refait tous les contrôles (le navigateur n'est pas fiable).
     Validation : e-mail avec « @ », nom non vide, mot de passe provisoire de 10 caractères minimum (décision d'Emma du 2026-12-03). -->
<script setup>
import { ref } from "vue";
import { LIBELLES_ROLE } from "~/utils/roles.js";

const props = defineProps({
    roles: { type: Array, required: true, validator: (liste) => liste.every((r) => Object.hasOwn(LIBELLES_ROLE, r)) },
    enCours: { type: Boolean, default: false }
});
const emit = defineEmits(["creer"]);
const LONGUEUR_MINIMALE = 10;

const email = ref("");
const nom = ref("");
const role = ref(props.roles[0] ?? "");
const motDePasse = ref("");
const erreurs = ref({});

// Contrôle les champs puis émet la demande ; sinon affiche les erreurs sous les champs concernés.
function envoyer() {
    const resultat = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) {
        resultat.email = "Saisissez une adresse e-mail valide.";
    }
    if (nom.value.trim() === "") {
        resultat.nom = "Le nom est obligatoire.";
    }
    if (motDePasse.value.length < LONGUEUR_MINIMALE) {
        resultat.motDePasse = `Le mot de passe provisoire doit contenir au moins ${LONGUEUR_MINIMALE} caractères.`;
    }
    erreurs.value = resultat;
    if (Object.keys(resultat).length === 0) {
        emit("creer", { email: email.value.trim(), nom: nom.value.trim(), role: role.value, motDePasse: motDePasse.value });
    }
}

// Vide le formulaire (appelé par la page après une création réussie). Le rôle choisi est conservé : on crée souvent plusieurs comptes du même rôle.
function reinitialiser() {
    email.value = "";
    nom.value = "";
    motDePasse.value = "";
    erreurs.value = {};
}
defineExpose({ reinitialiser });
</script>

<template>
    <form novalidate @submit.prevent="envoyer">
        <AppInput v-model="email" label="Adresse e-mail" type="email" autocomplete="off" :erreur="erreurs.email" data-testid="compte-email" />
        <AppInput v-model="nom" label="Nom" autocomplete="off" :erreur="erreurs.nom" data-testid="compte-nom" />
        <AppSelect v-model="role" label="Rôle" :options="roles.map((r) => ({ valeur: r, libelle: LIBELLES_ROLE[r] }))" data-testid="compte-role" />
        <AppInput v-model="motDePasse" label="Mot de passe provisoire (10 caractères minimum)" type="password" autocomplete="new-password" :erreur="erreurs.motDePasse" data-testid="compte-mdp" />
        <AppButton type="submit" :disabled="enCours" data-testid="compte-creer">Créer le compte</AppButton>
    </form>
</template>

<!-- Composant de test créé par Emma : à remplacer par celui de Xavier. -->
<!-- Création de compte (ticket T-22), affiché à qui peut attribuer au moins un rôle : POST /api/comptes.
     Propriété « roles » : rôles que la personne connectée a le droit d'attribuer (renvoyés par GET /api/profil). -->
<template>
    <section>
        <h2>Créer un compte</h2>
        <form data-testid="form-compte" @submit.prevent="creer">
            <p><label>E-mail <input v-model="email" data-testid="compte-email" type="email" required></label></p>
            <p><label>Nom <input v-model="nom" data-testid="compte-nom" required></label></p>
            <p>
                <label>Rôle
                    <select v-model="role" data-testid="compte-role">
                        <option v-for="r in roles" :key="r" :value="r">{{ r }}</option>
                    </select>
                </label>
            </p>
            <p><label>Mot de passe provisoire (10 caractères minimum) <input v-model="motDePasse" data-testid="compte-mdp" type="password" autocomplete="new-password" required></label></p>
            <button type="submit" data-testid="compte-creer">Créer</button>
        </form>
    </section>
</template>

<script setup>
import { ref } from "vue";

const props = defineProps({ roles: { type: Array, required: true } });
const emit = defineEmits(["message"]);
const email = ref("");
const nom = ref("");
const role = ref(props.roles[0] ?? "");
const motDePasse = ref("");

// Envoie la création à l'API ; affiche le message de succès ou l'erreur française renvoyée.
async function creer() {
    try {
        const cree = await $fetch("/api/comptes", { method: "POST", body: { email: email.value, nom: nom.value, role: role.value, motDePasse: motDePasse.value } });
        emit("message", `Compte créé pour ${cree.email} (${cree.role}).`);
        email.value = ""; nom.value = ""; motDePasse.value = "";
    } catch (e) {
        emit("message", e?.data?.message ?? "Création impossible.");
    }
}
</script>

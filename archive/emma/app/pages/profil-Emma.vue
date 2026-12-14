<!-- Page de test créée par Emma : à remplacer par la page de Xavier. -->
<!-- Profil (tickets T-14, T-15, T-22) : nom, badge de rôle, permissions, quota, déconnexion ;
     avec gerer_roles : changement de rôle des autres ; avec inviter : création de compte.
     Aucun style travaillé : sert seulement à vérifier le back-end. -->
<template>
    <main>
        <h1>Profil (page de test -Emma)</h1>
        <p v-if="message" data-testid="message" role="status">{{ message }}</p>
        <section v-if="profil">
            <p data-testid="nom">{{ profil.nom }}</p>
            <p><span data-testid="badge-role" :style="{ background: profil.role.couleur, color: '#fff', padding: '2px 8px' }">{{ profil.role.libelle }}</span></p>
            <p data-testid="quota">Réservations actives : {{ profil.quota.utilise }} / {{ profil.quota.max }}</p>
            <p data-testid="permissions">Permissions : {{ profil.permissions.join(", ") }}</p>
            <button data-testid="deconnexion" @click="seDeconnecter">Se déconnecter</button>
        </section>
        <GestionRolesEmma v-if="aPermission('gerer_roles')" @message="(m) => message = m" />
        <CreationCompteEmma v-if="profil && profil.rolesAttribuables.length > 0" :roles="profil.rolesAttribuables" @message="(m) => message = m" />
    </main>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { definePageMeta, navigateTo } from "#imports";
import GestionRolesEmma from "~/components/GestionRolesEmma.vue";
import CreationCompteEmma from "~/components/CreationCompteEmma.vue";

definePageMeta({ middleware: "connecte" });

const profil = ref(null);
const message = ref("");

// Vrai si la personne connectée a la permission (on teste une permission, jamais un nom de rôle).
function aPermission(code) {
    return profil.value?.permissions?.includes(code) ?? false;
}

// Charge le profil depuis l'API ; le middleware « connecte » a déjà vérifié la session.
async function charger() {
    try {
        profil.value = await $fetch("/api/profil");
    } catch (e) {
        message.value = e?.data?.message ?? "Profil indisponible.";
    }
}

// Déconnexion : l'API révoque la session et efface les cookies, puis retour à la connexion.
async function seDeconnecter() {
    await $fetch("/api/auth/deconnexion", { method: "POST" });
    await navigateTo("/connexion-Emma");
}

onMounted(charger);
</script>

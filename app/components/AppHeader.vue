<!-- En-tête du site : nom de l'application, navigation du rôle connecté et rôle affiché.
     Les liens viennent de MENUS (app/utils/menus.js) selon la session de maquette ; sans session, pas de navigation.
     Prop sansNavigation : force le masquage de la navbar (pages de connexion). -->
<script setup>
import { computed } from "vue";
import { MENUS } from "~/utils/menus.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { useSession } from "~/composables/useSession.js";

defineProps({ sansNavigation: { type: Boolean, default: false } });
const { role, utilisateur } = useSession();
const liens = computed(() => (role.value ? MENUS[role.value] : []));
</script>

<template>
    <header class="entete">
        <div class="conteneur entete__interieur">
            <NuxtLink to="/" class="entete__titre">Réservations</NuxtLink>
            <AppNavbar v-if="!sansNavigation && liens.length > 0" :liens="liens" />
            <span v-if="!sansNavigation && utilisateur" class="entete__profil" data-testid="profil">{{ utilisateur.nom }} ({{ LIBELLES_ROLE[role] }})</span>
        </div>
    </header>
</template>

<style scoped>
.entete { border-bottom: 1px solid var(--c-bordure); background: var(--c-surface); }
.entete__interieur { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--esp-3); padding-block: var(--esp-3); }
.entete__titre { color: var(--c-texte); font-size: var(--t-l); font-weight: 700; text-decoration: none; }
.entete__profil { color: var(--c-texte-doux); font-size: var(--t-s); }
@media (max-width: 600px) { .entete__interieur { flex-direction: column; align-items: flex-start; } }
</style>

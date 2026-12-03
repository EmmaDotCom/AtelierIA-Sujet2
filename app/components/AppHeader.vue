<!-- En-tête du site : nom de l'application et barre de navigation. Les liens du menu sont listés ici (un seul endroit) ;
     ajouter une ligne à LIENS quand une nouvelle page est créée.
     Prop sansNavigation : masque la navbar (pages de connexion, où l'utilisateur n'est pas encore connecté). -->
<script setup>
defineProps({ sansNavigation: { type: Boolean, default: false } });

const LIENS = [
    { to: "/", libelle: "Accueil" },
    { to: "/charte-graphique", libelle: "Charte graphique" }
];
</script>

<template>
    <header class="entete">
        <div class="conteneur entete__interieur">
            <NuxtLink to="/" class="entete__titre">Réservations</NuxtLink>
            <AppNavbar v-if="!sansNavigation" :liens="LIENS" />
        </div>
    </header>
</template>

<style scoped>
.entete { border-bottom: 1px solid var(--c-bordure); background: var(--c-surface); }
.entete__interieur { display: flex; align-items: center; justify-content: space-between; gap: var(--esp-3); padding-block: var(--esp-3); }
.entete__titre { color: var(--c-texte); font-size: var(--t-l); font-weight: 700; text-decoration: none; }
@media (max-width: 600px) { .entete__interieur { flex-direction: column; align-items: flex-start; } }
</style>

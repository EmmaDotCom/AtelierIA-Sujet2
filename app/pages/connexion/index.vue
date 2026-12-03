<!-- Première page de l'utilisateur (le middleware y renvoie toute adresse) : choix du profil.
     Aucune donnée n'est envoyée ici ; le choix n'est qu'un lien vers /connexion/<rôle>. -->
<template>
    <section class="accueil-connexion">
        <h1 data-testid="titre">Se connecter</h1>
        <p>Choisissez votre profil.</p>
        <AppChoixRole :gauche="['enseignant', 'gestionnaire']" droite="etudiant" />
    </section>
</template>

<style scoped>
.accueil-connexion { text-align: center; }
</style>

<!-- Première page de l'utilisateur (le middleware y renvoie toute adresse) : choix du profil.
     Aucune donnée n'est envoyée ici ; le choix n'est qu'un lien vers /connexion/<rôle>.
     Le compte administrateur, rare, a un lien discret sous les trois profils d'usage courant. -->
<template>
    <section class="accueil-connexion">
        <h1 data-testid="titre">Se connecter</h1>
        <p>Choisissez votre profil.</p>
        <AppChoixRole :gauche="['enseignant', 'gestionnaire']" droite="etudiant" />
        <p class="accueil-connexion__admin">
            <AppButton to="/connexion/admin" variante="secondaire" data-testid="role-admin">Connexion administrateur</AppButton>
        </p>
    </section>
</template>

<style scoped>
.accueil-connexion { text-align: center; }
.accueil-connexion__admin { margin-top: var(--esp-4); }
</style>

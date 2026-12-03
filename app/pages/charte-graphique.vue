<!-- Page /charte-graphique : catalogue vivant de la charte (couleurs, texte, espacements) et de tous les composants.
     RÈGLE : tout nouveau composant (app/components) ou nouvelle variable CSS (charte.css) est ajouté ici, dans sa section.
     Les valeurs des couleurs sont lues dans le CSS à l'affichage : la page ne peut pas se désynchroniser de charte.css. -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { useHead } from "#imports";
import { LIBELLES_STATUT } from "~/utils/statuts.js";

useHead({ title: "Charte graphique" });

// Variables de couleur et d'espacement présentées (nom CSS sans valeur : la valeur est lue dans le navigateur).
const COULEURS = ["--c-fond", "--c-surface", "--c-texte", "--c-texte-doux", "--c-bordure", "--c-accent", "--c-accent-fonce", "--c-succes", "--c-attente", "--c-erreur"];
const ESPACEMENTS = ["--esp-1", "--esp-2", "--esp-3", "--esp-4", "--esp-5"];
const TAILLES = [["--t-xl", "Titre 1 (--t-xl)"], ["--t-l", "Titre 2 (--t-l)"], ["--t-m", "Texte courant (--t-m)"], ["--t-s", "Petit texte (--t-s)"]];
const STATUTS = Object.keys(LIBELLES_STATUT);
const VARIANTES = ["primaire", "secondaire", "danger"];
const ROLES = [{ valeur: "etudiant", libelle: "Étudiant" }, { valeur: "enseignant", libelle: "Enseignant" }, { valeur: "gestionnaire", libelle: "Gestionnaire" }];
const CRENEAUX = [
    { id: 1, jour: 0, debut: 8, fin: 10, titre: "Salle A", statut: "validee" },
    { id: 2, jour: 0, debut: 10, fin: 12, titre: "Salle A", statut: "demandee" }, // commence quand le précédent finit : autorisé
    { id: 3, jour: 2, debut: 14, fin: 16, titre: "Salle TP", statut: "refusee" },
    { id: 4, jour: 4, debut: 9, fin: 11, titre: "Projecteur", statut: "annulee" }
];

// Valeurs lues dans le CSS (vides au rendu serveur, remplies à l'affichage dans le navigateur).
const valeurs = reactive({});
onMounted(() => {
    const style = getComputedStyle(document.documentElement);
    for (const nom of [...COULEURS, ...ESPACEMENTS]) {
        valeurs[nom] = style.getPropertyValue(nom).trim();
    }
});

// Exemples de formulaire : l'e-mail est volontairement invalide pour montrer l'état d'erreur.
const email = ref("emma@exemple");
const motDePasse = ref("");
const role = ref("etudiant");
const rappel = ref(true);
</script>

<template>
    <div>
        <h1 data-testid="titre-charte">Charte graphique</h1>
        <p>Catalogue des variables et des composants du site. À compléter à chaque nouveau composant ou nouvelle variable.</p>

        <AppCard titre="Couleurs" data-testid="section-couleurs">
            <ul class="grille">
                <li v-for="nom in COULEURS" :key="nom" class="echantillon">
                    <span class="echantillon__pastille" :style="{ background: `var(${nom})` }" />
                    <code>{{ nom }}</code> <small>{{ valeurs[nom] }}</small>
                </li>
            </ul>
        </AppCard>

        <AppCard titre="Typographie" data-testid="section-typo">
            <p v-for="[nom, texte] in TAILLES" :key="nom" :style="{ fontSize: `var(${nom})` }">{{ texte }}</p>
        </AppCard>

        <AppCard titre="Espacements et rayon" data-testid="section-espacements">
            <ul class="grille">
                <li v-for="nom in ESPACEMENTS" :key="nom" class="echantillon">
                    <span class="echantillon__barre" :style="{ width: `var(${nom})` }" />
                    <code>{{ nom }}</code> <small>{{ valeurs[nom] }}</small>
                </li>
            </ul>
        </AppCard>

        <AppCard titre="Boutons (AppButton)" data-testid="section-boutons">
            <div class="ligne">
                <AppButton v-for="variante in VARIANTES" :key="variante" :variante="variante">{{ variante }}</AppButton>
                <AppButton disabled>désactivé</AppButton>
                <AppButton to="/charte-graphique" variante="secondaire">lien (prop to)</AppButton>
            </div>
            <AppButton grand class="exemple-grand">grand (prop grand)</AppButton>
        </AppCard>

        <AppCard titre="Choix du profil (AppChoixRole)" data-testid="section-choix-role">
            <AppChoixRole :gauche="['enseignant', 'gestionnaire']" droite="etudiant" />
        </AppCard>

        <AppCard titre="Formulaire (AppInput, AppSelect, AppCheckbox)" data-testid="section-formulaire">
            <form class="formulaire" @submit.prevent>
                <AppInput v-model="email" label="Adresse e-mail" type="email" erreur="Adresse e-mail invalide" />
                <AppInput v-model="motDePasse" label="Mot de passe" type="password" autocomplete="off" />
                <AppSelect v-model="role" label="Rôle" :options="ROLES" />
                <AppInput label="Champ désactivé" model-value="Non modifiable" disabled />
                <AppCheckbox v-model="rappel">Me rappeler par e-mail avant la réservation</AppCheckbox>
                <AppButton type="submit">Enregistrer</AppButton>
            </form>
        </AppCard>

        <AppCard titre="Statuts (AppBadge)" data-testid="section-badges">
            <div class="ligne"><AppBadge v-for="statut in STATUTS" :key="statut" :statut="statut" /></div>
        </AppCard>

        <AppCard titre="Planning (AppPlanning, AppCreneau)" data-testid="section-planning">
            <AppPlanning :creneaux="CRENEAUX" />
        </AppCard>

        <AppCard titre="Header, navbar et footer (AppHeader, AppNavbar, AppFooter)" data-testid="section-structure">
            <p>Ils sont affichés tels quels en haut (en-tête et navigation) et en bas (pied de page) de cette page : ils entourent toutes les pages.</p>
        </AppCard>
    </div>
</template>

<style scoped>
.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: var(--esp-3); margin: 0; padding: 0; list-style: none; }
.echantillon { display: flex; flex-direction: column; gap: var(--esp-1); font-size: var(--t-s); }
.echantillon__pastille { height: 2.5rem; border: 1px solid var(--c-bordure); border-radius: var(--rayon); }
.echantillon__barre { height: 0.75rem; background: var(--c-accent); border-radius: var(--rayon); }
.ligne { display: flex; flex-wrap: wrap; gap: var(--esp-3); }
.formulaire { max-width: 26rem; }
.exemple-grand { margin-top: var(--esp-3); }
</style>

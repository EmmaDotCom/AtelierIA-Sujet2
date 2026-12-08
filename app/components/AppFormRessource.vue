<!-- Formulaire d'une ressource (création ou modification), partagé par /gestion/ressources/nouvelle et /gestion/ressources/[id].
     Props : ressource (valeurs de départ ou null pour une création), titre. Émet `enregistrer` avec la ressource saisie si elle est valide.
     Validation : nom non vide, capacité entière d'au moins 1. -->
<script setup>
import { ref } from "vue";

const props = defineProps({
    ressource: { type: Object, default: null },
    titre: { type: String, required: true }
});
const emit = defineEmits(["enregistrer"]);
const TYPES = [{ valeur: "salle", libelle: "Salle" }, { valeur: "materiel", libelle: "Matériel" }];

const nom = ref(props.ressource?.nom ?? "");
const type = ref(props.ressource?.type ?? "salle");
const capacite = ref(String(props.ressource?.capacite ?? 1));
const tp = ref(props.ressource?.tp ?? false);
const validation = ref(props.ressource?.validation ?? false);
const active = ref(props.ressource?.active ?? true);
const erreurs = ref({});

// Contrôle les champs puis émet la ressource ; sinon affiche les erreurs sous les champs concernés.
function envoyer() {
    const resultat = {};
    if (nom.value.trim() === "") {
        resultat.nom = "Le nom est obligatoire.";
    }
    const nombre = Number(capacite.value);
    if (!Number.isInteger(nombre) || nombre < 1) {
        resultat.capacite = "La capacité doit être un entier d'au moins 1.";
    }
    erreurs.value = resultat;
    if (Object.keys(resultat).length === 0) {
        emit("enregistrer", { nom: nom.value.trim(), type: type.value, capacite: nombre, tp: tp.value, validation: validation.value, active: active.value });
    }
}
</script>

<template>
    <AppCard :titre="titre">
        <form novalidate class="formulaire" @submit.prevent="envoyer">
            <AppInput v-model="nom" label="Nom" :erreur="erreurs.nom" required data-testid="champ-nom" />
            <AppSelect v-model="type" label="Type" :options="TYPES" />
            <AppInput v-model="capacite" label="Capacité" type="number" :erreur="erreurs.capacite" data-testid="champ-capacite" />
            <AppCheckbox v-model="tp">Salle de TP (réservée aux enseignants)</AppCheckbox>
            <AppCheckbox v-model="validation">Validation par un gestionnaire requise</AppCheckbox>
            <AppCheckbox v-model="active">Active (réservable)</AppCheckbox>
            <div class="actions">
                <AppButton to="/gestion/ressources" variante="secondaire">Annuler</AppButton>
                <AppButton type="submit" data-testid="enregistrer">Enregistrer</AppButton>
            </div>
        </form>
    </AppCard>
</template>

<style scoped>
.formulaire { max-width: 26rem; }
.actions { display: flex; flex-wrap: wrap; gap: var(--esp-3); }
</style>

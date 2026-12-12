<!-- Catalogue des salles et du matériel, avec recherche et filtres. Les salles de TP restent visibles pour un étudiant mais grisées
     (« Réservée aux enseignants ») : choix par défaut de la maquette. Données factices. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { RESSOURCES } from "~/utils/donnees-maquette.js";

useHead({ title: "Ressources" });
const { role } = useSession();
const recherche = ref("");
const type = ref("tous");
const validationSeule = ref(false);
const TYPES = [{ valeur: "tous", libelle: "Tous les types" }, { valeur: "salle", libelle: "Salles" }, { valeur: "materiel", libelle: "Matériel" }];

// Une ressource est affichée si elle est active et passe les trois filtres (texte sans tenir compte de la casse).
const affichees = computed(() => RESSOURCES.filter((r) => r.active
    && r.nom.toLowerCase().includes(recherche.value.trim().toLowerCase())
    && (type.value === "tous" || r.type === type.value)
    && (!validationSeule.value || r.validation)));
const reservable = (r) => !(r.tp && role.value === "etudiant");
</script>

<template>
    <div>
        <h1 data-testid="titre">Ressources</h1>
        <div class="filtres">
            <AppInput v-model="recherche" label="Rechercher" placeholder="Nom de la ressource" data-testid="recherche" />
            <AppSelect v-model="type" label="Type" :options="TYPES" />
            <AppCheckbox v-model="validationSeule">Validation requise seulement</AppCheckbox>
        </div>
        <div class="cartes" data-testid="liste-ressources">
            <AppCard v-for="r in affichees" :key="r.id" :titre="r.nom" :class="{ grisee: !reservable(r) }">
                <p>{{ r.type === "salle" ? "Salle" : "Matériel" }}, {{ r.capacite }} {{ r.type === "salle" ? "places" : "exemplaires" }}</p>
                <p><AppBadge :statut="r.validation ? 'demandee' : 'validee'" /> {{ r.validation ? "Validation requise" : "Acceptée automatiquement" }}</p>
                <p v-if="r.tp">Salle de TP</p>
                <AppButton v-if="reservable(r) && role !== 'gestionnaire'" to="/reservations/nouvelle" :data-testid="`reserver-${r.id}`">Réserver</AppButton>
                <p v-else-if="!reservable(r)" data-testid="reservee-ens">Réservée aux enseignants</p>
            </AppCard>
            <p v-if="affichees.length === 0">Aucune ressource ne correspond.</p>
        </div>
    </div>
</template>

<style scoped>
.filtres { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--esp-3); align-items: end; }
.cartes { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--esp-3); }
.grisee { opacity: 0.6; }
</style>

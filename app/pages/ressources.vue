<!-- Catalogue des salles et du matériel (GET /api/ressources), avec recherche et filtres. Les salles de TP restent visibles pour un
     étudiant mais grisées (« Réservée aux enseignants ») : le serveur dit si la ressource est réservable par la personne connectée. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { useCharge } from "~/composables/useCharge.js";
import { chargerRessources } from "~/utils/appels.js";
import { estRoleGestion } from "~/utils/roles.js";

useHead({ title: "Ressources" });
const { role } = useSession();
const recherche = ref("");
const type = ref("tous");
const validationSeule = ref(false);
const ressources = ref([]);
const { chargement, erreur } = useCharge(async () => { ressources.value = await chargerRessources(); }, "Impossible de charger les ressources.");
const TYPES = [{ valeur: "tous", libelle: "Tous les types" }, { valeur: "salle", libelle: "Salles" }, { valeur: "materiel", libelle: "Matériel" }];

// Une ressource est affichée si elle passe les trois filtres (texte sans tenir compte de la casse).
const affichees = computed(() => ressources.value.filter((r) => r.nom.toLowerCase().includes(recherche.value.trim().toLowerCase())
    && (type.value === "tous" || r.type === type.value)
    && (!validationSeule.value || r.validation)));
</script>

<template>
    <div>
        <h1 data-testid="titre">Ressources</h1>
        <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
        <div class="filtres">
            <AppInput v-model="recherche" label="Rechercher" placeholder="Nom de la ressource" data-testid="recherche" />
            <AppSelect v-model="type" label="Type" :options="TYPES" />
            <AppCheckbox v-model="validationSeule">Validation requise seulement</AppCheckbox>
        </div>
        <div class="cartes" data-testid="liste-ressources">
            <AppCard v-for="r in affichees" :key="r.id" :titre="r.nom" :class="{ grisee: !r.reservable }">
                <p>{{ r.type === "salle" ? "Salle" : "Matériel" }}</p>
                <p><AppBadge :statut="r.validation ? 'demandee' : 'validee'" /> {{ r.validation ? "Validation requise" : "Acceptée automatiquement" }}</p>
                <p v-if="r.tp">Salle de TP</p>
                <AppButton v-if="r.reservable && !estRoleGestion(role)" :to="`/reservations/nouvelle?ressource=${r.id}`" :data-testid="`reserver-${r.id}`">Réserver</AppButton>
                <p v-else-if="!r.reservable" data-testid="reservee-ens">Réservée aux enseignants</p>
            </AppCard>
            <p v-if="!chargement && affichees.length === 0">Aucune ressource ne correspond.</p>
        </div>
    </div>
</template>

<style scoped>
.filtres { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--esp-3); align-items: end; }
.cartes { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--esp-3); }
.grisee { opacity: 0.6; }
</style>

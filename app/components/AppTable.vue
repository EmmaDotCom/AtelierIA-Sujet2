<!-- Tableau de données. Props : colonnes ([{ cle, libelle }]), lignes (objets avec un `id`), vide (texte si aucune ligne), legende (titre du tableau
     pour les lecteurs d'écran). Une cellule affiche ligne[cle] ; pour un contenu riche (badge, boutons), fournir le slot `cell-<cle>`
     (reçoit { ligne }). Exemple : <template #cell-statut="{ ligne }"><AppBadge :statut="ligne.statut" /></template>. -->
<script setup>
defineProps({
    colonnes: {
        type: Array, required: true,
        validator: (liste) => liste.every((c) => typeof c?.cle === "string" && typeof c?.libelle === "string")
    },
    lignes: { type: Array, required: true },
    vide: { type: String, default: "Aucun élément." },
    legende: { type: String, default: "" }
});
</script>

<template>
    <div class="tableau">
        <table>
            <caption v-if="legende" class="tableau__legende">{{ legende }}</caption>
            <thead>
                <tr><th v-for="colonne in colonnes" :key="colonne.cle" scope="col">{{ colonne.libelle }}</th></tr>
            </thead>
            <tbody>
                <tr v-for="ligne in lignes" :key="ligne.id">
                    <td v-for="colonne in colonnes" :key="colonne.cle">
                        <slot :name="`cell-${colonne.cle}`" :ligne="ligne">{{ ligne[colonne.cle] }}</slot>
                    </td>
                </tr>
                <tr v-if="lignes.length === 0"><td :colspan="colonnes.length" class="tableau__vide">{{ vide }}</td></tr>
            </tbody>
        </table>
    </div>
</template>

<style scoped>
.tableau { overflow-x: auto; margin-bottom: var(--esp-4); }
table { width: 100%; border-collapse: collapse; }
th, td { padding: var(--esp-2) var(--esp-3); border-bottom: 1px solid var(--c-ligne); text-align: left; vertical-align: middle; }
th { border-bottom: 2px solid var(--c-marque); } /* en-tête de colonne : trait corail, lignes fines roses dessous */
th { font-size: var(--t-s); color: var(--c-texte-doux); }
.tableau__legende { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } /* visible seulement pour les lecteurs d'écran */
.tableau__vide { color: var(--c-texte-doux); text-align: center; }
</style>

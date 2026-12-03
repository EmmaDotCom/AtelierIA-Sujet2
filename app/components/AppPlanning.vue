<!-- Planning hebdomadaire : une colonne par jour, une ligne par heure.
     Props : creneaux ([{ id, jour (0 = premier jour affiché), debut, fin (heures entières), titre, statut }]),
     jours (libellés des colonnes), heureDebut / heureFin (plage affichée, fin exclue).
     Règle : un créneau finit strictement après son début, dans la plage ; fin = début d'un autre créneau ne chevauche pas
     (intervalle [début, fin[). Un créneau invalide est signalé en développement par Vue (validator). -->
<script setup>
import { computed } from "vue";

const props = defineProps({
    creneaux: {
        type: Array, required: true,
        validator: (liste) => liste.every((c) => Number.isInteger(c?.debut) && Number.isInteger(c?.fin) && c.debut < c.fin && Number.isInteger(c?.jour))
    },
    jours: { type: Array, default: () => ["Lun", "Mar", "Mer", "Jeu", "Ven"] },
    heureDebut: { type: Number, default: 8 },
    heureFin: { type: Number, default: 18 }
});

// Heures affichées en lignes (8, 9, ... 17 pour 8 → 18).
const heures = computed(() => Array.from({ length: Math.max(props.heureFin - props.heureDebut, 0) }, (_, i) => props.heureDebut + i));

// Position CSS d'un créneau : ligne 1 = en-tête des jours, colonne 1 = libellés des heures, d'où les décalages de 2 et 1.
function position(creneau) {
    return { gridRow: `${creneau.debut - props.heureDebut + 2} / ${creneau.fin - props.heureDebut + 2}`, gridColumn: creneau.jour + 2 };
}
</script>

<template>
    <div class="planning" :style="{ gridTemplateColumns: `3.5rem repeat(${jours.length}, 1fr)` }">
        <div v-for="(jour, i) in jours" :key="jour" class="planning__jour" :style="{ gridColumn: i + 2, gridRow: 1 }">{{ jour }}</div>
        <div v-for="(heure, i) in heures" :key="heure" class="planning__heure" :style="{ gridRow: i + 2 }">{{ heure }} h</div>
        <AppCreneau
            v-for="creneau in creneaux" :key="creneau.id" :style="position(creneau)"
            :titre="creneau.titre" :statut="creneau.statut" :heures="`${creneau.debut} h – ${creneau.fin} h`" />
    </div>
</template>

<style scoped>
.planning { display: grid; grid-auto-rows: 2.75rem; overflow-x: auto; }
.planning__jour { padding: var(--esp-1); font-size: var(--t-s); font-weight: 600; text-align: center; }
/* Chaque heure est une ligne qui traverse toute la grille : elle dessine les traits horizontaux sous les créneaux. */
.planning__heure { grid-column: 1 / -1; padding-top: var(--esp-1); border-top: 1px solid var(--c-bordure); color: var(--c-texte-doux); font-size: var(--t-s); }
</style>

<!-- Composant de test créé par Emma : à remplacer par celui de Xavier. -->
<!-- Gestion des rôles (ticket T-14), affiché à qui a gerer_roles : liste des profils, choix d'un rôle, PATCH /api/profils/:id/role.
     Émet « message » avec la réponse (succès ou erreur française de l'API). -->
<template>
    <section>
        <h2>Gestion des rôles</h2>
        <table data-testid="table-profils">
            <tr v-for="p in profils" :key="p.id" :data-testid="`profil-${p.id}`">
                <td>{{ p.nom }}</td>
                <td data-testid="role-actuel">{{ p.role.libelle }}</td>
                <td>
                    <select v-model="choix[p.id]" data-testid="choix-role">
                        <option v-for="r in ROLES" :key="r" :value="r">{{ r }}</option>
                    </select>
                    <button data-testid="appliquer-role" @click="changer(p.id)">Appliquer</button>
                </td>
            </tr>
        </table>
    </section>
</template>

<script setup>
import { ref, reactive, onMounted } from "vue";

const emit = defineEmits(["message"]);
// Même liste que server/utils/regles/roles.js (ROLES) : codes acceptés par l'API.
const ROLES = ["etudiant", "enseignant", "gestionnaire", "admin"];
const profils = ref([]);
const choix = reactive({});

// Charge la liste des profils et présélectionne le rôle actuel de chacun.
async function charger() {
    try {
        profils.value = await $fetch("/api/profils");
        for (const p of profils.value) {
            choix[p.id] = p.role.code;
        }
    } catch (e) {
        emit("message", e?.data?.message ?? "Liste indisponible.");
    }
}

// Envoie le changement de rôle ; l'API et la base refusent les cas interdits avec un message clair.
async function changer(id) {
    try {
        await $fetch(`/api/profils/${id}/role`, { method: "PATCH", body: { role: choix[id] } });
        // Recharger AVANT d'annoncer le succès : le message ne doit apparaître qu'avec la liste à jour.
        await charger();
        emit("message", "Rôle mis à jour.");
    } catch (e) {
        emit("message", e?.data?.message ?? "Changement impossible.");
    }
}

onMounted(charger);
</script>

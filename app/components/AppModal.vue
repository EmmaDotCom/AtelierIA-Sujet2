<!-- Fenêtre modale (élément natif <dialog> : focus piégé, fermeture par Échap, fond bloqué) ou volet latéral.
     v-model = ouverte ou non ; props : titre, cote (centre = fenêtre de confirmation, droite = volet de détail).
     Slot par défaut = contenu ; slot `actions` = boutons du bas. Un clic sur le fond ou Échap ferme (v-model repasse à false). -->
<script setup>
import { onMounted, ref, watch } from "vue";

defineProps({
    titre: { type: String, required: true },
    cote: { type: String, default: "centre", validator: (v) => ["centre", "droite"].includes(v) }
});
const ouvert = defineModel({ type: Boolean, default: false });
const boite = ref(null);

// Aligne l'élément <dialog> sur la valeur du v-model (ouvre ou ferme seulement si nécessaire).
function synchroniser() {
    const dialogue = boite.value;
    if (!dialogue) {
        return;
    }
    if (ouvert.value && !dialogue.open) {
        dialogue.showModal();
    } else if (!ouvert.value && dialogue.open) {
        dialogue.close();
    }
}

watch(ouvert, synchroniser);
onMounted(synchroniser); // ouverture au premier affichage si le v-model vaut déjà true

function fermer() {
    ouvert.value = false;
}
</script>

<template>
    <dialog ref="boite" :class="['modal', `modal--${cote}`]" @close="fermer" @click.self="fermer">
        <div class="modal__corps">
            <header class="modal__tete">
                <h2>{{ titre }}</h2>
                <AppButton variante="secondaire" aria-label="Fermer la fenêtre" @click="fermer">Fermer</AppButton>
            </header>
            <slot />
            <footer v-if="$slots.actions" class="modal__actions"><slot name="actions" /></footer>
        </div>
    </dialog>
</template>

<style scoped>
.modal { width: calc(100% - 2rem); max-width: 32rem; padding: 0; border: 1px solid var(--c-bordure); border-radius: var(--rayon); background: var(--c-surface); color: var(--c-texte); box-shadow: var(--ombre); }
.modal::backdrop { background: rgb(15 23 42 / 50%); }
.modal--droite { height: 100vh; max-height: none; margin: 0 0 0 auto; border-radius: 0; }
.modal__corps { padding: var(--esp-4); }
.modal__tete { display: flex; align-items: center; justify-content: space-between; gap: var(--esp-3); margin-bottom: var(--esp-3); }
.modal__tete h2 { margin: 0; }
.modal__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--esp-3); margin-top: var(--esp-4); }
</style>

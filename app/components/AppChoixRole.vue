<!-- Écran de choix du profil : deux boutons empilés à gauche, une barre verticale au centre, un grand bouton à droite.
     Props : gauche (liste de rôles, boutons les uns au-dessus des autres, avec un espace entre eux, qui se partagent toute la hauteur), droite (un rôle).
     Chaque bouton mène à /connexion/<rôle>. Les libellés viennent de LIBELLES_ROLE (app/utils/roles.js).
     Sous 600 px la mise en page passe en colonne et la barre devient horizontale. -->
<script setup>
import { LIBELLES_ROLE, estRole } from "~/utils/roles.js";

defineProps({
    gauche: { type: Array, required: true, validator: (liste) => liste.every(estRole) },
    droite: { type: String, required: true, validator: estRole }
});
</script>

<template>
    <div class="choix">
        <div class="choix__gauche">
            <AppButton v-for="role in gauche" :key="role" :to="`/connexion/${role}`" grand class="choix__bouton" :data-testid="`role-${role}`">{{ LIBELLES_ROLE[role] }}</AppButton>
        </div>
        <div class="choix__separateur" role="separator" aria-orientation="vertical" />
        <div class="choix__droite">
            <AppButton :to="`/connexion/${droite}`" grand class="choix__bouton" :data-testid="`role-${droite}`">{{ LIBELLES_ROLE[droite] }}</AppButton>
        </div>
    </div>
</template>

<style scoped>
.choix { display: grid; grid-template-columns: 1fr auto 1fr; gap: var(--esp-4); min-height: 20rem; }
/* Colonne gauche : les boutons se partagent toute la hauteur (flex: 1), donc ils atteignent le haut et le bas du bouton de droite. */
.choix__gauche { display: flex; flex-direction: column; gap: var(--esp-4); }
.choix__gauche .choix__bouton { flex: 1; }
.choix__separateur { width: 2px; background: var(--c-bordure); }
.choix__droite { display: flex; }
/* Texte centré dans le bouton ; sélecteur plus précis que .btn d'AppButton, sinon son display l'emporte. */
.choix .choix__bouton { display: flex; align-items: center; justify-content: center; }
.choix__droite .choix__bouton { height: 100%; }
@media (max-width: 600px) {
    .choix { grid-template-columns: 1fr; }
    .choix__separateur { width: auto; height: 2px; }
    .choix__droite { min-height: 10rem; }
}
</style>

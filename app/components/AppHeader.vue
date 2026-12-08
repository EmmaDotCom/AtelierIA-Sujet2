<!-- En-tête du site, au visuel Pronote : bandeau corail aux coins bas arrondis (pastille de profil sur un coin clair, nom du site « Notepro » en grand),
     puis rangée d'onglets. Contenu : nom de l'application, navigation du rôle connecté et rôle affiché.
     Les liens viennent de MENUS (app/utils/menus.js) selon la session de maquette ; sans session, pas de navigation.
     Prop sansNavigation : force le masquage de la navbar (pages de connexion). -->
<script setup>
import { computed } from "vue";
import { MENUS } from "~/utils/menus.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";
import { useSession } from "~/composables/useSession.js";

defineProps({ sansNavigation: { type: Boolean, default: false } });
const { role, utilisateur } = useSession();
const initiale = computed(() => (utilisateur.value?.nom ?? "Notepro").charAt(0).toUpperCase()); // lettre de la pastille de profil
const liens = computed(() => (role.value ? MENUS[role.value] : []));
</script>

<template>
    <header class="entete">
        <div class="entete__bandeau">
            <div class="conteneur entete__interieur">
                <span class="entete__pastille" aria-hidden="true">{{ initiale }}</span>
                <div class="entete__textes">
                    <span v-if="!sansNavigation && utilisateur" class="entete__profil" data-testid="profil">{{ utilisateur.nom }} ({{ LIBELLES_ROLE[role] }})</span>
                    <NuxtLink to="/" class="entete__titre">Notepro</NuxtLink>
                </div>
            </div>
        </div>
        <div v-if="!sansNavigation && liens.length > 0" class="entete__onglets">
            <div class="conteneur"><AppNavbar :liens="liens" /></div>
        </div>
    </header>
</template>

<style scoped>
.entete { background: var(--c-surface); border-bottom: 1px solid var(--c-ligne); }
/* Bandeau corail ; le coin haut gauche est éclairci en diagonale, comme le médaillon de profil de Pronote. */
.entete__bandeau { background: var(--c-marque); border-radius: 0 0 var(--rayon) var(--rayon); position: relative; overflow: hidden; }
.entete__bandeau::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 14rem; background: var(--c-marque-pale); clip-path: polygon(0 0, 100% 0, 55% 100%, 0 100%); }
.entete__interieur { position: relative; display: flex; align-items: center; gap: var(--esp-3); padding-block: var(--esp-3); }
.entete__pastille { display: grid; place-items: center; flex: none; width: 3rem; height: 3rem; border-radius: 50%; background: var(--c-accent-fonce); color: var(--c-accent-texte); font-size: var(--t-l); font-weight: 700; }
.entete__textes { display: flex; flex-direction: column; }
.entete__profil { color: var(--c-texte); font-size: var(--t-s); font-weight: 600; }
/* Le blanc sur le corail n'a que 3,1:1 : réservé à ce titre en gras de grande taille. */
.entete__titre { color: var(--c-accent-texte); font-size: var(--t-xl); font-weight: 700; text-decoration: none; }
.entete__onglets { background: var(--c-surface); }
</style>

<!-- Nouvelle réservation : formulaire à gauche (1/3), planning de la ressource à droite (2/3).
     Les créneaux déjà pris sont en gris (« Occupé ») ; la demande est le bloc coloré (bleu, ou rouge si elle est en conflit ou invalide).
     On la modifie par le formulaire OU en la glissant / en tirant ses bords dans le planning : les deux restent synchronisés
     (date, début et fin sont l'unique source ; le bloc en est une vue). La demande est vérifiée en direct par evaluerDemande().
     MAQUETTE : rien n'est enregistré. Horaires : lundi au vendredi, 8 h - 19 h (règle validerHoraires) ; la règle de minuit est dans creneaux.js. -->
<script setup>
import { computed, ref } from "vue";
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { LUNDI_MAQUETTE, QUOTAS, RESSOURCES, contexteDemande, creneauxDeLaSemaine, quotaActuel } from "~/utils/donnees-maquette.js";
import { evaluerDemande } from "~/utils/reservations.js";
import { HEURE_FERMETURE, HEURE_OUVERTURE } from "~/utils/creneaux.js";
import { ajouterJours, ecartJours, estDateValide, indexJour, lundiDe } from "~/utils/dates.js";

useHead({ title: "Nouvelle réservation" });
const HEURE_MIN = HEURE_OUVERTURE;
const HEURE_MAX = HEURE_FERMETURE;
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven"];
const heures = (de, a) => Array.from({ length: a - de + 1 }, (_, i) => ({ valeur: String(de + i), libelle: `${de + i} h` }));
const HEURES_DEBUT = heures(HEURE_MIN, HEURE_MAX - 1);
const HEURES_FIN = heures(HEURE_MIN + 1, HEURE_MAX);

const { role, utilisateur } = useSession();
const ressourceId = ref("1");
const date = ref("2026-12-10");
const debut = ref("10");
const fin = ref("12");
const motif = ref("");
const confirme = ref(false);
const tentative = ref(false);
const resultat = ref("");

// Ressources proposées : actives, et sans salle de TP pour un étudiant (elles lui sont refusées de toute façon).
const options = computed(() => RESSOURCES.filter((r) => r.active && !(r.tp && role.value === "etudiant")).map((r) => ({ valeur: String(r.id), libelle: r.nom })));
const ressource = computed(() => RESSOURCES.find((r) => String(r.id) === ressourceId.value));
const utilise = computed(() => quotaActuel(utilisateur.value.id));
const dateOk = computed(() => estDateValide(date.value));

// Vérification en direct de la demande (créneau, chevauchement, quota, salle de TP) : elle colore le bloc et remplit les messages.
const verdict = computed(() => {
    const h = (valeur) => String(valeur).padStart(2, "0");
    return evaluerDemande({ ressourceId: Number(ressourceId.value), debut: `${date.value}T${h(debut.value)}:00`, fin: `${date.value}T${h(fin.value)}:00` }, contexteDemande(role.value, utilisateur.value.id));
});

// Semaine affichée = celle de la date choisie ; changer de semaine décale la date du même nombre de jours (le bloc la suit).
const lundi = computed({
    get: () => (dateOk.value ? lundiDe(date.value) : LUNDI_MAQUETTE),
    set: (nouveau) => {
        if (dateOk.value) {
            date.value = ajouterJours(date.value, ecartJours(lundi.value, nouveau));
        }
    }
});

// Le bloc du planning est une vue des champs du formulaire. Un début >= fin (saisie du formulaire) s'affiche sur 1 h, en rouge.
const selection = computed({
    // Un samedi ou un dimanche n'a pas de colonne : pas de bloc (le formulaire affiche l'erreur de horaires).
    get: () => (dateOk.value && indexJour(date.value) < JOURS.length ? { jour: indexJour(date.value), debut: Number(debut.value), fin: Math.max(Number(fin.value), Number(debut.value) + 1) } : null),
    set: (s) => {
        date.value = ajouterJours(lundi.value, s.jour);
        debut.value = String(s.debut);
        fin.value = String(s.fin);
    }
});

// Créneaux déjà pris sur la ressource choisie : tous en gris, sans nom.
const occupes = computed(() => creneauxDeLaSemaine(lundi.value, { anonymes: true, utilisateurId: null, ressourceId: Number(ressourceId.value), nbJours: JOURS.length }));
const valide = computed(() => verdict.value.statut !== null);

// Envoi : la case de confirmation est exigée, puis le bandeau dit si la demande est validée ou soumise au gestionnaire.
function envoyer() {
    tentative.value = true;
    resultat.value = "";
    if (confirme.value && verdict.value.statut) {
        resultat.value = verdict.value.statut === "validee" ? "Réservation validée." : "Demande envoyée au gestionnaire.";
    }
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Nouvelle réservation</h1>
        <div class="editeur">
            <AppCard class="editeur__formulaire">
                <AppStat libelle="Votre quota" :valeur="`${utilise} / ${QUOTAS[role]} actives`" :courant="utilise" :maximum="QUOTAS[role]" />
                <form novalidate @submit.prevent="envoyer">
                    <AppSelect v-model="ressourceId" label="Ressource" :options="options" :erreur="verdict.erreurs.ressource" data-testid="champ-ressource" />
                    <AppInput v-model="date" label="Date" type="date" required data-testid="champ-date" />
                    <AppSelect v-model="debut" label="Début" :options="HEURES_DEBUT" :erreur="verdict.erreurs.debut" data-testid="champ-debut" />
                    <AppSelect v-model="fin" label="Fin" :options="HEURES_FIN" :erreur="verdict.erreurs.fin" data-testid="champ-fin" />
                    <AppInput v-model="motif" label="Motif" placeholder="Facultatif" />
                    <AppCheckbox v-model="confirme" data-testid="champ-confirme">Je confirme avoir lu les règles d'annulation (jusqu'à 24 h avant le début).</AppCheckbox>
                    <AppAlerte v-if="tentative && !confirme" type="erreur">Confirmez avoir lu les règles d'annulation.</AppAlerte>
                    <AppAlerte v-if="verdict.erreurs.quota" type="erreur" data-testid="erreur-quota">{{ verdict.erreurs.quota }}</AppAlerte>
                    <AppAlerte v-if="resultat" type="succes" data-testid="resultat">{{ resultat }}</AppAlerte>
                    <p class="validation">Validation : <AppBadge :statut="ressource?.validation ? 'demandee' : 'validee'" /> {{ ressource?.validation ? "par un gestionnaire" : "automatique" }}</p>
                    <div class="actions">
                        <AppButton to="/reservations" variante="secondaire">Annuler</AppButton>
                        <AppButton type="submit" data-testid="envoyer">Envoyer la demande</AppButton>
                    </div>
                </form>
            </AppCard>
            <div class="editeur__planning">
                <AppSemaine v-model="lundi" />
                <AppCard>
                    <AppPlanning
                        v-model:selection="selection" :creneaux="occupes" :jours="JOURS" :heure-debut="HEURE_MIN" :heure-fin="HEURE_MAX"
                        :selection-valide="valide" selection-titre="Demande" data-testid="planning" />
                    <p class="legende">
                        <span class="pastille statut--annulee" /> Déjà réservé
                        <span class="pastille statut--selection" /> Votre demande
                        <span class="pastille statut--refusee" /> En conflit ou invalide
                    </p>
                    <p class="aide">Glissez le bloc pour le déplacer, tirez son bord du haut ou du bas pour changer le début ou la fin. Au clavier : flèches pour déplacer, Maj + haut ou bas pour la fin. Le formulaire se met à jour tout seul.</p>
                </AppCard>
            </div>
        </div>
    </div>
</template>

<style scoped>
.editeur { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: var(--esp-4); align-items: start; }
.actions { display: flex; flex-direction: column-reverse; gap: var(--esp-2); } /* formulaire étroit : boutons pleine largeur, l'envoi en haut */
.actions :deep(.btn) { width: 100%; }
.validation { margin-top: 0; }
.legende { display: flex; flex-wrap: wrap; align-items: center; gap: var(--esp-2) var(--esp-3); margin: var(--esp-3) 0 var(--esp-2); font-size: var(--t-s); }
.aide { margin: 0; color: var(--c-texte-doux); font-size: var(--t-s); }
.pastille { display: inline-block; width: 0.9rem; height: 0.9rem; border: 2px solid var(--statut-bord); border-radius: 3px; background: var(--statut-fond); } /* couleurs des classes statut-- */
@media (max-width: 900px) { .editeur { grid-template-columns: 1fr; } }
</style>

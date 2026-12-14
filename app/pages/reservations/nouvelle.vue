<!-- Nouvelle réservation : formulaire à gauche (1/3), planning de la ressource à droite (2/3).
     Les créneaux déjà pris (GET /api/ressources/:id/occupation) sont en gris (« Occupé ») ; la demande est le bloc coloré (bleu, ou rouge
     si elle est en conflit ou invalide). On la modifie par le formulaire OU en la glissant / en tirant ses bords dans le planning : les deux
     restent synchronisés (date, début et fin sont l'unique source ; le bloc en est une vue). La demande est vérifiée en direct par
     evaluerDemande() pour guider la saisie ; l'envoi (POST /api/reservations) est la vraie décision : le serveur refait tous les contrôles
     et son message (quota, salle de TP, chevauchement, horaires) est affiché tel quel.
     Horaires : lundi au vendredi, 8 h - 18 h, heure de Paris (règle validerHoraires, identique au serveur). -->
<script setup>
import { computed, ref, watch } from "vue";
import { useHead, useRoute } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { useCharge } from "~/composables/useCharge.js";
import { chargerOccupation, chargerReservations, chargerRessources, envoyerDemande } from "~/utils/appels.js";
import { messageErreur } from "~/utils/api.js";
import { parisVersIso, texteParis } from "~/utils/adaptateurs.js";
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

const route = useRoute();
const { role, utilisateur, profil, charger: chargerSession } = useSession();
const ressources = ref([]);
const miennes = ref([]);
const occupes = ref([]);
const ressourceId = ref("");
const date = ref("");
const debut = ref("10");
const fin = ref("12");
const confirme = ref(false);
const tentative = ref(false);
const resultat = ref("");
const erreurServeur = ref("");
const envoiEnCours = ref(false);

// Premier jour ouvré après aujourd'hui (heure du navigateur) : date proposée au départ, toujours dans le futur.
function prochainJourOuvre() {
    let jour = ajouterJours(new Date().toISOString().slice(0, 10), 1);
    for (let essai = 0; essai < 7 && indexJour(jour) > 4; essai++) {
        jour = ajouterJours(jour, 1);
    }
    return jour;
}

// Charge les ressources (réservables seulement : une salle de TP n'est pas proposée à un étudiant) et mes réservations (pour le quota).
const { erreur } = useCharge(async () => {
    ressources.value = (await chargerRessources()).filter((r) => r.reservable);
    miennes.value = await chargerReservations();
    const voulue = String(route.query.ressource ?? "");
    ressourceId.value = ressources.value.some((r) => String(r.id) === voulue) ? voulue : String(ressources.value[0]?.id ?? "");
    date.value = prochainJourOuvre();
}, "Impossible de charger les ressources.");

const options = computed(() => ressources.value.map((r) => ({ valeur: String(r.id), libelle: r.nom })));
const ressource = computed(() => ressources.value.find((r) => String(r.id) === ressourceId.value));
const utilise = computed(() => profil.value?.quota?.utilise ?? 0);
const maximum = computed(() => profil.value?.quota?.max ?? 0);
const dateOk = computed(() => estDateValide(date.value));

// Semaine affichée = celle de la date choisie ; changer de semaine décale la date du même nombre de jours (le bloc la suit).
const lundi = computed({
    get: () => (dateOk.value ? lundiDe(date.value) : ""),
    set: (nouveau) => {
        if (dateOk.value) {
            date.value = ajouterJours(date.value, ecartJours(lundi.value, nouveau));
        }
    }
});

// Occupation de la ressource pour la semaine affichée : relue à chaque changement de ressource ou de semaine.
// Le compteur écarte une réponse arrivée en retard après un nouveau changement.
let derniereDemande = 0;
async function chargerOccupes() {
    const numero = ++derniereDemande;
    if (!ressource.value || !lundi.value) {
        occupes.value = [];
        return;
    }
    try {
        const creneaux = await chargerOccupation(ressource.value.id, lundi.value);
        if (numero === derniereDemande) {
            occupes.value = creneaux;
        }
    } catch (e) {
        erreurServeur.value = messageErreur(e, "Impossible de lire les créneaux déjà pris.");
    }
}
watch([ressourceId, lundi, () => ressources.value.length], chargerOccupes);

// Vérification en direct de la demande (créneau, chevauchement, quota, salle de TP) : elle colore le bloc et remplit les messages.
// Les créneaux pris sont passés « validee » (le statut gris de l'affichage n'est pas un statut métier) pour compter comme conflits.
const verdict = computed(() => {
    const h = (valeur) => String(valeur).padStart(2, "0");
    const pris = occupes.value.map((o) => ({ ...o, statut: "validee" }));
    const contexte = {
        role: role.value, utilisateurId: utilisateur.value?.id, ressources: ressources.value, reservations: [...pris, ...miennes.value],
        quotas: { [role.value]: maximum.value }, maintenant: texteParis(new Date())
    };
    return evaluerDemande({ ressourceId: Number(ressourceId.value), debut: `${date.value}T${h(debut.value)}:00`, fin: `${date.value}T${h(fin.value)}:00` }, contexte);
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
const valide = computed(() => verdict.value.statut !== null);

// Envoi : la case de confirmation est exigée, puis la demande part au serveur, qui décide (validée, soumise au gestionnaire ou refusée).
async function envoyer() {
    tentative.value = true;
    resultat.value = "";
    erreurServeur.value = "";
    if (!confirme.value || !verdict.value.statut || envoiEnCours.value) {
        return;
    }
    envoiEnCours.value = true;
    try {
        const cree = await envoyerDemande({ ressourceId: Number(ressourceId.value), debut: parisVersIso(date.value, Number(debut.value)), fin: parisVersIso(date.value, Number(fin.value)) });
        resultat.value = cree.statut === "validee" ? "Réservation validée." : "Demande envoyée au gestionnaire.";
        miennes.value = await chargerReservations();
        await Promise.all([chargerOccupes(), chargerSession(true)]);
    } catch (e) {
        erreurServeur.value = messageErreur(e, "La demande n'a pas pu être enregistrée. Réessayez.");
    } finally {
        envoiEnCours.value = false;
    }
}
</script>

<template>
    <div>
        <h1 data-testid="titre">Nouvelle réservation</h1>
        <div class="editeur">
            <AppCard class="editeur__formulaire">
                <AppStat libelle="Votre quota" :valeur="`${utilise} / ${maximum} actives`" :courant="utilise" :maximum="maximum" />
                <form novalidate @submit.prevent="envoyer">
                    <AppSelect v-model="ressourceId" label="Ressource" :options="options" :erreur="verdict.erreurs.ressource" data-testid="champ-ressource" />
                    <AppInput v-model="date" label="Date" type="date" required data-testid="champ-date" />
                    <AppSelect v-model="debut" label="Début" :options="HEURES_DEBUT" :erreur="verdict.erreurs.debut" data-testid="champ-debut" />
                    <AppSelect v-model="fin" label="Fin" :options="HEURES_FIN" :erreur="verdict.erreurs.fin" data-testid="champ-fin" />
                    <AppCheckbox v-model="confirme" data-testid="champ-confirme">Je confirme avoir lu les règles d'annulation (jusqu'à 24 h avant le début).</AppCheckbox>
                    <AppAlerte v-if="tentative && !confirme" type="erreur">Confirmez avoir lu les règles d'annulation.</AppAlerte>
                    <AppAlerte v-if="verdict.erreurs.quota" type="erreur" data-testid="erreur-quota">{{ verdict.erreurs.quota }}</AppAlerte>
                    <AppAlerte v-if="erreur" type="erreur" data-testid="erreur-chargement">{{ erreur }}</AppAlerte>
                    <AppAlerte v-if="erreurServeur" type="erreur" data-testid="erreur-serveur">{{ erreurServeur }}</AppAlerte>
                    <AppAlerte v-if="resultat" type="succes" data-testid="resultat">{{ resultat }}</AppAlerte>
                    <p class="validation">Validation : <AppBadge :statut="ressource?.validation ? 'demandee' : 'validee'" /> {{ ressource?.validation ? "par un gestionnaire" : "automatique" }}</p>
                    <div class="actions">
                        <AppButton to="/reservations" variante="secondaire">Annuler</AppButton>
                        <AppButton type="submit" data-testid="envoyer" :disabled="envoiEnCours">Envoyer la demande</AppButton>
                    </div>
                </form>
            </AppCard>
            <div class="editeur__planning">
                <AppSemaine v-if="lundi" v-model="lundi" />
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

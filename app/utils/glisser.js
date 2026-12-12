// Calculs du glisser-déposer et du clavier sur le planning (AppCreneauEditable), sans DOM : testables seuls.
// Une sélection est { jour (0 = premier jour affiché), debut, fin } en heures entières. Les limites sont { heureDebut, heureFin, nbJours }
// (heureFin exclue). Le résultat reste toujours valide : au moins 1 h de durée, dans la plage affichée et dans les jours affichés.
// La saisie dans le formulaire peut, elle, produire un créneau invalide : c'est evaluerDemande() qui le signale.
"use strict";

const MODES = ["deplacer", "debut", "fin"];

function borner(valeur, min, max) {
    return Math.min(max, Math.max(min, valeur));
}

// Applique un geste de souris ou de doigt à la sélection de départ.
//   mode   : « deplacer » (tout le bloc), « debut » (bord du haut), « fin » (bord du bas)
//   lignes : décalage vertical en heures (entier, négatif vers le haut) ; jour : colonne visée pour « deplacer »
export function appliquerGeste(mode, depart, lignes, jour, limites) {
    if (!MODES.includes(mode)) {
        throw new TypeError(`mode inconnu : ${mode}`);
    }
    if (!Number.isInteger(lignes) || !Number.isInteger(jour) || depart.fin <= depart.debut) {
        throw new TypeError("geste invalide : décalage, jour entiers et sélection de départ valide attendus");
    }
    const { heureDebut, heureFin, nbJours } = limites;
    if (mode === "debut") {
        return { ...depart, debut: borner(depart.debut + lignes, heureDebut, depart.fin - 1) };
    }
    if (mode === "fin") {
        return { ...depart, fin: borner(depart.fin + lignes, depart.debut + 1, heureFin) };
    }
    const duree = depart.fin - depart.debut;
    const debut = borner(depart.debut + lignes, heureDebut, heureFin - duree);
    return { jour: borner(jour, 0, nbJours - 1), debut, fin: debut + duree };
}

// Touches du clavier : flèches haut / bas = déplacer d'une heure, gauche / droite = changer de jour,
// Maj + haut / bas = changer la fin. Retourne la nouvelle sélection, ou null si la touche n'est pas gérée.
export function appliquerTouche(touche, maj, selection, limites) {
    const CHOIX = {
        ArrowUp: () => appliquerGeste(maj ? "fin" : "deplacer", selection, -1, selection.jour, limites),
        ArrowDown: () => appliquerGeste(maj ? "fin" : "deplacer", selection, 1, selection.jour, limites),
        ArrowLeft: () => appliquerGeste("deplacer", selection, 0, selection.jour - 1, limites),
        ArrowRight: () => appliquerGeste("deplacer", selection, 0, selection.jour + 1, limites)
    };
    return Object.hasOwn(CHOIX, touche) ? CHOIX[touche]() : null;
}

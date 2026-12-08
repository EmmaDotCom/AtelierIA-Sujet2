// Export CSV (bonus du sujet 2). Fonction pure : renvoie le texte, le téléchargement est fait par la page.
// Les cellules sont entourées de guillemets (guillemets internes doublés). Une cellule qui commence par = + - @ ou une tabulation
// est préfixée d'une apostrophe : sinon un tableur l'exécuterait comme une formule (injection CSV).
"use strict";

const DEBUT_FORMULE = /^[=+\-@\t\r]/;

// Une cellule CSV sûre.
export function celluleCsv(valeur) {
    let texte = valeur === null || valeur === undefined ? "" : String(valeur);
    if (DEBUT_FORMULE.test(texte)) {
        texte = `'${texte}`;
    }
    return `"${texte.replaceAll('"', '""')}"`;
}

// Texte CSV (séparateur « ; », usuel en France) : en-têtes puis une ligne par objet. colonnes = [{ cle, libelle }].
export function versCsv(colonnes, lignes) {
    if (!Array.isArray(colonnes) || colonnes.length === 0 || !Array.isArray(lignes)) {
        throw new TypeError("colonnes et lignes doivent être des tableaux non vides pour les colonnes");
    }
    const entete = colonnes.map((c) => celluleCsv(c.libelle)).join(";");
    const corps = lignes.map((ligne) => colonnes.map((c) => celluleCsv(ligne[c.cle])).join(";"));
    return [entete, ...corps].join("\r\n");
}

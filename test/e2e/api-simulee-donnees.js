// Données fixes de l'API simulée (voir api-simulee.js), séparées pour pouvoir être lues par les tests (aides.js, en Node)
// sans charger le middleware, qui, lui, n'existe que dans le serveur Nitro (fonctions h3 auto-importées).
export const MOT_DE_PASSE = "motdepasse-e2e"; // mot de passe de tous les comptes fictifs

export const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

// Personnes fictives : les noms reprennent les personnages de app/utils/donnees-maquette.js (id 1 à 5), plus un admin et un compte désactivé.
export const PERSONNES = [
    { id: id(1), email: "camille.martin@exemple.fr", nom: "Camille Martin", actif: true, role: "etudiant" },
    { id: id(2), email: "leo.petit@exemple.fr", nom: "Léo Petit", actif: true, role: "etudiant" },
    { id: id(3), email: "marc.durand@exemple.fr", nom: "Marc Durand", actif: true, role: "enseignant" },
    { id: id(4), email: "sophie.bernard@exemple.fr", nom: "Sophie Bernard", actif: true, role: "gestionnaire" },
    { id: id(5), email: "nadia.haddad@exemple.fr", nom: "Nadia Haddad", actif: true, role: "enseignant" },
    { id: id(6), email: "alex.admin@exemple.fr", nom: "Alex Admin", actif: true, role: "admin" },
    { id: id(7), email: "ancien@exemple.fr", nom: "Ancien Compte", actif: false, role: "etudiant" }
];

// Identifiant fictif de la personne qui représente chaque rôle (utilisé par aides.js pour ouvrir une session).
export const PERSONNE_PAR_ROLE = { etudiant: id(1), enseignant: id(3), gestionnaire: id(4), admin: id(6) };

// Identifiants de connexion de ces personnes, pour remplir le formulaire de connexion.
export const COMPTE_PAR_ROLE = Object.fromEntries(Object.entries(PERSONNE_PAR_ROLE)
    .map(([role, idPersonne]) => [role, { email: PERSONNES.find((p) => p.id === idPersonne).email, motDePasse: MOT_DE_PASSE }]));

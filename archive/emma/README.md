# Archive : pages et tests de test d'Emma

Ces fichiers ont servi à vérifier le back-end (connexion, profil, gestion des rôles, création de comptes) avant que
le front de Xavier ne soit branché sur l'API. Ils sont **déconnectés de tout** : hors de `app/` (Nuxt ne les voit pas),
ignorés par ESLint et par les tests. Ils sont gardés pour pouvoir revenir en arrière.

Pour les remettre : recopier chaque fichier à son emplacement d'origine (voir l'arborescence de ce dossier :
`app/pages`, `app/components`, `app/middleware`, `test/e2e/scenarios`). Le scénario `04-connexion.js` d'origine y est
conservé ; sa version adaptée aux pages de Xavier est `test/e2e/scenarios/08-api-connexion.js`.

# Le journal d'erreurs garde l'endroit du code (24/12/2026)

Complète : ECRAN-PROFIL-V1.md

Une erreur `js` ou `promesse` notée dans `erreurs_client` finit par « @ fichier.js:ligne:colonne » (première trame de la pile dans `/js/`,
`THErreurs`, `erreurs.js`), quand la pile en a une. Rien d'autre de la pile ne part : ni adresse, ni nom, ni valeur. Aucune colonne, aucun
écran, aucune migration : le texte reste dans `message`, 300 caractères au plus. Le code servi est minifié : avec la colonne `version`, la
ligne se retrouve en refaisant le build du commit (`v2-atelier/outils/estamper-sw.js`).

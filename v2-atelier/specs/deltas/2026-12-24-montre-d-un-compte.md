# La montre appartient au compte qui l'a choisie (24/12/2026)

Complète : ECRAN-SAISIE-V1.md · précise `2026-12-23-montre-retrouvee-seule.md`

L'app Android retient la montre choisie sans savoir pour qui. Sur un téléphone prêté ou partagé, le compte suivant retrouvait la montre de l'ancien
sans aucune question, et rangeait son pouls chez lui (MED-1 de la relecture du 23/12).

- La page retient quel compte a choisi la montre (`th-v2-montre-de`, sur le téléphone). Une montre retenue pour un autre compte s'oublie (`oublier`)
  au lieu de se relier. La personne choisit la sienne une fois.
- « Quitter », « Tout effacer », « Supprimer mon compte » et l'entrée d'un autre compte l'oublient tout de suite (`oublierLaMontre`).
- Rien ne change dans l'app Android : elle connaissait déjà l'ordre `oublier`.

Test : banc `pouls.js` (« la montre d'un autre compte s'oublie »).

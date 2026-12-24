# La montre appartient au compte qui l'a choisie (24/12/2026)

Complète : ECRAN-SAISIE-V1.md · précise `2026-12-23-montre-retrouvee-seule.md`

L'app Android retient la montre choisie sans savoir pour qui. Sur un téléphone prêté ou partagé, le compte suivant retrouvait la montre de l'ancien
sans aucune question, et rangeait son pouls chez lui (MED-1 de la relecture du 23/12).

- La page retient quel compte a choisi la montre (`th-v2-montre-de`, sur le téléphone). Une montre retenue pour un autre compte s'oublie (`oublier`)
  au lieu de se relier. La personne choisit la sienne une fois.
- Choisie avant cette mise à jour, elle n'a pas encore de compte : si elle mesure déjà la séance en cours de la personne, elle est la sienne et
  rien n'est coupé. Sinon, elle se rechoisit une fois.
- « Quitter », « Tout effacer », « Supprimer mon compte » et l'entrée d'un autre compte l'oublient tout de suite (`oublierLaMontre`).
- Rien ne change dans l'app Android : elle connaissait déjà l'ordre `oublier`.

- L'app rouverte en pleine séance n'arrête plus la montre. En s'ouvrant, la page vide une mémoire déjà vide ; si l'app Android avait parlé avant,
  elle recevait « arrêter » : la montre était coupée et les mesures pas encore rangées, perdues. La page n'arrête que la montre qu'elle a suivie.

Test : banc `pouls.js` (« la montre d'un autre compte s'oublie »).

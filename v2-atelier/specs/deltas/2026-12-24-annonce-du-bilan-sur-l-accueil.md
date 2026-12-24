# L'annonce d'un bilan est une carte de l'accueil

Complète : BILANS-V1.md

Maquette « Ranger les nouveautés », point 1, validée le 24/12/2026.

- **Le défaut** : « Ton année 2026 est prête. » flottait au-dessus des onglets de tous les écrans, et au-dessus du repos pendant une séance, où
  elle couvrait les séries et les boutons.
- **La place** : une carte de S'entraîner, sous la séance du jour, à la place de « Le coach te dit » (`rendreCoachDeLAccueil`). Jamais en séance,
  jamais sur un autre écran. Passent devant : la question d'une reprise, les figures, « Noté… Annuler », « Nouveau niveau ». La piste et les
  équilibres attendent. Remplace « l'annonce se pose au-dessus des onglets » (M55).
- **Vue = répondue** : la période est notée (profil et appareil) quand la personne touche « Voir » ou « Plus tard », ou ouvre ce bilan d'ailleurs ;
  plus à l'affichage. Sans réponse, elle revient à l'ouverture suivante, dans sa fenêtre (janvier pour l'année, les 7 premiers jours pour le mois).
- **Une carte à la fois** : une fois répondue, la place reste vide jusqu'à l'ouverture suivante ou au lendemain.
- « Voir » n'est pas un bouton plein : « Démarrer » reste le seul de l'écran. Pas de liseré ambre, ce n'est pas le coach qui parle.
- Ne changent pas : quand on annonce, une fois par personne et par période, l'année avant le mois (noté vu avec elle), l'attente du profil (5 s).

Tests : `tests/unit/v2-bilans-annonces.test.js`.

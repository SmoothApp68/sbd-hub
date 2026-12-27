# Le gainage qui progresse, et des reps qui disent ce qu'elles ouvrent

Complète : MOTEUR-PROGRESSION-V2.md (§9.17, §9.17 bis, §9.26) ; ECRAN-SAISIE-V1.md

Demandé par Aurélien le 26/12/2026 ; maquettes validées le même jour (la ligne des reps, puis « Oui, comme ça » pour coudes en avant). Recherche, sources et objections : `recherche/poids-du-corps/que-viser-26-12/` (REGLE-v3.md, ECHELLE-PLANCHE.md).

## Le défaut
- Au poids du corps, « 9 reps ou plus » ne disait pas à quoi servent ces reps.
- Le gainage n'avait ni consigne ni suite : « le coach ne le suit pas ».

## Les reps
Sous le nombre : « À 12 reps à ta première série, deux séances de suite, je te propose plus dur. » (Franc : une séance.) Dite seulement si une suite existe encore : ni « non » déjà répondu, ni version plus dure faite il y a peu (`Moteur.marcheFaiteIlYAPeu`, la même lecture que la carte). Sinon : « La dernière fois : … ». Les bornes du 23/12 ne changent pas.

## Les tenues de force
Une échelle dont toutes les marches sont en secondes ET de nature « force » (`Modele.estUneTenueDeForce`). Ce n'est pas une figure : ni tenue max, ni part du max. Une seule source, `v2/js/tenues.js` (`THTenues`), appelée par le plan.
- **Sous le seuil** (30 s) : le premier multiple de 5 s au-dessus de la moyenne tenue, seuil au plus.
- **Seuil tenu sur toutes les séries** : les durées de la dernière fois, « ou plus ». Jamais une demande qui monte sans fin.
- **Première fois** : la durée de la routine ; 10 s si la version d'en dessous est déjà faite, ou pour un essai.
- **Après plus de 28 jours** : la plus courte des dernières tenues, au multiple de 5 s du dessous, seuil au plus.
- **La carte « plus dur »** : deux séances de suite (Franc : une), à 28 jours d'écart au plus, chacune avec au moins deux séries et toutes au seuil. Le nombre de séries prévu aujourd'hui ne juge pas une séance passée : « + Série » n'efface rien. Elle montre l'image, le repère qui change et la fiche.
- **L'essai** : la même place que « Essayer la marche ». Première tenue sous 10 s : « Avance les coudes de moitié », avec « Revenir au Gainage » (une fois ; rien ne revient en arrière tout seul). À la fin, au moins deux tenues de 10 s ou plus : « Je le mets à la place… ? », sur une routine de la personne.
- **D'office** : jamais à 65 ans et plus ; débutant et but Forme, seulement depuis la version facile vers le gainage. La page de l'exercice montre l'échelle entière à tous.
- **Silences** : ceux des figures (entretien, exercice sans coach, correction d'une séance), et la semaine allégée.

## Ce qui est une convention
30 s, 10 s, 5 s et « deux séances » viennent des coachs. Aucune étude trouvée ne compare une planche plus longue à une planche plus dure sur des mois : l'app dit « un repère de coachs, pas une règle prouvée ». Mesuré, chez 19 hommes entraînés : l'avant du ventre travaille bien plus coudes en avant ; c'est une activité du muscle, pas du muscle gagné.

## Limite connue
Sur le côté, une seule durée est notée par série : l'app ne sait pas quel côté a tenu.

## La base
Migration v2_201 (quatre fiches, sept marches). **Après** la mise en ligne de ce code : l'app d'avant lirait l'échelle comme une échelle de figures. Avant elle, ce code ne change rien au gainage.

Tests : `v2-tenues.test.js`, `v2-poids-du-corps-bornes.test.js` ; mutations : `mutations-la-planche.json` ; invariant I325.

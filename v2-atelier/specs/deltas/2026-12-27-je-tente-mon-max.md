# « Je tente mon max »

Complète : MOTEUR-PROGRESSION-V2.md (§9.32, la semaine de mesure) et ECRAN-SAISIE-V1.md.

Maquette validée par Aurélien le 26/12/2026 : un jour ordinaire, la personne dit la charge qu'elle vise ; le coach donne la montée, les repos et l'essai suivant.

## La règle

- Une ligne « Je tente mon max » dans le « ⋯ » d'une des quatre barres (ou d'un frère à la barre). Le plan dit si elle existe (`x.tenteMax`) : pas de ligne en reprise longue, sans séance récente
  de la barre, en Modification, sous « Sans coach cette fois », en semaine de mesure ni dans un superset.
- UNE sortie, `Seance.quitterLaTentative` : « Revenir à mes séries prévues », changer d'exercice, essayer une marche, « Sans coach cette fois » et grouper en superset la passent. Les lignes du test pas
  faites partent, les séries prévues reviennent.
- **La même mesure que la semaine de mesure** (`testDeLaBarre`, `Moteur.testMontee`, `testEssai`), partie de la charge que la personne vise et non du max estimé. Trois différences : la barre vide ouvre
  la montée au squat et au couché ; une étape qu'une chauffe déjà faite atteint à 90 % ne se refait pas (convention) ; aucun essai ne dépasse la charge visée.
- Trois essais au plus. Fin : la charge visée est faite, un essai est raté, le premier ne laisse rien, ou « Je m'arrête là ». L'essai suivant se pose dès que la réserve est notée.
- Une charge visée au-dessus de la force du moment se confirme une fois, elle ne se refuse pas.
- Débutant, 65 ans et plus, but Forme (`Moteur.testModeParDefaut`) : une série de mesure d'abord ; « Plutôt viser mon max » reste possible.
- Les séries prévues et pas faites se rangent À CÔTÉ de l'exercice (`mises_de_cote`), telles quelles : ni « série suivante », ni compte ne les voit, « Revenir à mes séries prévues » les rend.
  La routine ne change pas.
- Après le max : au plus une série de moins que prévu, en séries plus légères (`recul`), à la charge que `Moteur.reculSurLeMaxDuJour` lit sur l'essai réussi. Un jour de max ne change pas la charge de
  travail de la fois d'après. **Une série de mesure non plus**, semaine de mesure comprise : `groupesPourLaCharge` la lit comme un test pour la charge (elle reste dans les records, le volume et
  `forceDuMoment`). Avant, une série de mesure posée 7,5 à 10 kg plus haut par le coach devenait la charge de travail de la séance suivante, plusieurs crans d'un coup, et faisait taire le coach chez
  un débutant. Des coachs recalent toute la suite sur une telle série, mais par un pourcentage de la force mesurée ; l'app monte un cran à la fois sur les séries de travail (convention).
- Aucun pari : c'est la charge de la personne. Rien ne se range dans le profil, aucune colonne : trois gestes de séance (`max_tente` avec `kg`, `max_arrete`, `max_annule`), lus par
  `Seance.tentativeDeMax` seule.

## La cause corrigée au passage, pour la semaine de mesure aussi

Un essai posé par le coach était COUVERT par la consigne du jour (`couvertureSeance`) comme une série de travail. Il recevait « 3 à 5 reps », une réaction de série de travail et un pari que
l'essai ne pouvait pas tenir. Il ne l'est plus, comme une série plus légère depuis 193-1 : sa charge et sa seule rep sont les siennes (`essaiPose`), et sa question d'effort suit toujours.

- La montée d'une série de mesure s'arrête sous la charge de la série (elle montait à 87 % du max pour une série à 80 %).
- La visée de la série de mesure ne dépasse plus son plafond de reps (« 6 à 8 reps, 6 au plus » au soulevé).
- Une série de test ou plus légère à 0 rep porte la croix d'une série manquée (l'écran écrivait « null »).

## D'où ça vient

Coachs : des séries d'une seule rep à la fin de la montée, la dernière chauffe vers 85 à 95 %, 2 à 5 min de repos. Aucune étude trouvée qui compare des montées vers un max. Détail :
recherche « Revoir les chauffes » du 26/12/2026.

Tests : `tests/unit/v2-je-tente-mon-max.test.js`, `tests/banc/je-tente-mon-max.js`, mutations `tests/banc/mutations-je-tente-mon-max.json`.

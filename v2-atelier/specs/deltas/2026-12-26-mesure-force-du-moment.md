# La semaine de mesure part de la forme du moment

Complète : MOTEUR-PROGRESSION-V2.md (§9.32, §9.51.4)

## Le défaut
La montée, les essais, la série de mesure et le pari partaient de `unRM` : le meilleur calcul de TOUTE la vie. Personnes inventées :
- 180 kg × 5 il y a trois ans, 130 × 5 maintenant : premier essai à 192,5 kg, proposé d'office ;
- 165 × 6, puis 172,5 × 1 à fond : premier essai à 182,5 kg ;
- 100 × 5, puis 112,5 raté : l'échec ne comptait pas.

Un carnet importé suffit pour lancer la semaine de mesure le jour même : le vieux record est alors courant.

## La règle : `Moteur.forceDuMoment`, une seule fonction
1. **La fenêtre** : les 42 jours qui finissent à la DERNIÈRE séance de l'exercice, avant la semaine. Un retour de pause ne lit que le retour.
2. **La meilleure preuve de la fenêtre** : le calcul d'une série de 3 à 10 reps, ou une série de 1 ou 2 reps lue à sa réserve notée. Sans effort noté, ou à « 3 ou + », elle prouve seulement ce qui a été fait (réserve 0).
3. **Mesuré** : 1 ou 2 reps à fond, à une charge jamais tenue dans la fenêtre, remplacent les calculs d'avant. Seul un calcul meilleur que tous ceux d'avant rouvre la mesure. Refaire cette charge, ou une plus lourde, peut la monter, jamais la rouvrir.
4. **Plafonné** : 0 rep, essai compris, à une charge jamais tenue dans la fenêtre borne le nombre (le plus bas des ratés). Un raté ne parle que de ce jour-là (décision du 20/12 : un échec n'est pas « trop lourd ») : refaire aussi bien qu'avant, un autre jour, le lève ; faire mieux aussi (le jour même, seulement s'il y avait une séance avant). La charge ratée enfin tenue donne le nombre. Tant que le raté borne, la mesure se fait d'office en « Série au max », jamais en tentative, et l'écran dit « Tu as raté 112,5 kg récemment ».
5. **Rien de lisible dans la fenêtre : pas d'essai** sur cette barre (`sans_max`, existant).

Résultats : 192,5 devient 140 ; 182,5 devient 157,5 ; le max du troisième cas est borné à 112,5.

## Ce qui est remplacé
- La décision du 19/11/2026 « le max d'une barre testable reste `unRM`, sans décote ».
- I172 pour la semaine de mesure : une série de 1 ou 2 reps y compte désormais. I172 reste vrai pour les chauffes, qui gardent `maxEstimesAvantLeTest`.
- La reprise longue (plus de 12 semaines sans la barre) écarte toujours la barre.

## Sources lues le 26/12/2026
- elitefts, « How do you pick your opener » : la première tentative part de la force du moment, pas des anciens records ; plus légère après un revers.
- PowerliftingTechnique, « How to pick attempts » : les charges au-dessus de 90 % des 2 à 6 dernières semaines, pas ce qui date de 3 ou 4 mois.
- FitnessVolt, « Attempt selection guide » : « not your training max from 8 weeks ago » ; environ 92 % du max du moment.
- Stronger by Science, « Detraining » (Bosquet 2013) : la force bouge peu jusqu'à 28 jours d'arrêt, la perte s'accélère ensuite.

Aucune étude ne donne la durée exacte : 42 jours est la borne haute des coachs, une convention.

## Limites connues, gardées
- Un raté dû à la fatigue, à la toute dernière séance, borne quand même, parfois de beaucoup : 100 × 10 puis 102,5 raté donne 102,5 au lieu de 133. La série de mesure le corrige en partie (jusqu'à 10 reps), et une séance ordinaire refaite le lève.
- Après une longue pause sans retour (moins de 12 semaines), la fenêtre lit la force d'avant la pause : c'est la règle de reprise, pas celle-ci, qui décide.
- La fiche garde le record de toute la vie ; la séance de mesure dit « Ton max estimé du moment ». Deux nombres, deux noms.
- Une faute de frappe × 10 sur une série courte devient le max, comme elle le faisait déjà sur une série de 5.
- Quelqu'un qui perd beaucoup de force en moins de six semaines garde la preuve d'avant, sauf s'il rate une charge plus lourde.

- Une mesure à fond qui ouvre la fenêtre, sans séance d'avant pour la comparer, cède au premier calcul plus haut (R184, cas D).
- Seul le raté le plus bas est retenu : 112,5 raté, 110 raté, puis 110 × 2 à fond donne 115,2 (100 × 5 donnait 116,7 avant les ratés).
- Une série de plus de 10 reps ne compte ni comme preuve ni comme charge tenue.

## Essayé et abandonné
« La série de 1 ou 2 reps passe toujours devant le calcul » : un double de vitesse à 100 kg effaçait 140 × 5 (premier contradicteur, 26/12). « Une limite borne tout ce qui la précède » : une séance ordinaire refaite après 172,5 × 1 à fond rendait 182,5 kg au premier essai (second contradicteur).

Test : `tests/unit/v2-mesure-force-du-moment.test.js`.

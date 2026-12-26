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
2. **Une série de 1 ou 2 reps passe devant le calcul** fait sur 3 à 10 reps, parce qu'elle est plus proche du max. Elle se lit à sa réserve (`maxDuJour`). « 3 ou + » ne dit rien. Sans effort noté, elle compte seulement si elle est la plus lourde de la fenêtre (sinon c'est une montée), avec 1 en réserve (la convention des reculs). Elle ne tient plus dès qu'une série du même jour ou d'après fait plus de reps à cette charge ou au-dessus.
3. **Une charge ratée borne le max**, si elle est plus lourde que tout ce qui est tenu dans la fenêtre. Un raté à une charge déjà tenue est de la fatigue, pas un max.
4. **Rien de lisible dans la fenêtre : pas d'essai** sur cette barre (`sans_max`, existant).

Résultats : 192,5 devient 140 ; 182,5 devient 157,5 ; le max du troisième cas est borné à 112,5.

## Ce qui est remplacé
- La décision du 19/11/2026 « le max d'une barre testable reste `unRM`, sans décote ».
- I172 pour la semaine de mesure : une série de 1 ou 2 reps la règle désormais. I172 reste vrai pour les chauffes, qui gardent `maxEstimesAvantLeTest`.
- La reprise longue (plus de 12 semaines sans la barre) écarte toujours la barre.

## Sources lues le 26/12/2026
- elitefts, « How do you pick your opener » : la première tentative part de la force du moment, pas des anciens records ; plus légère après un revers.
- PowerliftingTechnique, « How to pick attempts » : les charges au-dessus de 90 % des 2 à 6 dernières semaines, pas ce qui date de 3 ou 4 mois.
- FitnessVolt, « Attempt selection guide » : « not your training max from 8 weeks ago » ; environ 92 % du max du moment.
- Stronger by Science, « Detraining » (Bosquet 2013) : la force bouge peu jusqu'à 28 jours d'arrêt, la perte s'accélère ensuite.

Aucune étude ne donne la durée exacte : 42 jours est la borne haute des coachs, une convention. La réserve supposée (1) est une convention aussi.

Test : `tests/unit/v2-mesure-force-du-moment.test.js`.

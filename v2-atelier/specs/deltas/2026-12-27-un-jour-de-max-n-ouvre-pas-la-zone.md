# Un jour de max ne dit pas que la zone est déjà travaillée

Complète : MOTEUR-PROGRESSION-V2.md (§9.29, la zone du plan) et 2026-12-27-je-tente-mon-max.md.

## Ce qui n'allait pas

Une routine demande 9 à 12 reps à un exercice travaillé jusque-là à 6 reps. Le jour où la personne fait un max sur cette ligne, la séance reçoit la zone « Hypertrophie ». La fois d'après, le coach
voyait une séance dans la zone, n'y trouvait aucune série de travail, et disait « 112,5 kg × 6 : trop lourd. Je cherche ta charge », alors que la personne venait de faire 130 kg × 6.
Sans le max, il disait « Nouvelle zone : 100 kg × 9 ». Le défaut est plus ancien que « Je tente mon max » : un test de la semaine de mesure le faisait aussi.

## La règle

`sousHistoireDeZone` : une séance où l'exercice n'a rien d'autre que des chauffes, des essais (`test`) et des séries plus légères (`recul`) n'est qu'une présence dans la zone, pour le rythme
(`presenceSeule`, comme une décharge rangée par ses reps depuis le 09/12/2026). Seule, elle ne ferme pas l'historique complet : un jour de max ne change pas la consigne de la fois d'après.

Une recherche de charge ou une série à 0 rep ont mesuré quelque chose : elles comptent, comme avant. Essayé et écarté : « seule une séance qui vote compte » ; environ 300 réponses changeaient sur
41 939 passés inventés, dont des recherches qui ne comptaient plus dans leur zone (contraire à 2026-12-27-une-recherche-parle-dans-sa-zone.md).

Ancien et nouveau calcul sur 91 293 questions figées, sans jour de max : 0 écart.

Test : `tests/unit/v2-jour-de-max-et-zone.test.js` ; mutations `max-ouvre-la-zone` et `zone-jamais-travaillee` (`tests/banc/mutations-je-tente-mon-max.json`).

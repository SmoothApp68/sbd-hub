# Une pause n'efface pas une charge ratée

Complète : MOTEUR-PROGRESSION-V2.md §9.9, §9.39 (« B — une séance entière à zéro rep », point 2)

**Le défaut.** La reprise passait toujours avant le zéro. Dernières séances : 80 × 8, puis 80 × 0, 75 × 0, 70 × 0. Quatre jours après, le coach demandait 67,5 kg. Trois semaines après, 80 kg × 8.

**La règle.** `consigneApresUnZero` compare la charge de la reprise à celle restée à 0 rep dans la dernière séance :

| La reprise demande | Le coach dit |
|---|---|
| moins que la charge ratée | la reprise, inchangée (une longue pause, un « On repart en douceur ? » accepté, un raté au-dessus de la charge de travail) |
| la charge ratée ou plus | la baisse du zéro, comme sans pause : « 70 kg × 0 : pas encore. Je baisse à 67,5 kg. », sans rep de plus |

Une seule des deux, jamais l'une sur l'autre. Après une pause, ce n'est pas un « jour sans » : aucun retour à la charge d'avant n'est promis pour la séance suivante, la progression repart de ce qui est fait.

Les décisions du 12/12 (même charge jusqu'à 12 semaines, puis un cran de moins au plus) valent pour une charge TENUE avant la pause ; elles ne changent pas. Aucun invariant de plus.

Tests : `tests/unit/v2-pause-apres-un-zero.test.js`, `tests/unit/v2-jour-sans.test.js`.

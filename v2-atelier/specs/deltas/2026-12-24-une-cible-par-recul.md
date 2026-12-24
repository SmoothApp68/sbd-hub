# Une cible pour chaque série plus légère

Complète : MOTEUR-PROGRESSION-V2.md (§9.28, I78, I82) et `2026-12-24-reculs-de-reps-differentes.md`.

Une routine peut écrire 8 puis 20 reps sur les séries plus légères. Trois choses restaient lues comme si elles avaient toutes les mêmes reps.

| Avant | Maintenant |
|---|---|
| Une séance passée avait UNE cible, celle de la première série : 67,5 kg × 17 à fond, pour 20, passait pour réussi (17 au-dessus de 8) et était redemandé sans fin | Chaque série a la cible de son rang dans la routine (`cibles`, lue par `lectureDeReculs` → `vise`). Une série de plus que la routine suit la dernière |
| Toutes les mesures du jour se mêlaient, la plus faible décidait : 75 × 12 et 50 × 20 donnaient 55 kg pour 12 reps | La mesure aux reps les plus proches de celles d'aujourd'hui (`repereDeSerieLongue`) : 12 se lit sur le 12, 20 sur le 20 |
| L'écart et la correction jugeaient toute la séance sur sa première cible et son dernier recul : 10 puis 15, un 15 raté faisait descendre le 10 | La séance passée se lit aux reps de la série demandée (`seanceAuxReps`) : l'écart et la correction n'y voient que les séries aux reps les plus proches |
| Deux mesures qui se contredisent pouvaient demander plus lourd pour plus de reps | Du moins de reps au plus, la charge d'une série est le plafond de la suivante (`plafond`), et le « Pourquoi » le dit |

La prudence tranche : quand deux mesures se contredisent, c'est la plus légère. Si elle est trop légère, l'effort noté la fait remonter à la séance suivante.

Un seul repère par séance, et la cible vient de la routine d'aujourd'hui (comme avant) : si la routine a changé depuis, c'est une approximation.

Vérifié par `tests/unit/v2-series-longues.test.js` et `tests/banc/mutations-une-cible-par-recul.json`.

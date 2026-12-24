# La phrase de fin d'exercice ne dit que ce qui a été fait

Complète : MOTEUR-PROGRESSION-V2.md (§9.44, I163).

Recompté sur 120 vies simulées. Aucune charge conseillée ne change, seulement les mots.

| Séance du jour | Avant | Maintenant |
|---|---|---|
| 20 kg × 10, 10 puis le test à 22,5 kg × 0 (ou 2, ou 7) | Le test à 22,5 kg n'a pas été fait | Aujourd'hui : 20 kg × 10, 10, 22,5 kg × 0 |
| 25 kg × 8, 27,5 kg × 7, 7 | ta nouvelle charge tient sur toutes tes séries | ta nouvelle charge tient sur 2 séries |
| 5 kg × 0, 0 | ta nouvelle charge tient sur 2 séries | Aujourd'hui : 5 kg × 0, 0 |
| 80 kg × 5, 6, 0 pour une cible de 5 | Cible faite (« tolérée ») | Aujourd'hui : 80 kg × 5, 6, 0 |
| 80 kg × 3, quand la seule série demandée était le test à 82,5 kg × 3 | Pas encore : 80 kg × 3 pour une cible de 5 | Aujourd'hui : 80 kg × 3 |

Causes : `cibleFaite` nommait le test « pas fait » sans chercher sa charge dans les séries du jour ; `extensionDe` ne lisait que les séries qui
votent (la série plus légère n'en est pas une) et comptait les séries à 0 rep. Les deux lisent maintenant les séries de travail faites du plan.

Test : `tests/unit/v2-fin-d-exercice-vraie.test.js`.

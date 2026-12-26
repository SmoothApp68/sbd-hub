# La barre de l'année : celle qui a le plus progressé

Complète : BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

**Le fait** (26/12/2026) : le disque de fin montrait un squat monté de 5 kg, alors que le soulevé de la même personne avait pris 12,5 kg. La règle prenait la première barre qui avait
progressé dans l'ordre des plus travaillées : deux séances de plus suffisaient. **Décision d'Aurélien** (26/12/2026) : la barre qui a le plus progressé dans l'année, sauf une priorité
choisie qui a monté.

**La règle** (`bilan.charge`, `bilans.js`), lue par le film, l'écran de la charge et la plaque :

1. Une priorité de la personne qui a dépassé sa charge d'avant l'année.
2. Sinon, parmi les barres des gros mouvements qui ont progressé, le plus grand gain en PART de la charge d'avant. Il faut 10 séries de travail avant l'année et 10 pendant.
3. Sinon, le premier exercice qui a progressé dans l'ordre de la période, comme avant (machine, poids du corps, barre à peine essayée avant).

**Pourquoi la part et pas les kilos** : en kilos, les jambes et le dos gagnent presque toujours. En part, un curl passé de 20 à 30 kg gagnerait toujours : d'où les gros mouvements seulement
(`Moteur.estIsolation`). C'est une convention : aucune source ne dit comment comparer deux barres.

**Sans charge d'avant l'année** : aucun gain à dire, la barre ne se choisit pas. « Ce qui a le plus avancé » saute toujours l'exercice choisi ici : le film ne montre pas deux fois la même barre.

Test : `tests/unit/v2-bilan-annee-ordre.test.js`.

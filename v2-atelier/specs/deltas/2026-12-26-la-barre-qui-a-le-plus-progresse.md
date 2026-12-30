# La barre de l'année : celle qui a le plus progressé

Complète : BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

**Le fait** (26/12/2026) : le disque de fin montrait un squat monté de 5 kg, alors que le soulevé de la même personne avait pris 12,5 kg. La règle prenait la première barre qui avait
progressé dans l'ordre des plus travaillées : deux séances de plus suffisaient. **Décision d'Aurélien** (26/12/2026) : la barre qui a le plus progressé dans l'année, sauf une priorité
choisie qui a monté.

**La règle** (`bilan.charge`, `bilans.js`), lue par le film, l'écran de la charge et la plaque :

1. Une priorité de la personne qui a dépassé sa charge d'avant l'année.
2. Sinon, parmi les barres des gros mouvements, le plus grand gain en PART de la charge d'avant : celui que l'écran montre. Il ne compte jamais plus que le progrès à reps égales
   (`gainsDe`, la seule mesure du progrès dans l'app : 5 séances de chaque côté, vraies séries), et sans progrès à reps égales la barre ne se choisit pas : un premier essai lourd n'est pas
   un progrès. Le progrès à reps égales seul ne suffit pas : l'écran dirait « 140 à 142,5 kg » alors que le squat est passé de 190 à 210.
3. Sinon, le premier exercice qui a progressé dans l'ordre de la période, comme avant (machine, poids du corps, barre à peine essayée avant).

**Pourquoi la part et pas les kilos** : en kilos, les jambes et le dos gagnent presque toujours. En part, un curl passé de 20 à 30 kg gagnerait toujours : d'où les gros mouvements seulement
(`Moteur.estIsolation`). C'est une convention : aucune source ne dit comment comparer deux barres.

**Sans charge d'avant l'année** : aucun gain à dire, la barre ne se choisit pas. « Ce qui a le plus avancé » saute toujours l'exercice choisi ici : le film ne montre pas deux fois la même barre.

Test : `tests/unit/v2-bilan-annee-ordre.test.js`.

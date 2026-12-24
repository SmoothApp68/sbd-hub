# Le film du Winter Arc

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-le-film-finit-sur-sa-fin.md

Demande d'Aurélien du 24/12/2026 : le Winter Arc au niveau du film de l'année, pour tout le monde, « rien en dur ». Film fermé (`FILM_DU_WINTER_ARC_OUVERT: false`) jusqu'à son feu vert.

**L'idée.** Le matériel a passé l'hiver dehors, sous la neige. Ce qui est gagné arrive brûlant (plus lourd) ou fait sauter le givre (plus de reps). Le jour se lève sur le 1er janvier.

| Ce que la personne a fait depuis le départ | Ce qu'elle voit |
|---|---|
| Un à quatre mouvements ont avancé | Une scène par mouvement, puis l'aube, la liste et sa phrase |
| Rien n'a avancé, ou rien à comparer | Sa plus lourde série depuis le départ (au poids du corps, la plus longue), sans comparaison, et le soleil |
| Aucune série depuis | Pas de film. La carte reste |

**« A avancé »** (corrige un défaut en ligne : toute charge plus haute comptait, 57,5 kg × 8 → 62,5 kg × 3 compris). UNE fonction, `faits.meilleurQueLeDepart`, lue par la carte, l'écran
de l'année et le film : la même charge pour plus de reps, ou plus lourd sans que la valeur de la série baisse (`Modele.valeurDeSerie`, l'estimation des médailles). Un lest se compare corps
compris, au poids de corps du départ ; sans pesée, ou quand le départ dépasse 20 reps (l'estimation n'en compte pas plus), il faut autant de reps. Au poids du corps, plus de reps, parmi les séries sans lest. L'arrivée est la meilleure de ces séries, pas la plus lourde.

**Le matériel.** `faits.salleDeLaScene` (barre, disques, pas de la pile, paire d'haltères) et `Modele.placeDuGeste` (sol, au-dessus de la tête, banc, épaules, barre de traction, barres
parallèles, tapis), lus au catalogue, jamais par un nom d'exercice. Sans dessin à lui (un disque tenu, une pile de plus de 28 plaques) : ses kilos en disques, posés sur un tapis.

**Où.** Un bouton dans la carte du Winter Arc, à partir du 1er janvier et tant que la carte vit. Le même lecteur, le même partage que le film de l'année (`Annee.ouvrirLeWinterArc`). Sans 3D
ou trop lent : il se ferme, la carte le dit et garde le résultat. Essai avant l'ouverture : `?film=essai&garde=1` (avant le 1er janvier, le bouton demande `garde=1`).

Tests : `tests/unit/v2-film-du-winter-arc.test.js`, `v2-winter-arc.test.js`, banc `tests/banc/film-annee.js` (huit personnes inventées, `fixtures/winter-personnes.js`).

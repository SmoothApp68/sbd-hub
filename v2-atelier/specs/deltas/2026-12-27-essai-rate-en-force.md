# Un essai raté, là où la charge passe avant les reps

Complète : MOTEUR-PROGRESSION-V2.md (§9.7). Remplace, **pour ces lignes seulement**, « si même un cran échoue, la zone s'étire » (19/09/2026). Partout ailleurs, la règle du 19/09 reste.

## La règle

Lignes concernées : celles où `chargeAvantLesRepsDe` est vrai (la fiche de spécialité le dit, dans la zone Force de la ligne). Une seule lecture, jamais un nom de but.

Tu réussis 100 kg × 5, tu rates 102,5 kg.

| | Avant | Maintenant |
|---|---|---|
| La fois d'après | 100 kg × 6, puis × 7, × 8 | 100 kg × 5 |
| 102,5 kg revient | quand les reps perdues sont regagnées à 100 kg | quand il reste de la marge à la dernière série |

- **La marge** = ce que le cran coûte en reps au-delà de la zone, plus 1 au premier essai raté, plus 2 ensuite, 3 au plus. Elle n'est donc jamais nulle.
- Elle se montre à une séance **d'après** l'essai : jamais deux essais deux séances de suite.
- **Sans effort noté** : deux séances réussies en entier (toutes les séries au haut de la zone, à la même charge).
- **Effort noté avec une réserve plus petite que la marge** : quatre séances réussies en entier.
- **Dernière série à fond** : pas d'essai, et la phrase ne promet que la marge (une série à fond ne fait rien monter, §17.4).
- **Un gros cran** garde sa carte des leviers après deux essais ratés. **Un seul essai** (65 ans et plus, « Me ménager ») : inchangé (§9.7 bis).

Porté par `chargeDabord` dans `Moteur.consignePour` ; les faits sont dans `fondement.chargeDabord` (`marge`, `seances`, `reussies`, `tenue`).

## Pourquoi

Quelqu'un qui s'entraîne pour la force travaille à 5 reps parce que la charge est le but. Lui en demander 8 change son programme sans le lui dire. *Coachs* (Starting Strength, StrongLifts, Barbell Logic, Barbell
Medicine, Stronger by Science) : on garde les reps, on répète la charge, et on ne remonte que lorsqu'elle est redevenue tenable. Aucun essai ne compare ces deux façons de faire. Les nombres (1, 2, 3 reps ; 2 et 4
séances) sont des conventions.

Un contradicteur a demandé que la marge ne soit jamais nulle : sans elle, le même cran se ratait deux fois ou plus bien plus souvent.

Tests : `tests/unit/v2-essai-rate-en-force.test.js`. Mutations : `tests/banc/mutations-essai-rate-en-force.json`.

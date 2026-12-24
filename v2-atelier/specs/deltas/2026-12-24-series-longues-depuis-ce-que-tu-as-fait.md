# Les séries longues partent de ce que tu as fait

Complète : MOTEUR-PROGRESSION-V2.md (§9.28, I82)

24/12/2026. Après 100 kg × 5, une série plus légère de 20 reps était demandée à 90 kg, à quelqu'un qui en fait 60. « Séries plus légères » en Mix écrit des séries de 12 : elles étaient touchées aussi
(119 vies simulées : 7 personnes sur les 11 qui font des reculs ; souvent 7 à 9 reps faites pour 12 demandées, et la même charge redemandée la fois d'après).

## La cause

La table des reps s'arrête à 12, réserve comprise. Un recul de plus de 10 reps en sortait : le coach retombait sur l'écart de 10 % sous la grosse série, une règle faite pour des reculs aux MÊMES reps.
Et il ne lisait plus rien : l'écart appris ne lit que des reculs aux mêmes reps, la correction que des charges de la table. En ligne depuis les reculs à plus de reps (31/10/2026).

## La règle

1. **D'abord ce qui a été fait** (`Moteur.repereDeSerieLongue`) : les séances avec une série longue APRÈS une grosse série : ses reculs marqués, sinon
   les séries longues dont les reps sont les plus proches de la visée. Une montée (20 kg × 15 avant 100 kg × 5) ou une finition (30 kg × 30 après 60 kg × 20) n'en est pas une. La série la plus
   faible du jour fait foi, pour que toutes tiennent. La charge suit la grosse série du jour et garde 2 reps.
   - Effort non noté : cible tenue, on suppose 2 en réserve (la même charge revient) ; cible manquée, 0. Des reps faites bien au-dessus de la cible sont
     un fait : elles font monter.
   - L'app demande l'effort sur la dernière série : une série d'avant, à la même charge et sans note, en avait au moins autant.
   - Une cible tenue sans savoir ce qu'il restait dit « au moins » : on garde la meilleure des 4 dernières séances, jusqu'à une mesure exacte (cible manquée, ou effort noté à 2 au plus). Une charge tapée
     de travers restait sinon demandée pendant des mois. Une « grosse série » à plus de reps que la série longue (30 kg × 88, tapé pour 8, vie 1025) n'en est pas une.
   - Grosse série ou séries longues restées à 0 rep : la séance ne dit pas de combien, on lit celle d'avant.
   - À reps égales ou plus hautes, jamais plus de 10 % de plus que cette fois-là, ou un cran.
2. **Sinon, un départ** (`Moteur.pctDuMaxEnSerieLongue`) : la table continue avec la pente d'Epley. 100 kg × 5 donne environ 67,5 kg pour 20 reps. Le « Pourquoi » dit que ce chiffre change
   beaucoup d'une personne à l'autre et que dès qu'une série longue est faite, c'est elle qui compte.
3. La mesure en séance (un recul fait sous ce qui était prévu) vaut aussi pour les séries longues.
4. Jusqu'à 10 reps, rien ne change. I82 relit le repère ; la porte `reculsGardes` ne refuse plus une série longue non marquée ; si le plafond de la
   charnière (8 reps) ramène grosse série et séries longues aux mêmes reps, `Generateur.habiller` en fait des séries égales.

## Sur quoi ça repose

- Études : Nuzzo 2024 (269 études, 7 289 personnes) : à 60 % du max, 19,5 reps en moyenne, à 4,4 près ; l'écart entre personnes grandit quand la charge baisse. Richens 2014 : à 70 %, de 18 à 40 reps
  selon le profil. Une table seule ne peut donc pas donner la charge d'une personne.
- Coachs : Greg Nuckols (Stronger By Science) conseille de partir d'une série faite par la personne, puis de suivre la pente de Nuzzo pour les autres reps. C'est la règle 1.
- Conventions à nous : la pente d'Epley au bout de la table (à 1 % des courbes de Nuzzo), la série la plus faible du jour, les réserves supposées.

Test : `tests/unit/v2-series-longues.test.js`. Mutations : `tests/banc/mutations-series-longues.json`.

## Mesuré

Sept vies simulées, mêmes graines : séries longues ratées de 3 reps ou plus, 261 sur 496 avant ; après, voir la PR.

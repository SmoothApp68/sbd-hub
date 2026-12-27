# Chauffes : une plus lourde, une au second exercice, et ce que tu fais d'habitude

Complète : MOTEUR-PROGRESSION-V2.md §9.15 · §9.41. Remplace, dans `2026-12-23-une-chauffe-hors-barre.md`, la part de 70 % ; et, au §9.41, la règle 6
(« 2 séances », « 2 Non merci : 4 semaines »).

**À quoi ça sert.** Arriver à la première série de travail prêt, sans séries de trop, et ne plus avoir à redire au coach ce qu'on fait à chaque fois.

## 1. La chauffe unique, hors barre, à 9 reps et plus (oui d'Aurélien, 26/12/2026)
75 % de la charge du jour au cran le plus proche, 80 % au plus, × 5 (avant : 70 % au plus, au cran du dessous, × 3). Presse 200 kg × 10 : 150 × 5. Aucun cran entre
60 et 80 % : la marche d'avant. Une ligne de chauffe écrite dans une routine prend la même charge ; ses reps écrites restent. Une isolation ne change pas.

## 2. Le second exercice lourd du même muscle (oui d'Aurélien, 26/12/2026)
Hors barre, 8 reps et moins, pas une isolation, au-dessus de 60 % du max estimé, un muscle qui a déjà travaillé : UNE chauffe, vers 65 % × 5 (avant : rien). C'est
la chauffe de « + Chauffe ». « J'ai peu de temps » et « C'est mon maximum » : aucune, sauf demande ou habitude.

## 3. L'habitude : 4 fois d'affilée (décision d'Aurélien : « 4-5 fois d'affilée »)

| La personne | Le coach |
|---|---|
| en ajoute une 4 séances d'affilée | la pose d'office, avec « Annuler », même là où il n'en proposait pas |
| l'enlève ou la refuse 4 séances d'affilée | ne la propose plus, le dit une fois avec « Annuler » ; « + Chauffe » reste |
| fait l'inverse 4 fois d'affilée | change d'avis ; une ou deux fois ne changent rien |

- **Par exercice et par place** : premier sur ce muscle, ou muscle déjà travaillé. La place s'écrit dans le geste, le jour même ; elle n'est jamais recalculée.
- **Seuls des gestes clairs comptent**, un par séance : « Ajouter », « + Chauffe » ; « Non merci », « Annuler » d'une chauffe posée par le coach, sa dernière ligne
  supprimée. Une ligne laissée vide ne dit rien. Un jour écourté, allégé, de reprise ou de mesure est `neutre`. Une chauffe d'office laissée et faite coupe une suite de refus.
- **« Me la reproposer »** (au « Pourquoi ? ») lève le silence tout de suite.
- **Où c'est gardé** : dans les gestes de la séance (`sessions.gestes`), plus sur l'appareil. Aucune colonne, aucune migration. Une séance abandonnée ne compte pas.
- **Au passage** : qui avait déjà ses chauffes d'office (deux ajouts, l'ancienne règle) les garde (`acquis`). Un silence de 4 semaines déjà promis va à son terme.
- **Un seul compte** : `Moteur.habitudeDesGestes(marques)`. Un autre sujet (mobilité, cartes refusées) apporte ses marques et relit cette fonction, jamais une copie.

## 4. La chauffe écrite dans une routine (décision d'Aurélien, 26/12/2026 : « c'est à la fin de la routine, on demande si on met à jour ou pas »)
Le coach n'y touche jamais seul. Supprimée aujourd'hui et dans 3 des 4 dernières séances de cette routine (`Equilibres.chauffesEnleveesDeLaRoutine`, la fenêtre des
autres gestes de la routine), elle devient un écart de la question de fin de séance : « Presse : sans chauffe », « Garder la routine » ou « Reporter sur la routine ».
Aucune carte, aucun moment de plus. « Reporter » pour une autre raison ne l'enlève pas.

## 5. Comment les faire
Au « Pourquoi ? », section « La chauffe », sur les trois barres : « Descends en contrôlant, remonte franchement. » (couché, squat), « Garde la barre contre toi, monte
franchement. » (soulevé). Jamais un tempo compté : aucun essai ne montre qu'il change quelque chose ici.

## Ce qui est prouvé, ce qui ne l'est pas
La chauffe unique à 75 % vient d'un seul essai (Enes 2025, 29 pratiquants entraînés, presse et couché guidé) ; haltères, poulie et débutants : convention. Le second
exercice : pratique de coachs, aucun essai direct. Le 4 est le choix d'Aurélien ; dans nos séances, 4 fois suivies prédisent la suivante un peu mieux que 2.

**Invariants.** I326 : sur un muscle déjà travaillé, la proposition est UNE chauffe vers 65 % et ne se propose qu'à 8 reps et moins (sauf habitude ou demande). I125,
I128, I130, I141, I245 et I248 lisent les nouvelles règles (80 % au plus pour la chauffe unique ; rien proposé à qui l'enlève d'habitude).

Tests : `tests/unit/v2-chauffes-habitudes.test.js`, `v2-une-chauffe-hors-barre.test.js`, `v2-chauffes-proposees-237.test.js` ; banc, section `chauffes-237`.

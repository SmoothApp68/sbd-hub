# Des séries plus légères de reps différentes, et deux charges le même jour

Complète : MOTEUR-PROGRESSION-V2.md (§9.28, I78, I82, I135) et `2026-12-24-series-longues-depuis-ce-que-tu-as-fait.md`.

**Le défaut.** Une routine écrite à la main peut porter 12 reps puis 20 reps en séries plus légères. Le plan ne calculait qu'UNE charge, celle du premier
recul à faire : 85 kg × 8, puis 75 kg × 12 et 75 kg × 20. La seconde ne se corrigeait qu'une fois la première validée. I135 le signalait sans le corriger.

**La règle.**

- Chaque recul à faire a la charge de SES reps, par le même calcul (`reculsDuPlan`, `o.viseDesReculs`). `x.reculs` reste celui du premier recul à faire.
- La mesure d'un recul déjà fait garde ses deux bornes (jamais plus lourd, jamais plus de 7,5 % de moins) à reps égales seulement : plus de reps descendent
  autant qu'il faut, moins de reps peuvent remonter (`visePrecedente`).
- Deux séries longues de charges différentes dans une séance passée (R67-4) : la plus faible des mesures exactes ; une mesure exacte avant un « au moins » ;
  entre deux « au moins », la plus haute. 60 × 20 sans note puis 40 × 20 « 3 ou plus » redemande 60, plus 40.

**Invariants.** I135 garde sa première moitié (`x.reculs.vise` = le premier recul non validé) et n'exige plus des reps égales. I78 refuse une ligne dont le
fantôme n'est pas la charge de ses reps, et plus de reps demandées plus lourd.

Test : `tests/unit/v2-series-longues.test.js`. Mutations : `tests/banc/mutations-reculs-reps-differentes.json`.

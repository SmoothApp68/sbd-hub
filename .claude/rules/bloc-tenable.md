---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-bloc-tenable.test.js"
  - "v2-atelier/specs/deltas/2026-12-27-bloc-tenable.md"
---

# Un bloc trop lourd ne se prend pas, pendant la recherche non plus

**Un bloc trop lourd ne se prend pas, pendant la recherche non plus** (27/12/2026, choix d'Aurélien, `v2-atelier/specs/deltas/2026-12-27-bloc-tenable.md`) : une seule question, « ce gros cran est-il tenable ? » (`grosCranTenable`), posée après la recherche ET pendant (`cranTenableAuCalage`) ; non : la même charge et des reps de plus (`bloc_loin`), la charge est dite trouvée, et la fois d'après l'essai d'un débutant (`calageContinu`) lit la même réponse. Une réponse sans bord (« 10 ou + », « 3 ou + », aucune) garde le saut. « Pourquoi ? » d'une charge cherchée est la phrase de la carte (`x.calage.libelles.pourquoi`). Test : `tests/unit/v2-bloc-tenable.test.js`.

---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-mesure-force-du-moment.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-mesure-force-du-moment.md"
---

# La semaine de mesure part de la forme du moment

**La force du moment** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-mesure-force-du-moment.md`) : UNE fonction, `Moteur.forceDuMoment`, règle la montée, les essais, la série de mesure et le pari (`faits.maxDuMomentAvantLeTest`, `faits.seriesDuMaxDuMoment`) : 42 jours finissant à la dernière séance de l'exercice, la meilleure preuve ; 1 ou 2 reps à fond mesurent (seul un meilleur calcul les rouvre), un raté plafonne jusqu'à aussi bien un autre jour. Tout nouvel écran qui propose un max (« Je tente mon max ») la lit ; jamais `unRM`, le record de toute la vie. Test : `tests/unit/v2-mesure-force-du-moment.test.js`.

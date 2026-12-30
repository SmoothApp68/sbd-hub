---
paths:
  - "v2/js/routines.js"
  - "v2/js/faits.js"
  - "tests/unit/v2-prochaine-seance.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-prochaine-seance-le-tour.md"
---

# La prochaine séance

(30/12/2026, `v2-atelier/specs/deltas/2026-12-30-prochaine-seance-le-tour.md`.) Une seule réponse, `laSeanceDuJour` (`app.js`) : le planning décalé, la question de la semaine, puis
`Routines.routineSuivante`, la première qui reste à faire dans le TOUR (chaque séance du dossier une fois). Jamais « celle qui suit la dernière ». Ce qui a pris sa place dans le tour se lit
par `faits.seancesTenues` (une séance à peine commencée n'en est pas). Aucune phrase ne nomme une séance laissée. Test : `tests/unit/v2-prochaine-seance.test.js`.

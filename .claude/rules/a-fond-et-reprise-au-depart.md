---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-a-fond-une-seance.test.js"
  - "tests/unit/v2-reprise-au-depart.test.js"
  - "v2-atelier/specs/deltas/2026-12-27-a-fond-une-seance.md"
  - "v2-atelier/specs/deltas/2026-12-27-reprise-avant-la-seance.md"
---

# « À fond » une séance, et la reprise avant la séance

**« À fond » ne retient la rep de plus qu'une séance** (27/12/2026, `v2-atelier/specs/deltas/2026-12-27-a-fond-une-seance.md`) : UNE fonction, `gardeAFond` (`moteur.js`) : jamais chez un débutant, toujours à 65 ans et plus et en « Me ménager », une séance pour les autres. Test : `tests/unit/v2-a-fond-une-seance.test.js`.

**La question de la reprise se pose avant la séance** (27/12/2026, `v2-atelier/specs/deltas/2026-12-27-reprise-avant-la-seance.md`) : tout départ de séance coachée passe par `avantDeCommencer(… apresLaReprise(…))` ; la même question que l'accueil, dans une feuille à elle (`rendreRepriseAuDepart`), jamais un « Oui » supposé. Test : `tests/unit/v2-reprise-au-depart.test.js`.

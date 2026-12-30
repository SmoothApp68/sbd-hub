---
paths:
  - "v2/js/etirements.js"
  - "tests/banc/etirements.js"
  - "tests/unit/v2-etirements.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-tu-t-etires.md"
---

# « Tu t'étires »

**Le coach ne propose que ce qu'il peut montrer** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-tu-t-etires.md`) : un étirement de plus = son image dans `v2/widget/`, sa ligne dans
`GUIDE` (le premier côté est celui de l'image) et sa place dans `ORDRE` (`v2/js/etirements.js`, pur). Zones, durées et consigne vivent dans `Moteur.MOBILITE_ZONES`, une seule table.
Le guide des deux côtés sert aussi au bloc de fin de séance. Jamais : récupération, courbatures, blessure, posture, score, record. Tests : `tests/unit/v2-etirements.test.js`, banc `etirements.js`.

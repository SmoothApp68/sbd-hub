---
paths:
  - "v2/js/accueil.js"
  - "tests/unit/v2-reponses-jamais-perdues.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-reponses-jamais-perdues.md"
---

# « Annuler » ne rend que sa réponse

(25/12/2026, `v2-atelier/specs/deltas/2026-12-25-reponses-jamais-perdues.md`.) Une carte neuve qui écrit dans `cartes_semaine` et propose « Annuler » passe par
`suiviDesReponses` (`ecrire`, `rendre`), jamais par une photo de toutes les réponses : elle effacerait celle donnée entre-temps à une autre carte.
Test : `tests/unit/v2-reponses-jamais-perdues.test.js`.

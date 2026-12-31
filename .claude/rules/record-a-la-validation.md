---
paths:
  - "v2/js/rendu.js"
  - "tests/unit/v2-record-a-la-validation.test.js"
  - "v2-atelier/specs/deltas/2026-12-31-record-a-la-validation.md"
---

# Le record, dès la série validée

(31/12/2026, `v2-atelier/specs/deltas/2026-12-31-record-a-la-validation.md`.)

- La coche d'une série qui bat un record devient une médaille : même place, même toucher. Dessous, ce qui est battu, l'ancien et sa date.
- La règle est celle de la médaille (`Modele.recordsBattus`) : une par exercice et par séance. L'écran lit `faits.recordSousLaSerie`, il ne calcule rien.
- « Une rep de plus à 70 kg », sans record : une phrase, sans médaille, une seule fois par exercice.
- Rien tant que « Je l'inscris ? » attend sa réponse, rien sur une chauffe ni à la première séance d'un exercice. Un fait, jamais un bravo.

Test : `tests/unit/v2-record-a-la-validation.test.js`.

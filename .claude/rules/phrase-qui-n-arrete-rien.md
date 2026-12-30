---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-phrase-qui-n-arrete-rien.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-phrase-qui-n-arrete-rien.md"
---

# Une phrase n'arrête jamais une séance

**Une phrase n'arrête jamais une séance** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-phrase-qui-n-arrete-rien.md`) : une phrase d'explication du plan se rédige par `rediger` (`plan.js`) ou
`libellesSansTomber` (`moteur.js`), jamais par un `try` muet : en panne, elle manque, les charges restent, et `x.pannes` la rapporte (I26, journal d'erreurs). Et un état du calcul prudent vient
toujours avec ses charges (`plafonnerAFond`). Test : `tests/unit/v2-phrase-qui-n-arrete-rien.test.js`.

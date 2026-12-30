---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-la-zone-demandee-ce-jour-la.test.js"
  - "tests/unit/v2-recherche-dans-sa-zone.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-la-zone-demandee-ce-jour-la.md"
  - "v2-atelier/specs/deltas/2026-12-27-un-jour-de-max-n-ouvre-pas-la-zone.md"
  - "v2-atelier/specs/deltas/2026-12-27-une-recherche-parle-dans-sa-zone.md"
---

# La zone demandée ce jour-là

**La zone demandée ce jour-là** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-la-zone-demandee-ce-jour-la.md`) : une séance passée se range par UNE fonction, `Moteur.zonesDeLaSeanceDePlan`, dans la zone qu'on lui avait demandée (`zonesRecues`, écrite dans `predictions`), puis celle de sa routine, puis ses reps ; changer la zone d'une routine ne change jamais l'étiquette d'une séance passée. Une séance de recherche se lit par `rechercheDeLaSeance` et compte dans la zone des reps qu'elle cherchait, trop lourde ou trop légère (27/12/2026, `zoneCherchee`, `v2-atelier/specs/deltas/2026-12-27-une-recherche-parle-dans-sa-zone.md`), sauf des reps choisies avec de la marge (`repsChoisies`) ; pas finie, elle reprend de ce qui a été fait (`rechercheDepuisLeFait`). Un jour de max (rien d'autre que des essais et des séries plus légères) n'est qu'une présence dans sa zone : seul, il ne dit pas qu'elle est déjà travaillée (`v2-atelier/specs/deltas/2026-12-27-un-jour-de-max-n-ouvre-pas-la-zone.md`). Test : `tests/unit/v2-la-zone-demandee-ce-jour-la.test.js`, `v2-recherche-dans-sa-zone.test.js`.

---
paths:
  - "v2/js/autre-sport.js"
  - "tests/unit/v2-autre-sport-ecran.test.js"
  - "tests/unit/v2-autre-sport.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-mon-sport-principal.md"
  - "v2-atelier/specs/deltas/2026-12-26-seance-qui-passe-devant.md"
  - "v2-atelier/specs/deltas/2026-12-26-renfort-seances-gardees.md"
  - "v2-atelier/specs/deltas/2026-12-30-mon-plus-gros-jour.md"
---

# Mon sport principal, quand ce n'est pas la muscu

**UN module décide** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-mon-sport-principal.md`, qui complète « à côté ») : `v2/js/autre-sport.js` (pur) reconnaît le sport, choisit la séance du jour, dit ce qui change dans les séances, le renfort et les mots. `app.js` passe les faits et écrit.
- `reponseDuSport()` lit la réponse ; `sportDeLaPersonne()` rend le sport que la muscu aide, `null` quand c'est la muscu. Un sport inconnu se demande, il ne se devine jamais.
- Une séance de jambes se décale une fois, jamais deux de suite : ne pas retirer cette limite. Celle qui passe devant a été faite au plus une fois de plus sur trois tours (delta `2026-12-26-seance-qui-passe-devant.md`).
- Les jours à éviter ont UNE source, `pourquoiEviter(sport, jour)` : jours de sport, veille, et avec « Mon plus gros jour » (`gros_jour`, facultatif) sa veille et son lendemain seuls. Le CrossFit (`dejaLourd`) se place, il ne se règle jamais. « C'est mon maximum » : une série en moins aux jambes alourdies, jamais plus d'un tiers (delta `2026-12-30-mon-plus-gros-jour.md`).
- Un changement de séances passe par l'avant / après (ou l'aperçu des 2 séances) et son oui. Ce qu'il a changé s'écrit et se rend par `journal-seances.js` (`.claude/rules/journal-des-seances.md`) ; l'ancien dossier des 2 séances se retient dans `deux`.
- Le renfort sert un geste du sport : jamais une prévention de blessure, jamais une promesse, jamais des séries en plus. Séances pleines : il échange sa place avec un petit exercice doublon ; dans des séances gardées, seulement une ligne écrite par le coach, jamais un gros exercice (delta `2026-12-26-renfort-seances-gardees.md`).
Tests : `tests/unit/v2-autre-sport.test.js`, `tests/unit/v2-autre-sport-ecran.test.js`.

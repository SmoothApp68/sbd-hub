---
paths:
  - "v2/js/seance-proposee.js"
  - "tests/banc/seance-proposee.js"
  - "tests/unit/v2-seance-proposee.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-seance-proposee.md"
---

# « Le coach te propose une séance »

**UNE séance d'une vraie semaine, jamais une séance composée à part** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-seance-proposee.md`) : `THSeanceProposee` choisit une séance que
`THConstruction` a construite avec le temps et le matériel du jour ; ne jamais y écrire un exercice, un nombre de séries ou une charge. Les zones d'un but se lisent dans sa fiche
(`seanceSeule`), une séance se reconnaît à ses exercices, jamais à son nom. Le temps demandé passe avant le conseil ; ce qui ne tient pas se dit. Rien ne change le profil ni le
programme. Sur ces écrans, « tu » est la personne et « le coach » le coach, jamais « je ». Tests : `tests/unit/v2-seance-proposee.test.js`, banc `tests/banc/seance-proposee.js`.

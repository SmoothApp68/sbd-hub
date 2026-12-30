---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "v2/js/tenues.js"
  - "tests/unit/v2-tenue-max-espacee.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-tenue-max-espacee.md"
---

# La tenue max d'une figure

**Environ toutes les deux semaines ou à la demande** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-tenue-max-espacee.md`) : UNE fonction, `Moteur.tenueMaxDue` ; le
choix d'une séance est son geste (`Seance.choixDeLaTenueMax`), écrit à la première série validée, jamais au rendu. « La dernière fois » d'une figure est son dernier MAX
(`faits.tenuesDeLExercice`), pas sa dernière séance. Deux semaines est une convention de coachs : ne jamais la dire prouvée. Test : `tests/unit/v2-tenue-max-espacee.test.js`.

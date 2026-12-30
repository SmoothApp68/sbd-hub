---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-poids-du-corps-bornes.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-poids-du-corps.md"
  - "v2-atelier/specs/deltas/2026-12-24-au-poids-du-corps-dire-quoi-viser.md"
---

# Les reps au poids du corps

**Des bornes, et la première série décide** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-poids-du-corps.md`) : les bornes (bas, haut,
plafond) se lisent dans la fiche du but (`repsDuCorps`), jamais dans `ZONES` ; UNE fonction, `Moteur.consigneDuCorps`, écrit la consigne
(`fondement.auCorps`, lu par `Moteur.corpsDe`), et le haut qui ouvre une version plus dure se lit par `Moteur.hautDeLaMarche` partout (cartes,
page de l'exercice, invariants). La visée d'une ligne se lit par rang (`Moteur.viseDeLaSerie`). Le « petit max » finit en version plus facile
(`Seance.finirEnPlusFacile`). Le titre dit quoi viser, « 9 reps ou plus » (`ligne.vise`, le nombre de la première case), jamais les bornes (24/12/2026,
`v2-atelier/specs/deltas/2026-12-24-au-poids-du-corps-dire-quoi-viser.md`). Ce sont des repères de coachs : ne jamais les dire prouvés. Test : `tests/unit/v2-poids-du-corps-bornes.test.js`.

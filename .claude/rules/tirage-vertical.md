---
paths:
  - "v2/js/generateur.js"
  - "tests/unit/v2-combien-de-tractions.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-combien-de-tractions.md"
  - "tests/unit/v2-tractions-dites-tous-buts.test.js"
---

# Le tirage vertical suit le nombre de tractions

**UNE réponse, UN lecteur** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-combien-de-tractions.md`) : `profiles.depart_calisthenie.tractions` se demande à
tous les buts, et seule `Generateur.tirageDeLaPersonne` en déduit l'ordre du tirage vertical (`tirage_vertical`, `forme_tirage_vertical`). Tout appel de
`Generateur.choisir` lui passe cette liste ; jamais des tractions seules à qui en fait moins de 3. « Pas encore » se périme quand l’historique montre des tractions (`tractionsDites`). Les reps d'une négative : `Modele.REPS_D_UNE_NEGATIVE`.
Test : `tests/unit/v2-combien-de-tractions.test.js`.

**Les reps ne dépassent jamais ce que le nombre dit permet** (31/12/2026, `v2-atelier/specs/deltas/2026-12-31-tractions-dites-tous-buts.md`) : `Generateur.sousLeMaximumDit`, tant que l'exercice n'a jamais été fait. Peu de
tractions : deux séries, puis une aide derrière (`aideDerriere`, `aideDe`), une seule place pour I311. Test : `tests/unit/v2-tractions-dites-tous-buts.test.js`.

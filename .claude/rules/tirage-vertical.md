---
paths:
  - "v2/js/generateur.js"
  - "tests/unit/v2-combien-de-tractions.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-combien-de-tractions.md"
---

# Le tirage vertical suit le nombre de tractions

**UNE réponse, UN lecteur** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-combien-de-tractions.md`) : `profiles.depart_calisthenie.tractions` se demande à
tous les buts, et seule `Generateur.tirageDeLaPersonne` en déduit l'ordre du tirage vertical (`tirage_vertical`, `forme_tirage_vertical`). Tout appel de
`Generateur.choisir` lui passe cette liste ; jamais des tractions seules à qui en fait moins de 3. « Pas encore » se périme quand l’historique montre des tractions (`tractionsDites`). Les reps d'une négative : `Modele.REPS_D_UNE_NEGATIVE`.
Test : `tests/unit/v2-combien-de-tractions.test.js`.

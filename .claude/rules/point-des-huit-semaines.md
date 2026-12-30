---
paths:
  - "v2/js/point.js"
  - "tests/unit/v2-point-huit-semaines.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-point-des-huit-semaines.md"
---

# Le point des 8 semaines : au plus un changement, hors bloc

**UN module décide** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-point-des-huit-semaines.md`) : `v2/js/point.js` (pur) dit quand le point tombe, ce qui avance et quels exercices peuvent changer ; `Generateur.changementAuPoint` choisit le remplaçant. `app.js` passe les faits et écrit.
- Un seul point à la fois : le bilan d'un bloc, sinon « Ta priorité », sinon celui-ci. Un essai du coach en cours sur un exercice va au bout avant qu'on le change.
- Le point se LIT dans les séances ; ne rien écrire au calcul. Les réponses vont dans `cartes_semaine.variation`, sous `point:<fin>`.
- Ce que le but permet se lit dans sa fiche (`changerAuPoint`), jamais dans un test sur le but.
Test : `tests/unit/v2-point-huit-semaines.test.js`.

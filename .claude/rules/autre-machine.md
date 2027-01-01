---
paths:
  - "v2/js/autre-machine.js"
  - "v2/js/salles.js"
  - "tests/unit/v2-autre-machine.test.js"
  - "tests/banc/autre-machine.js"
  - "v2-atelier/specs/deltas/2026-12-31-autre-machine.md"
---

# Une séance sur d'autres machines ne juge jamais la machine d'habitude

(31/12/2026, maquette validée par Aurélien, `v2-atelier/specs/deltas/2026-12-31-autre-machine.md`.)

- La marque est sur la série (`sets.autre_machine`) et vaut pour tout l'exercice du jour. Deux lectures : `Modele.estAutreMachine(serie)`, `Seance.occurrenceAutreMachine(exo)`.
- **Un calcul qui COMPARE des kilos la saute** : charge du jour, « Préc. », record, pari, plateau, bilan de force. **Un calcul qui COMPTE du travail la garde** : volume, muscles, tonnage,
  assiduité, jeu. Un nouveau lecteur de kilos choisit son camp et s'inscrit au registre (`v2-architecture`).
- Ailleurs, le coach ne donne aucun kilo de chez soi : il cherche la charge sur place. Jamais de conversion, jamais « la même machine » deviné.
- Lesquelles sont concernées, et quand poser la question : `THAutreMachine`, nulle part ailleurs. Jamais une barre, des haltères ni le poids du corps. Un import n'est jamais marqué.
- En superset aussi, « Autre machine aujourd'hui » et « C'est ma machine » restent visibles, hors du repli « Zones, repos et notes ».
- Un record déjà écrit reste au journal ; il ne se lit plus si sa série est marquée après coup.

Tests : `tests/unit/v2-autre-machine.test.js`, `tests/banc/autre-machine.js`.

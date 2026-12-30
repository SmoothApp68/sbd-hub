---
paths:
  - "v2/js/journal-seances.js"
  - "tests/unit/v2-journal-seances.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-un-seul-journal.md"
---

# Le journal des séances changées

**UN module écrit et rend** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-un-seul-journal.md`) : `v2/js/journal-seances.js` (pur). Tout « oui » qui change les séances d'une personne y note ce qu'il a fait ; « Arrêter » passe par `JournalSeances.arreter(routines, cartes, qui)`, qui décale les changements de TOUS les autres.
- Un propriétaire de plus = une ligne dans `REGISTRE`. Jamais une liste, une boucle ou un `.ops` ailleurs : `v2-architecture` le refuse.
- Un geste part des réponses entières (`cartes`) et rend des réponses entières ; `reporter` les pose sur celles du moment, à l'écriture.
- Les données restent sous la carte de chacun (`cartes_semaine`) : un téléphone resté sur l'ancienne version les lit encore. Ne pas les déplacer.
- Rien à voir avec le journal des records (`records`).
Tests : `tests/unit/v2-journal-seances.test.js`, et ceux de « Ta priorité » et du sport à côté.

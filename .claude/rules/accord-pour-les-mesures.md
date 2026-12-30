---
paths:
  - "v2/js/corps.js"
  - "v2/js/poids.js"
  - "tests/unit/v2-accord-mesures.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-accord-pour-les-mesures.md"
---

# L'accord pour les mesures du corps

**Aucune mesure du corps (poids, masse grasse, mensurations) ne se note sans l'accord** (30/12/2026, `v2-atelier/specs/deltas/2026-12-30-accord-pour-les-mesures.md`). UNE lecture, `THCorps.etatAccord` ; toute
nouvelle saisie passe par `demanderLAccordMesures(suite)` AVANT d'écrire. « Pas maintenant » n'efface rien : ça se coupe à la source (`mesuresSuiventLeProfil`), jamais écran par écran. Le retrait se fait en base
d'abord (`mesures_retirer`) et ne se dit fait que quand elle l'a confirmé. Une nouvelle donnée du corps entre aussi dans `mesures_retirer` (migration), dans `MESURES()` si elle passe par la file, et dans les textes
de `THCorps.ACCORD` et de la page Confidentialité. La taille ne se demande plus.

Tests : `tests/unit/v2-accord-mesures.test.js`, mutations `mutations-accord-mesures.json`.

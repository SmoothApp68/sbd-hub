---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-carte-apres-la-decharge.test.js"
  - "tests/unit/v2-decharge-hors-progression.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-decharge-hors-progression.md"
  - "v2-atelier/specs/deltas/2026-12-27-la-recherche-continue-et-la-decharge.md"
---

# La décharge ne compte pas dans la progression

**La décharge** (25/12/2026, décision d'Aurélien, `v2-atelier/specs/deltas/2026-12-25-decharge-hors-progression.md`) : une séance de décharge est écartée AVANT tout jugement, dans `Moteur.contratDe`
(`sansLesAllegees`) et nulle part ailleurs ; qui lit un contrat lui passe `periodesAllegees` (`optionsDuContrat`). Elle reste un fait : historique, volume, records, présence. Tout nouveau lecteur
qui juge une progression (une tendance, « d'ordinaire ») saute les décharges. Test : `tests/unit/v2-decharge-hors-progression.test.js`.

**Juste après une décharge prévue** (27/12/2026, `v2-atelier/specs/deltas/2026-12-27-la-recherche-continue-et-la-decharge.md`) : la carte « aucun n'a progressé » attend, pour chaque exercice qu'elle cite, la séance de reprise
et une séance normale (`Moteur.repriseApresDecharge`). « Tes séries baissent » ne change pas. Test : `tests/unit/v2-carte-apres-la-decharge.test.js`.

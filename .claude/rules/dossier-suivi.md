---
paths:
  - "v2/js/routines.js"
  - "tests/unit/v2-dossier-suivi.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-le-coach-suit-un-dossier.md"
---

# Le dossier que le coach suit

**UNE réponse à « quel est ton programme ? »** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-le-coach-suit-un-dossier.md`) : `Routines.dossierSuivi` (pur), par `dossierSuivi()` d'app.js. L'accueil et tout ce que le coach propose sur le programme (`routinesDuProgramme`) la lisent.
- Ne jamais relire `programme_construit_dossier` ni « la dernière séance » pour trouver le programme. Exceptions, où le programme CONSTRUIT est le bon sens : format de la semaine, « Refaire mon programme », carte des cycles, essais de marche.
- Une séance ne change jamais le dossier suivi : le coach demande. Une proposition neuve sur le programme se tait tant que `questionDuDossier()` est ouverte.
- Une priorité en cours reste à ses séances (`routinesDuMuscle`), pas au dossier suivi.
Test : `tests/unit/v2-dossier-suivi.test.js`.

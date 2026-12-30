---
paths:
  - "v2/js/questionnaire.js"
  - "tests/unit/v2-moins-combien.test.js"
  - "tests/unit/v2-questionnaire.test.js"
---

# L'inscription : la voie tôt

- **La voie tôt et les jours avec la durée** (15/12/2026, décision d'Aurélien, QUESTIONNAIRE §8.zzz) : avec des séances et sans routine, « Ton programme » suit « Ce que je sais » (`Questionnaire.voieTot`) ; le parcours complet n'a plus d'écran 8b, les jours se posent sur l'écran du temps (`Questionnaire.joursAuTemps`, faux seulement pour « Garder ce que je fais », qui saute aussi les priorités mais garde la salle). Tests : `v2-questionnaire`, `v2-moins-combien`.

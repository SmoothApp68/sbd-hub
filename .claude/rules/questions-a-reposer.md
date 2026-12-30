---
paths:
  - "v2/js/questionnaire.js"
  - "tests/unit/v2-questions-a-reposer.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-questions-a-reposer.md"
---

# Une question ajoutée au questionnaire

**Toute question neuve a sa fiche dans `Questionnaire.REPOSER`** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-questions-a-reposer.md`) : `accueil` (la réponse change tout de
suite un écran ou une proposition : la carte de l'accueil la pose à ceux qui sont déjà inscrits), `refaire` (construction seulement) ou `jamais`, avec sa raison. Une valeur par défaut
de la base n'est jamais une réponse : « la réponse manque » se lit par `Questionnaire.questionManque`, carte et Profil. La marque vit dans `cartes_semaine['question:<id>']`, sans `r` ni
`le`. Jamais une question de santé, de douleur ou d'alimentation. Les délais (3 séances, 7 jours, 3 questions) sont des conventions. Test : `tests/unit/v2-questions-a-reposer.test.js`.

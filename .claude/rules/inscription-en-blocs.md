---
paths:
  - "v2/js/questionnaire.js"
  - "tests/banc/inscription-ecran.js"
  - "tests/unit/v2-inscription-en-blocs.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-inscription-en-blocs.md"
---

# L'inscription en trois blocs

**L'essentiel ne se passe pas, le reste se passe par groupe** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-inscription-en-blocs.md`) : UNE liste, `Questionnaire.blocsDInscription` ;
UN lecteur de « où en est la personne », `Questionnaire.ouEnEstLInscription` (la marque `cartes_semaine.inscription`). Une question neuve se range dans un bloc : dans le premier
seulement si l'app ne peut rien faire de juste sans elle, et toujours avec un refus permis. Un compte sans marque n'est jamais bloqué. Passer un bloc n'écrit jamais une réponse à la place de
la personne. Test : `tests/unit/v2-inscription-en-blocs.test.js`, banc `inscription-ecran.js`.

---
paths:
  - "v2/js/rendu.js"
  - "tests/unit/v2-seance-legere.test.js"
  - "v2-atelier/specs/deltas/2026-12-31-seance-legere.md"
---

# L'écran de séance dit une chose une seule fois

(31/12/2026, maquette validée par Aurélien, `v2-atelier/specs/deltas/2026-12-31-seance-legere.md`.)

- La question d'effort : la barre de repos la pose, l'exercice se tait pendant ce temps (`Rendu.majQuestionPosee`). Une phrase qui la demande passe par `demande`, jamais collée à la raison.
- Sous le grand chiffre : l'étiquette en phrase, puis ce qui change aujourd'hui. Une phrase qui ne fait que redire le titre passe par `Moteur.sansRedite` (égalité stricte, jamais un préfixe).
- Une phrase longue de la recherche de charge a sa forme courte (`raisonCourteDuCalage`) ; la longue se lit dans « Pourquoi ? » (`pourquoi.js`).  Une note de la feuille qui répète mot pour mot la raison du haut ne se dit pas.
- Une tenue garde son chrono DANS sa ligne ; seul le superset l'a dessous.
- Un geste secondaire de la séance n'a pas de cadre, et 44 px de haut.

Test : `tests/unit/v2-seance-legere.test.js`.

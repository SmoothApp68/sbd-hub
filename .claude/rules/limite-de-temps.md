---
paths:
  - "v2/js/construction.js"
  - "v2/js/modele.js"
  - "tests/unit/v2-limite-de-temps-tenue.test.js"
---

# « 30 min au maximum » donne 30 min

- Un programme que le coach construit TIENT dans la limite déclarée, chauffes comprises : `Construction.resserrerLaSemaine` retire du repos, puis des séries, puis un exercice, même un grand mouvement (accord d'Aurélien, 30/12/2026, remplace le 23/12).
- **Dans la limite : les séries de travail, leurs repos et les séries de chauffe. Hors limite : l'échauffement général, la mobilité, les étirements** (Aurélien, 31/12/2026).
- **Les petits d'abord** (31/12/2026) : une série d'un exercice qui n'est pas lourd, ou une isolation entière ; le squat, le couché et le soulevé lourds ne perdent une série qu'ensuite, et la reprennent en premier.
- Restent toujours : le premier exercice de la séance, chaque grande barre au moins un jour, pectoraux, dos et quadriceps, l'exercice d'équilibre, un exercice par priorité.
- Les jours de barre et les petits groupes qui partent d'abord se lisent dans la fiche du but (`programme.jourDeBarre`, `programme.petitsSiPresse`), jamais un test sur le but.
- Les séances de la personne ne perdent jamais un exercice ainsi.
- L'aperçu dit ce qui est parti (`phraseDeLaLimite`), et « Des exercices en plus ? » se tait quand la limite est pleine (`placeDansLaLimite`).

Détail : `v2-atelier/specs/deltas/2026-12-30-la-limite-de-temps-tient.md` et `2026-12-31-chauffes-et-limite-de-temps.md`. Test : `tests/unit/v2-limite-de-temps-tenue.test.js`.

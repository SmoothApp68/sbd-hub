---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-le-passe-dit-vrai.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-le-passe-dit-vrai.md"
---

# Ce que le coach dit du passé

**Ce que le coach dit du passé** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-le-passe-dit-vrai.md`) : la charge se calcule sur une histoire filtrée (zone, format, séances neutres) ; une PHRASE sur le passé (« la dernière fois », « d'habitude », « première fois ») se relit sur l'histoire complète, à un seul endroit, `Moteur` `faitsDatesDeLaConsigne`. Une séance de recherche a demandé les reps de sa recherche (`consigneRecue`), jamais celles d'une consigne ordinaire. « Première fois ici » : seulement un exercice jamais fait. Une copie de la consigne garde ses champs cachés (`_bord`, `_lues`, `_rates`). Test : `tests/unit/v2-le-passe-dit-vrai.test.js`.

---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-chauffes-une-regle.test.js"
  - "v2-atelier/specs/deltas/2026-12-27-chauffes-une-regle.md"
---

# Les chauffes : une règle, deux réglages

(27/12/2026, `v2-atelier/specs/deltas/2026-12-27-chauffes-une-regle.md`.)

- **Une seule fonction, `Moteur.monteeDeChauffe`** : les reps visées donnent la dernière chauffe (`partDeLaDerniereChauffe`), la charge du jour donne le nombre. Jamais une part ou un nombre
  écrits ailleurs, ni une règle à part pour la routine.
- **Muscle déjà travaillé : toujours plus petite qu'à froid** (moins lourde, pas plus de séries), barre lourde comprise.
- **Une limite de temps** (`Moteur.aUneLimiteDeTemps` : maximum, moins, ça varie), programme du coach seulement (31/12/2026) : à 5 reps et moins, la montée d'un jour ordinaire ; à 6 et plus, au premier exercice
  du muscle, `monteeReduite` (la moitié de 6 à 8 reps, une seule à la barre dès 9). La dernière chauffe ne bouge pas. Les reps décident, jamais le nom du but.
- **À la création, on compte la montée qui sera posée** (`chauffesSansCharge`), jamais une montée plus courte : sinon la séance déborde dès que la charge est connue.
- **Une chauffe ne change jamais une charge de travail, un volume ni un record.** Toute retouche se compare avant et après sur les séries de travail.
- **Jamais dire** que le corps est déjà chaud donc que ça suffit, ni que la chauffe évite les blessures : rien ne le démontre en musculation.
- Une chauffe remplie mais pas validée n'est pas faite.

Tests : `tests/unit/v2-chauffes-une-regle.test.js`, `tests/unit/v2-chauffes-et-limite-de-temps.test.js`.

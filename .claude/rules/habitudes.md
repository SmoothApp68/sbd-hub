---
paths:
  - "v2/js/retenu.js"
  - "v2/js/seance.js"
  - "v2/js/moteur.js"
  - "tests/unit/v2-ce-que-le-coach-a-retenu.test.js"
  - "tests/unit/v2-chauffes-habitudes.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-ce-que-le-coach-a-retenu.md"
  - "v2-atelier/specs/deltas/2026-12-26-chauffes-et-habitudes.md"
---

# Ce que la personne fait d'habitude : un seul compte

(26/12/2026, `v2-atelier/specs/deltas/2026-12-26-chauffes-et-habitudes.md` et `2026-12-26-ce-que-le-coach-a-retenu.md`.)

- **Le compte est `Moteur.habitudeDesGestes(marques)`** : 4 gestes clairs d'affilée dans le même sens, 4 contraires pour renverser. Un autre sujet apporte ses marques et
  la relit ; jamais une seconde mémoire, jamais un compte sur l'appareil.
- **Une marque est un geste clair, un par séance**, écrit dans la séance avec sa place du jour. Un jour écourté, allégé, de reprise ou de mesure est `neutre`
  (`Seance.jourHorsHabitude`, lu sur la séance entière : le geste peut venir après le refus).
- **Le coach n'écrit jamais seul dans une routine.** Ce qui change souvent dans une routine passe par la question de fin de séance (`Seance.ecartsRoutine`).
- **Tout ce que le coach retient se lit et s'efface au même endroit** : Profil, Mon coach, « Ce que le coach a retenu » (`v2/js/retenu.js`). Une nouvelle habitude ou un
  refus qui dure y ajoute sa ligne et son « Effacer » dans la même PR ; sinon le coach se tait sans que la personne puisse revenir dessus.
- **Une carte refusée 4 fois sans un « oui » s'arrête** (`Equilibres.estArretee`) ; changer de but, de matériel ou de programme relance le compte.

Tests : `tests/unit/v2-chauffes-habitudes.test.js`, `v2-ce-que-le-coach-a-retenu.test.js`.

# Ce que la personne fait d'habitude : un seul compte

(26/12/2026, `v2-atelier/specs/deltas/2026-12-26-chauffes-et-habitudes.md`.)

- **Le compte est `Moteur.habitudeDesGestes(marques)`** : 4 gestes clairs d'affilée dans le même sens, 4 contraires pour renverser. Un autre sujet apporte ses marques et
  la relit ; jamais une seconde mémoire, jamais un compte sur l'appareil.
- **Une marque est un geste clair, un par séance**, écrit dans la séance avec sa place du jour. Un jour écourté, allégé, de reprise ou de mesure est `neutre`
  (`Seance.jourHorsHabitude`, lu sur la séance entière : le geste peut venir après le refus).
- **Le coach n'écrit jamais seul dans une routine.** Ce qui change souvent dans une routine passe par la question de fin de séance (`Seance.ecartsRoutine`).

Test : `tests/unit/v2-chauffes-habitudes.test.js`.

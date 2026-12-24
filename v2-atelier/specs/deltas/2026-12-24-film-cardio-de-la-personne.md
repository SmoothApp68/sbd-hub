# Le cardio du film est celui que la personne a fait (24/12/2026)

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

Demande d'Aurélien : la scène du cardio montrait un vélo à tout le monde (« moi, je l'ai jamais fait »).

- **Le fait** : `bilan.cardioDeTete` (`v2/js/bilans.js`) = l'exercice de cardio qui a pris le plus de temps dans la période, son nom, et s'il est le
  seul. Même compte que les minutes (`Semaine.secondesDeCardio`).
- **Le dessin** : la table `DESSINS` (`v2/js/annee-film.js`) dit quels exercices ont leur machine. Tapis et marche inclinée : deux rangées de tapis, un
  tapis allumé par heure. Vélos : le vélo, un repère par heure. **Tout le reste** (randonnée, natation, course dehors, rameur…) : le chrono de la
  salle, avec le nom de l'exercice, jamais la machine d'un autre. Un exercice gagne un dessin en entrant dans la table, avec sa scène.
- **Les mots** : le nom de l'exercice ; « Ton cardio, surtout » quand il y en a eu plusieurs (les heures sont celles de tout le cardio).
- Au-delà de 180 heures, une lumière vaut deux heures ou plus, et l'écran le dit. Sous une heure, aucune légende d'heure.

Tests : `tests/unit/v2-film-de-l-annee.test.js`, `tests/unit/v2-bilans.test.js`, banc `tests/banc/film-annee.js`.

---
paths:
  - "v2/js/salles.js"
  - "tests/unit/v2-halteres-de-la-salle.test.js"
---

# Les haltères de ta salle

- **Les haltères de ta salle** (23/12/2026, décision d'Aurélien sur la maquette « Les haltères de ta salle », MOTEUR « Delta du 23/12/2026 — les haltères de ta salle ») : aucune colonne de plus, `profiles.ma_salle.halteres` (les tranches de 123) se lit de nouveau, par UNE fonction, `Profil.chargesDHalteres` (la paire × 2, l'haltère tenu × 1 : `Modele.chargeEstLaPaire`), lue par `Profil.salleDeLExercice` (donc par le moteur, via `salle`) et par le rack des scènes (`faits.cransDHalteres`). Rouvre 163 pour les haltères SEULS (barres fixes : toujours `null`). Facultatif ; la feuille « Ma salle » porte les plages, des modèles de départ dits « à corriger » et « Je ne sais pas » (retire la déclaration). Reste : la question du pas d'une machine (`reglages_exercices[slug].pas`, lecteur `Moteur.cranDeLExercice`). Tests : `tests/unit/v2-halteres-de-la-salle.test.js`.

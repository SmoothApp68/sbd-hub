# « Parler au coach » : aucun poids ne part à l'IA

Complète : ECRAN-SAISIE-V1.md

« 95 kilos » se lit comme une charge ou comme le poids de la personne ; rien ne les distingue, donc aucun des deux ne part. Conception relue par un contradicteur (137 phrases).

- **Ce qui part** : une durée de séance (20 à 300 min par pas de 5, tout en minutes : « 1h15 » → « 75 min ») et un entier de 1 à 7 (séances, jours). Ni kg, ni ans, ni taille, ni reps, ni %.
- **Les nombres en lettres** passent d'abord en chiffres (« quatre-vingt-quinze » → 95) ; « quatre séances » est donc compris, ce qu'il n'était pas.
- **Un autre nombre** disparaît ; il devient le mot « charge » si la phrase cite un exercice (« passer de charge a charge au squat »).
- **L'objectif de charge** : l'IA rend l'exercice seul. L'app ne devine pas la charge dans la phrase (« tractions à 95 kilos ») : la carte dit « Tape la charge dans la feuille : elle ne part pas chez l'IA. »
- `nombre` sort du schéma de `demander-coach` ; une ancienne fonction qui en rend un est ignorée par l'app.

Test : `tests/unit/v2-parler-gabarit.test.js`, `tests/unit/v2-parler.test.js`, banc `[PAC]`.

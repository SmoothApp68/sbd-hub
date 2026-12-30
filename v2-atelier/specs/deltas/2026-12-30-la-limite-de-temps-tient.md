# « 30 min au maximum » donne 30 min

Complète : MOTEUR-PROGRESSION-V2.md. Remplace « il ne coupe pas les grands mouvements » (23/12/2026, `2026-12-23-duree-visee-chauffes-comprises.md`, « Ce que dit l'aperçu ») pour un programme que le coach construit.

**Accord d'Aurélien, 30/12/2026** : « Oui, il tient la limite ». Maquette validée le même jour.

## 1. Le défaut

Une personne qui dit « 30 min au maximum » recevait des séances de 42 min en Muscle et de 65 min en Force : le coach ne retirait que les petits exercices, puis s'arrêtait et disait la vraie durée. Sur 504 programmes d'une salle complète (cinq buts, 2 à 6 séances, 30 à 60 min), 1 008 séances sur 1 628 dépassaient.

## 2. La règle

`Construction.resserrerLaSemaine`, après l'ordre des exercices et avant le cardio, seulement si une séance dépasse encore la limite (chauffes comprises, minutes arrondies). Dans cet ordre, et on s'arrête dès que ça tient :

| Ordre | Ce qui part | Jamais |
|---|---|---|
| 1 | du repos, ramené à 2 min | sur une série lourde |
| 2 | des séries | sous 3 en lourd, sous 2 ailleurs |
| 3 | un exercice, celui qui coûte le moins à la semaine par minute gagnée | le premier de la séance ; sous 2 exercices |

- **Ce qui reste toujours** : chaque grande barre du programme au moins un jour ; un exercice pour les pectoraux, le dos et les quadriceps quand la semaine en avait un ; l'exercice d'équilibre à 65 ans et plus ; au moins un exercice pour une priorité choisie.
- **Jours de barre** : la fiche du but les dit (`programme.jourDeBarre`). Force, et Force et muscle : le squat et le couché deux jours, quand le programme en avait deux.
- **Petits groupes** : ceux que la fiche cite dans `programme.petitsSiPresse` partent sans compter comme un manque (Force : côtés et arrière des épaules, mollets, biceps).
- **Priorité** : elle cède en dernier, et l'aperçu le dit (`phraseDesPriorites`). L'équilibre entre tirage et poussée tient quand la fiche l'exige (`programme.equilibre`, I303). Un déséquilibre déjà présent ne se répare jamais en retirant un exercice.
- Ce qui a été retiré en trop revient : une série, puis le repos.
- **Jamais sur les séances de la personne** (programme déduit de son historique) : là, aucun exercice ne part, et l'ancienne phrase reste.

## 3. Ce que dit l'aperçu

- Ce qui est parti, devant : « Pour tenir en 30 min, j'ai retiré Rowing assis et Développé militaire : il ne reste rien de direct pour les épaules. Tu fais 17 séries par semaine. En 45 min, tu en ferais 33. » (`phraseDeLaLimite`). Deux noms au plus, puis « et 3 autres ». En Force, les jours des grandes barres.
- « En 45 min… » se compte en construisant UN programme, après le dessin (`programmeEnPlusDeTemps`), et ne se dit que s'il donne plus de séries.
- Une séance dépasse encore : la vraie durée, « Je ne peux pas retirer plus. », et le remède vérifié (`2026-12-24-remede-du-depassement.md`).
- « Des exercices en plus ? » ne se propose plus quand, avec le plus court d'entre eux, le coach doit déjà retirer autre chose pour tenir la limite (`placeDansLaLimite`).

## 4. Mesuré

| 3 séances de 30 min, 1 à 3 ans, salle | Avant | Après |
|---|---|---|
| Muscle | 42, 40, 31 min | 29, 24, 29 min, 17 séries |
| Force | jusqu'à 65 min | 27, 30, 30 min, 16 séries |

Sur les mêmes 504 programmes : 20 séances dépassent encore sur 1 628, toutes en Force ou en Force et muscle, 2 séances de 30 min (39 min au plus). Au poids du corps et avec peu de matériel : aucune.

Limite connue : à 2 séances de 30 min avec d'autres priorités, le dos peut perdre son exercice.

## 5. Sur quoi ça s'appuie

- Garder les grands mouvements d'abord et couper des séries : pratique de coachs (Barbell Logic, Tony Gentilcore, Jeremy Ethier).
- 2 min de repos ou plus chez une personne entraînée : avis d'experts (Iversen 2021). Environ 4 séries par muscle et par semaine servent encore : probable (Pelland 2026).
- Aucun coach trouvé avec deux jours de squat à 30 min : c'est un choix, dit dans la maquette. L'ordre exact des coupes est une convention.

Tests : `tests/unit/v2-limite-de-temps-tenue.test.js`, `v2-remede-du-depassement.test.js`, `v2-programme-construit-apercu.test.js`.

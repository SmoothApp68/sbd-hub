# L’accent dans le nom d’une séance

Complète : MOTEUR-PROGRESSION-V2.md

Décision d'Aurélien du 16/12/2026 (questionnaire T02, Q32, option A : « là où c’est vrai »).

« Haut A » et « Haut B » ne disaient pas ce qui les distingue. L'aperçu et la routine créée disent maintenant « Haut A, surtout pectoraux ».

Une seule fonction, `Generateur.nomAvecAccent`, lit le programme construit. L'accent s'écrit si les trois faits sont vrais :

1. la séance est un Haut, un Bas, une Poussée, un Tirage ou des Jambes, et une autre séance porte le même nom avec une autre lettre ;
2. elle ouvre par un exercice de ce groupe, et l'autre séance ouvre par un autre groupe ;
3. ce groupe y a plus de séries que dans l'autre séance (`Semaine.repartitionParGroupe`).

Sinon le nom reste nu : Poussée A et B à 6 séances d'un pratiquant, dont les séries de pectoraux et d'épaules sont égales. Les groupes sont ceux de
`Semaine.ZONES`. Aucun gabarit ne porte d'accent.

Le nom sans accent reste la clé de la séance pendant la construction (paires séparées, exercices ajoutés, phrases de l'aperçu). L'accent se pose quand
le nom s'écrit : `deduiteDuProgramme(rt, programme)`, pour l'aperçu et pour la création. Les routines déjà créées ne changent pas de nom.

Test : `tests/unit/v2-accent-des-seances.test.js`.

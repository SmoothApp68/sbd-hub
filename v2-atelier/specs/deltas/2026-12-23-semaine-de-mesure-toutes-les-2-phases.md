# La semaine de mesure revient toutes les 2 phases

Complète : MOTEUR-PROGRESSION-V2.md

Décision d'Aurélien du 16/12/2026 (T02, Q14 B) : une semaine de mesure toutes les 2 phases, annulable et décalable. Le code ne la proposait qu'à la fin de la 2e
phase, puis plus jamais : `Moteur.testProposable` attendait exactement 2 phases faites. Il la propose maintenant à la 2e, la 4e, la 6e… (`TEST_PHASES_AVANT`).
Refusée ou annulée, elle revient deux phases plus tard. C'est une convention de l'app : aucune étude ne fixe ce rythme.

Écarté le même jour, en Force : une phase à 5 reps, puis une phase à 3 (Q15 B). Le programme alterne déjà lourd et moins lourd dans la semaine, et la simulation du
moteur montre une charge qui recule à chaque retour à 5 reps, au lieu de monter. Dossier : `recherche/force-deux-phases/` du projet.

Test : `tests/unit/v2-semaine-de-test-moteur.test.js`.

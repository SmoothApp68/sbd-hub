# Le débutant en Force reste sur ses séries de 5

Complète : MOTEUR-PROGRESSION-V2.md (§9.29, « Delta du 17/12/2026 — le débutant en Force ») et QUESTIONNAIRE-COACH-V2.md (§8, moins d'un an).

**Décision d'Aurélien du 16/12/2026 (T02 Q23 B).** Une barre que le programme du débutant en Force écrit en 3 × 5 reste en Lourd ; une séance où il fait plus de reps fait monter la charge d'un cran.

**Le constat.** Le générateur écrivait ces lignes sans zone. La zone se lisait donc sur les reps faites : après 37,5 kg × 5 puis 40 kg × 8, le coach disait « nouvelle zone » et gardait 40 kg, en séries de 6 à 8, alors que la routine demande des séries de 5.

**La règle.** `Generateur.pourDebutant` pose sur ces barres la zone que le rangement donne à leurs reps (`Moteur.zoneDe(5)`, Lourd), quand la fiche du but monte par séance (`debutantParSeance`, la Force). C'est la zone de routine ordinaire (§9.29) : l'étiquette dit « Lourd · ta routine », la personne la change ou la remet en Automatique dans l'éditeur. Les deux, Muscle et Forme ne changent pas.

**Ce que l'aperçu dit.** Chaque barre porte « zone Lourd (3-5) ». Les phrases d'un programme par familles (la même barre passe d'une zone à l'autre, une décharge toutes les 5 semaines) ne se disent pas à un débutant : elles seraient fausses pour lui.

**Effet voulu ailleurs.** Un jour de squat ou de soulevé en 3 × 5 est maintenant un jour de jambes lourdes pour la règle du cardio régulier (§9.37) : le conseil vaut aussi pour lui.

**Limites.** Une routine déjà créée garde ses lignes sans zone : rien n'est réécrit en base. Un bloc dont la personne choisit une autre zone ne passe pas devant la zone d'une ligne de routine (§9.29, rang 1) : c'est vrai pour tous les profils, ça le devient pour le débutant qui change de niveau.

Test : `tests/unit/v2-debutant-force-reste-en-lourd.test.js`, `v2-generateur-force.test.js`. Mutations : `tests/banc/mutations-debutant-force-lourd.json`.

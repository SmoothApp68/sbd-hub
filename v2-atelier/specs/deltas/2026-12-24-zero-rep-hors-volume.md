# Une série à 0 rep ne compte pas au volume

Complète : REGLES-DE-COMPTAGE-V1.md, REGLE-VOLUME-V2.md et JEU-V1.md.

**Défaut** (essai en ligne du 23/12) : trois tractions à 0 rep comptaient trois séries de dos à l'accueil. « 0 rep : tu l'as manquée ? », laissée sans réponse, garde la série de type `travail`, et chaque compte
de séries lisait le type seul.

**Deux questions, deux lectures.**

| Question | Lecture | Une série `travail` à 0 rep |
|---|---|---|
| Est-ce une ligne de travail ? (la routine, la grille, le coach) | `Modele.estTravail` | oui : c'est un essai, le coach le lit |
| Est-ce du travail fait ? (volume par muscle, répartition, apports, séries de musculation, jeu) | `Modele.compteAuVolume` | non |

Du temps passé (une tenue, le cardio) et des reps vides comptent comme avant. Aucune donnée ne se réécrit. La base ne change pas : `tonnage_seance` demande déjà
`reps > 0`. **Reste** : l'activité de la semaine d'une guilde compte encore un exercice fait seulement de séries à 0 (`serie_de_travail`, v2_185) ; à corriger avec la prochaine migration du social.

Test : `tests/unit/v2-zero-rep-hors-volume.test.js`.

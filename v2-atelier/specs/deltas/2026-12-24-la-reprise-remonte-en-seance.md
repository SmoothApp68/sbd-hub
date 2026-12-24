# La reprise remonte dans la séance (24/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.9, §9.14, §17.2 bis, I45), et `2026-12-23-reprise-des-quatre-semaines.md`, § 7, « En séance ».

## Le constat

Qui revient après huit semaines repart à 80 kg pour 100 kg avant. Sa première série passe très facilement : les deux autres restaient à 80 kg, et la question d'effort
arrivait après la dernière série, trop tard pour servir. Seules 3 reps de plus que visé faisaient bouger le coach, et il sautait alors droit à 100 kg.

## La règle

| Première série de travail, reps faites | La suite de la séance |
|---|---|
| « 3 ou + » en réserve, ou 3 reps de plus que visé | la marche suivante de la table (`DOSES_DE_REPRISE`), au plus la charge d'avant |
| 2 en réserve | un cran du matériel, au plus cette marche |
| 1, 0, rien de noté, ou des reps sous la visée | la charge reste |

- **Une marche au plus par séance.** La consigne porte la marche (`fondement.retrouve.suivante`, la même lecture que l'épisode : `marcheApres`) ; `reactionPour` la propose
  par le chemin ordinaire : la série suivante d'abord ; tenue, elle vaut pour le reste ; pas tenue, retour à la charge de départ ; refusée, le coach se tait.
- **En Lourd aussi**, la marche tenue vaut pour la suite : le garde-fou d'une seule série (§9.7) protège d'une charge neuve, celle-ci a été tenue avant la coupure.
- **La question** suit la première série (`serieDeLaReserve`, motif `reprise`), une par exercice, dans le plafond de quatre (I45) et sous la règle du silence.
- **Hors périmètre** : poids du corps, aide, élastique, lest, temps, semaine allégée. Leur « Pourquoi » ne promet pas la montée du jour.

## La séance d'après

- Une séance montée se juge sur ce que l'écran a demandé (I321) : la fourchette de la zone, pas la visée de la première série. 80 × 8 puis 90 × 7, 7 : la reprise continue.
- La marche essayée et pas tenue (sous le bas de la zone) garde la charge une séance, comme « ça force » ; le « Pourquoi » dit la série (« 90 kg × 4 à ta dernière séance »).
  Deux séances de suite ferment la reprise, comme avant.
- La réserve de la séance est la dernière NOTÉE à la charge tenue, plus celle de la dernière série.

## Les avis

Coachs : la première série juge la charge du jour au retour (recherche/coach-en-seance-facettes/reprise, R2-COACHS). Science : muette sur la façon de remonter. La taille des
marches, « 3 ou + » et une marche par séance restent des conventions [K], dans la reco relue par deux contradicteurs et validée par Aurélien le 23/12.

Tests : `tests/unit/v2-reprise-remonte-en-seance.test.js`, mutations `tests/banc/mutations-reprise-remonte.json`.

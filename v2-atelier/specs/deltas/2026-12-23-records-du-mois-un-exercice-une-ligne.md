# Les records du mois : un exercice, une seule ligne

Complète : BILANS-V1.md (« Tes records d'… »)

**Le constat (23/12/2026).** Un exercice gagne une médaille au plus par séance, donc plusieurs dans un mois. L'écran « Tes records » et la plaque
prenaient les trois premières médailles : la presse pouvait s'y lire deux fois (200 kg × 12, puis 200 kg × 13) et chasser un autre exercice.

**La règle.** La liste courte montre une ligne par exercice.

- L'ordre : la meilleure médaille de l'exercice dans le mois (or, argent, bronze), comme avant.
- La série montrée : sa meilleure série médaillée du mois. La plus lourde, puis le plus de reps, puis la plus longue, puis la plus loin.
- Le total et les trois niveaux comptent toujours toutes les médailles ; « Tous les records du mois » les liste toutes, chacune avec sa date.

UNE source : `faits.medaillesParNiveau(…).parExercice`, lue par l'écran et par la plaque (`annee.js`, `ecransDuMois`). L'année n'est pas concernée :
`medaillesDeLAnnee` écartait déjà un exercice déjà pris.

Test : `tests/unit/v2-records-du-mois-une-ligne.test.js`.

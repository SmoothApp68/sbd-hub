# Jamais « Poids du corps × » sans nombre

Complète : MOTEUR-PROGRESSION-V2.md §9.28 et §14.4 (la décharge) ; delta 2026-12-23-poids-du-corps.md

**Le défaut.** En semaine de décharge, l'en-tête et le « Donc » d'un tirage à l'élastique disaient « Poids du corps × », sans rien derrière.

**La cause.** Au poids du corps, une personne protégée (débutant, 65 ans et plus…) qui tient 1 ou 2 reps ne reçoit volontairement aucun nombre : l'écran dit « Une version plus facile ». La décharge garde cette ligne mais écrit ses propres phrases, qui supposaient un nombre. L'élastique n'y est pour rien : toutes les tractions, dips et pompes au poids du corps étaient touchés. Une machine assistée ne l'est pas, sa ligne porte toujours une aide et des reps.

**La règle.** Un prédicat, `sansNombreDeReps`, lu par les trois endroits qui écrivent la ligne (`lignesJaunes`, `enteteDeDisposition`, `phraseAllegee`) : sans nombre demandé, « Une version plus facile », en décharge comme les autres jours. Aucune consigne ne change.

Test : `tests/unit/v2-poids-du-corps-bornes.test.js`.

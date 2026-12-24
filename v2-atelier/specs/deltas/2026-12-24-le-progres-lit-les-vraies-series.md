# Le progrès lit les vraies séries (24/12/2026)

Complète : BILANS-V1.md

**Le défaut.** « Ce qui a le plus avancé » (mois, saison, année, film, « Tes exercices » de Progression) comparait la charge la plus lourde à un nombre
de reps donné, dans deux périodes. Une série de montée est souvent rangée en travail : 100 kg × 6 avant de finir à 160 kg × 5. À 6 reps, le départ lu
était donc 100 kg, et l'écran annonçait 100 → 180 kg.

**La règle**, à un seul endroit (`Bilans.gainsDe`) :
- à N reps, une période vaut la charge la plus lourde tenue à N reps **ou plus** ; la hausse se juge là-dessus ;
- le gain cité part et arrive d'une série réelle, que rien de plus long n'a dépassée, et qui vaut au moins 80 % de la meilleure de sa période :
  `Modele.vraiesSeries`, la règle des médailles (`PART_D_UNE_VRAIE_SERIE`, une convention) ;
- sans série de ce genre des deux côtés, l'exercice n'est pas cité.

Avec un lest ou une aide, le corps n'est pas connu ici : seule la première garde joue.

« Ton parcours » (`Parcours.aRepsEgales`) garde sa règle : il juge sur tous les nombres de reps en commun, et sa référence chiffrée est figée.

Tests : `tests/unit/v2-bilans.test.js`.

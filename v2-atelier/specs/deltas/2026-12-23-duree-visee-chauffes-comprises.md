# La durée visée compte les échauffements

Complète : MOTEUR-PROGRESSION-V2.md

**Décision d'Aurélien (23/12/2026)** : « 60 minutes maximum, c'est avec l'échauffement ». Elle remplace son choix du 20/12 (la durée dite
comptait les chauffes, la construction non). « J'ai de la marge » ne change pas. Base : `recherche/deductions-du-coach/NOTE-DUREE-VISEE-23-12.md`.

- Quand une limite de temps est déclarée (`Moteur.cibleDuProgramme` non nul : « maximum », « moins de temps », « ça varie »), le programme se
  construit avec les chauffes que la règle posera (la même lecture que l'aperçu, `chauffesPrevuesDeLaRoutine` sur `planDeSeance`) et avec le
  temps par série mesuré sur la personne. Aucune règle de chauffe de plus : la règle unique de `propositionDeChauffes` est lue, jamais recopiée.
- Compte neuf, aucune charge connue : le plan d'aperçu annonce le NOMBRE de chauffes (`x.chauffesAttendues`, `Moteur.chauffesSansCharge`, un
  plancher « peu de temps » ; la charge repère de 100 kg n'est jamais affichée ni écrite). Les isolations à 9 reps et plus n'en comptent aucune.
- `equilibres.js` et `deraille.js` lisent toujours la routine écrite (un exercice pas encore ajouté n'a pas de plan).
- Limite connue : un programme à 45 minutes reste souvent trop long (la mesure est donnée à Aurélien avec la PR).

Tests : `tests/unit/v2-duree-visee-chauffes-comprises.test.js`, `v2-vraie-duree.test.js`, `v2-programme-construit-apercu.test.js`.

## Ce que dit l'aperçu

**Remplacé le 30/12/2026** pour un programme que le coach construit (`2026-12-30-la-limite-de-temps-tient.md`) : la limite tient, il retire aussi de grands mouvements. Ce qui suit vaut pour les séances de la personne.

- Séance encore plus longue que la limite : « Tu as dit 45 min au maximum, mais Haut prend environ 52 min, échauffements compris. Je n'ai pas coupé plus : je garde les grands mouvements et un exercice par muscle. Avec 4 séances par semaine, tout tient en 45 min : ça se choisit dans « Refaire mon programme ». » Le remède est vérifié en reconstruisant (`2026-12-24-remede-du-depassement.md`).
- Muscle passé sous 4 séries par la coupe, pour les buts sans cibles : « Pour tenir 45 min, les biceps ont moins de 4 séries par semaine. »

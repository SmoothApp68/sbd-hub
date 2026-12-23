# Le temps restant dit juste

Complète : MOTEUR-PROGRESSION-V2.md « Delta du 23/12/2026 — un imprévu en séance »

Cinq défauts relevés par la relecture du soir du 23/12 (SEQ-1 à SEQ-5), tous nés du temps restant en séance. Aucune règle du coach nouvelle, aucune
charge, aucun invariant. Corrections validées par le coordinateur (23/12).

- **Une chauffe pas cochée d'un exercice entamé n'est plus à faire** (SEQ-2). On ne s'échauffe pas après le travail : dès qu'une série placée après
  elle dans l'exercice est faite, une ligne d'échauffement vide ne compte plus dans ce qui reste (`Seance.resteAFaire`, `nombreDeSeriesAFaire`). Elle
  reste à l'écran et la coupe ne la touche pas. Avant : deux exercices finis sans cocher leurs chauffes ajoutaient 15 minutes au temps restant.
- **Ce qui reste se lit au vocabulaire des routines** (SEQ-1). Une série de séance porte sa durée visée sous le nom de la base (`duree_cible_s`), que
  `Moteur.structureDeRoutine` ne lit pas : un tapis de 20 minutes valait 0. `resteAFaire` convertit par la table des routines
  (`Routines.enSaisie`, la seule) ; `lignes` garde les séries de la séance au même rang. Une séance neuve et sa routine ont la même durée (test).
- **Une série de test compte dans le temps et ne part jamais** (SEQ-3). `test` n'est pas un type de routine : par la même table, elle compte comme
  une série de travail (son temps est dû), et un exercice dont un test reste à faire est exempté de la coupe (`resteAFaire().exemptes`, passé à
  `Moteur.raccourcirRoutine` comme une priorité). La semaine d'un muscle compte ce test comme une série du jour : un arrondi accepté, l'exercice
  n'étant jamais coupé.
- **Rien ne part : la carte le dit, rien ne s'écrit** (SEQ-4). Quand tout ce qui reste est protégé (une priorité, la semaine d'un muscle, un test),
  `Moteur.carteRaccourcir` rend `rien: true`, « Je n'ai rien à retirer », « Au plus court : N min (estimation). », sans ligne ni « Raccourcir » ;
  `Rendu.rendreCarteRaccourci` ne montre qu'un bouton, « Garder la séance ». Les deux portes lisent la même carte (« J'ai peu de temps » au
  démarrage, le temps restant en séance). `Seance.appliquerLeRaccourci` rend la séance telle quelle, sans geste `raccourci`, quand rien ne change.
- **Un remplaçant tient la place de sa ligne de routine** (SEQ-5). « Machine prise » ou « Remplacer », puis « Je manque de temps » qui retire le
  remplaçant : la fin de séance proposait de retirer l'exercice d'origine de la routine. Le remplaçant garde, dans un champ à part (`place_de`), la
  ligne dont il tient la place quand l'ancien disparaît ; `routine_exercise_id` reste vide (ce n'est plus cette ligne : ni sa note, ni ses reps).
  Un remplaçant remplacé la transmet. Lu par la coupe seulement (`ligneTenue`, dans `Seance.appliquerLeRaccourci`) : la ligne entre dans
  `raccourcie.retires`, comme pour un exercice retiré sans remplacement.

**Laissé de côté, noté.** Après « Machine prise » sans coupe, la fin de séance propose « retiré A, ajouté B » dans la routine, comme après
« Remplacer ». Une machine occupée est un dépannage du jour : la question de fin pourrait ne rien proposer dans ce cas (le geste `machine_prise` le
dit). Non changé ici : c'est la question de fin, relue le même jour (ROU-2).

**Limite connue.** `raccourcie` vit dans le brouillon du téléphone, pas en base : une séance reprise sur un autre appareil ne sait plus ce que la
coupe a retiré (vrai aussi pour « J'ai peu de temps »).

Tests : `tests/unit/v2-imprevu-temps-restant.test.js` (« le temps restant dit juste »), `tests/unit/v2-lot-256.test.js` (un seul bouton), banc de
séance `[salle]` (la carte à l'écran).

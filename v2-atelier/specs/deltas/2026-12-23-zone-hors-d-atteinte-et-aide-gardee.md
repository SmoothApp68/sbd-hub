# Une zone hors d'atteinte à la plus petite charge, et l'aide qui reste après deux zéros

Complète : MOTEUR-PROGRESSION-V2.md §9.10 (le report de zone, I143) et §9.35 ; suite de `2026-12-23-reprise-a-la-plus-petite-charge.md` et `2026-12-23-zero-rep-la-suite.md`.

## Changer de zone quand rien n'est assez léger

**Défaut** (simulation, 7 nouvelles zones sur 38, 5 ratées) : 20 kg × 2 à la barre vide, le plan passe en 9 à 12 reps, le coach demandait « 20 kg × 9, un peu en dessous pour démarrer ».
L'estimation tombait sous 20 kg, la charge remontait à la plus petite du matériel, et les 9 reps restaient.

**Règle.** Si le bas de la zone reste hors d'atteinte à cette charge, même sans réserve, il n'y a pas de report (`Moteur.reportDeZone` rend `null`) : même charge, une rep de
plus, « vers tes 9-12 », comme à la reprise. Si le bas de la zone est faisable, ou s'il existe plus léger, rien ne change.

**Reste** : un autre exercice ou une barre plus légère, c'est le chantier « Barre trop lourde ».

## Deux zéros de suite dans la séance

**Défaut** (essai en ligne) : aux tractions, « 0 au lieu de 10 · Avec un élastique » disparaissait après une deuxième série à 0. La règle « seule la première série parle » vise la
fatigue ordinaire (10, puis 7) ; ici rien n'est encore passé. **Règle** : tant que toutes les séries faites sont à 0 rep, l'aide reste sous la dernière.

Sur une machine d'aide, la question du départ dit « Ton aide habituelle ? ».

## « Trop lourd » dit à qui a fait ce que le coach demandait

**Défaut** (simulation, 24 fois dans 5 vies de débutant sur 120) : de 2 à 4 kg, le coach demande 4 kg × 8 sous une zone 9-12 (le plancher d'un gros cran, §9.7). La personne les fait, sans noter
l'effort, et lit « 4 kg × 8 la dernière fois : trop lourd. Je cherche ta charge. », puis retourne à 2 kg, jusqu'à neuf fois de suite. Le jugement d'une séance (`jugerLaCharge`) connaissait ce
plancher ; la recherche rouverte (`chargeARechercher`) comptait tout ce qui est sous la zone comme raté.

**Règle.** UNE lecture de « sous combien de reps une charge est-elle ratée », `Moteur.repsAttendues` (le bas de la zone, ou le plancher du gros cran tant que la charge n'y a pas tenu), lue par les
deux. La recherche ne l'applique qu'aux séances qui ont reçu une consigne (`sousConsigne`) : pendant la recherche, rien n'a été demandé à cette charge. Et deux séances sous la zone où une rep a
été gagnée (10 kg × 6, puis × 7) ne disent pas « trop lourd », comme `jugerLaCharge`. La consigne ordinaire suit : « Une rep de plus : 4 kg × 9. »

**Reste** : après une décharge, « Tu restes à 10 kg × 7 » fait comme demandé compte encore comme une séance sans rep gagnée (1 cas, vie 1107).

Tests : `tests/unit/v2-charge-trouvee.test.js`, `tests/unit/v2-lot-256.test.js`, `tests/unit/v2-seance-jugee.test.js`, `tests/unit/v2-zero-rep-la-suite.test.js` ; mutations : `tests/banc/mutations-zero-rep-la-suite.json`.

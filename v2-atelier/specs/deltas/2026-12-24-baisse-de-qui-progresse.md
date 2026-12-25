# Le coach ne baisse pas la charge de qui progresse

Complète : MOTEUR-PROGRESSION-V2.md (I321) et `2026-12-24-une-charge-qui-n-avance-pas.md`, dont deux cas étaient faux en ligne (relecture de nuit, NCO-1 et NCO-2).

## Un gain est une rep de plus sur n'importe quelle série

Le compte des séances sans gain lisait la meilleure série et les deux premières. Une rep gagnée sur la troisième ne comptait pas : 82,5 kg × 8, 8, 6, puis 8, 7, 6, puis 8, 8, 8 faisait baisser la charge le jour
de la meilleure séance. `seancesSansGain` compare aussi le total des reps, à nombre de séries égal (les premières séries communes), avec CHAQUE séance de la suite : égaler n'est pas dépasser, et une série
ajoutée n'est pas une rep gagnée.

## Une séance se juge dans la zone où elle a été demandée

Trois séances à 25 kg × 8 demandées et réussies en 6-8 comptaient comme ratées dès que la zone passait à 9-12. Une séance d'une autre zone coupe maintenant la suite (`suiteACetteCharge`, `autreZone`) : un
changement de zone repart à neuf, comme une charge quittée.

La zone qu'une séance a reçue est un fait, écrit dans ses paris de consigne (`fondement.zone` de `predictions`, et non `borne_basse` : delta du 25/12/2026, une colonne de plus dans la lecture légère `Donnees.seancesAvecPari`). Elle vaut pour un choix sur
l'exercice, un bloc, une ligne de routine modifiée (que rien d'autre ne date) et la zone automatique. Sans pari lu : la zone choisie ce jour-là ; sans choix daté : la séance n'est pas écartée.

## Le récap de fin

Trois tractions à 0 rep s'affichaient en cardio (NCO-3) : le filtre lit `Modele.compteAuVolume`, comme la liste des exercices faits.

**Reste, côté base** (avec la prochaine migration du social) : `groupe_recap_de` et `groupe_detail_membre` comptent encore les séries à 0 rep, comme l'activité de guilde.

Tests : `tests/unit/v2-baisse-de-qui-progresse.test.js` ; mutations : `tests/banc/mutations-baisse-de-qui-progresse.json`.

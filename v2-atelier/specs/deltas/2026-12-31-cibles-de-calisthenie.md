# Calisthénie : le maximum dit compte, et la poussée ne reste plus vide

Complète : MOTEUR-PROGRESSION-V2.md (§9.35), deltas/2026-12-26-table-de-depart-au-poids-du-corps.md, deltas/2026-12-24-calisthenie-semaine-par-seances.md

## 1. « 22 pompes » dites, 5 demandées, puis « 21 reps ? La cible : 5. »

**La cause.** Le nombre dit choisissait la version, jamais les reps : toute marche de départ recevait 5. Et 3 tractions dites en recevaient 5 aussi. La question sur la saisie prenait ensuite ce 5 pour
ce que la personne sait faire.

**La règle.**
- Un maximum dit pour CE mouvement (tractions, pompes au sol, dips) donne les reps de départ, une seule fonction, `Moteur.repsDepuisLeMax` : petit max (5 ou moins), la moitié, 1 au moins ; sinon 70 %,
  12 au plus (le plafond du but). 22 pompes : 12. 7 tractions : 5. 3 tractions : 1.
- Un nombre dit pour les pompes au sol ne dit rien d'une autre version (mains ou pieds surélevés) : 5, comme avant. Rien de dit : 5.
- Dès la première séance, la première série décide (`consigneDuCorps`), rien ne change là.
- La toute première fois au poids du corps, tous buts, les reps du programme sont un départ : « N reps ? » ne se demande pas jusqu'à 30, le plus haut plafond des buts (ou 2,5 fois la cible si c'est plus).
  « 100 » pour « 10 » se demande toujours. Ensuite, la borne d'avant.

**Preuve.** Aucune étude, et les coachs lus ne parlent que de tractions. 5 ou moins : 5 séries de 1 pour un maximum de 1 à 5, jamais plus de la moitié (guide des Marines) ; de 2 à 3 reps pour qui en tient 5 (Built With
Science). Au-dessus : *convention*, 70 %. Gravitus le dit à partir de 8 tractions, en 4 ou 5 séries ; les Marines restent bien plus bas (un quart à un tiers) ; Built With Science garde 2 reps, ce que 70 % fait
dès 6. Un contradicteur l'a relu le 31/12.

## 2. Sans barres parallèles : 18 séries de tirage, 9 de poussée

**La cause.** Sans barres, la place des dips va aux pompes piquées, fermées à qui n'a pas dit au moins 8 pompes (26/12). La recherche d'un remplaçant écarte les marches d'une échelle ; or les pompes piquées
étaient le seul candidat au poids du corps. La version du dessous, prévue par la table du 26/12 (développé à l'élastique), n'était donc jamais lue. La place restait vide.

**La règle** (`pousseeSansBarres`). La place dépend de ce que la personne a :
- une charge possible (haltères à la maison) garde la place, comme avant : le développé au-dessus de la tête travaille plus les épaules ;
- sinon, des dips sur banc et du développé à l'élastique, ce qu'elle fait déjà passe devant, à ses reps ;
- un élastique noté dans « Ma salle », ou un exercice à l'élastique déjà fait : le développé à l'élastique, comme aux autres buts ;
- sinon : les dips sur un banc ou une chaise, qui ne demandent rien. Le matériel « Poids du corps » se lit « Sans matériel, ou avec des élastiques » : il ne dit pas qu'elle en a un ;
- à 65 ans et plus, jamais les dips sur banc d'office (`Modele.pasDOffice`, propriété `epaule_en_arriere` : le bras chargé loin derrière le corps ; prudence, sans étude) : le développé à l'élastique, comme avant ;
- l'un refusé, l'autre prend la place, sauf à 65 ans et plus si elle n'a jamais fait de dips sur banc : la place reste vide, comme avant ; jamais les pompes piquées.
« Me ménager » règle l'effort, pas le choix des exercices : rien à part ici.
Avec 8 pompes dites ou faites : les piquées, comme avant.

Essayé et abandonné : une deuxième pompe facile (sur les genoux). Deux versions du même mouvement dans une séance sont interdites (I311). Les dips sur banc travaillent surtout les triceps : fiche des exercices
par cœur, famille 07, « à la maison, sans rien » (*raisonnement*) ; les épaules y travaillent moins qu'avec un développé.

**Mesuré.** 840 programmes (matériel, ancienneté, âge, pompes, dips, séances) : 60 avaient au moins 3 séries de poussée de moins que de tirage, 0 après, avec ou sans élastique : de 3 à 6 séances, sans limite de temps. Avec 2 séances ou une limite, des écarts de 3 séries ou plus restent (118 cas sur 432 à la relecture,
173 avant). Aucun autre compte de séries ne bouge. Un programme déjà créé
ne change pas.

## Pourquoi 1 rep, et pas 2, pour un maximum de 3

2 reps, c'est les deux tiers du maximum : au-dessus de la moitié, le plafond des Marines, qui donnent 1 par série de 1 à 5 au maximum, puis des versions plus faciles. Built With Science demande de rester à 2 reps du
maximum : 3 donne 1. Le volume vient d'après : chaque séance finit par 2 séries de 3 tractions aidées (les Marines : 3 par série ; Hevy : 1 ou 2 strictes, puis 3 à 5 à l'élastique), plus le rowing. Deux séances
propres : une rep de plus. *Coachs*, aucune étude. Les Marines visent 90 à 180 reps par semaine, tractions et versions faciles, en plusieurs fois par jour : pas la même vie, on ne reprend pas ce total.

## Pas fait, noté

- Les tractions à l'élastique et le tirage à l'élastique sont encore supposés, comme avant (table du 26/12, tous buts). Sans élastique, la descente seule : à décider avec la table, pas ici.
- 30 pompes ou plus : le départ est pieds surélevés, dont la personne n'a rien dit, donc 5.
- 65 ans et plus, « Me ménager », 1 ou 2 au maximum : 1 par série (5 avant). Partir de la version aidée serait plus juste, mais change la table du 26/12.
- Aux autres buts, 3 tractions dites reçoivent les reps de la zone (9 en Muscle) : même famille, mais changer ces reps change la zone de l'exercice.
- Un mouvement sans chiffre (pont fessier, rowing inversé) part toujours de 5 ; la séance d'après suit la première série.

Test : `tests/unit/v2-cibles-de-calisthenie.test.js`.

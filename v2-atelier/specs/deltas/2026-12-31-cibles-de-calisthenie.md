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

**La règle.** La place prend cette version, comme aux autres buts, sauf si elle est refusée : alors rien, plutôt qu'une version trop dure. Avec 8 pompes dites ou faites : les piquées, comme avant.

**Mesuré.** 840 programmes (matériel, ancienneté, âge, pompes, dips, séances) : 60 avaient au moins 3 séries de poussée de moins que de tirage, 0 après. Aucun autre compte de séries ne bouge. Un programme déjà créé
ne change pas.

## Pas fait, noté

- 30 pompes ou plus : le départ est pieds surélevés, dont la personne n'a rien dit, donc 5.
- 65 ans et plus, « Me ménager », 1 ou 2 au maximum : 1 par série (5 avant). Partir de la version aidée serait plus juste, mais change la table du 26/12.
- Aux autres buts, 3 tractions dites reçoivent les reps de la zone (9 en Muscle) : même famille, mais changer ces reps change la zone de l'exercice.
- Un mouvement sans chiffre (pont fessier, rowing inversé) part toujours de 5 ; la séance d'après suit la première série.

Test : `tests/unit/v2-cibles-de-calisthenie.test.js`.

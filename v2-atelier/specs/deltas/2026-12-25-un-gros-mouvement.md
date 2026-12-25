# Un gros mouvement engage un grand muscle ou plie deux articulations

Complète : MOTEUR-PROGRESSION-V2.md (§9.18 étape 7, §9.27, §9.52).

## Le défaut

`Moteur.estPolyarticulaire` comptait les muscles d'une fiche : trois ou plus, « gros mouvement ». L'oiseau et le face pull listent trois muscles, tous à l'épaule. L'app leur donnait le repos
et les chauffes d'un gros mouvement : 2 séries de face pull prenaient 9 min 30 au lieu de 5 min 30, donc premiers absents d'une séance courte. Relevé une première fois le 16/12/2026 (module M16 du métier de coach),
sans correction : la définition par `schema_mouvement` demandait des exceptions.

## La règle

Un gros mouvement (`estPolyarticulaire`) : au moins trois muscles au catalogue, **et** un muscle moteur de la poussée, du tirage ou des jambes parmi les principaux (pectoraux, avant de
l'épaule, grand dorsal, quadriceps, ischio-jambiers, fessiers) **ou** deux articulations qui bougent.

Les articulations se lisent sur les muscles principaux et secondaires (`ARTICULATIONS_DES_MUSCLES`), jamais sur les stabilisateurs : ils tiennent la position, ils ne bougent pas la charge.
Un muscle absent de la table compte pour la sienne : un exercice n'est jamais pris pour un petit parce que l'app ne connaît pas un muscle. Un test vérifie que tous ceux du catalogue y sont.
C'est la définition courante des coachs : la NSCA sépare les exercices principaux (grands muscles, plusieurs articulations) des exercices d'assistance. L'avant de l'épaule est dans la liste
parce que le poirier et la marche sur les mains portent tout le corps : sans lui, ils devenaient de petits exercices.

## Tous les lecteurs suivent, avec une seule fonction

- Repos conseillé, chauffes, durée estimée, réserve d'une isolation, dégressive : comme toute isolation.
- Ordre d'une séance et coupe d'une séance : après les gros mouvements.
- Supersets d'une séance raccourcie (§9.18, étape 4) : un face pull peut s'enchaîner avec son voisin. À temps gagné égal, la paire qui partage le moins de muscles (principaux et secondaires,
  `musclesPartages`) : élévation latérale + curl avant oiseau + élévation latérale, où les trapèzes servent aux deux. Sans autre voisin libre, cette paire reste possible (6 séances sur 720).
- Remplaçant : la zone du remplaçant n'est plus imposée, comme pour toute isolation.
- Au-delà de la charge la plus lourde de la salle : la fourchette peut monter à 15 reps, comme toute isolation.
- Sortie du statut débutant : l'oiseau et le face pull ne comptent plus parmi les mouvements qui montent encore. Le statut se lit sur les vrais gros mouvements.
- Les repos déjà écrits dans une routine ne bougent pas.

## Ce qui change

39 exercices de force sur 672 passent en isolation, et 6 tenues L-sit et V-sit : 12 pour l'arrière d'épaule (oiseau, face pull, élévations en Y), 21 pour les abdos (planches, relevés de jambes suspendus, roue),
3 abductions, 3 isolés (élévation latérale poitrine appuyée, shrug Kelso, développé cubain). Aucun ne passe dans l'autre sens.

Restent de gros mouvements : hip thrust et pont fessier (un grand muscle), dips triceps, rowing debout, rowing oiseau (épaule et coude), poirier, trépied, marche sur les mains.

- Repos conseillé d'un face pull × 15 : 1 min 30 au lieu de 2 min. Les coachs lus disent 1 à 2 min pour une isolation (Nippard ; Stronger by Science).
- 700 programmes construits (cinq buts, 140 chacun), avant et après : 114 changent, aucun en Forme. Séances au-dessus du temps déclaré : 54 avant, 53 après en Muscle, aucune de plus ailleurs.
- Force et muscle : 70 programmes sans exercice direct pour l'arrière d'épaule avant, 55 maintenant ; 44 puis 49 sans exercice direct pour les triceps.
- Le muscle le moins servi de la semaine gagne dans 21 programmes et perd dans 2.

## Le coût, connu et gardé

Quand une séance de 45 ou 60 minutes n'a qu'une petite place, elle sert le muscle le plus loin de sa cible (`Cibles.remplir`, inchangé). Avant, le face pull n'y tenait pas, compté trop long, et la place
allait aux triceps, à l'écarté ou aux mollets. Maintenant il y tient, et il la prend quand l'arrière d'épaule est le plus en retard : 11 cas passent sous 4 séries (5 triceps, 2 mollets, 2 abdos,
1 pectoraux, 1 arrière d'épaule), 18 en sortent (dont 13 arrière d'épaule). Le manque de place lui-même, à 45 et 60 minutes, est une question à part.

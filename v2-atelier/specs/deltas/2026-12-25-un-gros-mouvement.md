# Un gros mouvement engage un grand muscle ou plie deux articulations

Complète : MOTEUR-PROGRESSION-V2.md (§9.18 étape 7, §9.27, §9.52).

## Le défaut

`Moteur.estPolyarticulaire` comptait les muscles d'une fiche : trois ou plus, « gros mouvement ». L'oiseau et le face pull listent trois muscles, tous à l'épaule. L'app leur donnait le repos
et les chauffes d'un gros mouvement : 2 séries de face pull prenaient 9 min 30 au lieu de 5 min 30, donc premiers absents d'une séance courte. Relevé une première fois le 16/12/2026 (module M16 du métier de coach),
sans correction : la définition par `schema_mouvement` demandait des exceptions.

## La règle

Un gros mouvement (`estPolyarticulaire`) : au moins trois muscles au catalogue, **et** un grand muscle parmi les principaux (pectoraux, grand dorsal, quadriceps, ischio-jambiers,
fessiers) **ou** deux articulations qui bougent.

Les articulations se lisent sur les muscles principaux et secondaires (`ARTICULATIONS_DES_MUSCLES`), jamais sur les stabilisateurs : ils tiennent la position, ils ne bougent pas la charge.
C'est la définition courante des coachs : la NSCA sépare les exercices principaux (grands muscles, plusieurs articulations) des exercices d'assistance.

Une seule fonction, tous ses lecteurs suivent : repos conseillé, chauffes, durée, ordre, coupe d'une séance, supersets, dégressive, réserve d'une isolation.

## Ce qui change

40 exercices sur 672 passent en isolation : 12 pour l'arrière d'épaule (oiseau, face pull, élévations en Y), 21 pour les abdos (planches, relevés de jambes suspendus, roue), 3 abductions, et
4 isolés (élévation latérale poitrine appuyée, shrug Kelso, halo, développé cubain). Aucun ne passe dans l'autre sens.

Restent de gros mouvements : hip thrust et pont fessier (un grand muscle), dips triceps, rowing debout, rowing oiseau (épaule et coude).

- Repos conseillé d'un face pull × 15 : 1 min 30 au lieu de 2 min. Les coachs lus disent 1 à 2 min pour une isolation (Nippard ; Stronger by Science).
- Les repos déjà écrits dans une routine ne bougent pas.
- Force et muscle, 140 programmes construits : 70 sans exercice direct pour l'arrière d'épaule avant, 55 maintenant ; 44 puis 49 sans exercice direct pour les triceps. Le temps gagné sert
  l'arrière d'épaule ; le manque de place à 45 et 60 minutes reste une question à part.

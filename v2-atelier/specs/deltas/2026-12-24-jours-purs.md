# Les jours « pousser » et « tirer » restent purs

Complète : MOTEUR-PROGRESSION-V2.md

L'équilibrage ajoutait une place dans la séance la moins chargée, sans lire son type : un rowing le jour « pousser », un développé incliné le
jour « tirer ». Les gabarits d'un jour pur (3e élément `JOUR_PUR`) marquent leurs lignes (`jourPur`) ; une place ajoutée n'y va que si la
plupart de ses muscles principaux sont ceux que ces lignes travaillent (`construction-par-cibles.js`, `poserUnePlace`). Sinon elle va
ailleurs, ou la série monte sur une ligne déjà là.

## Les séries par muscle (24/12, rejouées sur 648 programmes PPL)

- Un jour « tirer » accepte aussi le côté de l'épaule, et les trois types acceptent le tronc (`aussi` dans le gabarit).
- L'équilibre tirage / poussée ne se paie plus en faisant sortir un muscle de sa plage (semaine à jours purs seulement).
- La promesse des séries passe avant le jour pur : quand des jours purs laissent un muscle plus bas sous sa plage que des jours mêlés (priorité, séance
  courte), le programme garde ses jours mêlés (`construireAvecFaits`). Sur 648 programmes PPL : aucun muscle ne sort de sa plage à cause de ce delta.
  Restent mêlés : presque toujours le PPL à 3 séances (chaque muscle n'a qu'un jour) et une partie des 5-6 séances courtes ou avec priorité.
- Un muscle à zéro série se sert même si la priorité en a mis un autre au-dessus de son plafond (abdos du débutant avec une priorité bras ou fessiers).

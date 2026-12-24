# Les jours « pousser » et « tirer » restent purs

Complète : MOTEUR-PROGRESSION-V2.md

L'équilibrage ajoutait une place dans la séance la moins chargée, sans lire son type : un rowing le jour « pousser », un développé incliné le
jour « tirer ». Les gabarits d'un jour pur (3e élément `JOUR_PUR`) marquent leurs lignes (`jourPur`) ; une place ajoutée n'y va que si la
plupart de ses muscles principaux sont ceux que ces lignes travaillent (`construction-par-cibles.js`, `poserUnePlace`). Sinon elle va
ailleurs, ou la série monte sur une ligne déjà là.

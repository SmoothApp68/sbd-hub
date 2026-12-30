# Calisthénie : un seul rowing par séance

Complète : MOTEUR-PROGRESSION-V2.md (§9.35), deltas/2026-12-26-table-de-depart-au-poids-du-corps.md

**Ce qui n'allait pas.** Une séance de calisthénie pouvait porter deux rowings, que l'app s'interdit (I311 : un exercice par mouvement et par séance).
Deux chemins, à tout âge, sans qu'on ait rien fait de particulier pour le premier :
- la personne tient déjà le rowing inversé pieds surélevés et ne fait pas encore de traction : le rowing inversé simple s'ajoutait en plus ;
- elle a refusé les tractions aidées : la place des tractions prenait un rowing, à côté du rowing qui a déjà sa place.

**La cause.** Le départ des tractions (« Où tu en es ») cite aussi le rowing inversé. Le programme le lisait comme une marche des tractions, alors que `cal_rowing` le place toujours.
Et sans tirage vertical possible, le choix ordinaire passe au rowing voisin.

**La règle.**
- Une place ne prend jamais la marche d'une autre échelle (`departsDeLEchelle`). « Où tu en es » affiche la même chose qu'avant.
- Le remplaçant d'une place de tirage est du même sens : vertical pour les tractions, horizontal pour le rowing.
- Aucun tirage vertical possible : la place des tractions reste vide, le rowing garde la sienne. Jamais la descente seule d'office à 65 ans et plus.
- « Tractions, puis leur version aidée » (1 à 4 tractions) ne change pas : c'est voulu.

**Mesuré.** 103 950 programmes (matériel, ancienneté, âge, refus, historique) : 16 536 avec un doublon avant, dont 16 320 de rowing ; 0 rowing en double après.
Sans refus et sans ce passé, aucun programme ne change. Un programme déjà créé ne bouge pas.

Test : `tests/unit/v2-calisthenie-un-seul-rowing.test.js`.

# La reprise à la plus petite charge du matériel

Complète : MOTEUR-PROGRESSION-V2.md §9.9 (« La reprise longue vise le bas de la zone », I204, I205).

**Défaut** (simulation, graine 1077) : 20 kg × 5 à la barre vide, zone 9 à 12, retour après une longue pause. « On repart au bas de ta zone, 20 kg × 5 ». Le bas de la zone
demanderait plus léger que 20 kg ; la charge remontait à 20 (rien de plus léger), et la règle « pas de rep de plus à une charge faite à fond » ramenait 9 reps à 5.

**Règle.** Quand l'estimation au bas de la zone tombe sous la charge de travail et que le matériel n'a rien de plus léger, il n'y a pas de repli : la charge de travail, sans rep de
plus, et la phrase qui va avec (« on reprend à ta charge de travail, sans rep de plus »). I204 n'y réclame plus la marque du bas de la zone.

**Reste** : une personne qui n'atteint pas sa zone à la charge la plus légère a besoin d'un autre exercice ou d'une barre plus légère ; c'est le chantier « Barre trop lourde ».

Test : `tests/unit/v2-reprise-vise-la-zone.test.js`.

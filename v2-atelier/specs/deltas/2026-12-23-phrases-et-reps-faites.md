# Les phrases disent les reps faites, et la séance ouverte suit la carte de la décharge (23/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md §9.2 ter, §9.9, §9.13, §9.28 et VOIX-DU-COACH-V1.md

Cinq défauts relevés sur des séances simulées. Aucune charge ni aucune cible ne change.

| Ce que l'app disait | La cause | Ce qu'elle dit |
|---|---|---|
| « Une rep de plus : 60 kg × 11 » après 11, 10, 10 | « de plus » se comptait depuis le niveau validé, qui n'est pas un nombre fait | « À toutes tes séries : 60 kg × 11 » dès qu'une série a déjà fait la cible (`verbeDeLaConsigne().partout`, relu par I162 et I164) |
| « Tu restes à 32 kg × 4 » quand la fois d'avant demandait 3 | au retour d'une décharge, la cible est reconfirmée ; la relecture de cette consigne l'ignorait (`consigneDeLaSeance`) et ignorait aussi l'isolation | « Une rep de plus : 32 kg × 4 » : la relecture passe `reconfirme` et `isolation`, comme le calcul du jour |
| « Tu fais 8 reps d'habitude » après des séries de 10 | l'habitude dite était celle qui choisit la zone, bornée par la consigne suivie | les reps faites ; hors de la zone, la suite dit pourquoi elle ne bouge pas : « au-dessus, c'est la charge qui monte, pas la zone » (`horsDeLaZoneSuivie`, aussi dans le menu des zones) |
| « Pas encore au haut de ta zone : une rep de plus, 28 kg × 9 » en 6-8 | la phrase ne regardait pas le niveau | « Ta charge de travail est au haut de ta zone : … » dès que le niveau y est |
| « Continuer » dans une séance ouverte : 2 séries au lieu de 4 ; « Décharge » : 4 lignes devant « 2 séries au lieu de 4 » | la réponse s'écrivait sans toucher aux séries | « Décharge » retire les lignes en trop (`Plan.lignesARetirer`) ; « Continuer » rend celles que la création avait retirées, à leur place |

Les lignes retirées par une semaine allégée se gardent sur l'exercice (`allegees`, dans le brouillon seulement : `Seance.allegerSeries`,
`Seance.rendreSeriesAllegees`). Une série faite ne bouge jamais. Une séance raccourcie ensuite (« un imprévu ») les oublie.
La réponse vaut pour la semaine : deux programmes en cours dont la décharge tombe la même semaine reçoivent la même (`invitationDeDecharge().blocs`) ; avant, l'écran
disait « Semaine normale » pour l'un et « Décharge » pour l'autre. Un exercice remplacé avant la réponse garde ses lignes d'alors.

Tests : `tests/unit/v2-phrases-et-reps-faites.test.js`, `tests/banc/mutations-phrases-et-reps-faites.json`.

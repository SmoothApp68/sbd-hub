# « Je fais 3 tractions d'affilée » : le programme ne peut pas en demander 9

Complète : MOTEUR-PROGRESSION-V2.md (§9.35), deltas/2026-12-23-combien-de-tractions.md, deltas/2026-12-31-cibles-de-calisthenie.md

**Avant.** La réponse à « Combien de tractions fais-tu d'affilée ? » choisissait l'exercice (3 ou plus : les tractions), jamais les reps. Muscle, Force et muscle : 3 × 9. Force : 3 × 7. Forme : 3 × 10.

**La règle.** Tant que l'exercice n'a jamais été fait, sa ligne ne dépasse pas ce que le maximum dit permet : `Generateur.sousLeMaximumDit`, sur la même fonction que la calisthénie (`Moteur.repsDepuisLeMax`).

| Tractions dites | Muscle, Force et muscle, Forme | Force |
|---|---|---|
| 3 | 2 × 1, puis 2 séries avec une aide | 2 × 1, puis 2 séries avec une aide |
| 4 | 2 × 2, puis 2 séries avec une aide | 2 × 2, puis 2 séries avec une aide |
| 5 | 2 × 2, puis 2 séries avec une aide | 3 × 4 |
| 7 | 3 × 5 | 3 × 5 |
| 10 | 3 × 7 | 3 × 7 |
| 14 et plus | comme avant | comme avant |

**L'aide** (`aideDerriere`) : la machine, sinon l'élastique, sinon les négatives (jamais d'office à 65 ans et plus) ; jamais celle qu'elle refuse. Toutes refusées : les trois séries restent. C'est la règle des petits maximums, décidée le 23/12 (deux séries du
vrai geste, puis la version plus facile), appliquée dès le premier jour : sans elle, la semaine n'avait que 3 reps de tirage vertical, et le coach ne proposait la version plus facile qu'à la troisième séance. Une
série de dos en plus dans la séance. Les deux lignes sont une seule place : `aideDe` le dit à I311 ; I320 accepte 1 ou 2 reps quand le maximum dit l'explique.

**Avec une limite de temps** (30, 45, 60 min). La coupe voyait deux exercices et retirait l'aide : il restait 2 × 1 traction, seules. La paire est une seule place. Si la limite la sépare, ou la retire en entier, la semaine est
refaite avec l'aide seule, aux reps du but (`Generateur.paireRompue`, `aideSeule`, lu par `construireAvecFaits`). L'aide suit ses tractions, ou le superset où elles sont (tractions et développé incliné enchaînés, puis l'aide). La calisthénie garde sa propre
table (26/12). Mesuré sur 384 programmes (sans limite, 30, 45, 60 min) : aucune traction raccourcie sans aide, aucun tirage vertical perdu, aucune séance au-delà de la limite.

**Tractions en priorité, 30 min : choix écrit.** Même alors, l'aide seule peut prendre la place (30 programmes sur 324 au rejeu de la relecture). Avec 3 à 5 tractions au maximum, une seule ligne de vraies tractions donnerait 2 à 6 reps
dans la séance ; avec l'aide, elle travaille le même mouvement aux reps du but, et baisse l'aide peu à peu. Avec plus de temps, les vraies tractions sont là.

**Ce que la paire déplace.** L'aide compte pour le dos et les bras : sans limite de temps, d'autres lignes bougent un peu (un curl passe de 4 à 3 séries) et un petit exercice peut partir. Total de la semaine : 2 séries de moins à 2 de plus (3 de moins au plus avec une limite).

**La zone.** 9 reps se rangent en hypertrophie, 1 à 5 en lourd : un repos plus long, ce qu'il faut à des tractions près du maximum. Ce qui monte ensuite ne vient pas de la zone mais de la première série (`consigneDuCorps`,
bornes du but). Le travail pour le muscle est dans les séries aidées, aux reps du but.

**Preuve.** *Coachs*, aucune étude : guide des Marines (1 par série de 1 à 5 au maximum, jamais plus de la moitié, puis des versions plus faciles), Hevy (1 ou 2 strictes, puis 3 à 5 à l'élastique). 70 % au-dessus : *convention*.
Un contradicteur l'a relue le 31/12 ; l'aide dès le premier jour vient de lui.

**Mesuré.** 2 160 programmes (but, matériel, ancienneté, séances, tractions) avec le seul plafond : seules les lignes de tractions bougent. Sans réponse, rien ne change. Un programme déjà créé ne change pas.

## Noté, pas fait

- « Refaire mon programme » après une seule séance de tractions : la ligne revient aux reps du but, sans aide. En séance, le coach demande toujours d'après la dernière fois, jamais 9.
- Les tractions à l'élastique sont supposées à la maison, comme avant (table du 26/12).

Test : `tests/unit/v2-tractions-dites-tous-buts.test.js`.

# Une seule médaille, des types de records nommés

Complète : MOTEUR-PROGRESSION-V2.md §9.23 · BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · JEU-V1.md §4

**Pourquoi (Aurélien, 23/12/2026).** Or, argent et bronze classaient les exploits : une rep de plus au couché lourd valait un bronze, 1 kg de plus au leg
extension un or. « Une médaille, ça correspond juste au record. » Puis : « est-ce que toutes les médailles méritent d'être des médailles ? » et « plusieurs
types possibles, au moins c'est pas axé uniquement sur la force ».

**La règle** (`Modele.recordsBattus`). Une médaille = un FAIT ET au moins un TYPE.

- Le fait : jamais autant de reps à ce poids ou plus lourd, comparé à TOUTE LA VIE (la fenêtre de 12 mois des machines ne sert plus qu'au tableau de la
  fiche et aux bilans). Rien à la première séance de l'exercice. « Avant » est toujours une séance
  d'avant, jamais une autre série du jour : 110 × 3 puis 110 × 4 battent toutes deux les 105 kg d'avant, une médaille, « Avant : 105 kg ».
- Un seul disque, aucun rang. Au plus une médaille par exercice et par séance. Elle nomme tous les types battus ce jour-là, même par deux séries : 92 kg × 10
  (force estimée) puis 88 kg × 12 (meilleure série) font une médaille et deux noms.
- Un fait sans type n'est pas une médaille : il se dit d'une phrase au récap (« Aussi aujourd'hui »), rien n'est compté ni écrit.

| Type affiché | Quand |
|---|---|
| Charge la plus lourde | plus lourd que jamais, tout nombre de reps ; une charge portée aussi (marche du fermier, gainage lesté) |
| Moins d'aide | pareil, sur un exercice assisté |
| Plus de reps | plus de reps à la charge la plus lourde jamais faite |
| Reps au poids du corps | plus de reps, sans lest ni aide |
| Force estimée | série de 3 à 10 reps, au-dessus de toute estimation ET de toute charge à 1 ou 2 reps, au kilo affiché ; une telle série existe à une séance d'avant ; ni lest, ni aide, ni corps |
| Meilleure série | poids × reps (reps comptées jusqu'à 20) plus grand que toute série d'avant, si la série vaut au moins 80 % de la meilleure ; lest : au même poids de corps ; pas avec une aide |
| Première fois | une version plus dure ou une figure |
| Temps · Distance · Allure · Étages | plus long, plus loin, plus vite, plus haut que ce qui était noté avant |

Le dénivelé et la durée d'un exercice qui a une distance se disent d'une phrase, sans médaille. Jamais le volume d'une séance : ajouter des séries suffit à le battre.

**Statut.** Les types de charge sont ceux des applis de salle (Hevy : charge la plus lourde, max estimé, volume d'une série). 3 à 10 reps : les reps possibles à un
même pourcentage varient beaucoup quand la charge baisse (Nuzzo 2024). La garde des 80 % est une CONVENTION [K] : à volume égal, 40 à 80 % du max donnent une
prise de muscle proche, 20 % moitié moins (Lasevicius 2018, lu en résumé) ; aucune étude ne teste ce seuil.

**Où ça se lit.** Le nom du type est à côté de la médaille partout (récap, détail, bloc, mois, année, fil social), par `Modele.nomsDesTypes`. Le journal `records` ne
change pas, aucune migration : les types se calculent. Au fil, la médaille d'un ami se lit dans son journal, qui ne dit pas tout : « Nouveau poids » ou
« Plus de reps à ce poids » quand la raison n'y est pas ; une charge portée y dit « Distance » ou « Temps » avec sa charge, jamais « la plus
lourde » (la base ne rend pas l'ancien record). `faits.repartitionDesMedailles(corpus, debut, fin)` dit où tombent les médailles (type, exercice, groupe) : la seule source. Elle décrit
les médailles, jamais un point fort ou faible. Points du jeu : 30 par médaille, 20 avant le 11/12/2026 ; personne n'en perd.

**Précisions du 24/12.** Le plafond de 20 reps compare, il ne s'écrit jamais dans la ligne (« 30 kg × 25 »). Au bilan de l'année, le type écrit sous une médaille
est celui de la série affichée, avant ceux d'une autre série du même jour.

**Retirés** : les niveaux, « N ors gagnés, M encore en titre », la légende à trois lignes, les pastilles du mois.

Tests : `tests/unit/v2-une-seule-medaille.test.js`, `v2-records`, `v2-medailles-et-dates` ; mutations : `tests/banc/mutations-medailles-partout.json`.

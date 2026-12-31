# « Me pousser » monte dès la première séance, et une charge ratée ne revient pas

Complète : MOTEUR-PROGRESSION-V2.md §9.2 ter §9.14 §9.39 (et REGISTRE-INVARIANTS.md : I272, I116)

Deux choix d'Aurélien, 31/12/2026, après diagnostic.

## 1. « Me pousser » ne monte plus moins vite que « Normal »

**Racine.** La règle « Les chutes » du 25/11 retirait la montée une fois, en « Me pousser » seulement, quand la dernière série perdait 2 reps (`tenueDeFinRecue`). 85 kg × 13, 12, 11 : Normal demandait 87,5 kg, « Me pousser » restait à 85. Ce prix avait été accepté sur l'idée que Normal ne montait pas non plus dans ces cas : c'est faux.

- **Une première série au haut de la zone suffit** en « Me pousser », quelle que soit la petite baisse des suivantes. La tenue d'une séance est retirée, code compris.
- **Ce qui retient encore la charge** : une vraie chute (§9.2 bis), une séance à fond (§9.39), dans tous les rythmes.
- **Même racine, second endroit** (`plafonnerAFond`) : après une série à fond, si la règle prudente fait monter d'un cran, sa charge vient avec son état. Avant, l'état était repris et pas la charge.
- **Mesure.** Séances inventées à la barre, 8 280 comparaisons : « Me pousser » demandait moins lourd que « Normal » dans 741 ; après, 0. « Me ménager » ne dépasse jamais « Normal ».
- **Prix.** 305 personnes inventées, 26 séances : les séances avec une série sous la zone passent de 27 à 28 sur 100, la charge finale est la même (+12,2 %). Une simulation montre le code, pas un corps.
- **Appui.** Double progression, la première série décide (RippedBody). Coachs ; aucune étude ne compare.

## 2. Après un raté, continuer plus léger fait baisser la suite

**Racine.** Seul le bouton « Prendre 102,5 kg » laissait une trace. 115 kg × 1, « On passe à 102,5 kg », puis 102,5 tapé à la main, ou 60 kg × 15 : la série d'après redemandait 115.

- **Une série plus légère faite après « On passe à X » (ou « Pour finir aujourd'hui : X », ou la proposition sous un 0 rep) vaut « oui »** (`avecLesAllegements`, plan.js), dans tous les buts et tous les rythmes.
- **La suite est à la plus lourde** des deux : X, ou la charge qui vient d'être tenue dans la zone, sous la charge ratée. 115 × 1, X = 102,5 : 60 × 15 donne 102,5 ; 110 × 4 donne 110. Même règle qu'entre deux séances (delta « la charge demandée juge la séance »).
- **« Qu'est-ce qui t'a arrêté ? » sans réponse** : alléger répond « plus de force ». « On m'a interrompu » et « pas assez récupéré » gardent la charge, comme avant.
- **La charge ratée refaite et tenue** revient. Un raté corrigé en série réussie : plus rien ne baisse.
- **Ne change pas** : rien ne baisse tant qu'aucune série plus légère n'est faite ; un raté sous lequel le coach garde la charge ; s'alléger sans avoir raté.
- **La lecture ne s'écrit nulle part.** Ce que le coach avait dit est relu sur le plan de la séance arrêtée à la série ratée ; le « oui » est ajouté à la lecture de la séance, comme un « Prendre », pour le plan et ses vérificateurs. Une série corrigée le change toute seule.
- **Plusieurs ratés de suite** : la dernière parole du coach compte seule. Machine, 45 kg × 2 (« 35 »), 45 × 5 (« 40 »), puis 35 × 6 : la suite est à 40.
- **Une ligne faite ne bouge plus.** La série qui a fait baisser, et toutes celles d'après, gardent la ligne que l'écran leur montrait : leur pari est pris avant la validation. Le rejeu des lignes faites compare la charge du pari, plus seulement ses reps.
- **Limite, pas corrigée** : la charge plus légère ratée elle aussi sans être passée par « Prendre » (115 × 1, puis 102,5 × 1) laisse la suite à 102,5 une fois ; ratée là encore, le coach baisse. Après « Prendre », il baisse tout de suite.
- **La phrase** dit « La suite passe à 102,5 kg × 4 », plus « reste à 115 ». Quand la suite est à la charge qu'on vient de faire, elle s'arrête là, sans « tape 102,5 kg si tu restes à 102,5 kg ».
- **Appui.** Coachs : hors de la fourchette, on ajuste et on garde cette charge pour les séries restantes (RippedBody). Convention.

Test : `tests/unit/v2-plus-leger-apres-un-rate.test.js`. Mutations : `tests/banc/mutations-plus-leger-apres-un-rate.json`.

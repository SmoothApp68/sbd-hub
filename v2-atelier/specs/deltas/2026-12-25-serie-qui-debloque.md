# La série ajoutée quand un exercice cale : elle reste tant que ça monte — 25/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (§9.27 bis, §14.5, §14.7, §14.7 ter, §14.8)

**Décision d'Aurélien (25/12/2026, maquette validée)** : la série ajoutée au blocage reste tant que l'exercice avance. S'il cale, elle part, et le coach essaie autre chose à sa place.

**Le défaut.** La série de plus et la dégressive disparaissaient au premier progrès : ce qui venait de débloquer l'exercice était retiré aussitôt. Sans effet, la série restait et la
dégressive s'ajoutait par-dessus. Enfin, la place du muscle était relue à chaque séance et comptait la série ajoutée elle-même (I281 du 27/11) : chez une personne régulière, elle
s'arrêtait dès la deuxième semaine puis revenait par à-coups.

## La vie d'un essai

La série de plus, la dégressive et le repos plus long sont des ESSAIS. UNE fonction, `Moteur.vieDeLaMarche`, dit où en est chacun ; la ligne en plus, le niveau, l'escalier, les phrases et I281 la lisent.

| État | Quand | Ce que l'écran dit |
|---|---|---|
| à l'essai | pas encore de progrès, le délai court | « Série en plus : séance 2 sur 4. Ensuite, je la garde ou je la retire. » |
| gardée | une rep ou un cran de mieux avec elle | « Ton repère : 10 reps, puis 11 depuis la série en plus. Je la garde tant que ça monte. » |
| finie, sans effet | le délai est passé sans progrès | « Je retire la série en plus. 4 séances après, ton repère reste 27 kg × 12. » |
| finie, a eu son tour | gardée, puis l'exercice cale de nouveau | « Je retire la série en plus. 27 kg × 13 reste ton repère depuis 4 séances. », et l'étape suivante le jour même |
| finie avant | voir plus bas | sa raison, une fois |

- **Le délai** est le seuil de stagnation de la personne (`Moteur.seuilDeStagnation`), jamais un nombre à part. Il suit le seuil s'il monte.
- **Un fait, jamais une cause** : « depuis la série en plus », jamais « grâce à ».
- **Un nouveau tour** seulement après un nouveau progrès fait SANS elle.
- **La série gardée reste hors du niveau** (`periodesSerieDePlus`) : 9, 9, 9 puis 6 en fatigue vaut 9. Sinon elle fabriquait elle-même le blocage suivant.
- **Fin avant l'heure** : la zone change dans la même routine ; reprise après une pause ; bloc où l'effort monte ; sèche ; charge qui repart plus bas parce qu'elle était hors de la zone (le compteur
  retombe à zéro ce jour-là, et ce n'est pas un progrès) ; deux séances de suite faites sans elle ; la routine a gagné une série sur cet exercice (sans un mot) ;
  la routine où elle a été acceptée ne porte plus l'exercice, ou l'exercice ne se fait plus qu'ailleurs depuis plus de quatre semaines (un nouveau programme : elle ne le suit pas).
- **Ce qui fait repartir l'exercice sans progrès** (`montee`, `reprise`, `baisse`) se relit le lendemain sur le pari du jour (son état, et `fondement.repart` pour la baisse : `Moteur.repartDuPari`).
  Un passage par la zone d'une autre routine remet aussi le compteur à zéro ; le délai reprend alors où il en était.
- **Une séance ne dit rien de l'essai** si elle est légère (semaine allégée, décharge, « plus léger aujourd'hui »), ou si elle travaille l'exercice dans la zone d'une autre routine. Si le délai
  s'achève une semaine légère, le retrait se dit à la séance d'après.

- **Une chose à la fois** : le jour où le coach repart d'une charge plus légère parce qu'elle était hors de la zone, aucune étape ne se propose par-dessus.

## Le repos d'abord (change « Repos : aucune carte », 30/10/2026)

Quand l'exercice cale et que le temps mesuré entre deux séries est court (`Moteur.reposCourt`), la carte propose de se reposer plus, avant la série. « Garder ce rythme » : la carte de la série vient tout de
suite. Accepté : on regarde au contrôle suivant, puis la série. Le repos ne compte pas comme une étape de l'escalier.

- Accepté, il se pose à chaque séance de l'essai (`Plan.reposAPoser`), et le minuteur le suit ; jamais plus court que celui de la personne, jamais si elle a désactivé le repos. La fin de séance propose
  de l'écrire dans la routine le jour où il est accepté, pas aux séances d'après (`repos_essai`).

- La mesure va d'une série validée à la suivante : elle contient la série elle-même, et l'écran le dit (« D'une série validée à la suivante, il passe environ 1 min 10 »). Elle dit donc « court » trop peu,
  jamais trop. Un écart trop court pour contenir une série n'est pas lu (`REPOS_REEL_MIN_S`) : ce sont des séries cochées après coup.
- Jamais en superset (l'autre exercice est dans la mesure), jamais à la plus lourde de la salle (l'escalier du plafond a ses propres leviers).

## Une série du coach à la fois par muscle

La place du muscle (§14.6) se lit quand la série se PROPOSE, plus jamais ensuite. En échange, un muscle principal ne porte qu'une série du coach en vie : l'autre exercice passe à l'étape suivante. Sans cette
borne, trois exercices du même muscle ajoutaient 3 à 6 séries par semaine (simulé).

## Le temps

La carte dit ce que la série ajoute (« Environ 3 min de plus. »), ou la durée de la séance si elle dépasse le temps choisi. « J'ai peu de temps » retire la série du coach la première, ce jour-là.

## Ce qui tient ces règles

- **Probable** : le repos long garde les reps (Senna 2009) ; aller au-delà d'un volume suffisant n'apporte pas toujours plus (Barsuhn 2025).
- **Coachs** : MyFitCoach ne touche pas au volume tant que ça progresse ; Feigenbaum garde la dose tant que les résultats vont, et ne voit pas le volume seul comme la solution d'un arrêt.
- **Raisonnement** : aucune source trouvée ne parle d'UNE série ajoutée, ni de son retrait au blocage suivant. L'écran ne la dit donc jamais prouvée.
- **65 ans et plus** : même règle. Radaelli 2025 (résumé seul, 151 essais) : peu de volume suffit pour le muscle et les gestes de tous les jours, plus de volume aide la force. Rien contre une série qui part si
  elle ne sert pas.
- **Une série par muscle** : convention, choisie par simulation.

**Invariants.** I281 est réécrit (`Plan.verifierEssaiDuCoach`) : pas de ligne en plus dont l'essai est fini, la raison dite est la vraie, « séance k sur n » se recompte, une seule série du coach par muscle.
Tests : `tests/unit/v2-serie-qui-debloque.test.js`, `tests/unit/v2-serie-de-plus.test.js`, banc de séance, section `7-G-terdecies`.

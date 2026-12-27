Complète : MOTEUR-PROGRESSION-V2.md (§9.27, ta semaine et tes équilibres)

# La séance qu'on ne fait jamais

Validé par Aurélien le 27/12/2026 (maquette et carte de décision). Recherche : coachs et études, dossier `metier-coach/bloc33` du projet.

## Le besoin

Quelqu'un vient quatre fois par semaine et prend toujours « Haut A » et « Haut B ». Avant : rien jusqu'à la neuvième semaine, puis trois cartes pour la même cause (fessiers, ischio-jambiers, quadriceps), sans proposition, et un compte d'absences (« n'a pas été faite 9 semaines sur 9 »).
Les coachs en parlent tôt, une fois, sans juger, et répartissent le travail dans les séances faites, en commençant petit. À volume égal, répartir ne coûte rien au muscle (Schoenfeld 2019). Aucune étude trouvée sur une séance toujours évitée : les quatre semaines sont une convention, la fenêtre qui existait déjà pour « un muscle sans série ».

## La règle

1. **La cause.** Un muscle principal sans série sur les quatre dernières semaines finies (et celle en cours), que des routines du programme travaillent, toutes créées avant ces semaines et dont aucune n'a été faite (`Modele.routineTenue`). Les constats `zero:*` de cette cause deviennent un seul constat, `evitee`. Pour tous les buts.
2. **Quand elle parle.** Dès cette fenêtre (12 séances au moins, comme tous les équilibres), sans attendre l'habitude. Sans exercice à conseiller, elle dit le fait seul, avec l'habitude des autres (cinq semaines sur huit) : jamais plusieurs cartes, jamais un silence. Pas avant quatre semaines neuves après un « Oui » ou un programme refait. « Pas maintenant » suit le silence des autres cartes ; un refus en cours sur l'un des muscles vaut pour elle.
3. **Ce qu'elle conseille.** La première ligne de ces séances qui travaille un muscle sans série, hors exercices écartés et muscles retirés exprès ; à la barre, seulement si la personne l'a déjà fait. Quand la barre est le but (la Force : `programme.barreEnPriorite` sans volume visé par muscle) ou une priorité, jamais un autre exercice des mêmes muscles : le squat lui-même, déjà fait, ou un exercice pour les autres muscles. « Les deux » vise aussi du volume, une presse y sert. Deux séries ; ses reps habituelles, sinon celles de la ligne. Dans une séance faite elle-même (pas une autre « à la place ») au moins trois de ces quatre semaines, sinon la plus fréquente ; du même côté du corps d'abord (décision 165), une séance étant d'un côté quand la moitié au moins de ses exercices l'est : une presse déjà ajoutée au haut n'y attire pas l'ajout suivant.
4. **Ce qu'elle dit.** Seulement ce que l'exercice travaille en principal. « Tes cuisses » quand l'avant et l'arrière sont sans série ; sinon le nom du muscle. « en 4 semaines », ou « en 4 semaines d'entraînement » s'il y a eu une coupure, dedans ou depuis. Trois noms de séances au plus. Le même texte sur l'accueil et dans « Mon parcours ».
5. **Les jours d'abord.** La carte « Jours » propose de refaire le programme sur moins de jours : `evitee` attend quand elle parle. Avant ses six semaines, `evitee` attend si la médiane des jours est sous le programme. Ensuite c'est la carte « Jours » qui décide : refusée ou muette (3, 3 puis 4 venues), `evitee` parle.
6. **Les cartes de la même cause se taisent** : un rapport (tirage et poussée, avant et arrière) dont tout le côté absent est dans ces séances.

Les autres muscles sans série attendent la fois d'après, au plus tôt quatre semaines plus tard. Les séances non faites restent au programme.

## Changé pour tous les équilibres

- Plus aucun compte de ce qui n'a pas été fait : « … est en dernier dans « Haut A », tu l'as fait 8 fois. », « « J'ai peu de temps » a retiré … 6 fois. », « … sont dans « Bas B ». Tu as fait plus souvent « Bas A ». »
- `Routines.placeDAjout` : un gros mouvement sans muscle commun avec la séance entre après le dernier gros mouvement, avant les petits exercices (avant : tout à la fin, le premier retiré quand le temps manque).

## Écarté

Trois semaines (un second détecteur à côté du premier) ; deux exercices d'un coup ; demander « qu'est-ce qui te rebute ? » (une question sans suite dans l'app) ; retirer la séance du programme.

# Un programme refait garde la grosse série et ses séries plus légères

Complète : MOTEUR-PROGRESSION-V2.md

24/12/2026. Écart 1.17 de l'audit (cursus du coach contre code), sorti du delta « huit écarts » parce que la relecture y avait trouvé cinq cas. « 100 kg × 4, puis 85 kg × 8, 85 kg × 8 »
devenait « 3 × 8 » dans « Retrouver mes séances » et dans l'aperçu d'un programme refait : une seule médiane pour deux choses. Ce n'est pas une série légère préécrite par le coach
(décision du 18/12/2026, inchangée) : c'est ce que la personne fait déjà.

## La règle

1. **Lire la forme** (`Routines.grossesEtReculs`) : la charge baisse d'au moins un recul (`Moteur.RECUL_PART`) et les reps montent, ou les séries sont déjà marquées « recul ». Une montée, une
   fatigue, des séries égales, un essai n'en sont pas. Il la faut dans plus d'une séance sur deux.
2. **Une forme réellement faite** (`Routines.formeHabituelle`) : le couple « grosses + légères » le plus fréquent, le plus récent à égalité, avec ses propres reps. Deux médianes prises à part
   inventaient un total (1 + 3 et 2 + 2 donnaient 2 + 3).
3. **La porte du coach** (`Moteur.reculsGardes`) : celle de la proposition (Force et « Les deux », une barre, jamais une population protégée, grosse série en Lourd ou en Mix), et des séries
   légères que la table de charges connaît. Sinon, une seule médiane, comme avant. Un recul que la personne a marqué elle-même se garde toujours : son écart est appris.
4. **Le temps manque** (`Moteur.raccourcirRoutine`) : dans un programme, un recul se coupe seulement si la semaine n'y perd rien (`THCibles.degatDeLaCoupe`) ; sinon il attend, après les séries
   des isolations. Avant, la barre payait tout : pectoraux à deux séries quand le curl en gardait quatre. Sans semaine à lire (une séance hors programme), l'ordre ne change pas.
5. **Une ligne de l'aperçu = un exercice écrit** (`Routines.routineDeduite`) : deux places voisines de la même barre, dont une à reculs ou à zone, s'écrivent en deux exercices, comme l'aperçu
   les montre. L'écriture en faisait une seule, et tout ce qui suivait se lisait sur la mauvaise ligne (l'aperçu plantait).
6. **« Je n'en veux pas » sur une pause** : la place reprend la barre, sauf si la séance l'a déjà ; alors un autre exercice du même geste.

## Ce qui reste, dit

- La table de charges s'arrête à 12 reps, réserve comprise : un recul de plus de 10 reps non marqué n'est donc pas gardé, et la proposition du coach en Mix (12 reps) se charge à l'écart de
  10 %. Le sujet est au moteur de séance, pas ici.
- Le but Muscle n'a pas de séries plus légères dans sa fiche : il garde une seule médiane.
- Très en dessous du temps qu'il faut (40 minutes pour 65), un muscle finit sous quatre séries, les isolations d'abord.

Test : `tests/unit/v2-grosse-serie-gardee.test.js`.

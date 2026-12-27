# La zone demandée ce jour-là, et quatre phrases du coach

Complète : MOTEUR-PROGRESSION-V2.md (§9.1, §9.7, §9.13, §9.28, §9.29), VOIX-DU-COACH-V1.md.

Défauts trouvés en rejouant des vies inventées (500 vies, 24/12/2026). Test : `tests/unit/v2-la-zone-demandee-ce-jour-la.test.js`.

## 1. Une séance passée se range dans la zone qu'on lui avait demandée

Le jour où un exercice en remplaçait un autre, sa séance était rangée d'après ses reps (la routine ne connaît pas le remplaçant). 13 reps
demandées et faites en Hypertrophie se lisaient « Séries longues » : la séance n'était jamais relue, et le coach redemandait ce qui était déjà fait.

`Moteur.zonesDeLaSeanceDePlan` range une séance dans cet ordre :

1. la zone **demandée** ce jour-là, écrite dans ses paris (`zonesRecues`, le `fondement.zone` de `predictions`). Un fait : il ne bouge plus ;
2. la zone de sa routine ;
3. la zone faite, d'après les reps ;
4. sous 3 reps, aucune.

Ce que cela change :

| Cas | Avant | Maintenant |
|---|---|---|
| Remplaçant, 10 kg × 13 en Hypertrophie | séance oubliée, « 10 kg × 13 » redemandé | 10 kg × 14 |
| « Juste pour aujourd'hui » en Lourd, puis un jour Mix | 115 kg × 5 demandé en Mix | 100 kg × 8, depuis la séance Mix |
| Routine passée de Mix à Lourd | les séances d'avant devenaient « Lourd » | elles restent Mix, la charge se convertit |
| Demandé Mix, fait 3 × 3 lourd | séance rangée en Lourd | séance Mix : une séance se juge sur ce qui a été demandé (I321) |

**Jamais `borne_basse`** : la réaction à une série ratée y écrit sa propre fourchette (Mix, 6 visées, 4 faites : « 3 à 5 »), et la séance entrait aussi dans l'histoire du
jour Lourd. La lecture légère du compte (`Donnees.seancesAvecPari`) descend donc `zone` et ne descend plus `borne_basse` ; le jugement d'une séance (`zonesDemandees`, ex-`basDemandes`) lit la
même liste. « volume », le nom d'avant le 13/12/2026, se lit Hypertrophie. Une copie de l'appareil sans zone passe à la règle 2 jusqu'à la synchronisation suivante. La cause dite d'une
séance non lue est « autre routine » seulement si la zone de sa routine diffère de celle du jour, sinon « autre zone ».

## 2. « Ta zone s'étire »

La cible vaut le haut de la zone plus les reps perdues au test, **une au moins** (`Moteur.cibleDeLEtirement`). Quand les séries du jour, fatiguées, avaient
fait autant ou moins que le test, elle tombait au haut de la zone ou dessous, et le même test revenait sans une rep de gagnée. La phrase ne dit
plus « au-delà du haut » mais « une rep de plus à chaque séance, jusqu'à N ».

## 3. « Tu fais N reps d'habitude »

- (Remplacé le 27/12/2026 par `2026-12-27-une-recherche-parle-dans-sa-zone.md` : la recherche compte dans la zone qu'elle cherchait, dans les deux sens.) Une séance de recherche qui n'a pas trouvé sa charge et dont les reps dépassent la zone visée ne dit pas une habitude (24 reps à 6 kg pour 10
  visées, c'est trop léger, pas des Séries longues), sauf s'il n'y en a pas d'autre. Dans la zone visée ou dessous (trop lourd), elle parle comme une autre : l'écarter laissait
  une seule mauvaise séance faire glisser la zone de Mix à Lourd (vie 1000). La recherche se lit par `rechercheDeLaSeance`.
- Quand les séances comptées ne sont pas les dernières (un autre format entre elles), le compte est vrai : « 3 de tes 5 dernières séances »
  (`fondement.habitude.sur`, `Modele.tantDeTesSeances`).
- « Ce serait Hypertrophie » ne se dit que si les reps dites tombent dans cette zone.

## 4. La recherche rouverte

« Ta charge : 25 kg », puis « la prochaine fois, je pars de 20 kg » : les essais plus légers d'une recherche étaient pris pour des séries restées à
l'ancienne charge. Une séance de recherche qui a trouvé (`recherche: 'trouvee'`) n'a pas d'ancienne charge.

## 5. Les petites phrases

- La place d'un test est celle du nombre écrit : 10 reps puis 9, en 9 à 12, « a fait 10 reps, dans ta zone », plus « au bas ».
- « Sur la dernière série » ne se dit plus d'un test : la série du test n'est pas toujours la dernière (une ligne plus légère la suit parfois).
- Test au bas de la zone : « quand toutes ses séries feront 10 reps, il en gagnera une » (plusieurs séries), « à 10 reps, il gagnera une série » (une seule),
  « à 10 reps avec de la marge » (fait à fond).

## 6. La décharge et l'exercice mis à la place

Un exercice sans rien à alléger (jamais fait) garde toutes ses lignes en décharge. Le remplaçant, lui, est allégé : l'écran disait « 2 séries au lieu de 4 »
devant 4 lignes. `remplacerDansLaSeance` retire alors les lignes en trop ; la place d'un exercice déjà allégé reste comme la personne l'a laissée.

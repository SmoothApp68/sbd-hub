# 0 rep au poids du corps, la suite : une version qu'on peut faire, et le retour

Complète : MOTEUR-PROGRESSION-V2.md §9.35, §9.17 bis (I49, I220 à I222, I231). Suite de `2026-12-23-zero-rep-au-poids-du-corps.md`.

**Défaut** (simulation, 49 exercices sur 97 vies ; forces inventées, donc le comportement est sûr, la fréquence non). Après une séance toute à 0, le coach ne disait
rien entre deux cartes ; « Essayer » n'ajoutait que 2 séries avant, et l'exercice à 0 revenait à la séance suivante avec les 7, 9 ou 12 reps de la routine ; pour des
tractions, la version proposée était la descente freinée, avant l'aide ; en bas d'une échelle, rien.

**Appui.** Des coachs, aucune étude trouvée chez des personnes à 0 rep. EliteFTS : le même geste, aidé, qu'on allège. Hevy : l'aide et la poulie, et une traction libre
retentée. Une marche se travaille à la place des séries (décision du 16/11). Les Marines refusent machine et élastique : les descentes freinées restent dans « Remplacer ».
Recherche et contradicteur : `recherche/poids-du-corps/ZERO-REP-SUITE-v1.md` et `ZERO-REP-SUITE-CONTRA.md`.

## La ligne (`Moteur.zeroAuCorps`, silence `zero_au_corps`)

Aucun nombre à viser, ni dans la ligne ni dans les cases (I156 : les reps de la routine, grisées, s'écrivaient d'un toucher). Sous le nom de l'exercice, la forme courte : « Tes dernières
reps, le 14 janv. : 5, 4 et 3. » Dans « Pourquoi ? », l'entière : « Pas une rep à ta dernière séance. Tes dernières reps, le 14 janv. : 5, 4 et 3. », ou « Pas encore une rep à cet exercice. », puis :
- un seul 0 chez qui en faisait (peut-être un jour sans) : « Autant que tu peux proprement, avec 2 en réserve. » ;
- sinon : « Une version plus facile te donne du travail en attendant. », ou « Je n'ai pas de version plus facile à te proposer. »

## Quelle version (`Modele.versionPlusFacile`)

1. Dans l'échelle : le rang le plus proche en dessous, avec le matériel de la personne, jamais lesté, jamais une version elle-même à 0. Une descente freinée passe
   après toute autre version, et jamais à 65 ans et plus. À rang égal : celle que la personne tient déjà.
2. À 0 rep seulement, sans rien dans l'échelle : un exercice du même mouvement qu'elle tient déjà ; sinon `REMPLACANTS_A_ZERO`, une liste relue par mouvement. « On
   règle la charge » ne veut pas dire « plus facile » : rien n'y ajoute une charge au poids du corps (le squat va à la presse, jamais au squat avec haltère).
3. Sinon rien, et la ligne le dit.

Le petit max (`cote: 'facile'`) lit la même fonction, pour sa partie 1. `estUneNegative` reconnaît aussi « negatives » (les pompes négatives lui échappaient).

## La carte et la routine

« Essayer … » prend la place des séries restantes (2 au moins), avec « Annuler ». Aucun repli « je remets Tractions » : le départ est à 0. Version tenue
(`marcheTenue`) : la question de fin « Je la mets à la place de … ? », dans un programme du coach aussi, seulement si le changement est durable (jamais une rep, ou deux
séances à 0 de suite). « Oui » n'écrit rien dans `marche_reponses` (il y fermerait le lest, puis le retour). « Pas maintenant » : 4 séances à 0 avant de revenir ; un
essai d'un jour ne fait pas attendre.

## Le retour (`faits.departAZero`, `Moteur.retourAUneRep`)

Quatre semaines après la dernière séance de l'exercice quitté : « Tractions : on retente une rep. » Une série, avant la version plus facile, qui garde toutes les siennes.
Une rep passe : la question habituelle de mise à jour de la routine en parle. Aucune : rien ne change, et on attend encore quatre semaines, comme après « Pas maintenant »
(`cartes_semaine['une_rep:<slug>']`). La carte « marche suivante », en haut de la version facile, reste ; une ancienne réponse ne la ferme plus si l'exercice est retombé à 0.

## Au-dessus de 0 : jamais plus facile à qui est en haut (`Moteur.enHautAuCorps`)

La marche d'en dessous après N séances sans progrès (I231) datait d'avant les bornes au poids du corps. En haut des bornes, le coach ne demande plus de reps en plus (« 5 reps,
pas plus ») : ne pas en faire plus n'y dit pas que c'est trop dur. Simulé : « Essayer Tractions Assistées » à qui tenait ses 5 tractions négatives, le même jour que « Une
variante plus dure : Tractions ». La carte ne s'ouvre plus qu'en dessous du haut ; I231 le vérifie.

## Pas fait, exprès

0 rep sur un exercice aidé ou à l'élastique ; les abdominaux et les autres mouvements sans liste relue ; changer d'un coup les autres routines du programme.

I49 refusait encore toute habileté proposée ; depuis 195, un but qui les travaille (`specialiteDe(…).habiletes`) en propose, comme `Modele.marcheSuivante`.

Tests : `tests/unit/v2-zero-rep-la-suite.test.js` ; mutations : `tests/banc/mutations-zero-rep-la-suite.json`.

# Un bouton sous une série ratée change la séance, ou il n'existe pas

Complète : MOTEUR-PROGRESSION-V2.md (§9.39, §9.17 bis, §9.15.5).

**Constat, 26/12/2026** (joué sur l'app en ligne, compte de test). Sous une série ratée, « Avec un élastique » et « Série d'approche » disparaissaient au toucher
et rien d'autre ne changeait. « Plus d'aide » avait le même code. « +1 min », « Dégressive » et « Prendre X kg » agissent.

**Cause.** Depuis la première version (PR 578), le toucher de ces trois boutons était noté (`rate_prise`) pour mesurer s'ils servent. Le geste, lui, n'a jamais été écrit.

## La règle

Un levier de `reactionDeSerie` ne devient un bouton que si un geste le suit (`sansBoutonMort`, `plan.js`). Sinon il n'est ni affiché, ni compté comme une proposition ignorée.

| Levier | Le geste |
|---|---|
| +1 min | le minuteur gagne une minute |
| Dégressive | une ligne de plus |
| Prendre X kg | la charge des séries qui restent |
| Série d'approche | une ligne de chauffe juste avant la prochaine série, chargée par le plan comme « + Chauffe » |
| Avec un élastique | « Essayer <version plus facile> » : elle prend la place des séries qui restent, avec « Annuler » (`essayerLaMarche`) |
| Plus d'aide | aucun : l'aide se règle dans la case de la série suivante |

La version plus facile est celle de la carte (`Modele.versionPlusFacile`, donnée au plan par `escalier.dessous`) : le matériel de la personne, son âge et les
exercices écartés comptent. Le bouton dit son nom, qui n'est pas toujours un élastique. Sans version faisable, ou quand la carte est déjà à l'écran, pas de bouton.
La routine ne change pas : une série ratée ne prouve rien pour la suite.

**En superset** (`THTours.ordonner`, ECRAN-SAISIE §7 quinvicies ter) : le bloc « CHAUFFE » ne tient que les chauffes d'avant la première série de leur exercice. Une chauffe
posée entre deux séries reste dans le tour de la série qu'elle précède, à l'écran comme sur la carte du repos.

Aucun calcul de charge ne change. `moteur.js` n'est pas touché : ses noms de leviers se rangent avec la règle unique de la charge du jour.

Tests : `tests/unit/v2-boutons-apres-un-rate.test.js`, `tests/unit/v2-tours-261.test.js`.

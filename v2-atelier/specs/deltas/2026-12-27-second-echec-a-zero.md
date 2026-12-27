# Le second échec de suite, quand la série reste à 0 rep

Complète : MOTEUR-PROGRESSION-V2.md (§9.39, §9.42 bis, « Delta du 20/12/2026 — l'échec lit le repos et le cran du matériel »).

## Le défaut

Sur 460 personnes inventées, 189 fois : plusieurs séries à 0 rep de suite à la même charge, et le coach n'en proposait pas de plus légère. 116 fois, la série d'avant était déjà sous la demande. Le coach réagissait donc moins à 0 rep qu'à 1 rep.

Deux règles étaient déjà décidées et n'étaient pas lues ici :
- le 19/11, « une série RÉUSSIE du jour » à cette charge fait d'un 0 un incident. Le code comptait toute série d'au moins 1 rep, même 1 sur 3 ;
- le 20/12, la charge baisse au second échec de suite à la même charge.

## La règle (aucune nouvelle)

| À 100 kg, 5 reps demandées | Avant | Maintenant |
|---|---|---|
| 1, puis 0 | « 100 kg est resté à 0 rep. » | « … : je propose 85 kg pour les séries qui restent. » |
| 5, puis 0 | la phrase seule | pareil : un incident |
| 5, 0, puis 0 | la phrase seule | une charge plus légère |

- **Réussie** = a tenu ce qui était demandé à cette charge (sous une charge nouvelle, qui reste à celle d'avant doit les reps d'avant : `ligneDemandeeA`). Une série interrompue, ou arrêtée avec de la réserve notée, n'est pas un échec.
- Au second échec de suite, une réussite à cette charge plus tôt dans la séance ne retient plus la baisse ; une charge plus légère tenue aujourd'hui la relève toujours.
- Inchangé : un recul, la dernière série, rien de plus léger sur le matériel (barre vide), une recherche de charge, une décharge.

Dans le code : `serieRatee` (une lecture, aussi pour `echecAvantCetteSerie`) et `reussiesAvantLeZero` (lue par `zeroDeLaSerie` et par I158), `plan.js`.

## Deux phrases qui ne disaient pas la charge des séries

- **« Une série de moins » quand une charge nouvelle arrive** : les séries restent à la charge d'avant (voulu), le gris disait encore « Un cran de plus : 62,5 kg × 6 ». `consigneAlleger` retient `sansEssai`, et le gris dit « Une série de moins, sans dégressive, jusqu'à ton prochain progrès. ».
- **« Un cran dessous » et « plus léger aujourd'hui »** : la feuille « Pourquoi ? » expliquait la charge d'avant, ou restait vide. Elle dit le choix du jour.

## Deux contrôles trop stricts

I57 ne vaut pas pour une consigne allégée (décharge, repli, une série de moins). I119, à une charge nouvelle, ne lit que la réaction d'une série de travail, jamais celle de la grosse série.

Tests : `tests/unit/v2-second-echec-a-zero.test.js`, `v2-alleger`, `v2-une-seule-voix-apres-un-zero`.

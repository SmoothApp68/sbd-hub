# Les défauts moyens du coach

Complète : MOTEUR-PROGRESSION-V2.md §9.9 à §9.55, VOIX-DU-COACH-V1.md

Suite de la relecture complète du 23/12/2026 (défauts MOD, MOT, PLA, APP) et de la revue des écrans (M46 à M53). Un défaut = une cause corrigée
à sa source ; aucun seuil nouveau.

| Défaut | Avant | Maintenant | Où |
|---|---|---|---|
| MOD-2 | Avec une grosse série, la réponse d'effort se cherchait sur le dernier recul : jamais trouvée, la question revenait. | Elle se lit là où la question se pose : la dernière série de travail hors reculs. | `passeDeReserve` |
| MOT1-5 | Une vieille charge (+20 %) revenait en « seconde charge ». | Le plafond de saut (`PLAFOND_SAUT`) vaut pour toutes les sources. | `secondeCharge` |
| MOT2-1 | « 6 reps mardi » comparé à une autre charge. | Les reps ne se comparent qu'à la même charge. | `verdictDuJour` |
| MOT3-1 | Changer de zone après plus de 10 reps faisait repartir la recherche de zéro. | Elle part de la dernière charge tenue ; un cran de moins si la nouvelle zone demande plus de reps que celles faites. | `reportDeZone`, `consigneNouvelleZone` |
| MOT3-2 | « Dans ta fourchette » dit de reps hors de la fourchette. | Une phrase par décision : je reviens à, était trop lourd, pas plus léger ici, je garde. | `calagePremiereFois`, `libellesCalage` |
| MOT3-3, MOT3-4 | Un essai sans réserve effaçait une barre plus lourde réussie ; le max pouvait dépasser une charge ratée. | Le max mesuré reste entre la plus lourde réussie et la plus légère ratée au-dessus. | `testMesure` |
| PLA2-1 | Après un rechargement en pleine séance, plus de proposition après un 0 rep. | La consigne figée retrouve les fonctions de son contexte, ses données ne changent pas. | `ranimerContexte`, `consigneDe` |
| M46 | « Je te dirai après la série » : rien ne venait à l'écran. | La phrase dit où regarder : Profil › À propos de ton coach. | `phrasePremierPari` |
| M47 | Une promesse pour des exercices que le coach ne suit pas. | « … un des exercices que je sais suivre… ». | `PHRASE_POINT_DE_DEPART` |
| M48 | « Le report de zone que tu connais » ; « ta dernière séance » à une première fois. | « je pars de ta dernière séance et j'adapte la charge » ; rien si l'exercice n'a jamais été fait. | `pourquoiPlan` |
| M50 | « Ta charge habituelle ? » sans dire où répondre. | « Tape-la dans la case KG. » | `calageDuPlan` |
| M52 | « 8 reps sur toutes tes séries » alors qu'une série peut en compter une de moins. | « Tu tiens 8 reps. » | `carteLestTitre`, `carteMarcheTitre` |

Test : `tests/unit/v2-defauts-moyens-coach.test.js`.

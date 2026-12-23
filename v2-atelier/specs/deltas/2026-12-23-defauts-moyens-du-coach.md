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
| MOT1-3 | La décharge d'une barre pouvait écrire une charge sous la barre à vide. | Jamais sous la barre : quand la charge ne peut plus baisser, ce sont les reps (deux de moins). | `chargeDeLaDechargeDeBarre`, `consigneAllegee` |
| MOT1-4 | Quelques gros haltères au rack donnaient leur pas (5 kg) aux petits. | Le pas se lit dans la bande du rack où l'on travaille. | `pasDeSalle` |
| MOT3-7 | Une pile en 18, 23, 28… recevait des charges en multiples de 5. | Les charges se comptent depuis une charge faite (machine, poulie) ; barre et haltères depuis zéro. | `decalageDuCran` |
| PLA1-2 | « Ajuster la fin » ne tenait plus dès qu'une série du mouvement suivant était faite. | Les lignes qui restent gardent la visée acceptée. | `appliquerLaForme` |
| PLA1-3 | Une grosse série ratée (0 rep) laissait les reculs à la charge prévue. | Elle se lit « 1 rep sans marge » pour les reculs, et la phrase le dit. | `grosseSerieLue` |
| PLA1-4 | En bloc Hypertrophie, la question d'effort se posait sous le dernier recul. | La structure du bloc est posée une fois, avant toute lecture : la question suit la grosse série. | `seanceLueParLePlan` |
| PLA1-8 | Le pari se relisait après la validation : 100 × 5 à l'écran, 100 × 3 enregistré, donc « tenu ». | Le pari est celui de la ligne affichée avant le geste, et il fige sa série aussitôt. | `validerSerie`, `enregistrerPari`, `figeesDe` |
| PLA2-2 | Le même exercice deux fois : le second bloc (4 × 12) recevait les charges du premier (3 × 5). | La Nᵉ occurrence d'aujourd'hui regarde la Nᵉ de la séance d'avant ; rien si elle n'y était pas. | `Seance.precedentDeLOccurrence` |
| APP2-4 | Répondre à une carte attendait le serveur, et pouvait agir sur un autre exercice si l'ordre avait changé. | La réponse est écrite sur l'appareil, l'envoi part en fond ; l'exercice se retrouve par son occurrence. Les accords de l'IA attendent toujours le serveur. | `poserProfil`, `finDeLEnvoiDuProfil`, `rangDeLOccurrence` |
| M51 | Toutes les séries faites : « On trouve ta charge », et un repos après la toute dernière série. | « Ta charge de départ : 15 kg × 9. » si elle est trouvée, « Ta dernière série : … » sinon ; plus de repos quand il ne reste rien à faire, sauf une question d'effort due. | `calageDuPlan`, `libellesCalage`, `reposUtile` |
| I73 | Alerte interne « 2 crans » sur une descente voulue (20 kg × 8 pour 13 à 20 visées). | « Plusieurs crans » se surveille à la montée seulement ; la règle ne change pas. | `verifierCalage` |
| I26 | « 12 kg × 11 la dernière fois » était cité sous une source qui n'existe pas. | La phrase cite la charge d'où la recherche repart. | `sourcesDeLExercice` |

Déjà corrigés avant ce lot : MOT2-5 (`poidsDeFatigue`) et M53 (une seule liste de réponses, `reponsesDEffort`).

Tests : `tests/unit/v2-defauts-moyens-coach.test.js`, `v2-calage-premiere-seance`, `v2-bloc-hypertrophie`.

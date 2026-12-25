# L'effort monte sur le bloc (option) — 25/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (§9.22, §9.26, delta du 18/12/2026 « monter l'effort au fil du bloc », remplacé)

**Décision d'Aurélien (25/12/2026, maquette validée)** : en option, un bloc commence loin de l'échec et finit près. 3, 2, 2 puis 1 rep en réserve, puis la décharge. « Le même
effort chaque semaine » reste le défaut.

**Ce que disent la science et les coachs.** Une seule étude compare les deux (Martikainen 2025, 31 personnes entraînées, 10 semaines) : mêmes gains, début de bloc moins fatigant.
Plusieurs coachs de force le font, d'autres gardent le même effort. L'écran le dit ainsi, sans promettre plus de gains.

**Le défaut corrigé.** L'option du 18/12 demandait 3 en réserve à la charge d'avant, qui n'en laissait qu'une. Maintenant c'est la charge qui suit la réserve.

| Règle | Où |
|---|---|
| Semaines de travail N (la décharge ôtée) : 3, 2, 1 · 3, 2, 2, 1 · 3, 3, 2, 2, 1. Jamais 0 ; plancher de la barre compris (soulevé : 2) | `cibleDeLaMontee`, `PRUDENCE.reserve.montee` |
| Les exercices du bloc seulement ; mêmes reps chaque semaine, le milieu de la zone (Lourd 4, Mix 7, Hypertrophie 9) | `monteesDeLExercice`, `repsDeLaMontee` |
| Charge = table (`pctDuMax`) sur un max de référence, au cran le plus proche ; après la première séance, jamais plus de 10 % d'un coup | `suiteDeLaMontee` |
| Le max de référence part de la dernière séance ordinaire. Faite comme demandé : il ne bouge pas. Sinon la séance parle, d'une rep au plus ; la dernière semaine, toutes les reps en plus comptent | `lectureDeLaMontee` |
| Effort pas noté : la réserve demandée est supposée si les reps sont faites ; 0 si elles manquent, ou si la séance n'avait jamais été demandée par le coach | `lectureDeLaMontee`, `referenceDeDepart` |
| Bloc tenu jusqu'à la dernière semaine : un cran de plus au bloc suivant, au plus la valeur d'une rep (convention) | `referenceDeDepart` |
| Une semaine sans l'exercice ne compte pas : la montée reprend où elle en était | `rangDansLaMontee` |
| Un cran pèse trop (la semaine 1 ne serait pas plus facile à une rep près, ou la dernière pas plus lourde) : consigne ordinaire, et la question le dit | `monteePossible` |
| Passent avant la montée : première fois, reprise longue, zéro et ses suites, retour d'un jour sans, départs. Lest, élastique et aide : consigne ordinaire | `ETATS_AVANT_LA_MONTEE`, `admetLaMontee` |

**Figée avec la séance.** La consigne (`etat: 'montee'`) porte sa semaine et sa réserve (`fondement.montee`). Chaque appel de `reserveVisee` lit `Moteur.reserveDeLaMontee(consigne)` : changer
d'avis ne relit jamais une séance passée avec une autre visée. Aucune colonne, aucune migration.

**Après la montée** (`sansLesMontees`, dans `contratDe`) : seule la dernière semaine faite parle à la règle ordinaire. Les semaines faciles ne sont ni un recul, ni un plateau, ni un progrès.
« Continuer » au lieu de la décharge : la semaine de plus est ordinaire.

**Le bilan** (`comparerAuBlocDAvant`) : la dernière semaine faite contre la dernière du bloc d'avant, réserve comprise (pas notée : celle que sa semaine demandait). Vaut aussi pour une montée arrêtée en route. Passer de 127,5 à 135 kg dans le bloc n'est pas dit comme un progrès. Le pari de
programme lit le même bilan.

**Qui** : Force, Les deux, Muscle (`effortAuFilDuBloc` de la fiche) ; jamais débutant, 65 ans et plus, Forme, Calisthénie, sans objectif, « Juste un carnet ».

**Où ça se choisit.** Premier bloc : une ligne dans l'aperçu du programme. Blocs suivants : la carte de fin de bloc, dernier choix coché. « Faire de ce dossier un programme » et « Ajuster le bloc » :
la même question. En cours de bloc, on peut seulement arrêter : « ⋯ » du dossier, « Effort du bloc ». La carte posée en pleine séance est retirée.

La réponse : `cartes_semaine.effort_<bloc>` = `{ r: 'monter', le, arret }` (`arret` : le jour où la personne arrête). « Le même effort » n'écrit rien.

Invariant : I324. Test : `tests/unit/v2-effort-sur-un-bloc.test.js`. Sans l'option, 1 500 passés inventés donnent la même consigne avant et après.

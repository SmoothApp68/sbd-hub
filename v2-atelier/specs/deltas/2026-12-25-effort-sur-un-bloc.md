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
| **Une seule réponse à « cet exercice est-il en montée ? »**, par zone, prise sur ce qu'on savait au début du bloc : la consigne, le compteur, la règle d'après et le bilan la lisent | `avecLesMontees` |
| Le max de référence part de la dernière séance de la zone avant le bloc (à défaut, ou au-delà de 8 semaines : la dernière tout court) ; après une montée, du max de celle-ci | `departDeLaMontee` |
| Faite comme demandé : il ne bouge pas. Un effort noté à côté : une rep (0 noté pour 3 demandées : deux). Reps manquées : une rep par rep manquée, plus une. Jamais plus de 10 % de baisse d'un coup. La dernière semaine, toutes les reps en plus comptent (conventions) | `suiteDeLaMontee` |
| Une séance du bloc compte telle qu'elle a été faite, même ratée sous la zone : sa zone est celle qu'elle a reçue, puis celle de sa routine | `seanceDeLaMontee`, `zoneDansLaMontee` |
| Au-delà de 12 reps (9 faites, 3 gardées, une de marge), la table se prolonge comme pour les séries longues | `maxDeLaMontee` |
| Effort pas noté : la réserve demandée est supposée si les reps sont faites ; 0 si elles manquent, ou si la séance n'avait jamais été demandée par le coach | `lectureDeLaMontee`, `departDeLaMontee` |
| Bloc tenu jusqu'à la dernière semaine : un cran de plus au bloc suivant, au plus la valeur d'une rep (convention) | `suiteDeLaMontee` (`apres`) |
| Une semaine sans l'exercice ne compte pas : la montée reprend où elle en était | `rangDansLaMontee` |
| La fin de l'exercice dit la semaine d'après par son numéro (« Semaine 2 : garde 2 reps en réserve. »), jamais « la semaine prochaine » (I169) ; après une semaine sautée, sans numéro | `suiteDeLaMonteeDite` |
| Pas de charge assez proche (la semaine 1 ne serait pas plus facile à une rep près, ou la dernière pas plus lourde) : consigne ordinaire tout le bloc, et la question le dit | `monteePossible` |
| Passent avant la montée : première fois, reprise longue, zéro et ses suites, retour d'un jour sans, départs. Séries longues, lest, élastique et aide : consigne ordinaire | `ETATS_AVANT_LA_MONTEE`, `admetLaMontee` |

**Figée avec la séance.** La consigne (`etat: 'montee'`) porte sa semaine et sa réserve (`fondement.montee`). Chaque appel de `reserveVisee` lit `Moteur.reserveDeLaMontee(consigne)` : changer
d'avis ne relit jamais une séance passée avec une autre visée. Aucune colonne, aucune migration.

**Après la montée** (`sansLesMontees`, dans `contratDe`) : seule la dernière semaine faite parle à la règle ordinaire. Les semaines faciles ne sont ni un recul, ni un plateau, ni un progrès.
« Continuer » au lieu de la décharge : la semaine de plus est ordinaire.

**Le bilan** (`comparerAuBlocDAvant`) : la dernière semaine faite contre la dernière du bloc d'avant, réserve comprise (pas notée : celle que sa semaine demandait). Vaut aussi pour une montée arrêtée en route. Un exercice resté en consigne ordinaire se lit de sa première à sa dernière séance. Passer de 127,5 à 135 kg dans le bloc n'est pas dit comme un progrès. Le pari de
programme lit le même bilan.

**Qui** : Force, Les deux, Muscle (`effortAuFilDuBloc` de la fiche) ; jamais débutant, 65 ans et plus, Forme, Calisthénie, sans objectif, « Juste un carnet ».

**Où ça se choisit.** Premier bloc : une ligne dans l'aperçu du programme. Blocs suivants : la carte de fin de bloc, dernier choix coché. « Faire de ce dossier un programme » et « Ajuster le bloc » :
la même question. En cours de bloc, on peut seulement arrêter : « ⋯ » du dossier, « Effort du bloc ». La carte posée en pleine séance est retirée.

La réponse : `cartes_semaine.effort_<bloc>` = `{ r: 'monter', le, arret }` (`arret` : le jour où la personne arrête). « Le même effort » n'écrit rien.

Invariant : I324. Test : `tests/unit/v2-effort-sur-un-bloc.test.js`. Sans l'option, 1 500 passés inventés donnent la même consigne avant et après.

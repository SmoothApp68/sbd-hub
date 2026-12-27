# Les exercices que le coach propose d'office, selon la personne

Complète : MOTEUR-PROGRESSION-V2.md · QUESTIONNAIRE-COACH-V2.md

**Ce qui n'allait pas.** Quand la presse était déjà prise, la place suivante donnait la fente bulgare à tout le monde, 65 ans et plus et débutant compris. En calisthénie, 65 ans et plus partaient
de descentes seules que l'app leur refusait ailleurs. Chaque endroit avait sa petite exception.

**La règle.** Une fonction, `Modele.pasDOffice(slug, qui, fiche, connu)`, croise les propriétés d'un exercice (`Modele.PROPRIETES`) et la personne (`Profil.quiPourLeCoach`).
Demande d'Aurélien, 26/12/2026 : un tri interne, et plus de fente bulgare d'office à partir de 65 ans.

| Propriété | Pas d'office pour | Statut |
|---|---|---|
| Pied arrière surélevé ou squat sur une jambe, sans charge | 65 ans et plus | décision d'Aurélien, coachs partagés |
| Le même, ou un soulevé sur une jambe, avec charge | 65 ans et plus, débutant | débutant : **convention prudente, une seule source nette** (Lindell, kiné et CSCS, theprehabguys.com) |
| Descente seule | 65 ans et plus | règle déjà en place à 0 rep, étendue à la création |
| Saut, impact ; geste technique (arraché, épaulé, thruster, swing) | tout le monde | convention, déjà vraie de fait |
| Habileté | tous, sauf un but qui en travaille | règle d'avant |
| Tractions, relevé suspendu, rowing inversé | débutant, hors calisthénie | règle d'avant (60-6, S3) |

- « Pas d'office » n'est pas « interdit » : « Remplacer », la recherche et le catalogue montrent tout, ces exercices rangés après la liste du coach. Rien ne se dit à l'écran.
- Déjà fait, choisi ou déclaré (« Squat sur une jambe : oui ») : passe toujours. Un programme en cours ne change pas.
- Un exercice écarté laisse sa place à ses relais (`Modele.RELAIS`), pas à la suite de la liste : squat goblet puis fente arrière aux haltères ; fente arrière sans charge ; tractions et dips avec aide.
- Création : la liste de la personne d'abord, la liste entière seulement si rien ne convient. Changement proposé : strict, rien de mieux = pas de proposition.
- Une marche se gagne sur son échelle : seul l'âge y compte, jamais « débutant ». La marche écartée se passe (des pompes aux genoux aux pompes), jamais jusqu'à une habileté.
- Sans aide possible, la place d'une descente seule va à un autre exercice du même sens, jamais à une marche plus dure.

**Écarté, faute de preuve.** « Charge sur le dos » à 65 ans, « machines plus sûres » ; fentes au sol, step-ups et équilibre sur une jambe restent proposés à tout âge.

**Retiré.** `Generateur.PDC_LOURD`, l'option `sansNegative` de `versionPlusFacile`.

**Mesuré** sur le catalogue entier, 800 programmes neufs : 65 ans et plus, 179 sur 400 changent ; débutant de moins de 65 ans, 60 sur 200 ; les autres, 0 sur 200. Marche suivante à 65 ans : 3 sur 64
(7 sur 80 en calisthénie) ; version plus facile : 2 exercices (les pistols ; plus vrai depuis `2026-12-26-table-de-depart-au-poids-du-corps.md`, règle A) ; frère aux haltères : 2 (push press, thruster) ; « Où ça lâche ? » est déjà fermé au débutant et à 65 ans et plus.

**Reste.** Une marche « fente » sur l'échelle des jambes demande une migration : à 65 ans en calisthénie, rien ne suit le squat sans charge comme marche. La figure par défaut reste posée à 65 ans et plus.

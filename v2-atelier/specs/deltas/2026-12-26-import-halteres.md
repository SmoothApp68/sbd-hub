# Delta du 26/12/2026 — à l'import, les kilos des haltères : un seul, ou les deux ensemble ?

Complète : MOTEUR-PROGRESSION-V2.md, ECRAN-PROFIL-V1.md

**Le problème.** L'app note la PAIRE aux haltères (MOTEUR §10.1). L'import copiait les kilos tels quels. La raison écrite dans §10.1, « ce que tous les comptes tapent
depuis toujours », est fausse : sur cinq personnes qui ont importé des haltères, deux notaient un seul haltère avant de passer à la paire. Conséquences rejouées dans le
vrai code : un cran cru deux fois trop gros (20 à 24 kg au lieu de 40 à 44, donc pas de montée), les tonnes à moitié, puis un doublement qui n'a jamais eu lieu en tête du bilan
de l'année. La règle elle-même ne change pas : une seule façon de noter, la paire. C'est ce qui ENTRE qui se convertit.

**Les autres applis.** Caliber, RP Hypertrophy et MyFitCoach demandent un seul haltère ; StrengthLog un seul pour le haut du corps ; Moves laisse le choix ; l'aide de Hevy n'en dit
rien. Aucun export lu ne porte l'indication : l'app ne peut pas le savoir sans demander.

**La règle.**
1. À l'aperçu, avant « Importer », une question avec une série de la personne : « Développé couché haltères, 22 kg × 10. Tu tenais combien dans chaque main ? ». Réponses : la moitié
   (les deux ensemble, rien ne change), ce chiffre (un seul, tout est doublé), « Ça dépend de la période ». Le bouton attend la réponse. Rien n'est jamais converti sans elle.
2. Sont concernés les exercices dont la charge est la paire (`Modele.chargeEstLaPaire`, le réglage de la personne compris), dans les séances qui entrent. Échauffements compris.
   Chaque exercice se décoche (« un seul ») ou se recoche.
3. La question se tait si aucun de ces exercices n'entre, ou si la paire est nette : le couché aux haltères vaut au moins 70 % du couché à la barre fait à moins de 120 jours, dans la
   première moitié des séances comme dans la seconde, ses séances sans barre proche tiennent ce niveau, et aucun exercice aux haltères ne double.
4. « Ça dépend » : UNE date pour tout. L'app la propose quand au moins deux exercices doublent dans les mêmes 21 jours (médiane des six séances d'après contre les six d'avant, à reps
   égales, × 1,8 ou plus, sans coupure de plus de 180 jours) ET atteignent un niveau jamais vu avant : le retour d'une semaine allégée ou d'une coupure double aussi la charge, mais il
   retrouve un niveau connu. À défaut, l'exercice qui double ; à défaut, elle la demande (un vrai jour, entre la première et la dernière séance). Sont montrés à part : celui qui double à une
   autre date (dans les trois semaines, ou plus tard s'il n'avait pas bougé à la date commune), et celui qui était là des deux côtés sans bouger (gardé tel quel). Un exercice arrêté avant la
   date est doublé ; un exercice commencé après ne l'est jamais.
   Une variante déjà notée en paire quand le reste ne l'était pas (elle vaut 1,8 fois son exercice de base ou plus, dans les mêmes 120 jours) n'est pas doublée d'office, pour
   « un seul » comme pour « ça dépend » : elle passe en tête de liste, avec la raison (« 44 kg, bien plus que Développé Couché (Haltère) : gardé tel quel »). Vu une fois sur deux vrais
   changements : un décliné à 44 kg serait entré à 88, et en record.
5. Un changement visible est écrit sous la troisième réponse, et rappelé si la personne répond autre chose. Il n'est jamais choisi à sa place.
6. La réponse se garde au profil (`cartes_semaine.halteres_import` : `r`, `le`, `avant`, `exos`) avant le premier paquet, pour qu'un import coupé puis relancé ne mélange pas les deux façons
   de noter. À l'import suivant, elle revient en une ligne, avec un exemple (« 22 kg devient 44 kg ») et « Changer ».
   Elle est redemandée si deux exercices ont bondi de 40 % depuis elle, ou si le fichier montre une paire nette qu'elle doublerait.
7. Une séance déjà dans l'app n'est jamais réécrite.
8. Les mots : le coach demande au « tu » ; la rubrique et les réponses, que la personne regarde et touche, sont au « je / mon » (« Mes haltères », « Je notais un seul haltère »).

**Statut.** Les seuils viennent de cinq historiques réels (deux vrais changements, de × 1,96 à × 2,8 ; les plus fortes hausses ordinaires, × 1,71 ; couché haltères en paire, 0,72 à 1,0 du
couché barre). C'est une convention : assez pour choisir ce qu'on montre, jamais pour décider.

**Éprouvé.** 4 500 historiques tirés au hasard (débutants, coupures, semaines allégées, livres, reps de 5 à 20), une vérité connue. Un changement annoncé à tort : 3 sur 3 000. Un vrai
changement : la date est exacte 1 143 fois sur 1 500, à une ou deux séances près 120 fois, fausse 86 fois (toujours une semaine allégée ou une coupure à cet endroit), et demandée 151 fois. C'est
pourquoi la date se montre, se change, et n'est jamais appliquée sans la réponse.
Une variante notée comme sa base n'est jamais prise pour une paire (0 sur 1 996) ; une variante vraiment en paire n'est vue que si elle dépasse nettement sa base (273 sur 997). Le
reste se voit dans la liste, où chaque ligne dit ce qu'elle devient.

**Limites.** Un exercice repris très léger juste après la date (une coupure) reste « gardé tel quel » : la ligne le dit, elle se recoche. Un passage de la paire à un seul haltère n'est pas géré par « Ça dépend » (jamais vu). Les poulies à deux câbles ont le même doute : pas traité ici. Ceux qui ont déjà importé : à part,
rien ne change pour eux.

Tests : `tests/unit/v2-import-halteres.test.js`, `tests/banc/seance-ecran.js` (section `import-hevy`, contrôles IHAL), `tests/banc/mutations-import-halteres.json`.

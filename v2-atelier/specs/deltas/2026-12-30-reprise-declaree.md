# La reprise déclarée : « Tu t'entraînes en ce moment ? » (30/12/2026)

Complète : QUESTIONNAIRE-COACH-V2.md et MOTEUR-PROGRESSION-V2.md (après `2026-12-23-reprise-moins-de-series.md` et `2026-12-27-le-premier-essai.md`).

**Décision** (Aurélien, 30/12/2026, maquette validée). Quelqu'un qui a un an de salle ou plus, sans carnet, et qui revient après des mois recevait « Ta charge habituelle ? » : sa réponse est une
charge d'avant la pause. Le coach ne pouvait pas le savoir ; il le demande.

## La question
- À l'inscription, sous « Tu t'entraînes depuis combien de temps ? », avant l'import, à partir de « 1 à 3 ans », tant qu'aucune séance n'est dans l'app. Réponses : « Oui, même pas régulièrement » /
  « Non, en pause depuis 3 mois ou plus ». Facultative : la même puce, retouchée, la retire. Jamais dans « Refaire mon programme ».
- Elle vit dans `cartes_semaine.en_ce_moment` (`{ r, le }`, `Profil.enCeMomentDe`), une clé à elle : elle ne dit pas quand la personne s'est arrêtée, elle n'entre donc jamais dans `reprises_douces`.
- « Oui » ou « Non » : la phrase « Tu reprends après une longue pause ? » ne se dit plus. « Non » : l'écran « Une série récente ? » ne se montre pas. Sans réponse : rien ne change.

## Ce que « Non » change
`Profil.reprendSansHistoire` : tant que l'app n'a pas quatre semaines d'histoire (`Moteur.sansHistorique` ; un import passe devant), jamais chez un débutant ni en « Juste un carnet ». L'app donne le
fait au plan (`entrees.premiersRetours`), pour les exercices de force ; `Moteur.premierRetour` marque la consigne de la PREMIÈRE fois de chaque exercice.

1. **Une charge facile au choix** (`demandeFacile`), à la barre aussi, prise telle quelle (jamais un cran sous elle). La personne n'est pas traitée en débutant.
2. **Moins de séries** : la part de la semaine allégée (`seriesAllegees` : 3 → 2, 4 → 2, 5 → 3), jamais moins de 2 quand la charge se cherche, la première étant un essai. Une charge écrite dans sa
   routine, ou un exercice au poids du corps : 2 → 1, comme qui revient avec un carnet. Geste `reprise_series` : la séance n'est pas « écourtée ».
3. **5 reps gardées ou moins, les reps faites : la charge se garde** ce jour-là (« 3 à 5 », « 2 », « 1 », « 0 » : celui à qui il en reste le moins ne prend jamais plus lourd). « 6 à 9 », « 10 ou + » et
   trois reps au-dessus de la zone montent comme d'habitude ; sans réponse d'effort, rien ne change.
4. Pas de carte « Un essai de plus » ce jour-là : elle rendrait la série enlevée. « + Série » reste libre.
5. **La fois d'après, tout revient** : les séries de la routine, et la recherche ordinaire repart de la charge du premier jour.

**Exemple** (couché, 10 reps, 3 séries ; 100 kg avant l'arrêt) : 45 kg × 10, puis une seconde série ; la semaine d'après, trois séries et la charge monte.

## Ce qui est sourcé, ce qui ne l'est pas
*Coachs* : moins de séries et loin de l'échec au retour, puis remonter. *Conventions* : la part, le plancher de 2, une seule séance par exercice, les 4 semaines, « 3 mois ». Aucun essai ne compare des
volumes de reprise ; rien n'est promis. Rejeu sur 864 cas inventés : avec 2 séries, au moins une série à fond ou ratée le premier jour dans 29 cas sur 100, contre 93 avec 4 séries ; la charge arrive à
90 % ou plus de la vraie au deuxième soir dans 91 cas sur 100, contre 96. Une simulation montre la règle, pas un corps.

Ouvert, pour les deux publics (avec et sans carnet) : remonter d'une série par séance au lieu de tout rendre la fois d'après. À rejuger dans la table, jamais pour un seul public.

Invariant : I19, étendu à la première fois déclarée. Tests : `tests/unit/v2-reprise-declaree.test.js`, banc `inscription-ecran.js` (scénario R), mutations `mutations-reprise-declaree.json`.

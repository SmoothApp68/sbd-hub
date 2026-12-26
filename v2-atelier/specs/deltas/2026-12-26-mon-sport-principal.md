# Mon sport principal (26/12/2026)

Complète : 2026-12-26-un-autre-sport-a-cote.md, QUESTIONNAIRE-COACH-V2.md, MOTEUR-PROGRESSION-V2.md.

Validé par Aurélien le 26/12 (12 h 01 pour la question et les écrans, 12 h 11 pour le renfort). Remplace, dans le delta « à côté », « La question » et « Qu'est-ce qui passe d'abord ». La séance du jour et l'allègement des jambes restent.

## À quoi ça sert
La muscu de quelqu'un dont le sport passe devant : peu de séances, lourdes, avec les gestes que ce sport demande. Si la muscu est son sport principal, rien ne change.

## La question
« La muscu est ton sport principal ? » **Oui** : écrit, plus rien. **Non** : l'écran « Mon sport principal » : lequel (la muscu n'est pas dans la liste), ses jours fixes s'il en a. Aucun jour touché = aucun jour fixe.
- Inscription : sur l'écran des jours et du temps, facultative.
- Déjà inscrit : la carte `questions` de l'accueil, posée seule, sa propre clé (`question:sport_principal`). Ensuite le Profil. Un lien « La muscu est mon sport principal » sur l'écran, pour qui s'est trompé de bouton.
- Une réponse d'avant : `dabord: 'muscu'` se lit « Oui », `dabord: 'sport'` se lit « Non ». Sans `dabord` (la question ne lui avait pas été posée), son sport continue de compter et la question se pose.

## Combien de séances
Un sport qui charge les jambes ou tout le corps, quatre séances ou plus dans un dossier qui a un nom : une feuille compare trois chemins (durée, séries de jambes, séries en tout).
1. **2 séances pour tout le corps**, conseillé, sauf un seul jour de sport ou un muscle en priorité.
2. Ses séances, jambes allégées (la règle du delta « à côté »).
3. Ses séances telles quelles : seuls les jours comptent.
Moins de quatre séances, ou pas de dossier : l'avant / après directement. Débutant, 65 ans et plus : rien ne change.

Les 2 séances : le créateur de programme avec 2 jours et 45 minutes au plus (moins si la personne a déclaré moins), puis la règle des jambes et le renfort. La durée se mesure comme l'aperçu la dit, chauffes comprises. Rien n'est écrit avant « Créer ». Le dossier d'avant reste entier dans Programme. Pas de cycle ni de choix de format pour elles.

[Coachs : 2 séances, 3 hors saison. Pas prouvé meilleur que 4 séances allégées : l'écran dit « beaucoup de préparateurs physiques », jamais « mieux ». 45 minutes, quatre séances : conventions.]

## Le renfort
Un sport demande un GESTE, pas un exercice : une jambe à la fois, les mollets, l'arrière de la cuisse genou qui plie, le pas de côté. Deux au plus.
- Un exercice de la famille déjà dans les séances le sert. Sinon le coach en pose un, 2 séries, seulement s'il peut le proposer à cette personne (matériel, exercices écartés, profil).
- Dans ses séances : la place vient des petits exercices partis. Jamais plus de séries ni de temps qu'avant.
- Dans un programme neuf déjà plein : le sport passe d'abord. Il prend la place d'un petit exercice dont chaque muscle reste travaillé : par un autre exercice direct, ou, pour le haut du corps, par un gros mouvement qui le fait travailler aussi (le curl cède au renfort, le tirage et le rowing restent). Sinon, celle du second squat, soulevé ou exercice à une jambe. Jamais le premier de la séance, une priorité, ni le dernier leg curl. Son voisin de superset, resté seul, se fait à part. Trois minutes de marge en tout. [Coachs : peu d'isolation pour un sportif, 4 à 6 exercices, tronc compris ; leurs séances types n'ont pas d'exercice direct pour les bras. L'ordre exact : convention.]
- Ce qui n'a pas trouvé de place se dit sur la page. Un sport sans renfort écrit (combat, danse, escalade, natation) : pas de carte.
- Jamais dit comme une prévention de blessure, ni comme un gain de vitesse.

[Coachs pour les gestes ; études pour le lourd et les mollets, en course seulement. Deux gestes, 2 séries, 8 ou 10 reps : conventions.]

## Retour
« La muscu redevient mon sport principal » : on montre ce qui revient, puis le oui. Séances allégées : elles redeviennent celles d'avant, ce que la personne a changé reste. 2 séances : le coach suit de nouveau l'ancien dossier, son nombre de jours et ce que ses priorités y avaient changé reviennent, avec le début et les étapes de chaque priorité ; les 2 séances restent rangées dans Programme. Un dossier renommé est suivi.
Le trail devient l'escalade (un sport qui ne change pas les séances) : le même retour est proposé, le sport reste.

## Séance du jour
Une séance charge la zone dès 3 séries (4 avant) : trois séries lourdes de soulevé fatiguent les jambes, la veille d'un trail elles ne passent pas pour « le haut du corps ».

## Ce qui s'écrit
`profiles.cartes_semaine.autre_sport` : `{ non: true, le, … }` ou `{ sport, nom, zone, jours, dabord: 'sport', le, ops, garde, depuis, deux }`. `deux` : `{ neuf, dossier, jours, plus, construit, journaux }`, le dossier créé, celui d'avant, son nombre de jours, les exercices de renfort posés, le programme du coach d'avant, la réponse entière de chaque priorité. Aucune colonne, aucune migration.

## Pas dans cette version
Passer du trail au foot avec des séances déjà réglées : les jours suivent, les gestes qui manquent se disent sur la page, rien n'est reposé.
Plusieurs sports, sortie de temps en temps, saison, date de course, 3 séances hors saison.

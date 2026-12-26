# Un autre sport à côté de la muscu (26/12/2026)

Complète : QUESTIONNAIRE-COACH-V2.md, MOTEUR-PROGRESSION-V2.md.

Maquette relue par le designer et un contradicteur, puis validée par Aurélien le 26/12.

## À quoi ça sert
Ne pas arriver les jambes cuites à son sport, et garder des séances de jambes utiles. Pas de but « sport », aucune prescription d'endurance, aucune donnée de santé.

## La question
« Un autre sport à côté ? » Oui ouvre un écran : lequel, quels jours (ou « Ça change »), qu'est-ce qui passe d'abord.
- Inscription : sur l'écran des jours et du temps. Laissée vide, elle ne bloque pas et ne se repose pas.
- Déjà inscrit : la carte de l'accueil, posée SEULE, après les autres questions ; « Non » y est la réponse. Ensuite Profil et la ligne de Programme. Une question remise à plus tard met les autres en pause sept jours.
- « Autre » : la personne tape, une liste écrite par nous reconnaît le sport (accents et une lettre fausse tolérés). Inconnu : « Qu'est-ce qu'il te fatigue le plus ? ». Jamais deviné. Sa réponse passe devant la liste. Pas d'IA.
- Quatre familles : jambes, haut du corps, tout le corps (traité comme les jambes), pas grand-chose (rien ne change). Classement : convention, à relire par un coach.
- « Qu'est-ce qui passe d'abord » : seulement si le sport charge les jambes, et pas pour un débutant ni à 65 ans et plus.

## Effet 1 : la séance du jour
Le sport est aujourd'hui ou demain (ou la même zone a été chargée hier) et la séance qui vient la charge (4 séries ou plus) : l'app propose à la place la plus ancienne séance du dossier suivi qui ne la charge pas, et le dit. « Faire … quand même » reste en un geste.
- Une séance se décale UNE fois, jamais deux de suite : sinon des gens n'auraient plus aucune séance de jambes. Rejoué sur 12 semaines et 2 205 combinaisons : moitié moins de jambes la veille ou le jour du sport, jamais moins de 19 séances de jambes sur 24.
- Rien à retenir : « déjà décalée » se lit dans les séances faites.
- Muet : « Ça change », quatre jours de sport ou plus, toutes les séances chargent la zone, « Juste un carnet », question du dossier ouverte, programme à jours prévus par la personne. La page dit alors les jours à préférer.
- Le lendemain du sport n'est pas couvert : on ne sait pas si la sortie a eu lieu.

## Effet 2 : « Mon trail d'abord »
Les séances écrites changent, après l'avant / après et un oui. Même geste pour ses séances et pour un programme neuf (feuille ouverte après la création, après celle des tractions).
- Gros mouvement de jambes : mêmes séries, 5 reps à la barre et à la presse, 6 ailleurs ; jamais plus de reps qu'avant ; la zone de la ligne suit ; sans charge, les reps restent.
- Petits exercices de jambes en moins, sauf : le dernier exercice direct d'un muscle, le dernier leg curl (un soulevé ne plie pas le genou), les mollets, les muscles en priorité. Trois exercices au moins par séance, un tiers des séries de jambes en moins au plus.
- Le haut et le hip thrust ne bougent pas. Aucune série ajoutée ailleurs.
- Les équilibres ne proposent pas de remettre ce qui est parti ; le point des 8 semaines repart du changement et demande si le sport continue.
- « Je n'en fais plus », ou « La muscu » : les séances d'avant reviennent, ce que la personne a changé elle-même reste.

Coachs lus : lourd, peu, sans aller au bout. Science : le lourd est le mieux étayé pour la course ; presque rien pour la randonnée, l'escalade et la natation. 5 et 6 reps, la veille, une fois, un tiers, trois exercices : conventions.

## Une seule source
Les jours dits passent devant le cardio lu dans les séances (`cardioDuProgramme`), et son nom entre dans les phrases de la création.

## Ce qui s'écrit
`profiles.cartes_semaine.autre_sport` = `{ non: true, le, depuis? }` ou `{ sport, nom, zone, jours: [1..7] | 'change', dabord, le, ops, garde, depuis }`. `ops` : le journal des séances changées ; `garde` : le programme dont la personne a gardé les séances. Aucune colonne, aucune migration.

## Pas dans cette version
Une seule séance par semaine, semaine de course, saison, import de montre, lendemain de sortie.

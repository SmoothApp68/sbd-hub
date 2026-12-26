# Le coach suit un dossier : une seule réponse à « quel est ton programme ? » (26/12/2026)

Complète : ECRAN-SAISIE-V1.md, MOTEUR-PROGRESSION-V2.md.

Maquette relue par le designer, puis validée par Aurélien le 26/12.

## Ce qui n'allait pas
L'app avait deux réponses. L'accueil suivait le dossier de la dernière séance faite ; le coach (équilibres, « Ta priorité », point des 8 semaines, séries plus légères, changement de but) prenait toujours le dernier programme construit, même jamais commencé, même quitté.

## La règle (`Routines.dossierSuivi`, la seule source)
- Le dernier CHOIX de la personne tient : programme créé, cycle lancé, réponse à la carte, menu du dossier. Le plus récent des quatre, parmi les dossiers qui ont encore une séance en service.
- Une séance ne change jamais ce choix en silence. Les coachs ne changent pas un programme sur une séance.
- Deux séances de suite d'un même autre dossier, faites à partir du lundi qui suit le choix, la dernière depuis quatre semaines au plus : le coach demande, une fois. Deux est une convention.
- Une séance du dossier suivi refaite entre-temps : la question part d'elle-même.
- Après une réponse, les dossiers laissés ne se redemandent pas tant que ce choix tient. Muscu, cardio et étirements menés avec le programme : une question par dossier, pas plus.
- Le dossier choisi n'a plus eu de séance depuis quatre semaines et les deux dernières sont ailleurs : le coach demande, même si elles sont de deux dossiers différents, même après une réponse. Un programme quitté ne se propose jamais sans fin.
- Aucun choix, ou « Juste un carnet » : la dernière séance décide, comme avant.
- « Sans dossier » ne se choisit pas, donc ne se demande pas. Dans ce cas des quatre semaines, si la dernière séance est sans dossier, c'est elle qui décide.
- Une séance copiée « à la place de » compte pour le dossier de la séance remplacée (`Modele.routineTenue`).

## Ce qui la lit
L'accueil (« Prochaine séance », Programme, widget), après la semaine décalée qui passe toujours avant ; et tout ce que le coach propose sur le programme (`routinesDuProgramme`). L'accueil suit la dernière séance DU dossier suivi.
Une priorité en cours reste attachée à ses séances, où que soit le dossier suivi (`routinesDuMuscle`).
Gardent le programme CONSTRUIT, exprès : le format de la semaine, « Refaire mon programme », la carte des cycles, les essais de marche.

## Où ça se voit
- L'accueil, à la place unique : après le niveau, le bilan, les questions et le programme de l'inscription ; avant le point des 8 semaines, « Ta priorité », la piste et les équilibres. Deux boutons de même poids, aucun « Plus tard ». Tant qu'elle est ouverte, le point et les équilibres se taisent aussi ailleurs.
- Programme : « Suivi par le coach » à côté du nom, seulement à partir de deux dossiers. Le menu « ⋯ » d'un autre dossier : « Demander au coach de suivre ce dossier » ; celui du dossier suivi le dit.
- Rien en « Juste un carnet ».

## Ce qui s'écrit
`profiles.cartes_semaine.dossier_suivi` = `{ r, le, quand, dossier, autres }` (`autres` : les dossiers laissés). Aucune colonne, aucune migration. Un dossier renommé garde sa réponse ; un dossier vidé ou archivé rend le choix d'avant.

# « Ma priorité » : un seul écran, et une barre qui compte (26/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md.

Maquette validée par Aurélien le 26/12 (« Oui, comme la maquette »). Sa demande : une liste « muscle, exercice et figure », à déplier ou à chercher.

## La cause
« Couché » se choisissait déjà, mais ne changeait aucune séance, et rien ne le disait. À la création du programme, la même barre ajoutait des séries sur la même ligne, y compris en but Muscle, chez un débutant et en sèche. Deux règles pour un même choix.

## L'écran (`v2/js/ma-priorite.js`)
- Un composant, trois entrées : le Profil, le questionnaire, « Changer » depuis Programme.
- Familles repliées, dans l'ordre de la fiche de spécialité (`famillesDePriorite`) ; ce que la personne fait le plus souvent passe devant, avec son fait.
- Deux choix au plus, dont un seul exercice : un autre exercice prend la place du premier ; un troisième choix est refusé, et c'est dit. Un compte qui porte trois anciennes priorités, ou deux exercices, ne perd rien : il choisit lui-même ce qu'il retire.
- La recherche est celle des exercices de l'app. Un exercice sans règle propre met son muscle en priorité et l'écrit (« + Pectoraux »). Quand ce muscle tromperait (geste de tout le corps, avant-bras, trapèzes, étirement) : « Je ne sais pas encore le mettre en priorité. »
- Une séance ouverte : le choix est gardé, les séances se montrent après.
- La famille « figure » : `2026-12-26-figure-en-priorite.md`, livrée avec cet écran.

## Une barre en priorité (coachs)
- Squat, couché, soulevé, militaire, en Force et en Force et muscle seulement (`barreEnPriorite`). Une série de plus sur le passage le plus lourd, une sur le suivant, dans une autre séance ; le soulevé n'en reçoit qu'une. Même zone de reps, même charge : le moteur ne change pas.
- La même fonction sert la création et les séances déjà là (`Cibles.servirLesPriorites`) ; le journal des séances la rend à « Arrêter ».
- Rien ne s'ajoute, et la raison se dit : autre but (elle mène à son muscle), débutant, sèche, barre absente des séances, séance pleine.
- La durée déclarée passe avant : si la séance déborde, une isolation part, jamais ce qui aide la barre choisie.
- Au bout de 8 semaines, un fait : la série lourde a monté ou pas encore, à zone de reps égale. Jamais « grâce à ».

## Ce qui attend
Un choix fait en sèche ou pendant une séance garde sa raison (`ta_priorite_muscles.{cle}.attend`). Quand la raison est finie, l'accueil le propose une fois. Aucune migration.

## Statuts
Une série de plus sur la barre, l'ordre des familles, les 8 semaines : pratique de coachs ou convention, aucune étude ne compare ces choix. En sèche, ajouter des séries ne garde pas plus de muscle (roth-2023-volume-deficit-essai) : probable.

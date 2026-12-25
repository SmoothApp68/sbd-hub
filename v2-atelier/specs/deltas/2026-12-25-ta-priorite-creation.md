# « Ta priorité » dès la création du programme (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md. Suit `2026-12-25-ta-priorite.md`, `-muscles.md` et `-seances-reecrites.md`.

- Cause : une priorité cochée avant de construire n'avait ni journal ni suivi. Le muscle était servi mais « Arrêter » n'existait pas ; les tractions n'entraient dans aucune séance.
- Où : à la création (« Créer ces séances ») et au changement de format (« Remplacer mes séances »), les deux seuls endroits où le coach écrit un programme entier.
- Muscles : la construction les sert, comme avant. Elle marque chaque ligne servie (`pour: { base, zones }`, `Cibles.servirLesPriorites`), et `Priorite.journalDuProgramme` lit ces marques sur les routines ÉCRITES : une série reprise par la suite de la construction, ou un exercice enlevé dans l'aperçu, n'y est pas. Deux muscles sur une même ligne : leurs parts se suivent, dans l'ordre où la construction les sert. Le journal s'écrit même si la feuille est fermée pendant l'écriture, ou après une panne au milieu, pour les séances qui sont là. Rien ne s'ajoute, l'app note ce qu'elle a ajouté.
- Tractions : posées sur les séances écrites, par la même feuille avant / après et le même « oui » que partout. Elle s'ouvre à la suite, l'aperçu l'annonce. « Pas maintenant » laisse le programme tel quel. Un seul chemin, donc un seul « Arrêter ». Quand la construction les a déjà servies (Forme, débutant : l'aide seule), l'aperçu dit que ces séances sont déjà comme le coach les ferait, la feuille ne s'ouvre pas, et le Profil ne dit plus « Tes séances n'ont pas changé ». Une seule règle pour les trois : `tractionsDans`.
- Écarté : servir les tractions dans la construction. La dernière étape commune faisait dépasser la durée, et il aurait fallu un second calcul pour savoir quoi rendre.
- Durée : un programme neuf est déjà plein. Les tractions ajoutent quelques minutes que des séries courtes ne rendent pas toutes ; la feuille le dit (« La plus longue ferait environ 67 min, pour 60 min prévues »), la personne décide. Retirer aussi des séries aux gros exercices a été essayé : presque aucun gain, donc rejeté.
- Un muscle que le format choisi n'a pas pu servir se dit aussi sur « Avant / après » du format.
- Pas fait : la voie « depuis tes séances » (`Generateur.completer`) n'ajoute rien pour une priorité, donc n'a pas de journal.

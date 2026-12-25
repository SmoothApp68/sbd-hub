# « Ta priorité », première partie : les tractions (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md, ECRAN-PROFIL-V1.md, ECRAN-SAISIE-V1.md.

Maquette validée par Aurélien le 25/12, puis tour de table (coach et science, architecte, testeur, contradicteur).

## Pour qui, à quoi ça sert
Quelqu'un qui s'entraîne depuis longtemps, sait faire une traction et veut en enchaîner. Avant, cocher « Tractions » ne changeait rien à son programme, et la traction acquise ne lui était jamais demandée.

## Quand la carte se montre
Accueil, place du coach, juste avant la piste du jour. Toutes ces conditions : une traction sans aide vue en séance depuis douze semaines ; moins de six d'affilée ; aucune réponse déjà donnée ; des séances à changer ; ni « Juste un carnet », ni 65 ans et plus. Elle reste jusqu'à une réponse. « Plus tard » dit où la retrouver (Profil, « Ta priorité »).
Depuis le Profil, le même avant / après s'ouvre quand on valide « Tractions ». Sans traction vue en séance, il demande d'abord « Combien d'affilée, sans aide ? ».

## Ce que « oui » change (`Priorite.changements`, pur)
- Les tractions en tête des séances du haut, deux jours au plus, 3 séries, repos long. But Force et Force et muscle : après la grosse barre.
- Une aide (machine, sinon élastique) derrière, 3 × 8, à la place d'un autre tirage vertical. Sans aide possible : des descentes. L'aide garde le superset de l'exercice qu'elle remplace ; des tractions sorties d'un superset, la feuille le dit.
- Des tractions lestées faites depuis douze semaines : hors du chemin. Prévues seulement, elles ne sont jamais remplacées.
- Partie de zéro (l'aide et les descentes), la première traction réussie repropose la carte une fois, pour mettre les tractions dans ses séances ; ensuite, c'est sur la page, « Changer ou arrêter ».
- Débutant et but Forme : l'aide seule. 65 ans et plus, au Profil : l'aide seule.
- La séance reste dans la durée déclarée : des séries d'isolation en moins, jamais sous deux, jamais le dos ni un gros mouvement. La série enlevée est gardée telle quelle : l'arrêt la rend avec ses reps, à sa place. Si ça ne suffit pas, la feuille le dit.
- Rien ne s'écrit sans « Changer ces séances ». « Annuler » rend la priorité, le journal et les séances.

## Les reps en séance (`Priorite.repsDuJour`, passées à `Moteur.consigneDuCorps` par `chemin`)
Le nombre lu est ce que la personne TIENDRAIT : les reps faites plus la réserve notée, jamais plus du double de ce qui est fait (convention). 5 reps avec 3 en réserve : 8, donc hors du chemin. L'écran, lui, montre ce qui est fait. L'annonce de la prochaine fois lit aussi la séance du jour. Faire plus que « 1 rep ou plus » ne pose aucune question avant 6.

| Ce qu'elle tient d'affilée | Séries |
|---|---|
| 1 ou 2 | 1 ou plus, 1, 1 |
| 3 | 2 ou plus, 1, 1 |
| 4 | 2 ou plus, 2, 2 |
| 5 | 3 ou plus, 2, 2 |
| 6 et plus | la règle générale |
Après une coupure : 1 par série. Sur le chemin, pas d'étiquette de fourchette ni de « version plus facile » : l'aide est déjà dans la séance. Statut : pratique de coachs et convention, aucune étude trouvée sur ce cas.

## Où ça vit
- Programme : une ligne sous le nom du programme, « Ta priorité : Tractions, vers 3 d'affilée ». Elle ouvre la page `/saisie/priorite` : les étapes 1, 3, 6, ce qui a bougé depuis le début, « Changer ou arrêter ».
- Données : `profiles.cartes_semaine.ta_priorite`, `{ r:'oui', cle, le, n, ops }` ou `{ r:'tard', le }`. `ops` est le journal de ce qui a changé dans chaque routine. Aucune colonne, aucune migration.
- « Arrêter » rejoue le journal à l'envers et ne touche pas ce que la personne a changé depuis. Il rend aussi les supersets, et garde un exercice présent deux fois. La priorité que les tractions avaient prise revient, s'il reste une place, et la feuille le dit.
- Une séance du chemin supprimée l'arrête d'elle-même. Un programme refait ou un format changé vide le journal : `2026-12-25-ta-priorite-seances-reecrites.md`.

## Pas encore là
La création de programme (elle garde son effet d'aujourd'hui), l'essai après quatre semaines sans changement, le point à huit semaines, les muscles, les figures.

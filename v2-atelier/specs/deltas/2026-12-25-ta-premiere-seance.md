# « Ta première séance, comment ça se passe » (25/12/2026)

Complète : ECRAN-SAISIE-V1.md

Suite de `2026-12-25-fiche-des-machines.md` (maquette v4 validée le 25/12). Pour une personne qui n'ose pas aller à la salle parce qu'elle ne sait pas quoi faire une fois sur place : elle
lit chez elle ce qui va se passer.

## Où et jusqu'à quand

Un lien sous « Démarrer », sur la carte de l'accueil. UNE règle, `THFichesMachines.premiereSeance` : débutant (`Profil.estDebutant`), en salle (matériel connu et `Profil.enSalle`), aucune séance dans
l'historique une fois celui-ci lu, une routine sur la carte. Il disparaît dès qu'une séance existe. Rien n'oblige à l'ouvrir, rien n'est écrit en base, « Démarrer » reste le seul bouton plein.

## Ce que dit la feuille

La durée de la carte (la même, jamais un second calcul), « sans compter le vestiaire ni la marche » ; le sac ; l'arrivée ; chaque exercice de la routine avec son image et une ligne ; la fin.

- La ligne dit ce que la personne va voir et faire, sans muscle, sans charge, sans promesse, sans masculin ni féminin. Un exercice sans ligne se montre par son nom et son image.
- « Tu peux t'arrêter après quatre exercices » seulement s'il y en a plus de quatre ; sinon « avant la fin ». Quatre est une convention. La phrase nomme « Terminer » : « Abandonner » efface la séance.
- Le sac, le vestiaire et les 5 minutes de marche sont une pratique de coachs. Aucune étude trouvée sur une app qui prépare la première séance : ne jamais les dire prouvés.
- Ni nourriture, ni poids, ni douleur, ni peur nommée.

Tests : `tests/unit/v2-ta-premiere-seance.test.js`, `tests/banc/fiche-machines.js`.

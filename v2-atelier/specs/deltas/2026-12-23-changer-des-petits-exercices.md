# Changer des petits exercices à la fin d'un bloc
Complète : MOTEUR-PROGRESSION-V2.md

T02 Q29, maquette validée le 23/12/2026. Changer d'exercice ne fait ni gagner ni perdre de muscle ; des pratiquants qui changent ont un peu plus
envie de s'entraîner (Baz-Valle 2019, 21 hommes, 8 semaines). C'est donc une option, jamais une recommandation.

**L'écran.** Sur la carte de fin de bloc, un lien « Changer des petits exercices › ». Il n'existe que s'il y a quelque chose à changer. La feuille
montre une ligne par exercice, « Garder » choisi partout ; « Changer » se bloque au plafond. « Changer » écrit les routines du dossier et dit
« Fait : … » avec « Annuler ».

**La règle**, une fonction : `Generateur.petitsExercicesAChanger`.

- Un petit exercice est une isolation à charge et reps. Jamais une barre lourde, un exercice du bloc, un exercice prioritaire, une figure. Jamais
  pour un débutant, ni en « Juste un carnet ».
- Le remplaçant travaille les mêmes muscles principaux, avec le matériel de la personne, hors de ses écartés et hors du dossier. L'ordre est celui de
  « Remplacer » (`Seance.exercicesProposes` et `Generateur.rangDuRemplacant`). Un exercice jamais fait vient des listes du coach (`MOTIFS`).
- La place garde ses séries, ses reps, son superset et sa dégressive. Si le remplaçant ne le permet pas (paire défaite ou séparée par la personne,
  matériel sans charge pour une dégressive), il n'est pas proposé.
- La moitié de la liste au plus (au moins un), une fois par bloc : conventions de l'app, pour garder des repères. Le « Pourquoi » le dit.
- L'ancien exercice garde son historique. Le nouveau n'a pas de charge : le calage habituel la trouve.

Ce que le bloc a changé se range dans `profiles.cartes_semaine.petits_exercices[bloc]`. L'écriture est celle de « Changer un accessoire »
(`changerDesExercices`), et les deux cartes partagent `premierRemplacant`.

Test : `tests/unit/v2-petits-exercices.test.js`, banc `seance-ecran.js` [Q29].

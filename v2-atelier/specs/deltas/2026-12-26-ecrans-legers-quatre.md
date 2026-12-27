# Des écrans légers : page d'un exercice, « Pourquoi ? », Volume, Statistiques (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Troisième lot. Maquette https://claude.ai/artifact/9Hs4yx7rTXrJsFmfFzP1eS, validée par Aurélien le 26/12/2026. Règle : `.claude/rules/ecrans-legers.md`.
Aucune charge, aucune consigne et aucune médaille ne change : seule la place des choses change, et la date d'un record refait (plus bas).

## La page d'un exercice
- Le chiffre, la courbe, puis une ligne « Dernière séance » (elle ouvre l'historique) et « Poser un objectif » tant qu'il n'y en a pas.
- « Mes records » : cinq séries au plus (`Modele.recordsALaVue`). Une série qu'une autre dépasse, plus lourde et au moins aussi longue, ne s'y montre pas. Le reste est sous
  « Comparer à il y a 6 mois et 1 an » (ou « Rep par rep »), absent quand il n'y a rien à comparer.
- « Rapporté à mon poids » et « Comment c'est calculé » s'ouvrent. Le trajet garde ses dates exactes (« du 30 juin au 22 déc. »), pas « en 6 mois » comme sur la maquette.
- Un record refait à la même charge garde le jour de la première fois (`Modele.tableParReps`), comme sa médaille et comme le tableau « Comparer ».
- L'historique : une séance, deux lignes (la date et la routine ; les séries de travail). Toucher ouvre la séance, où sont les chauffes.
- Une date d'une autre année garde son année.

## « Pourquoi ? »
- Dans l'ordre où on se pose la question : la conclusion en grand, la raison, la dernière séance sur une ligne, ce qui a changé aujourd'hui.
- « Ma zone et mes séries », « La chauffe » et « D'où ça vient » s'ouvrent ; venir de la tête d'un exercice pour sa chauffe ouvre la chauffe. Tant que la raison de
  la chauffe n'a pas été lue (le point ambre de « Pourquoi ? »), elle s'ouvre avec la feuille.
- La liste des séries déjà à l'écran n'y est plus, sauf une ligne qui a sa propre raison. La limite de messages du jour se lit dans la discussion avec le coach.

## Volume par muscle
- Le dessin, puis les huit groupes, à 0 compris (`Semaine.tousLesGroupes`). La liste des dix-huit muscles est partie : ils sont dans leur groupe, abducteurs compris.
  La légende du dessin dit le nombre seul : le dessin du dos n'a pas les trapèzes, le groupe « Dos » si.
- « Comparer deux périodes » (le radar et ses chiffres) est fermé.
- Homme ou Femme : Réglages, « Moi », « Dessin du corps ». Toujours un choix de l'appareil ; sans choix, il suit « Sexe ».

## Statistiques
- « Mes exercices », puis des lignes : Records, Mes médailles (même place, fermées), Volume par muscle, Poids de corps. « Peser » est à part, 44 px.
- La légende dit « 6 derniers mois » sans les dates : la page de chaque exercice les donne.

## Profil
- Les totaux passent sous le graphique, comme sur la maquette du deuxième lot.

## Un affichage agrandi
- Sous 350 px de large (affichage agrandi dans le téléphone, zoom des pages), « PRÉC. » s'efface pendant la séance : la case des kilos tombait à 18 px à 320, 0 à 300.
  « Pourquoi ? » passe à la ligne. Un superset garde sa grille.
- Une ligne de Records qui ouvre sa séance est un vrai bouton.

## Une série validée reste complète
- Vider une case obligatoire (reps, charge, durée) d'une série validée puis quitter la case ne l'écrit plus vide : la série garde sa valeur. Pour la retirer, on la
  décoche. La règle est celle de la validation (`Seance.casesManquantes`, lue par `casesPerdues`). Test : `tests/unit/v2-carnet-saisie-sure.test.js`.

Test : `tests/unit/v2-ecrans-legers-quatre.test.js`.

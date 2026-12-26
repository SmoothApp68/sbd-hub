# Une figure en priorité (26/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.17). Suite de `2026-12-26-ma-priorite.md`, même maquette validée par Aurélien.

## La cause
« Viser » une figure, dans la conversation avec le coach, écrivait un nom au profil. Hors du but Calisthénie, aucune séance ne changeait et rien ne le disait. Deux portes pour un même choix : il n'en reste qu'une, « Ma priorité ». Le bouton du chat l'ouvre, cochée.

## Ce qui se passe (`v2/js/figure.js`, pur)
1. **Où elle en est.** Lu dans les séances. Rien vu pour une base (tractions, dips, pompes) : un nombre demandé, un seul à la fois.
2. **La recette** (`recette`). Chaque colonne (tirer, pousser) donne une ligne : la première étape pas encore acquise, ou la base tant qu'elle manque. La base des tractions suit le chemin des tractions déjà en ligne, jusqu'au nombre que la figure demande. « Commencer avec de l'aide » (muscle-up) ou « par sa version la plus facile » passe outre la base, sur demande de la personne.
3. **La dose.** 3 séries de 3 reps en zone 3 à 5, ou 3 tenues ; 2 séries en sèche, prises sur les séries courtes. Le tirage les deux jours, la poussée le second. En tête, après la barre lourde. Au-delà de 22 séries par semaine ou 11 par séance pour le muscle, une isolation du même muscle cède, à défaut un exercice composé, jamais une barre lourde ni sous deux séries : quand tout est déjà à deux séries, le repère est dépassé. Au-delà de la durée déclarée, une série courte cède tant qu'aucun muscle n'y perd ; ce qui dépasse encore se dit, en minutes. Un muscle en priorité à côté n'ajoute ni ne prend rien aux étapes de la figure.
4. **Une tenue jamais faite** commence par une tenue max (`Moteur.tenueMaxDue`) : la feuille le dit.
5. **La suite** (`suite`). Une étape tenue sur deux séances (`Moteur.marcheTenue`, ou le seuil du catalogue pour une tenue), ou une étape plus haute : l'accueil propose « Passer à la suite ». L'ancienne sort, la neuve entre, d'un même « oui », dans le même journal ; si la neuve ne peut pas se poser, rien ne bouge. « Pas maintenant » vaut pour cette étape. `Moteur` ne propose plus sa propre carte pour ces mêmes étapes. Une étape faite une seule fois ne compte pas ici (`o.compte` d'`ouEnEstPourFigure`) ; le chat, lui, dit ce qui a été fait. Une colonne finie avant l'autre reste en place jusqu'à la suite.
6. **La page** : le chemin déjà dessiné dans le chat, puis ce qui a bougé depuis le début. Au bout de 8 semaines, un fait.

Le choix vit dans `figure_visee` (colonne existante) ; `Profil.choixDe` le réunit aux priorités, `Profil.champsDuChoix` le range. Le journal est celui des muscles (`muscle:<figure>`). Aucune migration.
7. **Ses séances le font déjà.** Rien ne change, la feuille le dit, et la figure est suivie quand même : un changement vide au journal (`Figure.changements`). Sinon la suite ne viendrait jamais. Une figure choisie à la place des tractions passe par là : ses séances restent les mêmes.
8. **Le journal** (`2026-12-26-un-seul-journal.md`) : une série ajoutée par un « oui » et déjà retirée par le suivant ne se retire pas deux fois, et chaque série gardée suit sa place (`decaler`). Sur 20 000 suites tirées au hasard, 2 rendent deux séries dans l'autre ordre, aucune n'en perd.
9. **Une feuille qui s'ouvre, se ferme ou passe à l'étape d'après** attend un nouveau toucher (`montrerLaFeuille`, `attendreUnNouveauToucher`), dans toute l'app.

## Qui n'en a pas
65 ans et plus, ou rythme Prudent : aucune figure proposée, aucun texte n'en parle. Pas de barre de traction : la ligne le dit. En but Calisthénie, une figure servie par la construction n'a pas de journal : pas de seconde dose, et pas de ligne « Ma priorité ». En choisir une autre propose de refaire le programme ; rien ne se pose par-dessus.

## Statuts
Les nombres de base (« environ 5 tractions »), 3 × 3, deux séances, 22 et 11 : pratique de coachs ou convention. Aucune étude trouvée sur une figure ajoutée à un programme de musculation.

## Pas fait
« Avant : les poignets, 2 minutes » (planche, poirier) et la phrase sur le poteau (drapeau) : à écrire dans la fiche de l'exercice, pas dans la séance.

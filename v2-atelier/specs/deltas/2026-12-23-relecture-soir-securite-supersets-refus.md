# Trois promesses tenues partout (relecture du soir)

Complète : MOTEUR-PROGRESSION-V2.md

Trois défauts trouvés à la seconde relecture du 23/12/2026 (SEQ-6, CTD-2, PRO-N2). Aucune règle du coach, aucune charge, aucun invariant de plus.

- **La fiche de sécurité suit le mouvement, pas la routine.** Un premier squat ou couché à la barre choisi EN COURS de séance n'avait ni fiche ni rappel. Choisir un exercice n'est pas l'effort : tout exercice qui entre en séance (remplaçant, « Machine prise », catalogue, marche, exercice du groupe) passe par `apresLEntreeDUnExercice` (app.js), qui pose sa ligne de plus puis ouvre la fiche si le mouvement n'a jamais été fait et que la séance n'a pas déjà ouvert cette fiche. Un couché déjà connu n'en a ouvert aucune : l'incliné jamais fait, ajouté à côté, a la sienne. En correction d'une séance passée : rien.
- **« Non » aux exercices enchaînés vaut aussi pour « J'ai peu de temps ».** `optionsDeLaCoupe`, lue par toutes les coupes d'une séance, porte la réponse (`sansSuperset`) et les paires séparées (`separation`, `Generateur.separationsDesPaires`). « Oui » ou pas de réponse : la coupe groupe comme avant, jamais une paire séparée. La réponse se lit telle quelle (`Profil.choixDesSupersets`) : elle tient même si le but ou le niveau change. La carte « Temps » de « Ta semaine » ne promet plus de supersets à qui a dit « Non ».
- **« Je n'en veux pas » s'écrit même après une création coupée.** Le dossier et la date s'écrivent une fois, à la première routine ; les refus s'écrivent avec elle, puis de nouveau si la personne en a dit d'autres avant de reprendre.
- **Tests** : `v2-securites-couche`, `v2-supersets-au-programme`, `v2-programme-construit-apercu`.

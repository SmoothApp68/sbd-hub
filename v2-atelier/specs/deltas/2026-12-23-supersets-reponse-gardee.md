# La réponse aux supersets se garde

Complète : QUESTIONNAIRE-COACH-V2.md

Constaté en prod le 23/12/2026 : à « Tu veux enchaîner certains exercices ? », toucher « Oui » ou « Non » ne cochait rien et n'écrivait rien.
La clé `supersets` manquait à la liste des réponses que `Questionnaire.appliquerChoix` garde (`CHOIX`).

- Tout écran qui pose une option ou une puce voit sa clé gardée : `tests/unit/v2-questionnaire.test.js` touche chaque réponse de chaque écran
  et vérifie que l'écran redessiné la porte. Une clé oubliée le fait échouer.
- « Oui », avec des paires que la personne fait déjà et aucune autre à proposer : « Je garde les paires que tu fais déjà. Je n'en ai pas d'autre
  à te proposer. » (`Generateur.lignesDesSupersets`), jamais « Je n'ai trouvé aucune paire » à côté d'une paire visible.

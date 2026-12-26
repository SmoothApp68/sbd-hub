# Ce que TrainBase garde des messages au coach

Complète : ECRAN-SAISIE-V1.md

La page Confidentialité ne disait pas que les questions sont gardées 30 jours (la phrase vivait dans le bloc de « Lire mes notes », éteint), et ne
parlait pas du compteur de messages par jour.

| Donnée | Table | Lien avec le compte | Durée |
|---|---|---|---|
| La question et la réponse de « Demander au coach » | `assistant_questions` | aucun | 30 jours |
| Le nombre de messages par jour | `assistant_quota` | oui | effacé au bout de 3 jours |
| « Parler au coach » | rien n'est gardé | | |

- **Une source**, `THAssistant.CONSERVATION`, lue par l'accord et par la page (`mentions.js`, `dureesIA`), que « Lire mes notes » soit ouverte ou non.
- « Sans lien avec ton compte », jamais « sans ton nom » : quelqu'un peut écrire son nom dans sa question.
- **La base fait ce que la page dit** : v2_188 (questions) et v2_189 (compteur), une tâche chaque nuit. L'effacement n'avait lieu qu'à la question
  suivante. ⚠️ Cette page ne sort qu'une fois les deux tâches en place.

Test : `tests/unit/v2-mentions.test.js`.

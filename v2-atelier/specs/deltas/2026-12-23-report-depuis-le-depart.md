# La question de fin compare la séance à la routine de son départ (23/12/2026)

Complète : ECRAN-SAISIE-V1.md §6.2 et §6.3

Avant (ROU-2) : la routine changeait sur un autre appareil pendant la séance, l'app se rouvrait, et l'exercice ajouté là-bas était dit
« retiré » ; « Reporter sur la routine » l'effaçait. La séance se comparait à la routine d'aujourd'hui, pas à celle dont elle est partie.

- `Seance.ecartsRoutine` part de `seance.routine_depart` : ce que la séance a changé se pose sur la routine d'aujourd'hui par la fusion qui
  sert déjà à l'envoi (`Routines.fusionner`), et les écarts dits sont ceux qui s'écriraient. Ce qui a changé ailleurs reste, sans question.
- Le même exercice ajouté des deux côtés n'est écrit qu'une fois.
- **Limite** : `routine_depart` vit sur le téléphone. Une séance reprise sur un autre appareil se compare encore à la routine d'aujourd'hui.
- « Mettre à jour une routine » depuis une séance passée ne change pas : la personne choisit la séance comme modèle.

Test : `tests/unit/v2-report-depuis-le-depart.test.js`.

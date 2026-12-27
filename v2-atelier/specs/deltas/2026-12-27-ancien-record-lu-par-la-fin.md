Complète : ECRAN-PROFIL-V1.md

# « Ancien record » se lit depuis la dernière séance (27/12/2026)

La ligne « Ancien record » de la page d'un exercice recalculait les records de toutes ses séances pour n'en garder que le dernier. Sur un long historique, ouvrir la page
prenait deux fois plus de temps qu'avant cette ligne.

`faits.ancienRecordDeLExercice` part de la dernière séance et s'arrête à la première où la charge la plus lourde a été battue. La règle ne change pas : c'est toujours celle de la
médaille (`recordsCalcules`). Le tri reste croissant et se lit par la fin : trié dans l'autre sens, deux séances au même début donneraient l'autre des deux.

Un exercice dont la charge n'a jamais été battue se relit en entier, comme avant.

Test : `tests/unit/v2-ancien-record-vite.test.js` (même réponse qu'en lisant tout, et l'arrêt).

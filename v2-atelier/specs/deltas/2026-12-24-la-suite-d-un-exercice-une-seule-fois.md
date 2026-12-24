# « La prochaine fois » d'un exercice ne se recalcule que s'il change

Complète : MOTEUR-PROGRESSION-V2.md §9.13 bis

**Racine.** `suiteDe` (la consigne de la séance d'après, dite quand l'exercice est fini) gardait son résultat sous une clé qui portait les validations de TOUTE la séance. Chaque série validée recalculait donc la suite de tous les exercices déjà finis : une consigne complète chacun, et jusqu'à deux de plus quand la phrase « il te manque N reps » se rejoue. Plus la séance avançait, plus chaque validation était lente.

- **La clé est ce que le moteur reçoit pour CET exercice** : ses séries faites, entières, ses gestes, ses options, la routine, le début de la séance et le jour. Une série d'un autre exercice ne la change pas ; une charge corrigée, un type changé, un effort noté, une zone choisie, une marche de l'escalier la changent, comme avant.
- `empreinteSerie` et `empreinteValidations` n'ont plus de lecteur : retirées.
- **Aucune consigne, aucune phrase ne change.**
- Reste : la dernière série d'un exercice calcule sa suite, une fois, dans le geste. C'est un vrai calcul, nécessaire à la phrase qui s'affiche.
- Test : `tests/unit/v2-suite-et-fin.test.js` ; mutations : `tests/banc/mutations-suite-une-fois.json` ; mesure : `node tests/banc/vitesse.js --series`.

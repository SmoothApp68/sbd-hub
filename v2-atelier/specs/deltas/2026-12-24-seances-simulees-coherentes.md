# Ce que des mois de séances rejouées ont relevé

Complète : MOTEUR-PROGRESSION-V2.md (§9.13 bis, §9.28, §9.41, §9.42), REGISTRE-INVARIANTS.md (I26, I27, I118, I156, I167, I185, I245)

Douze vies simulées ont été relues, contrôle par contrôle. Chaque alerte a été suivie jusqu'à sa cause.

## Trois choses que la personne pouvait voir

- **La zone qu'elle a choisie reste dite.** Après un jour sans, ou une charge tenue après un 0 rep, le fondement était refait à la main à trois endroits et oubliait
  `correction` et `zoneFigee` : le « Pourquoi » ne disait plus « choisie par toi ». Ce qu'un fondement refait garde est UNE liste (`FONDEMENT_MINIMAL`, `fondementGarde`).
- **La recherche de charge ne redemande pas une charge restée à 0 rep.** Elle ne connaissait que le 0 rep de la séance juste avant ; elle lit maintenant aussi le plafond encore
  ouvert (`chargeDuPlafondZero`, la charge que le gris écarte déjà). « Tenter » l'ouvre toujours.
- **La carte de la forme du jour ne se pose pas là où le coach se tait.** Un exercice en recherche de charge, ou « sans coach cette fois », la laisse au suivant.

En Forme, « + Chauffe » sur un muscle déjà sollicité donne la même montée que la proposition (elle en rendait une plus courte).

## Quatre contrôles qui accusaient à tort

- **I167** : après un jour sans, `fondement.date` reste celle de la dernière séance tenue ; la séance plus légère qui a rendu la charge se lit dans `jourSans.lue`.
- **I26** : « Ta série restée à 55 kg passera à 57,5 kg », et le cran proposé que la personne n'a pas pris, ont pour source la ligne haute de la consigne ; un recul fait après un 0 rep garde la
  charge ratée parmi ses sources.
- **I245** : la tolérance suit le pas que la montée a lu (`proposition.pas`) ; des haltères de 4 en 4 n'ont rien entre 16 et 20 kg.
- **I27** : une consigne d'après un 0 rep n'a pas de zone ; elle ne se compare pas, aujourd'hui comme dans la suite (`consigneAvecZone`).

Vérifié par `tests/unit/v2-seances-simulees-coherentes.test.js` et `tests/banc/mutations-seances-simulees.json`.

## Reste

I80 au plancher du matériel : première fois en Mix à la barre vide, la charge ne peut pas descendre et l'état reste « progression ». La consigne est juste, le contrôle ne connaît pas le plancher.

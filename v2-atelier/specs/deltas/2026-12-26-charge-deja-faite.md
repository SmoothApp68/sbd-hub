# Une charge déjà faite existe

Complète : MOTEUR-PROGRESSION-V2.md (§9.14 bis)

## Le défaut
« 73 kg × 12 : je note que ta machine n'a pas 79 kg », juste sous « 79 kg × 11, 11 » (Aurélien, 26/12/2026). Depuis le 14/12, toute charge tapée à moins d'un cran de la charge prévue, sur une poulie ou une machine, était lue comme un manque de la machine. Or la charge de travail est presque toujours une charge déjà faite : la phrase affirmait une chose que l'app ne sait pas, et la suite de la séance changeait de charge.

## La règle
- L'ajustement ne vaut que pour une charge **jamais faite** sur cet exercice, dans n'importe quelle salle (`Moteur`, `chargeDejaFaite`, la même lecture que le « ≈ »).
- Sinon, prendre une autre charge est un choix : « plus léger que prévu, la suite reste à 79 kg », ou l'élan. Ces deux règles existaient, rien n'est ajouté.
- La phrase ne parle plus de la machine : « 30 kg × 12 : la suite part de 30 kg. »

## Limite connue
Dans une autre salle, une machine peut ne pas avoir une charge faite ailleurs. L'app ne le sait pas et ne le dit pas : la personne tape sa charge.

Test : `tests/unit/v2-ajustement-marche.test.js`.

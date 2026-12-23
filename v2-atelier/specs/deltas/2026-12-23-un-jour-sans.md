# Un jour sans, puis retour à ta charge (23/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md §9.39, §9.42 bis (le jour sans) et le delta `2026-12-23-seance-jugee-sur-la-demande.md`

Avant : 0 rep à une charge tenue donnait UNE séance à −5 %, puis le retour ; 1 rep à la même charge baissait la charge pour de bon, jusqu'à −20 %. Faire une rep de plus coûtait plus cher.

| Ce qui s'est passé à la charge de travail | La séance suivante | Ensuite |
|---|---|---|
| Charge tenue 2 séances ou plus, premier raté de loin (0 rep compris) | un recul (`RECUL_PART`, au cran), aux reps demandées | si elle passe, retour à la charge et au niveau tenus |
| Le même, débutant, Forme, 65 ans et plus | le même recul | pas de retour imposé : la charge remonte un cran à la fois |
| Deuxième raté de loin de suite, ou charge pas encore tenue 2 séances | l'estimation (`chargeDuRetourDe`) | la progression repart de là |

- **Raté de loin** : le seuil de I321 (`ZONES[].loin` reps sous la zone). Moins que ça : rien ne change (même charge, puis la deuxième fois elle baisse).
- **UNE lecture**, `tenueAvantLeRate` : au moins `JOUR_SANS_LUES` séances tenues à cette charge (au bas de la zone, dans la fenêtre du report), et la dernière séance à cette charge ou au-dessus a tenu. Un 0 rep y compte comme un raté. Lue par la consigne, par la réaction en séance (`verdictEnSeance.jourSans`) et par la règle du 0 rep.
- **Jamais une charge nouvelle ni une montée** : elles n'ont pas été tenues, elles gardent la baisse de I321.
- **Le 0 rep qui n'est pas un jour sans** ne donne jamais plus lourd qu'une seule rep au même endroit : la même charge du retour. Un 0 rep au-dessus de la charge de travail (un essai raté) ne change pas.
- **En séance** : la charge de travail reste, donc « On finit à X kg », jamais « On passe à ».
- **La séance plus légère** ne compte ni pour la stagnation ni dans les paris vérifiés (`fondement.jourSans`), comme après un 0 rep. Elle est dite : « Sous tes 6-8 : je baisse à 37,5 kg × 8 pour cette séance. », puis « Je reviens à ta charge de travail : 40 kg × 8. »
- Vérifié par I321 (un jour sans sur une charge tenue, une seule séance, jamais de retour promis à une population protégée, paris marqués) et I322.

**Sources.** Aucune étude ne compare ces façons de faire. La force d'un jour à l'autre varie de 4 % environ (Grgic 2020) : un raté isolé à une charge tenue deux fois ne prouve pas une perte. Les coachs gardent ou allègent d'environ 5 % après un raté et ne baissent pour de bon qu'à la répétition (remise à zéro du débutant, Progressive Rehab & Strength) ; l'APRE baisse de 2,5 à 5 kg sur une séance ratée. Contre : Stronger by Science baisse dès la première série ratée. « Deux séances tenues » est une convention [K].

Reste : le débutant qui rate de loin en séance n'a toujours pas de réaction (choix écrit, §9.39).

Tests : `tests/unit/v2-un-jour-sans.test.js`. Mutations : `tests/banc/mutations-un-jour-sans.json`.

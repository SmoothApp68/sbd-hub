# La charge nouvelle, dès la première série

Complète : MOTEUR-PROGRESSION-V2.md (§9.7, §9.8). Remplace, sauf pour un gros cran, l'échelle « une série d'essai, puis une série de plus par séance ». Choix d'Aurélien le 27/12/2026, 10 h 32 (« Selon le rythme »).

## La règle

Exemple : 3 séries de 9 à 12 reps à 80 kg.

| | Me ménager | Normal | Me pousser |
|---|---|---|---|
| On monte quand (inchangé) | les 3 séries à 12, deux séances de suite | les 2 premières séries à 12 | une série à 12 |
| La charge nouvelle | 82,5 kg × 9, à toutes les séries | pareil | pareil |
| On revient à 80 kg dans la séance | une série sous 9, ou à fond | une série sous 9 | la deuxième série sous 9 |
| La fois d'après | première série tenue : on refait 82,5 kg ; ratée : 80 kg, et les reps se regagnent | pareil | pareil |

- **Débutant, 65 ans et plus, Forme** : le retour se fait toujours à la première série sous la zone, même en « Me pousser ».
- **0 rep à la charge nouvelle** : la charge d'avant, à ses reps, jamais un cran encore plus bas.
- **Si la personne reste à la charge d'avant** : dans la zone, la phrase d'un jour plus léger ; sous la zone, le raté se juge à cette charge-là.
- **Sous la zone après un repos trop court** (règle du 20/12, inchangée) : une fois, la même charge avec « +1 min », et la suite vise le bas de la zone, jamais dessous (I119) ; la série ratée d'après ramène à la charge d'avant.
- **Ce qui allège part de la charge d'avant** (semaine légère, jour plus léger, « Alléger ») : `ligneDAvant`, jamais la charge nouvelle ni ses reps d'essai.
- **À fond au bas de la zone** : la suite ne vise jamais moins que le bas, puisque c'est là que l'on reviendrait.
- **Le plancher de la dernière série** (§9.2 ter) ne touche pas une charge qu'on essaie : 82,5 kg × 9, 8, 6 se refait à 9, jamais à 8 (R210-1). Pareil quand la charge a été essayée d'elle-même, à fond et sous la zone : la fois d'après vise le bas de la zone (`plafonnerAFond`).
- **Un essai déjà tenu** (fait avant ce changement, ou posé par la personne) se refait à toutes les séries, aux reps tenues.
- **Force, essai raté** (delta 2026-12-27-essai-rate-en-force) : inchangé, on reste à 5 reps ; quand l'essai revient, il est sur toutes les séries.

## Ce qui garde sa série d'essai

Un gros cran (haltères 28 → 32 kg, isolation), un saut au-delà du plafond, une aide, un élastique, un cran sans chiffre : `test_propose`, `garde`, `etend`, `rejoint`, `attend`, `tout_passe`, inchangés.

## Dans le code

`fondement.monte = { de, niveau, cause, ratees, aFond }`, posé par `Moteur.consignePour` ; la charge nouvelle n'est écrite qu'une fois, sur la ligne. `cause` : `haut`, `tenue` (un essai passé), `encore` (la première série a tenu, pas les suivantes), `retest`, `un_cran`.
Le seuil du retour est écrit dans la consigne (`seuilDuRetour`) : la phrase du « Pourquoi » et la réaction en séance lisent le même. I327 (`Plan.verifierChargeNouvelle`).

La série de mesure (semaine de test, « Je tente mon max ») se pré-remplit avec les reps que la phrase demande (`preremplir`, plan.js).

## Pourquoi

*Coachs* : toutes les séries à la charge nouvelle (RippedBody, Alpha Progression, StrengthLog, Stronger by Science) ; deux séances réussies avant de monter, règle « 2 pour 2 » de la NSCA. Aucune étude ne compare ces façons de faire.
« À fond » en « Me ménager » et « la deuxième série » en « Me pousser » sont des conventions de l'app.

Joué sur 500 carnets inventés (26 séances à la barre) : une charge s'installe en 1 séance au lieu de 4 ou 5 ; les séances avec une série sous la zone passent de 13 à 14 sur 100 (« Me ménager »), de 15 à 20 (« Normal »), de 17 à 24 (« Me pousser »).
Les reculs de charge restent rares (0,1 par carnet). La simulation montre la barre, pas un corps : ne jamais promettre plus de force.

# La barre vide trop lourde : une question, puis des haltères, puis la barre revient

Complète : MOTEUR-PROGRESSION-V2.md, ECRAN-SAISIE-V1.md, REGISTRE-INVARIANTS.md

29/12/2026, maquette validée par Aurélien. Avant : quand la barre vide n'avait pas été tenue, la séance d'après reposait la même barre sans rien dire ; rien n'existe
de plus léger que la barre la plus légère connue, donc la règle de charge n'avait nulle part où descendre.

## Quand

- UNE règle, celle qui juge toute charge (`Moteur.jugerLaCharge`, I321), posée comme si une charge plus légère existait : assez loin sous la zone, une séance suffit ; de peu,
  deux séances sans gain ; dans la zone, jamais. La zone est celle que la règle de charge lit (fixée, sinon celle des reps que la recherche visait). Une barre déjà tenue n'est trop lourde qu'à la deuxième séance ratée de suite. Une décharge ne compte pas.
- Elle s'écrit dans la consigne (`fondement.barreLourde` : charge, reps, zone, date). Les profils n'ont pas de règle à part : la zone vient du but.

- La tolérance d'un gros cran (I321 : il « s'installe » sous la zone) vaut pour une charge où l'on est MONTÉ. Une barre vide prise d'entrée (`barrePriseDEntree` : rien de plus léger fait avant)
  n'en a pas : une fois « Ma salle » à 15 kg, 20 kg × 5 et 4 baisse dès la séance suivante. Sans cela la réponse « Oui, 15 kg » laissait 20 kg à l'écran (vu au banc le 29/12).

## Les quatre écrans (une carte, `x.carteBarre`, au plan ; ses mots viennent du moteur)

| Moment | Titre et gris | Carte |
|---|---|---|
| Avant la première série | « 20 kg, c'était trop lourd », « La dernière fois : 5 et 4 reps. Je vise 9 à 12. » | « Ta salle a une barre plus légère ? » : Oui, 15 kg ; Oui, 10 kg ; Non, pas plus légère ; Garder la barre de 20 kg |
| Oui | « 15 kg × 9 », « La barre de 15 kg, sans disque. » ; 17,5 kg × 9 quand 20 kg × 5 était passé ; après 0 rep, « Essai 1 : 15 kg × 10 » | aucune |
| Non | les haltères prennent la place, « Annuler » | « Les prochaines fois aussi ? » : Oui, changer ma routine ; Juste aujourd'hui |
| Les haltères valent la barre | la consigne du jour | « Tu es prêt pour la barre » : Repasser à la barre ; Rester aux haltères |

- La réponse va dans `ma_salle.barre_kg` : la question ne se pose qu'une fois. Poids déjà dit : la carte propose seulement les haltères ou garder la barre. Sans exercice aux
  haltères pour la remplacer, il ne reste que la barre plus légère ou la garder.
- La même carte sert pendant la séance, après une première série ratée (`x.calage.barrePropose`). Elle remplace « Une barre plus légère de ma salle ».
- « Oui, changer ma routine » change toutes les routines en service qui portent la barre ; le retour ne change que celles-là.
- Le retour : la dernière séance aux haltères a pesé au moins la barre (la paire), toutes ses séries dans la zone. « Rester aux haltères » : 28 jours sans la question. La barre
  ratée au retour : il faut plus lourd aux haltères que la fois d'avant. Une barre qui revient se recherche depuis la barre vide.
- « Refaire mon programme » ne ramène pas une barre que des haltères remplacent.

## Où c'est écrit

Gestes de la séance : `barre_halteres`, `barre_routine`, `barre_aujourdhui`, `barre_revenue`, `barre_refusee`, `barre_gardee`. Lus d'une séance à l'autre par `faits.barreEnAttente` et
`faits.barreRevenue`. Aucune colonne. I329 relit la carte sur ce qui a été fait. I80 : à la charge la plus légère du matériel, le report de zone n'a nulle part où descendre.

Tests : `tests/unit/v2-barre-trop-lourde.test.js`, `tests/banc/essais-guides.js`, `tests/banc/mutations-barre-trop-lourde.json`.

## Joint à la même livraison

Social : une séance ou un mois sans charge (étirements, sport) n'écrit plus « 0 kg soulevées » (`tonnesOuRien`, app.js) ; la durée n'est pas donnée par la base dans le fil.
Test : `tests/unit/v2-social-fil-commentaires.test.js`.

---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-charge-nouvelle.test.js"
  - "v2-atelier/specs/deltas/2026-12-27-charge-nouvelle-des-la-premiere-serie.md"
---

# La charge nouvelle, dès la première série

**La charge nouvelle, dès la première série** (27/12/2026, choix d'Aurélien « Selon le rythme », `v2-atelier/specs/deltas/2026-12-27-charge-nouvelle-des-la-premiere-serie.md`, I327) : quand la charge monte, elle est sur TOUTES les séries, au bas de la zone (`fondement.monte` : `de`, `niveau`, `cause`, `ratees`, `aFond`), plus de série d'essai en fin de séance. On revient à la charge d'avant à la première série sous la zone (« Me ménager » : ou à fond ; « Me pousser » : à la deuxième ; débutant, 65 ans et plus, Forme : toujours à la première). La fois d'après, la première série décide. Un seul lecteur de chaque fait : `Moteur.monteeDe` (la montée), `Moteur.ligneQuiEssaie` (la ligne qui porte une charge neuve, essai ou montée), `retourDeLaMontee` ; ce qui allège part de la charge d'avant (`ligneDAvant`) ; ne jamais tester `consigne.haut` pour savoir si la charge monte. La série d'essai (`haut`, `test_propose`, `garde`, `etend`, `rejoint`) ne reste que pour un gros cran, une aide, un élastique ou un cran sans chiffre. Test : `tests/unit/v2-charge-nouvelle.test.js`.

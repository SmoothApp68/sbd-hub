# Le premier essai d'un débutant

Complète : MOTEUR-PROGRESSION-V2.md (§9.21 et §9.21 bis, le calage de la première séance) et ECRAN-SAISIE-V1.md. Fil « Coacher en temps réel, série après série », 27/12/2026. Maquette validée par Aurélien le 26/12 : https://claude.ai/artifact/5mXPSTAva34cpLwzH4JfQg

## Le défaut

Un débutant devant une machine jamais faite lisait « Essai 1 : 2,5 kg × 10 » en grand : le plus petit cran, présenté comme un conseil. Séances simulées : 95 séries sur 100 bien trop faciles (6 reps ou plus en réserve) le premier jour, 41 quand la personne choisit environ la moitié de son maximum.

## La règle

`calageDuPlan` (`plan.js`), `demandeFacile` : débutant, aucune série faite, aucune charge connue ni tapée, le départ serait le plus petit cran. Machine, poulie, haltères.

| | Avant | Maintenant |
|---|---|---|
| Titre | Essai 1 : 2,5 kg × 10 | Essai 1 : 10 reps faciles |
| Carte | (rien) | « Prends une charge qui te semble facile. » « Dans le doute, plus légère. Tape-la dans la case KG, je pars de là. » |
| Secours | (rien) | « Je ne sais pas : 2,5 kg », qui rend l'écran d'avant, sans chauffe ajoutée |

- Haltères : « Prends deux haltères qui te semblent faciles. », « Tape le poids des deux ensemble ».
- Un an et plus : « Ta charge habituelle ? » ajoute « Jamais fait ? Mets une charge facile. » et le secours dit sa charge.
- Rien ne change à la barre (« La barre vide » : une barre trop chargée, seul, ne se rattrape pas), sur une machine qui pèse déjà sans disque, au lest, ni pour une aide.
- ✓ touché sans charge : rien n'est noté, la carte dit « Tape ta charge d'abord. » (débutant ou non).
- « Pourquoi ? » reste à droite du titre, à 360 px compris.

Le calcul ne change pas : la charge tapée est la première série de la recherche, les sauts et les descentes sont ceux du §9.42. C'est la question « Ta charge habituelle ? » (I74), avec d'autres mots, pas une seconde.

Pas su : ce que de vraies personnes taperont devant ces mots. À regarder avec les invités. Dossier : `recherche/metier-coach/bloc20`.

Tests : `tests/unit/v2-premier-essai.test.js` ; à l'écran, `tests/banc/essais-guides.js` (360 et 390 px).

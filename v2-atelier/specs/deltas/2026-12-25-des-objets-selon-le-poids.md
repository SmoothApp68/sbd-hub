# Des objets selon le poids de l'année

Complète : BILANS-V2-DELTA-BROUILLON.md (§1.2) · 2026-12-24-film-de-l-annee.md

Décision d'Aurélien (25/12/2026) : « on avait dit qu'on faisait plusieurs objets, selon le poids […] faut garder les mêmes logiques », puis oui aux images du TGV et de la fusée.

## La règle ne change pas

De 4 à 10 objets, et c'est l'objet qui change avec le poids. Le TGV et la fusée étaient prévus au §1.2 depuis le 11/12 mais n'avaient jamais été construits : au-delà de
1 700 t, le bilan disait 14 à 36 avions.

| Objet | Masse | Années | Source, lue le 25/12/2026 |
|---|---|---|---|
| locomotive diesel | 70 t | 280 à 700 t | (inchangé) |
| Boeing 747 à vide | 170 t | 680 à 1 700 t | (inchangé) |
| rame de TGV Duplex | 380 t | 1 520 à 3 800 t | Wikipédia, *TGV Duplex* : « 380 t » |
| fusée Ariane 5 au décollage | 780 t | 3 120 à 7 800 t | CNES, *Ariane 5, le lanceur* : version ECA (2018), 780 t |

Deux objets possibles pour un même poids : le tirage stable d'avant. Au-delà de 7 800 t, des fusées, avec leur nombre. L'Airbus A380 du §1.2 est écarté : encore un avion, et aucun
poids n'en a besoin.

## Un objet neuf entre à deux endroits, jamais un seul

- **le film** : `v2/annee/<clé>.js` (son plan en disques, ses places, sa caméra) et `THAnneeFilm.OBJETS`. Les écailles sont UNE fonction, `Formes.ecailles` ; les rails, la donnée
  `voies`, dessinée par `ecran-tonnes.js` pour tout ce qui roule. Le reste de l'année qui fait moins d'un demi-objet ne compte pas dans la phrase : il voyage caché dans le premier
  (`creux`) ; au-delà, il se voit, commencé ;
- **les écrans d'avant**, le secours : `v2/bilan/<clé>.glb`, fabriqué par `v2-atelier/outils/objets-bilan.js` (aucune œuvre d'un tiers), et sa scène dans `bilan-tonnes.js`.

Le film reste fermé (`FILM_DE_L_ANNEE_OUVERT`). Tests : `tests/unit/v2-bilans.test.js`, `v2-film-de-l-annee.test.js` ; bancs `bilan-annee.js` (toute l'échelle) et `film-annee.js`.

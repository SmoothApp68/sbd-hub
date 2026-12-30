---
paths:
  - "v2/js/annee-film.js"
  - "v2/js/annee.js"
  - "v2/annee/**"
  - "tests/unit/v2-film-de-l-annee.test.js"
  - "tests/unit/v2-film-du-winter-arc.test.js"
  - "tests/unit/v2-film-fin-et-detail.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-film-de-l-annee.md"
  - "v2-atelier/specs/deltas/2026-12-24-film-du-winter-arc.md"
  - "v2-atelier/specs/deltas/2026-12-24-film-page-cardio.md"
  - "v2-atelier/specs/deltas/2026-12-24-la-montee-des-tractions.md"
  - "v2-atelier/specs/deltas/2026-12-24-le-film-finit-sur-sa-fin.md"
  - "v2-atelier/specs/deltas/2026-12-24-le-film-suit-l-annee.md"
  - "v2-atelier/specs/deltas/2026-12-25-la-montagne-de-l-annee.md"
---

# Le film de l'année

**Le film ne calcule rien, et les écrans d'avant sont son secours** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-film-de-l-annee.md`) : `THAnneeFilm.faits`
(`v2/js/annee-film.js`) lit `Annee.ecrans3D` ; sans la scène qu'il faut, `null` et l'app joue `bilan3d.js`, qui ne se retire donc jamais. **Le film se choisit sur
l'année vécue, jamais sur le but coché** (`2026-12-24-le-film-suit-l-annee.md`) : le film des charges, sinon « Le poids de l'année » (`v2/annee/masse.js`), sinon
les écrans d'avant ; une scène que l'année n'a pas ne se joue pas. Un film neuf s'inscrit dans `SCENES` (`depart.js`) et se contrôle sur
`tests/banc/fixtures/film-personnes.js`. La montée des tractions
(`montage.js`, `2026-12-24-la-montee-des-tractions.md`) se pose au milieu de l'un ou l'autre : jamais un film par combinaison ; seule, elle est le film d'une année au poids du corps. **Le cardio a sa page** (`2026-12-24-film-page-cardio.md`) : l'escale
(`v2/annee/escale.js`), un paysage par exercice dans la table `PAYSAGES`, la route pour tout ce qui n'y est pas ; jamais un total où il manque des séances. Jamais deux textes à la fois, jamais un
chiffre pendant que l'image bouge (`2026-12-25-la-montagne-de-l-annee.md`) ; la montagne est une image sans chiffre, calculée une fois (`v2-atelier/outils/sommets/`), et tout ce qui dépend de la personne se trace en direct dessus. Un objet s'ouvre par `OBJETS` et son fichier dans `v2/annee/`. Tout y est fonction du temps (`Film.dessiner(t)`) : la vidéo montre exactement
l'écran. L'essai de vitesse passe AVANT la première image ; ne jamais l'écarter hors de `?film=essai`. Test : `tests/unit/v2-film-de-l-annee.test.js`.
**Rien ne se colle après le film** (`2026-12-24-le-film-finit-sur-sa-fin.md`) : ce qu'il ne montre pas se lit dans Progression, la carte du Winter Arc et « Ton année en détail »
(`Annee.aUnFilm`). Test : `tests/unit/v2-film-fin-et-detail.test.js`.

**Le film du Winter Arc est à part** (`2026-12-24-film-du-winter-arc.md`) : `v2/annee/hiver.js`, une scène par mouvement qui a avancé, bouton de SA carte une fois son dernier jour passé (le 20 mars, `faits.finDeWinterArc`). « A avancé » se lit
par `faits.meilleurQueLeDepart` seulement ; la mise en place d'un mouvement par `Modele.placeDuGeste`, jamais par un nom d'exercice. Une personne de plus à contrôler s'ajoute à
`tests/banc/fixtures/winter-personnes.js`. Test : `tests/unit/v2-film-du-winter-arc.test.js`.

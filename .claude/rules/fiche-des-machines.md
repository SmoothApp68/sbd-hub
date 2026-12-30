---
paths:
  - "v2/js/fiches-machines.js"
  - "tests/banc/fiche-machines.js"
  - "tests/unit/v2-ca-ne-va-pas.test.js"
  - "tests/unit/v2-fiche-machines.test.js"
  - "tests/unit/v2-recap-souvenir.test.js"
  - "tests/unit/v2-ta-premiere-seance.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-fiche-des-machines.md"
  - "v2-atelier/specs/deltas/2026-12-25-presse-sans-disque.md"
  - "v2-atelier/specs/deltas/2026-12-25-ta-premiere-seance.md"
  - "v2-atelier/specs/deltas/2026-12-26-ca-ne-va-pas.md"
  - "v2-atelier/specs/deltas/2026-12-26-recap-souvenir.md"
---

# La fiche des machines

**Une seule place, sous le nom de l'exercice, et une seule fiche ouverte** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-fiche-des-machines.md`). `THFichesMachines.etat` décide seul de ce
qui s'y montre, `etapesDe` porte les textes : aucun écran n'en écrit. Une fiche dit ce que la personne doit sentir, jamais une charge à viser, une douleur ou une promesse.

- Une machine qui existe en plusieurs modèles : une famille dans `FAMILLES`. Le choix change la séance et toutes les routines (`choisirLeModele`), jamais l'une sans les autres.
- Le réglage noté a sa propre clé dans `notes_exercices` (`cleDuReglage`) : ne jamais l'écrire dans la note de l'exercice.
- Une fiche de plus demande un texte relu contre un guide de salle, et son image dans `v2/widget/`.
- Une machine dont le plateau vide pèse déjà lourd s'inscrit dans `Modele.plateauDejaLourd` ET porte `vide` dans sa fiche (un test tient les deux) : 0 y est une vraie charge, dite « Sans disque »
  (`v2-atelier/specs/deltas/2026-12-25-presse-sans-disque.md`). Un texte qui dit une charge de cet exercice passe par `formatMesure(serie, slug)` ou `avecNoms(nomsDuZero(slug), …)`.
- « Ta première séance, comment ça se passe » (`premiereSeance`) : tout exercice que le générateur peut poser dans la première séance d'un débutant en salle a sa ligne dans `GESTES`
  (`v2-atelier/specs/deltas/2026-12-25-ta-premiere-seance.md`).
- « Ça ne va pas avec cet exercice » (`2026-12-26-ca-ne-va-pas.md`) : une fiche neuve a sa ligne dans `A_LA_PLACE` (jamais un modèle de la même machine, jamais une barre) et chaque remplaçant sa
  ligne dans `GESTES`. On ne demande jamais pourquoi ; le programme ne change que si la case est cochée. Remplacer dans toutes les routines : `remplacerDansLesRoutines`, nulle part ailleurs.
- Ce qui revient dans la séance d'aujourd'hui (`phraseDeCeQuiRevient`, `2026-12-26-recap-souvenir.md`) se dit à un débutant sous « Démarrer », en nombres ; jamais ce qui a été sauté, jamais ce
  que la personne « sait ». La ligne se tait dès que cette séance a été faite une fois.

Tests : `tests/unit/v2-recap-souvenir.test.js`, `tests/unit/v2-ca-ne-va-pas.test.js`, `tests/unit/v2-ta-premiere-seance.test.js`, `tests/unit/v2-fiche-machines.test.js`, `tests/banc/fiche-machines.js`.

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

Tests : `tests/unit/v2-ta-premiere-seance.test.js`, `tests/unit/v2-fiche-machines.test.js`, `tests/banc/fiche-machines.js`.

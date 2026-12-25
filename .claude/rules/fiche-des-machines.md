# La fiche des machines

**Une seule place, sous le nom de l'exercice, et une seule fiche ouverte** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-fiche-des-machines.md`). `THFichesMachines.etat` décide seul de ce
qui s'y montre, `etapesDe` porte les textes : aucun écran n'en écrit. Une fiche dit ce que la personne doit sentir, jamais une charge à viser, une douleur ou une promesse.

- Une machine qui existe en plusieurs modèles : une famille dans `FAMILLES`. Le choix change la séance et toutes les routines (`choisirLeModele`), jamais l'une sans les autres.
- Le réglage noté a sa propre clé dans `notes_exercices` (`cleDuReglage`) : ne jamais l'écrire dans la note de l'exercice.
- Une fiche de plus demande un texte relu contre un guide de salle, et son image dans `v2/widget/`.

Tests : `tests/unit/v2-fiche-machines.test.js`, `tests/banc/fiche-machines.js`.

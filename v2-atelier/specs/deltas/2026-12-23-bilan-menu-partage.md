# Le menu « Image / Vidéo » retient l'écran du bilan

Complète : BILANS-V1.md

Au bilan en 3D, « Partager » ouvre le choix Image / Vidéo. L'écran continuait de jouer derrière : arrivé à sa fin, il passait au suivant et refermait le
menu, parfois sous le doigt. Le menu ouvert met maintenant l'écran en pause, comme l'appui long ; refermé sans choix, l'écran repart d'où il était.
Une seule fonction rend la main dans les deux cas (`relacher`, `v2/js/bilan3d.js`). Le partage lui-même ne change pas.

Test : `tests/banc/bilan-annee.js`, « le menu ouvert, l'écran attend ».

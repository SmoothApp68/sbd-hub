# La barre attend là où le geste la prend

Complète : BILANS-V1.md · deltas/2026-12-25-la-barre-se-recharge.md. Retour d'Aurélien du 27/12/2026 : son soulevé de terre attendait sur le support du squat.

La scène « Ta charge la plus lourde » dessinait un support pour tous les exercices, et « Ce qui a le plus avancé » une barre au sol pour tous. Les deux lisent
maintenant la même règle : `Modele.placeDuGeste` (déjà celle du Winter Arc), portée par `faits.salleDeLaScene` (`place`), puis `auSol` dans les faits du film.

- Au sol (soulevé de terre, rowing, hip thrust, arraché) : la barre repose sur ses disques, ou sur deux cales quand ses gros disques changent.
- Sur un support (squat, couché, militaire) : elle attend sur ses crochets, elle ne roule pas.

La hauteur et ce qui porte la barre sont dans `v2/annee/barres.js` (`hauteur`, `attente`), une fois pour les deux scènes. La dernière page n'a pas de support, les écrans
d'avant non plus.

Tests : `tests/unit/v2-film-barre-et-annonces.test.js`, `tests/unit/v2-bilan-annee-medailles.test.js`.

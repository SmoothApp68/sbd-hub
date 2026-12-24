# La fin du film, selon la personne, et le disque suivi

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

Décisions d'Aurélien du 24/12/2026, sur images.

## La phrase de fin

Après le résumé, le film finit sur une phrase choisie par `Bilans.situationDe` (`bilan.situation`), dans cet ordre, sur les seuls jours de séance :

| Situation | Quand (à la fin de l'année, ou aujourd'hui si elle court) | Phrase |
|---|---|---|
| `arrive` | toute première séance depuis moins de 8 semaines | « 2026, c'était l'échauffement. La suite en 2027. » |
| `longtemps` | dernière séance il y a 12 semaines ou plus | « La salle est toujours là. Et tes 223 kg aussi. » (sans charge : « À ton rythme. ») |
| `souvent` | des séances au moins une semaine sur deux depuis le 1er janvier ou la première séance, ou 6 des 8 dernières semaines | « Rendez-vous en 2027. » |
| `parfois` | le reste | « Hip thrust : 90 kg. Et si 2027 allait plus haut ? » (sans progrès : « En 2027, tu peux faire encore mieux. ») |

- Les seuils sont des conventions, pas des vérités prouvées.
- L'app ne sait ni pourquoi quelqu'un ne vient plus, ni s'il s'entraîne ailleurs : la phrase ne dit jamais l'absence, sa durée ni un arrêt. La situation
  ne s'affiche nulle part.
- Les phrases vivent dans `phraseDeFin` (`v2/js/annee-film.js`), les deux films les écrivent (`FAITS.fin`).

## Le disque suivi du film des charges

Il porte « TRAINBASE 2026 » et le pseudo, le même pour tous (avant : le plus gros disque de la barre record). Il ne reste qu'aux quatre moments où il sert :
la chute de l'ouverture, le socle de la statue, la première médaille, la coulée de la plaque.

La ligne du cardio nomme l'exercice : « Et 74 h 10 de cardio, surtout : randonnée. »

Tests : `tests/unit/v2-bilans.test.js`, `tests/unit/v2-film-de-l-annee.test.js`, banc `tests/banc/film-annee.js`.

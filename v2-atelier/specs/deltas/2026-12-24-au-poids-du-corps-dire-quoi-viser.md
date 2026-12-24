# Au poids du corps, l'écran dit quoi viser

Complète : MOTEUR-PROGRESSION-V2.md (§9.17) · deltas/2026-12-23-poids-du-corps.md

**Décision d'Aurélien, 24/12/2026.** En pleine séance, aux tractions : « Je dois faire quoi ? On comprend pas. » Le titre disait « 4 à 12 reps ».

## Pourquoi c'était confus

Le titre montrait les bornes du but. Elles servent à changer de version (plus facile sous 4, plus dure à 12), pas à faire la série du jour. Le
moteur avait pourtant son nombre, celui des cases (`ligne.vise`) : seul le titre ne le disait pas.

## Ce qui remplace la règle du 23/12 (« un repère, jamais une cible »)

| | Avant | Maintenant |
|---|---|---|
| Titre | 4 à 12 reps | 9 reps ou plus |
| Dessous | La dernière fois : 9 et 9. | Garde 1 rep en réserve. La dernière fois : 9 et 9. |
| L'annonce de fin | La prochaine fois : 4 à 12 reps. | La prochaine fois : 9 reps ou plus. |

- Le nombre est `ligne.vise` : la dernière première série, sa réserve notée, la réserve demandée. La réserve est celle du plan (`auCorps.reserve`) : 1 ou 2 selon la
  zone, la personne protégée comprise. Rien n'est propre aux tractions : tout exercice compté en reps sans charge, tout but.
- **« Ou plus »** : sans effort noté, viser 9 pile redonnerait 9 à chaque séance.
- Aucun nombre ne change, aucune série n'est jugée de plus : sous le nombre dit, le coach ne reproche rien (il ne réagit que sous le bas des bornes).
- Les bornes restent sur l'étiquette de l'exercice et dans « Pourquoi ? ».
- Inchangés : la première fois, la reprise, le petit max (« 2 reps par série »), le haut des bornes (« Autant de reps propres que tu peux »), le plafond.

Code : `bornesDuCorps`, `phraseDuCorps` (`moteur.js`). Contrôles : I6 (le titre dit le nombre de la première série), I164 (l'annonce dit celui de la ligne suivante), I269.
Test : `tests/unit/v2-poids-du-corps-bornes.test.js`.

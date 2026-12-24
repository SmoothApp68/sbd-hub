# « Pourquoi » compte toutes tes séries, les plus légères comprises

Complète : MOTEUR-PROGRESSION-V2.md (« Delta du 19/12/2026 — d'où vient le nombre de séries »)

**Le défaut.** Une routine avec une grosse série puis trois plus légères disait « Ta routine compte 1 série pour cet exercice » : la personne en voit quatre. Le compte lu
(`seriesRoutine`) exclut les séries plus légères, et la phrase ne disait jamais qu'elles existent. Rejoué sur 24 vies simulées : 108 phrases sur 7 782. Au même endroit, 25 phrases disaient
« tu en as retiré 2 dans la séance » quand c'était « J'ai peu de temps » ou la série de moins acceptée sur l'exercice.

**La règle.** La phrase compte ce que la personne voit, et l'écart nomme ce qui l'a fait.

| Cas | Ce que la personne lit |
|---|---|
| La séance suit la routine | « Ta routine compte 4 séries pour cet exercice, dont 3 plus légères. » |
| Hors routine | « Cet exercice n'est pas dans ta routine : ta séance compte 4 séries de travail, dont 3 plus légères. » |
| « J'ai peu de temps » a coupé, au départ ou en pleine séance | « … ; tu as peu de temps : cette séance en garde 2. » |
| Série de moins acceptée (« Alléger », zone muscle) | « … ; la série de moins que tu as acceptée en laisse 2. » |
| La personne en retire elle-même | « … ; tu en as retiré une dans la séance. » (inchangé) |

- La routine et la séance se comparent avec la même somme (`baseDeDecharge` : séries et séries plus légères). Passer des séries égales en plus légères dans la séance ne se lit plus « tu en as retiré 3 » ;
  revenue à des séries égales, la phrase garde le nombre sans « plus légères ».
- Une tentative manquée notée 0 rep reste une série de la séance : « tu en as retiré une » ne se dit plus après une série ratée (`Modele.estSerieComptee`).
- La coupe en pleine séance note sur l'exercice ce qu'elle lui laisse (`gardeesParLaCoupe`, dans le brouillon seulement).
- Un geste du coach n'est nommé que si le compte de la séance est le sien ; un autre compte vient de la personne.
- `seriesRoutine` garde son sens (sans les plus légères) pour la série de plus, la série de moins, « alléger », G7 et I32. Aucune consigne, aucune charge, aucun nombre de séries ne change.

## « 92 kg a pris la majorité de tes séries »

La phrase se disait dès que la nouvelle charge tient la moitié des séries (1 sur 2, 2 sur 4), ou trois sur sept : jamais une majorité. La règle est juste
(§7.2, `min(3, moitié arrondie au-dessus)`), le mot était faux. Elle dit maintenant ce que la règle décide : « 92 kg est maintenant ta charge de travail : ta première
série passe de 88 kg à 92 kg. » Aucune règle ne change. Test : `tests/unit/v2-pourquoi-dans-le-plan.test.js`.

Tests : `tests/unit/v2-pourquoi-series.test.js`, `tests/unit/v2-alleger.test.js` ; mutations : `tests/banc/mutations-pourquoi-toutes-les-series.json`.

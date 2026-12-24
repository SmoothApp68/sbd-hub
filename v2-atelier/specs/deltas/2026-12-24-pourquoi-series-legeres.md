# Le nombre de séries dit dans « Pourquoi » compte les séries plus légères

Complète : MOTEUR-PROGRESSION-V2.md (« Delta du 19/12/2026 — d'où vient le nombre de séries »).

Une grosse série suivie de trois plus légères disait « Ta routine compte 1 série pour cet exercice. » Le compte est maintenant celui de la
décharge (`baseDeDecharge` : `seriesRoutine` + `reculsRoutine`), des deux côtés, routine et séance : « Ta routine compte 4 séries pour cet
exercice, dont 3 plus légères. » Une série plus légère retirée, par la personne ou par la semaine allégée, se dit donc aussi. Revenue à des
séries égales, la séance garde le même nombre, sans « plus légères ». Aucune consigne ne change.

Test : `tests/unit/v2-pourquoi-series.test.js`.

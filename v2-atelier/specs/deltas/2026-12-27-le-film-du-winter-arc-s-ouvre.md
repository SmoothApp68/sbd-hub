# Le film du Winter Arc s'ouvre à tous (27/12/2026)

Complète : BILANS-V1.md · deltas/2026-12-24-film-du-winter-arc.md

`THConfig.FILM_DU_WINTER_ARC_OUVERT` passe à vrai, avec l'accord d'Aurélien du 27/12/2026. Remplace « film fermé » du delta du 24/12. Rien ne se voit avant le 1er janvier : le bouton de la carte
attend que l'année du contrat soit finie, à la date du téléphone (`filmDuWinterArc`, `app.js`). Le refermer = la même ligne à faux : la carte dit déjà le résultat.

Test : `tests/unit/v2-film-du-winter-arc.test.js`.

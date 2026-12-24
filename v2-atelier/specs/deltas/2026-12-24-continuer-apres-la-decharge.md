# « Continuer » rend chaque série à sa place

Complète : MOTEUR-PROGRESSION-V2.md (la carte de la décharge prévue) et ECRAN-SAISIE-V1.md.

Une séance en semaine de décharge perd des séries. Si la personne touche « Continuer », elles reviennent. Leur place était comptée dans la liste entière : les
échauffements que le coach posait ensuite la décalaient, et les séries plus légères revenaient DEVANT la grosse série (7 exercices sur 30 dans des vies simulées, 6 grosses
séries ratées derrière).

La place est maintenant un rang hors échauffements (`indiceDuRang`, `seance.js`). Vérifié par `tests/unit/v2-phrases-et-reps-faites.test.js` et
`tests/banc/mutations-continuer-la-decharge.json`.

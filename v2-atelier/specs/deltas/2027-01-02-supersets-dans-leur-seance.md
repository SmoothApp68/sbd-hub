# Les supersets se lisent dans leur séance

Complète : QUESTIONNAIRE-COACH-V2.md

Maquette validée par Aurélien le 02/01/2027. Remplace le bloc « Enchaîner des exercices · N » du haut de l'aperçu (23/12 et 25/12/2026).

**Pourquoi.** Le bloc annonçait les paires des séances B et C avant que la personne ait vu la séance A, et chacune se voyait une seconde fois dans sa séance.
À 380 px, il repoussait la première séance d'environ 200 px.

**Ce qui change, à l'écran seulement.** Aucune règle du coach ne bouge : mêmes paires, mêmes séparations, mêmes gestes (`gererLesSupersets`).

- Une paire du coach : « Superset · ≈ 3 min de moins » et « Les séparer », sur son cadre. Sous la minute, les minutes ne se disent pas.
- Séparée, elle reste à sa place, le cadre éteint : « Séparés » et « Remettre ». Juste après le geste, dessous : « Pourquoi ? (facultatif) », « Pas envie », « Trop loin » ; puis « C'est noté : trop loin. »
- Les deux exercices ne se suivent plus : une ligne sous le second. L'un est parti avec la limite de temps après le geste : la ligne reste en bas de la séance, pour pouvoir « Remettre ».
- Une paire séparée autrefois et absente de ce programme ne se dit pas ici ; elle s'efface dans Profil, « Ce que le coach a retenu ».
- « Oui » et aucune paire trouvée : une phrase en haut, parce qu'elle ne parle d'aucune séance. Jamais à côté d'une paire qu'on voit, enchaînée, séparée ou habituelle.
- La paire touchée reste à la même hauteur sous le doigt quand l'aperçu se redessine.
- La paire que la personne fait déjà (266) garde sa carte et son « Les séparer » ; « Ce que j'ai changé » ne bouge pas.

Une lecture : `Generateur.supersetsDeLApercu`. L'écran la dessine, il ne décide rien.
Tests : `tests/unit/v2-supersets-au-programme.test.js`, `tests/unit/v2-programme-construit-apercu.test.js`, banc `seance-ecran.js`, section [R66D].

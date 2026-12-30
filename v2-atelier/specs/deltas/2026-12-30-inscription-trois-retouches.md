# L'inscription : trois retouches (30/12/2026)

Complète : QUESTIONNAIRE-COACH-V2.md (après `2026-12-25-inscription-en-blocs.md`).

**Décision** (Aurélien, 30/12/2026, maquette validée).

1. **« 30 min »** est une durée qu'on touche. Une liste, `Profil.DUREES_DE_MOINS` : l'inscription, « Moins en ce moment » et « Mon temps » du Profil la lisent. Rien de plus à l'écran : l'aperçu
   dit déjà quand une séance dépasse la durée demandée.
2. **Deux lieux disent ce qu'ils supposent** : « Maison, minimum » = « Haltères, avec ou sans élastiques » (son programme se fait surtout aux haltères) ; « Poids du corps » = « Sans matériel,
   ou avec des élastiques ».
3. **« Une barre de traction, chez toi ou dehors ? »**, Oui / Non, sous les lieux, dès que le lieu choisi n'est pas une salle (`Profil.enSalle`). Le programme en dépend (`Generateur.faisable`) et,
   sans réponse, le coach la supposait absente à « Maison, minimum » et présente ailleurs. « Continuer » attend donc la réponse ; « Passer cette partie » reste.
   - Elle s'écrit dans « Ma salle » (`profiles.ma_salle.barre_traction`, aucune colonne de plus) et s'y change ensuite.
   - « Refaire mon programme » la demande avec le lieu à qui s'entraîne hors d'une salle et ne l'a jamais dite ; dite, plus jamais. Le questionnaire complet garde sa ligne « Ajuster Ma salle ».

**La réponse est un fait du lieu** : passer de chez soi à une salle, ou l'inverse, l'oublie, effacer le lieu aussi
(`Profil.sansLaBarreDAvant`, lue par `preparerChamps` et par « Matériel » du Profil). Sinon un « Non » de la
maison retirait les tractions à la salle. Le reste de « Ma salle » est gardé. D'une maison à une autre, la réponse reste.

Tests : `tests/unit/v2-inscription-en-blocs.test.js`, `v2-questions-a-reposer.test.js` (le Profil), banc `inscription-ecran.js` (scénario E), mutations `mutations-inscription-retouches.json`.

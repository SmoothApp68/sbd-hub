# La carte des séries plus légères attend une charge connue

Complète : MOTEUR-PROGRESSION-V2.md « Delta du 18/12/2026 — les séries plus légères se proposent », « Delta du 19/12/2026 — la feuille « Choisir les exercices » »

**Le défaut (M49).** La carte « Une grosse série, puis des séries plus légères ? » venait la première semaine du bloc, donc dès la toute première séance : aucune charge n'était connue, elle visait toutes les barres d'un coup et poussait le premier exercice sous l'écran.

**La règle.** « Pendant la première semaine du bloc » est remplacé par « pendant 7 jours dès qu'une charge est connue ».

- Une barre est nommée si sa charge est connue : une séance déjà faite, ou une charge donnée au questionnaire, et `chargeTrouvee` ne dit ni « trop légère », ni « trop lourde », ni « à confirmer ». Des reps dans la zone sans effort noté suffisent. UNE fonction, `chargeConnueDepuis` ; UNE lecture de la série qui compte, `mesureDeLaSeance`, partagée avec `chargeARechercher`.
- Une séance d'avant le bloc se lit dans la zone de ses propres reps : passer de 10 à 4 reps ne rend pas une charge inconnue.
- 7 jours depuis la première barre connue : le premier jour du bloc si elle l'était déjà, sinon le lendemain de la séance qui l'a fait connaître. La date se relit dans l'historique, rien ne s'écrit. Un bloc déjà en route ne voit donc pas la carte surgir.
- Une réponse par bloc, pour les barres nommées seulement. Une barre connue plus tard reste en séries égales jusqu'au bloc suivant. Sans réponse, les séries égales restent.
- Jamais pendant une semaine allégée ou une décharge, ni la dernière semaine du bloc ; une barre en reprise se tait pour le bloc. Si la question sur l'effort est posée, elle passe d'abord.

**Pourquoi attendre : une convention à nous [K].** En séries plus légères, une séance n'a qu'une grosse série pour chercher sa charge, contre trois ou quatre en séries égales. Des coachs commencent par des séries égales (StrongLifts) ou calculent les séries légères depuis la grosse série (Barbell Medicine) ; aucune source lue ne dit d'attendre une charge connue.

**La carte repliée.** La question, ce qui change et sur quelles barres, « Un choix courant pour ton objectif, pas une obligation. », « Oui » et « Séries égales ». Sous « En savoir plus » : l'absence de gain prouvé, la reco du coach, « Choisir les exercices », la réserve de la grosse série (2 sans y toucher), le silence jusqu'au bloc suivant. Quand les barres n'ont pas toutes les mêmes reps, la phrase ne donne aucun nombre. Après « Oui », la carte dit ce qui a changé et garde « Annuler » jusqu'au soir : les routines touchées (`reculs_<bloc>.dans`) reprennent leurs séries égales et la question revient.

Tests : `tests/unit/v2-reculs-charge-connue.test.js`, `tests/unit/v2-reculs-proposes.test.js`.

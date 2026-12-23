# Un seul avis sur une série

Complète : MOTEUR-PROGRESSION-V2.md §9.39 §9.13 bis, REGISTRE-INVARIANTS.md

**Racine.** Deux calculs jugeaient la même série. Sous la zone, la réaction en séance visait `bas + 2` reps avec la réserve (règle du 04/11/2026) ; la consigne de la fois d'après comptait les reps manquantes (I321). Sous 32,5 kg × 6 en 9 à 12 : « On passe à 25 kg », puis « La prochaine fois : 32,5 kg ». Tous les matériels et toutes les zones étaient touchés, et une seule rep de moins faisait plonger la charge (82,5 kg × 9 : 80 ; × 8 : 70).

**La règle.** UNE fonction juge une charge, `jugerLaCharge`, et UNE dit d'où l'on repart, `chargeDuRetourDe`. La consigne les lit (`chargeManquee`, `chargeDuRetour`) ; la réaction en séance les lit par `contexte.jugement`, avec les mêmes crans et le même historique.

| Ce que la fois d'après dira | Ce que la séance dit | Charge | Reps |
|---|---|---|---|
| la charge change (I321) | « On passe à X kg » | celle du retour, exactement | du bas de la zone à bas + 2 |
| la charge reste | « On finit à X kg » | le cran qui rend la réserve manquante aux reps faites | autour des reps prévues, à une près |

- **Le moment de la baisse ne change pas** : décision du 20/12/2026 (même charge et plus de repos au premier raté après un repos court).
- « On finit à » ne promet rien pour la fois d'après : c'est la charge des séries qui restent.
- Un recul se juge seul (sans la séance d'avant) : sa charge vient de la grosse série.
- **« Prendre X kg » pose la charge acceptée** (`chargePrise`), jamais celle que la réaction dirait après une mise à jour ou une correction.
- **I322** (`Plan.verifierRate`) : une réaction qui baisse et la fois d'après sortent du même jugement, relu sur les séries de la séance. « On passe à » seulement si la charge est manquée, à la charge du retour ; sinon « On finit à ».
- **Limites.** Le jugement porte sur les séries faites jusqu'ici ; une série de plus peut le changer. Si la personne fait la plupart de ses séries à la charge de fin, la consigne suivante part de cette charge-là, comme avant.
- Mesure : 32 couples zone et charge, sur barre, haltères, machine et poulie, 297 cas ; la charge baissait la fois d'après mais ailleurs qu'en séance dans 70 cas, aucun maintenant. C'est une vérification de cohérence, pas une preuve de la règle.
- Test : `tests/unit/v2-un-seul-avis.test.js` ; mutations `tests/banc/mutations-un-seul-avis.json`.

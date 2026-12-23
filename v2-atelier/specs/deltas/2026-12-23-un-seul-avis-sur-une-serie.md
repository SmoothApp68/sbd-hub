# Un seul avis sur une série

Complète : MOTEUR-PROGRESSION-V2.md §9.39 §9.13 bis, REGISTRE-INVARIANTS.md

**Racine.** Deux calculs jugeaient la même série. Sous la zone, la réaction en séance visait `bas + 2` reps avec la réserve (règle du 04/11/2026) ; la consigne de la fois d'après comptait les reps manquantes (I321). Sous 32,5 kg × 6 en 9 à 12 : « On passe à 25 kg », puis « La prochaine fois : 32,5 kg ». Tous les matériels et toutes les zones étaient touchés, et une seule rep de moins faisait plonger la charge (82,5 kg × 9 : 80 ; × 8 : 70).

**La règle.** UNE fonction juge une charge, `jugerLaCharge`, et UNE dit d'où l'on repart, `chargeDuRetourDe`. La consigne les lit (`chargeManquee`, `chargeDuRetour`) ; la réaction en séance les lit par `contexte.jugement`, avec les mêmes crans et le même historique.

| Ce que la fois d'après dira | Ce que la séance dit | Charge | Reps |
|---|---|---|---|
| la charge change (I321) | « On passe à X kg » | celle du retour, exactement | du bas de la zone à bas + 2 |
| la charge reste, série sous la zone | « On finit à X kg » | la même estimation, sur la dernière série : le bas de la zone avec la réserve | les reps prévues à une près, jamais hors de la zone |
| la charge reste, échec dans la zone | « On finit à X kg » | le cran le plus proche qui rend la réserve aux reps faites (20/12/2026) | idem |

- **Le moment de la baisse ne change pas** : décision du 20/12/2026 (même charge et plus de repos au premier raté après un repos court).
- « On finit à » ne promet rien pour la fois d'après : c'est la charge des séries qui restent.
- **Le même historique** : la réaction lit les séances de la consigne, marques comprises (`sousConsigne`) : la deuxième séance ratée de suite baisse dès la séance. Une charge plus lourde tentée le jour même, ou un élastique : aucune des deux ne juge la charge.
- **« Sans marge : la suite vise N »** (§9.14 ter) garde la charge : elle se tait quand la charge est manquée, la réaction au raté parle. I322 le vérifie aussi.
- Un recul se juge seul (sans la séance d'avant) : sa charge vient de la grosse série.
- **« Prendre X kg » pose la charge acceptée** (`chargePrise`), jamais celle que la réaction dirait après une mise à jour ou une correction.
- **I322** (`Plan.verifierRate`) : une réaction qui baisse et la fois d'après sortent du même jugement, relu sur les séries de la séance. « On passe à » seulement si la charge est manquée, à la charge du retour ; sinon « On finit à ».
- **La fin de l'exercice dit pourquoi la charge baisse** (`verbeDeLaSuite`) : « La prochaine fois : je baisse à 72,5 kg × 3, après une séance sous tes 3-5. », la cause que l'en-tête de la fois d'après dit déjà. Avant : la ligne nue.
- **Limites.** Un premier raté peut encore garder la charge en séance et la perdre la fois d'après, si rien ne la rattrape : après un repos court (20/12/2026), et en Force ou en réglage Franc, qui attendent la deuxième série. Le jugement porte sur les séries faites jusqu'ici ; une série de plus peut le changer. Si la personne fait la plupart de ses séries à la charge de fin, la consigne suivante part de cette charge-là, comme avant.
- Mesure : 32 couples zone et charge, sur barre, haltères, machine et poulie, 297 cas ; la charge baissait la fois d'après mais ailleurs qu'en séance dans 70 cas, aucun maintenant ; aucune rep de moins ne coûte plus de deux crans. C'est une vérification de cohérence, pas une preuve de la règle.
- Test : `tests/unit/v2-un-seul-avis.test.js` ; mutations `tests/banc/mutations-un-seul-avis.json`.

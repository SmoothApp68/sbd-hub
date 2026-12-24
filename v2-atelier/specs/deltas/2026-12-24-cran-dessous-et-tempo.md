# « Un cran dessous » dit ce qu'il demande ; le tempo lent n'est pas un repos trop court (24/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.39, I122 ; §10 bis, le tempo lent)

**Un cran dessous.** La carte disait « Un cran dessous : 28 kg × 7 », les lignes demandaient 28 kg × 5, et la séance d'après, faite comme demandé, baissait encore. Une seule
source pour les reps, `repsDuCranDessous` : celles du pari manqué, jamais moins que la consigne du jour n'en demandait à une charge plus lourde, dans sa zone. La carte et les
lignes la lisent ; I122 refuse une carte à moins de reps que la consigne du jour.

**Le tempo lent.** Avec 3 s de descente, on fait moins de reps à la même charge : proposer « +1 min » de repos répond à côté. Quand le tempo lent est en cours (`x.tempo`), ce
levier ne se propose qu'après un repos vraiment court (`Moteur.reposCourt`). Le reste de la réaction ne change pas.

Tests : `tests/unit/v2-charge-du-jour.test.js`, `tests/unit/v2-echec-repos-cran.test.js`, mutations `tests/banc/mutations-cran-dessous-et-tempo.json`.

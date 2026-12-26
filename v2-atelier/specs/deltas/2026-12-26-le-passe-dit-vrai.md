# Ce que le coach dit du passé — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (§9.1.2, §9.10, §9.21, §9.48, §9.54)

**La cause commune.** La consigne se calcule sur une histoire FILTRÉE (la zone du jour, le format, les séances neutres). C'est voulu pour la charge. Mais les phrases
« la dernière fois », « d'habitude », « première fois ici » lisaient cette même histoire filtrée, et parlaient alors d'autre chose que de ce que la personne a fait.

**La règle.** Une phrase qui parle du passé se relit sur l'histoire COMPLÈTE de l'exercice, à une seule étape, la dernière de `consigneDExercice`
(`seancesFaitesDe`, `faitsDatesDeLaConsigne`). Elle pose des mots, jamais une charge.

| Cas | Avant | Maintenant |
|---|---|---|
| Une seule séance lue | Sur ta dernière séance, tu fais 5 reps d'habitude | Ta séance du 4 mars était à 5 reps |
| Séances d'une autre zone entre celles qui comptent | Sur tes 2 dernières séances… | Sur 2 de tes 5 dernières séances… |
| Le test vient d'une séance plus ancienne | On essaie 45 kg : la dernière fois, 42,5 kg × 5… | On essaie 45 kg : mardi, 42,5 kg × 5… |
| Fin de séance, un test la fois suivante | puis 24 kg × 8 sur la dernière série | puis 24 kg × 8 sur une série |
| La routine change de zone, trop de reps pour estimer | je ne sais pas encore si c'est ta charge | Nouvelle zone : Mix. Je pars de tes 40 kg × 12, et je cherche ta charge. |
| Déjà fait, tout à 0 rep | Première fois ici | Lundi, aucune rep n'est passée |
| Déjà fait, en décharge seulement | Première fois ici | Lundi, c'était ta décharge |

**« Tu restes à 2 kg × 8 » quand 7 était demandé.** Après une séance de recherche de charge, la consigne d'avant était rejouée comme une séance ordinaire, avec sa cible à
elle. Une recherche a demandé les reps de sa recherche (`recherche.vise`, écrites avec la question) : `consigneRecue` les rend. La séance se juge donc sur ce que
l'écran a demandé (I321) ; sur 6 000 consignes calculées sur un passé figé, 2 changent (un test proposé une séance plus tôt).

**La recherche repart de ce qui a été fait** (accord du coordinateur, 26/12). Trois charges différentes le premier jour (75 × 6, 77,5 × 4, 85 × 2) ne donnent aucune charge de
travail : le coach repartait de zéro. `rechercheDepuisLeFait` prend la série que la recherche rouverte prendrait (`mesuresDeLExercice` : la plus lourde qui a tenu), et reste sous la
charge ratée. **La pause passe avant** : après la coupure de 28 jours (`SEUIL_DE_LA_COUPURE`), la première série ne monte jamais au-dessus
de la charge déjà faite, la question de l'app rouvre le saut ; après un an (la dose pour tous), la recherche part de zéro. Une charge ratée le jour d'où l'on repart borne toujours la montée. Une décharge n'est pas un repère (25/12) et une séance à 0 rep ne donne rien : aucune charge ne change dans ces deux cas.

**La faute de frappe** (120 au lieu de 12 kg) n'est pas un défaut du moteur : l'app pose déjà la question à la validation, et une charge confirmée reste un fait.

Test : `tests/unit/v2-le-passe-dit-vrai.test.js`.

# Une seule grosse série : les phrases ne parlent pas de séries qui n'existent pas

Complète : MOTEUR-PROGRESSION-V2.md (§9.12, §9.47).

La consigne se calcule sur les séries de la DERNIÈRE séance. Le jour où un exercice n'a plus qu'une série de travail (une grosse série, puis
des séries plus légères), l'écran disait « sur la dernière série », « à toutes tes séries », « une à une ». Le plan, qui connaît les lignes du
jour, pose `uneSerie` sur la consigne qu'il fait rédiger ; le moteur (`phraseGrise`, `pourquoiConsigne`) choisit ses mots. Aucune charge,
aucune rep, aucun état ne change.

| Avant | Une seule série de travail |
|---|---|
| on le garde sur la dernière série | on le garde |
| il gagne une série | on le garde |
| Tes séries restées à 80 kg passeront à 82,5 kg une à une | Ta série passe à 82,5 kg |
| À toutes tes séries : 80 kg × 8 | Ta cible : 80 kg × 8 |
| 80 kg × 9, la dernière sans marge | 80 kg × 9, sans marge (quand la séance d'avant n'avait qu'une série de travail : `sansMarge.seule`) |
| La prochaine fois : à toutes tes séries, 82,5 kg × 10 | La prochaine fois : ta cible, 82,5 kg × 10 |
| La prochaine fois : 30 kg × 12, puis ≈ 32,5 kg × 7 sur la dernière série | La prochaine fois : ≈ 32,5 kg × 7 |
| La prochaine fois : tu restes à 80 kg × 10, la dernière sans marge | La prochaine fois : tu restes à 80 kg × 10, ta série était sans marge |
| Ta dernière série, 80 kg × 10, laissait 3 en réserve | Ta série, 80 kg × 10, laissait 3 en réserve (`effortVise.seule`) |

L'annonce de fin d'exercice lit le nombre de séries de la PROCHAINE fois : celui de la routine, sinon celui du jour (`suiteSurUneSerie`, plan.js).

Aussi : deux visées à égale distance de celle du jour (8 et 12 pour 10) ne se lisent plus ensemble (`seanceAuxReps` garde la plus basse).

Test : `tests/unit/v2-une-seule-grosse-serie-phrases.test.js`.

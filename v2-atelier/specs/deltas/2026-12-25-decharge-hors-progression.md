Complète : MOTEUR-PROGRESSION-V2.md (§9.22, §14.4)

# La décharge ne compte pas dans la progression — 25/12/2026

**Décision d'Aurélien (25/12/2026)** : « La semaine de décharge doit juste servir de décharge, pas compter dans la progression. »

**Ce que disent les coachs.** Une décharge enlève la fatigue pour pouvoir repousser ensuite ; elle ne sert ni à progresser ni à juger (Bell, guide pratique :
« prioritizes fatigue management and recovery over performance improvement » ; consensus Bell 2023). Chez Wendler (5/3/1), la charge de référence ne bouge pas
pendant la décharge. Aucune étude ne teste à quelle charge repartir : Barbell Logic repart des charges de 2 ou 3 semaines avant, StrengthLog des charges
habituelles. L'app garde sa règle : la charge d'avant, à reconfirmer (delta du 13/12/2026).

**Le défaut.** La règle « une séance allégée ne sert jamais de référence » (165) existait, mais les décharges étaient marquées APRÈS le jugement des séances.
Avec une grosse série et des reculs, 100 kg × 7, décharge à 90 kg, puis 100 kg × 3 : la séance était comparée à la décharge, passait pour un essai plus lourd
raté, et disparaissait. Le coach redemandait 100 kg × 7, tant que la grosse série n'atteignait pas ses reps.

**La règle.** Une séance de décharge est écartée AVANT tout jugement, dans `contratDe` (`sansLesAllegees`), et nulle part ailleurs. Chaque lecteur passe les
mêmes options (`optionsDuContrat`, périodes comprises) : la consigne, la suite, le frère du blocage, le bilan de bloc, la fiche, et le départ d'une version lestée.

| Lecteur | Avant | Maintenant |
|---|---|---|
| Consigne après une décharge | 100 kg × 3 oubliée | lue : 95 kg |
| « Charge de travail » de la fiche | 90 kg (la décharge) | 100 kg |
| Départ d'une version lestée | nombre de séries de la décharge | celui de la dernière séance normale |
| « Ce que tu fais d'ordinaire » | la décharge comptait dans les 3 dernières séances | elle est sautée |
| Trajet d'une courbe (« 140 → 145 kg ») | pouvait finir sur la décharge | va d'une séance normale à une séance normale |

**Ce qui ne change pas.** Les séries faites restent des faits : historique, volume, records, points de la courbe, présence pour le rythme.

Test : `tests/unit/v2-decharge-hors-progression.test.js`.

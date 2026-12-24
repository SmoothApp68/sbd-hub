# Une séance ratée n'est jamais ignorée

Complète : MOTEUR-PROGRESSION-V2.md §7.6 §9.54 (et le delta `2026-12-23-seance-jugee-sur-la-demande.md`, I321)

**Racine.** Le §7.6 rend neutre une séance sans charge répétée dont aucune série n'est dans la zone. Il a été écrit le 28/09 pour un historique sans consigne, où l'on ne sait pas ce que la personne visait. Sous consigne, on le sait : 56 kg × 13 demandés, 56 × 11 puis 54, 52 et 48 kg faits, c'est une séance ratée, pas une séance absente. Neutre, elle disparaissait : le coach repartait de la séance d'avant et redemandait la même chose, sans fin et sans le dire (simulations 31017, mollets et rowing).

- **La règle.** Sous consigne (`seancesSousConsigne`), si aucune série n'est dans la zone mais qu'une série de travail a été faite à la charge DEMANDÉE (`demandeDeLaConsigne`), la séance compte, à cette charge (`chargeDemandeeEtFaite`). La suite se juge comme toutes les autres (`chargeManquee`) : aucun seuil de plus.
- **Ce qui ne change pas.** Une séance sans consigne (importée, ou d'avant le coach) garde le §7.6 et sa mesure S1. Une séance où la charge demandée n'a jamais été touchée reste neutre : elle ne dit rien de cette charge.
- **La même lecture partout.** La liste des séances suivies passe à chaque contrat (consigne, compteur, zone d'une séance, suite de fin de séance, exercices voisins, bilan de bloc) ; elle entre dans les clés des deux mémoires (`cleDuContrat`, `memoJugements`).
- **« Pourquoi » dit aussi ces séances-là (I280).** Quand la routine porte une zone, `seancesNonLues` lisait le verdict de l'histoire mêlée : une séance neutre DANS la zone mais comptée dans l'histoire mêlée était sautée sans un mot. Elle lit maintenant le verdict que la consigne a lu (`jugees`).
- **Reste.** Une série à 0 rep à la charge demandée, puis des séries plus légères hors de la zone : la séance reste neutre, et le « Pourquoi » le dit.
- Test : `tests/unit/v2-seance-ratee-jamais-ignoree.test.js` ; mutations : `tests/banc/mutations-seance-ratee-ignoree.json`.

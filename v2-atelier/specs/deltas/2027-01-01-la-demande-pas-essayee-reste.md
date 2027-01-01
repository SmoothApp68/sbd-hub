# Une demande pas essayée reste la demande

Complète : MOTEUR-PROGRESSION-V2.md §7.5 §9.9 §9.42 bis (et le delta `2026-12-31-la-charge-demandee-juge-la-seance.md`)

**Le défaut.** Après une pause, le coach demande 87,5 kg. La personne prend 90, fait 2 reps, finit à 75. En séance : « La suite reste à 87,5 ». La fois d'après : 90 kg × 6, sans un mot sur le raté.

**Racine.** Depuis la PR 1463, une charge prise au-dessus de la demande et abandonnée rend la séance neutre. La consigne suivante se recalculait alors à la date du jour : ce qui ne vaut qu'une fois (la pause, la séance plus légère après un 0 rep) était considéré comme servi, et la charge de travail d'avant, celle qui venait de rater, revenait.

- **La règle.** Cette séance n'a pas répondu à la demande : elle porte `demandeIntacte` (`marqueDeLaDemande`, un seul endroit de `sansPalierRetenues`, avant tout autre jugement) et la suivante redonne la demande qu'elle a reçue, relue à SA date (`demandeIntacteDe`, `consignePourDeCalcul`). Plusieurs de suite : la même demande. Les séries plus légères peuvent être ratées aussi, ou notées en recul ; au lest, redescendre à 0 kg est plus léger aussi.
- **Une séance qui ne juge rien entre les deux** (« Sans coach cette fois », un test seul, une semaine allégée) n'y répond pas non plus : la demande reste.
- **Une nouvelle pause** se compte depuis la dernière séance faite, même restée sans réponse : elle est une présence. Le calcul du jour vaut alors, sans jamais dépasser la demande restée sans réponse.
- **Une nouvelle zone de reps** choisie juste après : la charge demandée reste, aux reps de la zone (87,5 kg × 5), et non une charge plus lourde que celle qui vient de rater.
- **Le jour sans** ne compte pas cette séance : la séance plus légère, réussie ensuite, ramène à la charge de travail comme si elle la suivait.
- **Le coach le dit.** Sous le titre : « Dimanche : 90 kg × 2, pas encore. On garde 87,5 kg × 8. » Dans « Pourquoi ? » : « 90 kg × 2, ce n'est pas encore passé. Je garde 87,5 kg. » La charge retenue après un 0 rep garde sa phrase à elle (I157).
- **Ne change pas** : plus lourd et tenu dans la zone (la séance compte) ; toute la séance plus lourd, sans rien de plus léger après ; la demande touchée ; une séance importée.
- **La séance est LUE** : « Pourquoi ? » ne dit pas « Je laisse de côté ta séance » (`seancesNonLues`), et I167 et I280 la prennent pour la séance lue (`marcheLueParLaConsigne`).
- **Limite.** Qui prend toujours plus lourd et rate toujours garde la même demande, sans qu'elle baisse.

Test : `tests/unit/v2-demande-pas-essayee.test.js`. Mutations : `tests/banc/mutations-demande-pas-essayee.json`.

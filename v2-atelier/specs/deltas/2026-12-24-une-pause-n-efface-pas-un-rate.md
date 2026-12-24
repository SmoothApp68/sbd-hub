# Une pause n'efface pas un raté (24/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.9, §9.42 bis), `2026-12-23-retour-de-pause-apres-un-zero.md` et `2026-12-23-un-jour-sans.md`.

**Le défaut.** Squat 100 kg × 8 tenu deux séances, puis un mauvais jour à 1 rep, puis deux semaines d'arrêt : le coach demandait 100 kg × 1, trois fois. La reprise visait les
reps de la dernière séance, et passait avant la règle du raté. À 0 rep, la même histoire donnait 95 kg × 8 : rater complètement était mieux traité.

**La règle, la même pour 0, 1, 2 et 3 reps.**

**La plus légère des deux** : la reprise, ou la baisse du raté. Une pause plus longue ne rend jamais la barre plus lourde.

| Au retour | Le coach demande |
|---|---|
| charge tenue avant le jour raté, sans réponse à la carte | la baisse du raté (95 kg × 8), après 4 comme après 90 jours, sans promettre le retour à 100 kg pour la fois d'après |
| idem, « Oui » à « On repart en douceur ? » | la charge de la reprise, aux reps tenues AVANT le jour raté : 90 kg × 8, puis 100 kg × 8 (jamais 100 × 1) |
| charge jamais tenue, bas de la zone estimable | la règle du bas de la zone (16/11 et 23/12), sauf si la baisse du raté est plus légère |
| charge jamais tenue, trop peu de reps pour estimer | la baisse du raté ; sur « Oui », la charge de la reprise quand elle est plus légère, qui remonte jusqu'à la baisse du raté, jamais jusqu'à la charge ratée (`retrouve.rate`, I15) |

- Ce qui était tenu avant le raté vaut pour TOUTES les séances de la reprise, pas pour la première seule.
- 0 rep : la même comparaison (`consigneApresUnZero`). Avant, la reprise primait dès qu'elle passait sous la charge ratée : 97,5 kg après 90 jours, 95 kg après 20.
- « Tenue il y a peu » se lit au jour du raté : la pause ne vieillit pas la preuve.
- 0 rep à une charge pas encore installée : la même baisse avec ou sans pause (47,5 kg × 9 ; après 14 jours, elle rendait 57,5 kg × 10).
- Cette baisse-là vient de l'estimation au bas de la zone : le « Pourquoi » le dit (« Je repars plus bas, là où le bas de ta zone passe »), au lieu de « 95 % de cette charge ».

Les décisions du 12/12 (même charge jusqu'à 12 semaines) valent pour une charge tenue avant la pause ; elles ne changent pas. Aucun invariant de plus.

**Une pause ouvre une nouvelle suite.** « Cette charge n'avance plus » se comptait à travers une pause : 82,5 kg × 7, 6, 6 puis 8, 8, 7, huit semaines d'arrêt, 7, 6, 5 puis 8, 7, 6,
et le coach disait « Trois séances de suite, je baisse » à quelqu'un qui remontait. La séance du retour (le prédicat `repriseDe`, le même que pour la reprise) ouvre la suite : ce qui
précède la pause ne mesure plus ce qui la suit (`suiteACetteCharge`, `auRetour`).

Tests : `tests/unit/v2-pause-apres-un-rate.test.js`, mutations `tests/banc/mutations-pause-apres-un-rate.json`.

La consigne qui rend la charge d’avant (`reprise_courte`) porte le niveau tenu AVANT le raté (`rateTenu.reps`), comme au retour d’un jour sans : « ta charge d’avant, sans rep de plus » est alors vrai (I162).

**Un raté se juge à son jour.** Le raté (ou le 0 rep) se compare aux séances tenues avant LUI, jamais avant aujourd'hui : au-delà de 90 jours d'arrêt, les séances tenues sortaient de la
fenêtre et la charge ratée redevenait la référence (12 kg × 2 après 95 jours, 10 kg × 8 après 80).

**Le débutant remonté dans la séance** garde sa charge à la séance d'après : la question « combien de reps de plus ? » se repose une séance plus tard (`chargeARechercher`).

**La salle ne fait plus la charge d'avant** (30 kg, la salle s'arrête à 28) : le bout de la reprise est la charge que la salle fait (`chargeDAvantALaSalle`). Avant, 28 kg restait « sous la
charge d'avant » et la reprise ne finissait jamais ; la montée en séance ne propose plus une charge absente.

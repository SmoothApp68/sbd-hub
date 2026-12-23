# L'écran dit ce que les lignes disent

Complète : MOTEUR-PROGRESSION-V2.md §9.2 ter, §9.13 bis, §9.39 (I122), §9.47 à §9.48 ; REGISTRE-INVARIANTS.md (I24, I26, I27, I68, I73, I162, I164)

Quatre vies simulées (50 à 87 séances) rejouées avec la garde du coach allumée. Deux vrais défauts, et des alertes sur des phrases justes.

**Ce que la personne voyait**

| Avant | Après | Où |
|---|---|---|
| « Un cran dessous » accepté : les séries à 40 kg, l'en-tête, le « Pourquoi » et les chauffes encore à 42,5 kg. | Le choix est une variante de la consigne du jour (`consigne.cranChoisi`), posée avant les lignes, comme « plus léger aujourd'hui » : tout lit la même charge. L'en-tête dit « Un cran dessous, ton choix du jour. » | `cranDessousChoisi`, `planDeSeance` |
| La carte proposait « un cran dessous » alors que la consigne du jour avait déjà baissé jusque-là. | Aucune carte. | `parisRatesDeLExercice` |
| « La prochaine fois : ta cible passe à 42,5 kg × 7 », devant une ligne qui disait déjà 7. | « Tu restes à 7. » La cible d'avant se lit telle que l'écran l'a écrite, plafonds d'une série à fond compris (`consigneAffichee`, la lecture d'I321). | `cibleDAvant` |

**Ce que la garde comprend maintenant**

- I24 : la ligne en plus suit la montée en séance ; seul un test y est interdit.
- I26 : le raté de peu (I273) et la fourchette propre d'une ligne d'élan ont leur source.
- I27 : une consigne d'après un zéro n'a pas de zone, rien à comparer.
- I68 : un test posé par la charge d'abord (Force, ou débutant à qui il en reste « 3 ou + ») porte sa raison, `cranGros.chargeDAbord`.
- I73 : le saut de recherche s'arrête à la charge visée (`suivante.cible`), qui suit les reps faites ; +25 % n'est que son minimum.
- I162 : au poids du corps, des bornes, aucun verbe.
- I164 : « je baisse à… » (I322) est un verbe connu, et la baisse est vérifiée ; « ta cible passe à » se juge sur la cible d'avant seule.

**Reste noté** : I167, un exercice mis en remplacement alors que sa routine le travaille dans une autre zone (la séance n'est pas lue, l'annonce répète la consigne d'avant) ; I141 et I250, chauffes (corrigés le même jour : delta « la chauffe d'une isolation »).

Tests : `tests/unit/v2-vies-simulees-alertes.test.js`, `v2-rate-plan.test.js`.

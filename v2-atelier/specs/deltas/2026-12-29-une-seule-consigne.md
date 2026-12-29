# Une seule consigne en séance

Complète : MOTEUR-PROGRESSION-V2.md (§9.13 bis, §9.14, §9.44), ECRAN-SAISIE-V1.md et REGISTRE-INVARIANTS.md (I328, I163)

Oui d'Aurélien le 29/12/2026 (« horrible quand ça ne correspond pas »), pour tous les profils. Aucune charge, aucune visée ne change.

**Avant.** 10 kg × 10 demandé, première série à 8 reps à fond : la case suivante passait à 10 kg × 7, le titre, « Pourquoi ? » et le coach disaient toujours 10 kg × 10, et la fin
reprochait « Pas encore : 10 kg × 8, 7 pour une cible de 10. » à une personne qui venait de faire ce que l'écran demandait.

**Cause.** `x.entete` est la demande du départ : les paris et leurs invariants la relisent, elle ne bouge pas. Les écrans la lisaient comme la demande du moment.

**La règle.** `x.demande` (`demandeDeLExercice`, plan.js, à la fin de `planDeSeance`) est la demande du moment : la prochaine série à faire, à la charge et aux reps de sa ligne.

| `nature` | Quand | La phrase grise du départ |
|---|---|---|
| `depart` | la série à faire est celle du départ | reste |
| `essai` | l'essai plus lourd, son tour venu | reste |
| `legere` | une série plus légère, après la grosse série | se tait |
| `changee` | une série faite a changé la suite, ou la personne a pris une autre charge | se tait |

- Toutes les séries faites : la dernière demande reste, le verdict parle.
- Le titre et `x.donc` s'écrivent par `Moteur.titreDeLaSerie`, la même fonction que l'en-tête du départ.
- « Pourquoi ? » demande « Pourquoi 10 kg × 7 ? » et répond par la phrase de la réaction, puis « Au départ, je demandais 10 kg × 10. »
- La carte du repos, l'écran verrouillé, la notification et la montre lisent la case (`serieEnMots`) : ils disent la même série.
- Restent au titre du départ : le poids du corps (une borne, « 9 reps ou plus »), la recherche de charge et « Je tente mon max » (leur propre titre), le silence, « Sans coach », les figures.
- Le verdict : `cibleFaite` ne rend plus `pas_encore`. « Aujourd'hui : 10 kg × 8, 7. », puis la suite.

**I328** (`verifierLaDemande`) relit les lignes sans passer par `demandeDeLExercice` : le titre et « Donc » portent la charge et les reps de la prochaine ligne et de sa case. Il se joue sur chaque plan
que la garde vérifie. Test : `tests/unit/v2-une-seule-consigne.test.js` (huit profils, cinq façons de faire la série).

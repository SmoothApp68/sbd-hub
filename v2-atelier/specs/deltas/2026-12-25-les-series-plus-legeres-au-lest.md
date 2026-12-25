# Après une grosse série au lest, les séries plus légères se calculent corps compris (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.28, règles 193-1 et 193-5, I78, I82)

**Le défaut.** Aux tractions et aux dips lestés, l'app prenait la part de la table (74 % pour 8 reps) sur le lest SEUL, alors que la personne soulève aussi son corps. À 80 kg de corps,
40 kg × 3 avec 1 en réserve, puis × 8 : elle demandait 32,5 kg de lest, soit 112,5 kg soulevés. À la barre, 120 kg × 3 donne 100 kg pour les mêmes 8 reps. La personne ne pouvait pas tenir la cible,
et l'app lisait ensuite une séance ordinaire comme un raté (correction de −2,5 % par séance).

**La règle.** Même principe que « la charge portée » (`chargePortee`, décision du 23/12 : le poids du corps compte là où l'on se soulève) :
- le max du jour, la part de la table, l'écart sous la grosse série (5 à 20 %), la correction apprise, le repère d'une série longue et la baisse la plus forte d'un recul à l'autre (7,5 %) se calculent sur corps + lest ;
- la charge dite reste le lest, au cran de la salle ;
- les phrases qui donnent un pourcentage ou un max disent « ton poids de corps compris » ;
- quand le corps seul pèse déjà plus que la charge voulue, l'app donne le plus petit lest et le dit : « c'est 74 % de ce max, moins que ton poids de corps seul. Le plus petit lest : 2,5 kg. »

**Une seule source.** `consigneDExercice` rend `corps` (absent hors lest et sans pesée), figé avec la consigne ; le plan le lit et le passe, l'invariant I82 le relit dans `reculs.corps`.
Hors lest et sans pesée, rien ne change.

**Convention.** La table des reps vient de la barre. L'appliquer aux tractions et aux dips, corps compris, est notre choix : aucune étude lue ne la confirme ni ne l'infirme. La correction apprise
rattrape la personne quand elle s'en écarte.

**Vu à côté, pas corrigé ici (vaut aussi à la barre).** Une série mise plus lourde que la charge proposée, puis ratée comme la table le prévoyait, compte quand même −2,5 % (`correctionDeRecul`).

**Ce qui ne change pas.** Le lest n'a pas de dégressive (§9.17). Le coach ne pose toujours aucune série plus légère tout seul : cette règle ne vaut que pour celles que la personne ajoute.

| 80 kg de corps | grosse série | séries plus légères | avant | maintenant | à la barre, même charge réelle |
|---|---|---|---|---|---|
| lest 40 kg | × 3, 1 en réserve | × 8 | 32,5 | 20 | 100 (80 + 20) |
| lest 20 kg | × 5, 1 en réserve | × 8 | 17,5 | 7,5 | 87,5 (80 + 7,5) |
| lest 60 kg | × 3, 1 en réserve | × 6 | 52,5 | 42,5 | 122,5 (80 + 42,5) |

Tests : `tests/unit/v2-recul-leste-corps-compris.test.js` ; mutations : `tests/banc/mutations-recul-leste.json`.

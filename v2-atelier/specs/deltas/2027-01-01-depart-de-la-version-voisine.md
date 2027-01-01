# « 40 pompes » dites, 5 demandées : le nombre dit compte aussi pour la version voisine

Complète : MOTEUR-PROGRESSION-V2.md (§9.35), deltas/2026-12-31-cibles-de-calisthenie.md (son point « 30 pompes ou plus », noté et pas fait), deltas/2026-12-26-table-de-depart-au-poids-du-corps.md (inchangée)

**Vu** en Calisthénie, programme neuf : 29 pompes dites donnaient 3 × 12 au sol ; 30 ou 40 donnaient 3 × 5 pieds surélevés.

**La cause.** À 30 pompes, la table du 26/12 passe aux pieds surélevés. Le maximum dit ne valait que pour le mouvement nommé (31/12) : pour toute autre version, le programme prenait 5, le départ de qui n'a rien
répondu. Un oubli assumé, pas une règle de coach.

**La règle** (`Generateur.repsDuDepart`, `maximumDUneVoisine`). Tant que l'exercice n'a jamais été tenu, dans l'ordre :
1. le maximum dit pour ce mouvement ;
2. sinon celui d'une version voisine, sur la même échelle, quand la fiche dit deux parts du corps DIFFÉRENTES (`coef_pdc` : sol 0,64, pieds surélevés 0,70, mains surélevées 0,55, genoux 0,49). La formule du maximum
   estimé (`Moteur.maxALaPart`, `unRMEpley`) donne le maximum sur cette version, puis `repsDepuisLeMax` donne les reps, comme pour tout maximum dit ;
3. sinon 5.

Le rowing inversé, plus facile que les tractions, prend au moins leurs reps (`PLUS_FACILE_QUE`). Une version plus facile ne part jamais sous 5.
Cette version, ou celle dont elle a dit le nombre, déjà essayée sans être tenue contredit le nombre dit : 5.

| Dit | Avant | Après |
|---|---|---|
| 30 ou 40 pompes : pieds surélevés | 5 | 12 (le plafond du but) |
| 7 pompes : mains surélevées | 5 | 9 |
| 5 pompes : mains surélevées | 5 | 7 |
| 25 tractions : rowing inversé | 5 | 12 |
| 10 tractions : rowing inversé | 5 | 7 |
| Rien de dit | 5 | 5 |

**Ce qui ne change pas.** Même part du corps (archer, diamant) : la difficulté est ailleurs, rien ne s'en déduit. Lest et aide : 5 reps, la charge se cherche en séance (26/12). Squat bulgare, pistol : aucun nombre
n'est demandé, 5. Aux autres buts, les reps viennent du but, le maximum dit ne sert que de plafond (31/12). Un programme déjà créé ne bouge pas.

**Preuve.** Les parts du corps sont mesurées (23 personnes). Passer d'un maximum à l'autre par la formule est un *calcul*, moins sûr au-delà de 10 reps ; il ne sert que de point de départ, n'est jamais affiché, et la
première série décide ensuite. À 30 pompes, le plafond de 12 est atteint même avec les pieds à 60 cm (74 %). Le rowing : *raisonnement*. Un contradicteur l'a relue le 01/01 : avec une
autre formule (Mayhew), 30 pompes au sol en font environ 20 pieds à 30 cm et 16 à 60 cm, 12 tient encore.

## Noté, pas fait

- Pieds surélevés refusés à qui fait 40 pompes : le départ retombe sur la marche la plus facile (mains surélevées ou genoux), pas sur les pompes au sol.

Test : `tests/unit/v2-cibles-de-calisthenie.test.js`.

---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-effort-sur-un-bloc.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-effort-sur-un-bloc.md"
---

# L'effort monte sur le bloc : une option, jamais le défaut (25/12/2026)

Décision d'Aurélien, remplace celle du 18/12/2026. Règle complète : `v2-atelier/specs/deltas/2026-12-25-effort-sur-un-bloc.md`.

- Par défaut, la réserve visée reste constante (`PRUDENCE.reserve`). Choisie (`effort_<bloc>` dans `cartes_semaine`), les exercices du bloc gardent 3, 2, 2 puis 1 rep en réserve, mêmes reps, et la CHARGE suit.
- « Cet exercice est-il en montée ? » n'a qu'une réponse, `avecLesMontees`, prise au début du bloc. La consigne, le compteur, la règle d'après et le bilan la lisent ; aucun ne la redevine.
- La consigne (`etat: 'montee'`) porte sa réserve, figée avec elle. Tout appel de `reserveVisee` ou `reserveAffichee` lui passe `Moteur.reserveDeLaMontee(consigne)`, jamais une réserve recalculée au jour d'aujourd'hui.
- Une montée finie ne laisse que sa dernière semaine à la règle ordinaire (`sansLesMontees`, dans `contratDe`) ; son bilan se compare au bloc d'avant.
- Toute retouche se teste en Lourd, en Mix ET en Hypertrophie : la table des reps s'arrête à 12.

Test : `tests/unit/v2-effort-sur-un-bloc.test.js`. Invariant : I324.

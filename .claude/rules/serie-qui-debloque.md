---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-serie-qui-debloque.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-serie-qui-debloque.md"
---

# La série ajoutée quand un exercice cale

**Un essai, une seule vie** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-serie-qui-debloque.md`) : la série de plus, la dégressive proposée et le repos plus long restent tant que l'exercice avance, partent au
blocage suivant, et l'étape d'après vient à leur place, jamais par-dessus. `Moteur.vieDeLaMarche` est la SEULE réponse à « est-elle encore là ? » (ligne, niveau, escalier, phrases, I281).

- Un compteur qui retombe n'est pas toujours un progrès (zone, reprise, charge repartie plus bas) : toute nouvelle remise à zéro du compteur s'ajoute aux fins de `vieDeLaMarche`.
- Une séance légère est une présence, rien d'autre. Un seul essai de série par muscle principal ; la place du muscle ne se lit qu'à la proposition.
- Un fait, jamais une cause : « depuis la série en plus », jamais « grâce à » ; aucune source ne porte cette règle, ne jamais la dire prouvée.

Test : `tests/unit/v2-serie-qui-debloque.test.js`.

---
paths:
  - "v2/js/pouls.js"
  - "v2/js/pouls-fin.js"
  - "v2/js/montre-native.js"
  - "android/**"
  - "tests/banc/pouls.js"
  - "tests/unit/v2-montre-native.test.js"
  - "tests/unit/v2-pouls-fin.test.js"
  - "tests/unit/v2-pouls.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-montre-retrouvee-seule.md"
  - "v2-atelier/specs/deltas/2026-12-23-pouls-en-direct.md"
---

# Le pouls reste sur le téléphone

Le pouls lu sur une montre n'est JAMAIS envoyé : ni colonne, ni file, ni export, ni partage, ni IA. Il se range dans SA base locale
(`trainhub-pouls-<compte>`) et ne se montre qu'à la fin de la séance. Le coach ne le lit pas ; aucune zone, aucun verdict, aucune calorie. Toute
suppression d'une séance ou d'un compte passe par `supprimerLePouls` / `Pouls().toutEffacer`. Changer cela est une décision d'Aurélien (donnée de
santé).

La montre est tenue par l'app Android (`Montre.java` ↔ `montre-native.js`), sinon par le navigateur (`pouls.js`) : même visage, `montre()` choisit.
Une montre inconnue ne se prend jamais d'office. Un mot du contrat page ↔ enveloppe qui change monte `LauncherActivity.ENVELOPPE` et demande un
nouveau `.aab`. Un pic se relie à une série par `THPoulsFin.relier` seulement ; des séries cochées d'un coup se disent « probablement ».

Détail : `v2-atelier/specs/deltas/2026-12-23-montre-retrouvee-seule.md` et `2026-12-23-pouls-en-direct.md`. Tests : `v2-pouls`, `v2-pouls-fin`,
`v2-montre-native`, banc `pouls.js`.

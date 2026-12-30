---
paths:
  - "v2/js/questionnaire.js"
  - "v2/js/profil.js"
  - "tests/unit/v2-programme-construit-apercu.test.js"
  - "tests/unit/v2-ma-semaine-changee.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-seance-et-refaire-mon-programme.md"
---

# Refaire mon programme

(30/12/2026, demande d'Aurélien, `v2-atelier/specs/deltas/2026-12-30-seance-et-refaire-mon-programme.md`.)

1. **Une seule source** : ce sont les écrans du programme de l'inscription, déjà remplis (`Questionnaire`, option `refaire`). Une question neuve du programme s'ajoute là, jamais dans un écran à part.
2. **Rien n'est écrit avant « Créer ce programme ».** Les réponses attendent dans `reponsesEnAttente` : tout ce qui construit ou décrit l'aperçu lit `profilDuProgramme()`, jamais `profil`.
3. **Un choix de la personne gardé dans le nouveau programme se dit**, et s'annule d'une touche (`construit.gardes`).
4. Un réglage qui ne colle plus au programme suivi (jours, durée) propose de le refaire ; il ne change jamais le programme en silence.

En séance, le type d'une série est une lettre (C, D, E, T, L) et l'effort un chiffre seul, sous « Effort ».

Tests : `tests/unit/v2-programme-construit-apercu.test.js`, `tests/unit/v2-ma-semaine-changee.test.js`.

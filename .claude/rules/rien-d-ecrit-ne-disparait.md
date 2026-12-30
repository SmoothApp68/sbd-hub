---
paths:
  - "v2/js/routines.js"
  - "v2/js/app.js"
  - "tests/unit/v2-rien-d-ecrit-ne-disparait.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-rien-d-ecrit-ne-disparait.md"
---

# Rien de ce que la personne a écrit ne disparaît en silence

(24/12/2026, `v2-atelier/specs/deltas/2026-12-24-rien-d-ecrit-ne-disparait.md`.)

- **Un brouillon par routine** : `Routines.garderLeBrouillon` / `retirerLeBrouillon`, jamais une écriture directe de `brouillonLocal` ; un geste sur une
  routine n'efface que son brouillon.
- **Une feuille qui porte une saisie le dit avant de se fermer** : UNE porte, `retenirLaSaisie` (« Fermer », retour du téléphone, toucher à côté). Un champ
  de texte neuf y passe tout seul ; s'il se garde à chaque lettre, il porte `data-garde` ; un réglage sans texte qui attend « Valider » appelle
  `noterLaSaisieDuVoile()`. « Annuler » et « Valider » ferment par `fermerVoile`.

Test : `tests/unit/v2-rien-d-ecrit-ne-disparait.test.js`.

---
paths:
  - "v2/js/figure.js"
  - "tests/unit/v2-parler-ou-en-es.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-muscle-up-deux-colonnes.md"
---

# Le muscle-up en deux colonnes

**Le muscle-up en deux colonnes** (23/12/2026, maquette validée, `v2-atelier/specs/deltas/2026-12-23-muscle-up-deux-colonnes.md`) : `exercises.echelle_voie` (tirer / pousser, v2_183) + rang = la SEULE source de l'échelle ; `Modele.ouEnEstPourFigure` donne la prochaine étape par colonne, lue par le chat ET par le générateur (`cheminDeLaFigure`) ; la base (`LIENS_DE_FIGURES`) d'abord, et le programme le dit. Une figure ne se nomme jamais dans la logique. Test : `tests/unit/v2-parler-ou-en-es.test.js`.

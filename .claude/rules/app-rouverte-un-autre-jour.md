---
paths:
  - "v2/js/routeur.js"
  - "tests/unit/v2-app-rouverte-un-autre-jour.test.js"
  - "tests/unit/v2-banc-dates.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-app-rouverte-un-autre-jour.md"
---

# L'app rouverte un autre jour

**L'app rouverte un autre jour** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-app-rouverte-un-autre-jour.md`) : une app installée reste en mémoire ; « la semaine en cours » ne se garde jamais, elle se lit (`lundiALEcran`, écrite par `poserLaSemaine` seulement ; `null` = en cours), et au retour au premier plan un autre jour, `suivreLeJour` redessine l'écran par sa route (jamais une séance, un éditeur, une feuille ouverte ; `ECRANS_A_REDESSINER`). Un écran neuf qui se lit et se refait par son adresse s'y inscrit. Un contrôle de banc qui lit une date accepte « 1er ». Tests : `tests/unit/v2-app-rouverte-un-autre-jour.test.js`, `v2-banc-dates`, section `minuit`.

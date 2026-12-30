---
paths:
  - "v2/js/app.js"
  - "v2/js/donnees.js"
  - "v2/js/attente.js"
  - "v2/js/sync.js"
  - "v2/js/social.js"
  - "tests/unit/v2-gestes-jusqu-au-bout.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-un-geste-va-jusqu-au-bout.md"
---

# Un geste va jusqu'au bout, ou l'app le dit

(30/12/2026, `v2-atelier/specs/deltas/2026-12-30-un-geste-va-jusqu-au-bout.md`.)

- **Une fenêtre qui lit seulement n'écrit nulle part** : une écriture neuve au serveur, hors de la file, commence par `exigerLaMain()` (`donnees.js`) ; une écriture de réponse par `ecritureSansLaMain()` (`app.js`).
- **Un geste qui attend dans une file porte ce qu'il visait** (le message, la guilde, la séance) : à l'envoi, on ne se fie jamais à « celui du moment ».
- **Une création en plusieurs envois se garde avant le premier**, identifiants choisis d'avance ; ce qui manque se propose à finir.
- Ce qu'on a su en ligne et qui n'y est plus a été supprimé : ne jamais le renvoyer.

Test : `tests/unit/v2-gestes-jusqu-au-bout.test.js`.

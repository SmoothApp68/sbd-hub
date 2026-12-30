---
paths:
  - "v2/js/quitter.js"
  - "v2/js/app.js"
  - "tests/unit/v2-une-porte-pour-quitter.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-une-seule-porte-pour-quitter.md"
---

# Une seule porte pour quitter un compte

**Quitter un compte passe par `viderEtatDuCompte`, et n'efface rien de non envoyé sans le dire** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-une-seule-porte-pour-quitter.md`) : une nouveauté qui garde quelque chose sur le téléphone s'inscrit à trois endroits, jamais ailleurs. (1) Sa mémoire et ce qu'elle a dessiné : `oublierLaMemoireDuCompte`. (2) Ce qui n'est QUE sur le téléphone : `gardesDuCompte` (ou une ligne qui porte `user_id`, comme `medias`), et la fenêtre de « Quitter » le compte (`Quitter.fenetreDeSortie`). (3) Ce qui vit hors de l'app (un abonnement, un lien) : `viderEtatDuCompte`, pour « quitter » ET « changement ». Tout geste qui écrit ou efface demande la main d'abord (`demanderLaMain`). Test : `tests/unit/v2-une-porte-pour-quitter.test.js`.

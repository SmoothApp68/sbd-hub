---
paths:
  - "v2/js/ouverture.js"
  - "v2/js/arrivee.js"
  - "v2/js/secours.js"
  - "v2/index.html"
  - "tests/banc/arrivee-ecran.js"
  - "tests/banc/ouverture.js"
  - "tests/unit/v2-premiere-ouverture.test.js"
  - "v2-atelier/specs/deltas/2026-12-29-premiere-ouverture.md"
---

# La première ouverture

(29/12/2026, `v2-atelier/specs/deltas/2026-12-29-premiere-ouverture.md`.)

- **La barre d'onglets ne se voit jamais sans un écran de l'app** : elle naît cachée dans `index.html`, seul `montrer` (app.js) la rend.
- Pendant le chargement, `ouverture.js` parle : la page d'arrivée pour un visiteur, « L'app se charge. » pour les autres. Il passe, avec ses cinq sources, juste après
  `secours.js` : ne rien y ajouter de lourd, chaque fichier placé avant lui retarde le premier mot.
- `Arrivee.rendre` ne redessine pas une vue identique : c'est ce qui évite le clignotement au passage de relais.

Tests : `tests/unit/v2-premiere-ouverture.test.js`, `tests/banc/arrivee-ecran.js` (scénarios F).

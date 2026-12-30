---
paths:
  - "v2/js/mon-exercice.js"
  - "tests/unit/v2-mon-exercice.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-mon-exercice.md"
---

# Un exercice ajouté par la personne (« Mon exercice »)

(30/12/2026, `v2-atelier/specs/deltas/2026-12-30-mon-exercice.md`.)

- Son nom est un texte libre : un autre lit « Exercice personnel ». Tout nom d'exercice qui vient de quelqu'un d'autre passe par `Modele.nommer`, jamais
  `index[slug].nom` ni le slug. Une fonction de la base qui rend un nom à un autre fait pareil. L'IA ne reçoit ni ce nom, ni son identifiant.
- Il n'a pas de frère et le coach ne le met jamais d'office. « Remplacer » passe par `Modele.freresPourRemplacer` ; le moteur garde `freresDe`.
- Il part avant ce qui le cite (`Attente.prochaine`). Une écriture hors de la file qui cite un exercice l'attend, comme `enregistrerRoutine`.
- Un seul chemin pour l'écrire : `poserMonExercice` (app.js).

Test : `tests/unit/v2-mon-exercice.test.js` ; à l'écran : `SEULEMENT=MN node tests/banc/deux-appareils.js`.

---
paths:
  - "v2/js/generateur.js"
  - "tests/unit/v2-exercices-selon-le-profil.test.js"
  - "tests/unit/v2-table-de-depart.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-exercices-selon-le-profil.md"
  - "v2-atelier/specs/deltas/2026-12-26-table-de-depart-au-poids-du-corps.md"
---

# Les exercices que le coach propose d'office

**UNE source** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-exercices-selon-le-profil.md`) : partout où le COACH choisit un exercice, `Modele.pasDOffice` dit s'il peut
le mettre d'office (propriétés de l'exercice × `Profil.quiPourLeCoach`), et `Modele.RELAIS` ce qui prend sa place. Jamais une liste par type de personne ailleurs, jamais un exercice
caché : une liste que la personne ouvre montre tout. Déjà fait, choisi ou déclaré : passe toujours. Test : `tests/unit/v2-exercices-selon-le-profil.test.js`.
Au poids du corps, la VERSION de départ (pompes, épaules, jambes, tractions, dips) vient d'une seule table, `Generateur.departDeLaPersonne` (`specs/deltas/2026-12-26-table-de-depart-au-poids-du-corps.md`) : déjà fait, puis réponses, puis
ancienneté. Test : `tests/unit/v2-table-de-depart.test.js`.

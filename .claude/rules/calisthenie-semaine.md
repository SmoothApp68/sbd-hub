---
paths:
  - "v2/js/generateur.js"
  - "tests/unit/v2-calisthenie-semaine-par-seances.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-calisthenie-semaine-par-seances.md"
---

# La semaine de calisthénie

**Une séance de plus répartit le travail, elle n'en retire pas** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-calisthenie-semaine-par-seances.md`) : UNE
fonction, `Generateur.semaineDeCalisthenie`, dit la forme (corps entier jusqu'à 3 séances, et à 4 pour un débutant, 65 ans et plus, « Me ménager » ou sans
tirage ; haut et bas sinon). Tirage et poussée restent vers 18 séries de 3 à 6 séances : une convention, jamais « prouvé ». La figure ouvre les séances 1 et 3, le
tronc va les autres jours. Le plafond de 12 séries du débutant ne vaut pas ici (`programme.debutantSansPlafond`). Une priorité déjà au plafond passe en tête de séance
(`mettreEnTete`) et la phrase dit le compte. Test : `tests/unit/v2-calisthenie-semaine-par-seances.test.js`.

**Un maximum dit donne les reps de départ de CE mouvement** (31/12/2026, `v2-atelier/specs/deltas/2026-12-31-cibles-de-calisthenie.md`) : une fonction, `Moteur.repsDepuisLeMax` ;
et, depuis le 01/01/2027, celles d'une version voisine dont la part du corps diffère (`Generateur.maximumDUneVoisine`, delta `2027-01-01-depart-de-la-version-voisine.md`). La place de poussée ne
reste jamais vide faute de barres parallèles, sauf refus. Test : `tests/unit/v2-cibles-de-calisthenie.test.js`.

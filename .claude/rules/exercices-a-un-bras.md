---
paths:
  - "v2/js/un-cote.js"
  - "v2/js/modele.js"
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "v2/js/importhevy.js"
  - "tests/banc/un-cote.js"
  - "tests/unit/v2-un-cote.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-exercices-a-un-bras.md"
---

# Un côté après l'autre : le poids des deux, les reps d'un seul

(30/12/2026, `v2-atelier/specs/deltas/2026-12-30-exercices-a-un-bras.md`.)

- **À un bras ou à une jambe, on note les deux côtés ensemble** : 32 kg par bras = 64 notés, reps d'un seul bras. La liste est `Modele.EXERCICES_D_UN_COTE`, jamais le nom de l'exercice.
- **Une seule division par deux, `Modele.chargeDUnCote`** ; savoir si la charge compte les deux côtés, c'est `Modele.coteDouble(exo, reglage)`.
- **Ne jamais doubler une série passée**, ni en base ni à la lecture : beaucoup notaient les reps des deux bras. On demande à la personne (`THUnCote`), et tant qu'on ne sait pas, on ne suppose rien.
- Un haltère tenu à deux mains et deux haltères sur une jambe ne sont pas concernés.

Tests : `tests/unit/v2-un-cote.test.js`, banc `tests/banc/un-cote.js`.

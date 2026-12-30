---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/banc/je-tente-mon-max.js"
  - "tests/unit/v2-je-tente-mon-max.test.js"
  - "v2-atelier/specs/deltas/2026-12-27-je-tente-mon-max.md"
---

# « Je tente mon max »

**Je tente mon max** (27/12/2026, maquette validée, `v2-atelier/specs/deltas/2026-12-27-je-tente-mon-max.md`) : LE MÊME calcul que la semaine de mesure (`testDeLaBarre` dans `plan.js`, `Moteur.testMontee`, `testEssai`), parti de la charge que la personne vise ; jamais une seconde montée. UNE lecture du geste, `Seance.tentativeDeMax` ; tout se lit sur `x.semaineDeTest` (`tente: true`), les mots viennent de `Moteur.motsDuMax`. Un essai posé par le coach (`test_pose`) n'est jamais couvert par la consigne du jour : ni visée, ni réaction, ni pari. Les séries prévues se rangent (`mises_de_cote`), jamais effacées. Test : `tests/unit/v2-je-tente-mon-max.test.js`, banc `tests/banc/je-tente-mon-max.js`.

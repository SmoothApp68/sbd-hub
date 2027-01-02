---
paths:
  - "v2/js/questionnaire.js"
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-reprise-declaree.test.js"
  - "v2-atelier/specs/deltas/2026-12-30-reprise-declaree.md"
  - "v2-atelier/specs/deltas/2027-01-02-montee-du-retour.md"
---

# « Tu t'entraînes en ce moment ? »

**Qui reprend sans carnet le dit à l'inscription** (30/12/2026, `v2-atelier/specs/deltas/2026-12-30-reprise-declaree.md`). « Non » : la PREMIÈRE fois de chaque exercice, une charge facile au choix
(barre comprise), moins de séries (jamais moins de 2 quand la charge se cherche), et 5 reps gardées ou moins gardent la charge ;
au-dessus, +10 % au plus, +20 % après « 10 ou + » (`Moteur.monteeDuRetour`, 02/01/2027) ; la fois d'après, tout revient. UN lecteur de la réponse, `Profil.reprendSansHistoire` ;
UNE marque, `Moteur.premierRetour` ; la part de séries est celle de la reprise (`consigneDuRetourEnSeries`), jamais une seconde table. La réponse n'invente pas de date d'arrêt et ne fait pas un
débutant. Test : `tests/unit/v2-reprise-declaree.test.js`.

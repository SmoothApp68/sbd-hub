---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-repos-court-q39.test.js"
---

# Le repos

- **Un seul « repos court »** (02/12/2026, Q39, MOTEUR §9.27 bis delta) : UNE fonction, `Moteur.reposCourt(reel, cible, grand)` (sur un gros mouvement, moins de 120 s quel que soit le réglage ; sinon moins de 75 % de la cible, ou de 120 s sans cible), lue par la ligne du repos d'un gros mouvement qui stagne (I76) et par la réaction sous un raté (cas A) ; aucun autre seuil de repos « court » ne s'écrit ailleurs. Test : `tests/unit/v2-repos-court-q39.test.js`.
- **Un seul repos conseillé** (20/11/2026, MOTEUR §9.52, I256 à I266) : UNE fonction, `Moteur.reposConseilleDeBase` (sous `GARDEES`), calcule le repos de la molette ; le plan l'expose (`x.reposConseille`), l'écran le lit et n'écrit jamais. **Depuis le 02/12/2026 (décision 126, I259 amendé)** le conseil arme le minuteur dans UN seul cas : quand AUCUN repos n'est réglé (`Plan.reposApres`, `Plan.reposEstConseille` ; la barre dit « conseillé », « Passer » l'arrête pour l'exercice) ; un repos réglé, même à 0, garde son comportement. Les durées passent par `Modele.secondes` / `mmss`. Le détail est dans MOTEUR.

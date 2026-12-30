---
paths:
  - "v2/js/profil.js"
  - "tests/unit/v2-carte-cycles.test.js"
  - "tests/unit/v2-premiers-gains.test.js"
  - "tests/unit/v2-variation-bloc.test.js"
---

# Niveau, durée d'entraînement, débutant

- **La durée n'est pas le niveau** (23/12/2026, Q62, même delta) : `anciennete` = depuis quand elle s'entraîne ; `debutant_fin` = sortie du coaching de débutant avant un an ; qui coache lit `Profil.ancienneteDuCoach` ou `estDebutant`, jamais `anciennete` seule.
- **« Passer en cycles » suit le niveau** (17/12/2026, Q13 B, MOTEUR « Delta du 17/12/2026 — Passer en cycles ») : `Generateur.carteCycles` est fausse tant que `debutant` (`Profil.estDebutant`) ; l'écran du changement de niveau ne cite la carte que pour les spécialités à cycles (`Profil.lignesDeCeQuiChange(de, vers, objectif)`). Test : `tests/unit/v2-carte-cycles.test.js`.
- **La marche de plus du débutant** (17/12/2026, décision d'Aurélien, MOTEUR « Delta du 17/12/2026 — la marche de plus du débutant ») : la carte « Changer un accessoire » (`Generateur.variationsDuBloc`) s'ouvre au débutant sans bloc, par fenêtre de 28 jours (`Generateur.fenetreDuDebutant`), après 8 semaines de suite (stagnation ou non), pour une seule marche de l'échelle du matériel et jamais une poussée du pectoral aux haltères. Depuis le soir du 17/12/2026 : du tirage vertical, la marche est la première marche de l'échelle des tractions (assistée, machine d'abord) et trois « Plus tard » sur un exercice font taire la carte pour lui. Test : `tests/unit/v2-variation-bloc.test.js`.
- **La phrase des premiers gains** (18/12/2026, T02 Q1, décision d'Aurélien, ECRAN-SAISIE delta du 18/12) : sur l'écran « Terminer » de la première séance d'un débutant (plus au récap depuis le 26/12), une fois, « tes gains de force viennent en grande partie du système nerveux » (`Profil.phraseDesPremiersGains`, `faits.recapDeLaSeance(...).premiere`) ; aucune colonne, aucune promesse. Test : `tests/unit/v2-premiers-gains.test.js`.
- **« On repart en douceur ? » se propose, ne s'impose pas** (23/12/2026, Q64, même delta) : après plus de quatre semaines sans séance (`Moteur.coupureDuRetour` ; la table des doses et les marches : `.claude/rules/reprise-des-quatre-semaines.md`), réponse dans `cartes_semaine.reprises_douces`, une par coupure (24/12/2026 ; l'ancienne clé `reprise_douce` reste lue) ; après plus d'un an, « Oui » = un cran par séance où il reste 2 reps notées, par exercice (un gros cran garde « les reps d'abord »), jusqu'au ralentissement relu dans l'historique ; jamais la durée ni l'absence à l'écran.

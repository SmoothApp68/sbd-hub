---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-decharge-a-main-rendu.test.js"
  - "tests/unit/v2-decharge-a-main.test.js"
  - "tests/unit/v2-decharge-garde-reculs.test.js"
  - "tests/unit/v2-decharge-moins-10.test.js"
  - "tests/unit/v2-decharge-prevue-carte.test.js"
---

# La semaine de décharge

- **La décharge garde 60 % des séries, reculs compris** (02/12/2026, décision 134, MOTEUR §9.28 et §14.4, I19 amendé, aucun numéro de plus) : la base est `seriesRoutine` + `reculsRoutine` (figé avec lui) ; `Plan.lignesARetirer` garde la grosse série puis les PREMIERS reculs ; le recul gardé reste celui d'une semaine normale, son pari porte `allegee: true`. Vérifié par `tests/unit/v2-decharge-garde-reculs.test.js`. **Depuis le 14/12/2026** (MOTEUR « Delta du 14/12/2026 — la décharge… »), une barre principale en semaine allégée, PLANIFIÉE ou proposée par l'app (T02 Q9 A, 17/12/2026 : UNE règle pour les barres), baisse sa charge de 10 % (au cran, un cran au moins) et garde ses reps, les autres gardent leur charge et perdent 2 reps, jamais les deux ; `Moteur.consigneAllegee(…, barre, pas)` ; test `tests/unit/v2-decharge-moins-10.test.js`.
- **La décharge se décide aussi en cours de route** (17/12/2026, décision d'Aurélien, T02 Q8 A, MOTEUR « Delta du 17/12/2026 — Décharger cette semaine ») : « Faire une semaine plus légère », dans le « ⋯ » de la séance du jour (27/12/2026), écrit le MÊME pari de semaine allégée que la carte du coach (7 jours, d'origine `manuelle`), sans raison demandée ; mêmes règles, aucun invariant de plus ; « Annuler » écrit un pari d'annulation (`fondement.annule`) que `Moteur.cartesDesParis` retire pour tous les lecteurs. État du geste : `Moteur.dechargeAMain`. Tests : `tests/unit/v2-decharge-a-main.test.js`, `v2-decharge-a-main-rendu.test.js`.
- **La décharge prévue se choisit** (15/12/2026, décision d'Aurélien, MOTEUR « Delta du 15/12/2026 — la carte de la décharge prévue ») : au début de la semaine de décharge, une carte « Décharge » / « Continuer » (`Moteur.invitationDeDecharge`, `plan.invitationDecharge`) ; le choix s'écrit dans `cartes_semaine` (`decharge_<bloc>`), le défaut suit la personne (`dechargeParDefaut` : Continuer pour Muscle sous 3 ans) ; UNE lecture, `Moteur.blocsLusPourLaDecharge`, lue par le plan, le compteur et la bibliothèque. Test : `tests/unit/v2-decharge-prevue-carte.test.js`.

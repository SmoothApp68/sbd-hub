---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-calage-premiere-seance.test.js"
  - "tests/unit/v2-calage-reps-d-abord.test.js"
  - "tests/unit/v2-calage-reserve-fine.test.js"
  - "tests/unit/v2-charge-trouvee.test.js"
  - "tests/unit/v2-prudence-de-montee-191.test.js"
  - "tests/unit/v2-serie-recente-courte.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-charge-trouvee.md"
---

# Trouver la charge : le calage

- **La recherche de charge du débutant** (18/12/2026, décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — la recherche de charge du débutant ») : le calage du débutant monte par sauts d'environ 25 % (`Moteur.CALAGE_SAUT_RECHERCHE`, `sautDeRecherche`, convention [K]) quand la réserve est « 3 ou + » ; `unCran` ne vaut plus que ENTRE les séances ; les essais sont les séries prévues, aucune n'est rangée en chauffe après coup (delta du 24/12/2026, essais guidés). Tests : `v2-calage-premiere-seance`, `v2-prudence-de-montee-191`.
- **Le calage lit les reps d'abord** (22/12/2026, décision d'Aurélien, MOTEUR « Delta du 22/12/2026 — le calage lit les reps d'abord ») : UNE lecture, `lectureDesRepsDuCalage` (reps faites contre la fourchette de la ligne, `zoneDe`), pour tous les profils ; le saut de recherche (+25 % au moins, deux crans au moins, la part suit l'écart par Epley, `partDuSaut`) ne vaut plus pour le seul débutant ; descente au cran du matériel ; deux bords mesurés, pas d'oscillation ; départ un cran plus bas à la barre pour le non-débutant. La réserve affine, elle ne décide plus seule. Tests : `tests/unit/v2-calage-reps-d-abord.test.js`.
- **La réserve fine pendant la recherche de charge** (23/12/2026, décision d'Aurélien, MOTEUR « Delta du 23/12/2026 — la réserve fine pendant la recherche de charge ») : pendant le calage (tout profil), la question d'effort a six réponses (0 · 1 · 2 · 3-5 · 6-9 · 10 ou +) ; `sets.ressenti` gagne `reste_3_5`, `reste_6_9`, `reste_10_plus` (migration `v2_168`, élargit seulement la contrainte) ; `reste_3_plus` garde son sens ; pour tout autre lecteur les trois valent « 3 ou + » ; UNE lecture fine, `Palier.resteFinDeSerie`, lue par le seul calage, qui dimensionne le saut sur reps + réserve fine vers le milieu de la zone (`cibleDuSaut`). Test : `tests/unit/v2-calage-reserve-fine.test.js`.
- **La charge trouvée : la recherche se rouvre pour le débutant** (23/12/2026, décision d'Aurélien, `v2-atelier/specs/deltas/2026-12-23-charge-trouvee.md`) : UNE lecture, `Moteur.chargeTrouvee` (la lecture du calage sur les deux dernières séances ; trop légère en 1 séance, trop lourde en 2, jamais conclue sans effort noté), UNE porte, `chargeARechercher` (débutant ; depuis le 27/12/2026, à toute ancienneté, la suite d'une recherche que l'écran a dite trop légère ; consigne ordinaire seulement) qui rend `silence/premiere_fois` marquée `fondement.rouvert` ; le calage part de la dernière charge connue (`depart`). Test : `tests/unit/v2-charge-trouvee.test.js`.
- **Une série récente trop courte ne pose aucune charge** (02/12/2026, déc. 140 / Q22, QUESTIONNAIRE-COACH-V2 §3 bis delta, MOTEUR §9.21) : au questionnaire, une série tapée sous la visée de la place (140 × 3 pour 6 à 8 reps) ne pose aucune `charge_cible_kg` et le calage s'ouvre (I72) ; à la visée ou au-dessus, le départ d'avant. UNE fonction, `departRecentDe(slug, visee)` (`app.js`, lue par `deduiteDuProgramme`) ; aucune colonne, la série tapée n'est écrite nulle part. Vérifié par `tests/unit/v2-serie-recente-courte.test.js`.

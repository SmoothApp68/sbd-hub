---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "v2/js/pourquoi.js"
  - "tests/unit/v2-bruit-et-export.test.js"
  - "tests/unit/v2-consigne-de-geste.test.js"
  - "tests/unit/v2-pourquoi-series.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-pourquoi-mots-de-salle.md"
---

# Ce que dit le « Pourquoi ? »

- **Le « Pourquoi » dit d'où vient le nombre de séries** (19/12/2026, décision d'Aurélien, MOTEUR « Delta du 19/12/2026 — d'où vient le nombre de séries ») : UNE fonction, `Moteur.pourquoiSeries` (la routine, une série de plus ou de moins, la semaine allégée, les séries ajoutées ou retirées, un exercice hors routine), lue par `planDeSeance` (`x.pourquoi.series`) ; des faits, jamais un reproche, aucune consigne ne change. Test : `tests/unit/v2-pourquoi-series.test.js`.
- **Le coach dit ce qu'il n'a pas lu** (27/11/2026, MOTEUR §9.54, I280) : quand la consigne repart d'une séance plus ancienne que la dernière de l'exercice, le « Pourquoi ? » le dit (« Je laisse de côté ta séance du 26 janv. (sans coach). », delta 2026-12-24-pourquoi-mots-de-salle). UNE fonction, `Moteur.seancesNonLues` (clé `nonLues` de `consigneDExercice`), UNE phrase, `Moteur.pourquoiNonLues`, câblées par `planDeSeance` ; vérifié par `Plan.verifierNonLues`. Aucune consigne ne change ; la colonne PRÉC. reste « la dernière fois ».
- **Trois restes du cursus** (23/12/2026, T03 Q50 B, Q59 B, T02 Q26 B) : le « Pourquoi » de la semaine de mesure dit UNE fois le bruit d'un jour à l'autre (`Moteur.BRUIT_D_UN_JOUR_PCT` = 4, Grgic 2020, médiane 4,2 %, `phraseDuBruit`, source `test.bruit`) ; la feuille d'export dit « Tu peux donner ce fichier à ton coach » ; `PLAGES` donne `direct: 2` au biceps et à l'arrière d'épaule (Muscle, Les deux ; la Force n'est pas concernée). Q43/44 : en sèche, l'écran du but dit « Si tu perds du gras, ta muscu aide à garder ton muscle. » (aucune nutrition, aucune promesse). Le mot « max estimé » reste (I183). Test : `tests/unit/v2-bruit-et-export.test.js`.
- **Une consigne de geste, seulement là où une étude l'a testée** (19/12/2026, X07, Q57 B, carte du 16/12 « A ») : `Modele.consigneDeGeste(index, slug)` lit une table de données par `mouvement` et `equipement` (jamais par slug) : squat à la barre « Envoie la barre vers le plafond. », soulevé de terre à la barre « Pousse le sol pour décoller la barre. », chacun avec sa source dite en clair (« Source faible… »), sous les étapes de l'onglet « Comment faire » (`rendreCommentExo`) ; jamais en séance, jamais une partie du corps, rien pour un mouvement sans étude (couché, rowing, dips, tractions…). Un mouvement s'ajoute à la table seulement avec une source pour CE mouvement. Test : `tests/unit/v2-consigne-de-geste.test.js`.

---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/unit/v2-exercice-retrouve.test.js"
  - "tests/unit/v2-reprise-arret-de-la-personne.test.js"
  - "tests/unit/v2-reprise-deux-coupures.test.js"
  - "tests/unit/v2-reprise-en-douceur.test.js"
  - "tests/unit/v2-reprise-et-decharge.test.js"
  - "tests/unit/v2-reprise-moins-de-series.test.js"
  - "tests/unit/v2-reprise-remonte-en-seance.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-reprise-des-quatre-semaines.md"
  - "v2-atelier/specs/deltas/2026-12-23-reprise-moins-de-series.md"
  - "v2-atelier/specs/deltas/2026-12-24-la-reprise-remonte-en-seance.md"
  - "v2-atelier/specs/deltas/2026-12-24-reprise-une-reponse-par-coupure.md"
---

# La reprise dès quatre semaines

**La reprise dès quatre semaines** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-reprise-des-quatre-semaines.md`) : UNE table, `Moteur.DOSES_DE_REPRISE` (après 28 jours 90 %, après 42 jours 80 %, sur « Oui » ; après un an 80 % pour tous), lue par `doseDeReprise`. Les lignes « sur Oui » se lisent sur l'ARRÊT DE LA PERSONNE (`Moteur.arretDuOui`, `prudence.douces`) pour un exercice qui se pratiquait encore à l'arrêt, sinon sur l'absence de l'exercice (`arretPourLExercice`) ; plus d'un an : toujours l'exercice. Niveau d'avant sous la zone : la visée est le bas de la zone, UNE SEULE BAISSE (la part se lit sur la charge au même effort, `memeEffort`, jamais sur l'estimation du 16/11 ni en « min » avec elle), jamais au-dessus de cette estimation (`referenceAuBasDeZone`, `retrouve.bas`) ni de la charge de travail. Arrondi : le cran le plus proche, un cran au moins dessous (`auCranLePlusProche`). De quatre semaines à un an la charge remonte d'une marche de la table par séance (`episodeEnMarches`) : les séances de l'épisode ne votent pas (marque `reprise`, jamais `decharge`), « ça force » garde la marche, des reps sous la visée ferment. Aucune phrase ne dit un pourcentage, une durée ni l'absence ; les mots de la carte viennent de `Moteur.invitationDeReprise`, la reco de `THReco` (`reprise`), et la carte ne se pose qu'à qui le coach dosera au moins une charge (`chargesADoser`, la consigne avec un « Oui » supposé, `Moteur.repriseSurOui`). **Une réponse par coupure** (24/12/2026, `deltas/2026-12-24-reprise-une-reponse-par-coupure.md`) : `cartes_semaine.reprises_douces` (`{ '<avant>': { r, le } }`, `Profil.reprisesAvecLaReponse`, `reponsePourLaCoupure`), l'ancienne clé `reprise_douce` reste lue et n'est jamais réécrite ; la fenêtre de 28 jours se compte depuis le retour de la personne ; un épisode par « Oui » (`repriseEnMarches`). I15 lit la table. Une seule baisse à la fois : en semaine allégée, une reprise qui n'a pas fini de remonter ne perd que des séries (`repriseDejaPlusLegere`, I166), et une séance de retour qui ne vote pas (décharge, sans coach) ne referme pas la reprise (`premiereQuiVote`, `absenceAvantLesNeutres`). **Moins de séries à la séance où l'exercice revient** (`deltas/2026-12-23-reprise-moins-de-series.md`) : la colonne `moinsDeSeries` de la table (plus de 84 jours, sur « Oui »), le fait sur la consigne (`fondement.retourEnSeries`), le compte d'une semaine allégée par `Moteur.consigneDuRetourEnSeries` et `Plan.lignesARetirer`, une seule réduction à la fois (I19 amendé) ; le coach note `reprise_series` avec la séance, qui n'est alors pas jugée « écourtée ». Tests : `tests/unit/v2-reprise-moins-de-series.test.js`, `tests/unit/v2-reprise-en-douceur.test.js`, `v2-reprise-arret-de-la-personne.test.js`, `v2-exercice-retrouve.test.js`, `v2-reprise-et-decharge.test.js`, `v2-reprise-deux-coupures.test.js`. **La remontée dans la séance** (`deltas/2026-12-24-la-reprise-remonte-en-seance.md`) : la question suit la première série (motif `reprise`), `fondement.retrouve.suivante` porte la marche, `Moteur.enReprise` est LE prédicat, `reactionPour` la propose ; une marche au plus par séance. Test : `tests/unit/v2-reprise-remonte-en-seance.test.js`.

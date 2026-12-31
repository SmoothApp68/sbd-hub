---
paths:
  - "v2/js/faits.js"
  - "v2/js/medaille.js"
  - "v2/js/bilan-medailles.js"
  - "v2/js/bilan.js"
  - "tests/unit/v2-une-seule-medaille.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-une-seule-medaille.md"
---

# Records, médailles et prévisions du coach

- **À l'écran, « prévision », jamais « pari »** (choix d'Aurélien, 31/12/2026, `v2-atelier/specs/deltas/2026-12-31-prevision-et-petits-defauts.md`) : elle est « atteinte » ou « pas atteinte ». `paris` et `predictions` restent des noms internes. Garde : `v2-prevision-pas-pari`.
- **Les paris de Décharge ne se comptent pas** (« Les mots disent vrai » PR 3 bis, MOTEUR §9.46) : le compte « Sur M prévisions vérifiées, N atteintes » passe par `Bilan.compteLe` (un pari `allegee` n'est pas une vérification), à la lecture seulement ; `faits.parisRatesALaSuite` les lit toujours. Un lecteur du compte qui filtre à sa façon est un doublon.
- **Les paris en coulisse** (29/11/2026, MOTEUR §9.55) : « Sur M prévisions vérifiées, N atteintes » ne vit QU'À UN endroit, Profil › À propos › « À propos de mon coach » (`faits.parisDuCoach` → `Bilan.compterParis` → `Bilan.compteLe`, un seul compte depuis le début, jamais par période) ; le récap de fin de séance, la story du mois et de l'année et le bloc de Progression n'en portent plus. L'écran lit, ne calcule rien ; `predictions` reste immuable, rien n'est écrit.
- **Le journal des records** (58-2, MOTEUR §9.23, table `records`) : il ne calcule rien — ses lignes
  sortent de `faits.js` (`journalDuJour`, `journalDeLaSeance`) et il se **lit** par `recordsDuJournal`.
  Il ne s'**écrit** que par la file (`poserJournal` → `executer` → `THDonnees.ajouterRecords`, un ajout
  `ON CONFLICT DO NOTHING`, jamais un upsert qui modifie : `records_immuable`) ; la garde « un seul
  écrivain » (`v2-architecture.test.js`) refuse tout autre chemin.
- **Une seule médaille, des types nommés** (23/12/2026, décisions d'Aurélien, `v2-atelier/specs/deltas/2026-12-23-une-seule-medaille.md`) : plus d'or, d'argent ni de bronze. UNE règle, `Modele.recordsBattus` : un FAIT (jamais autant de reps à ce poids ou plus lourd), comparé à TOUTE LA VIE, ET au moins un TYPE (`TYPES_DE_RECORD` : charge la plus lourde, moins d'aide, plus de reps à la charge la plus lourde, reps au poids du corps, force estimée sur 3 à 10 reps, meilleure série poids × reps, première fois, temps, distance, allure, étages) ; un fait sans type est une phrase au récap (`mieux`), jamais une médaille. Au plus une par exercice et par séance (`cleDeMedaille`), elle nomme tous les types battus ce jour-là ; jamais de médaille pour un volume de séance. Le nom se lit à côté de la médaille partout, par `Modele.nomsDesTypes` ; les types se calculent, ils ne s'écrivent jamais au journal (`records` reste immuable). Où tombent les médailles (type, exercice, groupe) : `faits.repartitionDesMedailles`, la seule source. Un NOMBRE de médailles se lit par la règle (`faits.recordsDeLaSeance`), jamais au journal. Points du jeu : 30 par médaille, 20 avant `DATE_BASCULE_DU_JEU` (2026-12-11 : l'acquis), qui ne sert sinon qu'à la phrase d'une ligne de journal d'avant et au filtre des `volume_seance`. Tests : `tests/unit/v2-une-seule-medaille.test.js`.

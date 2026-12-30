---
paths:
  - "v2/js/attente.js"
  - "v2/js/sync.js"
  - "v2/js/cache.js"
  - "v2/js/quitter.js"
  - "v2/js/donnees.js"
  - "v2/js/auth.js"
  - "v2/js/app.js"
  - "tests/unit/v2-comptes-etanches.test.js"
  - "tests/unit/v2-file-classement.test.js"
  - "tests/unit/v2-lecture-ancienne-geste-recent.test.js"
  - "tests/unit/v2-perte-de-seance-locale.test.js"
  - "tests/unit/v2-rien-du-compte-qui-part.test.js"
---

# Le compte, la file d'envoi, ne rien perdre

- **L'état du compte ne se vide qu'à un endroit** (P0, 28/11/2026, synthèse vague 3 §1.1) : `viderEtatDuCompte(pour)` dans `app.js` (`'memoire'`, `'session'`, `'changement'`, `'quitter'`), appelée par `garantirProprietaire`, `deconnecter`, `sessionTerminee` (le SDK) et `arreterLEntree` ; la mémoire par UNE liste (`oublierLaMemoireDuCompte`, `localVide`), avant toute attente du disque ; les clés d'appareil du compte par `Quitter.effacerReglagesDuCompte` (effacement par défaut, sauf `CLES_DE_L_APPAREIL` et `PREFIXES_PAR_COMPTE`) ; les magasins du cache PARCOURUS (`Cache.nomsDesMagasins`), jamais listés. Un propriétaire du cache illisible ARRÊTE l'entrée (sauf base tenue par un autre onglet, 117). Une variable d'état ou une clé `th-v2…` nouvelle s'inscrit là. Tests : `tests/unit/v2-comptes-etanches.test.js`.
- **La file du téléphone décide, jamais la mémoire vidée ni le serveur** (23/12/2026, ECRAN-SAISIE « Delta du 23/12/2026 — ne jamais perdre une séance ») : toute vidange de la mémoire (`viderEtatDuCompte`) invalide ce qui est en vol et remet `fileLue` / `seanceLue` à faux : le disque se relit et se FOND (`adopterLaLecture`) avant la moindre écriture. Une séance `en_cours` en base dont la fin ou la suppression attend dans la file (`Attente.seancesTranchees`) n'est jamais reprise ni refermée ; une séance reprise garde ses séries en attente (`Attente.seriesAvecLaFile`). Le brouillon d'une séance finie ou abandonnée ne s'efface que par `retirerLeBrouillonFini`, une fois la file sur le disque. Test : `tests/unit/v2-perte-de-seance-locale.test.js`.
- **Une lecture ancienne n'écrase jamais un geste plus récent** (23/12/2026, même delta) : pendant une synchronisation, `seancesTouchees` (la file + `gestesEnVol`, semé de la file au départ) désigne les séances où l'appareil fait foi (`Sync.remplacer`, `Sync.seriesARecevoir`) ; tout geste local sur une séance se note par `noterGesteEnVol` AVANT son premier `await`. Tout départ de séance passe par `avantDeCommencer` (`unSeulDepart`, l'état relu après l'attente). Une correction retenue ne vit que dans `correctionsRetenues`. En Modification, aucun geste n'écrit (`poserSeries()` sans séance, `videesParLeGeste`) : seul `enregistrerCorrection` envoie, `annulerLesModifications` oublie. Tout envoi lit `Cache.peutEnvoyer()`. Aucune séance ne se commence ni ne se modifie sans la main (`demanderLaMain`, feuille « Utiliser ici »). Test : `tests/unit/v2-lecture-ancienne-geste-recent.test.js`.
- **Ce qu'un compte laisse en partant** (23/12/2026) : `viderEtatDuCompte(…, effacer)` ne déduit pas ce qu'il efface, la personne l'a demandé : « Tout effacer » (`'telephone'`) et « Supprimer mon compte » (`'compte'`, qui garde les séances en attente d'un AUTRE compte) effacent aussi ses photos ; « Quitter » les laisse (elles ne sont nulle part ailleurs). Toute variable d'état d'`app.js` est remise à zéro par `oublierLaMemoireDuCompte` ou inscrite avec sa raison dans la garde. Test : `tests/unit/v2-rien-du-compte-qui-part.test.js`.
- **Une seule façon de classer une erreur d'envoi** (02/12/2026, lot D2, MOTEUR « Delta du 02/12/2026 ») : UNE fonction, `Attente.classerLErreur(e, contexte)` (`refus` · `panne` · `session`), sur le CODE PostgreSQL / PostgREST (le statut HTTP n'arrive pas à la file) ; les codes passagers (`57014`, `40001`…) sont une panne, jamais un refus ; une session expirée attend la reconnexion ; un code inconnu est compté et refusé au 8e essai (`PLAFOND_INCONNUS`). Le social, le profil et le groupe la lisent et gardent chacun leur suite ; aucun minuteur nouveau. Test : `tests/unit/v2-file-classement.test.js`.

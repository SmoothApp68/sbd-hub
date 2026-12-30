---
paths:
  - "v2/js/priorite.js"
  - "v2/js/ma-priorite.js"
  - "v2/js/figure.js"
  - "tests/unit/v2-ta-priorite-suivi.test.js"
  - "tests/unit/v2-ta-priorite.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-ta-priorite-creation.md"
  - "v2-atelier/specs/deltas/2026-12-25-ta-priorite-muscles.md"
  - "v2-atelier/specs/deltas/2026-12-25-ta-priorite-suivi.md"
  - "v2-atelier/specs/deltas/2026-12-25-ta-priorite.md"
  - "v2-atelier/specs/deltas/2026-12-26-figure-en-priorite.md"
  - "v2-atelier/specs/deltas/2026-12-26-ma-priorite.md"
---

# « Ma priorité » : un chemin, ses séances, son journal

**UN module décide** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-ta-priorite.md`) : `v2/js/priorite.js` (pur) dit ce qui change dans les séances, l'inverse, les reps du jour et les mots. `app.js` lui passe les faits et écrit.
- Rien ne change dans une séance sans l'avant / après et son « oui ». Le journal (`cartes_semaine.ta_priorite.ops`) s'écrit AVANT les routines ; toute sortie passe par `JournalSeances.arreter` (`.claude/rules/journal-des-seances.md`).
- « En cours » se LIT (`Priorite.enCours` : priorité cochée, réponse « oui », ses séances encore là) ; aucun drapeau à tenir à jour.
- Les reps du chemin viennent de `Priorite.repsDuJour` par l'option `chemin` de la consigne. Ne pas les écrire ailleurs, ne pas toucher à « petit max » pour les autres exercices.
- Une séance RÉÉCRITE entière par le coach (format, programme refait) sort du journal par `Priorite.sansLesSeances` : son identifiant ne dit pas que c’est la même.
- 65 ans et plus, débutant, but Forme : l'aide seule.
- Muscles (`2026-12-25-ta-priorite-muscles.md`) : `Priorite.muscles` seul ajoute et retire, avec les règles de `Cibles.servirLesPriorites`. Il reçoit et rend les réponses entières (`cartes`).
- Programme créé ou format changé (`2026-12-25-ta-priorite-creation.md`) : les muscles sont servis par la construction, leur journal vient de la marque `pour` des lignes (`Priorite.journalDuProgramme`) ; toute étape qui ajoute des séries pour une priorité doit marquer. Les tractions se posent APRÈS, sur les séances écrites, par la feuille habituelle.
- Suivi (`2026-12-25-ta-priorite-suivi.md`) : l'essai vit dans les gestes de la séance (`Priorite.essaiDeLaSeance`), jamais au profil ; sa série n'écrit aucun pari. Le point compte ses semaines avec `Point.dernier`, il n'est jamais tenu à jour.
Tests : `tests/unit/v2-ta-priorite.test.js`, `tests/unit/v2-ta-priorite-suivi.test.js`.
- L'écran de choix est UN (`2026-12-26-ma-priorite.md`) : `v2/js/ma-priorite.js` dit ce qu'il propose, au Profil, au questionnaire et depuis Programme. Une barre en priorité suit `Cibles.servirLesPriorites`, à la création comme ensuite ; `Cibles.refusDeLaBarre` dit seul quand rien ne s'ajoute.
- Une figure (`2026-12-26-figure-en-priorite.md`) : `v2/js/figure.js` (pur) dit l'étape, la dose et la suite ; elle passe par `Priorite.muscles` et le même journal. Lire le choix par `Profil.choixDe`, jamais `figure_visee` seul. Les deux textes qui parlent de figures se taisent quand `Profil.figureMuette`.

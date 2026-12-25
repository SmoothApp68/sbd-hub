# « Ta priorité » : un chemin, ses séances, son journal

**UN module décide** (25/12/2026, `v2-atelier/specs/deltas/2026-12-25-ta-priorite.md`) : `v2/js/priorite.js` (pur) dit ce qui change dans les séances, l'inverse, les reps du jour et les mots. `app.js` lui passe les faits et écrit.
- Rien ne change dans une séance sans l'avant / après et son « oui ». Le journal (`cartes_semaine.ta_priorite.ops`) s'écrit AVANT les routines ; toute sortie passe par `Priorite.retours`.
- « En cours » se LIT (`Priorite.enCours` : priorité cochée, réponse « oui », ses séances encore là) ; aucun drapeau à tenir à jour.
- Les reps du chemin viennent de `Priorite.repsDuJour` par l'option `chemin` de la consigne. Ne pas les écrire ailleurs, ne pas toucher à « petit max » pour les autres exercices.
- 65 ans et plus, débutant, but Forme : l'aide seule.
Test : `tests/unit/v2-ta-priorite.test.js`.

# Un autre sport à côté

**UN module décide** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-un-autre-sport-a-cote.md`) : `v2/js/autre-sport.js` (pur) reconnaît le sport, choisit la séance du jour, dit ce qui change dans les séances et les mots. `app.js` passe les faits et écrit.
- `sportDeLaPersonne()` est la seule lecture de la réponse. Un sport inconnu se demande, il ne se devine jamais.
- Une séance de jambes se décale une fois, jamais deux de suite : ne pas retirer cette limite.
- Un changement de séances passe par l'avant / après et son oui. Ce qu'il a changé s'écrit et se rend par `journal-seances.js` (`.claude/rules/journal-des-seances.md`).
Tests : `tests/unit/v2-autre-sport.test.js`, `tests/unit/v2-autre-sport-ecran.test.js`.

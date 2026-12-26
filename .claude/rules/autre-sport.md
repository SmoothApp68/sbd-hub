# Un autre sport à côté

**UN module décide** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-un-autre-sport-a-cote.md`) : `v2/js/autre-sport.js` (pur) reconnaît le sport, choisit la séance du jour, dit ce qui change dans les séances et les mots. `app.js` passe les faits et écrit.
- `sportDeLaPersonne()` est la seule lecture de la réponse. Un sport inconnu se demande, il ne se devine jamais.
- Une séance de jambes se décale une fois, jamais deux de suite : ne pas retirer cette limite.
- Un changement de séances passe par l'avant / après et son oui. Son journal (`autre_sport.ops`) est un journal de plus dans la liste `AUTRES_JOURNAUX` de `priorite.js` : tout geste qui défait ou rejoue une priorité passe par `Priorite.joindre` ou `Priorite.rendreLeJournal`, qui les lisent tous. Un nouveau journal s'ajoute à cette liste, il n'écrit pas ses lecteurs à lui.
Tests : `tests/unit/v2-autre-sport.test.js`, `tests/unit/v2-autre-sport-ecran.test.js`.

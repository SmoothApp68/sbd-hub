# Le Winter Arc va jusqu'au printemps

Complète : BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-du-winter-arc.md

Décision d'Aurélien (27/12/2026) : « on compte la fin du winterarc au printemps ». Le défi finit le 20 mars qui suit son départ, plus le 31 décembre.

- **Une seule date de fin** : `faits.finDeWinterArc(debut)`. La base ne change pas (`profiles.winter_arc` n'a qu'un `debut`) : ceux qui l'ont déjà activé passent au 20 mars sans rien faire.
- **La carte** dit « jusqu'au 20 mars » avant et après l'activation. Elle reste jusqu'au 20 avril, le temps de lire le résultat.
- **Il se propose du 1er décembre au 20 février** (choix du coordinateur) : au moins un mois avant la fin, date tirée de la même règle. L'ouvrir dès le 1er octobre : question pour l'an prochain.
- **Le départ sans série le mois d'avant** : la première séance de CE mouvement depuis l'activation (`premiere`, une seule fonction, `departDeWinterArc`). Les textes disent « première séance du défi » :
  un fait, car cette séance sert souvent à trouver sa charge. L'arrivée se cherche à partir du lendemain : une seule séance n'est ni un progrès, ni un film. « Tenu » ne se dit pas d'un tel départ. Remplace « Ton point de départ ».
- **L'arrivée** compte les séries de `debut` au 20 mars. Une série d'après ne compte pas.
- **« Mon année en détail »** : l'écran `winter` va dans l'année où le défi FINIT. Le bilan 2026 ne le clôt donc pas.
- **Le film** : son bouton vient une fois le 20 mars passé, et il reste fermé (`FILM_DU_WINTER_ARC_OUVERT: false`). Sa fin montre l'aube du 1er janvier : à refaire pour le printemps AVANT de l'ouvrir.

Tests : `tests/unit/v2-winter-arc.test.js`, `tests/unit/v2-film-du-winter-arc.test.js`.

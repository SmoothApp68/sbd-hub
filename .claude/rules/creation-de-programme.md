---
paths:
  - "v2/js/generateur.js"
  - "v2/js/construction.js"
  - "v2/js/construction-par-cibles.js"
  - "tests/unit/v2-creation-de-programme.test.js"
  - "tests/unit/v2-huit-ecarts-du-programme.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-creation-de-programme.md"
  - "v2-atelier/specs/deltas/2026-12-23-series-quand-peu-de-seances.md"
  - "v2-atelier/specs/deltas/2026-12-24-force-le-temps-et-forme.md"
  - "v2-atelier/specs/deltas/2026-12-24-huit-ecarts-du-programme.md"
---

# La création de programme

**La création de programme juge la semaine entière** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-creation-de-programme.md`) : `programme.volume` (`cibles`, `socle`) et `programme.equilibre` se lisent dans la fiche de spécialité ; une priorité de ZONE se sert à UN seul endroit, `THCibles.servirLesPriorites` (jamais dans le générateur ni dans les cibles), et la semaine finie la protège (`servirLeRepereBas` : jamais moins de séries que sans la priorité) ; toute coupe passe par `THCibles.degatDeLaCoupe` ; la paire d'un exercice changé par `Generateur.accorderLesSupersets` ; `equilibrerLaSemaine`, puis `servirLeRepereBas` (4 séries par muscle d'abord, delta 2026-12-23-series-quand-peu-de-seances), ont le dernier mot ; une place ajoutée reste dans un jour qui travaille cette partie du corps (`poserUnePlace`). Un gabarit ne se corrige jamais à la main pour un cas : corriger la règle, puis relire le diff de `programmes-de-reference.json` (`helpers-programmes-de-reference.js --ecrire`). Test : `tests/unit/v2-creation-de-programme.test.js`.

**Le temps en plus, en Force** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-force-le-temps-et-forme.md`) : le temps déclaré au-delà de la table va à des exercices d'assistance, à UN seul endroit, `THCibles.servirLAssistance` (les places : `Generateur.ASSISTANCE`), après les priorités. Jamais une barre, jamais un remplissage par muscle (`programme.volume` reste absent de la fiche Force : ses phrases parlent de muscle). En Forme, une place « qui revient » (`revient`) porte une clé de tronc commun ET un `id` : sans l'`id`, « Je n'en veux pas » ne change qu'une séance.

**La place, l'ordre et ce qui se garde** (24/12/2026, `v2-atelier/specs/deltas/2026-12-24-huit-ecarts-du-programme.md`) : une place va dans la séance la plus courte en MINUTES
(`ctx.dureeDe`), jamais un ajout de plus sur un bas du dos déjà pris (`poserUnePlace`) ; l'ordre se pose une fois, à la fin (`ordonnerLesSeances`) : ne jamais trier ailleurs ; le dernier
gros mouvement de son genre (`Equilibres.classesDe`) ne part jamais pour un autre muscle ; les séries d'une ligne se comptent par `Modele.seriesDeLaLigne`. Test : `tests/unit/v2-huit-ecarts-du-programme.test.js`.

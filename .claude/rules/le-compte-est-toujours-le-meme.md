---
paths:
  - "v2/js/app.js"
  - "tests/unit/v2-compte-toujours-le-meme.test.js"
  - "v2-atelier/specs/deltas/2026-12-29-un-seul-compte-a-la-fois.md"
---

# Le compte est toujours le même

**Une attente se garde** (29/12/2026, `v2-atelier/specs/deltas/2026-12-29-un-seul-compte-a-la-fois.md`) : une fonction d'`app.js` qui attend la base, une photo ou le navigateur, puis écrit un état, ouvre une feuille ou
rappelle la base, prend `var encoreLui = compteDuMoment()` AVANT d'attendre et relit `encoreLui()` APRÈS chaque attente.

- Un écran qui a son propre objet d'état (`etatWidget`, `etatNotifs`, `etatPhotos`, `activite`) compare cet objet (`ici !== etatWidget`) : même garantie, et la lecture la plus récente gagne.
- Une demande qui doit aboutir plus tard se note sur le téléphone avant de partir, avec le compte (`gardesDuCompte`), et ne s'efface qu'une fois la base d'accord. L'écran dit ce qui n'est pas fait.
- Toutes les fenêtres suivent le compte du téléphone (`suivreLaSessionDuTelephone`). Un stockage illisible n'est jamais lu comme « plus de compte ».
- Une fonction qui n'a pas besoin de garde s'inscrit dans `RAISONS`, avec une raison vraie.

Test : `tests/unit/v2-compte-toujours-le-meme.test.js`.

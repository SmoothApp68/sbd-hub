---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "tests/banc/reprise-ecran.js"
  - "tests/unit/v2-reprise-des-figures.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-reprise-des-figures.md"
---

# La reprise d'une figure

**La reprise d'une figure** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-reprise-des-figures.md`) : la colonne `figure` de `Moteur.DOSES_DE_REPRISE` dit ce que la carte propose (le choix de quatre à douze semaines, la marche d'en dessous au-delà) ; UNE fonction d'état, `Moteur.repriseDeLaFigure`, sur des faits (`faits.repriseDeLaFigure`), aucun compteur stocké ; la réponse vit dans `cartes_semaine.reprise_figures` et ne vaut que pour les figures que la carte nommait. La vérité d'une séance est son geste `reprise_figure`, lu par `Seance.repriseDeFigure` seulement, posé à la création (`Plan.figuresAReprendre`), jamais au rendu. Une séance de reprise n'est ni « la dernière fois » (`faits.tenuesDeLExercice`), ni une raison d'ouvrir la marche suivante, ni un changement de routine (`exercicesPourLaRoutine`). Aucune source ne dit comment reprendre une figure : jamais de « Conseillé » sur cette carte, deux boutons de même poids et une note ; « Reprendre ma figure » reste toujours possible. Jamais la souplesse (`Modele.figureQuiSeReprend`), jamais un nom de figure dans la logique. I53 à I55 amendés. La carte des figures se pose sous « Noté… » dès le « Oui » aux charges (une question de la reprise passe sous la note, les autres cartes attendent), et ne nomme que les figures pas encore tenues depuis l'arrêt. Dans `chargerProfil`, ce qui suit la ligne du serveur joue aussi quand un geste qui attendait vient de partir. Tests : `tests/unit/v2-reprise-des-figures.test.js`, banc `tests/banc/reprise-ecran.js`.

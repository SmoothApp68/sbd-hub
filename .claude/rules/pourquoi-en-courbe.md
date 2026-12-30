---
paths:
  - "v2/js/pourquoi.js"
  - "tests/unit/v2-pourquoi-courbe.test.js"
  - "v2-atelier/specs/deltas/2026-12-27-pourquoi-courbe.md"
---

# La feuille « Pourquoi ? »

**UN module écrit les mots, le calcul donne les nombres** (26/12/2026, `v2-atelier/specs/deltas/2026-12-27-pourquoi-courbe.md`) : `THPourquoi.feuille` (`v2/js/pourquoi.js`, pur) dit la question, la raison,
la courbe, la suite et le détail ; `Moteur.lectureDuPourquoi` rejoue le vrai calcul.
- Une raison neuve se choisit sur l'état de la consigne, jamais sur les chiffres affichés, et se joue sur des vies avant d'être gardée : plusieurs phrases plausibles étaient fausses.
- « À N reps, j'essaie X » et « Ensuite » viennent toujours du calcul rejoué. Un état sans raison écrite garde le paragraphe du calcul, sans courbe ni promesse.
- Une explication de plus va dans le détail, comme une question ; elle dit ce qu'elle remplace.
Test : `tests/unit/v2-pourquoi-courbe.test.js`.

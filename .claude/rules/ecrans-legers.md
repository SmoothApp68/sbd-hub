---
paths:
  - "v2/js/rendu.js"
  - "v2/styles.css"
  - "tests/unit/v2-debutant-allege.test.js"
  - "tests/unit/v2-ecrans-legers-quatre.test.js"
  - "tests/unit/v2-ecrans-legers-suite.test.js"
  - "tests/unit/v2-ecrans-legers.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-ecrans-legers-quatre.md"
  - "v2-atelier/specs/deltas/2026-12-26-ecrans-legers-suite.md"
  - "v2-atelier/specs/deltas/2026-12-26-ecrans-legers.md"
  - "v2-atelier/specs/deltas/2026-12-27-debutant-allege.md"
---

# Des écrans légers

(26/12/2026, demande d'Aurélien, `v2-atelier/specs/deltas/2026-12-26-ecrans-legers.md`.) Pour tout écran neuf ou retouché :

1. **Un seul bouton plein visible à la fois.** En séance : « Terminer » du bas, puis celui du haut quand tout est coché (`Seance.toutEstCoche`).
2. Ce qu'on vient faire est dans la moitié haute (sauf la sécurité et la première fois).
3. Une information, une seule fois par écran.
4. **Le coach dit quoi faire ; le calcul est dans « Pourquoi ? ».** Une phrase ne quitte la tête que si la feuille la contient (`calculAuPourquoi`). Ce que le coach a CHANGÉ
   aujourd'hui reste sous les yeux.
5. Un cadre pour une carte, un champ, une feuille, ou plusieurs réponses de même poids. Un geste secondaire est un texte d'au moins 44 px.
6. Rien sous 13 px (hors étiquettes en capitales), et aucune taille nouvelle.
7. **Fermé d'abord.** Un écran montre l'essentiel en lignes ; le détail s'ouvre sous sa ligne, un seul à la fois dans l'éditeur, ou dans sa page quand c'est un groupe de réglages
   (« Mon coach »). Un détail replié dit en une ligne ce qu'il contient ; rien ne disparaît sans qu'on sache où le retrouver.
8. Un ajout dit ce qu'il retire (`placer-un-ajout.md`).

Mon parcours, Profil, éditeur de routine : `v2-atelier/specs/deltas/2026-12-26-ecrans-legers-suite.md`.
Tests : `tests/unit/v2-ecrans-legers.test.js`, `tests/unit/v2-ecrans-legers-suite.test.js`.
Page d'un exercice, « Pourquoi ? », Volume, Statistiques : `v2-atelier/specs/deltas/2026-12-26-ecrans-legers-quatre.md`, `tests/unit/v2-ecrans-legers-quatre.test.js`.
En séance, « Un exercice à la fois » (d'office pour un débutant) et les mots simples : `v2-atelier/specs/deltas/2026-12-27-debutant-allege.md`, `tests/unit/v2-debutant-allege.test.js`. Une carte
neuve sous un exercice dit si elle le retient ouvert (`questionEnAttenteSur`).

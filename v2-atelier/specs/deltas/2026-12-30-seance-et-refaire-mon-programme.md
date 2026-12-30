# La séance plus lisible, et « Refaire mon programme »

Complète : ECRAN-SAISIE-V1.md, ECRAN-PROFIL-V1.md, QUESTIONNAIRE-COACH-V2.md

Validé par Aurélien le 30/12/2026, d'après deux séances d'essai d'une débutante et un audit visuel. Remplace ce qui dit l'inverse.

## En séance

- **Une lettre par type de série, à la place du numéro** : C chauffe, D dégressive, E échec, T test, L plus légère. Une tentative à 0 rep garde ✕. Une série « À l'échec » pas encore faite (reps vides) dit E et « à l'échec », jamais « manquée ». Les
  séries de travail gardent leur numéro. Une seule source : `Rendu.etiquetteDuType` ; le nom complet reste lu par un lecteur d'écran et dans la feuille du type.
- **L'effort est un chiffre seul** (« 2 », jamais « −2 »), sous un titre de colonne « Effort », toujours écrit, même quand la ligne « Jeudi : … »
  remplace les autres titres.
- **« Terminer » d'une première séance** dit ce qui a été trouvé, sur un seul écran.

## Une séance ouverte depuis Programme

Image = voir, nom = choisir. Le nom, souligné, ouvre la fiche de l'exercice ; l'image montre le geste ; le retour rouvre la séance où on l'avait laissée.
L'image et la 3D restent hors de la séance en cours.

## « Refaire mon programme »

C'est la partie programme de l'inscription, déjà remplie : `Questionnaire.ecranTemps` (jours et durée sur un écran), puis les mêmes écrans. L'ancien écran
des jours (« 8b ») n'existe plus. Le sport principal a sa ligne au Profil : il ne s'y redemande pas.

- **Rien n'est écrit avant « Créer ce programme ».** Les réponses attendent dans `reponsesEnAttente`. Tout ce qui construit l'aperçu lit
  `profilDuProgramme()`, jamais `profil` ; `ecrireLesReponsesEnAttente` écrit une fois, à la création. « Garder mon programme actuel » ne change rien.
- **Un choix gardé se dit** : « J'ai gardé ton choix. Presse horizontale, à la place de la presse inclinée », avec « Remettre l'inclinée ». Une machine
  changée se remplace partout dans l'aperçu (`mettrePartout`).
- L'aperçu montre les images ; « Ton programme de départ » est réservé à qui n'a encore rien fait.

## « Mon coach »

Changer « Séances par semaine » ou « Durée d'une séance » s'écrit tout de suite. Si le programme suivi en compte une autre, l'app le dit et propose
« Refaire mon programme » ou « Garder mon programme » (`Profil.semaineChangee`, `Profil.dureeChangee`). Aucune question en séance, sans programme du coach,
pour un nombre que le générateur ne sait pas construire, ou quand le temps ne limite pas le programme.

## Pas dedans

Le poids des exercices à un bras (question ouverte).

Tests : `v2-ma-semaine-changee`, `v2-programme-construit-apercu`, `v2-questionnaire`, `v2-profil-programme-ecran`, `v2-fiche-de-routine`,
`v2-premiere-seance-du-compte` ; banc `retrouver` ([R60] H).

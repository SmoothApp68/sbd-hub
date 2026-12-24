# « C'est mon maximum » dépassé : un remède ne se dit que s'il est vrai

Complète : ECRAN-PROFIL-V1.md (« Refaire mon programme », l'aperçu), delta 2026-12-23-duree-visee-chauffes-comprises.md (« Ce que dit l'aperçu »).

## 1. Le défaut

L'aperçu conseillait toujours « Plus de temps, une séance de plus ou des exercices enchaînés (supersets) ». Reconstruit pour les cinq buts (2 à 6 séances, limite de 30 à 75 min), ce conseil était faux presque à chaque fois : une séance de plus fait rarement tenir la limite, parce que les grands mouvements restent les mêmes ; les supersets encore moins. En Forme et en Calisthénie, le réglage « supersets » n'existe même pas.

## 2. La règle

- Un remède se dit seulement si le programme, **reconstruit avec lui, tient** (même façon de faire que `repereBas` et `reglageSansEffet`).
- Un seul remède, dans cet ordre, d'abord ceux qui gardent la limite :

| Ordre | Remède | Quand |
|---|---|---|
| 1 | des exercices enchaînés (supersets) | la fiche du but porte la question (`supersetsAuProgramme`), pas débutant, pas encore répondu |
| 2 | une séance de plus | 6 séances au plus |
| 3 | la première durée du Profil où tout tient | rien d'autre ne garde la limite |

- Rien ne suffit : la phrase dit la durée et s'arrête là.
- Un « Non » aux supersets est respecté : on ne les propose pas à nouveau.
- La raison dite est celle du raccourci (`Moteur.raccourcirRoutine`, étapes 6 et 7) : il ne touche jamais aux grands mouvements, et n'enlève un exercice que si un autre fait travailler le même muscle.
- Chaque remède dit où il se règle : la durée dans Profil › Mon coach ; le nombre de séances et les supersets dans « Refaire mon programme ».
- Ses propres séances réassemblées (programme déduit de l'historique) : seule la durée se dit, vérifiée en réassemblant les mêmes séances (`dureesAEssayer`).

Le programme lui-même ne change pas.

## 3. Le temps de calcul

Chaque remède essayé construit un programme. Cherchés avant l'affichage, ils figeaient l'aperçu à chaque exercice écarté (jusqu'à plusieurs secondes sur un téléphone lent, relecture R50-1).

- L'aperçu se dessine d'abord, avec la durée vraie. Puis `essayerUnRemede` joue un essai par tour (`remedesAEssayer`, `dureesAEssayer`), pour que le doigt passe entre deux, et complète la phrase sur place : rien d'autre ne se redessine.
- La recherche part seulement quand une séance dépasse, une fois par programme : le même programme redessiné relit le remède trouvé ; un programme changé abandonne la recherche en cours et en lance une autre.

Tests : `tests/unit/v2-remede-du-depassement.test.js`, `v2-duree-visee-chauffes-comprises.test.js`, `v2-programme-construit-apercu.test.js` ; mutations `tests/banc/mutations-remede-du-depassement.json`.

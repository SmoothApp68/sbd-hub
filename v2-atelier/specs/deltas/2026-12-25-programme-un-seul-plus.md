# Programme : un seul « ＋ », et le menu de chaque dossier

Complète : ECRAN-SAISIE-V1.md (« Retrouver mes séances qui reviennent », les programmes à cycles, « Ranger »)

Maquette « Ranger les nouveautés », point 3, validée le 24/12/2026.

- **Le défaut** : « Ranger », « Nouvelle routine », « Retrouver mes séances qui reviennent », « Faire de ce dossier un programme » et « Ajouter une
  activité » étaient des boutons permanents. Cinq gestes rares poussaient les routines vers le bas.
- **Le « ＋ »** en haut à droite (44 px) ouvre « Ajouter ou ranger » : nouvelle routine ; ajouter une activité ; retrouver tes séances qui reviennent
  (si une séance est faite) ; ranger tes routines (à partir de deux). L'appui long range toujours.
- **Le « ⋯ » d'un dossier** porte ce qui change ce dossier : « Faire de ce dossier un programme » (sans cycle, jamais en « Juste un carnet »),
  « Format de la semaine » (le dossier que le coach a construit, la même ligne qu'au Profil, qui la garde), « Renommer le dossier ».
- **Ce qui reste visible** : « Séance libre » en haut, « Le coach relit ce dossier » sous l'en-tête du dossier (ou « ta semaine » sans dossier).
- **Aucune routine** : l'écran garde ses propres boutons, sans « ＋ ». Pendant une séance ou pendant qu'on range : pas de « ＋ ».
- Une seule feuille de gestes (`Rendu.rendreFeuilleDeGestes`) sert « Aujourd'hui », le « ＋ » et le dossier.

Tests : `v2-fiche-de-routine`, `v2-seances-qui-reviennent`, `v2-relecture-rendu` ; bancs `routines-ecran` [46], [R60], [C53].

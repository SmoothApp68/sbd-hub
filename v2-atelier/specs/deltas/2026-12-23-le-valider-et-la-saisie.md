# Le ✓, la suppression et la saisie illisible (23/12/2026)

Complète : ECRAN-SAISIE-V1.md

Revue des écrans, lot 2 (F03, F04, M03 à M05, L01 à L03) et relecture complète (REN1-1, 5 à 7, 9 à 13, REN2-13, MOT2-10, MOD-5).

- **L'anti-rebond du ✓ lit l'heure du doigt** (`event.timeStamp`) et la place : moins de 500 ms après le premier, un toucher sur la même
  case, ou à moins de 24 px sur l'écran, est un rebond. Deux séries validées vite, chacune à sa place, comptent. La ligne ne se recale que
  si elle a bougé de plus de 3 px.
- **« Supprimer la série » a un seul chemin** (`supprimerLaSerie`), qui propose toujours « Annuler ».
- **Un exercice sans série faite part sans question et se rattrape** : « Exercice supprimé · Annuler » le remet à sa place, avec son groupe
  (`Seance.remettreExercices`) ; si la liste a bougé entre-temps, rien n'est deviné.
- **Une saisie illisible se dit sous sa ligne** (`faits.refusDeSaisie` : « « 82,,5 » n'est pas un nombre. »), et la série ne se valide pas
  avec le chiffre gris du coach. Même règle pour des reps négatives ou décimales, une charge négative, et « Ta charge habituelle ? ».
- **Le titre d'une feuille de série est son numéro à l'écran** (`Rendu.titreDeSerie`) : « Série 1 » après deux chauffes, « Série A2 » en
  superset ; une chauffe dit « Échauffement ». Les boutons du numéro et de l'effort ont un nom pour un lecteur d'écran.
- **Séance sans exercice** : le « Terminer » du bas se cache, « Ajouter un exercice » est l'action principale. Feuille de fin sans série
  validée : « Continuer la séance » d'abord, « Abandonner » ensuite (l'ordre de 137 s'inverse : abandonner n'est jamais l'action conseillée).
- **Une note écrite pendant que les routines se lisent** est gardée comme personnelle (`note_tapee`).
- **L'éditeur de routine** : « ⋯ » sur la ligne du nom comme en séance (une rangée vide le portait et la ligne du dessous le recouvrait) ;
  repos, zone, note et nom à 44 px (ECR-08).

Tests : `v2-gestes-de-seance.test.js` et ceux des bacs concernés.

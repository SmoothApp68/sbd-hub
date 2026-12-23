# La fiche d'une routine, et Programme pendant une séance (23/12/2026)

Complète : ECRAN-SAISIE-V1.md §7 nonies · MOTEUR-PROGRESSION-V2.md §9.18

Demande d'Aurélien, maquette validée le 23/12/2026. Avant : pendant une séance, l'onglet Programme rouvrait toujours la séance, et la routine
de base ne se voyait nulle part. Hors séance, toucher une routine ouvrait l'éditeur.

- **Toucher une routine ouvre sa fiche, en lecture** : ses exercices, leurs séries, le repos, la dernière fois. De là : « Démarrer »,
  « Modifier », « J'ai peu de temps » (sous les mêmes conditions qu'avant), ou fermer. « Démarrer » reste aussi sur la carte. La carte dit les
  noms des exercices (deux lignes au plus).
- **En séance, la même fiche** s'ouvre en touchant le nom de la séance, en haut, ou par « Voir la routine » dans son « ⋯ ». Elle montre ce qui
  était prévu, dans l'ordre prévu, et l'avancement. Ce qui a changé aujourd'hui se dit en bleu, comme un fait : « Aujourd'hui : 3 séries au lieu
  de 4 », « … à la place », « … prend la suite », « Retiré aujourd'hui », « En plus aujourd'hui ». Aucun bouton : rien ne s'écrit. Une séance vide
  ou une séance passée en modification n'a pas de fiche.
- **Une seule lecture** : `Seance.routineEtSeance`, qui apparie les exercices et les lignes par la même fonction que la question de fin
  (`lignesDesExercices`) et suit les gestes notés.
- **« Telle que prévue »** : la séance garde une copie de la routine de son départ (`seance.routine_depart`), sur le téléphone seulement, aucune
  colonne. Une séance reprise sur un autre appareil n'a pas cette copie : la fiche montre la routine d'aujourd'hui et ne dit pas « telle que prévue ».
- **La séance a son adresse**, `/en-cours` (`Routeur.EN_COURS`), et UNE porte, `ouvrirLaSeance`. L'onglet allumé reste Programme.
- **Programme se consulte pendant une séance** : les routines et leur fiche sans bouton, et en tête la ligne de la séance, « Reprendre › ». Ni
  « Démarrer », ni carte du coach, ni appui long.
- **L'app rouverte ou rechargée sur Programme retombe dans la séance**, comme avant. `/en-cours` sans séance mène à Programme.

Tests : `tests/unit/v2-fiche-de-routine.test.js`, section « séance en salle » du banc de séance, `tests/banc/routines-ecran.js`.

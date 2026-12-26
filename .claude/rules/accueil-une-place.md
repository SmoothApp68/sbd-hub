# L'accueil : une place, une liste de cartes

Sous la séance du jour, UNE carte à la fois. L'ordre est dans `v2/js/accueil.js` (`CARTES`), nulle part ailleurs ; ce que dit chaque carte est dans `cartesDeLAccueil` (`app.js`). Le tableau suit l'ordre du code, un test compare les deux (`v2-accueil-une-place`).

- **Une carte neuve** dit laquelle elle remplace, ou derrière laquelle elle passe et pourquoi. Sinon elle n'entre pas.
- `seance` : la réponse décide de la séance qui vient. Elle passe devant, même sous « Noté… Annuler ». `attente` : elle peut attendre.
- « Noté… Annuler » tient la place des cartes `attente` jusqu'à la prochaine ouverture. Une carte qui se ferme sans note pose `placeRepondue`, avec le même effet.
- Lire une carte peut la noter « vue » (le niveau, les points) : on ne lit jamais une carte qu'on ne montre pas.
- Ce qui aide à lire la séance du jour vit DANS « Prochaine séance » : ce n'est pas une carte.

| Rang | Clé | Famille | Carte | Qui et quand | Après la réponse |
|---|---|---|---|---|---|
| 1 | `reprise` | seance | On repart en douceur ? | retour de coupure, une charge à alléger | note |
| 2 | `figures` | seance | Les figures à reprendre | même coupure, après « Oui », ou sans charge à alléger | note |
| 3 | `niveau` | attente | Nouveau niveau | il vient de monter ; se ferme aussi au départ d'une séance | place vide |
| 4 | `bilan` | attente | Ton bilan est prêt | 7 jours, l'année avant le mois | place vide |
| 5 | `questions` | attente | Questions ajoutées après coup | 3 séances faites, la réponse manque | note |
| 6 | `programme_inscription` | attente | Finir le programme de l'inscription | aucun programme actif | note, ou l'écran s'ouvre |
| 7 | `programme_propose` | attente | En faire un programme ? | 3 séances proposées, aucun programme en cours | place vide, jamais reposée |
| 8 | `dossier` | attente | Lequel de tes programmes ? | les deux dernières séances sont dans un autre dossier | note |
| 9 | `point` | attente | Le point des 8 semaines | un changement à proposer, 3 jours | note, ou l'écran s'ouvre |
| 10 | `priorite_attendue` | attente | Ma priorité, comme promis | un choix gardé pendant une sèche ou une séance ; devant les tractions, parce que la personne l'a demandé | l'écran s'ouvre, ou place rendue |
| 11 | `priorite` | attente | Ma priorité, les tractions | une traction réussie en séance | note, ou l'écran s'ouvre |
| 12 | `priorite_descentes` | attente | Des descentes lentes | un essai raté | note, ou l'écran s'ouvre |
| 13 | `priorite_suite` | attente | Ma figure, l'étape suivante | l'étape en cours est tenue deux séances de suite ; devant le point, qui se lit après | l'écran s'ouvre, ou place rendue jusqu'à l'étape d'après |
| 14 | `priorite_point` | attente | Le point de ma priorité | 8 semaines, 3 jours | note, ou l'écran s'ouvre |
| 15 | `piste` | attente | Où ça lâche ? | la barre stagne, une fois par exercice | note |
| 16 | `equilibres` | attente | Les équilibres de la semaine | un écart tenu ; jamais le jour d'une autre réponse | note |

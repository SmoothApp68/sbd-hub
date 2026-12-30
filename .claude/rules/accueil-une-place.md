---
paths:
  - "v2/js/accueil.js"
  - "v2/js/equilibres.js"
  - "tests/unit/v2-accueil-une-place.test.js"
---

# L'accueil : une place, une liste de cartes

Sous la séance du jour, UNE carte à la fois. L'ordre est dans `v2/js/accueil.js` (`CARTES`), nulle part ailleurs ; ce que dit chaque carte est dans `cartesDeLAccueil` (`app.js`). Le tableau suit l'ordre du code, un test compare les deux (`v2-accueil-une-place`).

- **Une carte neuve** dit laquelle elle remplace, ou derrière laquelle elle passe et pourquoi. Sinon elle n'entre pas.
- `seance` : la réponse décide de la séance qui vient. Elle passe devant, même sous « Noté… Annuler », et ne compte pas dans la carte du jour. `attente` : elle peut attendre.
- `echeance` : elle n'a de sens qu'avant une date proche (six jours au plus). Elle passe après la séance, devant les cartes `attente`, même sous une note, et ne prend pas la carte du jour :
  qui revient après une coupure répond d'abord à la reprise. N'en ajouter une que pour une vraie date.
- **Une carte `attente` par jour.** Celle qui se montre est la carte du jour. Répondue, la place reste vide jusqu'au lendemain ; « Annuler » la rend. Elle se choisit quand tout est lu (`accueilPret`).
- **Ignorée trois jours, elle laisse la place une semaine**, puis revient. Un autre sujet (`id` : un autre exercice, un autre bilan) repart de zéro. Les deux points ne reviennent pas : Programme les garde.
- Une seule mémoire de tout cela, sur l'appareil (`THAccueil.montree`). Pas d'autre compte de jours ni de drapeau « déjà répondu ».
- « Noté… Annuler » tient la place des cartes `attente`, et tombe au changement de jour.
- La suite d'une carte (« Où ça lâche ? » répondu, l'exercice à essayer) se pose tout de suite sous sa note : le geste passe la clé de la carte à `noterLaReponse` (`suite`). Même décision, même `id` : elle reste la carte du jour, app rouverte comprise, et ses jours repartent de zéro (répondre n'est pas ignorer). Jamais une autre question.
- Lire une carte peut la noter « vue » (le niveau) : on ne lit jamais une carte qu'on ne montre pas.
- Ce qui aide à lire la séance du jour vit DANS « Prochaine séance » : ce n'est pas une carte.

| Rang | Clé | Famille | Carte | Qui et quand | Après la réponse |
|---|---|---|---|---|---|
| 1 | `reprise` | seance | On repart en douceur ? | retour de coupure, une charge à alléger | note |
| 2 | `figures` | seance | Les figures à reprendre | même coupure, après « Oui », ou sans charge à alléger | note |
| 3 | `dossier` | seance | Lequel de tes programmes ? | les deux dernières séances sont dans un autre dossier | note |
| 4 | `film` | echeance | Mon film arrive : importer, puis être prévenu | du 26 au 31 décembre, tant qu'il n'a ni importé, ni dit « Non » ; après l'import, une fois, « Me prévenir » | l'import s'ouvre, ou note |
| 5 | `niveau` | attente | Nouveau niveau | il vient de monter ; se ferme aussi au départ d'une séance | place vide |
| 6 | `bilan` | attente | Ton bilan est prêt | 7 jours, l'année avant le mois | place vide |
| 7 | `questions` | attente | Questions ajoutées après coup | 3 séances faites, la réponse manque | note |
| 8 | `programme` | attente | Un programme à construire | celui de l'inscription resté en route ; sinon 3 séances proposées depuis le dernier « Plus tard », aucun programme en cours | note, ou l'écran s'ouvre |
| 9 | `point` | attente | Le point des 8 semaines | un changement à proposer | note, ou l'écran s'ouvre |
| 10 | `priorite_attendue` | attente | Ma priorité, comme promis | un choix gardé pendant une sèche ou une séance ; devant les tractions, parce que la personne l'a demandé | l'écran s'ouvre, ou place rendue |
| 11 | `priorite` | attente | Ma priorité, les tractions | une traction réussie en séance | note, ou l'écran s'ouvre |
| 12 | `priorite_descentes` | attente | Des descentes lentes | un essai raté | note, ou l'écran s'ouvre |
| 13 | `priorite_suite` | attente | Ma figure, l'étape suivante | l'étape en cours est tenue sur deux séances ; devant le point, qui se lit après | l'écran s'ouvre, ou place rendue jusqu'à l'étape d'après |
| 14 | `priorite_point` | attente | Le point de ma priorité | 8 semaines | note, ou l'écran s'ouvre |
| 15 | `piste` | attente | Où ça lâche ? | la barre stagne, une fois par exercice ; puis le retour de l'essai | note, puis l'exercice à essayer dessous |
| 16 | `equilibres` | attente | Les équilibres de la semaine | un écart tenu | note |

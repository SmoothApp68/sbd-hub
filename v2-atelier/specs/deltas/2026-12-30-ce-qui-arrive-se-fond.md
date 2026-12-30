# Ce qui arrive d'ailleurs se fond avec ce qui est ici

Complète : ECRAN-SAISIE-V1.md

Deux appareils, un réseau lent, l'app fermée au mauvais moment : une lecture ou une réponse ancienne ne remplace jamais ce que la personne a fait.

- **« Modifier » relit la séance** dans le cache au moment où il s'ouvre (`modifierSeance`), jamais les blocs de l'écran : ce qui est « connu » de
  l'appareil et ce qui est dans la séance sortent de la même lecture.
- **Une séance ouverte ici garde sa place** : la séance d'un autre appareil qui finit de se lire ne la remplace pas (`reprendreDistante`).
- **Un refus ne vaut que pour la version envoyée** (`Attente.apresEchec`), comme un succès (`retirer`). L'entrée corrigée entre-temps part au tour suivant.
- **Le cache dit à qui il est dans la même transaction** que l'échange des comptes (`Cache.changerDeCompte`).
- **L'historique s'ouvre avec ce qui attend** dans la file (`Attente.historiqueAvecLaFile`) : séances finies, corrigées, supprimées, et leurs séries.
- **Une création de routine renvoyée se lit d'abord** (`dejaEnvoyee`) : si elle était arrivée, elle se fond avec ce qu'un autre appareil y a mis.
- **Un « oui » sur une séance dit d'où il part** (`depart` : les exercices sur lesquels la proposition a été calculée). La routine a changé pendant que
  la feuille était ouverte : le changement se fond avec elle, à l'écran comme en base (`poserRoutineVoulue`, `Routines.fusionnerDepuis`), et « Annuler »
  rend la routine d'aujourd'hui sans ce changement. Une carte neuve qui propose des séances passe son `avant`.

Tests : `tests/unit/v2-deux-appareils.test.js`, `v2-file-par-compte`, banc `tests/banc/deux-appareils.js`.

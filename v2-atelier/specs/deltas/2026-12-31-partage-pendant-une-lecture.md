# Un fichier partagé pendant que l'app lit les précédents n'est plus effacé

Complète : ECRAN-SAISIE-V1.md, deltas/2026-12-27-partager-app-ouverte.md

**Vu** le 31/12/2026 : le banc du partage, rouge une fois sur GitHub (PR 1465), jamais en local. La fenêtre neuve disait « Je n'ai pas reçu ton fichier » alors que le cache en gardait un, l'ancien.

**La cause la plus probable**, reproduite par un test, pas à l'écran. `THFichierRecu.lire` note l'heure, puis liste les fichiers rangés. Un fichier que le service worker range entre les deux a un âge négatif : il était pris pour périmé, et effacé.
Il suffit que l'autre fenêtre lise à ce moment-là. L'export partagé était perdu.

**La règle.** Périmé veut dire à un jour ou plus de la lecture, avant ou après (une horloge reculée ne garde pas un fichier sans fin). Quelques millisecondes d'avance ne périment rien.

Test : `tests/unit/v2-fichier-recu.test.js`. Mutation : `tests/banc/mutations-partage-pendant-une-lecture.json`.

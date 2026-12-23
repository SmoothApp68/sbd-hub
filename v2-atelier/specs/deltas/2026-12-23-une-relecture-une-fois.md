# Une relecture se calcule une seule fois

Complète : MOTEUR-PROGRESSION-V2.md §9.1.2 (la consigne reçue, `BORD_PROFONDEUR`) ; suite de `2026-12-23-seance-jugee-sur-la-demande.md`.

**Défaut** (vies simulées 1048 et 20273, en ligne depuis le 23/12 à 18 h 16) : valider une série prenait 1 à 2 secondes sur un ordinateur chez qui note souvent « 0 en réserve ».

**Cause.** Juger la dernière séance, c'est recalculer la consigne qu'elle avait reçue, qui juge la séance d'avant, sur dix séances. Depuis `consigneAffichee`, chaque niveau la demandait deux fois
(le calcul ordinaire et le calcul prudent) quand la séance d'avant finissait à 0 : le travail doublait à chaque séance remontée.

**Correction.** `consigneDeLaSeance` garde ses relectures le temps d'UN calcul (la `consignePour` la plus haute). La clé contient tout ce dont le résultat dépend : les séances elles-mêmes, les options,
l'instant, prudent ou non ; `avecDebutant` (un autre profil) repart d'une mémoire vide. Rien n'est gardé entre deux calculs. Aucune règle, aucune phrase, aucune profondeur ne change.

| Une consigne, processeur ralenti 4 fois | avant | après |
|---|---|---|
| 30 séances finies à 0 | 1,8 s | 0,05 s |
| 60 séances finies à 0 | 4,0 s | 0,09 s |
| 300 séances finies à 0 | 20,5 s | 0,6 s |
| 300 séances avec 2 en réserve | 0,8 s | 0,5 s |

9 800 consignes de personnes simulées qui suivent le coach, et 3 000 historiques tirés au hasard : consignes, phrases et compteurs identiques, caractère pour caractère.

Test : `tests/unit/v2-relecture-lineaire.test.js` (compte les séries lues, pas des millisecondes) ; mutations : `tests/banc/mutations-relecture.json`.

# Le profil avant l'historique, et une séance qui ne fige plus

Complète : MOTEUR-PROGRESSION-V2.md · ECRAN-SAISIE-V1.md

## Les deux défauts

1. **Une séance commencée sans savoir pour qui.** Sur un téléphone sans copie du profil (téléphone neuf, première connexion), l'app lisait tout l'historique, puis seulement le profil. Une séance démarrée
   entre les deux prenait des consignes sans but ni niveau ; le profil arrivé, elles se refaisaient toutes pendant un toucher (le téléphone figeait), et les charges demandées pouvaient changer en pleine
   séance. « On repart en douceur ? » ne se posait pas.
2. **La dernière série d'un exercice rejugeait tout l'historique.** Le moteur garde les verdicts des anciennes séances (`memoJugements`), mais six suites seulement. Une séance de six exercices en demande
   quatorze : celle du premier exercice était déjà sortie quand on en avait besoin.

## La règle

- `lirePremierProfil` (`app.js`) lit la ligne à l'ouverture, à côté de la vérification de la séance en cours, avant l'historique. **Rien ne l'attend** : réseau coupé, lent ou muet, l'app s'ouvre et une
  séance démarre comme avant.
- Elle ne fait que remplir ce que le coach lit. Une copie déjà là, un geste en attente ou posé entre-temps, un autre compte : elle ne touche à rien. `chargerProfil` reste seul à créer la ligne, à ouvrir le
  questionnaire et à évaluer le niveau (il lui faut l'historique).
- Une suite de verdicts qui en prolonge une autre prend sa place (`garderLesJugements`) : la mémoire grandit avec le nombre d'exercices, plus avec le nombre de séries validées. Quand il n'y a plus de place,
  la plus longtemps inutilisée sort.
- Quarante suites : une séance de six exercices en garde quatorze (un peu plus de deux par exercice), donc de la place pour environ dix-sept exercices. Au-delà, rien n'est faux : un exercice oublié se
  recalcule. La clé reste le contenu entier de ce que le verdict lit ; garder davantage ne peut pas changer une réponse.

## Mesuré (banc, 627 séances, processeur ralenti 4 fois, pas un vrai téléphone)

| | Avant | Après |
|---|---|---|
| Première série, téléphone neuf | 2,9 à 3,6 s | 0,8 à 0,9 s |
| « On repart en douceur ? », téléphone neuf | jamais posée | posée une fois |
| Démarrer (profil déjà là) | 3,0 à 3,2 s | 1,7 à 1,9 s |
| Dernière série d'un exercice (profil déjà là) | 2,4 s | 1,4 s |

Place prise : 2,1 millions de caractères avec 627 séances. 4 644 consignes comparées avec et sans mémoire, sur des histoires tirées au hasard, anciennes séances corrigées comprises : aucune différence.

## Ce qui reste

Si le profil n'arrive qu'après le départ (réseau très lent, téléphone neuf), les consignes se refont encore à son arrivée, comme avant.

Tests : `v2-profil-avant-l-historique`, `v2-reentree`, `v2-seance-jugee`. Mutations : `mutations-profil-avant-l-historique.json`.

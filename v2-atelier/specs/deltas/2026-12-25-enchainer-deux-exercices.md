# Enchaîner deux exercices : les muscles opposés d'abord, puis deux petits exercices sans rapport

Complète : MOTEUR-PROGRESSION-V2.md (§9.18 étape 4, delta du 23/12/2026 « enchaîner des exercices ») et QUESTIONNAIRE-COACH-V2.md (§5 quater.4 bis, V7 à V12).

Décidé le 25/12/2026 : Aurélien a délégué le choix de la règle (17 h 39), après une recherche (coachs, études), un contradicteur et un tour de table architecte et testeur.

## Ce qui n'allait pas

- Un programme neuf, sans réponse à « Enchaîner des exercices ? », ne cherchait pas les muscles opposés : le raccourci groupait les deux premiers petits exercices voisins. Sur 48 programmes d'adultes
  au temps limité, 4 paires d'opposés et 34 autres.
- Un « Oui » s'arrêtait aux opposés : s'il manquait encore du temps, des séries partaient alors que deux petits exercices pouvaient s'enchaîner.
- Un débutant qui avait dit « Non » recevait des paires (la lecture rendait « pas répondu »), et une personne de 65 ans et plus en recevait sans l'avoir demandé.
- « Les séparer » n'existait qu'après un « Oui » ; les paires posées par le raccourci ne se disaient nulle part.

## La règle

| Ordre | Ce que le coach enchaîne de lui-même | Quand |
|---|---|---|
| 1 | deux muscles opposés : tirage et poussée, biceps et triceps, quadriceps et ischio-jambiers | « Oui » : toujours ; pas répondu : la séance dépasse la limite de temps |
| 2 | deux petits exercices voisins qui ne se gênent pas | la séance dépasse encore |
| jamais | le même muscle principal, la même prise (avant-bras) ou le même gainage (abdominaux, bas du dos) dans un petit exercice ; une barre lourde ; le premier exercice et le premier gros mouvement ; un exercice qui charge le bas du dos ; un mouvement mis en avant (tractions, une des quatre barres) | |

- **Même muscle deux fois** : la personne peut le faire à la main (« Grouper en superset… »), le coach ne le met jamais : pas plus de muscle, et moins de charge soulevée au total (Zhang 2025, 2 études ; Hermann 2026, 41 personnes).
- **Muscles opposés** : même muscle et même force, séance de 44 min au lieu de 69 (Burke 2025, 43 personnes entraînées, prépublication). **Sans rapport** : peu d'études, donc en second.
- **Le droit d'enchaîner a une seule lecture**, `Profil.supersetsPourConstruire(profil)` : `{ choix, refus }`. `choix` vaut `non` pour « Non » (tous les buts), pour un débutant (la question ne lui est pas posée) et à
  65 ans et plus sans « Oui » (aucune étude lue à cet âge ; `THReco` ne conseille plus « Oui » non plus). Lue par le programme, « J'ai peu de temps » et la carte des séances écourtées.
- **Deux exercices moyens** (haltères, machine, poulie) s'enchaînent aussi sans réponse quand le temps manque : c'est le cas que les études ont mesuré, et c'est là que le temps se gagne (mesure plus bas). Ceci remplace le choix du
  23/12/2026 qui les réservait à « Oui ». Jamais avant le premier gros mouvement.
- **Un exercice en priorité** : un mouvement (tractions, barre) se fait seul ; un muscle en priorité s'enchaîne avec son opposé.
- **« Les séparer »** vaut pour toute paire du coach. Avec un « Oui », la séparation s'écrit au profil. Sans réponse, elle vaut pour ce programme : la base refuse une séparation sans choix
  (`profiles_supersets_ok`), la garder demanderait une migration.
- **Un exercice resté seul dans son groupe** (son partenaire parti ou déplacé par la suite de la construction) redevient une série classique.
- **« Des exercices enchaînés » n'est plus un remède** à une séance trop longue (remplace la ligne 1 du delta du 24/12/2026 « remède du dépassement ») : quand le temps manque, toutes les paires permises sont déjà posées.

Ne changent pas : les paires que la personne fait déjà (dans ses routines ou ses habitudes), les supersets de la calisthénie, la séance en cours, la décharge, le compte des séries, le repos après le tour.

## Dans le code

- `Construction.enchainerPuisRaccourcir` : la seule chaîne des paires puis de la coupe, pour un programme neuf et pour celui d'un historique.
- `Generateur.opposes`, `separationsDesPaires` (raison `priorite`), `pairesDuCoach` (les paires lues sur les séances finies, quelle que soit leur origine), `accorderAuxSeparations` (séparer, remettre).
- `Moteur.seGenent` et l'étape 4 de `raccourcirRoutine` : opposés, puis temps gagné, puis moins de muscles partagés.
- Invariant : V13, un mouvement en priorité n'est dans aucune paire du coach.

## Mesure

432 programmes reconstruits comme l'aperçu (4 buts, 2 à 5 séances, 45, 60 et 75 min, adulte, débutant, 65 ans et plus, les trois réponses), « C'est mon maximum ».

| 48 programmes chacun | Paires d'opposés | Autres paires | Séries par semaine | Minutes par séance |
|---|---|---|---|---|
| Adulte, pas répondu | 4 puis 29 | 34 puis 27 | 50,6 puis 51,1 | 54,3 puis 54,3 |
| Adulte, « Oui » | 30 puis 37 | 0 puis 24 | 50,7 puis 51,1 | 54,2 puis 54,0 |
| 65 ans et plus, pas répondu | 2 puis 0 | 36 puis 0 | 50,3 puis 49,8 | 55,3 puis 55,4 |
| Débutant, « Non » | 0 puis 0 | 10 puis 0 | 43,0 puis 42,9 | 47,4 puis 47,5 |

Sans les deux exercices moyens, un adulte qui n'a pas répondu ne gagne aucune série. Avec eux, 11 programmes sur 48 en gardent plus, aucun n'en perd.

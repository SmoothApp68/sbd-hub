# « À fond » ne retient la rep de plus qu'une séance

Complète : MOTEUR-PROGRESSION-V2.md (§17.4, les quatre plafonds ; §9.26, la règle 169). Fil « Coacher en temps réel, série après série », 27/12/2026.

## Le défaut

Le plafond 3 du §17.4 garde les reps faites quand une série est notée « à fond » (0 en réserve). La règle 169 (« jamais bloqué ») le levait au haut de la zone seulement. Au milieu de la zone, il se renouvelait donc sans fin : presse, 50 kg × 9 notées « à fond » pendant sept séances, sept fois « 50 kg × 9 ».
Un débutant se croit à fond avec 4 ou 5 reps en réserve (Steele 2017) : c'est lui qui restait bloqué, avec des séries trop faciles.

## La règle

UNE fonction, `gardeAFond(seances, avant, o)`, lue par `consigneApresAFond` et par la relecture de la consigne affichée :

| Qui | La garde |
|---|---|
| Débutant (moins de 65 ans, hors « Me ménager ») | aucune : ses reps faites décident, comme pour les autres gardes de l'effort (180) |
| 65 ans et plus, « Me ménager », population protégée hors débutant | inchangée |
| Tous les autres | UNE séance : une série à fond à la même charge la fois d'avant, et la rep de plus revient |

Seul le plafond 3 (« pas plus de reps que faites ») se lève ; le test, la charge et l'étirement gardent les leurs. Vaut partout dans la zone : la règle 169 au haut de la zone en est un cas.

## Ce que ça change ailleurs

- Débutant en Force : 67,5 kg × 4, 4, 4 redemande 5. Deux séances à 4 sont deux ratés, donc le recul d'environ 5 % (décision du 17/12). Avant, l'écran descendait à 4 et ne comptait rien.
- Aucune annonce de fin de séance n'est démentie par la consigne suivante (`v2-annonces-campagne`).

## Ce qui a été mesuré

Six débutants inventés, trois façons de noter, à partir de la 11e séance : séries à 4 reps ou plus en réserve, 36 → 30 sur 100 (note juste), 81 → 72 (se croit à fond avec 4 à 5 reps en réserve), 30 → 29 (note trop haut). Séries ratées de 3 reps ou plus : 2 → 3, 0 → 0, 3 → 4 sur 100. Une simulation ne prouve pas un gain de force : elle montre que la consigne ne gèle plus.

Tests : `tests/unit/v2-a-fond-une-seance.test.js`.

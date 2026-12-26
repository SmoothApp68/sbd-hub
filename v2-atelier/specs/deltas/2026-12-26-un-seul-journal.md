# Un seul journal des séances changées (26/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md.

Rangement, à résultat égal. Demandé par Aurélien le 26/12 : « on empile pas des correctifs ».

## La règle
Tout « oui » qui change des séances s'écrit dans le journal ; « Arrêter » le rend ; ce qui a été changé après, par une autre priorité ou par la personne, reste à sa nouvelle place. Une seule fonction le fait, pour tous.

## La cause
Le calcul du retour était déjà unique. Ce qui s'écrivait plusieurs fois, c'était l'assemblage : chaque geste (oui, arrêt des tractions, muscles, sport) collait les changements des autres bout à bout, puis recoupait le résultat. Oublier un propriétaire à un seul endroit perdait des séries, et chaque propriétaire de plus obligeait à relire tous les autres.

## Ce qui change
- `v2/js/journal-seances.js` : lire, poser, arrêter, le rang du prochain « oui », sortir une séance réécrite, et le calcul (déménagé de `priorite.js` sans y toucher). Un registre dit où chacun écrit.
- `Priorite.muscles` reçoit et rend les réponses entières. Les « Pas maintenant » s'y gardent aussi.
- Un journal compte dès qu'il est écrit, même quand la personne a retiré à la main l'exercice qu'il avait posé : avant, un geste le comptait et l'autre non. Seul effet : le numéro d'ordre du « oui » suivant peut être plus grand.

## Ce qui ne bouge pas
Où c'est enregistré : `ta_priorite`, `ta_priorite_muscles`, `autre_sport` dans `profiles.cartes_semaine`. Aucune conversion, aucune migration : un téléphone resté sur l'ancienne version les lit et les écrit encore.

## Preuve
Ancien et nouveau code d'`app.js` sur les mêmes 6 000 suites de 9 gestes tirées au hasard (oui, arrêt, muscles, sport, séance réécrite, retouche à la main) : mêmes séances, mêmes réponses, mêmes feuilles. Un seul écart, le numéro d'ordre dit plus haut, sans effet sur les séances.

## Un défaut corrigé en passant
La page du sport disait « Séries de jambes par semaine 19 → 19 » quand seules les reps avaient baissé : la ligne ne se dit plus que si le nombre change.

## Limite connue
Au « oui », `reporter` écrit les trois cartes telles qu'elles étaient à l'ouverture de la feuille, avec le changement. Une réponse sur les tractions arrivée d'un autre appareil pendant que la feuille est ouverte serait remplacée.

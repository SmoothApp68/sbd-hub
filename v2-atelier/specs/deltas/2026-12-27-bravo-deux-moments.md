# « Bravo », à deux moments

Complète : VOIX-DU-COACH-V1.md

Touche aussi MOTEUR-PROGRESSION-V2 §9.25 (l'objectif) et ECRAN-SAISIE-V1 §7 septies.4 bis (le récap). Décision d'Aurélien du 27/12/2026 (carte : « Quand l'objectif que tu as choisi est atteint, et ta première
fois sur un exercice au poids du corps. Rien d'autre ne change. »). Règle permanente : `.claude/rules/bravo.md`.

## Ce qui se dit

| Moment | Où | La phrase |
|---|---|---|
| l'objectif choisi est atteint dans cette séance | l'écran de fin et le récap, sur la ligne de la série | « Ton objectif est atteint. Bravo. », puis la phrase de la médaille |
| le même, le jour même | la carte de la page de l'exercice | « Atteint le 27 décembre. Tu partais de 85 kg × 5. Bravo. » ; dès le lendemain, sans le mot |
| une version plus dure au poids du corps, jamais faite | l'écran de fin et le récap | « Première fois : Tractions. Bravo. », puis « Avant : Tractions (Élastique), le 3 oct. » |

Le récap ne disait pas qu'un objectif venait d'être atteint : il fallait ouvrir la page de l'exercice pour l'apprendre. Un coach le dit à la fin de la séance.

La phrase félicitée est en clair, sur sa propre ligne sous le titre ; le reste garde le gris de la médaille.

## Quand la première fois compte

`Modele.premiereFoisQuiCompte` : le record « première fois » existe déjà (`recordsBattus`, type `marche`) ; il se félicite si la personne est MONTÉE sur l'échelle, c'est-à-dire si une version plus facile a été faite à
une autre séance, et aucune aussi dure ; et si c'est le mouvement qui donne son nom à l'échelle (la vraie traction, le vrai dip, la vraie pompe) ou une figure (`nature` habileté). 36 exercices du catalogue y ont
droit (relevé du 27/12/2026). Donc jamais :

- une version de départ, ou une figure sans échelle : on ne sait pas si elle résistait (quelqu'un qui fait des tractions depuis dix ans arrive dans l'app) ;
- la même chose avec une autre prise ou les pieds surélevés (Pompes Prise Serrée, Squat Bulgare) : une réussite facile, que les coachs lus déconseillent de féliciter ;
- une charge ajoutée ou une aide (Tractions Lestées, Pistol Squat à l'haltère, machine assistée, élastique noté sur la série) ;
- une descente seule (négatives) : on peut toujours descendre ;
- un étirement : il n'a pas de record.

## Ce qui ne le dit pas

Le partage, le récap d'un groupe, le film, les bilans : le mot est un champ à part (`bravo`) que seul l'écran de fin et le récap lisent. « Juste un carnet » : rien. Une série importée (sans validation) : rien. Une série
corrigée ou annulée : le mot part avec le fait, tout se relit à l'affichage. Une fois par récap au plus ; deux objectifs atteints le même jour, chaque page d'exercice garde le sien.

## D'où ça vient

Pratique de coachs : féliciter rarement, à une vraie étape ou quand ce qui résistait passe enfin, le fait avant le mot. Science : un retour positif donne un peu plus envie de continuer (laboratoire, *probable*) ;
féliciter une réussite facile peut se retourner (*incertain*). Aucune étude trouvée sur une application de musculation. Fiche : `/mnt/project-files/recherche/metier-coach/bloc30/00-FELICITER.md`.

Tests : `tests/unit/v2-bravo.test.js` ; mutations `tests/banc/mutations-bravo.json`.

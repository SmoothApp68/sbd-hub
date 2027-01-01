# Le coach fait une prévision, pas un pari ; trois petits défauts (31/12/2026)

Complète : VOIX-DU-COACH-V1.md · MOTEUR-PROGRESSION-V2.md §9.47 · ECRAN-PROFIL-V1.md · ECRAN-SAISIE-V1.md

## 1. « Pari » devient « prévision »

Choix d'Aurélien le 31/12/2026, après un tour de table. Un pari dit la chance et l'argent ; une prévision dit ce que le coach fait vraiment : il annonce, puis il vérifie. « Cible » est déjà ce que la
personne vise. Le mot « pari » ne s'affiche plus nulle part ; une prévision est « atteinte » ou « pas atteinte », jamais « tenue ». **Partout où une spec plus ancienne cite une phrase de la colonne de
gauche, c'est celle de droite qui vaut.**

| Avant | Maintenant |
|---|---|
| Le pari du coach : fin avril. | Prévision du coach : fin avril. |
| On verra s'il tombe juste. | On verra si elle tombe juste. |
| Le coach misait sur fin avril. Pas encore atteint. | Le coach prévoyait fin avril. Pas encore atteint. |
| Parier sur fin mars (bouton) | Noter la prévision : fin mars |
| Mon premier pari : 60 kg × 9. | Ma première prévision : 60 kg × 9. |
| Je parie sur 155 kg. | Je prévois 155 kg. |
| Ton pari n'a pas tenu 2 séances de suite. | Ma prévision n'a pas été atteinte 2 séances de suite. |
| Sur 10 paris vérifiés, le coach en a tenu 9. | Sur 10 prévisions vérifiées, 9 atteintes. |
| Le coach avait fait 6 paris sur ce bloc : 5 ont tenu. | Le coach avait fait 6 prévisions sur ce bloc : 5 atteintes. |
| Les derniers paris · Tenu · Pas tenu | Les dernières prévisions · Atteinte · Pas atteinte |
| Le coach l'avait annoncé : 100 kg × 3, tenu. (image partagée) | Le coach l'avait prévu : 100 kg × 3, c'est fait. |

Le bouton ne dit pas « Viser » : la date est celle du coach, jamais celle de la personne (delta du 26/12/2026, après l'objectif). Les noms internes (`paris`, `parier`, `predictions`, les classes) ne
changent pas. Garde : `tests/unit/v2-prevision-pas-pari.test.js`.

## 2. Le titre et « Pourquoi ? » comptent les reps pareil

12 reps demandées, 11 faites, « 3 ou plus », puis 13 demandées : le titre disait « Une rep de plus » (depuis la demande), « Pourquoi ? » disait « deux reps de plus » (depuis les reps faites). Quand
l'effort noté fait gagner les reps (`fondement.facile`) et que la ligne dépasse aussi la demande d'avant, `Moteur.verbeDeLaConsigne` compte depuis les reps FAITES. I162 et I164 relisent la même règle.
Sans effort noté, rien ne change : la référence reste la demande d'avant.

## 3. « Autre machine aujourd'hui » se voit aussi en superset

La ligne et « C'est ma machine » étaient écrites, puis rangées dans le repli « Zones, repos et notes ». Elles restent maintenant sous le nom, comme hors superset.

## 4. « Quelles machines changent ? » : une seule sortie

« Annuler » et « Fermer » faisaient la même chose. « Annuler » reste seul.

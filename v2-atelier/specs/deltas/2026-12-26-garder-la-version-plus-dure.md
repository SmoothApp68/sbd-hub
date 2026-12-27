# Où garder une version plus dure, ou le lest

Complète : MOTEUR-PROGRESSION-V2.md (§9.17, §9.17 bis ; remplace la carte de fin « Je la mets à la place… ? » et la partie « routine manuelle » d'I221)

Validé par Aurélien le 26/12/2026 (22 h 27 UTC : le coach le propose ; 22 h 47 UTC : la question et sa maquette). Recherche, sources et objections : `recherche/poids-du-corps/que-viser-26-12/` (DEUX-VERSIONS-DANS-LA-SEMAINE.md, VERSION-DURE-DANS-LE-PROGRAMME.md).

## Le défaut
Dans un programme du coach, une version plus dure réussie ne restait jamais : la question de fin n'existait que pour une routine faite à la main. Un lest accepté ne changeait que la séance du jour, et sa carte ne revenait plus.

## La question, sur « Terminer »
Quand la version essayée (reps, secondes ou lest) tient : **au moins deux séries à 5 reps ou plus** (moins si la zone demande moins, `seuilDeTenueDeMarche`), 10 s pour une tenue. Une troisième série plus courte n'efface pas la question (`Moteur.versionGardable`). Le générateur garde sa lecture, toutes les séries (`marcheTenue`).

| L'exercice est dans | Réponses |
|---|---|
| une séance | « Juste aujourd'hui », « Oui, dans « A » » |
| deux séances | « Juste aujourd'hui », « Seulement dans « A » », « Dans « A » et « B » » |
| trois ou plus | la dernière devient « Dans les 3 séances qui l'ont » |

- Place (27/12) : sous le récap et « Détail », avant « Titre », pour se voir sans défiler. La question d'écart à la routine monte au même endroit ; quand les deux s'appliquent, elle reste sous les champs.
- Une question à la fois, le retour d'abord ; la suivante vient dessous quand on a répondu.
- « Juste aujourd'hui » est choisie au départ : ne rien toucher ne change rien, et ne compte pas comme un refus.
- Le conseil : le lest dans une séance (« Un jour lourd, un jour avec plus de reps », pratique de coachs, aucun essai trouvé), une version plus dure partout. Un conseil, pas une règle.
- Une séance qui a déjà la version n'est pas comptée. La routine du jour n'a pas l'exercice : pas de question. Exercice d'un bloc : pas de question.
- La réponse s'écrit dans les routines, jamais au profil : `marche_reponses` vaut pour tout le compte.

## L'autre jour
La carte et la ligne « je te propose plus dur » se taisent si la version est déjà ailleurs dans le programme. « Oui » au lest ne vaut plus pour toujours ni pour tous les exercices : la carte se tait si le lest de CET exercice est dans le programme ou fait depuis 28 jours au plus, sinon elle revient. « Pas de lest » ne change pas.

## Le retour (convention)
Première série de travail à 1 ou 2 reps (sous 10 s pour une tenue) deux séances de suite après avoir gardé la version : la même question, dans l'autre sens. Le premier passage de l'exercice dans la séance seulement. À 3 ou 4 reps on reste ; à 0, la règle du 23/12. Une séance allégée ou vieille de plus de 28 jours ne compte pas. « Juste aujourd'hui », touchée, la fait taire 28 jours (geste `marche_gardee`).

## « Refaire mon programme »
En Calisthénie, si le programme a deux versions du même exercice dans deux séances, les deux restent, un jour sur deux, la plus dure d'abord. Une version gardée sur « Oui » reste aussi, même si une troisième série trop courte fait que le générateur ne la compte pas comme acquise ; pas si ses dernières séances sont à 0 rep. Les autres buts repartent de l'historique : rien de changé.

Tests : `v2-garder-la-version.test.js`, `v2-marche-essayer.test.js`, `v2-tenues.test.js`, banc [127] E et F. Mutations : `mutations-garder-la-version.json`. Invariant I221 réécrit.

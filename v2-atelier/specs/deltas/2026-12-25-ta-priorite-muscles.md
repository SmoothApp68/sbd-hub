# « Ta priorité », deuxième partie : les muscles (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md, ECRAN-PROFIL-V1.md, ECRAN-SAISIE-V1.md. Suite de `2026-12-25-ta-priorite.md`.

## Pourquoi
Un muscle coché en priorité ne changeait rien aux séances déjà là : il n'agissait que sur un programme neuf, et rien ne le disait. Maquette validée le 25/12 : « Un muscle en priorité : même parcours, sans l'essai ».

## Ce que « oui » change (`Priorite.muscles`, pur)
- Environ deux séries de plus par semaine, par les règles de la création de programme (`Cibles.servirLesPriorites`, lues sur les séances d'aujourd'hui) : une série de plus sur un exercice du muscle, sinon un exercice de plus ; les rapports entre muscles et les plafonds tiennent.
- Jamais sur une barre lourde ni sur les exercices du chemin des tractions. Jamais un exercice qui se tient (une ligne neuve se dit en reps).
- La séance reste dans la durée déclarée, par la même règle que les tractions.
- En sèche, semaine déjà pleine, aucun exercice possible : rien ne s'ajoute, et la feuille dit pourquoi.
- La feuille est celle des tractions. Tractions et muscles choisis ensemble : un seul avant / après, un seul « oui ».

## Ce que « non » laisse
La feuille du Profil annonce l'avant / après (sa phrase d'aide change). Le choix est noté, les séances restent telles quelles, le Profil dit « Tes séances n'ont pas changé », et « Valider » le repropose. Un muscle qui SORT emporte ses séries : rien ne s'écrit avant le « oui ».

## Deux priorités à la fois, et l'arrêt
- `cartes_semaine.ta_priorite_muscles` : `{ dos: { le, n, ops } }` (`n` : les séries du muscle avant) ou `{ dos: { non: dossier } }`. Aucune colonne, aucune migration.
- Chaque changement porte son numéro d'ordre (`o`), toutes priorités confondues. `JournalSeances.arreter` (26/12, avant : `Priorite.defaire`) défait une priorité et DÉCALE le journal des autres : quel que soit l'ordre des arrêts, tout revient. Rejoué sur 4 000 semaines construites par l'app, deux muscles et parfois les tractions, arrêtés dans un ordre au hasard : aucune différence.
- Les tractions qui prennent la place d'un muscle lui rendent ses séries, dans le même avant / après ; à leur arrêt, le muscle revient avec les siennes.

## Où ça vit
La même ligne dans Programme (« Ta priorité : Bras, 7 séries par semaine ») et la même page, une partie par priorité. « Arrêter » nomme ce qu'il arrête dès qu'il y en a deux.

## Pas encore là
Un programme refait reprend la priorité à sa construction, sans journal : pas de ligne ni d'arrêt (livraison suivante). Le point à huit semaines, les figures.

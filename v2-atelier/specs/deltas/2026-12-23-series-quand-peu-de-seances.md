# Séries par muscle quand il y a peu de séances (23/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.37, construction par cibles). Recherche, contradicteur et règle : dossier du projet, `recherche/repere-series-semaine/`.

## Deux nombres

- **Le repère bas** : 4 séries par muscle et par semaine (`Modele.PLANCHER_DE_SERIES`, une seule constante). C'est la plus petite dose dont le gain
  moyen se mesure (Pelland, probable pour la moyenne) ; le même 4 pour chaque muscle, chaque niveau et chaque âge est une convention.
- **La plage visée** : celle du réglage choisi. Entre les deux, aucun signal : « Comment ton coach décide » l'explique à qui le demande.

## La règle (buts dont la fiche porte `programme.volume`)

1. Le remplissage sert d'abord les muscles sous le repère bas, puis le plus loin de sa cible.
2. Sur la semaine finie (priorités servies, coupes et équilibre faits), `THCibles.servirLeRepereBas` échange : dans une même séance, des muscles
   proches de leur plage rendent une série à un muscle sous 4. Un muscle ne descend jamais de plus de 2 séries sous sa plage à cause d'un échange
   (`ECHANGE`, convention : les séries de plus rapportent de moins en moins) ; un muscle déjà plus bas donne encore tant qu'il garde 4 séries et reste, par
   rapport à sa plage, mieux servi que celui qu'il aide. Un exercice d'isolation à 2 séries rend sa place entière. Jamais une ancre, une priorité, une série du socle, une séance plus longue.
3. Une place ajoutée reste dans un jour qui travaille déjà cette partie du corps (`poserUnePlace`) : plus de curl dans un jour de jambes. Seule
   exception, un format sans aucun jour pour elle. Une routine composée par la personne n'est jamais touchée. Un soulevé de terre compte pour les jambes.

## Ce que l'aperçu dit

Seulement un muscle sous 4, et le remède seulement s'il est vérifié en reconstruisant le programme (une séance de plus, sinon 15 min de plus ; jamais des
minutes à qui a dit « C'est mon maximum »). « Avec ton matériel, je n'ai pas d'exercice pour » ne se dit que si aucun exercice du catalogue ne convient :
avant, une semaine trop courte passait pour un manque de matériel. Ni bilan, ni séance écourtée, ni décharge n'en tirent un « trop bas ». Jamais « c'est suffisant ».

## Limites connues

En 2 × 45 min, 3 ou 4 petits muscles restent sous 4 : le temps manque, l'aperçu le dit. À 2 séances avec une priorité choisie, un autre muscle peut finir à 3.
« Les deux » en 4 × 45 min : l'arrière d'épaule finit à 3 séries (5 avant, dans un jour de jambes) ; les deux jours du haut sont pleins et le socle ne se touche pas.

Tests : `tests/unit/v2-series-peu-de-seances.test.js`.

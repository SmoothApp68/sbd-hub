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
3. Un muscle choisi en priorité a toujours au moins autant de séries que sans la priorité. Sur la semaine finie, il va jusqu'au bas de sa plage plus son
   supplément (2 séries, `PRIORITE_PAR_SEMAINE`). Sous sa plage, il prend à tout muscle non choisi qui garde 4 séries, y compris un exercice secondaire du
   socle, jamais une barre ; pour le supplément, seulement à un muscle qui reste près de sa plage. Ses exercices au plus haut portent une série de plus
   (5 au lieu de 4, `PRIORITE_PAR_LIGNE`, convention) plutôt que d'aller dans un autre jour. Biceps et triceps se partagent la place.
4. Une place ajoutée reste dans un jour qui travaille déjà cette partie du corps (`poserUnePlace`) : plus de curl dans un jour de jambes. Seule
   exception, un format sans aucun jour pour elle. Une routine composée par la personne n'est jamais touchée. Un soulevé de terre compte pour les jambes.

## Ce que l'aperçu dit

Seulement un muscle sous 4, et le remède seulement s'il est vérifié en reconstruisant le programme (une séance de plus, sinon 15 min de plus ; jamais des
minutes à qui a dit « C'est mon maximum »). « Avec ton matériel, je n'ai pas d'exercice pour » ne se dit que si aucun exercice du catalogue ne convient :
avant, une semaine trop courte passait pour un manque de matériel. Ni bilan, ni séance écourtée, ni décharge n'en tirent un « trop bas ». Jamais « c'est suffisant ».

## Limites connues

En 2 × 45 min, 3 ou 4 petits muscles restent sous 4 : le temps manque, l'aperçu le dit. À 2 séances avec une priorité choisie, un muscle non choisi peut finir à 3.
« Les deux » en 4 × 45 min : l'arrière d'épaule finit à 3 séries (5 avant, dans un jour de jambes) ; les deux jours du haut sont pleins et le socle ne se touche pas.

But Muscle, 4 séances de 60 min : garder les bras et les épaules hors des jours de jambes coûte 1 à 3 séries à l'épaule latérale, au biceps et au triceps, qui
finissent un peu sous leur plage (10, 9 et 8,5 pour 12, 12 et 9), loin au-dessus du repère bas. Les jours du haut sont pleins ; un jour de jambes, dont les muscles
sont déjà dans leur plage, finit plus tôt. Accepté : l'écart de gain attendu entre 9 et 12 séries est petit, et un jour de jambes sans curl se lit mieux (choix de l'app).

Tests : `tests/unit/v2-series-peu-de-seances.test.js`.

**Les séries directes gardées.** Le triceps, le biceps et l'arrière d'épaule ont un plancher de séries directes (`PLAGES[g].direct`) : celui qui n'en a aucune passe
avant le repère bas au remplissage, puis reçoit une petite place à la dernière passe (`servirLeRepereBas`), prise à une isolation mieux servie du même jour. Restent sans
série directe : des séances de 30 min, 2 × 60 min avec une priorité pectoraux (triceps), et
Les deux en 4 × 45 min (arrière d'épaule : les jours du haut sont pleins de gros mouvements, ses tirages le travaillent).

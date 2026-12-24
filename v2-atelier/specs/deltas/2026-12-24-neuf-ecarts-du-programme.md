# Neuf écarts de la création de programme

Complète : MOTEUR-PROGRESSION-V2.md

24/12/2026. Suite de l'audit des 81 écarts entre le cursus du coach et le code (1.1, 1.3, 1.6, 1.9, 1.17, 1.18, 3.3, 7.3, 7.5) et d'un défaut trouvé en route (une place se posait
dans la séance qui a le moins d'exercices). Relu par un contradicteur à froid sur 15 000 programmes, corrigé, puis remesuré sur 4 800 programmes (quatre buts, deux niveaux, 2 à 6
séances, 30 à 90 minutes, cinq matériels, cinq priorités), avant et après.

## Les règles

1. **Le débutant de « Les deux » suit les mêmes repères** (1.1). Sa table ne se remplit pas (`ciblesPour(...).sansRemplissage`), mais ses quatre séries par muscle et ses séries directes
   (triceps, biceps, arrière d'épaule) sont celles de la fiche. Avant, `ciblesPour` rendait `null` : aucun repère.
2. **Un muscle en retard monte d'abord une ligne** (1.3) : une ligne qui peut encore monter, puis un jour qui ne travaille pas ce muscle, puis seulement le même jour.
3. **Un exercice retiré ne revient pas** (1.6) dans le même remplissage : la boucle ajoutait, retirait, ajoutait.
4. **Une priorité à plusieurs muscles les sert à tour de rôle** (1.9). « Fessiers et ischios » donnait ses deux séries aux ischios.
5. **Une place va dans la séance la plus courte en minutes**, jamais dans celle qui a le moins d'exercices. Aucun ajout qui charge le bas du dos le jour du soulevé lourd, ni dans une
   séance qui le charge déjà deux fois : une prudence de l'app (convention), qui ne valait que pour l'assistance de la Force.
6. **Le dernier gros mouvement de son genre ne part jamais pour un autre muscle** : tirer ou pousser à l'horizontale, à la
   verticale, chaîne postérieure, quadriceps (`Equilibres.classesDe`). Des tractions restent même avec un rowing ; un développé incliné peut partir, le couché reste.
7. **L'ordre d'une séance se pose une fois, à la fin** (3.3), `Cibles.ordonnerLesSeances` : ancres, gros mouvements, petits, tronc. Un muscle qui porte un plancher de séries directes est un
   petit muscle (tirage vers visage, oiseau). L'exercice placé en premier progresse le plus en force (Nunes 2021) ; pour le muscle, l'ordre ne change rien de mesurable. Un superset
   bouge entier ; un but qui place lui-même ses priorités en tête (`prioriteEnTete`, la calisthénie) garde son ordre.
8. **Un exercice à l'accent étiré se remplace par un exercice étiré** (7.3), ou la carte « Changer un accessoire » se tait.
9. **À apport égal, ce que la personne n'a jamais fait sort d'abord** (7.5).
10. **Sans objectif : Hypertrophie après tout bloc** (1.18), comme le premier. La décision du 12/12/2026 ne valait que pour le premier bloc ; après, le coach proposait Lourd. Calisthénie
    garde Mix ⇄ Lourd.
11. **Un programme refait d'après l'historique garde la grosse série et ses séries plus légères** (1.17). « 100 kg × 4, puis 85 kg × 8, 85 kg × 8 » devenait « 3 × 8 ». La forme se lit par
    `Routines.grossesEtReculs` (la charge baisse d'au moins 5 %, les reps montent ; une montée, une fatigue ou des séries égales n'en sont pas) dans plus d'une séance sur deux, et
    seulement là où le coach l'admet : `Moteur.reculsPossibles`, la même porte que la proposition. Ce n'est pas une série légère préécrite : c'est ce que la personne fait déjà.
12. **Les séries d'une ligne se comptent par `Modele.seriesDeLaLigne`** (grosses et légères), partout où un programme se mesure.

## Mesuré

- Muscles sous quatre séries, débutant de « Les deux » : 590 avant, 195 après (reste : 30 minutes et le matériel minimal). Autres buts : pareil ou moins.
- Avec du matériel, aucune priorité ne donne moins que de ne pas la choisir ; aucune qui servait ne sert plus, 19 qui ne servaient à rien servent.
- Au poids du corps, 2 programmes sans tirage vertical au lieu de 25 (sur 960). Ailleurs, aucun n'en manque ; aucun ne dépasse davantage le temps déclaré (écart de 6 sur 480 dans « Les deux », de l'ordre de la minute).

## Ce qui reste, dit

- Un cas de plus sous le repère : Muscle, débutant, 2 séances de 30 minutes, priorité fessiers, pectoraux à moins de quatre séries. La personne a choisi où va son temps.
- Au poids du corps, 4 séances de 30 minutes avec « Fessiers et ischios » (Force et « Les deux ») : une série de moins que sans la priorité, 13 au lieu de 14 ; la séance est raccourcie après
  l'ajout.
- Au poids du corps, Muscle, débutant, 2 séances de 60 minutes, priorité épaules : la priorité n'ajoute plus de série (une seule avant). Huit autres priorités, sans effet avant, en ont un.
- À 45 minutes, un débutant peut finir sans exercice direct pour les triceps : quatre séries pour chaque muscle passent d'abord.
- Un exercice étiré sans remplaçant étiré faisable ne reçoit pas de proposition.

Test : `tests/unit/v2-neuf-ecarts-du-programme.test.js`.

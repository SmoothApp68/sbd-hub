# La chauffe d'une isolation, et des phrases qui disent juste

Complète : MOTEUR-PROGRESSION-V2.md §9.15 · §9.32 · §9.41 · VOIX-DU-COACH-V1.md · ECRAN-PROFIL-V1.md

## Une isolation suit la règle commune

**Le constat (23/12/2026).** La place dans la séance changeait la chauffe du même exercice : une extension de jambes à 40 kg × 12 recevait 20 kg × 15 si
elle ouvrait la séance, 27,5 kg × 3 si elle venait plus tard. Et la première ne tenait pas sa promesse : la carte annonçait « 20 kg × 15 », la
ligne posée se remplissait à 27,5 kg × 15, parce que deux calculs différents donnaient la charge.

**La règle** (accord du coordinateur, 23/12/2026 ; retire la règle 4 du 04/11, « une série légère de 15 »). Une seule fonction, `Moteur.monteeDeChauffe`, pour toute
isolation, en tête de séance comme ailleurs. **Hors barre, une isolation a UNE chauffe à toutes les reps**, à 70 % au plus de la charge du jour (I323 étendu).

| Cas | Avant, en tête | Avant, plus tard | Maintenant |
|---|---|---|---|
| Machine 40 kg × 12 | 20 × 15 | 27,5 × 3 | 27,5 × 3 |
| Haltères 14 kg × 12 | 6 × 15 | 8 × 3 | 8 × 3 |
| Machine 80 kg × 8 | 40 × 15 | 40 × 6 · 65 × 2 | 55 × 3 |
| Curl à la barre 30 kg × 10 | 20 × 15 | 20 × 10 | 20 × 10 |
| « J'ai peu de temps » | rien | rien | rien |

- **À 8 reps et moins** : une aussi. La marche par tranche de 40 kg en donnait deux ou trois à une extension de jambes, plus qu'aucun coach lu n'en demande sur une isolation.
- **Sans charge en dessous** (haltères de 2 kg, curl à 20 kg à la barre) : aucune chauffe, comme avant.
- **Commencer plus léger** : on tape sa charge sur la ligne de chauffe, on la valide, et « + Chauffe » repart de là (15 kg tapés à 40 : la suivante est à 27,5).
- **L'échauffement général** : l'app n'en demande pas ; le bloc de mobilité (zones raides déclarées, §9.31) ne bouge pas.

**D'où ça vient : une convention [K], pas une preuve.** Aucun essai ne porte sur ce cas. Les coachs lus donnent une série à une isolation (MyFitCoach), moins de séries que sur un gros
mouvement (MacroFactor), ou la moitié (A Workout Routine) ; aucun n'a de règle à part quand elle ouvre la séance. Lisboa 2024 (57 femmes de 69 ans) : une série de 45 secondes à
30-50 % juste avant fait perdre 2 à 3 reps aux bras, rien aux jambes ; c'est le seul indice contre la série longue et légère, et il ne se transporte pas à tout le monde.

## Deux chauffes en trop, vues dans les vies simulées

- **Un crunch en fin de séance recevait une chauffe** (I141, graines 1040 et 1066). « Déjà travaillé » (règle 7 de §9.41) n'arrivait pas à la décision au poids du corps ni au lesté :
  le plan l'écrivait sous un autre nom. Un seul nom maintenant, `dejaTravaille`, et les trois chemins le donnent. « + Chauffe » la pose toujours.
- **En Forme, un exercice du programme du coach pouvait montrer une carte « Ajouter / Non merci »** (I250, graine 1004) : sous 60 % du max estimé, la raison « Forme » prenait la place de la raison
  « programme ». Le coach pose ces chauffes d'office, avec « Annuler », comme sur le reste de son programme. Hors Forme, sous 60 % : toujours rien.

## Les phrases

- **Une seule chauffe se dit au singulier** : « Chauffe calée sur 200 kg : 140 kg × 3. », « Chauffe posée sur ta 1re série : 200 kg. » ; dès deux, « Chauffes calées sur … », « Montée posée sur … ».
- **Le jour du test, un essai à 0 rep** : « Pas encore : on s'arrête là. » (avant : « Un essai raté »).
- **Abdos** (« Des exercices en plus ? ») : la reco ne dit plus que le squat et le soulevé « les sollicitent déjà » ; les mesures se contredisent, l'app ne dit ni oui ni non.
- **Mensurations** : la feuille dit comment prendre la mesure (« Même heure, même endroit, ruban posé sans serrer. »). Sous la liste, dès deux mesures : « Un écart de moins de 1 cm peut
  venir du ruban. » Barrios 2016 (41 femmes) : 0,4 à 0,7 cm d'erreur avec un vrai ruban, jusqu'à 2 cm à la taille avec un ruban en papier. Jamais « stable », jamais de seuil par zone.

Tests : `v2-isolation-une-chauffe`, `v2-chauffes-isolation-253`, `v2-mensurations-marge`.

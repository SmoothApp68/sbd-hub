# Chauffes : une règle, deux réglages

Complète : MOTEUR-PROGRESSION-V2.md §9.15 · §9.15.5 · §9.41. Remplace : les parts 88, 80 et 75 % par bande de reps (§9.15, point 1) ; dans
`2026-12-26-chauffes-et-habitudes.md`, le §2 (second exercice) ; dans VOIX-DU-COACH-V1.md, « Montée posée sur… ». Oui d'Aurélien le 27/12/2026, maquette comprise.

**À quoi ça sert.** Arriver prêt à la première série de travail. Avant, la dernière chauffe restait trop loin de la charge quand on fait peu de reps, le coach se taisait au
deuxième exercice du même muscle, et rien ne montrait que la montée suit la première série.

## 1. Les reps décident de la dernière chauffe
Pour le coach comme pour les lignes d'une routine (la routine garde son nombre de lignes et ses reps).

| Reps visées | 1 à 3 | 4 et 5 | 6 | 7 et 8 | 9 et plus | inconnues |
|---|---|---|---|---|---|---|
| Dernière chauffe | 92 % | 90 % | 85 % | 80 % | 75 % | 88 % |

95 % au plus, toujours un pas sous la charge, au plus proche des 5 kg à la barre. Statut : pratique de coachs ; les essais ne départagent pas ces parts à quelques points près.

## 2. La charge du jour décide du nombre
- Une marche par 40 kg, comptée sur 88 % de la charge au plus : une dernière chauffe plus proche n'ajoute pas de série.
- À la barre, 5 reps et moins : si la dernière pèse plus de deux barres vides, une marche entre les deux (60 × 5 : 20, 35, 55). Trois marches chargées : 50, 75 %, dernière. Deux
  lignes dans la routine : la barre vide cède sa place.
- Hors barre : trois au plus. Lest de plus de 40 kg à 5 reps et moins : 80 % × 1 en plus.

## 3. Le muscle a déjà travaillé : plus petite (décision d'Aurélien)
- Cinq points de moins à la dernière, et moins de marches. Une seule, vers 65 % × 5, jamais plus lourde qu'à froid. Seule une barre de 70 kg et plus à 5 reps et moins en garde deux :
  soulevé 165 × 3 après le squat, 100 puis 145 (à froid 50, 90, 120, 150).
- Elle se propose maintenant aussi à 9 reps et plus et à la barre de moins de 70 kg, au DEUXIÈME exercice du muscle seulement, hors programme du coach (il tient dans le temps déclaré).
- Jamais : débutant, « J'ai peu de temps », isolation. En Forme, la chauffe reste, petite.

## 4. Un autre exercice est déjà passé, sur un AUTRE muscle (tour de table du 27/12)
- Barre : la montée normale. Hors barre : une seule chauffe dès 8 reps (75 % × 5), deux au plus à 6 et 7 reps, trois au plus à 5 et moins. Le cardio ne compte pas.
- Pourquoi : les coachs sont partagés (moins de séries : Nippard, Barbell Logic ; montée refaite pour chaque muscle : Coia, A Workout Routine). Aucun essai ne compare une chauffe à
  deux ou trois au deuxième exercice. Statut : pratique de coachs et convention.
- **Non démontré, à ne jamais afficher** : « ton corps est déjà chaud, donc ça suffit » (Neves 2025, 22 hommes : après 10 min de course et le couché, refaire la chauffe rend encore le squat
  un peu plus rapide) ; « la chauffe évite les blessures » (aucune étude trouvée en musculation, ni pour ni contre).

## 5. À l'écran
- La case de kilos d'une chauffe se remplit selon la part de la première série de travail ; la première série est pleine.
- « Chauffe adaptée à 140 kg. » quand la charge tapée n'est pas celle du plan ; « Chauffe posée pour 100 kg. » après « Ajouter » ou « + Chauffe ».
- Pendant la frappe d'une charge, les chauffes à faire suivent sur place ; la phrase et la proposition se redessinent à la sortie de la case. Ce qu'on valide est ce qu'on lit.

## 6. Corrigé au passage
- Une barre dont le poids ne tombe pas sur le pas des disques présents : les chauffes se comptent depuis la barre (15, 25, 35), donc se montent vraiment.
- Valider une chauffe ne change plus la dernière annoncée.
- Une chauffe laissée vide (« Trop léger pour une chauffe de plus. ») ne se remplit plus avec la charge d'une autre ligne, et ne retient plus la recherche de charge.

## 7. Ce qui ne bouge pas
Aucune charge de travail : 2 448 lectures avant et après (quatre profils, 4, 8 et 12 reps, avec et sans chauffes, quatre semaines) et 54 jours de max (chauffes absentes, remplies,
validées) sont identiques hors séries de chauffe. Volume, records et habitudes non plus.

Tests : `tests/unit/v2-chauffes-une-regle.test.js`, `v2-chauffes-une-montee.test.js`.

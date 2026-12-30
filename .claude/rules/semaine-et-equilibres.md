---
paths:
  - "v2/js/equilibres.js"
  - "tests/unit/v2-coach-accueil.test.js"
  - "tests/unit/v2-placement-routine-courte.test.js"
---

# Ta semaine, tes équilibres, ce que la routine apprend

- **Ta semaine et tes équilibres** (188-1, MOTEUR §9.27) : `v2/js/equilibres.js` (`THEquilibres`) est pur ; l'écran lit l'analyse et ne calcule rien. Les gestes d'une séance s'écrivent par `Seance.noterGeste`, jamais ailleurs ; les réponses aux cartes par la file (`poserProfil`). Aucune cause n'est devinée, aucune règle ne fixe un nombre de séries ; une proposition passe par le chemin des routines et s'annule.
- **La routine apprend de tes gestes** (16/11/2026, MOTEUR §9.27 quater, I208 à I213 et I217 à I219) : dans `equilibres.js`, UN décompte (`gestesRecurrents` ← `gesteDeLExercice`, `decompteDuGroupe` ; registre `NOTIONS`), au même rôle (`Routines.roleDansLaRoutine`) sur toutes les routines ; l'écriture sur un geste est relue par `Equilibres.verifierRetrait`, « Annuler » rend tout. Vérifié par `Equilibres.verifierGestes`, jamais par `verifierPlan`. Le détail est dans MOTEUR.
- **Où va un exercice ajouté par une carte** (09/12/2026, décision 165, MOTEUR §9.27 Placement, I289) : UNE fonction, `Equilibres.ajoutPropose` ; jamais une routine qui porte déjà l'exercice ou un frère (`Modele.freresDe`) ; à égalité du côté, du muscle et de la fréquence, la plus COURTE après l'ajout (`Moteur.dureeEstimee`, estimation fiable seulement) ; la carte dit « +N min » (`Modele.dureeEnMinutes`) ou rien. Vérifié par `tests/unit/v2-placement-routine-courte.test.js`.
- **« Le coach te dit » sur l'accueil** (16/11/2026, MOTEUR §9.27 Placement, I214 et I215) : UNE carte, choisie par `Equilibres.carteDeLAccueil` (le même objet que dans « Ton parcours »). Vérifié par `Equilibres.verifierCarteDeLAccueil` et `tests/unit/v2-coach-accueil.test.js`. Le détail est dans MOTEUR.

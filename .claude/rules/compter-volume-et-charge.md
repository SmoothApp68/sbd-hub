---
paths:
  - "v2/js/modele.js"
  - "v2/js/semaine.js"
  - "v2/js/silhouettes.js"
  - "v2/js/poids.js"
  - "v2/js/bilan.js"
  - "v2/js/bilan-muscle.js"
  - "v2/js/bilan-tonnes.js"
  - "tests/unit/v2-baisse-poids-de-corps.test.js"
  - "tests/unit/v2-bilans.test.js"
  - "tests/unit/v2-charge-effective.test.js"
  - "tests/unit/v2-cibles-muscle.test.js"
  - "tests/unit/v2-force-ordinaire.test.js"
  - "tests/unit/v2-lest-charge-reelle.test.js"
  - "tests/unit/v2-periode.test.js"
  - "tests/unit/v2-poids-des-muscles.test.js"
  - "tests/unit/v2-priorites-plafond-163.test.js"
  - "tests/unit/v2-somme-des-series-217.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-pesee-la-plus-proche.md"
---

# Compter : volume, groupes, charge réelle

- **Le stabilisateur ne compte pas au volume** (13/12/2026, décision d'Aurélien après la relecture des conventions, MOTEUR « Delta du 13/12/2026 — conventions ») : `Semaine.sommeDesSeries` écarte les muscles stabilisateurs (`POIDS_STABILISATEUR_VOLUME` = 0 ; Henselmans : sous 40 % du stimulus, 0) ; le ¼ de `POIDS_DES_MUSCLES` reste lu par le jeu (`musclesPonderes`) et par l'AFFICHAGE des abdominaux (`volumeParMuscle(…, { affichage: true })`, le bonhomme et le relevé par zones). Plages par muscle (`construction-par-cibles.js`) : deltoïde latéral haut 20, fessiers plancher 6, ischios haut 14 (RP, séries directes). Tests : `v2-poids-des-muscles`, `v2-somme-des-series-217`, `v2-cibles-muscle`.
- **Huit groupes, une seule table** (17/12/2026, décision d'Aurélien : « tout doit être le même fil ») : `Semaine.ZONES` = quadriceps (+ adducteurs), fessiers et ischios (+ abducteurs), mollets, dos, pectoraux, épaules, bras, abdos ; chaque groupe porte son `etage` (haut, bas, ou `null` pour le tronc : générateur et équilibres le lisent). La table est lue par le radar de Volume (un octogone, `Periode.ORDRE`), les priorités (`Profil.musclesPrioritaires`), les plafonds de séries par groupe (un groupe prioritaire a ses +2), « Ton parcours », les équilibres, le bilan ET LE JEU (`Jeu.ORDRE_DES_MUSCLES` = ces huit groupes + le cardio ; plafond 87 500, K 8,75 ; ses niveaux et succès `muscle-<groupe>` se recalculent, rien n'est stocké). Il n'existe plus de zone « Jambes » : une priorité « jambes » stockée avait été convertie en « quadriceps » en base (SQL du 18/12/2026) et `Profil.prioritesDe` ne l'étend plus. **La répartition de tes séries** (`Semaine.repartitionParGroupe`, bilan de l'année) : seuls les muscles PRINCIPAUX comptent, une série se partage entre les groupes de ses principaux (1 ÷ leur nombre), les abdos gardent leur ¼ ; c'est une PART, jamais un volume. Le volume par muscle (`volumeParMuscle`, secondaires à ½) et le comptage de la semaine ne changent pas. Tests : `v2-bilans`, `v2-periode`, `v2-priorites-plafond-163` ; les programmes de référence sont dans `fixtures/programmes-de-reference.json`.
- **Une seule charge effective** (12/12/2026, décision d'Aurélien, REGLES-DE-COMPTAGE §4 delta) : UNE fonction, `Modele.chargeEffective` (`coef_pdc` de la fiche × poids du jour + lest − aide ; tractions et dips 100 %, pompes 64 % : conventions lues dans `exercises.coef_pdc`), lue par `Bilan.volumeDetail` pour le récap, le détail et les bilans ; le poids vient de `Poids.poidsDeLaSeance` (la pesée la plus proche en date, avant ou après, sans limite d'âge, `specs/deltas/2026-12-23-pesee-la-plus-proche.md`). Sans aucune pesée, la série n'est pas comptée ET l'écran le dit (`Modele.phraseNonComptees`). Aucun autre fichier ne multiplie une charge par des reps pour un tonnage. Test : `tests/unit/v2-charge-effective.test.js`. **Depuis le 23/12/2026** une aide (rangée en négatif) se retranche en valeur absolue et un élastique ne se compte jamais.
- **Un pourcentage sur un lest se lit corps compris** (23/12/2026, MOTEUR « Delta du 23/12/2026 — sortir de « débutant », repartir, et le poids du corps ») : UNE fonction, `Moteur.partDuCran` (C6, plafond d'un saut, phrases, I68/I71/I293) ; sans corps connu (`options.corps` = `null`), aucun pourcentage. Test : `v2-lest-charge-reelle`.
- **Perdre du poids n'est jamais une baisse** (23/12/2026, même delta, §14.11) : la baisse générale lit la charge effective de toutes les séances d'un exercice au MÊME poids de corps (`poidsDeFatigue`). Test : `v2-baisse-poids-de-corps`.
- **Le bonhomme des muscles** (218, maquette-bonhomme-v2) : `v2/js/silhouettes.js` (`THSilhouettes`) est un module de DONNÉES (tracés
  homme/femme, avant/arrière, MIT © 2022 ELABBASSI Hicham — crédit et licence dans Profil › À propos › Crédits, `mentions.js`) et la lecture
  d'un volume par partie dessinée. Il ne compte rien : la carte vit en haut de « Volume par muscle » (220) et suit la semaine affichée : son volume est `faits.semaineDe(…).muscles` (→
  `Semaine.volumeParMuscle` → la somme unique `Semaine.sommeDesSeries`). Épaules = 3 deltoïdes, Dos = haut du dos + grand dorsal, abducteurs
  sans tracé (liste seulement) ; une teinte (`--teinte`), aucun seuil ; le sexe du dessin est une préférence d'appareil (`th-silhouette`).
- **La force affichée est ce que tu fais d'ordinaire** (19/12/2026, Q49 C, décision d'Aurélien du 16/12, maquette validée) : `Modele.recordsDeLExercice(...).ordinaire` (UNE fonction, `forceOrdinaire`) = le milieu de la meilleure force estimée de tes 3 dernières séances ; la fiche (« Force estimée » en tête, « Ton meilleur jour » dessous) et la tête de la courbe le lisent. Seulement une projection (3 à 10 reps), 3 séances au moins, écart de 1 kg au moins avec le meilleur jour ; sinon le chiffre d'avant. Le coach (`unRM`), les records, les médailles, « Pic ancien » lisent toujours le meilleur point. Mots dans `MOTS_DE_FORCE`. Reste : « Ce qui a le plus avancé » sur la même base. Test : `tests/unit/v2-force-ordinaire.test.js`.

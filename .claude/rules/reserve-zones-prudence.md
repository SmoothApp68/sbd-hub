---
paths:
  - "v2/js/moteur.js"
  - "v2/js/plan.js"
  - "v2/js/palier.js"
  - "v2/js/reserve.js"
  - "tests/unit/v2-coupures-de-reps.test.js"
  - "tests/unit/v2-depassement-186.test.js"
  - "tests/unit/v2-menager-protege.test.js"
  - "tests/unit/v2-prudence-de-montee-191.test.js"
  - "tests/unit/v2-report-de-zone.test.js"
  - "tests/unit/v2-reprise-65-ans.test.js"
  - "tests/unit/v2-reserve-une-source.test.js"
  - "tests/unit/v2-reserve-unique.test.js"
---

# Réserve, zones de reps, dégressive et prudence

- **La réserve visée ne dépend plus du réglage** (14/12/2026, décision d'Aurélien, MOTEUR « Delta du 14/12/2026 ») : UN bloc, `PRUDENCE.reserve` (Lourd et Mix 2, Hypertrophie et Séries longues 1, écart de la ligne de test 1 en Lourd et en Mix seulement, plafond 3), lu par `reserveVisee` ; le plancher 2 des populations protégées et les planchers de barre restent ; depuis le 19/12/2026 le bloc porte aussi `ecartSignal`, `parSeance`, `deRoutine` et `calageUnCran` (MOTEUR « Delta du 19/12/2026 »), et la table ressenti→réserve n'a qu'une lecture, `Palier.reserveDeSerie` ; « le recul de 5 % au cran » est UNE part, `RECUL_PART`. Aucun autre fichier n'écrit un nombre de réserve (`tests/unit/v2-reserve-une-source.test.js`) ; la réaction au raté lit la garde de la ligne (`gardeLigne`). Test : `tests/unit/v2-reserve-unique.test.js`.
- **Quatre zones de reps** (13/12/2026, décision d'Aurélien, MOTEUR « Delta du 13/12/2026 ») : `ZONES` = lourd 3-5 · mix 6-8 · hypertrophie 9-12 · séries longues 13-20 ; `RANGEMENT` et `COUPURES_DE_REPS` se confondent ; la clé `volume` d'avant se lit `hypertrophie` (`ALIAS_DE_ZONE`), sans réécrire la base ; le soulevé et le roumain à 8 reps sont en Mix. Ne jamais recopier ces bornes ailleurs. Tests : `v2-coupures-de-reps`, `v2-report-de-zone`.
- **« Me ménager » protège, pour la sécurité seulement** (01/12/2026, déc. 103 et 124, MOTEUR §9.8 delta, CADRAGE §2 terdecies amendé, I291) : un champ À PART, `prudence(o).menager` (jamais `populationProtegee`, qui ne le lit pas ; le rythme ne change pas), lu par UNE fonction chacun : `Moteur.versLourdInterdit` (jamais « Passer à 3-5 reps », la carte de bord comprise) et `Moteur.degressivePossible` (aucune dégressive proposée). Le plafond de saut à +10 % n'est plus propre à « Me ménager » : il vaut pour TOUS depuis le 12/12/2026 (voir la puce suivante). La réserve (2, la ligne de test à 1) et le dépassement d'un cran existaient déjà. Vérifié par `Plan.verifierMenager` et `tests/unit/v2-menager-protege.test.js`.
- **Un seul plafond de saut : +10 % pour tous** (12/12/2026, décision d'Aurélien après revue : l'ACSM 2009 donne +2 à 10 % ; les 15 % n'avaient aucune source, MOTEUR §9.1.2 delta) : `PRUDENCE.plafondDeSaut` (0,10) est lu partout (dépassement, calage, I71, I73) ; il n'y a plus de plafond à part pour le débutant, l'âge ou « Me ménager », donc plus de phrase « Le saut reste limité ». Le débutant garde « un cran à la fois » (décision 142). Tests : `v2-depassement-186`, `v2-prudence-de-montee-191`, `v2-menager-protege`.
- **La reprise à 65 ans et plus** (01/12/2026, Q3 des grilles modulables, MOTEUR §9.9 delta, I290) : à 65 ans et plus connus, la reprise est longue au-delà de 28 jours (CONVENTION prudente, comme les 84 jours) ET de 2 fois l'écart habituel de l'exercice ; sans rythme, 28 jours ; les autres ne changent pas ; le réglage n'y joue pas. UN prédicat, `Moteur.repriseApres` (seuils dans `PRUDENCE.repriseAgeJours` / `repriseAgeFacteur`), lu par `repriseDe` et par `coupureDansLaFatigue` ; l'âge passe par `options.plus65` (`optionsDeConsigne`) et, pour `faits.reprisesAvantLeTest`, gelé au début de la semaine de mesure. Vérifié par `tests/unit/v2-reprise-65-ans.test.js`.
- **La dégressive à la barre** (02/12/2026, déc. 102 et 123, MOTEUR §9.15.3 delta, VOIX, I292, I144 amendé) : UNE fonction, `Moteur.regleDeLaDegressive` (vide, « N en réserve » ou « jusqu'au bout » ; la case la plus prudente gagne), lue par `planDeSeance` et recalculée par `Plan.verifierDegressiveDeLaBarre`. À la barre (`plancherDeBarre(cleDePlancherDe(…)) !== null`, le roumain compris) le coach ne remplit pas la ligne : UNE phrase, deux gestes, aucune annonce ; « Me pousser » la remplit à la réserve du plancher (1, 2 au soulevé), sauf personne protégée ; la personne protégée et « Me ménager » lisent « 2 en réserve » et ne reçoivent aucune dégressive proposée ; ailleurs « jusqu'au bout », jamais « jusqu'à l'échec ». Le détail est dans MOTEUR.
- **Les coupures de reps** (PR A, MOTEUR §9.51 quinquies) : une série se DÉCRIT par ses reps par `Modele.bandeDeReps` / `libelleDeBande` / `estSerieLourde` (`COUPURES_DE_REPS` : ≤ 5 · 6 à 8 · 9 à 12 · 13+), jamais par un littéral recopié (garde `NOTIONS`, exceptions nommées : plan (PR B) et bilans (PR C) retirées, faits à retirer en PR D) ; la prescription (`ZONES`, `RANGEMENT`) ne la lit pas, `v2-coupures-de-reps.test.js` les relie. Le profil de reps du bilan lit les quatre bandes (§9.51 sexies : « Surtout muscle, 9 à 12 reps. »).

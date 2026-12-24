# Une série prévue « à l'échec » compte dans la routine, et cinq textes disent vrai

Complète : ECRAN-SAISIE-V1.md (le compte de la carte), MOTEUR-PROGRESSION-V2.md (§9.16, §9.17 ter, §9.22 ter, §14.7 à §14.9, amendement 221, §23), REGLE-VOLUME-V2.md (§1 bis, seuil de 4 semaines), QUESTIONNAIRE-COACH-V2.md (§5 bis.1).

## 1. Le défaut

Une routine de 3 séries dont la dernière est « à l'échec ». Sur une ligne pas encore faite, les reps sont vides, et « à l'échec avec des reps vides » veut dire « tentative manquée » pour une série FAITE.
La même lecture servait aux deux : la ligne prévue n'était comptée nulle part.

| Ce qui se lisait | Avant | Après |
|---|---|---|
| Carte de la routine | 2 séries | 3 séries |
| Semaine de décharge et reprise | le nombre annoncé et les lignes gardées pouvaient différer | le même nombre, la série à l'échec part d'abord |
| « Une série de plus », « une série de moins » | calculées sur 2 | calculées sur 3 |
| Équilibre des séries prévues par muscle | une série de moins par exercice | juste |

## 2. La règle

- **Deux questions, deux lectures.** « Cette série a-t-elle été travaillée ? » se lit sur ce qui est fait (`Modele.estTravail`, inchangé : à l'échec avec 0 rep = tentative manquée). « Cette ligne est-elle prévue
  comme du travail ? » se lit par `Modele.estTravailPrevu` : une ligne « à l'échec » non validée, reps vides, est du travail.
- **Le compte d'une routine** passe par `THSemaine.compteSeriesPrevues` ; le compte d'une séance faite reste `THSemaine.compteSeriesTravail`. Une seule boucle pour les deux.
- **Quand le coach retire des séries** (décharge, reprise, « alléger », « une série de moins »), l'ordre est : les séries plus légères, puis les séries prévues à l'échec, puis les séries ordinaires. On récupère : la série la plus
  coûteuse part la première. La première série de travail reste toujours.
- I19 et I32 jugent le même compte. Tests : `v2-serie-prevue-a-l-echec` (toutes les routines de 1 à 5 lignes, en reprise et en décharge).

## 3. Cinq textes corrigés

| Où | Avant | Après | Pourquoi |
|---|---|---|---|
| Le programme construit | « moins de séries. » | « moins de séries, des barres un peu plus légères. » | les barres principales baissent aussi de 10 % (décision du 14/12) |
| Carte « changer d'exercice », « Pourquoi ? » | « Varier […] peut aider un muscle à grossir partout » | « Rien ne montre que changer d'exercice fasse gagner plus de muscle : en 10 semaines, 70 femmes ont progressé pareil, en variant ou non (Kassiano 2025). » | la promesse n'est pas démontrée |
| Bloc Hypertrophie | « plus de volume pour le muscle » | « plus de reps par série, autant de séries » | le bloc n'ajoute aucune série |
| Tenue sous 5 s | « les coachs travaillent la marche d'en dessous » | « travaille plutôt la marche d'en dessous » | les coachs ne sont pas d'accord entre eux : c'est un repère de l'app |
| Rappel de phase | « Ta phase règle la série de plus et entre dans chaque pari du coach. » | « Ta phase entre dans chaque pari du coach. En sèche, elle retire la série de plus. » | en prise de masse et en maintien, la phase ne change pas les séries |

## 4. Specs remises en accord avec le code et les études (aucun calcul ne change)

Le « 2-pour-2 » de la NSCA n'est pas la règle du réglage Prudent (plus stricte, choix de l'app) ; deux crans restent sous 10 % pour tous ; Bosquet 2013 ; ACSM 2026 relue ; APRE « au moins aussi bien » et non « en tête » ; stabilisateur
à 0 dans le volume (13/12) ; « J'ai mal » n'est plus une exclusion de la baisse générale ; seuil de 4 semaines = convention ; Remmert = repère, pas plafond.

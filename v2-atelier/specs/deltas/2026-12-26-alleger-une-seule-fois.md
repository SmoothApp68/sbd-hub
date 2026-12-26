# 26/12/2026 — « Alléger » : la charge se fixe une fois

Complète : MOTEUR-PROGRESSION-V2.md (§14.9, la 4e marche ; I66)

**Le défaut.** En zone Force, « Alléger » accepté enlève 5 %. À chaque séance suivante, la proposition se recalculait sur la charge du jour, déjà allégée : 87,5 → 82,5 → 77,5 kg. Et comme elle durait « jusqu'au prochain progrès », c'est-à-dire au-dessus de l'ancienne charge, chaque remontée était allégée de nouveau. Trouvé en rejouant 400 vies inventées ; le mode « un cran plus bas » (zone muscle, 2 séries ou moins) passait par le même calcul.

**La règle.**
- La charge allégée est celle de la carte acceptée. Elle s'écrit dans le pari (`fondement.charge`, `null` quand seule une série part) et ne se recalcule plus.
- Tant qu'elle n'a pas été faite, le coach la demande. Une fois faite, la consigne ordinaire reprend et remonte.
- « Faite » : une séance de l'exercice depuis l'acceptation (celle de l'acceptation comprise), toutes ses séries de travail à cette charge ou dessous. Une décharge, une séance sans coach ou écourtée par « J'ai peu de temps », une séance dans une autre zone ne comptent pas.
- Une charge plus prudente (une reprise après une pause) passe devant.
- La carte ne se repose pas pendant la remontée : une marche proposée ne revient qu'après un progrès (inchangé).
- **« Une série de moins » ne change pas** : elle dure jusqu'au prochain progrès.
- La phrase d'une charge allégée : « Moins lourd cette fois, sans dégressive, puis tu remontes. »

**Remplace**, pour les deux modes qui changent la charge, « active jusqu'au prochain progrès » du §14.9 (174, 26/10/2026).

**Les anciens paris** : aucun « Alléger » en base le 26/12/2026. Un pari accepté sans charge écrite n'allège aucune charge.

**Le code** : `Moteur.allegementDuJour` (ce que la marche demande aujourd'hui), `Moteur.chargeAllegeeFaite`, lue par `marcheAvecSonHistoire` (app.js). Mutations : `tests/banc/mutations-alleger-une-fois.json`.

**Rejoué dans l'app** : squat 87,5 → 82,5, puis 82,5 avec un essai à 85 ; squat 35 → 32,5, puis 32,5 avec un essai à 35.

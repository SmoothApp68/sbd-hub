# La charge trouvée est celle d'où l'on repart

Complète : MOTEUR-PROGRESSION-V2.md (§4.1, §7.2, §7.6, §9.42) et le delta 2026-12-24-essais-guides.md

**Racine.** Pendant une recherche de charge, le coach fait monter puis descendre la charge exprès. La séance d'après la relisait comme une
séance ordinaire : trois charges différentes et aucune zone d'avant, la séance était neutre et tout repartait de la barre vide (20 × 8,
25 × 5, 22,5 × 8) ; ou l'essai le plus léger passait pour une chauffe et la charge la plus lourde gagnait, même ratée (20 × 10, 27,5 × 6,
25 × 10 : on repartait de 27,5).

- **La règle.** Une séance de recherche se lit par la recherche : sa charge de travail est la charge trouvée, par la lecture de l'écran
  (`Moteur.issueDuCalage`), posée dans le contrat de séance (`contratDe`, `chargeDeLaRecherche`, `seanceDeRecherche`). La consigne, la fin de
  séance, le compteur et les bilans lisent ce contrat. Une série plus lourde, ratée, est un essai.
- **Ce qui dit qu'une séance est une recherche** : le geste `calage_question`, écrit à la première série validée sous recherche, première fois ou
  recherche rouverte. Il porte maintenant la visée (`vise`), que la base ne garde sur aucune série. Un import n'en a pas ; une séance d'avant ce
  jour non plus : rien ne change pour elles.
- **Une série plus légère faite après ne remplace jamais une charge plus lourde qui a tenu** (100 × 10, puis 80 × 10 : 100), à l'écran comme à la
  séance d'après ; et « Un essai de plus » ne propose jamais plus léger que ce qui a tenu.
- **Une charge trouvée ne rouvre pas la recherche** à la séance suivante (`chargeARechercher`) : la consigne ordinaire part de là.
- Pas trouvée : la lecture d'avant. Rien n'est écrit en plus : une séance corrigée après coup se relit telle qu'elle est.

Tests : `tests/unit/v2-essais-guides.test.js`, mutations `tests/banc/mutations-charge-trouvee-repart.json`.

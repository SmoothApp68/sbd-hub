# La charge du jour : un choix plus léger reste plus léger, et les contrôles jugent la charge d'avant ce choix

Complète : MOTEUR-PROGRESSION-V2.md (§9.9, §9.18, §9.40), REGISTRE-INVARIANTS.md (I15, I32, I321).

Entre la consigne figée à l'ouverture et la ligne affichée, une règle ou un choix peut changer la charge : la semaine allégée, « plus léger aujourd'hui » (la veille d'une
activité), « un cran dessous » (la carte des paris manqués), « alléger » (la 4e marche), « Tenter » après un zéro.

## 1. Le défaut à l'écran

Après plus de douze semaines, un squat à 45 kg × 5 revient à 42,5 kg. La personne a noté un football la veille et choisit « Squat plus léger aujourd'hui » : la carte annonçait
40 kg, les lignes demandaient **45 kg**, la charge d'avant la coupure. Sur 72 retours essayés (40 à 140 kg, 2 à 5 reps, trois sortes de coupure), 12 étaient dans ce cas, tous
sous 50 kg : un cran de 2,5 kg y pèse plus de 5 %.

**La cause.** Le repli de la reprise (10 % au plus sous la charge de travail, `repliDeReprise`) se posait deux fois : à la source (`consignePour`) et de nouveau dans le plan
(`consigneFigee`), par-dessus le choix du jour. Au-delà de 10 %, la seconde fois remontait à la charge de travail. Cette seconde étape servait aux consignes calculées avant le
27/09/2026 ; sur 31 040 reprises longues sorties du moteur, elle n'en change aucune. Elle avait déjà reçu deux exceptions (`reprisePlancher`, `retrouve`).

**La règle.** Le repli se pose à la source, une fois. `consigneFigee` est retirée ; le plan joue la consigne qu'il reçoit.

## 2. Le « ≈ » suit la charge

Un choix du jour remplace la ligne : si la charge d'avant était approchée (« ≈ 32,5 kg »), la phrase du « ≈ » part avec elle (I61), comme pour « alléger ».

## 3. Les contrôles

- `Plan.chargeAvantLesGestes` défait les gestes du jour, du dernier posé au premier, avec la trace que chacun laisse sur la consigne.
- **I32** (séance raccourcie) compare cette charge-là à la consigne de la séance complète, et vérifie que la ligne dit bien la charge que le geste a posée. Il sonnait à tort en
  semaine allégée et sous « un cran dessous ».
- **I321** (la charge qui redescend) et **I15** (le repli de la reprise) lisent la même charge.
- Rien n'est exempté : une charge changée par la coupe, une reprise trop basse ou un recul faux sonnent toujours.

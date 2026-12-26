# Des écrans plus légers, la suite : Mon parcours, le Profil, l'éditeur de routine (26/12/2026)

Complète : ECRAN-PROFIL-V1.md

Même demande d'Aurélien que `2026-12-26-ecrans-legers.md`. Maquette validée le 26/12 (« Oui, les trois écrans »). Aucun calcul, aucune charge, aucune donnée ne change.

## Mon parcours

| Avant | Maintenant |
|---|---|
| une carte par grand mouvement, avec dates, pied et légende | une seule carte, un filet entre chaque ; « depuis … » une fois dans le titre si c'est le même mois pour tous |
| chaque muscle, comparable ou non | une ligne par muscle comparable ; les autres dans une seule ligne qui s'ouvre |
| rapports de force dans leur section | les dernières lignes de « Mes équilibres » |
| les équilibres sans écart, un par un | « Les autres · rien à signaler », qui s'ouvre |
| « Prends l'autre bout » (levier), la phase et le compte de pesées | retirés : la phase se règle dans Mon coach, la tendance du poids se lit dans Mesures |
| la méthode en bas de page | « Comment c'est calculé », fermé |

Une carte d'équilibre dont la seule proposition est un ajout pose sa question en une phrase (`demande`) et son bouton dit « Ajouter ». Le « N autres » de l'accueil mène
directement à « Mes équilibres ».

## Le Profil

- « Mon coach » et « Mon programme » sont deux pages (`/profil/coach`, `/profil/programme`). L'adresse dit laquelle est ouverte, rien d'autre ne le retient. Les groupes de
  Réglages restent repliés sur place.
- Mon coach commence par « Mon but », puis « Ce que fait le coach » : une ligne par réglage (le coach, mon rythme, ma phase). Toucher la ligne ouvre la section entière dans une
  feuille, avec sa phrase et sa note.
- « À compléter » est une ligne qui compte les réponses manquantes ; sa feuille les liste.
- Une carte réunit la vitrine, « Mon niveau et mes succès » et « Voir comme les autres me voient ». La tuile « Niveau » disparaît.
- Les trois totaux (séances, séries, d'historique) passent sous le graphique, sur une ligne.

## L'éditeur de routine

- Chaque exercice est une ligne : son nom, « 4 × 8 · repos 2 min 30 », sa zone, sa note. Le toucher l'ouvre sur place ; un seul est ouvert à la fois. Un superset s'ouvre en entier.
- Un exercice ajouté arrive ouvert. L'exercice ouvert est tenu par `exoOuvert` (son rang) ; changer de routine, supprimer ou ranger le referme.
- « Dupliquer » et « Supprimer la routine » vont dans le « ⋯ » du haut.
- La ligne « CHARGE × REPS » ou « REPS SEULES » au-dessus des séries part ; elle reste quand elle apprend quelque chose (temps, distance, lest, superset mêlé).
- La note du bas tient en une phrase : les reps sont des repères, en séance le coach propose les siennes.

Un exercice qui s'ouvre et une page du Profil qui arrive ne prennent pas le second toucher d'un double toucher (`attendreUnNouveauToucher`).

Règle : `.claude/rules/ecrans-legers.md`. Test : `tests/unit/v2-ecrans-legers-suite.test.js`.

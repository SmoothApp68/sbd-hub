# La durée d'une séance de reprise : la carte dit la séance qui sera créée

Complète : MOTEUR-PROGRESSION-V2.md (§9.18, §14.4), REGISTRE-INVARIANTS.md (I32), `deltas/2026-12-23-reprise-moins-de-series.md` (§6).

**Le défaut.** Après plus de douze semaines, sur « Oui » à « On repart en douceur ? », la séance créée garde 2 séries sur 3. L'accueil, la page Programme et la fiche
d'une routine annonçaient encore la routine entière : « 3 exercices · 9 séries » et la durée de 9 séries, pour une séance de 6.

## 1. La règle

- **Une seule lecture** : `seriesGardeesAuRetour` (app) joue le plan d'une séance d'aperçu, comme pour les chauffes, et lit `consigne.retourSeries` par exercice. Aucun
  seuil, aucune part ne se recopie. Sans « Oui », rien ne se calcule.
- `Moteur.structureDuRetour` pose ce compte sur la structure (la grosse série d'abord, puis les premiers reculs : `garderLesSeries`, la découpe de la semaine allégée).
- **La carte dit la séance du jour** : le nombre de séries (`seriesEnMoins`), la durée, et ce qui en dépend (« Ça varie », « Moins en ce moment », les durées proposées).
- **La fiche d'une routine** le dit aussi sous chaque exercice concerné : « Aujourd'hui : 2 séries au lieu de 3 » (la phrase de la fiche pendant une séance).
- **Une seule réduction** : en semaine allégée, la carte lit la semaine allégée, comme la séance.
- Un exercice ajouté par la semaine n'est pas dans la routine : il garde ses séries, comme à la création.

## 2. « J'ai peu de temps » le jour du retour

- La coupe part de la séance du jour, elle ne retire donc que ce qu'il faut. La **base** des règles de séries reste la routine complète (`raccourcie.complet`) : jamais
  60 % de 60 %. La séance du jour voyage à côté (`raccourcie.duJour`, seulement ce jour-là) ; I32 juge le premier exercice sur elle.
- Les lignes de la reprise partent alors avec la coupe : le geste du coach (`reprise_series`) se note à la création, un par exercice réduit.

## 3. La cause plus profonde, trouvée en corrigeant

Un aperçu (accueil, widget) se calcule sous un identifiant fixe, et deux valeurs gelées par séance, la prudence et « débutant », n'étaient ni mises de côté ni rendues par
`avecEtatDeRejeu`. Le premier aperçu les gelait pour tous les suivants : un « Oui » répondu ensuite n'entrait dans aucun aperçu tant que l'app restait ouverte, et le
widget écrivait la séance entière. Elles suivent maintenant le même chemin que la phase, l'objectif et les priorités.

Et la carte « Prochaine séance » se redessinait AVANT que la réponse soit posée au profil (`noterLaReponse`) : la réponse se pose d'abord, le dessin suit au même toucher.

Tests : `tests/unit/v2-reprise-duree-dite.test.js`, `tests/unit/v2-peu-de-temps.test.js`, banc `reprise-accueil` (la question, « Oui », la carte, la fiche, la séance créée). Mutations : `tests/banc/mutations-reprise-duree-dite.json`.

---
paths:
  - "v2/js/seance.js"
  - "tests/unit/v2-fin-de-seance-du-jour.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-fin-de-seance-machine-prise-et-seance-relue.md"
---

# La fin de séance ne propose que ce que la personne a voulu

(24/12/2026, `v2-atelier/specs/deltas/2026-12-24-fin-de-seance-machine-prise-et-seance-relue.md`.)

- **Une séance relue de la base ne sait plus ce qui était prévu** : la base ne garde que les séries validées. UN fait, posé par `Seance.reprendre`, UN
  prédicat, `Seance.relueDeLaBase` ; tout lecteur qui compare une séance en cours à sa routine le lit et se tait (`ecartsRoutine`, la fiche de la
  routine). Jamais une lecture directe du champ (garde d'architecture).
- **Ce qui tient une place pour ce jour-là n'est pas un écart** : le dépanneur de « Machine prise », la marche d'en dessous d'une figure en reprise, et
  ce qui en descend (`placesTenuesPourLeJour`, lue par `Seance.exercicesPourLaRoutine`). La ligne de routine reste telle quelle dans ce que
  « Modifier ma routine » écrirait ; « Plus tard » ne change pas son rang. Un vrai « Remplacer » continue de proposer.
- **Un retour ferme la suite** : revenir à l'exercice d'où les gestes étaient partis (la machine se libère) lui rend sa propre place. Un exercice
  de la routine présent dans la séance n'est JAMAIS dit « retiré » ni sorti de ce que « Reporter » écrirait (la garde joue toutes les suites de
  trois gestes).
- **Une ligne ne se tient qu'une fois** : par son propre exercice s'il est dans la séance À SA PLACE, sinon par le premier qui la tient pour ce
  jour-là (A libéré peut dépanner B pendant que X tient encore la place de A). Que des « Machine prise », d'où qu'elles partent : la fin n'a rien à
  dire. Une règle de gestes se joue sur des suites parties de PLUSIEURS lignes, pas d'une seule.
- **Une place est le fait d'un exercice arrivé par un geste, tant qu'il est dans la séance** : elle se lit sur l'exercice (`arriveParUnGeste`), jamais
  sur son nom seul. Parti puis ajouté par la personne, c'est un ajout, et la fin le dit ; quitté avec des séries faites, il est resté et garde sa
  place. L'exercice d'origine revenu par « Ajouter » pendant que son dépanneur est encore là tient sa ligne, repos et note gardés. Une règle de
  gestes se joue aussi avec « Ajouter », et avec une série faite avant chaque geste.
- Un nouveau geste « pour aujourd'hui seulement » s'inscrit dans `placesTenuesPourLeJour` (ou dans `exercicesPourLaRoutine`), jamais dans l'écran.

Test : `tests/unit/v2-fin-de-seance-du-jour.test.js`.

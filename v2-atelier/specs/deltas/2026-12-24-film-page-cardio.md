# Le cardio a sa page dans le film, et les petites années ont la leur

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-cardio-de-la-personne.md · deltas/2026-12-24-le-film-suit-l-annee.md

Demandes d'Aurélien (24/12/2026) : « il manque le cardio, c'est trop dommage » (film des charges) ; « c'est triste qu'il y ait juste un tapis qui s'allume »
(petite année) ; la randonnée validée sur image, puis « Oui, anime-la » ; « faut rien faire en dur, c'est vraiment tout ajustable ».

## La page cardio : l'escale

- **Ce qu'on voit** (la montagne et les textes : remplacés par `2026-12-25-la-montagne-de-l-annee.md`) : un chemin s'allume du départ à l'arrivée au rythme des séances, chacune y plante son fanion (au-delà de 60, un fanion en porte plusieurs), le compteur monte avec
  la lumière. Trois paysages : la montagne, la route (au guidon pour un vélo), le lac (l'avant du bateau pour le kayak et le rameur).
- **Le choix** : la table `PAYSAGES` (`v2/js/annee-film.js`), par exercice. Un exercice absent de la table (un sport, une machine, un exercice à la personne) a la route, sans engin, et
  son nom à l'écran.
- **Ce qui est compté** : l'exercice de cardio qui a pris le plus de temps (`bilan.cardioDeTete`), séance par séance (`sorties`). La montée si CHAQUE séance la porte, sinon les kilomètres
  si chacune les porte, sinon le temps : jamais un total où il manque des séances. Aucune mesure commune à toutes : pas de page, le temps total reste dit à la fin. En dessous de 10 km, des mètres. Un sommet connu (mont Ventoux, mont Blanc, Everest) ne se dit que dépassé.
- **Où** : posée par `montage.js` au milieu du film des charges, après les muscles, ou à la place du cardio dans « Le poids de l'année ». Là, une machine que la salle du film dessine déjà
  (tapis, vélo) garde sa scène : jamais les deux. Le chrono de la salle est retiré, il n'a plus de cas.
- Sous une demi-heure de cardio dans l'année, ou sans le détail des séances : pas de page.
- Elle dessine avec la carte graphique du film (pas de contexte 3D de plus) ; la lumière et les ombres du relief sont cuites une fois dans une image.

## « Le poids de l'année » pour les petites années

- **Une pièce pèse au moins 5 kg** (1 kg seulement sous 900 kg dans l'année). La pile est moins profonde quand il y a peu de plaques, pour rester assez haute et porter les noms.
- **Autant d'haltères que de poids soulevé aux haltères** (`Bilan.volumeDetail(...).halteres`, `bilan.tonnes.halteres`), et leur poids est écrit. Aucun haltère sans série aux haltères. Quand
  presque tout est fait aux haltères, il ne reste pas de pile pour porter les noms des muscles : tout est en plaques, et l'écran ne parle pas d'haltères.
- **Sous 10 t, le compteur monte en kilos** : en tonnes, il sautait de 1 à 2.
- **Une lumière du cardio** (un tapis, un repère) vaut dix minutes jusqu'à 4 h dans l'année, une demi-heure jusqu'à 12 h, une heure jusqu'à 180 h, puis des heures entières. L'écran le dit.

Le film reste fermé. Tests : `tests/unit/v2-film-de-l-annee.test.js`, `tests/unit/v2-bilans.test.js`, `tests/unit/v2-charge-effective.test.js`, `tests/banc/mutations-film-cardio.json`,
banc `tests/banc/film-annee.js` (personnes inventées de `fixtures/film-personnes.js`).

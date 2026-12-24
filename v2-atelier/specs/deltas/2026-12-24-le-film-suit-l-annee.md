# Le film de l'année suit ce que la personne a fait

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

Décision d'Aurélien (24/12/2026) : « le but, c'est de se caler sur ce que les gens font ». Le but coché ne choisit plus le film.

| Ordre | L'année | Le film |
|---|---|---|
| 1 | ≈ 280 t et plus, une barre dont la charge a battu tout ce qui précède, une avancée à la barre ou à la machine, des médailles | le film des charges (`charges`) |
| 2 | 2 t et plus, deux muscles et plus, trois écrans et plus | « Le poids de l'année » (`poids`) |
| 3 | le reste | les écrans d'avant (`bilan3d.js`) |

## « Le poids de l'année » (`v2/annee/masse.js`, `masse-son.js`)

Dans une salle de machines, tout ce qui a été soulevé se range en plaques et en haltères sur une seule machine, qui se soulève.

- Une pièce pèse un poids rond qui suit l'année (`kgParPiece`, 10 000 pièces au plus) : une petite année remplit la salle autant qu'une grosse, et l'image dit
  le poids d'une pièce. La part de plaques et d'haltères est un décor : l'app ne compte pas les tonnes par matériel.
- Les muscles vont du moins au plus travaillé, deux à huit. Une petite part garde de quoi lire son nom.
- L'exercice qui a avancé se joue sur la pile de la machine, la paire d'haltères ou la barre ; le cardio, sur un vélo, à partir de 30 minutes dans l'année et dit à la minute ; les médailles, sur le râtelier.
  Une scène que l'année n'a pas ne se joue pas, et le film est plus court (de 33 à 49 s).
- Au plus 30 haltères dorés et 180 repères autour de la roue sont dessinés ; les nombres écrits, eux, sont toujours les vrais.

## Ta silhouette

Le film des charges montre une statue. Quand la personne n'a dit ni homme ni femme (profil, dessin des muscles), l'écran de départ propose « Ta silhouette :
Homme / Femme ». C'est facultatif : « Lancer » marche sans répondre. Le choix se garde sur le téléphone, par le réglage qui existe déjà (`poserSilhouette`).

## Le contrôle

`tests/banc/fixtures/film-personnes.js` : neuf personnes inventées, très différentes. Le banc vérifie pour chacune son film, ses chapitres, que chaque scène
dessine et qu'aucun texte n'est coupé (`CAPTURES=<dossier>` : les images). Le film reste fermé (`FILM_DE_L_ANNEE_OUVERT`) tant qu'il n'a pas été vu fluide sur
un vrai téléphone.

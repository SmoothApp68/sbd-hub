# « Ça ne va pas avec cet exercice » (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Maquette « Savoir quoi faire à la salle », version 4, validée par Aurélien le 25/12/2026. Suite de `2026-12-25-fiche-des-machines.md`.

## Pour qui

Quelqu'un qui débute, devant une machine jamais faite, et qui ne peut pas ou ne veut pas s'en servir. Sans issue visible, il saute l'exercice ou s'en va. Les menus « ⋯ » ont déjà
« Machine prise » et « Changer d'exercice », mais il faut savoir qu'ils existent, puis choisir dans une longue liste.

## Ce que ça fait

- Le lien vit dans la fiche ouverte (et sous « Laquelle ressemble à la tienne ? »), et part avec elle. Il n'y en a qu'un à la fois.
- Il ouvre trois sorties : « Elle est prise », « Absente de ta salle », « Pas à l'aise dessus ». Une quatrième, « Ce n'est pas ce modèle », seulement quand la machine en a plusieurs ;
  elle remplace le bouton qui était dans la fiche. L'app ne demande jamais pourquoi, et la réponse n'est écrite nulle part.
- « Elle est prise » ouvre la feuille « Machine prise », sans changement.
- Les deux autres montrent UN remplaçant avant tout geste. « Remplacer » change la séance du jour. « Garder la machine » ne change rien. « Un autre exercice » ouvre le catalogue.
- La case « Remplacer aussi dans ton programme » n'est jamais cochée d'avance. Elle dit ce que chaque séance recevra : si le remplaçant y est déjà, un autre est pris, et la case le dit.
  Cochée, la machine et ses autres modèles rejoignent les exercices écartés, sinon « Refaire mon programme » les ramènerait. La case le dit. On les reprend dans Profil, « Exercices écartés ».
- « Annuler » (quelques secondes) rend la séance, les routines, les écartés, et retire le geste noté. Il s'en va
  dès que quelque chose a bougé (une série faite, un autre remplaçant) : il n'en rendrait que la moitié.
- « Juste un carnet » : le coach ne propose rien. Le catalogue s'ouvre.
- Case non cochée : c'est un « Remplacer » ordinaire, la fin de séance propose de le reporter sur la routine.

## Quel remplaçant

1. Ce que la personne a déjà fait du même mouvement, le plus récent d'abord : l'ordre de « Remplacer ». Jamais une barre, ni une variante de la même machine.
2. Sinon la table `A_LA_PLACE` de la fiche, le premier qui est libre : au catalogue, avec son matériel, ni écarté, ni déjà dans la séance ou dans sa routine (retiré aujourd'hui, il y a déjà sa ligne).
3. Sinon le catalogue s'ouvre.

Pourquoi une table et pas l'ordre de « Remplacer » : essayé sur le vrai catalogue, il met en tête d'autres modèles de la même machine (presse pieds bas à la place de la presse, une jambe
à la place de la leg extension), ou un geste plus dur (hip thrust sur une jambe). Juste pour qui connaît la salle, faux pour qui n'a pas la machine ou n'est pas à l'aise. Le texte d'une fiche
est écrit à la main pour un débutant ; ce qu'on met à sa place aussi. La table est une pratique de coachs, pas un résultat d'étude.

## Où c'est

`THFichesMachines.sorties`, `aLaPlace`, `memesMachines`, `motsDuProgramme` (mots et table) ; `app.js` : `remplacantDeLaFiche`, `mettreALaPlace`, `annulerLeRemplacement`, et
`remplacerDansLesRoutines`, partagée avec le choix du modèle ; `Seance.defaireLeRemplacement`.

Tests : `tests/unit/v2-ca-ne-va-pas.test.js`, banc `tests/banc/fiche-machines.js`.

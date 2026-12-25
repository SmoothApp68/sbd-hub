# La barre se recharge, et trois corrections du film

Complète : BILANS-V1.md (film de l'année, film du Winter Arc). Retours d'Aurélien du 25/12/2026, après avoir vu son film sur son téléphone.

## La barre se charge comme à la salle

Le film posait l'écart par-dessus ce qui était déjà là : un disque de 5 kg devant un disque de 1,25 kg. Personne ne charge une barre comme ça. Désormais :

- **une seule règle**, `THRendu.planCharge`, déjà lue par les écrans d'avant ; `recharger` (`v2/annee/depart.js`) la lit pour le film des charges, « Le poids de l'année » et le Winter Arc ;
- on retire d'abord ce qui gêne, du bout vers la butée, puis on enfile du plus gros au plus petit ; ce qui n'a pas à bouger ne bouge pas ;
- un disque retiré qui revient n'est pas gagné : il garde sa couleur (`revient`), seul ce qui arrive est ocre, ou brûlant dans le Winter Arc ;
- quand le plus gros disque part, ou qu'un plus gros arrive, une barre au sol n'a plus rien pour la porter : elle attend sur deux cales (`Objets.cales`) et ne roule pas dans l'allée ;
- sans rien à retirer, le temps du film ne change pas ; sinon le choc, le texte, la prise et le son attendent la fin de l'échange (`Barres.heureDuChoc`, `m.retrait`) ;
- un écart plus fin que les disques de la salle (une charge notée en livres) se montre par le plus petit d'entre eux : le film ne s'arrête plus pour ça ;
- beaucoup de disques se suivent de plus près (`pasDe`) : l'échange garde la même durée, et le collier est serré avant que la barre parte.

Un lest pend d'un seul tenant à sa chaîne : là, on ajoute à ce qui pend déjà (`disquesPour`), c'est juste.

## L'essai de vitesse ne se voit pas

Avant le bouton, le film dessine quelques images de ses scènes les plus lourdes pour mesurer le téléphone. Il les dessinait à l'écran : des extraits clignotaient. La toile est cachée (`film.css`)
et ne se montre qu'avec la première image du film (`montrer`, `lecteur.js`). Le Winter Arc a le même lecteur.

## Une page ne raconte pas celle qui suit

L'écran des muscles finissait par « Et 14 h de cardio, surtout : randonnée » juste avant la page de la randonnée. La ligne ne se dit plus que si aucune page cardio ne suit (`cardioEnMots`).

## Le tour de table

- **La charge d'avant se lit sur la barre d'avant** : le chiffre s'efface quand le premier disque sort, le nouveau s'écrit quand le dernier est posé. Entre les deux, le nom de l'exercice seul. « Le poids
  de l'année » et le Winter Arc y prennent environ une seconde de plus, seulement quand il y a quelque chose à retirer.
- Un exercice à un bras se montre avec un seul haltère (`salleAvance.paire`).
- « 1 médaille », puis « 2 médailles » : le mot suit le nombre affiché.
- Un exercice s'écrit d'une seule façon dans les deux films (`enTitre`) : « Développé couché », « Tapis roulant ».
- La phrase de la montagne se lit sur un ciel clair. Le Winter Arc s'ouvre sur « Départ le 9 décembre » : il se regarde en janvier, une fois fini.

Tests : `tests/unit/v2-film-barre-et-annonces.test.js`, `tests/banc/film-annee.js`.

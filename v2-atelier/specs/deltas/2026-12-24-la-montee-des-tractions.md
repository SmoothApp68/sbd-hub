# La montée des tractions, au milieu des deux films

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

Demande d'Aurélien du 24/12/2026 (« il reste à faire les mix ») : jamais un film par combinaison, une scène commune.

- **Quand** : les tractions de l'année, posées bout à bout, dépassent la tour Montparnasse (209 m, donc à partir de 419). Un barreau = une traction = 50 cm
  environ : une convention, l'écran dit « environ » et « ≈ ».
- **Ce qui compte** : `Modele.estTractionSansAide`, sur les séries de travail (`bilan.tractions`). Lestées comprises ; ni machine, ni élastique, ni aide, ni négatives, ni sautées.
- **Où** : dans « Le poids de l'année », avant la dernière levée ; dans le film des charges, entre les médailles et la charge la plus lourde. Seize secondes de plus.
- **Comment** : `v2/annee/montage.js` assemble deux films qui ne se connaissent pas. Chacun a son canevas, le film autour s'arrête à son heure `COUPE` et repart de là, image et son.
  `Film` et `Son` deviennent l'ensemble : le lecteur, la photo et la vidéo n'en savent rien. L'essai de vitesse mesure aussi trois images de la montée.
- **Les lieux** : `REPERES` (`annee-film.js`), des hauteurs connues ; un lieu n'est nommé que si l'échelle le dépasse vraiment.
- Le cardio du « Poids de l'année » a le bruit de ce qui se voit : les pas du tapis, la roue du vélo, la seconde du chrono.

## Calisthénie : l'ascension entière

- **Quand** : l'année est au poids du corps (`Bilans.faitDeTete`, mode `reps`, la règle des écrans) et ses tractions dépassent la même hauteur. Jamais le but coché.
- La figure, la série d'affilée et les records n'ont leur scène que s'ils existent et ont avancé (`HEURES`, `SAUTS` dans `ascension.js` : l'heure saute le passage). La figure n'est
  dessinée que pour la figure entière (`POSES`) : un front lever groupé n'est pas un front lever.
- `bilan.tractionsDAffilee` (sans lest, avant l'année et pendant) et `bilan.tenues` (la première séance de l'année, la plus longue) : des faits, aucun écran d'avant ne les lit.
- Une année au poids du corps sans assez de tractions garde les écrans d'avant.

Tests : `tests/unit/v2-film-de-l-annee.test.js`, `tests/unit/v2-tractions-sans-aide.test.js`, `tests/banc/film-annee.js`.

# La montagne de l'année, et les paysages plus calmes

Complète : BILANS-V1.md · deltas/2026-12-24-film-page-cardio.md (dont elle remplace « ce qu'on voit »)

Aurélien, 24/12/2026, films vus : « les mouvements rendent ça illisible », « on se rend pas compte du cumul de d+ », « on voit pas ce que chaque rando apporte », « on compare à une montagne
connue ». Image de l'Everest gravi étape par étape : « incroyable ». Puis : que tout le monde ait ce niveau. Le film reste fermé.

## Pour tous les paysages

Trois textes, jamais ensemble : combien de fois ; le total, une fois tout arrêté ; le reste. Aucun compteur, aucun chiffre pendant que ça bouge. Un seul mouvement, calme. Le son : le vent,
une note par sortie, un accord à l'arrivée.

## La montagne (`v2/annee/escale-montagne.js`)

- **Une image calculée une fois, le reste en direct.** L'image (`sommet-<cle>.webp`, 50 à 90 Ko) est la même pour tous et ne porte aucun chiffre ; on n'en charge qu'une. L'app y trace le chemin,
  un camp par étape, ce qu'elle ajoute (« + 499 m »), le total. Une hauteur dans l'image est une altitude : 0 m en bas, le sommet toujours à la même place.
- **Quelle montagne** (`montagneDe`) : la première que l'année ne dépasse pas de plus d'un dixième ; un petit dépassement continue en lumière au-dessus du sommet. Au-delà de l'Everest, on
  repart du pied : « 2 fois l'Everest, et 2 302 m de plus ».
- **Une étape par sortie**, dans l'ordre. Plus de vingt-quatre : une par mois. Chacune se trace, s'arrête, puis se lit ; les trois premières et la plus grande ont plus de temps. La montée dure
  douze secondes au plus, quel que soit le nombre d'étapes.
- **Sans montée notée sur chaque sortie** : le même chemin, en kilomètres (sinon en temps), sans nom ni hauteur de montagne.

Hauteurs lues le 25/12/2026 : montagne de la Table 1 086 m (Maclear's Beacon, en.wikipedia.org), Ventoux 1 910 m (IGN, echodumardi.com, 2020), Canigou 2 785 m (2 784,70 m, géomètres-experts,
L'Indépendant, 24/06/2024), Fuji 3 776 m (stat.go.jp), mont Blanc 4 807 m (linfodurable.fr), Kilimandjaro 5 895 m, Everest 8 849 m (rtbf.be, 2020). L'Etna est évité : sa hauteur change souvent.

Fabrication : `v2-atelier/outils/sommets/`. La source du relief est citée dans les Crédits. Tests : `tests/unit/v2-film-de-l-annee.test.js`, banc `tests/banc/film-annee.js`.

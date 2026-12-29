# La première ouverture (29/12/2026)

Complète : 2026-12-26-partage-et-arrivee.md · ECRAN-PROFIL-V1.md

Demande d'Aurélien (28/12) : « des trucs de chargement, je suis pas sûr qu'on en ait partout ». Maquette relue par le designer, validée le 29/12 à une
condition : « faut pas que quand ça s'ouvre on voit l'appli (la barre avec les onglets) ».

## Le problème

Rien en cache, l'app montrait un fond noir et la barre d'onglets, sans un mot, jusqu'au dernier des 90 scripts. Mesuré sur une copie construite comme en ligne
(scripts réduits, compressés, processeur ralenti quatre fois, une mesure par réseau) :

| | Avant | Après |
|---|---|---|
| Quelque chose à lire, 4G lente (1,6 Mbit/s) | 7,3 s | 1,0 s |
| Quelque chose à lire, 4G correcte (9 Mbit/s) | 1,8 s | 0,3 s |

L'app elle-même n'est pas prête plus tôt.

## La règle

- **La barre d'onglets naît cachée** (`index.html`). Seul `montrer` la rend, dans le même geste que l'écran. À aucune image elle n'est là sans écran de l'app.
- **Un visiteur** (ni compte, ni invitation, ni code attendu, à une adresse que `Arrivee.souvre` accepte) voit la vraie page d'arrivée tout de suite. L'app la
  reprend sans la redessiner : même titre, même image, même position (`Arrivee.rendre` ne redessine pas une vue identique).
- **Un bouton touché trop tôt** dit « Un instant… » ; après 3 secondes, une barre et « L'app se charge, la suite s'ouvre toute seule. ». Le dernier touché
  s'ouvre dès que l'app est prête.
- **Tous les autres** : « L'app se charge. La première fois seulement. » et une barre qui suit les scripts reçus, pas avant 0,6 s. Si le téléphone a déjà l'app
  (service worker en place), pas avant 2 s et sans « La première fois seulement. ».
- Après 8 s, « Ça prend du temps, mais ça avance. », seulement si un script est arrivé dans les dix dernières secondes. Plus rien pendant 30 s : l'écran
  « Réessayer » ; si l'app arrive quand même, elle reprend l'écran. Le temps passé
  téléphone verrouillé ou app en arrière-plan ne compte dans aucun de ces délais.
- **Une invitation** : « Je regarde ton invitation… » se dit sur ce même écran, seul le texte change.
- Au moindre doute, l'attente et non la page d'arrivée : l'app décide ensuite, comme avant.

`ouverture.js` et ses cinq sources (`config`, `client`, `auth`, `routeur`, `arrivee`) se chargent juste après `secours.js`. Tout reste en `defer`.

Tests : `tests/unit/v2-premiere-ouverture.test.js`, scénarios F de `tests/banc/arrivee-ecran.js` (l'écran relevé à chaque image).

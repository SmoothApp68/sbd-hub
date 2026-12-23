# La vidéo part à la première image dessinée, et une vidéo figée ne se partage pas (23/12/2026)

Complète : BILANS-V1.md

## Ce qui se passait

Sur GitHub, le contrôle de la vidéo du bilan de l'année échouait parfois : l'enregistreur rendait 0 octet. Nous avons d'abord cru à une machine en
panne. Une sonde sur six machines a montré l'inverse : le défaut était dans l'app.

L'écran 3D rend sa première image tout de suite, mais la carte graphique la dessine encore : 0,7 s sur un ordinateur, 6 à 9 s sur une machine sans
carte graphique. L'enregistrement partait pendant ce temps, devant une page figée. Et le départ construisait la scène trois fois.

| Sonde, six machines GitHub | Vidéos réussies |
|---|---|
| avant (l'enregistrement part à la première image reçue) | 1 sur 12 |
| maintenant (il part à la première image dessinée) | 24 sur 24, 34 à 51 images chacune |

Un défaut voisin, corrigé le même jour : sur un appareil très lent, une vidéo de une à cinq images (quelques Ko) était annoncée « prête ».

## La règle (`filmer`, dans `v2/js/bilan3d.js`)

- L'écran repart de son début et y attend (`pause`). Sa première image arrive, l'hôte la pose et en lit un point : cette lecture attend qu'elle soit
  vraiment dessinée. L'enregistrement part alors, et l'écran reprend (`reprendre`, jamais `jouer`, qui reconstruirait la scène).
- Le même écran qui repart ne reçoit plus « arret » : « jouer » suffit.
- Une seule garde, `veiller`, réarmée à chaque image reçue. Première image absente après 20 s (`ATTENTE_CLIP`), ou plus aucune pendant 4 s
  (`GEL_CLIP`) : le clip s'arrête. Moins de 0,75 image par seconde sur tout le clip (`IMAGES_PAR_SECONDE_MIN`) : il ne se partage pas.
- Dans les trois cas le bouton dit « Vidéo impossible ». L'image reste proposée.

Ces trois nombres sont des conventions, posées d'après des ordinateurs ralentis (6 images et plus par clip : regardable), pas d'après un vrai téléphone.

## Le banc (`tests/banc/bilan-annee.js`)

Un échec de la vidéo est un échec, sans excuse de machine. Il écrit ce que la page a fait (images reçues, dessins par seconde, plus long trou). Deux
contrôles de plus coupent les images en route et dès le départ.

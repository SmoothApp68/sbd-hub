# Une vidéo figée ne se partage pas (23/12/2026)

Complète : BILANS-V1.md

## Ce qui se passait

Sur GitHub, le contrôle de la vidéo du bilan de l'année a échoué une fois sur dix-sept : l'enregistreur rendait 0 octet. Reproduit en figeant la
machine pendant l'enregistrement. Le gel de la machine de GitHub est déduit de cette reproduction, il n'a pas été mesuré là-bas.

En le cherchant, un défaut de l'app : sur un appareil très lent, une vidéo de une à cinq images (quelques Ko) était annoncée « prête ». Et sur tous
les appareils, le clip commençait par 1,5 à 2 secondes sans la 3D, parce que l'écran reconstruisait sa scène pendant l'enregistrement.

| Processeur | Images dans le clip | Poids | Avant | Maintenant |
|---|---|---|---|---|
| normal | 33 à 37 | 200 à 240 Ko | prête | prête |
| 4 à 8 fois plus lent | 12 à 20 | 110 à 180 Ko | prête | prête |
| 10 fois plus lent (la limite) | 5 à 8 | 25 à 70 Ko | prête | prête, ou « Vidéo impossible » sous 6 images |
| 12 fois plus lent et au-delà | 4 à 5 | 10 à 11 Ko | prête, presque vide | « Vidéo impossible » |
| figé | 0 à 2 | 0 octet | « Vidéo impossible » au bout de 14 s | « Vidéo impossible » |

## La règle (`filmer`, dans `v2/js/bilan3d.js`)

- L'écran se prépare d'abord : l'enregistrement part à sa première image, puis l'écran rejoue depuis le début.
- Une seule garde, `veiller`, réarmée à chaque image reçue. Première image absente après 8 s (`ATTENTE_CLIP`), ou plus aucune pendant 4 s
  (`GEL_CLIP`) : le clip s'arrête. Moins de 0,75 image par seconde sur tout le clip (`IMAGES_PAR_SECONDE_MIN`) : il ne se partage pas.
- Dans les trois cas le bouton dit « Vidéo impossible ». L'image reste proposée.

Ces trois nombres sont des conventions, posées entre les mesures du tableau (un ordinateur ralenti, pas un vrai téléphone).

## Le banc (`tests/banc/bilan-annee.js`)

Quand la vidéo échoue, la page dit si ELLE dessinait, avec un compteur qui ne lit rien de l'app. Elle dessinait : l'app a tort, échec. Elle était
figée (moins de 3 dessins par seconde, ou 4 s sans aucun) : on rejoue une fois ; figée encore, « non vérifié, machine figée » se lit dans le résumé
de la PR, et la nuit (`BANC_NUIT`) c'est un échec. Deux contrôles de plus coupent les images en route et dès le départ.

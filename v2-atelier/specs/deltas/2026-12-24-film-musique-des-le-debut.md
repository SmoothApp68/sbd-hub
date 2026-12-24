# Le film de l'année : la musique part avec l'image

Complète : BILANS-V1.md (delta 2026-12-24-film-de-l-annee.md)

Signalé par Aurélien le 24/12/2026 : « la musique ne se lance jamais sur aucun des films dès le début ».

## La cause, mesurée

- Au toucher, l'image partait tout de suite, alors que la musique se fabriquait encore (14 s de calcul sur la machine de test) : elle rejoignait le film en
  cours de route.
- Même prête à temps, sa première seconde était presque muette (-47 puis -39 dB, contre -29 ensuite) : la nappe montait en 1,2 s et rien ne la précédait.

## La règle

- La musique se fabrique AVANT le départ : « Lancer avec le son » dit « La musique se prépare… » et s'ouvre quand elle est prête. « Lancer sans le son » n'attend
  jamais. Fabrication impossible : le bouton du son disparaît.
- Au toucher, l'image attend que le téléphone ouvre le son (1,5 s au plus) : les deux partent au même instant.
- La fabrication est plus courte : une note ne se pose qu'à l'approche de son heure (tranches de 2 s), à 24 000 Hz (2,4 s au lieu de 14 s, même machine).
  La vidéo reçoit la même piste remise à 44 100 Hz, que les encodeurs attendent.
- La première image a sa note.

Test : `tests/banc/film-annee.js` (le bouton attend, la première demi-seconde s'entend, l'image et la musique partent ensemble).

# Le navigateur garde quatre heures

Complète : `2026-12-24-film-de-l-annee.md`, CLAUDE.md §4 bis.

**Constaté le 25/12/2026**, sur le téléphone d'Aurélien : trois quarts d'heure après la mise en ligne de la #1326, le film se jouait encore dans la version d'avant (les images de
l'essai de vitesse clignotaient toujours).

- `sbd-hub.pages.dev` dit au navigateur de toujours redemander. `trainbase.dev`, la même app, passe par la zone Cloudflare, qui ajoute `max-age=14400` à chaque script, feuille et image :
  le navigateur garde le fichier quatre heures et ne demande rien.
- La coquille n'était pas touchée : `installer` télécharge déjà en `no-cache`. Mais ce qui se demande à la volée (film, bilans, 3D) passait par `fetch(req)` : la copie d'avant
  revenait, la marque la refusait dans notre cache, et l'ouverture suivante la redemandait à la même copie. La nouvelle app jouait donc l'ancien film jusqu'à quatre heures.
- Les images et les objets 3D, sans marque, se « relisaient » en arrière-plan dans la même copie.

**Règle** : dans le service worker, tout ce qui va au réseau pour un fichier de l'app y va par `auReseau` (`cache: 'no-cache'`). Le fichier inchangé coûte une réponse vide.

La première ouverture qui suit une mise en ligne joue encore la version installée, comme toute l'app ; la suivante joue la nouvelle, en entier.

**Une vérification faite sur `sbd-hub.pages.dev` ne voit pas ce défaut** : les deux adresses ne donnent pas les mêmes consignes de cache.

Test : `tests/unit/v2-coquille-concordante.test.js`.

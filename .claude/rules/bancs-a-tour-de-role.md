---
paths:
  - "tests/banc/**"
  - "tests/banc/mouvement.js"
---

# Les bancs courts partent à tour de rôle

(26/12/2026.) `tests/banc/tout.js` fait passer ses bancs dans une file, `enFile` : au plus six à la fois sur quatre cœurs (`BANC_PLACES`
pour essayer un autre nombre), le suivant part quand l'un finit. Mesuré le 26/12 : 465 s au lieu de 645 s. Un banc neuf s'ajoute à la liste sous la forme `() => lancer(…)`, jamais
`lancer(…)` : il partirait tout de suite, hors de la file.

Pourquoi : les dix-huit partaient ensemble. La première minute, la charge montait à 36 sur 4 cœurs, et la page qui dessine de la 3D sans
carte graphique restait figée plus de 30 s : « page.click: Timeout », sur deux PR sans rapport le même matin. Ce n'était pas l'app.

Un clic qui dépasse son délai ne dit pas que l'élément a disparu : une page figée donne le même message. `mouvement.js` écrit « à l'écran »
au moment de l'exception ; lire cette ligne avant de chercher une cause dans l'app. Ne jamais allonger le délai ni relancer pour passer.

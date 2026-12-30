---
paths:
  - "v2/js/partage-image.js"
  - "v2/js/arrivee.js"
  - "v2/annee/signature.js"
  - "tests/unit/v2-partage-et-arrivee.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-partage-et-arrivee.md"
  - "v2-atelier/specs/deltas/2026-12-30-bouton-de-la-liste-visible.md"
---

# Le partage et les invitations

(26/12/2026, `v2-atelier/specs/deltas/2026-12-26-partage-et-arrivee.md`.)

- **C'est l'app qu'on met en avant, jamais l'adresse du site** : dans une image, le logo et « TrainBase » (`v2/annee/signature.js`, un seul fichier). Rien d'utile sous 80 % de la
  hauteur d'une image partagée : Instagram le cache.
- **Deux liens, deux boutons** : une invitation sert à UNE personne, elle ne part jamais dans une story ni par un bouton qui ne le dit pas. Un seul chemin,
  `Annee.envoyerAvecLeLien`.
- **Une porte pour créer un compte** : `THArrivee.peutCreer`. Ouvrir à tous se fait à deux endroits en même temps, `INSCRIPTION_OUVERTE` et le contrôle du serveur.
- **Le bouton de la page d'arrivée se voit entier sans descendre** (30/12/2026), petit écran et texte agrandi compris : rien ne se met entre la phrase et lui, sauf le mot d'une
  invitation. C'est l'image qui cède (`.arr-haut`). Garde : `tests/banc/arrivee-ecran.js`, « A ter ».

Test : `tests/unit/v2-partage-et-arrivee.test.js`.

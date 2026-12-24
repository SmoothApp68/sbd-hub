# La randonnée du film, refaite de zéro : une seule montée, un seul texte à la fois

Complète : BILANS-V1.md · deltas/2026-12-24-film-page-cardio.md (dont elle remplace « ce qu'on voit »)

Aurélien, 24/12/2026, film vu : « les mouvements rendent ça illisible », « c'est très sec, repars de zéro avec juste l'idée de base ». Déroulé en trois temps validé (« Go animer »).

## Pour les trois paysages (`v2/annee/escale.js`)

- **Trois textes, jamais ensemble** : combien de fois (« 9 randonnées »), l'image est posée ; le total, une fois la caméra arrêtée ; une seconde après, le reste (« de montée · 80 km »).
- **Aucun chiffre pendant que ça bouge** : ni compteur, ni nombre de sorties qui défile. Le nom d'un sommet dépassé passe seul, sans sa hauteur, quand la montée s'éteint.
- Un seul mouvement, plus de tremblement de caméra. Le son : le vent, une note par sortie, un accord à l'arrivée ; plus de bruit de pas.

## La montagne (`v2/annee/escale-montagne.js`)

- Un sentier en forêt, à hauteur de marcheur. Puis une verticale : le regard ne tourne jamais, seulement un léger abaissement. La vitesse suit la hauteur, lente entre les arbres, large au-dessus.
- **L'arrivée est à la hauteur de l'année.** La montagne d'en face est à l'échelle du plus haut sommet dépassé (Ventoux, mont Blanc, Everest), qui finit donc en dessous. Aucun sommet dépassé, ou
  montée jamais notée : une montagne haute comme le mont Blanc, qui reste au-dessus et n'est pas nommée.
- La mer de nuages part du fond de la vallée et monte avec nous, toujours en dessous : la montagne reste visible tout le long.
- Les sapins et le poteau du départ sont des images calculées une fois (`foret.webp`, `v2-atelier/outils/film/`), dans la lumière du film. Un objet hors de l'image ne se dessine pas (`VUS`).
- `bourgeons.js` : le relief des nuages, partagé avec l'ascension des tractions.

Le film reste fermé. Tests : `tests/unit/v2-film-de-l-annee.test.js`, banc `tests/banc/film-annee.js`.

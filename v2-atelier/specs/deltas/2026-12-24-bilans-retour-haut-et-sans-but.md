# Les bilans : le retour du téléphone, le haut de l'écran, et le film sans but choisi

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

- **Le film sans but choisi.** Une personne sans but a le film comme les autres : il se choisit sur l'année vécue
  (delta 2026-12-24-le-film-suit-l-annee). Aucun but ne s'écrit pour elle, la phrase d'ouverture reste la phrase neutre, et une année qu'aucun film ne sait dire garde les
  écrans d'avant.
- **Un cadre ne se renavigue jamais** (revue des écrans, L36). Vider un écran quitté par `about:blank` ajoutait une page à l'historique : après « Ton
  année », plusieurs retours du téléphone ne faisaient rien. `bilan3d.js` pose un cadre neuf à la place (`remplacer`) ; le film retire le sien.
- **Le haut de l'écran** (L37). La croix et « Partager » : 44 px, sur la même ligne. Sur un téléphone, la scène prend tout l'écran ; 400 × 800 au plus
  ailleurs.
- **La charge et les records** (L38). Les deux colonnes de la plaque suivent leur contenu : « 102,5 kg » ne mord plus sur le nombre d'à côté.

Tests : `tests/unit/v2-film-de-l-annee.test.js`, `tests/banc/bilan-annee.js` (« Le retour du téléphone… »).

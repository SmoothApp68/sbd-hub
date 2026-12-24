# Les bilans : le retour du téléphone, le haut de l'écran, et le film sans but choisi

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md

- **Le film sans but choisi.** Une personne sans but est traitée comme Hypertrophie (décision du 13/12/2026) : sa fiche (`sans_reponse`) porte
  `filmDeLAnnee`. Aucun but ne s'écrit pour elle, la phrase d'ouverture reste la phrase neutre, et une année sans une scène du film garde les écrans
  d'avant. Forme et Calisthénie attendent leur propre film.
- **Un cadre ne se renavigue jamais** (revue des écrans, L36). Vider un écran quitté par `about:blank` ajoutait une page à l'historique : après « Ton
  année », plusieurs retours du téléphone ne faisaient rien. `bilan3d.js` pose un cadre neuf à la place (`remplacer`) ; le film retire le sien.
- **Le haut de l'écran** (L37). La croix et « Partager » : 44 px, sur la même ligne. Sur un téléphone, la scène prend tout l'écran ; 400 × 800 au plus
  ailleurs.
- **La charge et les records** (L38). Les deux colonnes de la plaque suivent leur contenu : « 102,5 kg » ne mord plus sur le nombre d'à côté.

Tests : `tests/unit/v2-film-de-l-annee.test.js`, `tests/banc/bilan-annee.js` (« Le retour du téléphone… »).

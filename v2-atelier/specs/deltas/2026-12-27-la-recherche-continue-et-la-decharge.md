# La recherche de charge continue, descend franchement, et la carte de décharge attend la reprise

Complète : MOTEUR-PROGRESSION-V2.md (§9.21, §9.42.4, §14.3, §14.4). Précise `2026-12-23-charge-trouvee.md` (« débutant seulement ») et `2026-12-25-decharge-hors-progression.md`.

## 1. La recherche continue la fois d'après, à toute ancienneté

L'écran disait « Pas encore ta charge » parce qu'elle était trop légère, puis, à un an de salle et plus, la séance suivante montait d'un cran comme si elle était trouvée : 40 kg quand la personne en porte 70. La
recherche reprend de là où elle s'est arrêtée, pour tout le monde. **Seulement si l'écran l'a dit** (`tropLegere`, lu par `issueDuCalage`) : une charge trouvée, une séance sans effort noté ou qui n'était pas une
recherche suivent la consigne ordinaire. Le débutant garde sa règle, plus large (`Moteur.chargeARechercher`).

## 2. Loin sous la fourchette, la série suivante descend franchement

Une charge impossible coûtait trois séries : 100 × 0, 95 × 0, 90 × 1. Un essai raté de loin (4 reps ou plus sous la fourchette, ou 0 rep) repart maintenant de la même charge que la séance d'après
(`chargeDuRetourDe`, une seule formule), un 0 rep lu comme une seule rep.

| 10 reps cherchées | Avant | Maintenant |
|---|---|---|
| 100 × 0 | 95 | 80 |
| 100 × 3 | 90 | 85 |
| 100 × 8 (la fatigue) | 95 | 95 |
| 95 × 10, puis 120 × 0 | 115 | 115 |
| 100 × 10, puis 100 × 4 | 90 | 95 |

- **Une charge qui a tenu n'est jamais sautée** : au plus la descente ordinaire de 5 %. La descente `D` (§9.42.4) reste donc la règle dès qu'une charge a tenu ; elle ne dit rien d'une charge qu'on cherche encore.
- Jamais sous le plus petit cran du matériel.

## 3. Après une décharge prévue, « aucun n'a progressé » attend que l'exercice ait repris

```
décharge prévue        reprise            séance normale       séance suivante
compteur gelé à 4  ──► même charge    ──► on peut monter   ──► là, la carte peut parler
                       (AVANT : la carte tombait ici et posait une seconde semaine légère)
```

Le compteur est gelé pendant la décharge et la séance de reprise redemande la même charge : elle ne peut pas progresser. Un exercice encore en reprise n'est ni déclencheur ni cité (`Moteur.repriseApresDecharge`).
Le déclenchement retenu n'est pas perdu : à la première séance d'après, un compteur au seuil ou plus suffit, sans attendre le multiple suivant. Tant que la carte est retenue, ses exercices ne reçoivent pas
d'étape isolée à sa place. « Tes séries baissent », une vraie fatigue, ne change pas.
Appuis (coachs, deux sources) : une semaine légère se juge sur la deuxième séance d'après (Barbell Logic) ; ne pas en enchaîner une autre d'office (StrengthLog). Deux séances : convention.

Tests : `tests/unit/v2-la-recherche-continue.test.js`, `tests/unit/v2-carte-apres-la-decharge.test.js`. Mutations : `tests/banc/mutations-recherche-continue-et-decharge.json`.

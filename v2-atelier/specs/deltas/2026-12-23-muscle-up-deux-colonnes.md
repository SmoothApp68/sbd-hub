# Le muscle-up en deux colonnes

Complète : MOTEUR-PROGRESSION-V2.md · ECRAN-SAISIE-V1.md

**Delta du 23/12/2026 — le muscle-up en deux colonnes (maquette validée par Aurélien ; remplace « `echelles` : une échelle fusionnée » du 15/12 et l'ordre du muscle-up du 14/12).**

« Le muscle-up doit être le niveau max », et les tractions et les dips « doivent mener vers le muscle-up » (Aurélien, 23/12).

```
                 muscle-up                      rang 4
        négatif  ·  transition                  rang 3 (tronc)
   TIRER                     POUSSER
   poitrine à la barre                          rang 2
   tractions explosives      dips barre droite  rang 1
   tractions                 dips               la base (autres échelles)
```

- **Une seule source** : le catalogue. `exercises.echelle_voie` (`tirer`, `pousser`, vide sur le tronc ; v2_183) avec `echelle` et `echelle_rang` ; la base vient de `Modele.LIENS_DE_FIGURES`.
  Le chat, le programme et la proposition de marche lisent la même échelle. Les anneaux sont une figure à part (`muscle_up_anneaux`) ; le soutien à la barre fixe sort de l'échelle.
- **L'étape ajoutée**, tractions poitrine à la barre : citée entre la traction explosive et le muscle-up par CrossFit, Gymshark, Eric Flag, BarBend et Decathlon (pratique de coachs ; aucune étude).
  L'élastique et la machine aident à faire le geste : elles se montrent si elles ont été faites, ne prouvent ni la base ni une marche.
- **Où en est la personne** : `Modele.ouEnEstPourFigure(index, figure, lire, …)` rend une prochaine étape PAR colonne, puis celle du tronc quand les deux colonnes sont faites. Les faits viennent de
  `faits.faitsDesMarches` (tout l'historique, séries de travail) et des réponses du questionnaire ; une base sans donnée se demande, elle n'est jamais comptée comme manquante.
- **La marche suivante** (§9.17 bis) monte dans sa colonne ; à son sommet, le tronc si l'autre colonne est faite, sinon la marche qui manque dans l'autre. Jamais une aide après une marche sans aide.
  La marche d'en dessous (§9.35, après 0 rep) descend elle aussi dans sa colonne : sous une traction, jamais un dip.
- **La base d'abord** (décision d'Aurélien du 16/12, Q38 B) : sans la base de la figure visée, le programme travaille la base et le dit (`phraseDeLaBase`). Sans figure visée, le front lever garde sa
  condition de 8 tractions, sinon le L-sit. Avec la base, les étapes des deux colonnes prennent à tour de rôle les jours de figure ; ni le nombre de jours, ni les séries ne changent.
- **Les repères** : les coachs lus demandent de 5 à 15 reps de tractions et de dips. La carte dit la fourchette ; la base est tenue au bas (5, [K]) ; rien n'est bloqué.
- Muet pour 65 ans et plus et « Me ménager » : les faits seuls, sans étape proposée. Aucun invariant de plus.

Tests : `v2-parler-ou-en-es`, `v2-figure-visee`, `v2-figure-visee-programme`, `v2-faits-ce-que-je-sais`.

## L'écran

Maquette validée par Aurélien. La carte dit d'abord la conclusion (« La suite : … »), puis montre le chemin : la figure tout en haut, les marches communes, puis les colonnes « Tirer » et « Pousser ».
Une marche faite porte sa date, la prochaine étape son étiquette ; une figure à une seule colonne (front lever, poirier) est une seule pile. Sans donnée, la carte demande combien de tractions et de
dips d'affilée et l'enregistre au Profil. « Ce que disent les coachs » se déplie.

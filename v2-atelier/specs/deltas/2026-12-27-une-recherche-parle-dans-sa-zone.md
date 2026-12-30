# Une recherche de charge parle dans la zone qu'elle cherchait

Complète : MOTEUR-PROGRESSION-V2.md (§9.1, §9.2 bis, §9.13, §9.21, I62, I321). Remplace le point 3, premier alinéa, de `2026-12-25-la-zone-demandee-ce-jour-la.md`.

## 1. Le défaut

But Muscle, un an de salle ou plus : le programme écrit 8 reps, le coach en demandait 4 ou 5, ou reposait la même séance sans fin.

```
première séance : le coach cherche la charge pour 8 reps
   └─► il finit trop lourd (82,5 kg × 5)
         ├─ lu comme une habitude : « ta zone est 3 à 5 »  → 5 reps demandées pendant des semaines
         └─ trois charges différentes : la recherche repart de zéro à chaque séance
```

Le coach prenait son propre essai raté pour un souhait de la personne. L'exception du 25/12 ne traitait que l'autre sens (trop léger).

## 2. La règle

**Une séance de recherche compte dans la zone des reps qu'elle cherchait, qu'elle finisse trop lourd ou trop léger.** Ses kilos et ses reps restent vrais partout ailleurs. C'est I321 (« une séance se juge
sur ce qui a été demandé ») appliqué à la seule séance qui y échappait ; l'exception du 25/12 disparaît.

- **Un choix reste un choix** (`Moteur.repsChoisies`) : 5 reps faites pour 8 cherchées alors qu'il en restait assez pour atteindre la zone, effort noté, disent ce que la personne veut.
- **Une recherche pas finie reprend de ce qui a été fait** (`rechercheDepuisLeFait`), pour la zone choisie ; sans elle, celle des reps que la séance du jour demande (`zoneEcrite`, `zoneEcriteDe` dans `app.js`) ;
  sans routine, celle de la recherche elle-même. Aussi quand la séance n'a laissé aucun palier : deux séries, deux charges, dont une à 0 rep (78 × 0 puis 62 × 3) rendaient une séance muette.
- « Tu fais N reps d'habitude » ne compte pas une recherche sans charge trouvée, sauf seule séance connue.

| Cas | Avant | Maintenant |
|---|---|---|
| 8 reps écrites, recherche finie à 82,5 × 5 | 82,5 × 4 ou 5 chaque semaine | 75 × 6, puis 7, puis 8 |
| Couché 55 × 1, 50 × 3, 47,5 × 4 | la même séance ratée chaque semaine | 45 × 8 |
| Machine 78 × 0, 62 × 3 | aucune phrase, première ligne vide | la recherche repart à 52 kg |

Pour un compte en cours, la charge peut donc baisser une fois. **Abandonné** : lire la zone des reps écrites sur la routine avant les reps faites (le passé était rejugé, deux routines faisaient alterner la même séance).

## 3. La charge demandée et faite passe avant une charge plus légère

100 kg × 8, puis 50 kg × 10 : la charge de travail tombait à 50, la plus lourde « tenue dans la zone ». Une charge portée d'ordinaire n'est plus prise pour une exploration, et la charge demandée et faite se lit d'abord
(`sansPalierRetenues`). Une charge jamais demandée garde la règle du §7.6.

## 4. « Me pousser » : deux écarts à la spec

- **La sortie de la garde est d'un cran** (I62, règle 169), quelle que soit l'autre preuve. Une série notée « 3 et + » ou 15 reps au départ la faisait monter de deux crans (110 kg au lieu de 105).
- **Une vraie chute retire l'essai dans tous les réglages** (§9.2 bis). 12, 12, 10 puis 12, 12, 6 proposait encore une charge plus lourde : la tenue « une fois de suite » passait devant la chute.

Tests : `tests/unit/v2-recherche-dans-sa-zone.test.js`, `tests/unit/v2-me-pousser-un-cran.test.js`. Mutations : `tests/banc/mutations-recherche-dans-sa-zone.json`.

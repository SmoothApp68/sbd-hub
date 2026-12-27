# L'import : les lignes spéciales de Strong, et un trou qui se remplit sans doubler (27/12/2026)

Complète : ECRAN-PROFIL-V1.md

Accord d'Aurélien, 27/12/2026. But : que chacun puisse importer son année d'une autre app avant le 1er janvier.

## Strong

Avant : un seul échauffement dans une année de séances faisait refuser le fichier entier (« Set Order » non numérique).

| « Set Order » | Ce que l'import en fait |
|---|---|
| un numéro | série de travail |
| `W` | échauffement |
| `F` | série à l'échec |
| `D` | dégressive (`dropset` chez Hevy) |
| `Rest Timer` | laissé de côté : ce n'est pas une série |
| `Note` | la note de l'exercice |
| autre chose, ou vide | le fichier est refusé en entier, la valeur nommée, comme avant |

- Une lettre ne porte pas de numéro : seul un numéro qui retombe dit que le même exercice recommence, et il emporte les échauffements notés juste avant.
- Un export qui écrit l'unité sur chaque ligne (`Weight Unit`) ne la demande plus ; `Workout Duration` donne l'heure de fin.
- La distance de l'ancien format se lit quand sa ligne porte l'unité (`Distance Unit` : km, mi, m). Sans unité, ou avec une autre, elle reste de côté : jamais devinée. Un import ne se refait pas, des kilomètres laissés là seraient perdus.
- Sources : lecteurs publics d'exports Strong (`D` est la moins documentée : deux projets la lisent comme une série dégressive). À confirmer sur un vrai fichier.

## Le trou

Une personne importe tout son fichier, alors qu'une partie est déjà dans l'app. Les règles d'avant ne changent pas : même référence ou même minute, « déjà là » ; heures qui se chevauchent et un exercice en
commun, « sans doute la même », décochée. Il manquait la séance retapée après coup dans l'une des deux apps : rien ne se chevauche.

**Le même jour, au moins 8 séries sur 10 pareilles : « sans doute la même », décochée, et l'aperçu le dit.** UNE fonction, `memesSeries` (`importhevy.js`). On compare l'exercice, les reps, la durée et la distance, jamais
la charge (un haltère ou la paire, kilos ou livres), sans les échauffements, sur la plus courte des deux. Sous 3 séries, rien n'est dit.

Le seuil est une convention, choisie sur nos séances : sur 90 paires de séances d'une même personne le même jour, une seule le dépasse. Rien n'est jamais remplacé, et la personne peut recocher.

Tests : `tests/unit/v2-import-strong.test.js`, `tests/unit/v2-import-trou.test.js`.

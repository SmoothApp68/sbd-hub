# Moteur de progression — v2

**Projet :** TrainHub v2
**Date :** 24 août 2026
**Statut :** validé en session vocale.
**Remplace intégralement :** `REGLE-PROGRESSION-V1.md`, `REGLE-PROGRESSION-V1.1.md`, `REGLE-PROGRESSION-V1.2.md`
**Dépend de :** `CADRAGE-V2.md` (prime en cas de contradiction), `REFERENTIEL-BORNES-V1.md`, `REGLE-VOLUME-V1.md`, `SCHEMA-V2.md`, `CATALOGUE-EXERCICES-V4.md`, `REGLES-DE-COMPTAGE-V1.md`

---

## 0. Pourquoi un document unique

Trois specs empilées, chacune ne réécrivant que ce qui bougeait, avec des renvois croisés du type « les §2 à §12 de la v1.1 restent en vigueur ». C'est exactement la maladie dont on est parti en abandonnant les 31 000 lignes de la v1 : personne ne peut dire, en ouvrant un fichier, ce qui fait foi.

**Ce document est le seul qui fait foi sur le moteur de progression.** Les trois précédents deviennent des archives. Rien n'y est perdu : tout ce qu'ils contenaient est repris ici, corrigé quand c'était faux.

Il couvre tout ce qui lit tes séries et en tire une décision. Il ne couvre **pas** la fabrication de programmes, qui est un chantier à part (§20).

### Nouveautés par rapport à la v1.2

| # | Apport | Section |
|---|---|---|
| 1 | **Montée en charge** — propriété mesurée par exercice, pas règle globale | §5 |
| 2 | **Descente de fin** — deux mécanismes opposés, un signe pour les séparer | §6 |
| 3 | **Palier, stagnation et modèle par exercice ET par format** | §8 |
| 4 | **Chaque variante est un exercice à part entière** | §8.4 |
| 5 | **Correction de deux garde-fous faux** — la chauffe et les RPE existent bien | §21.4, §21.5 |
| 6 | **Max estimé : domaine, fourchette, statut** | §16 |
| 7 | **Règle dure du tri par rang** réaffirmée avec un cas réel | §1.2 |
| 8 | **L'ancre lourde permanente** contre la périodisation en blocs | §19 |

### Corrections apportées après revue externe

| # | Correction | Section |
|---|---|---|
| 9 | **Détection de la chauffe non taguée** — le tag est absent 86 % du temps | §4.1 |
| 10 | **Le compte de reps de référence exclut la rampe** — 4,7 % de descentes mal classées | §6.5 |
| 11 | **La marche 4 ne peut plus proposer de monter** — trois garde-fous | §14.2 |
| 12 | **Signalement de péremption du poids de corps** à 3 mois | §1.3 |
| — | Trace de la revue, y compris ce qui a été **écarté** | §22.4 |

### Corrections apportées après passage au banc d'essai

| # | Correction | Section |
|---|---|---|
| 13 | **La cible est une consigne, pas une prévision** — double progression stricte à deux états, remplace la déduction par le mode des reps historiques | §9.1 |
| 14 | **La cible ne se corrige pas par la charge** — tentative mesurée puis rejetée sur les cinq profils | §9.5 |
| 15 | **Circularité §4.1 / §7** — la chauffe probable et le palier se définissent l'un par l'autre ; résolution en deux passes | §7.3 |
| 16 | **La largeur ne peut pas bloquer le système** — elle s'autorégule, chercher sa valeur exacte est une erreur de conception | §9.1.2 |
| 17 | **Deux garde-fous** — jamais de montée hors record de charge ; l'ancienneté du palier en repli quand rien ne dépasse | §9.1.3 |
| 18 | **Sous prescription, la double progression redevient la règle principale** — le dépassement n'était qu'un substitut, conservé pour la transition | §9.1.4 |
| 19 | **Douze pistes rejetées par la mesure**, dont l'e1RM-PR et la règle 2-pour-2 | §9.5 |
| 20 | **La largeur suit la zone de reps, en cloche** — pas de progression en reps sous 3, plafond à 20 ; la zone appartient au couple exercice-format, pas à la personne | §9.1.2 |
| 21 | **Progrès = record de charge OU record de reps** — l'ancien compteur déclarait bloqué qui suivait la méthode | §12.2 |
| 22 | **Seuil de stagnation à 4 séances**, constante et non percentile personnel ; le compteur déclenche un changement de méthode, pas l'action | §12.3, §12.4 |
| 23 | **La famille est le niveau de repli** quand l'exercice seul est trop rare — rattrape jusqu'à 18 points de couverture | §13.3 |
| 24 | **La rotation d'exercices n'a pas d'effet mesurable sur la progression** — rien à conseiller sur la sélection | §13.4 |
| 25 | **L'ordre des exercices dans la séance** — chantier ouvert : la fatigue dépend de ce qui précède sur le même muscle. Mesure obligatoire avant toute règle | §12 bis |

---

# PARTIE A — FONDATIONS

## 1. Les quatre règles dures

Ce sont les règles qui ne se négocient jamais, quel que soit le module. Chacune vient d'un dégât réel.

### 1.1 Ne jamais demander, toujours déduire, laisser corriger

L'app ne pose pas de question dont la réponse est déjà dans les données. Le format cible, le pas de la salle, le poids de corps, la nature d'une séance : tout se déduit. L'utilisateur corrige d'un tap si c'est faux, et **la correction devient la vérité**.

Une seule exception dans tout le moteur : la marche 5 de l'escalier (§14), qui change *ce que* l'utilisateur entraîne et ne peut donc pas se décider sans lui.

**Amendé le 07/10/2026 (chantier 60).** « Une seule exception » était dépassé depuis longtemps : le réglage de rythme, la phase, la carte du lest et le changement de schéma demandent tous quelque chose. La règle devient : **on ne demande que ce que les séries ne savent pas, et ce qui est demandé a un lecteur** (QUESTIONNAIRE-COACH-V2 §1). Ce que les séries savent — fréquence, durée, niveau, autres activités — est **montré** pour confirmation, jamais redemandé. Le questionnaire du coach pose ses questions une fois ; en séance, les seules questions restent les cartes qui changent *ce que* la personne entraîne (le changement de schéma, §14.5 ; la carte du lest, §9.17).

### 1.2 Aucune lecture de séries sans tri explicite sur le rang

> **Toute lecture de séries se fait avec un tri explicite sur `sets.rang`. Jamais l'ordre d'insertion, jamais l'ordre de retour d'une requête.**

Deux dégâts réels, à un mois d'écart :

- Un affichage non trié a produit le profil `[4, 4, 5, 3]` au lieu de `[5, 4, 4, 3]`. Même total, conclusion opposée : une descente 5-4-4-3 est une courbe de fatigue normale, un profil erratique ne l'est pas.
- **Le 21 août 2026 au soulevé hex**, l'analyse a conclu « 3ᵉ série descendue à 120 kg, palier non tenu ». L'ordre réel était `120 → 130 → 130 → 130` : une montée en charge, et le palier de 130 parfaitement tenu. La proposition est passée de « rester à 130 » à **135 × 10**. Erreur détectée par les captures d'écran de l'utilisateur, pas par la vérification.

Le second cas est plus grave que le premier parce que la règle existait déjà et n'a pas été appliquée. Elle est donc rappelée ici, avec son cas d'espèce.

**Et quand le rang manque — 20/09/2026.** La règle disait la moitié : trier sur `sets.rang`. Elle ne disait pas ce qui se passe quand **il n'y a pas de rang** — le cas d'une série en mémoire, pas encore écrite en base, où `rang` se calcule à l'écriture.

> **Rang absent : l'ordre reçu fait foi. Jamais un départage sur autre chose — ni l'identifiant, ni l'instant de validation, ni l'ordre d'insertion.**

Le départage de `Palier.trier` tombait sur `localeCompare` de l'identifiant, un UUID tiré au hasard à la création de la ligne. Le constat de fin de bloc lisait donc la séance du jour dans un ordre qu'aucun geste de l'utilisateur n'avait produit : **au squat du 20/09/2026**, `120 → 130 → 130 → 130` (5, 4, 4 au palier) s'est lu « 4-5-4 ». C'est le cas d'espèce du soulevé hex ci-dessus, par l'autre bout — là l'ordre était ignoré, ici il n'existait pas. Un départage « pour la forme » n'est pas de la stabilité : c'est du hasard rendu déterministe.

### 1.3 La règle du suspendu

> **Suspendu = 100 % du poids de corps daté. Dès qu'un appui touche le sol = zéro.**

| Catégorie | Traitement | Séries |
|---|---|---|
| Suspendu (tractions, dips, relevés suspendus, L-sit) | charge = poids de corps interpolé à la date | **534** |
| Lesté (tractions lestées, élastique) | poids de corps + lest | 3 |
| Appui au sol (planche, pompes, gainage, crunch, hyperextension) | pas de charge | ~2 000 |
| Cardio / endurance | pas de charge, hors modélisation | ~400 |

Poids de corps daté : 113 pesées entre le 25/01/2023 et le 18/03/2026, de 84,5 à 98,55 kg. Interpolation linéaire entre les deux pesées encadrantes, report de la dernière valeur connue au-delà. **Valeur figée à 97,4 kg** pour toute la période postérieure au 18/03/2026 ; une nouvelle pesée déclenche le recalcul.

**Péremption.** Le report est sûr sur quelques semaines, faux sur un an — une recomposition sans pesée fait dériver silencieusement tout le tonnage des mouvements suspendus.

> **Au-delà de 3 mois sans pesée, l'app le signale une fois, sans insister, et marque les charges suspendues de cette période comme approximatives.**

Registre descriptif : *« Ta dernière pesée date de mars. Les tractions sont comptées à 97,4 kg depuis. »* Aucune relance répétée, aucun blocage.

Effet mesuré de cette règle : le fichier de travail passe de 12 532 à **14 245 séries**, et le tonnage de 6 887 à **7 367 tonnes**. 480 tonnes étaient invisibles — les tractions à 97,4 kg × 5 sont parmi les séries les plus lourdes de l'historique et n'apparaissaient nulle part.

### 1.4 Le critère de classement est la charge, jamais le lieu

> **Une séance charge du muscle, ou non. Ça se déduit des exercices.**

| Type | Visible au journal | Compte dans les statistiques d'entraînement |
|---|---|---|
| Musculation (charge + séries + reps) | ✅ | ✅ |
| Poids de corps suspendu | ✅ | ✅ |
| Poids de corps au sol | ✅ | ✅ séance, ❌ tonnage |
| Cardio / endurance | ✅ | ❌ |

Des tractions faites à la maison sont de la musculation. Un tapis roulant en salle n'en est pas. Compter la natation dans « 20 séances / 28 jours » diluerait la règle de volume et le compteur de stagnation avec des activités qui ne chargent rien.

---

## 2. Les trois étages de la donnée

| Étage | Contenu | Règle |
|---|---|---|
| **Observé** | ce que l'utilisateur a saisi | jamais recalculé, jamais réécrit |
| **Déduit** | palier, format, pas de salle, seuil de stagnation, modèle | recalculable à tout moment, écrit en append-only |
| **Affirmé** | ce que l'app a dit ou proposé | immuable, horodaté, versionné |

L'étage « affirmé » est la table `predictions` du schéma v2. Chaque estimation produite par un module s'y écrit avec sa date, son module d'origine et sa version, pour être comparée plus tard à ce qui s'est réellement produit. C'est ce qui a manqué à la v1 : personne ne savait que les 4035 kcal, le mur de rouge et les ratios « Critique » étaient faux avant la vérification sur device.

---

# PARTIE B — LIRE UNE SÉANCE-EXERCICE

## 3. Le profil de série

Pour une séance et un exercice donnés, le **profil** est la liste des répétitions des séries au palier, **dans l'ordre réel d'exécution**.

Exemple, couché du 22/08/2026 à 122,5 kg : profil `[5, 4, 4, 3]`.

### 3.1 Comparaison rang par rang, jamais en total

Le total de reps est **interdit** comme critère de progrès. Il confond deux choses différentes : faire moins de reps, et faire moins de séries.

| Séance | S1 | S2 | S3 | S4 | Total |
|---|---|---|---|---|---|
| 04/08 | 4 | 4 | 3 | 3 | 14 |
| 12/08 | 3 | 4 | 3 | — | 10 |
| 22/08 | **5** | 4 | **4** | 3 | 16 |

Le total du 12/08 suggère un effondrement. En réalité seule la 4ᵉ série est absente. Rang par rang, la baisse porte sur la seule série 1.

> **Une série absente est absente, pas une régression.** La comparaison ne porte que sur les rangs présents dans les deux séances.

---

## 4. Types de séries

| Type (`type_serie`) | Compte dans le palier | Compte dans le tonnage | Compte dans le modèle |
|---|---|---|---|
| **Échauffement** (`echauffement`) | ❌ | ❌ | ❌ |
| **Travail** (`travail`) | ✅ | ✅ | ✅ |
| **Dégressive** (`degressive`) | ❌ | ✅ | ❌ |
| **Échec** (`echec`), à **1 rep ou plus** (série menée à fond, 152) | ✅ (une série de travail, cran « max ») | ✅ | ✅ |
| **Échec** (`echec`), à **0 rep** ou reps vides (« tentative manquée ») | ❌ | — (rien n'est soulevé) | ❌ |
| **Test** (`test`, 186) | ❌ (hors palier : jamais la charge de travail) | ✅ | ✅ (un record possible, le maximum estimé) |
| **Recul** (`recul`, 193-1) | ❌ (ne vote jamais : ni palier, ni habitude, ni crans voisins) | ✅ | ✅ |

*Révisé le 19/11/2026 (revue des règles, lot D) :* les six valeurs de `type_serie` sont celles de `THModele.TYPES_CONNUS` (`travail`, `echauffement`, `degressive`, `echec`, `test`, `recul`). L'ancienne ligne « Ratée ❌ palier » est périmée depuis la 152 (§6.3) : seule la tentative à 0 rep reste hors palier. **« Exploration » n'est pas un type** : c'est un RÔLE d'une série de travail lue (`palier.js`, §7), comme la chauffe probable et la descente choisie. Le hors-calcul (« Non, ne compte pas », `sets.hors_calcul`) est une marque, pas un type (§9.2).

Le type est **saisi**, pas déduit : l'écran de saisie permet de le changer en tapant le numéro de série. Répartition réelle dans l'historique importé : 15 465 séries normales, **1 027 échauffements**, 153 dégressives, 59 ratées.

**L'app v2 conserve le type « échauffement ».** Une spec antérieure affirmait qu'il n'existait aucune série de chauffe dans les données — c'était faux (§21.4). Le supprimer aurait pollué tous les records et toutes les médianes.

Le **contenu** de l'échauffement (combien de séries, à quelle charge) relève du chantier coaching, pas de ce document.

> ✅ **Arbitré le 11/09/2026 — le tableau ci-dessus fait foi, le banc avait un trou.**
> `banc_etage1.py` n'écartait que `warmup` et `dropset` : une série **ratée** entrait donc
> dans les séries de travail et **votait** pour le palier. Mesuré sur les 97 séance-exercices
> qui en contiennent une : **93 ont cet échec au-dessus de la plus lourde série de travail** —
> c'est la définition d'un échec, on charge plus que ce qu'on tient (§6.4 le mesure à 105 %).
> Le laisser voter remontait le palier au-dessus de la réalité de façon systématique.
> Cas réel du 28/08/2026, développé militaire haltère : `92×1, [ratée] 100×0, 92×1` rendait
> « palier 100 × 0 » — l'app affirmait qu'on avait tenu 100 kg le jour de l'échec à 100 kg.
> **Coût mesuré de la correction : 0,1 point de taux de reconnaissance au plus**, sur les cinq
> profils. Corrigé dans `v2/banc/banc_etage1.py` et dans `v2/js/palier.js`.

---

### 4.1 La chauffe non taguée — trou mesuré

**Sur un exercice assisté (`charge = assistance`) — 05/11/2026 (245, A12), aucune chauffe probable.** Une aide se note en négatif (« −30 kg » est plus facile que « −20 kg ») : le seuil relatif de 75 % compare des charges et n'y a aucun sens. `analyser` ne pose aucun rôle `chauffe_probable` sur une aide ; seules les étiquettes (le type « échauffement ») font une chauffe, comme au poids du corps. Invariant **I131**, vérifié dans `palier.js` (`verifierI131`).

Le tag existe, mais il n'est pas systématique. Mesuré sur l'historique importé :

| | Part des séance-exercices |
|---|---|
| Au moins une série taguée chauffe | **14,2 %** (28,0 % sur les 12 derniers mois) |
| Squat barre | 60,0 % |
| Développé couché barre | 73,6 % |
| Soulevé de terre barre | 83,8 % |
| Hack squat machine | 41,9 % |

Sur les **2 960 séance-exercices sans aucune chauffe taguée** et ayant au moins trois séries, **9,9 % commencent par une série à 75 % ou moins de la charge la plus lourde**. C'est une série d'échauffement enregistrée comme série de travail. Squat barre, presse à cuisses, adduction et abduction hanche en tête.

Ces séries polluent trois choses : la médiane de charge de travail, le décompte du palier, et le compte de reps de référence du §6.

> **Règle : une série de travail dont la charge est ≤ 75 % de la plus lourde de la séance-exercice, et située avant la première série au palier, est marquée `chauffe_probable`. Elle est écartée du palier et des médianes, conservée dans le tonnage, et affichée avec un tap de correction.**

Le seuil de 75 % est un **choix produit**, pas un résultat mesuré. Il est placé nettement en dessous de l'écart typique d'une montée en charge (un cran, soit 2 à 5 %) pour ne jamais confondre les deux.

**Ceci ne remplace pas le tag.** Une série taguée est traitée par son tag, toujours. La détection ne s'applique qu'en son absence.

> ⚠️ **Réserve signalée le 11/09/2026, non corrigée — les charges NÉGATIVES.** Le catalogue
> en contient : une assistance se note en négatif (muscle up assisté, tirage assisté),
> **42 séance-exercices sur 6 385, six exercices**. Sur elles, « ≤ 75 % de la plus lourde »
> ne veut rien dire : avec −30 comme plus lourde, le seuil vaut −22,5, et toute charge plus
> négative — c'est-à-dire **plus assistée, donc plus facile** — passe sous le seuil, mais une
> charge moins assistée aussi selon l'ordre. Le banc Python a le même défaut ; le portage le
> reproduit fidèlement. À traiter quand l'assistance aura un chantier — la règle devra
> raisonner sur la difficulté, pas sur le signe de la charge.

---

## 5. La montée en charge — propriété mesurée par exercice

### 5.1 Le constat

Sur 3 414 séance-exercices ayant au moins trois séries de travail, triées par rang :

| Motif | Part |
|---|---|
| 1ʳᵉ série plus légère que les suivantes (**montée**) | **47,0 %** |
| Dernière série plus légère (**descente**) | 15,0 % |
| Toutes les séries à charge identique (**plat**) | 44,7 % |

47 % en moyenne, donc aucune règle globale n'est défendable. Mais la moyenne cache l'essentiel : **la fréquence va de 0 % à 91 % selon l'exercice**, et le clivage n'est pas aléatoire.

| Exercice | n séances | Montée |
|---|---|---|
| Hip thrust machine | 32 | 91 % |
| Presse à cuisses | 63 | 87 % |
| Hack squat | 37 | 84 % |
| Squat barre | 102 | 75 % |
| Soulevé de terre barre | 64 | 73 % |
| Développé couché barre | 112 | 66 % |
| Extension jambes | 104 | 61 % |
| *— frontière —* | | |
| Développé couché haltère | 135 | 50 % |
| Extension triceps poulie | 102 | 36 % |
| Développé militaire barre | 102 | 24 % |
| Élévation latérale haltère | 187 | 19 % |
| Curl biceps haltère | 51 | 8 % |
| Écarté haltère | 127 | 6 % |
| Élévation frontale haltère | 122 | 2 % |
| Rowing debout barre | 55 | 0 % |

**Lecture :** gros mouvements et machines lourdes → montée quasi systématique. Isolations légères → charge posée et gardée (l'élévation frontale haltère est plate 96 % du temps).

### 5.2 Règle

> **La montée en charge est une propriété mesurée par exercice, au même titre que le modèle charge/reps. Seuil : 8 séances sur cet exercice avant de conclure. En dessous, aucune hypothèse.**

Trois états possibles par exercice :

| État | Condition | Conséquence sur le palier |
|---|---|---|
| **Monte** | ≥ 60 % des séances | la 1ʳᵉ série n'est pas retenue pour juger le palier, **si elle est plus légère que le palier provisoire** (§7.3) |
| **Indéterminé** | 35 – 60 %, ou moins de 8 séances | toutes les séries sont retenues, comportement par défaut |
| **Ne monte pas** | ≤ 35 % | toutes les séries sont retenues |

Les seuils 35 / 60 sont un **choix produit**, pas un résultat mesuré : la distribution est continue, pas bimodale. Ils sont placés là où l'erreur est symétrique, et ils sont paramétrables.

**Contre quoi se juge la première série — corrigé le 19/09/2026.** Elle n'est écartée que si elle est plus légère que le **palier provisoire** de la passe 1 (§7.3). Jamais parce qu'elle est plus légère que la plus lourde des séries suivantes : celle-ci peut être une exploration (§7.5), et la prendre pour repère écartait une série tenue au palier.

Cas qui a révélé le défaut, confirmé sur appareil : couché du 15/09/2026, `125×4, 125×5, 130×3`. La première série était écartée parce que plus légère que 130 ; il restait deux séries, et le §7.2 retenait la plus lourde : **palier 130**, faux. Jugée contre le palier provisoire (125, tenu sur deux séries), elle est retenue : **palier 125**. Recettes : squat du 2 février 2026 = 125 ; soulevé hex du 21/08/2026 = 130, le 120 restant une rampe (§7.4).

### 5.3 Couverture

66 exercices sur 114 atteignent 8 séances, ce qui couvre **97,0 % des séries de travail**. Les 48 exercices restants sont des essais uniques ou des variantes abandonnées : ils restent en état « indéterminé » sans jamais bloquer quoi que ce soit.

### 5.4 La rampe — nommer la chose

La série de montée qui reste **au-dessus** du seuil de chauffe probable du §4.1 porte désormais un nom dans le projet : c'est une **rampe**. La séance qui en contient une est un **palier avec rampe**.

Le nom a été choisi parce qu'il ne ressemble à aucun terme de salle existant : aucun risque de le confondre avec l'échauffement, contrairement à « série d'approche » qui avait été envisagé.

> **Une rampe est une série de travail entière.** Elle compte dans le volume, dans le tonnage, dans l'historique, et elle s'affiche sans aucune marque particulière. La seule chose qu'elle ne fait pas, c'est servir à juger le palier du jour.

Le mot « écartée » employé dans les versions précédentes était faux dans son ampleur : il laissait entendre qu'on jetait la série, alors qu'on se contente de ne pas la faire voter.

**Où elle se produit vraiment — et la montée du §5.1 n'est pas la même mesure.** Le §5.1 compte toutes les premières séries plus légères, sans distinguer leur distance au palier. La rampe ne retient que celles qui en restent proches. La différence est nette :

| Exercice | Séances avec rampe | Séances en chauffe probable (≤ 75 %) |
|---|---|---|
| Adduction hanche | **75 %** | 8 |
| Abduction hanche | **70 %** | 4 |
| Hip thrust machine | 47 % | 11 |
| Développé couché barre | 38 % | 20 |
| Squat barre | 27 % | **38** |
| Développé couché haltère | 20 % | 2 |

Sur le squat, la première série est presque toujours très en dessous du palier : c'est une vraie montée en charge. Sur les machines d'adduction, elle est à 88-90 % : c'est une rampe. **Deux gestes différents derrière une seule statistique**, et c'est la raison pour laquelle le §5.1 seul ne suffisait pas.

### 5.5 La rampe et la fraîcheur

Objection soulevée en séance, et elle est juste : quand une rampe précède le palier, la première série au palier est en réalité la **deuxième série de travail**. Elle n'est pas comparable à une séance attaquée directement au palier.

Mais neutraliser toute séance avec rampe gèlerait l'adduction hanche, où elles représentent trois séances sur quatre.

> **Une séance en palier avec rampe n'est neutralisée que si l'exercice est en état « ne monte pas » (§5.2). Elle ne compte alors ni comme validation pour monter, ni comme séance de stagnation. Dans les états « monte » et « indéterminé », elle est jugée normalement.**

La logique : on ne neutralise pas la rampe, on neutralise **l'exception**. Quand la rampe est l'habitude, toutes les séances ont la même forme et se comparent entre elles sans biais. Quand elle survient sur un exercice où elle n'arrive jamais, cette séance-là est l'intruse.

**Coût mesuré** sur les 3 461 séance-exercices de l'historique :

| État de l'exercice | Séance-exercices | Dont avec rampe | Neutralisées |
|---|---|---|---|
| Monte | 1 396 | 441 | 0 |
| Indéterminé | 961 | 160 | 0 |
| **Ne monte pas** | 1 104 | **37** | **37** |

**37 séances sur 3 461, soit 1,1 %.** Le garde-fou attrape le cas rare sans rien geler. La version naïve — neutraliser toute séance avec rampe — en aurait neutralisé 638, soit 18,4 % de l'historique, et aurait rendu l'adduction hanche incapable de progresser.

---

## 6. La descente de fin — trois mécanismes, et un tag qui en tranche deux

### 6.1 Le constat

Deux exercices font l'inverse de la montée : **rowing assis machine, 65 % de descente** ; **tirage poitrine machine, 60 %**. Une règle qui ne regarderait que la première série casserait sur eux.

Mais « la dernière série est plus légère » recouvre **trois** choses différentes :

1. **Une descente choisie** — alléger pour finir le compte de séries prévu.
2. **Une descente subie** — la fatigue, l'échec sur la série précédente.
3. **Un dégressif** — technique d'intensité assumée : on allège franchement et on repart à l'échec immédiatement.

Les deux premières doivent être séparées par déduction. **La troisième est déclarée par l'utilisateur** et n'a aucun besoin d'être devinée — encore faut-il l'écouter, ce que la v1 de cette règle ne faisait pas (§6.4).

### 6.2 Le signe discriminant

Vérifié sur les **510 cas** où la dernière série redescend en charge :

| | Part |
|---|---|
| La dernière **retrouve** le compte de reps visé → descente choisie | **83,1 %** |
| La dernière reste **sous** le compte → fatigue | 16,9 % |
| dont l'avant-dernière avait déjà raté le compte | 11,4 % |

Par exercice, les deux extrêmes sont nets :

| Exercice | n | Tient les reps | Avant-dernière ratée |
|---|---|---|---|
| **Rowing assis machine** | 71 | **97 %** | **3 %** |
| Tirage poitrine machine | 45 | 84 % | 27 % |
| Rowing poulie assis | 32 | 78 % | 28 % |
| Extension jambes | 24 | 79 % | 12 % |
| Squat barre | 28 | 79 % | 54 % |
| Adduction hanche | 34 | 76 % | 53 % |
| **Abduction hanche** | 31 | **58 %** | **84 %** |

Le rowing assis machine est le cas pur : descente entièrement planifiée, rien de subi. L'abduction hanche est l'inverse : dans 84 % des cas l'avant-dernière avait déjà raté le compte, la descente est une réaction à un échec réel.

### 6.3 Règle

> **Le tag prime sur la déduction.** Une série taguée `degressive` est une descente **choisie**, par déclaration. Une série taguée `echec` est une descente **subie**, par déclaration. Dans les deux cas, aucune inférence n'est appliquée.
>
> **23/10/2026, décision d'Aurélien (152) — le rôle `echec` se lit par les reps.** Les 128 séries `echec` de la base viennent toutes de Hevy, où « failure » veut dire série **menée à l'échec, reps faites**. Une série `echec` à **1 rep ou plus** se lit comme une **série de travail à fond** (`Modele.estAEchec` : `estTravail` vrai, cran `max` comme `reste_0`, §17) : elle vote au palier, entre dans les records (faits), le volume et le récap, et reste couverte sur une ligne du coach (son pari s'observe). À **0 rep** (ou reps vides) elle reste une **tentative manquée** : descente subie, ignorée, hors couverture (I4 inchangé). Rien ne se réécrit en base ; le journal `records`, immuable, ne se rattrape pas.
>
> **Pour les séries non taguées seulement :** quand la dernière série redescend en charge, l'app regarde l'avant-dernière. Si l'avant-dernière a tenu le compte de reps, la descente est un choix : elle n'est pas retenue pour juger le palier. Sinon, c'est un signal de fatigue et elle est conservée.

### 6.4 Pourquoi le tag doit primer — la mesure

La v1 de cette règle appliquait la déduction à **toutes** les descentes finales, y compris celles que l'utilisateur avait explicitement étiquetées. Résultat mesuré sur 543 descentes finales :

| Dernière série | n | Classées « fatigue » par déduction |
|---|---|---|
| Non taguée | 428 | 9,1 % |
| **Taguée `degressive`** | 113 | **25,7 %** |
| Taguée `echec` | 2 | 100 % *(correct)* |

**29 dégressifs assumés étaient classés en fatigue.** Un sur quatre.

Le mécanisme de l'erreur : un dégressif part bas — médiane **61,6 %** de la charge la plus lourde — et il va à l'échec. Le compte de reps y est donc naturellement inférieur à celui de la série précédente, ce que la déduction lit comme un échec subi.

**Cas réel, séance du 24/08/2026, extension jambes :** `59×15, 59×15, 32×8 [dégressif]`. Compte de référence 15, réalisé 8 → la v1 concluait « fatigue » sur un dégressif volontaire.

**Les deux tags décrivent des gestes opposés, et la base le confirme :**

| Tag | n | Charge médiane / plus lourde du jour | Reps moyennes |
|---|---|---|---|
| `degressive` | 153 | **61,6 %** | 10,5 |
| `echec` | 55 | **105,0 %** | 6,4 |

Le dégressif est nettement plus léger, l'échec est à la charge maximale ou au-dessus. Aucune ambiguïté possible entre les deux, et aucune raison de les deviner.

C'est le **miroir exact du §4.1** : là-bas le tag de chauffe était absent 86 % du temps, il fallait donc déduire. Ici le tag existe et il est fiable — le défaut n'était pas de mal déduire, c'était de déduire alors qu'on savait déjà.

### 6.5 Le compte de reps de référence — interaction avec le §5

Écrit naïvement, « le compte visé = le maximum des séries précédentes » se casse sur les exercices qui montent en charge : la série légère du début fait souvent **plus** de reps que les séries au palier, et elle gonfle la cible.

Mesuré : sur 619 descentes finales, **29 cas, soit 4,7 %, sont classés « fatigue » alors que la descente était choisie**, uniquement à cause de la série de montée.

> **Le compte de reps de référence est le maximum atteint sur les séries **au palier** de la séance-exercice. Les séries de montée (§5), de chauffe (§4) et de chauffe probable (§4.1) en sont exclues avant tout calcul.**

C'est le miroir exact de l'erreur du §1.2 : dans les deux cas, une forme identique en surface recouvre deux mécanismes opposés, et seule la lecture ordonnée les sépare.

---

## 7. Le palier

### 7.1 Le problème

Une séance-exercice sur trois n'a qu'**une seule série** à la charge la plus lourde. Ce sont des **explorations** : on tente le poids du dessus pour voir, sans intention de le tenir. Prendre la charge maximale comme palier fait dire à l'app qu'on est à un palier jamais tenu.

### 7.2 Définition

> **Le palier est la charge la plus lourde tenue sur la majorité des séries de travail de la séance, avec un plancher de 3 séries.**
>
> Formellement : `k ≥ min(3, arrondi_sup(n/2))` où `n` = nombre de séries de travail retenues et `k` = nombre de séries à cette charge.

| Séries de travail | Séries requises au palier |
|---|---|
| 2 | 1 |
| 3 | 2 |
| 4 | 2 |
| 5 et plus | 3 |

Mesuré sur les 3 675 séance-exercices : la règle « 3 séries minimum » reconnaît un palier dans 45,7 % des séances, la majorité pure dans 62,9 %, la **majorité avec plancher à 3 dans 63,9 %**. C'est la seule des trois qui ne dégrade aucune tranche.

### 7.3 L'ordre de calcul — une circularité à trancher

Le §4.1 situe la chauffe probable **avant la première série au palier**. Mais le palier se calcule ici **après** exclusion de la chauffe probable. Chacun a besoin de l'autre : appliqués naïvement, les deux tournent en rond.

> **Résolution en deux passes.** Passe 1 : un palier *provisoire* se calcule sur les séries brutes, à deux fins seulement : situer la frontière de chauffe (§4.1) et juger la rampe (§5.2). Passe 2 : le palier *définitif* se calcule après application des §4.1, §5 et §6.

Le palier provisoire ne sort jamais de ce calcul — il n'est ni affiché, ni stocké, ni comparé à une autre séance. C'est un choix d'implémentation, pas une propriété du modèle : une autre résolution est concevable, mais elle doit être explicite, sans quoi deux développeurs produiront deux paliers différents sur la même séance.

Vérifié au banc le 19/09/2026, après correction de la rampe (§5.2) : un palier est reconnu sur **90 à 92 %** des séance-exercices selon le profil (compte A 90,9 %, compte C 92,4 %, compte E 90,5 %, compte D 90,0 %), et sur **73,5 %** sur le compte B. L'ancien chiffre (93 à 98 %) comptait des faux paliers. Les paliers perdus sont presque tous des pyramides, tenues sur une seule série à chaque charge : le moteur s'y tait plutôt que d'annoncer un palier jamais tenu. Le compte B pyramide beaucoup : à regarder avant de lui ouvrir le moteur.

### 7.4 Ce qui entre dans `n`

Les séries non retenues par les §5 et §6 ne comptent **ni au numérateur ni au dénominateur** de ce calcul.

**Nuance à ne pas perdre :** contrairement aux séries de chauffe, ce sont des séries de travail entières partout ailleurs — volume, tonnage, historique, affichage. Elles ne votent pas pour le palier, c'est tout. Le §5.4 explique pourquoi cette distinction n'est pas cosmétique.

Exemple, soulevé hex du 21/08/2026 : chauffe `60×10, 100×5`, travail `120×10, 130×10, 130×10, 130×10`. L'exercice est en état « monte » (73 %), donc la série à 120 — une rampe — n'est pas retenue. Reste `n = 3`, `k = 3` à 130 kg. **Palier 130, tenu.**

Sans cette règle, `n = 4` et `k = 3` — le palier était déjà reconnu ici, mais il ne l'aurait pas été sur une séance à cinq séries dont deux de montée.

### 7.5 L'exploration

Toute série plus lourde que le palier est enregistrée comme **exploration**. Elle est conservée, affichée, elle nourrit l'estimation du maximum. **Elle sert de test** (§9.7, tranché le 19/09/2026) : si elle atterrit au moins au bas de la zone, la charge testée avance à la séance suivante ; en dessous, le test est noté, sans effet sur le palier. Elle ne change jamais le palier du jour, qui reste défini par le §7.2.


**Sans charge répétée, la frontière de la chauffe est la première série de travail probable — 28/10/2026, décision d'Aurélien (180) (A-F-01).** La frontière valait « toutes les séries » : 7,5 kg × 1 puis 5 kg × 17 lisait la série légère comme une chauffe, et la seule série qui restait, la tentative ratée, devenait le palier. Désormais la frontière est la première série **au-dessus de 75 % de la plus lourde** : une montée de chauffe (20, 60, 100, 140) reste une chauffe, une série légère après la plus lourde non. **Une descente ne se déduit que d'un palier réel** (§6.3, §6.5) : une charge tenue sur au moins deux séries d'avant la dernière ; 4 kg × 9, 6 kg × 1, 4 kg × 5 garde 4 kg pour palier, 6 kg × 1 est une exploration. **La règle de bord (§9.1.2, « moins de 3 reps ») ne s'ouvre que sur l'habitude des huit dernières séances**, jamais sur une seule : une séance à 1 rep sur huit ne change pas la zone. *Delta 12/11/2026 (chantier « première séance sûre », PR 2) : « jamais sur une seule » vaut désormais dans le code comme dans la phrase pour la MONTÉE — sur une histoire d'une seule séance lue, la règle de bord garde la charge au lieu de monter (§9.1.2).*
---

### 7.6 Une séance sans charge répétée — décidé le 28/09/2026 (chantier 49)

> **Delta 12/11/2026 (PR 2, §9.42).** Une séance dont **toutes** les séries lues (hors chauffes, « Non, ne compte pas » et séries de test) sont à **0 rep**, à une charge **positive**, sur un exercice à charge × reps, est **neutre** pour la consigne : une présence (le rythme), comme une séance « douleur » ; elle ne vote plus pour palier, niveau, zone, habitude, bord ni test. Le contrat de séance porte `zero: { n, charge }` (`Modele.seanceAZero`, la seule définition, posé par `contratDe` après `sansPalierRetenues`). Ni le poids du corps, ni une aide, ni une charge manquante, ni une séance « douleur » ne portent le drapeau.

> **Une séance sans palier (§7.2) n'efface pas la charge de travail : elle prend pour charge de travail la plus lourde charge qu'elle a tenue dans la zone** (reps comptées au moins au bas de la zone, §9.1.2). **Si aucune série de travail n'est dans la zone, elle est neutre** : la consigne suivante repart de la séance d'avant. **Une séance neutre reste une présence** (précisé le 29/09/2026) : elle ne compte pas pour la charge (palier, niveau validé, zone, habitude), mais **elle compte pour le rythme et les absences** — l'écart habituel et la dernière présence (§9.9, la reprise) se calculent sur toutes les séances datées de l'exercice, neutres comprises. On ne conclut jamais à une absence de plusieurs mois quand l'exercice a été fait la semaine d'avant.

Les séries à cette charge comptent comme les séries au palier de la séance (elles votent pour le niveau validé, §9.1.1) ; le palier du §7.2, quand il existe, reste la règle. La consigne de la séance suivante se calcule comme d'habitude, à partir de cette charge de travail (§9.3).

**Mesure S1** (cinq historiques). Une séance sans charge répétée est le plus souvent une pyramide (100, 105, 110) : on a progressé, pas régressé. Pour choisir la charge de départ, quatre candidates comparées à ce que la personne a fait **la séance suivante** (309 cas) :

| Charge de départ | Ce qui est fait ensuite, en médiane | La moitié entre | À ±5 % | Moins |
|---|---|---|---|---|
| Le palier d'avant | 108 % | 100 et 120 % | 27 sur 100 | 17 sur 100 |
| La plus lourde de la séance | 96 % | 88 et 100 % | 33 sur 100 | 47 sur 100 |
| **La plus lourde tenue dans la zone** | **100 %** | **93 et 109 %** | **36 sur 100** | 29 sur 100 |
| La dernière série de travail | 100 % | 90 et 105 % | 34 sur 100 | 41 sur 100 |

Effet, simulé sur tout l'historique (`coach49.py`) : les consignes en silence passent de **11,1 à 1,4 sur 100** ; après une séance sans charge répétée, plus aucun silence (518 cas), et ce que la personne fait vaut **100 % de la consigne proposée en médiane** (la moitié entre 97 et 108 %). Le §7.3 notait déjà que les paliers perdus sont presque tous des pyramides et que le moteur s'y taisait : c'est ce silence que cette règle remplace. *(Relevé par Claude Code dans #327 et #328 : les constats sans « suite » après une séance à trois charges différentes.)*

## 8. Le format

### 8.1 Le constat

Un même exercice est travaillé dans deux formats différents qui ne se comparent pas. Sur les douze derniers mois :

| Exercice | Séances courtes (≤ 6 reps) | Séances longues (≥ 9 reps) | Écart |
|---|---|---|---|
| Développé couché barre | 57 séances @ **110 kg** médian | 11 séances @ **90 kg** | **20 kg** |
| Squat barre | 38 @ 110 kg | 6 @ 90 kg | 20 kg |
| Soulevé de terre barre | 42 @ 135 kg | 2 @ 115 kg | 20 kg |
| Développé militaire barre | 24 @ 60 kg | 3 @ 45 kg | 15 kg |

Vingt kilos d'écart. Un compteur de stagnation qui mélange les deux verra une chute de charge là où il y a simplement changement de format, et un palier qui ne se valide jamais.

### 8.2 Règle

> **Le palier et le modèle charge/reps travaillent par exercice ET par format ; le compteur de stagnation, par exercice ET par zone (§12.2 bis, corrigé le 25/09/2026). Le format se déduit du niveau validé de la séance (§9.2) ; il ne se stocke pas comme un champ de configuration.**

| Format | Niveau validé de la séance-exercice (§9.2) |
|---|---|
| Force | ≤ 6 |
| Mixte | 7 – 8 |
| Hypertrophie | ≥ 9 |

Une séance-exercice se compare aux séances **du même format** sur le même exercice. Les autres sont ignorées, pas traitées comme des régressions.

**Précisé le 19/09/2026 (48b-5a), remplace la précision de 48b-2.** Le format se lit sur le **niveau validé** (§9.2), en reps comptées ; sans série au palier, pas de format. Pourquoi : la médiane des séries retenues se laissait emporter par une seule série — 125 × 8 puis 125 × 5 donnaient 6,5, « mixte », pour une séance de force, et la zone se tirait alors de vieilles séances à 100 kg. Le niveau validé se fie aux deux premières séries et ignore une série isolée.

### 8.3 Pourquoi le format ne se stocke pas

Le stocker imposerait de le demander, ce qui viole la règle §1.1, et il changerait sans que personne ne le mette à jour. Le déduire coûte une médiane et se corrige tout seul.

### 8.4 Chaque variante est un exercice à part entière

> **Une variante n'hérite de rien de son exercice parent. Elle a son propre palier, son propre compteur, son propre modèle.**

*Exception étroite, 03/10/2026 (§9.17)* : la **version lestée** d'un exercice au poids du corps (`parent` = l'exercice libre, `charge = ajoutee`) **démarre sa première ligne** de la dernière séance de l'exercice libre — 2,5 kg, au bas de la zone — au lieu de « Première fois ici ». Elle n'en hérite **ni le palier, ni le compteur, ni le modèle**.

Le squat avec pause n'est pas un squat allégé : c'est un exercice dont le max est structurellement plus bas. Dans l'historique, 10 séances entre février et mai 2026, max **100 kg**, contre **145 kg** au squat barre. Les traiter comme un seul exercice ferait lire une chute de 45 kg.

Le champ `parent` du catalogue sert à l'affichage et au regroupement musculaire, **jamais** au calcul du palier ni du modèle.

### 8.5 Le profil de travail déclaré — l'exception au §1.1

Le §8.3 refuse de stocker le format, et ce refus tient. Mais il laisse un trou :
**au jour zéro, il n'y a rien à déduire.** Un utilisateur qui installe l'app n'a
aucune séance, donc aucune reps médiane, donc aucun format.

Il faut distinguer deux objets qui portent des noms voisins :

| Objet | Nature | Où il vit |
|---|---|---|
| **Format** d'une séance-exercice | Déduit des reps médianes (§8.2) | Nulle part, recalculé |
| **Profil de travail** de la personne | Déclaré | `profiles`, avec sa date |

> **Le profil de travail est déclaré par l'utilisateur à l'inscription. Il ne
> décide jamais du format d'une séance passée : il autorise ou interdit au moteur
> de proposer une zone de reps sur un exercice sans historique.**

Il ouvre ou ferme une porte, il ne module pas la suggestion. Quelqu'un qui ne fait
jamais de séries lourdes ne se verra pas proposer du cinq reps sur un exercice
qu'il découvre.

*Ce n'est pas une idée neuve* : la fenêtre muette du référentiel applique déjà
cette distinction sous un autre nom — elle ne vaut que pour les exercices où la
personne fait au moins une série à 3 reps ou moins dans tout son historique. Le
profil déclaré est la version disponible **avant** que cet historique existe.

**8.5.1 — La question posée.** L'étiquette seule (« force », « hypertrophie »)
trie les gens selon ce qu'ils ont lu, pas selon ce qu'ils font. Elle
s'accompagne d'une ou deux lignes disant ce que ça implique en charges, reps et
séries.

**8.5.2 — L'observation le remplace, exercice par exercice**, au seuil habituel de
8 séances. En dessous, la déclaration sert d'amorce. Au-dessus, elle est ignorée
pour cet exercice. La péremption n'est donc pas globale : le squat basculera sur
l'observation bien avant l'élévation latérale, ce qui est le bon comportement.

**Précisé le 19/09/2026 (MOTEUR §9.1.1), pour la zone de reps : l'amorce est une porte.** Sous 8 séances, la déclaration autorise ou interdit une zone ; la zone elle-même se déduit de l'habitude dès la première séance avec un palier. Seul un exercice jamais fait n'a que la déclaration.

**8.5.3 — Un changement déclaré reprend la main.** L'utilisateur peut changer son
profil à tout moment ; la déclaration porte une date, et le moteur ne lit plus que
les séances postérieures pour juger de la zone acceptée. L'ancien historique reste
entier pour les paliers et les charges — **aucune donnée n'est perdue** — mais il
ne vote plus.

Sans cette règle, le réglage serait un bouton qui ne fait rien : quelqu'un avec
trois mois d'hypertrophie derrière lui basculerait sur « force » et ne verrait
rien changer.

> **Principe. Le profil de départ est une amorce que l'observation remplace. Un
> changement de profil est une intention explicite, et une intention datée bat une
> observation antérieure à sa date.**

---

# PARTIE C — DÉCIDER

## 9. Validation d'un palier

### 9.1 La cible — une consigne, pas une prévision

> **La cible n'essaie pas de deviner ce qui sera fait. Elle dit quoi faire.** Double progression à l'intérieur d'une zone de reps (§9.1.2), deux états et rien d'autre :
>
> 1. **Haut de la zone pas encore atteint** → même charge, cible = **niveau validé + 1** (§9.2), sans dépasser le haut de la zone (sauf zone étirée, §9.7).
> 2. **Haut de la zone atteint** → le moteur propose un **test** : **un cran** (§10) sur la dernière série, cible = **bas de la zone**. La charge avance ensuite série par série, selon la règle du test (§9.7).
>
> La condition exacte de « haut atteint », la taille du saut et le sort d'un test réussi dépendent du **réglage de rythme** (§9.8). Tranché le 19/09/2026 : la version précédente montait toutes les séries d'un coup, cible au bas d'une fourchette.

### 9.1.1 La fourchette n'est pas le format

Le format (§8) se **déduit** d'une séance passée pour savoir à quoi la comparer. La fourchette **prescrit** une séance future. Ce sont deux objets distincts, et les confondre casse le moteur de deux façons :

- Un format déduit `mixte` couvre 7 à 8 reps. Une fourchette enfermée dans cette borne n'a qu'une rep de battement — mesuré, **78 % des séances mixtes valideraient dès leur première occurrence**, soit une montée de charge quasi systématique.
- À l'inverse, monter jusqu'au haut d'une fourchette fait franchir la frontière du format. Le moteur changerait silencieusement de référentiel de comparaison au moment même où il demande l'effort.

> **La zone n'est pas le format, et elle ne vient pas du profil de travail déclaré.** Le format sert à lire le passé, la zone à écrire la consigne suivante (§9.1.2). *Révisé le 19/09/2026 : la première rédaction attachait la fourchette au profil de travail déclaré.*

**Qui décide de la zone d'un exercice — ordre fixé le 19/09/2026 :**

1. le **plan** d'un programme, quand il en existera un (§9.10) ;
2. la **correction** de l'utilisateur sur cet exercice (`zones_exercice`, ECRAN-SAISIE §3.8) ;
3. l'**habitude observée**, dès la première séance avec un palier (§9.1.2), calculée sur les séances postérieures au dernier changement de profil déclaré (§8.5.3) ;
4. le **profil de travail déclaré**, pour un exercice jamais fait (§8.5).

> **Delta du 31/10/2026 (193-3) — le rang 1 est branché** : la zone que la routine fixe pour le jour (`routine_exercises.zone`) passe avant la correction (§9.29).

**Dans le code, au 19/09/2026 : seuls les rangs 2 et 3 existent.** Le plan (rang 1) viendra avec les programmes ; le profil de travail déclaré (rang 4) n'est encore ni stocké ni calculé. Sans correction ni habitude, un exercice n'a pas de zone, et le moteur se tait.

**Le rang 2 est branché — 20/09/2026 (48b-7).** La correction est la ligne la plus récente de `zones_exercice` pour l'exercice (par `corrigee_a`) ; une zone vide ramène à la déduction. **Elle l'emporte sur tout**, zone figée d'un étirement comprise, et sur la règle de bord : une zone choisie sous 3 reps d'habitude suit la règle de sa zone. Elle tient jusqu'à ce que l'utilisateur la change. Le fondement porte alors `correction.zoneDeduite` — la zone d'après l'habitude, ou rien — pour que la feuille « Pourquoi » la dise.

Le profil déclaré garde son rôle du §8.5 : une porte, pas une suggestion. Sur un exercice de moins de 8 séances, il autorise ou interdit une zone ; il ne choisit jamais la zone à la place de l'observation.

### 9.1.2 La largeur de la fourchette — ce qu'elle ne décide pas, et ce qu'elle décide

**Delta 12/11/2026, décision d'Aurélien (chantier « première séance sûre », PR 2) — la règle de bord ne MONTE jamais sur une seule séance lue.** Sous 3 reps d'habitude, sur une histoire d'**une seule séance lue** (`lectureDuCouple().toutes`, une séance non neutre avec au moins une série au palier — le calage compte comme une séance lue), la consigne **garde la charge** : état `bord_garde`, fondement `bord = { charge, reps, unique: true }`, ligne `{ palier, reps faites }`, pas de ligne haute. « Une seule séance ne fait pas une habitude » : un calage fini à 25 kg × 2 ne propose pas 27,5 kg. L'ordre des cas de `consigneDeBord` devient : vague → recul (une barre ratée fait toujours reculer) → **unique** → garde par réserve → montée. Dès la **deuxième** séance lue, la décision 180 s'applique telle quelle (deux séances au même format sous 3 reps : inchangé). **Ce que ça ne guérit pas** : la séance suivante refera 25 × 1-2 et, avec deux séances sous 3, le bord s'ouvre légitimement au sens de 180 ; la vraie correction (redescendre à 20 × 8) demande les reps visées d'une séance passée, absentes de `sets` — une PR à part. Le rang 3 de §9.1.1 (l'habitude observée dès la première séance) n'est PAS amendé : la zone déduite n'est pas touchée. **I152** (`_lues`, non énumérable) : aucune montée de bord sur une seule séance lue ; la garde « unique » garde le palier aux reps faites.

**Delta 20/11/2026 — lot E « revue des règles », A2 : en « Me ménager » (Prudent), sous 3 reps, deux séances au même palier avant de monter (I240).**
Tour de table TT2-A Q2, contradicteur à froid CONTRA-TT2 A2 (« tient avec corrections »). Constat : la règle de bord montait d'un cran à CHAQUE
séance dès la deuxième séance lue, Prudent compris, alors que §9.8 dit pour Prudent « deux séances de suite, même palier » (écart relevé par F1 et
CONTRA-A). **Règle** : en Prudent, la montée de bord (`bord`) n'est donnée que si la séance lue d'AVANT a aussi tenu cette charge — `precedente`
au même palier (`memeCharge`), la consigne qu'a reçue la dernière venant de la règle de bord (`prec`) et n'étant ni un recul ni une vague (la
séance d'avant n'a pas été ratée). Sinon `bord_garde` avec `bord.confirmation`, UNE séance, à la charge et aux reps faites, sans ligne haute :
« 140 kg × 2, toutes les reps. Je garde 140 kg une séance de plus avant de monter. » (« je » : la charge est une décision du coach, jamais « on »,
VOIX et I162) ; le Pourquoi ajoute « Réglage « Me ménager » : sous 3 reps, je monte après deux séances de suite à la même charge. ». La garde
« une seule séance » (`lues === 1`, delta du 12/11) **vaut confirmation** (sinon garde, garde, monte : trois séances au premier palier). **La séance
de confirmation est neutre pour le compteur, sur ses CINQ champs** (`sans`, `total`, `aRecule`, `record`, `depuisRecord`, avec `meilleur`, `recul`,
`repsRecord`), comme la tenue après un zéro (`tenueNeutre`) : sinon la vague (`sans ≥ 3`, −5 %) et la carte « Passer à 3-5 reps » (le compte long)
arriveraient deux fois plus vite en Prudent. Une barre ratée fait toujours reculer ; l'absence de tolérance d'une rep (une série sous la visée =
ratée) reste, exception nommée de la règle de bord. Normal et Franc : inchangés (une séance suffit). **I240** (`verifierBordUneSeance`) : en
Prudent, aucune consigne `bord` sans une séance lue d'avant au même palier, non ratée (`_confirmee`, non énumérable, comme `_lues`) ; la garde de
confirmation n'existe qu'en Prudent, garde le palier aux reps faites, sans ligne haute. Tests : `tests/unit/v2-lot-e-bord-prudent.test.js`.

**Delta 29/10/2026, décision d'Aurélien (186) — le dépassement ne change plus la zone tout seul.** Les reps AU-DESSUS du haut de la zone ne comptent dans l'habitude que jusqu'au haut : 17-16-15 en Volume (10-12) comptent 12-12-12. La zone en vigueur à chaque séance est celle que l'habitude des séances d'avant range (tous formats confondus ; les trois premières séances, où l'habitude n'est pas encore installée, ne se plafonnent pas : une première séance à 5 reps ne bloque pas l'exercice en Lourd). Le plafond ne vaut que pour les séances qui ont REÇU une consigne (`sousConsigne`) : une habitude installée sans consigne se compte entière et peut ranger l'exercice. La zone change donc par un choix de la personne ou par une habitude installée sans consigne. **La carte « Passer en <zone suivante> »** (Volume vers Séries longues ; `MARCHE_SCHEMA`, la carte du schéma, `poserZone` à l'acceptation) vient après TROIS séances de suite à la même charge de travail, chacune au-dessus du haut de la zone ; jamais depuis une zone de force, jamais au plafond de la salle ni en gros cran sans issue, ni en semaine allégée, ni dans un bloc de programme en cours. « Garder Volume » est écrit (un pari refusé) et la carte se tait six séances. Le texte dit un fait (« 40 kg × 15 depuis 3 séances, au-dessus du haut de ta zone. »), jamais un jugement. **I71** (plan.js, `verifierDepassement`).

**Delta 26/11/2026 — le plafond de 186 est celui du RANGEMENT (correctif de 186, aucune décision nouvelle).** *Le défaut.* 186 écrit « la zone ne bascule plus seule sur un dépassement », mais le plafond était le HAUT PRESCRIT de la zone en vigueur, et `RANGEMENT` range ce haut dans la zone SUIVANTE : le haut de Mix (8) est une habitude d'Hypertrophie, celui d'Hypertrophie (10) une habitude de Volume. Une personne qui faisait exactement ce que la consigne demandait (7 reps en Mix, visée 8) comptait 8, la zone déduite changeait (`nouvelle_zone`), la cible repartait vers le haut de la zone suivante, et la charge restait plate (40 × 8, puis 10, puis 11, 12). Lourd (5), Volume (12) et Séries longues (20) tiennent : leur haut est déjà celui de leur rangement. *La règle.* Le plafond d'une zone est **le plus haut nombre de reps que `RANGEMENT` range encore dans elle** : Mix 7, Hypertrophie 9, Lourd 5, Volume 12, Séries longues 20 (`plafondDeLaZone`, `poserPlafonds`, un seul endroit ; le haut PRESCRIT ne change pas, la visée va toujours jusqu'à lui). Une habitude installée sans consigne se compte toujours entière ; les trois premières séances ne se plafonnent toujours pas (186). *Une zone CHOISIE* (correction, plan, bloc) ne passe pas par ce plafond : sa cible, son haut et sa réserve sont ceux de la zone choisie ; seul ce que la feuille « Pourquoi » dit de l'habitude (et de la zone que les séances auraient donnée, §9.1.1) suit le même rangement. *Rejeu* (banc de rejeu du fil) et tests : `tests/unit/v2-depassement-186-rangement.test.js`. *Dette notée* : les trois premières séances, non plafonnées par 186, laissent un débutant qui monte d'une rep par séance entrer une fois en zone suivante (séance 3) avant que le plafond ne le ramène (séance 4) ; la question (plafonner dès la première séance, au risque de bloquer une première séance basse en Lourd) n'est pas dans 186 : décision d'Aurélien.

C'est le point qui a coûté une journée entière de calibration inutile, et il doit être écrit en tête du chapitre.

Le haut de la fourchette **n'est pas observable dans l'historique** : sur 1 542 montées de charge des cinq profils, le compte de reps qui précède une montée est identique à celui qui précède une séance ordinaire (10 contre 10 en hypertrophie, 5 contre 5 en force). Personne n'a jamais pratiqué la double progression dans ces données, aucun outil ne le leur ayant demandé. Trois campagnes de calibration ont ensuite échoué sur le même mur : les reps sont **un nombre choisi**, concentré sur sa médiane (53 à 85 % des séances y tombent exactement, 2 à 5 % à médiane+1), de sorte que tout seuil saute de « déclenche presque toujours » à « déclenche presque jamais » avec une rep d'écart.

> **La fourchette s'autorégule, donc sa largeur ne peut pas bloquer le système.** Trop large : une séance de plus pour atteindre le haut, mais une rep gagnée à chaque passage — la progression a lieu quand même. Trop étroite : la charge monte plus vite, et si elle monte trop vite le haut n'est plus tenu, donc le palier reste. **Aucune valeur ne peut enrayer la mécanique.** Chercher la largeur *exacte* est donc une erreur de conception.

**Mais elle n'est pas libre pour autant — nuance essentielle.** La largeur ne décide pas *si* on progresse, elle décide **comment** : fourchette large, la progression passe surtout par les reps ; fourchette étroite, surtout par la charge.

Or les deux ne sont pas équivalents selon l'objectif. En hypertrophie ils le sont — Schoenfeld et al. (2017, 21 études) montrent une croissance équivalente sur une large gamme de charges, dès lors que les séries sont proches de l'échec. En force, non : **la force est spécifique à la charge travaillée.** Gagner des reps à 100 kg ne rend pas fort à 140.

Mesuré sur les cinq profils, la répartition va dans le mauvais sens :

| Format | Progrès en charge | Progrès en reps | Part de la charge |
|---|---|---|---|
| Force | 98 | 169 | **37 %** |
| Mixte | 110 | 99 | 53 % |
| Hypertrophie | 534 | 667 | 44 % |

En format force, **un progrès sur trois seulement passe par la charge** — moins qu'en hypertrophie, alors que c'est le format où elle compte le plus.

> **La largeur est le levier de l'objectif, et elle suit le nombre de reps — pas une étiquette déclarée.**

**Tranché le 19/09/2026 : cinq zones remplacent la fourchette en cloche.**

| Zone | Reps | Nature du travail | Appui |
|---|---|---|---|
| **Lourd** | 3-5 | force | NSCA ; Schoenfeld 2021 : la zone 1-5 bat le 8-12 pour le 1RM |
| **Mix** | 6-8 | charnière force/hypertrophie | charnière des deux zones NSCA |
| **Hypertrophie** | 8-10 | hypertrophie | zone canonique |
| **Volume** | 10-12 | hypertrophie, accessoires | zone canonique ; les deux voies se valent (Schoenfeld 2017) |
| **Séries longues** | 15-20 | isolation légère, endurance musculaire | NSCA — endurance au-delà de 12-15 |

**Menu fixe**, proposé par Aurélien. Il couvre **97 habitudes sur 100** sur les cinq profils (banc M7). Réserve : cinq pratiquants d'un même entourage.

**La zone est une intention, et la double progression se fait à l'intérieur.** C'est la correction d'un défaut de la cloche : elle plaçait l'habitude au bas de la fourchette et faisait monter les reps au-dessus. Au squat, elle demandait `125 × 6`, donc des séries de 6 à 7 reps sur un mouvement lourd, alors que ce paragraphe cite lui-même Schoenfeld 2021 pour la force à 1-5 reps.

**Déduite, jamais demandée (§1.1).** L'**habitude** est la médiane des reps de **toutes les séries au palier** sur les **8 dernières séances** du couple exercice-format — le couple est désigné par le format de **2 des 3 dernières séances** (à égalité entre trois formats, celui de la plus récente ; §8.2) —, **arrondie à l'entier supérieur**, et calculée sur les seules séances antérieures à celle qu'on prescrit (§9.12). Pourquoi 8 séances : sur tout l'historique, 7 des 23 exercices actifs du compte A étaient mal rangés (banc M12) ; la fenêtre de 8 est **décidée sur cette mesure**, pas démontrée par la littérature, et les coachs changent de reps au rythme de cycles de 3 à 6 semaines. *(28/10/2026, audit « un fil, un coach », C-F1 : Williams et al. 2017 a été cité ici pour « pondérer le récent » ; l'article identifié traite des moyennes mobiles pondérées du ratio aigu:chronique de charge, famille d'outil que REFERENTIEL §6 classe INTERDITE comme prédicteur de blessure, et ne dit rien sur la longueur d'une fenêtre d'habitude de reps. Citation retirée ; aucune valeur changée.)*

**Pourquoi 2 séances sur 3 — décidé le 19/09/2026 après simulation** (`banc_consigne48.py`). Avec la dernière séance seule, une séance isolée — une décharge à 10 reps — faisait basculer la zone. Avec la majorité des 8 dernières, un nouveau bloc — le squat passé de 7 reps à 5 le 31/08 — restait ignoré cinq séances. Deux sur trois : une séance isolée ne fait jamais basculer, un nouveau bloc est suivi dès sa 2ᵉ séance.

**La table de rangement — précisée le 19/09/2026, et c'est la seule règle** (celle du banc, qui a servi à toutes les mesures) :

| Habitude | Zone |
|---|---|
| 1 ou 2 | aucune zone : règle de bord ci-dessous |
| 3 à 5 | Lourd |
| 6 ou 7 | Mix |
| 8 ou 9 | Hypertrophie |
| 10 à 12 | Volume |
| 13 et plus | Séries longues |

Deux zones se chevauchent (8 appartient à Mix et à Hypertrophie) : c'est la table qui range, pas l'appartenance à l'intervalle. Une habitude de 8 range en Hypertrophie ; l'utilisateur peut toujours choisir Mix (ECRAN-SAISIE §3.8).

**Corrigeable d'un geste.** L'utilisateur touche l'étiquette de zone dans l'en-tête du bloc (ECRAN-SAISIE §3.8) et choisit dans le menu, sans saisie libre. La correction vaut **pour l'exercice, toutes routines confondues**, et elle devient la vérité (§1.1). Elle s'écrit dans `zones_exercice` (append-only) ; une zone vide rend la main à la déduction. **Priorité (amendée le 05/10/2026, chantier 53) : la déclaration la plus récente l'emporte, puis la déduction.** Un bloc pose ses zones **à son début**, comme des lignes datées de `zones_exercice` (`origine = 'bloc'`) ; une correction de la personne pendant le bloc est plus récente, donc **elle l'emporte** — la personne décide (§1.1). Une seule notion, une seule lecture (`zoneEnVigueur`, `correctionAu`) : pas de troisième étage. Pas de zone par jour (`routine_exercises`) : l'ondulation (deux zones d'une même barre dans une semaine) reste notée pour plus tard.

**15-20 reste une zone, pas une cible nue.** « Vise 15 » serait inatteignable après un gros saut ; avec un bas, le moteur repart de là où l'on atterrit.

**Deux règles de bord.**

> **Sous 3 reps, le moteur ne demande jamais une rep de plus.** Il propose le plus petit incrément de charge disponible, rien d'autre. C'est une **règle décidée** (Aurélien, 26/10/2026, 174), pas un résultat démontré : une rep vaut environ 3 à 4,5 % de charge à ces reps (table du moteur, `PCT_MAX_PAR_REPS` : 4,5 % de 1 à 2 reps, 3,3 % de 2 à 3), si bien qu'à 1 ou 2 reps de l'échec la marge de l'estimation devient trop fine pour qu'une rep de plus se lise, et prescrire « une de plus » sur un simple lourd revient à demander un record à chaque séance. *(28/10/2026, audit C-F2 : le « ±18 % » qui était attribué ici à Jovanovic & Flanagan 2014 n'a pas été retrouvé dans l'article, qui porte sur l'entraînement basé sur la vitesse ; il n'est plus cité. Le seul chiffre de variabilité du dépôt est Grgic 2020, écart relatif médian 4,2 % (§16.2) : la règle reste défendable avec lui. Aucune valeur changée.)*

> **26/10/2026, décision d'Aurélien (174) — le coach sait reculer, sous 3 reps.** *(Après délibération avec Gemini ; maquette « le coach sait reculer ».)* **Aller à l'échec n'est jamais un motif :** noter 0 en réserve ne déclenche, à lui seul, ni recul ni remède différent. Le coach ne répond qu'à une **barre ratée** (des reps *saisies* sous les reps visées) ; toute règle marche sans réserve notée. Pour la règle de bord avec charge (pas le poids du corps, pas l'aide : `etirement_reps` inchangé), selon la séance d'avant (même couple, hors séances allégées, qui sont neutres) :
>
> | La séance d'avant | Consigne (état) |
> |---|---|
> | Toutes les reps visées, avec la réserve visée ou sans réserve notée | le cran au-dessus, mêmes reps (`bord`, comme avant) |
> | Toutes les reps visées, réserve notée sous la visée (Lourd : 2 en Normal et Prudent, 1 en Franc), et la séance d'avant n'était pas déjà ce cas à cette charge (`precedenteAuHautSansMarge`, la sortie de 169). *Delta 19/11/2026 (« Une seule garde », C-1 et C2, §9.30) : une dernière série « Au max » faite comme demandé (réserve notée ≥ réserve demandée) n'en est exemptée que si elle prouve une marge, reps + réserve notée > reps visées (2 reps à l'échec pour 2 visées : la garde ; 3 reps à l'échec : le cran au-dessus)* | **même charge**, mêmes reps, une séance (`bord_garde`) |
> | Idem, déjà ce cas à cette charge | le cran au-dessus (`bord`) |
> | **Ratée** : une série au palier sous les reps visées par la consigne reçue (`consigneDeLaSeance`) | `voisine(P, −1)`, **aux reps visées**, pas aux reps faites (`bord_recul`) |
> | **3 séances comptées sans monter** | l'arrondi au cran de P × 0,95, au plus bas `voisine(P, −1)`, aux reps visées (`bord_vague`) |
>
> *Le compte « sans monter ».* Propre à la règle de bord (le compteur de stagnation, §12, ne voit pas ces consignes sans zone), lu sur l'historique par récurrence : chaque consigne porte, hors du fondement, le meilleur palier de la série de séances sans zone, le nombre de séances sans monter et un recul en cours. Une séance **monte** quand elle réussit au-dessus du meilleur (une tentative ratée ne fixe pas le meilleur). Remises à zéro : une montée, une **reprise**, un changement de zone, la séance qui suit une vague ; **retrouver son meilleur après un recul** (réussi au palier du meilleur) n'est pas une séance qui stagne — sans cela, 140 raté, 137,5 réussi, 140 réussi serait une « vague » au moment même où l'on récupère. Une séance allégée est neutre (§14.4). L'historique remonté est borné (10 séances).
> Phrases : recul « 140 kg × 1 sur 2 visées. On repart d'un cran plus bas, aux mêmes reps ; on remonte dès que les deux passent. » · garde « 140 kg × 2, sans marge. On garde 140 kg ; la prochaine fois, on retente au-dessus. » · vague « 140 kg × 2 depuis 3 séances. On repart de 132,5 kg pour reprendre de l'élan. » La réaction en séance reste muette (§9.14). **Invariant I65** *(174)* : une consigne de bord après une séance ratée ne propose jamais plus que le palier de cette séance, et vise les reps visées ; une vague ne monte pas ; une garde garde le palier.

> **26/10/2026, décision d'Aurélien (174, 3e commit) — six séances sans monter : la zone 3-5 est PROPOSÉE.** Quand le **compte long** de la règle de bord atteint **6** (les séances de la série qui n'ont pas dépassé son record ; la vague le laisse courir, un nouveau record le remet à zéro, retrouver son record après un recul ne compte pas), le coach **propose** de passer l'exercice en zone 3-5 quelques semaines. Il ne change rien sans accord (« le moteur propose, l'utilisateur décide »). **Seul le compte parle** : noter 0 en réserve ne l'avance ni ne le retient. La marche est celle du **schéma** (§14.5, `MARCHE_SCHEMA`), réutilisée telle quelle : la même carte sous l'exercice, la même réponse (`repondreSchema`), le même pari d'escalier (`marche = 'schema'`), et l'acceptation pose la zone `lourd` par le geste de la correction de zone (`poserZone`). Ce qui est factorisé : la carte part d'une consigne **sans zone** (`consigneDExercice` fige `bord`, `carteBordSchema` rédige, `marcheDuBord` dans `plan.js` décide) ; rien d'autre n'est dupliqué. Texte : « 140 kg × 2 depuis 6 séances, malgré le recul. » (sans « malgré le recul » si aucun recul ni vague n'a eu lieu) puis le détail « Quelques semaines en 3-5 reps peuvent relancer la barre, avant d'y revenir. » ; boutons **« Passer à 3-5 reps »** / **« Garder les doubles »** (« les simples » à 1 rep, « Garder N reps » sinon). Elle part à la **sixième séance exactement** (un déclenchement) et **ne revient pas** dans le même blocage, répondue ou non (une réponse du blocage — un pari `schema` daté depuis le record — la retient aussi) ; **dans un exercice d'un bloc de programme en cours : le silence** (I39). **245 (F3, validé le 05/11/2026) — l'échelle des pompes et les tenues de street.** (a) Pompes : la prise serrée au rang 4 (avec les déclinées), le diamant au rang 5, avant l'archer (catalogue ; migration par Claude.ai). Ni l'un ni l'autre n'est jamais proposé quand la personne ménage le COUDE : `Modele.marcheSuivante` reçoit `o.ecartee(slug)` (l'app y met `Generateur.zonesQuiEcartentLaMarche` : seule la zone coude, et seulement le motif `triceps` — le diamant et la prise serrée — écarte une marche ; **aucune autre zone n'écarte de marche**, dos à ménager : les tractions assistées restent proposées ; élargissement aux autres zones : non validé, noté pour plus tard (05/11) ; le poignet n'est pas une zone du produit), le filtre est posé une seule fois ; une marche écartée n'est pas remplacée par la suivante (on ne saute pas un rang). (b) Depuis une aide, **0 rep stricte au premier essai** (l'exercice n'a été fait qu'une fois, toutes ses séries à 0, et une marche assistée de la même échelle a déjà été faite) : la marche d'en dessous tout de suite, sans attendre quatre séances (`faits.premierEssaiRate`, `marcheDuDessous`) ; « Pas une rep sans aide, au premier essai. » ; une seule fois par exercice (une marche d'en dessous déjà proposée ne revient pas). Insister sur un mouvement raté à 0 est le moment des blessures de coude et d'épaule (avis du kiné). (c) Les tenues (soutien aux barres parallèles, au-dessus de la barre fixe, aux anneaux ; grenouille d'équilibre) entrent dans leur échelle au rang 1 mais ne sont **jamais proposées par une carte** : `marcheSuivante` et `marcheDEnDessous` ignorent une marche dont la mesure (`temps` contre reps) diffère de celle de l'exercice en cours (`Modele.memeMesure`) ; elles restent visibles dans « Ton échelle ». Aucun slug en dur. **Invariant I133** : aucune carte ne propose une marche de mesure différente de l'exercice en cours, ni le diamant ou la prise serrée sur une zone coude à ménager (`Modele.verifierI133`, sur tout le catalogue ; I231 admet le premier essai raté à compteur 0).

**Invariant I67** *(174)* : la zone 3-5 n'est jamais proposée avant six séances, à un exercice qui a une zone, sans charge, pendant une semaine allégée ; la marche est le schéma vers `lourd` ; la carte ne parle ni de réserve ni d'échec.

> **Jamais au-delà de 30 reps.** La zone Séries longues s'arrête à 20, mais une zone étirée (§9.7) peut monter plus haut, jamais au-delà de 30. Mesuré (banc M15) : sur les crans de plus de 10 %, 41 tests ratés sur 100 exigeraient plus de 20 reps pour regagner les reps perdues, aucun plus de 30. Au-delà, on ne propose plus d'allonger, on propose de charger.

**La zone appartient au couple exercice-format, pas à la personne.** C'est le point le plus important du tableau, et il est contre-intuitif : ce n'est pas le powerlifter qui vit à 3-5 reps et le pratiquant loisir à 15+. **Le powerlifter couvre le spectre le plus large** — maximaux à 1-3, force à 3-5, accessoires à 8-12, élévations latérales et gainage à 15+. Une pratique orientée hypertrophie en couvre moins ; une pratique d'entretien reste sur une bande étroite autour de 10-15.

> Un même utilisateur a donc, **le même jour**, un squat en zone Lourd et des élévations latérales en Séries longues. Le moteur le gère sans rien demander, puisque la médiane est déjà calculée par couple (exercice, format). Une largeur attachée au profil de travail déclaré aurait imposé la même valeur à tous ses exercices — c'était l'erreur de la première rédaction de ce paragraphe.

L'habitude range l'exercice dans une zone ; c'est ensuite la zone qui fixe le bas et le haut. Avec le rangement retenu, l'habitude tombe au bas de sa zone ou dedans : le moteur ne demande pas moins que ce que la personne fait déjà. Aucune de ces valeurs n'a besoin d'être exacte — l'autorégulation reste entière, seule l'orientation du progrès change.

**Mesure de contexte.** Répartition des couples exercice-format des cinq profils par zone : 1-2 reps **0,4 %** · 3-5 **2,2 %** · 6-7 **3,1 %** · 8-12 **65,2 %** · 13-15 **15,4 %** · 16+ **13,7 %**. La zone force est marginale dans cette base — les bornes basses viennent donc de la pratique du coaching, pas de la mesure, et sont à revoir si des profils de force arrivent. La zone haute, elle, représente **29 % du travail réel** et était mal servie par la version précédente, qui l'aurait élargie au lieu de la resserrer.

### 9.1.3 Les deux garde-fous

> **Statut au 19/09/2026 — plus en vigueur, conservé pour mémoire.** Ces deux garde-fous avaient été calibrés sur un historique sans consigne. **Le garde-fou 1 disparaît avec la règle de transition (§9.1.4)**, dont il n'était que le complément : sous consigne, il produisait des cibles absurdes (tirage visage : « 24,8 × 21 », une rep de plus au-delà du plafond, parce que la charge n'était pas au record du 1ᵉʳ/09). **Le garde-fou 2 est sans objet sous consigne** : le moteur demande une rep de plus à chaque séance, et qui ne l'atteint jamais relève du compteur de stagnation (§12) et de l'escalier (§14). Les mesures ci-dessous restent vraies.

Ce sont les deux seuls résultats de calibration qui ont survécu à la mesure, et ils ne portent pas sur la fourchette mais sur le droit de proposer une montée.

> **Garde-fou 1 — ne jamais proposer de monter si la charge courante n'est pas au record de l'exercice.**

Mesuré : **une montée de charge sur deux chez le profil le plus assidu (51 %) est un retour à une charge déjà utilisée**, pas un record — oscillation, pas progression (compte B 44 %, compte C 39 %, compte D 30 %, compte E 24 %). Proposer une montée en pleine oscillation revient à pousser dans le vide.

Ce garde-fou a un effet mesuré sur le résultat, pas seulement sur la logique. Conjugué au signal de dépassement, il porte le taux de montées qui **tiennent** (charge réutilisée dans les trois séances suivantes) à 80-92 % selon le profil, contre 70-77 % pour les montées spontanées des mêmes personnes. Et sur 210 séances où il aurait parlé sans être suivi, la personne est montée quand même **deux séances plus tard dans 72 cas** — un tiers des occasions étaient simplement en retard.

> **Garde-fou 2 — quand rien ne dépasse, l'ancienneté du palier prend le relais.**

Un dépassement spontané (une série au-delà de la médiane) est une information involontaire, donc riche. Mais certains profils ne dépassent jamais : le compte C tombe pile sur son plan 85 % du temps, et le signal n'existe pas chez lui — la règle de dépassement ne parlait que sur 1 % de ses séances. Le repli est **le plan tenu à la même charge depuis trois séances**, qui la fait passer à 25 % de séances couvertes avec 30 occasions rattrapées.

**Hiérarchie, pas fusion.** Fusionner les deux dégrade le résultat (86 % → 80 % sur le profil assidu). Le repli ne s'active que lorsque le signal de dépassement s'est taise depuis un nombre de séances à calibrer.

**Ce seuil de bascule est le seul paramètre de niveau qui reste** — et il ne se règle pas sur la personne. Vérifié en regroupant 192 exercices des cinq profils par vitesse de progression : le signal de dépassement tient 88 % dans les deux terciles supérieurs, indépendamment de la vitesse, ce qui rejoint Nuzzo et al. (2024) — le statut d'entraînement ne module pas le rapport reps/%1RM. Le niveau doit changer **l'incrément**, que le §10.1 déduit déjà du pas de salle observé, pas le déclencheur.

### 9.1.4 Ce qui change quand l'app prescrit — tranché le 10/09/2026

Les garde-fous du §9.1.3 ont été calibrés sur des données produites **sans aucune consigne**. Le dépassement spontané y existe parce que personne ne recevait de nombre à atteindre. Dès que l'app affiche une cible, l'utilisateur tombera dessus — comme le compte C, à 85 % — et ce signal disparaîtra.

**Le dilemme était mal posé.** Le dépassement n'est pas un signal à préserver : c'est un **substitut**. Faute de savoir si la personne avait atteint une cible, on regardait si elle dépassait son habitude. Une fois la cible affichée, le détour n'a plus lieu d'être — le moteur sait si les 6 reps demandées ont été faites.

> **Sous prescription, la règle principale est la double progression elle-même (§9.1) : haut de la zone atteint → test d'un cran (§9.7).** Aucun proxy.

Rôle de chaque pièce après cette bascule — **révisé le 19/09/2026** :

| Pièce | Statut sous prescription |
|---|---|
| Double progression dans la zone (§9.1, §9.1.2) | **règle principale** |
| Règle du test (§9.7) | **fait avancer la charge**, série par série |
| Réglage de rythme (§9.8) | règle la condition de montée, le saut, le sort d'un test réussi |
| Garde-fou 1 — au record de charge (§9.1.3) | **retiré** avec la transition |
| Garde-fou 2 — ancienneté du palier (§9.1.3) | **sans objet** sous consigne |
| Dépassement ≥ médiane+1 (transition) | **supprimé** |

**Pourquoi la transition est supprimée.** Elle devait éviter un moteur muet au premier jour. Mesuré (banc M13) : elle n'ajoute presque rien aux zones, et ce qu'elle ajoute, ce sont surtout des exercices d'isolation dont les reps ont dérivé par choix (écarté machine, triceps corde passés à 15 reps) : elle prenait une dérive de pratique pour un progrès. Les tests la remplacent : on part du palier actuel et l'on sonde par une série test, là où elle montait toutes les séries d'un coup. C'est ce que recommandent la science (autorégulation par série test, Zhang et al. 2021) et les coachs (démarrer prudemment, Wendler).

**Ce qui reste à vérifier sur les premières données réelles.** La bascule suppose que la cible sera atteinte assez souvent pour faire avancer la double progression. Si les cibles sont manquées bien plus souvent que prévu, c'est le rangement en zones (§9.1.2) ou le réglage de rythme (§9.8) qu'il faudra revoir, pas la règle. Chaque consigne écrite dans `predictions` porte sa zone et son réglage (§9.11) : c'est ce qui rend cette vérification possible. **Les premières semaines d'usage sont un test, pas une mise en service.**

### 9.2 Règle

> **Les deux premières séries atteignent la cible. Les suivantes sont tolérées à −1 rep.**

Cible 5 :

| Profil | Verdict | Raison |
|---|---|---|
| `5-5-5-5` | ✅ valide | plateau plat |
| `5-5-4-4` | ✅ valide | 2 premières à la cible, reste à −1 |
| `5-5-4` | ✅ valide | idem, 3 séries |
| `5-4-4-3` | ❌ pas encore | 2ᵉ série sous la cible |
| `5-3-3-3` | ❌ pas encore | 2ᵉ série à −2 |

Les séries 1 et 2 sont les moins fatiguées, donc les plus représentatives de la maîtrise réelle. Une descente au-delà est une courbe de fatigue normale, pas un défaut de maîtrise.

**Le rang se compte après application des §5 et §6.** Sur un exercice qui monte en charge, la « première série » est la première série au palier, pas la première série de l'exercice.

**Le niveau validé — défini le 19/09/2026.** C'est le plus haut nombre de reps *c* tel que les deux premières séries au palier font au moins *c*, et les suivantes au moins *c* − 1. Une série marquée « max » compte ses reps (§17.4, révisé le 11/10/2026 — 74) ; ce qui l'empêche de faire monter la consigne suivante est au §17.4. Exemples : `5-5-4-4` → niveau 5 ; `4-5` → niveau 4 ; `12-12-11` → niveau 12. C'est ce niveau que la consigne suivante augmente d'une rep (§9.1), et c'est lui qui dit si le haut de la zone est atteint.

Avec **une seule série au palier**, le niveau est son nombre de reps compté ; **sans série au palier**, il n'y a pas de niveau.

**Delta 29/10/2026, décision d'Aurélien (185) — le 0 rep et la série « hors calcul ».**
- **Un 0 rep ne fait jamais un « niveau validé 0 »** : `niveauValide` écarte les séries à 0 rep ; sans autre série au palier, il n'y a pas de niveau. La boucle de singles (A1 : 25×8, 0, 6 → « 25 kg × 1 ») disparaît.
- **Une tentative manquée compte dans la stagnation si sa charge est au plus la charge de travail** (elle bloque le gain de niveau et de test de la séance, pas la montée de palier) ; **au-dessus**, le palier l'ignore, comme avant. « Oui, manquée » l'écrit par le chemin `echec` à 0 rep existant.
- **Une série `sets.hors_calcul = true`** (« Non, ne compte pas », v2_116) n'est pas du travail (`estTravail`) : ni palier (rôle `hors_calcul`), ni niveau, ni crans voisins (`chargeVoisine`), ni fondement, ni records, ni paris, ni jeu. Elle reste au journal et au détail. **I70** : aucune entrée du plan ne la compte (ligne `hors`, ni faite, ni pari, hors des `indices`). **« Non, ne compte pas » se retire (245, D-S3)** : changer la charge ou les reps de la série la remet dans le calcul (la réponse parlait de la série telle qu'elle était), et le menu ⋯ d'une série marquée offre « Compter cette série » (geste `serie_comptee`, observation du pari refaite). Une lecture, `THModele.estHorsCalcul`, dans le moteur, le plan et les faits (`palier.js` garde sa lecture du tag : il se charge avant le modèle).

- **Un exercice fait d'un côté = sa variante du catalogue (« … Un Bras », « Fente bulgare »), jamais une case** (décision d'Aurélien du 05/11/2026, chantier 242) : chaque variante a son max, ses records et ses paris ; aucune série ne porte de marque « unilatéral », et `sets.unilateral` (v2_131) n'est lue ni écrite.

### 9.2 bis La chute de fin de séance — décidé le 30/09/2026 (chantier 49)

> **Une dernière série qui s'effondre après des séries stables ne dit rien du niveau ; elle dit que la fatigue est arrivée. Elle ne tire pas le niveau vers le bas, et la séance suivante ne teste rien de plus lourd.**

**Définition.** La **dernière** série de travail au palier est une **chute** si **au moins deux séries la précèdent**, toutes à la même charge et **à une rep près de la première** (reps comptées, §17.4), et si elle perd **au moins 4 reps et au moins 30 %** par rapport à la première. Exemples : `10-10-6` → chute ; `12-12-11-7` → chute ; `8-7-4` → chute ; `10-4-4` → pas de chute (les séries d'avant ne sont pas stables : c'est la première qui sort du lot) ; `15-15-11` → pas de chute (−27 %) ; `10-10-7` → pas de chute (−3 reps) ; `10-5` → pas de chute (une seule série avant).

**Ce qu'elle change.**
1. **Le niveau validé se calcule sans elle** : `10-10-6` → niveau 10 (et non 7). La zone déduite de l'habitude et le compteur de stagnation lisent ce niveau-là.
2. **À la séance suivante, aucun nouveau test** : un test proposé, un retest ou un retest d'un cran devient **« tenir »** — la ligne au palier, au niveau validé (borné au haut de la zone), sans ligne haute. Une échelle déjà en cours (§9.7 : garde, étend, rejoint, attend) n'est pas touchée.
3. **La réaction en séance n'est pas touchée** (§9.14) : si la personne fait 3 reps de plus que visé, le coach réagit — la séance en cours fait foi.

**Pourquoi.** Les séries 1 et 2 sont les plus représentatives (§9.2) ; une chute qui survient après elles est une courbe de fatigue, pas un défaut de maîtrise — la même logique que la tolérance à −1, poussée jusqu'au bout. Mais une chute annonce une fatigue qui peut durer (19 % de rechutes à la séance suivante, contre 3 %) : la prudence est de ne pas tester plus lourd tout de suite. Les coachs ne montent pas une charge juste après un effondrement ; la science ne dit pas autre chose (la fatigue aiguë se dissipe en 24 à 72 heures, pas toujours d'une séance à l'autre).

**Phrase** (voix du coach) : dans l'en-tête de la séance suivante, en gris, « Mardi : 80 kg × 10, 10, 6. Je ne compte pas la dernière série : on tient 80 kg × 10. » — un fait, puis sa conséquence.

**Delta 25/11/2026 (« Les chutes », §9.2 ter) — la phrase et le plancher changent.** « Je ne compte pas la dernière série » n'existe plus : la phrase dit le fait puis la conséquence, « Dernière série à 6 : tu restes à 80 kg × 10. ». La chute reste retirée du NIVEAU (`niveauValide`, `chuteDe`, leurs autres lecteurs : format, zone, stagnation, `testDe`, cartes de lest et de marche) ; seule la CONSIGNE lit désormais le plancher de la dernière série (§9.2 ter).

**Delta 12/11/2026 (PR 2, §9.42) — amende les décisions 152 et 185.** La décision 152 (23/10/2026, §4) dit qu'une série `echec` à 0 rep « reste une tentative manquée, ignorée » ; la décision 185 (29/10/2026, §9.2) la compte « dans la stagnation si sa charge est au plus la charge de travail ». **Cela ne change pas pour une série isolée** (une tentative manquée parmi des séries qui ont des reps reste ignorée du palier ; le compteur la lit comme avant). **Cela change pour une séance ENTIÈRE à zéro rep** : elle n'est plus « ignorée » (ce qui reconduisait la charge échouée, ou se taisait : `silence/pas_de_palier`) — elle devient neutre pour la consigne ET la consigne suivante est plus légère (`zero_rep`, §9.42). Les reps **vides** restent ignorées (152) : une rep vide n'est pas un zéro (`Modele.seanceAZero`). La question « 0 rep : tu l'as manquée ? » de la saisie reste la porte ; « J'ai eu mal » pose la marque `douleur` dans le geste (§9.20), donc ne devient jamais un « je baisse ». I4 inchangé : la tentative manquée reste hors couverture du coach.

**Delta 26/11/2026 — la charge tapée en ligne 1 vaut « Partir de là » (lot 5 de l'ergonomie, n° 6 ; §9.21 bis, I72 à I74).** Constat (diagnostic du 26/11, `tests/unit/v2-calage-ligne-un.test.js`) : valider une première série de travail dont la charge est tapée en ligne 1 donnait le même plan que « Partir de là » (série écrite, proposition suivante, question de réserve, prérempli, effort visé, aucun pari, rien de plus en base ; `habituelles` ne vit que dans la séance) SAUF `calage.mode` (`approches` au lieu de `habituelle`), `calage.habituelle` (`null`) et la phrase grise : « Deux séries de chauffe de 5, en montant ; puis… » alors qu'aucune chauffe n'est prévue. **Règle** : `Moteur.calagePremiereFois`, pour un non-débutant sans charge déclarée, sans approche validée ni à faire (`prochain !== 'chauffe'`), dont une série de travail à charge > 0 est déjà validée, prend la charge de la PREMIÈRE d'entre elles pour `habituelle` (mode `habituelle`) : mêmes mots que si elle avait été déclarée. **Le coach ne parle d'« approches » que s'il en reste une à faire** (`approcheRestante`, lu par `libellesCalage`) ; approches faites, la phrase est « Après chaque série, dis-moi ce qu'il te restait : je te propose la suivante. ». Le débutant, le mode avec approches (à faire ou faites) et la charge n'en sont pas changés ; la charge proposée ne change dans aucun cas. **Écran** : tant que la ligne 1 est une série de travail, la carte « Ta charge habituelle ? » ne porte plus ni case, ni « kg », ni « Partir de là » : la case de charge de la ligne 1, cernée d'ambre (`x.calage.saisieEnLigne`, `ligne.reponseCalage`, posés par le plan), sert de réponse ; le geste reste unique (✓ de la ligne 1). La question et « Je ne sais pas : on la trouve ensemble » ne changent pas d'un mot. Quand la ligne 1 est une chauffe, la carte garde son champ et « Partir de là » tels quels. Tests : `tests/unit/v2-calage-ligne-un.test.js`.

### 9.2 ter Le plancher de la dernière série — décidé le 25/11/2026 (« Les chutes », règle validée par Aurélien, seuil −2)

> **La dernière série ne fait jamais descendre la cible sous ce que les séries d'avant ont prouvé, et ne la pousse jamais au-dessus.**

**Où.** Dans la consigne seulement (`Moteur.plancherDeFin`, appelée par `consigneSansPlafond` quand `consigneDExercice` passe l'option `plancherDesChutes`), jamais dans `niveauValide`. Ni le compteur, ni la règle de bord, ni `consigneDeLaSeance` ne la lisent par défaut (`consigneRecue` la lit depuis D1, 26/11/2026).

**Règle.** Sur 3 séries ou plus à la charge du palier, séries d'avant la dernière à une rep de la première, aucune à 0 rep, quand la dernière a perdu **2 reps ou plus** (`PERTE_DE_FIN`) : visée suivante = max(niveau validé + 1 borné au haut de zone, niveau des séries d'avant). Rien n'est lu en population protégée, sur une aide, un élastique ou le poids du corps.

**Tenue sans test, une fois de suite.** Quand le plancher a servi, la fois suivante tient la ligne SANS ligne de test (état `tenue_apres_chute`, comme au §9.2 bis). Si la consigne reçue était déjà cette tenue (`tenueDeFinRecue`), le test revient : on ne tient pas deux fois de suite. Prix accepté : en Franc, au haut de zone, une dernière série à −2/−3 retire le test de la séance suivante, une fois ; en Normal et en Prudent seules la ligne et la phrase changent.

**La phrase.** « Une rep de plus » ne se dit que si la visée dépasse ce qui a été fait ET la cible d'avant (`fondement.cibleAvant`, relue par `consigneRecue`). Sinon : « Dernière série à 9 : tu restes à 81,3 kg × 12. » (visée = fait), ou « ta cible passe à 90 kg × 6 » (visée entre le fait et la cible d'avant : point B de #746, 5, 6, 9 pour une cible de 9). Une seule fonction, `Moteur.verbeDeLaConsigne` (champs `baisse`, `tombee`), lue par le gris, le Pourquoi et l'annonce (`annonceDeLaSuite`).

| Séries (cible) | Avant | Avec la règle |
|---|---|---|
| 12, 12, 12, 11 (12) | 13 | 13 |
| 12, 12, 12, 10 (12) | 12, « une rep de plus » | 12, « tu restes » |
| 12, 12, 12, 9 (12) | 11 | 12 |
| 12, 12, 12, 8 (12) | 12 (13 hors haut de zone) | 12 |
| 10, 10, 10, 7 (10) | 9 | 10 |
| 10, 10, 10, 6 (10) | 11 | 10 |
| 4, 3, 2 (4) | 4, « une rep de plus » | 4, « tu restes » |
| 9, 8, 6 (9) | 8, « une rep de plus » | 8, « tu restes » |

**D3 expliqué.** Le 24/11, l'état `tenue_apres_chute` sortait pour 12, 12, 12, 9 alors que `chuteDe` ne voit pas de chute : la série à fond (§17.4, `plafonnerAFond`) adoptait l'état du calcul prudent (une série à fond compte une rep de moins), où la dernière série était retirée comme chute. Le plancher remplace ce chemin, sans changer `niveauValide`.

**Invariant I272** (`Plan.verifierChutes`, `tests/unit/v2-chutes-plancher.test.js`) : (1) depuis les entrées, la visée n'est jamais sous le niveau des séries d'avant (borné au haut de la zone, delta du 26/11/2026) quand la dernière a perdu 2 reps ou plus ; (2) « une rep de plus » ne se dit jamais sans dépasser le niveau ET la cible d'avant, « Dernière série à N » est celle des entrées, l'ancienne phrase est absente. I162 et I164 lisent la même référence (le fait, relevé à la cible d'avant quand la ligne ne la dépasse pas).

**Delta 26/11/2026 (« D2 », décidé par la méthode du projet : recherche, tour de table unanime, contradicteur à froid ; le fondateur a délégué la validation le 26/11 à 6 h 54) — le plancher s'arrête au haut de la zone.** La visée du plancher est **bornée au haut de la zone de la consigne** : visée = min(haut de zone, max(niveau sur toutes les séries + 1, niveau des séries d'avant)) (avant : max(min(niveau + 1, haut), niveau des séries d'avant), qui pouvait viser au-dessus de la zone). Exemple, Lourd 3-5, reçu 100 kg × 5 : `6, 6, 6, 4` visait 6, vise **5** ; `6, 6, 6, 3` aussi. Raison : aucune source lue ne garde une cible de reps au-dessus du haut ; le haut est le plafond, et le surplus de reps devient de la charge (Boostcamp : « the range's own top is the ceiling » ; la série la plus faible fixe la cible, plafonnée au haut). La règle d'avant (25/11, « max(niveau + 1, niveau des séries d'avant) ») est **amendée**, pas appliquée.
- **La phrase se lit contre la ligne que l'écran a montrée** (`fondement.cibleAvant`), dans `verbeDeLaConsigne` (une seule fonction) quand la borne de zone joue (`chuteDeFin` et visée sous `niveauAvant`) : ligne montrée égale à la visée → « Dernière série à 4 : **tu restes à** 100 kg × 5. » (`garde_cible`) ; aucune ligne montrée à cette charge, ou ligne montrée plus haute → « Dernière série à 4 : **ta cible passe à** 100 kg × 5. » (`borne`, `baisse`, et la phrase nomme la dernière série : la baisse vient d'elle) ; ligne montrée plus basse → « ta cible, » comme avant. Partout ailleurs (9, 8, 6 pour une cible de 9 : « Ta cible passe à 100 kg × 8 », sans « Dernière série à 6 ») la règle de #746 B est inchangée.
- **I272 étendu** (`Plan.verifierChutes`) : (1) le niveau des séries d'avant ne s'exige que **jusqu'au haut de la zone**, et la visée d'une ligne issue du plancher **ne le dépasse jamais** ; (3) quand la borne de zone joue, la phrase est « tu restes à » (ligne montrée égale) ou « ta cible passe à » (aucune ligne montrée), jamais « ta cible, » devant une ligne égale. I162 et I164 lisent la même référence (`garde_cible` quand la ligne montrée est égale à une visée bornée).
- **Mesuré le 26/11/2026** (banc de rejeu v4, 320 histoires, 3 834 séances ; grille de 117 171 consignes, séance d'avant variée) : les paires où une rep de plus **baisse** la visée passent de 364 à **0** ; 50 signatures changent dans 16 histoires, toutes d'une ou deux reps vers le haut de la zone ; aucune erreur de `verifierPlan` ajoutée (15 séances en erreur sur main, 14 après : le reste est I255, antérieur). Sur les vraies données (agrégé) : 22 occurrences sur 3 198 d'au moins 3 séries, 2 personnes, 2 saisies dans l'app.
- Prix : la cible baisse de 1 ou 2 reps dans ces cas, vers le haut de la zone ; le test (Franc) reste retiré UNE fois de suite, comme avant.

**Delta 26/11/2026 (« D1 », livré avec D2, jamais avant lui) — la ligne que le coach relit est celle que l'écran a montrée.** `consigneRecue` (la consigne reçue par la dernière séance) est désormais calculée AVEC le plancher des chutes, comme l'écran l'a été (`options.plancherDesChutes` suit `consigneDeLaSeance` → `consignePour`) ; `cibleDAvant` rend sa visée telle quelle. La réapplication du plancher sur la séance d'avant la reçue (environ −8 lignes) disparaît : elle relisait une visée que l'écran n'avait jamais montrée. Le « Où » ci-dessus se lit donc : ni le compteur ni la règle de bord ne lisent le plancher ; `consigneRecue` le lit, pour la consigne seulement. Exemple, **en Normal** : ligne 100 kg × 5 venue de `5, 5, 5, 2`, puis `5, 5, 5, 5` à 1 en réserve : le coach relisait « × 4 » et proposait l'essai à 102,5 kg ; il garde, comme après toute autre ligne 100 kg × 5. En Franc l'essai vient dans les deux cas ; en Prudent « Tu restes ». Raison de l'ordre : D1 seul relit une ligne que le plancher avait posée au-dessus de la zone (12 paires non monotones et 2 séances en erreur de `verifierPlan` de plus) ; avec D2 ces lignes n'existent plus. Mesuré sur le banc v4 : D2 → D1 + D2 change 1 séance dans 1 histoire, aucune paire ni erreur ajoutée. Répare aussi deux phrases fausses après un zéro (la phrase contredisait la ligne montrée).

**Delta 25/11/2026 (écart A, contradicteur v2 point 6) — la phrase suit la règle pour TOUT le monde.** `fondement.cibleAvant` ne se posait que si le plancher était actif : un protégé (65 ans et plus, débutant, Forme), une aide, un élastique ou le poids du corps n'en avaient jamais, et le coach disait « Une rep de plus : 80 kg × 11 » devant une cible qui passait de 12 à 11 (12, 12, 12, 9). Désormais `cibleAvant` est posée, dans la consigne (`plancherDesChutes`), dès que la ligne est à la charge du palier (états `progression` et `tenue_apres_chute`), protégés, aide et poids du corps compris ; l'élastique nommé reste exclu (I162 relit « tu restes à Noir × 9 » contre « Aide 3 kg × 9 » : dette notée), la phrase dit « Ta cible passe à » quand la visée baisse, « tu restes à » à égalité, « Une rep de plus » seulement au-dessus. **La VISÉE des protégés ne change pas** (la règle exclut cette population : « rien d'autre ne change »). Constat laissé à décision : après 10, 10, 10, 6 un protégé vise encore plus haut que les autres (11 contre 10) ; la phrase est vraie, la prudence annoncée aux protégés ne l'est pas toujours (le plancher ne les couvre pas). I272 (sens 2 et 3) vérifie déjà la phrase dès que `cibleAvant` existe.

**Delta 25/11/2026 (écart B, contradicteur v2 point 4) — le test ne saute qu'en Franc.** Le plancher mesure la perte sur la première série : au dépassement (séries au-dessus de la cible), 6, 5, 4 pour une cible de 4 donne une perte de 2 et la tenue sans test retirait l'essai dans TOUS les réglages (156 paires en Normal, 44 en Prudent, contre 0 avant #751) : « une rep de plus » faisait perdre la montée. Ce n'est pas le prix validé (« en Normal et en Prudent, seules la ligne et la phrase changent »). Désormais la tenue sans test et le « une fois de suite » ne valent qu'en **Franc** ; en Normal et en Prudent le plancher change la ligne et la phrase, jamais le test, sauf une vraie chute (§9.2 bis), qui retire le test dans tous les réglages comme avant. Le prix du Franc est inchangé et accepté : 4, 5, 3 (cible 5) donne l'essai, 5, 5, 3 ne le donne plus. Contrôle d'« essai monotone » sur la grille (`tests/unit/v2-chutes-plancher.test.js`) : en Normal et en Prudent, une rep de plus ne retire jamais un essai.

### 9.3 Réserve honnête

Sur l'historique, cette règle aurait envoyé le compte A à une charge supérieure dès une séance `5-5-5-4`, et cette charge s'est écroulée à `4-4-3-3` trois semaines plus tard. **Une seule observation** — insuffisant pour conclure que la règle est trop permissive. À revérifier sur les autres comptes.

**Revérifié le 19/09/2026 sur les cinq profils**, avec le critère « la montée tient-elle » (BANC §12.4 : la charge atteinte est réutilisée dans les trois séances suivantes). Réglage Normal : **79 montées sur 100 tiennent** (386 montées suivies), contre **80 sur 100** pour les montées spontanées des mêmes personnes (1 153). La règle n'est pas plus permissive que leur propre pratique.

### 9.4 Ce que la règle ne peut pas voir

Une série à 5 reps dont la dernière est arrachée s'écrit `5` exactement comme une série propre. **Aucune donnée de charge et de reps ne distingue les deux.** La règle est donc volontairement conservatrice : mieux vaut attendre une séance de plus que valider un palier sur des reps grattées. Le filtre de qualité appartient à l'utilisateur, via l'effort renseigné (§17).

### 9.5 Douze pistes rejetées par la mesure

Toutes ont été implémentées et évaluées sur les cinq profils avant d'être écartées. Elles sont consignées pour ne pas être retentées : plusieurs sont des recommandations classiques de la littérature, et l'une d'elles avait déjà été écrite dans cette spec avant d'être invalidée.

Critère de la colonne de droite : **gain de précision** par rapport au hasard, sur la question « la personne est-elle montée à la séance suivante ».

| Piste | Source | Verdict |
|---|---|---|
| Cible de reps conditionnée à la charge (Brzycki/Epley) | §15 de cette spec | justesse 57 % → **8 %** |
| e1RM-PR glissant | Marzagão 2026 (Fitbod) | **pire que le hasard** sur les 5 profils (−4 à −16) |
| Affaissement des reps dans la séance | littérature vélocité / RP | aucun signal (27 % contre 26 %) |
| Règle 2-pour-2 (dernière série, 2 séances) | Baechle & Earle, NSCA | déclenche 11 % ; freine trop l'assidu |
| Confirmation sur deux séances, toutes variantes | idem | divise le déclenchement par deux |
| Seuil sur la dernière série seule | Greyskull LP | +9 sur un profil, ≈0 sur deux |
| Seuil sur la première série seule | — | inférieur au maximum des séries |
| Fourchette calibrée sur la fréquence de montée | — | falaise 75 % → 16 %, rien entre les deux |
| Relâchement de la règle de validation (1 série au lieu de 2) | — | +5 points, coûte la cohérence |
| Fourchette bornée par le format déduit | — | impossible : frontière à 9 reps, 0 % de validation |
| Record à charge constante | double progression classique | 1 à 5 % des séances, gain faible |
| AMRAP spontané (dernière série ≥ médiane+2) | Greyskull, 5/3/1 | équivalent au dépassement simple, jamais meilleur |

**Le fil commun de tous ces échecs.** Chacune de ces pistes essayait de *prédire* le comportement à partir de l'historique. La variable qui décide — la proximité de l'échec — n'est pas dans les données : le RPE est renseigné sur **1 % des séries d'un seul utilisateur et 0 % chez les quatre autres** *(mesure du 19/09/2026 ; depuis, la réserve notée par « reste N » existe : §17.3, §9.26 — la conclusion ci-dessous tient, la double progression ne prédit rien)*. La littérature contourne systématiquement ce trou en imposant une série à l'échec (Greyskull, 5/3/1, SBS-RTF) ; la doctrine de cette app n'impose jamais l'échec sur une barre ni à une population protégée (§9.30 : une marque « Au max » se pose, se refuse, et ne se déduit pas). La double progression est retenue précisément parce qu'elle **ne prédit rien**.

**Soldé le 19/09/2026.** Ces douze pistes avaient été jugées sur un critère d'imitation — « la personne est-elle montée à la séance suivante » —, que le banc a depuis retiré (BANC §12.3). Rejouées sur le critère « la montée tient-elle » (BANC §12.4) : la **confirmation sur deux séances** et le **2-pour-2** tiennent, et servent de base au réglage Prudent (§9.8) ; les fourchettes sont remplacées par les zones (§9.1.2) ; le reste est exclu par la doctrine. Ne pas les retenter.

### 9.6 Pourquoi la cible ne se corrige pas par la charge

Tentative documentée et **rejetée par la mesure**. Puisque la cible tombe moins souvent juste quand le palier a changé (56,6 % contre 72,6 % sur le compte A, clivage confirmé sur les cinq profils), l'idée était de la conditionner à la charge via le modèle du §15.

Résultat : la justesse s'effondre de 57 % à 8 % sur le compte A, et dans les mêmes proportions partout ailleurs, quelle que soit la pente retenue.

La raison, sur 1 544 changements de charge : **la variation médiane du nombre de reps est zéro dans toutes les tranches**, y compris au-delà de +10 % de charge. Ce qui change n'est pas la médiane mais la dispersion — écart-type des variations de reps de 1,50 à charge inchangée contre 3,00 à charge changée.

> **Un changement de charge n'abaisse pas la cible, il élargit l'incertitude autour d'elle.** Le moteur n'en déduit rien : c'est exactement le cas où la cible sera le plus souvent ratée, et rater n'est pas un événement (§12).

Ceci vaut pour la déduction de la cible. *(Le modèle charge/reps du §15 est ARCHIVÉ depuis la 187 : le filet du premier passage est le calage par la réserve, §9.21.)*

### 9.7 La règle du test — tranchée le 19/09/2026

> **251 (05/11/2026) — un test se mérite dans la séance.** Une série de travail du jour ratée sous la zone, ou allée à l'échec, retire la ligne de test de CETTE séance (§9.39, « La porte du cran ») ; « Tenter » la rend. *Delta 19/11/2026 (« Une seule garde », I232) : à garde 0 des lignes (réglage Franc en Hypertrophie, Volume, Séries longues), une série notée à fond à au moins le bas de la zone a fait ce que la ligne demande : elle n'est pas « allée à l'échec » et le test reste ; seule une série sous le bas de la zone le retire.*

**Delta 29/10/2026, décision d'Aurélien (186) — le hors-palier.** Une série de 1 à 2 reps à +15 % ou plus de la charge de travail (quand la zone vise 5 reps ou plus ; approchée par : une série de 3 reps ou plus existe à la charge de travail) ET à plus de deux crans du matériel, ou une série de type `test` (`sets.type_serie = 'test'`, v2_117, au menu ⋯ de la série : « Série de test »), est HORS PALIER : ni palier, ni habitude, ni cran, ni exploration que le test lirait ; elle reste un record possible et entre dans le maximum estimé. Le « Pourquoi » le dit : « Ton single à 190 kg est un record ; il ne compte pas dans ta charge de travail. » (ou « ne compte pas… » si ce n'est pas un record). La série « Non, ne compte pas » (`hors_calcul`, 185) l'emporte. **L'étirement ne s'ouvre plus « faute de cran »** quand le test dépasse le pas du matériel de la barre ou des haltères (le cran voisin est le pas réel, `§10.2`) : il ne s'ouvre que si le test EST le plus petit cran. **I71.**

Énoncé d'Aurélien : « L'exploration sert de test à la montée d'une charge. Si on atterrit dans la fourchette et pas en dessous, on réessaye la prochaine fois de refaire ça une série de plus, ou garder en dernière série mais en grattant des reps. »

> **Une série plus lourde que le palier est un test. S'il atterrit au moins au bas de la zone, la charge testée avance d'une série à la fois ; sinon, il est noté et le palier reprend la main.**

| Où atterrit le test | Séance suivante (réglage Normal) |
|---|---|
| **Sous le bas** de la zone | Test raté : noté, palier inchangé. Le palier reprend la double progression ; au haut de la zone, le moteur reteste **d'un seul cran** |
| **Au bas** | La charge testée est **gardée** sur la dernière série ; on gratte des reps |
| **Dedans** | Elle est **étendue d'une série** |
| **Au haut** | Normal : étendue. Franc : tout passe, sauf en zone Lourd. Prudent : c'est là, et seulement là, que la série précédente la rejoint (§9.8) |

Le palier bascule de lui-même quand la charge testée tient la majorité des séries (§7.2).

**L'échelle — décidée le 19/09/2026.** La nouvelle charge entre par la dernière série et gagne les séries **de la dernière vers la première**, une par séance. Après la bascule, les séries restées à l'ancien palier continuent de monter une par séance jusqu'à toutes ; les rampes plus légères que l'ancien palier et les chauffes ne bougent pas. **Les reps d'un test se comptent comme celles du palier** (§17.4) : une série à RPE 10 ou « reste 0 » compte ses reps, et le test qui la suit ne monte pas sur elle (74). Pourquoi la dernière série : l'ordre des séries lourdes ne change pas les gains (pyramides montantes et descendantes font jeu égal) ; c'est la pratique d'Aurélien, celle de l'APRE et de la méthode DeLorme, et l'écran garde un seul langage.

**Un test raté se reprend d'un seul cran — validé le 19/09/2026**, même si le test raté valait deux crans (couché : 130 raté → le moteur proposera 127,5). **Si même un cran échoue**, parce que la salle ne fait pas plus petit, la zone **s'étire** : le palier gratte des reps au-delà du haut, et le moteur reteste quand il a regagné les reps perdues au test. Curl marteau : `32 × 8` raté en zone Volume 10-12 — au-delà d'une paire de 20 kg, les haltères vont de 4 en 4 (2 kg par main), le cran ne peut pas être plus petit → on reteste 32 quand le palier fait 28 × 16 (12 + 4 perdues). Jamais au-delà de 30 reps (§9.1.2).

**Pendant l'étirement, la zone reste celle du premier test raté** — décidé le 19/09/2026 après simulation : sinon les reps étirées entrent dans l'habitude et font glisser l'exercice vers une zone plus haute (le curl marteau passait de Volume en Séries longues), et le retest se jugerait contre la mauvaise zone. Les reps perdues se comptent contre le niveau validé du jour du test. L'épisode se clôt au retest réussi ou au changement de palier.

**Garde-fou — en zone Lourd, au plus une série de plus par séance**, même en Franc. Remarque d'Aurélien : plus c'est lourd, plus c'est dur d'enchaîner les séries. Ses données ne le confirment pas (14 cas lourds seulement, banc M5) : c'est un garde-fou, pas une règle centrale.

**Consigne à deux charges.** Quand un test est gardé ou proposé, la consigne porte deux charges, sur deux lignes : « 125 kg, vise 5 », puis « 130 kg en dernière série, vise 4 » (ECRAN-SAISIE §3.1).

**Cas réels (banc M8, réglage Normal, habitude sur 8 séances) :**

| Exercice | Dernière séance | Consigne |
|---|---|---|
| Couché barre | 125×4, 125×5, **130×3** (au bas de Lourd) | 125 kg, vise 5 — puis 130 kg en dernière série, vise 4 |
| Squat barre | 120×5, 125×5, 125×5, **130×5** à RPE 10 (compté 4 : dans Lourd) | 130 kg sur les 2 dernières séries, vise 4 — et 125 kg sur la deuxième, vise 5 ; la première, une rampe, ne bouge pas |
| Rowing poulie en V | 93×10, 93×10, **100×10** (au bas de Volume) | 93 kg, vise 11 — puis 100 kg en dernière série, vise 11 |
| Couché haltères | 88×10 ×3, **92×6** (sous Volume) | 88 kg, vise 11 |
| Curl barre EZ | 30×12 ×3 (haut de Volume) | 30 kg, vise 12 — puis 32,5 kg en dernière série, vise 10 (repli de la barre, §10.2) |

**Parentés dans le métier** : la double progression dynamique (chaque série progresse pour son compte), les Joker sets de Wendler (une série plus lourde les bons jours), l'APRE de Mann (charge ajustée sur les reps d'une série test). **Ce que fait le compte A après un test réussi** (515 tests, banc M5), sur 100 : gardé sur une série 35, abandonné 30, passé sur toutes 22, étendu d'une série 12.

#### 9.7 bis — Le gros cran (delta 175, décision d'Aurélien du 26/10/2026)

Un cran est **gros** quand l'écart Δ = (T − P) / P dépasse (haut − bas) × 2,5 % : la zone ne l'absorbe pas (une rep vaut environ 2,5 % de charge). Alors :

- le test se **valide au plancher** = max(bas − 2, 8 sur une isolation, 4 ailleurs), jamais au-dessus du bas, **dès le premier essai** ; le retest après l'étirement aussi. La phrase le dit : « De 9 à 11,5 kg, c'est +28 % : environ 11 reps d'écart. À 11,5 kg, 8 reps suffisent pour t'y installer. » ;
- validé sous le bas : la charge reste T, la double progression reprend à T (une rep de plus par séance jusqu'au bas) ;
- raté même au plancher : retour à P ; la cible d'étirement monte de 2 reps par essai raté (haut + 2, + 4, au plus **haut + 6**, jamais plus de 30) ;
- à ce plafond de cible, ou après **deux essais ratés** : la carte des leviers (§10 bis) **sans « Viser plus de reps »**, ouverte par « Les poids d'appoint de ta [machine] dans Ma salle ».

Un cran qui n'est pas gros ne change rien. **I68** (nouveau, 175 ; le « I67 » du prompt est pris par la zone 3-5) : un cran dit gros l'est (Δ au-dessus du seuil), le pourcentage est l'écart arrondi, le plancher est celui de la formule (jamais au-dessus du bas, jamais sous 8 sur une isolation), le test proposé vise le plancher, la cible d'étirement reste entre haut + 2 et haut + 6 (au plus 30), la carte du gros cran n'a ni « Viser N reps », ni réserve, ni échec, et s'ouvre sur Ma salle (I69). **Amendé le 02/12/2026 (Q4, I293) : « deux essais ratés » vaut pour tous SAUF la population de Q4, qui n'en a qu'un (ci-dessous).**

> **Delta 14/12/2026, décision d'Aurélien (C6) — LE TEST NE SE PROPOSE QUE TENABLE : LES REPS MONTENT D'ABORD.** Un gros cran n'est pas proposé en test si, depuis le niveau de reps atteint, `niveau − round(écart % ÷ 2,7) < plancher` (`Moteur.grosCranTenable`, UNE fonction, lue par la consigne et par `Plan.verifierGrosCran`, I68 amendé, aucun numéro de plus) : l'état est `progression` (`cranGros.intenable`), aucune ligne haute ; les reps montent jusqu'au retour d'un test tenable ou jusqu'au plafond (carte des leviers). Le N de la phrase (« environ N reps d'écart ») est celui qui décide (`repsDEcartTenable`), jamais celui du seuil du « gros » (2,5 %). La phrase : « De X à Y kg, c'est +P % : environ N reps d'écart. Je ne propose pas de test à ce cran : les reps montent d'abord. » **Sources et limites (lues le 14/12/2026)** : Plotkin 2022, PeerJ 14142 (43 entraînés ≥ 1 an, squat, extension de jambes et mollets, 8 semaines : charge et reps se valent pour le muscle, ≈ 2 kg au squat en faveur de la charge, intervalles incluant zéro ; le groupe « reps » gardait la même charge toute l'étude, ce n'est pas notre double progression ; aucun novice) ; StrengthLog (double progression « la plus courante », « le plus petit saut disponible », 2,5 à 5 %) ; Schoenfeld 2021 (charges lourdes un peu mieux pour la force). **Le 2,7 % par rep est une CONVENTION** (borne haute d'une fourchette lue : Nuzzo 2024 ≈ 2 % par rep, développé couché ≈ 1,9 %, presse ≈ 1,7 % ; Epley ≈ 3,3 % près du maximum ; dispersion entre personnes : écart-type 4,4 reps à 60 %) : un test n'est écarté que s'il est intenable même avec la constante la plus généreuse. **Non étendu** aux novices (reps d'abord ralentit leur charge : hypothèse non vérifiée) ni à la force (la charge reste le levier). « La technique se dégrade si on monte trop vite » : aucune source trouvée, avis de pratique d'Aurélien. Rapports : `audit-sortie/chantiers-2-4/BANC-C6-13-12.md`, `RECHERCHE-REPS-OU-CHARGE-14-12.md`, `CONTRA-REPS-OU-CHARGE-14-12.md`. Tests : `v2-test-tenable-c6`.

> **Delta 02/12/2026, décisions d'Aurélien (105 et 125) — UN GROS CRAN NE SE TESTE QU'UNE FOIS (Q4, I293, grilles modulables).** La population : une personne de **65 ans et plus** (âge connu, `plus65`), en **« Me ménager »** (`prudence({ reglage }).menager`), ou sur un exercice qui **charge une zone à ménager** (le prédicat d'I282 : le profil, choisie ou non). Le débutant et l'objectif Forme gardent deux essais (contradicteur, F5 B). La portée : le cran est GROS (§9.7 bis) **et** de plus de **10 %** (`PRUDENCE.plafondDeSautPrudent`, la borne écrite pour la liste nommée : `prudence(o).plafond` lit l'âge, et « à ménager » n'y figure pas). UNE fonction, `Moteur.essaisDuGrosCran({ de, vers, plus65, reglage, menagee })` rend 1 pour cette population, `GROS_ESSAIS_AVANT_LEVIERS` (2) pour tous les autres.
>
> **Un seul essai.** Raté (un essai à 0 rep compte), le coach ne repropose JAMAIS le test de lui-même : la consigne passe à l'état `progression` — la ligne au palier, une rep de plus par séance **jusqu'au haut + 6** (`cibleMaxDuGros`, au plus 30), puis elle TIENT (« Tu restes à 4 kg × 18. », le verbe unique, I162) — **sans ligne haute, sans `retest` ni `etirement`** (T1 : le retest à chaque séance au plafond de l'étirement est supprimé pour cette population seulement ; ailleurs il reste, dossier F7). Le fondement porte `cranGros: { unEssai: true, essais: 1, ratees, plafond, carte: true, retenterPossible, … }` et `test` (le fait du test raté) : la phrase grise le dit (« Mardi : 6 kg × 4, pas encore dans ta zone. Une rep de plus : 4 kg × 13. »), le « Pourquoi ? » dit le cran et ce que le coach ne fait plus (« De 4 à 6 kg, c'est +50 % : environ 20 reps d'écart. Je ne le reteste pas de moi-même. »). **La carte des leviers (§10 bis) vient tout de suite**, à la séance qui suit l'essai (I68 amendé : « deux essais ratés, ou un seul pour la population de Q4, ou la cible au plafond »).
>
> **Le levier « Retenter ».** Dernier levier de la carte du gros cran, et seulement pour cette population, tant qu'un seul essai a été raté dans l'épisode (`retenterPossible`) : « Retenter 6 kg : une série, à ta place ». C'est un GESTE de la séance (`gros_retente`, annulé par `gros_retente_annulee`, lus par `Plan.retenteDe`), jamais un pari ni un changement de la routine ; il recalcule la consigne de la séance (`options.retenter`) : l'état `test_propose` avec UNE ligne haute au cran, au plancher (`k = 1`), `cranGros.retente`. Le plan dit « Une série au cran, à ta place. Ratée, je reviens aux reps. » et « Annuler » (`x.retente`). Ratée, l'épisode compte deux essais : la consigne revient aux reps et « Retenter » ne se propose plus ; réussie (au plancher), le cran est gardé (§9.7 bis).
>
> **I293** (`Plan.verifierGrosCran`, qui reçoit désormais les `entrees`, recalcule la population) : `cranGros.unEssai` ssi la population de Q4 (recalculée depuis `plus65`, le réglage et les zones à ménager des entrées) ; jamais un `retest`, un `etirement` ni un `retest_un_cran` pour elle ; une ligne haute seulement par « Retenter » (`vise` = le plancher, `k = 1`, une fois par épisode) avec son « Annuler » ; « Retenter » est le dernier levier de la carte. Tests : `v2-gros-cran-un-essai.test.js`.



**Un seul plancher, celui de la zone en vigueur — 28/10/2026, décision d'Aurélien (180) (A-F-07, I68).** Quand l'état vient du calcul prudent (série à fond, §17.4), son fondement a pu être calculé dans une autre zone (Volume au lieu d'Hypertrophie : une rep de moins change l'habitude). Le plancher du gros cran se relit sur la zone que la consigne affiche ; la borne « pas de rep de plus à fond » ne descend jamais le test sous ce plancher (64 kg × 3 à fond, plancher 4 : le test vise 4). Un fondement ne dit « approchée » que si une ligne marquée la porte (I61).

> **Delta 02/12/2026 — le plancher d'une isolation passe par `consigneDExercice`.** L'app dit si l'exercice est une isolation (`isolation`, lu sur le catalogue par `Moteur.estIsolation`), mais la liste d'options que `consigneDExercice` passe à `consigneApresAFond` ne portait pas la clé : sur ce chemin, un gros cran d'élévations latérales en Hypertrophie (8-10) avait un plancher de 6 au lieu de 8 (« jamais sous 8 sur une isolation », ci-dessus), et le test visait 6. Défaut déjà présent, repéré pendant #809 ; la clé est ajoutée à la liste (`isolation: o.isolation === true`), rien d'autre ne change : Mix (6-8) passe de 4 à 6, jamais au-dessus du bas ; un exercice qui n'est pas une isolation garde bas − 2. Rejeu (`rejeu-fil`, curl aux haltères marqué isolation) : 61 planchers Hypertrophie de 6 à 8 et 62 en Mix de 4 à 6, sur 65 histoires. Test : `tests/unit/v2-gros-cran-isolation-exercice.test.js`.

### 9.8 Les réglages de rythme — tranchés le 19/09/2026

**Delta 29/10/2026, décision d'Aurélien (186) — le saut multiple.** Le nombre de crans suit le dépassement (niveau tenu moins le haut de la zone) : +1 à +2 reps, un cran ; Franc dès +3 reps (ou un effort « facile »), deux crans ; Normal dès +6 reps ou +50 % au-dessus du haut, deux crans ; au double du haut, trois crans au plus (Franc et Normal) ; Prudent, un cran. **Tout saut de plusieurs crans est plafonné à +15 % de la charge de travail (+10 % pour un débutant, `moins_1_an`)**, ce qui remplace la borne des 10 % de Franc (`MARGE_DOUBLE_SAUT`, qui reste celle du repli de reprise) ; le profil ne dit pas « sénior » : aucun plafond à part pour lui. Au-delà de 15 reps, l'e1RM n'est pas estimé (déjà §8). Le fondement porte `crans`, `depasse`, `plafond`, `materiel` ; le « Pourquoi » dit « deux crans sur ta barre, 5 kg, soit 12,5 % de plus, dans la limite de 15 % ». **I71.**

**Delta 30/10/2026, décision d'Aurélien (191) — la prudence de montée, selon l'âge et l'expérience.** UN SEUL PRÉDICAT, `THMoteur.prudenceDeMontee({ debutant, age })` → `{ plafond, unCran, raison }` (le profil lui donne les faits : `THProfil.prudenceDuProfil(profil, aujourdhui)`), lu par le plafond d'un saut (186), le calage de la première séance (187, §9.21), le dépassement et les invariants I71 et I73 : rien ne se recopie. (1) **Plafond des sauts de plusieurs crans à +10 %** (au lieu de +15 %) pour le débutant (`anciennete = moins_1_an`, déjà le cas) **ou 65 ans et plus**, quelle que soit l'expérience — la phrase « le profil ne dit pas sénior : aucun plafond à part » de la 186 tombe. (2) **Le débutant de 50 ans et plus : un cran à la fois**, en plus du plafond — calage : réserve 3 ou plus → +1 cran (au lieu de +2) ; dépassement : jamais deux ni trois crans, quel que soit le réglage. (3) **Un cran seul reste toujours permis** : la prudence ne bloque jamais la montée, elle la ralentit. (4) **L'âge** est celui du profil (`date_naissance` ; le questionnaire écrit le 1er janvier de l'année donnée). **Absent : aucune de ces règles**, jamais un âge deviné. (5) **Rien ne change sur la charge de départ** : ce n'est pas une estimation de force par population. (6) Le « Pourquoi » d'une montée que la prudence a ralentie le dit en une phrase, sans nombre ni âge : « Un cran à la fois : les tendons s'adaptent plus lentement que les muscles. » (un cran forcé) ou « Le saut reste limité : les tendons s'adaptent plus lentement que les muscles. » (un saut plus court que les 15 % ne l'auraient permis) ; au calage, « Facile : je monte d'un cran. Un cran à la fois : … ». Fondement : `prudence: { quoi: 'un_cran' | 'plafond', raison }` (le calage : `unCran`, `prudence`). La prudence du plan est gelée avec la séance, comme le débutant (`plan.prudence`, `consignesSauvees.prudence`) ; **I71** : aucun plafond de saut au-dessus du sien, aucun saut de plusieurs crans quand elle dit « un cran à la fois » ; **I73** : le plafond du calage n'est jamais plus haut que le sien, et « un cran à la fois » ne laisse passer ni deux crans ni trois. **Raison :** les tendons s'adaptent plus lentement que les muscles, et plus encore avec l'âge (Magnusson et Kjaer, 2019, J Physiol : l'article soutient la DIRECTION — les tendons s'adaptent lentement, plus encore avec l'âge —, pas les seuils de 10 % et de 15 %, qui restent une convention de l'app, dite comme telle) ; l'ACSM recommande une progression prudente chez les plus âgés (position stand 2009). Aucun nouvel invariant : la règle durcit I71 et I73.

**Delta 03/12/2026, décision d'Aurélien (142, revue des chiffres, Q2) — « un cran à la fois » vaut pour TOUT débutant ; le seuil de 50 ans est retiré.** `PRUDENCE.ageUnCran` et `AGE_UN_CRAN` n'existent plus : `Moteur.prudence` rend `unCran: debutant`, sans âge (un débutant d'âge inconnu en bénéficie aussi). La NSCA donne des hausses de 1 à 4 kg au moins entraîné ; le seuil de 50 ans n'avait aucune source (ACSM 2015 : l'âge n'est pas un critère). Le calage et le dépassement lisent le même `prudence.unCran` ; I71 et I73 (`plan.js`) le lisent déjà, aucun numéro de plus. La raison d'un débutant est `'debutant'` (`'debutant_age'` disparaît). Les autres prudences d'âge ne changent pas : plafond à +10 % dès 65 ans, reprise longue dès 65 ans (I290). Coût mesuré au rejeu (`v2-atelier/banc/rejeu-fil/banc.js`, 1010 histoires, 9617 séances) : 7 consignes changent, dans 3 histoires de débutants d'âge inconnu (une proposition de test au squat ou au soulevé : un cran de moins) ; aucune séance de plus. Tests : `tests/unit/v2-prudence-de-montee-191.test.js`.

> **Le réglage agit sur trois choses : quand la charge monte, de combien, et ce que devient un test réussi. Jamais sur le vocabulaire** (CADRAGE §2 terdecies).

| Réglage | La charge monte quand | De combien | Après un test réussi |
|---|---|---|---|
| **Juste un carnet** (`intention = 'entretien'` ; « Entretenir » jusqu'au 07/10/2026) | Jamais : le coach se tait entièrement — ni proposition, ni phrase, ni charge de dégressive, ni chauffes du coach, ni bandeau de décharge, ni semaine allégée, ni carte de fin de bloc (I13, précisé le 07/10/2026, #382) ; les séries restent pré-remplies avec la routine et la dernière séance | — | Noté, sans suite |
| **Prudent** | Toutes les séries au haut de la zone, deux séances de suite (repère NSCA « 2-pour-2 ») ; *sous 3 reps (la règle de bord, §9.1.2, delta 20/11/2026) : deux séances de suite au même palier, toutes les reps visées, la séance de confirmation neutre pour le compteur* | 1 cran | Gardé sur la dernière série jusqu'à y toucher le haut de la zone ; alors la série précédente la rejoint |
| **Normal** (défaut) | Niveau validé au haut de la zone (§9.2), sans séance de confirmation | 1 cran | Étendu d'une série s'il dépasse le bas, gardé s'il y est |
| **Franc** | **Dès qu'une série** touche le haut de la zone (le déclencheur de la double progression dynamique) | **2 crans** si le haut est dépassé de 3 reps, ou si l'effort dit « facile » (logique APRE), **et** si deux crans restent sous 15 % de la charge (10 % pour un débutant ou 65 ans et plus, delta 186 ci-dessous) | Comme Normal ; tout passe d'un coup s'il touche le haut, sauf en zone Lourd |

**Garde-fous du réglage Franc** : jamais plus de 2 crans en une fois ; le double saut exige une preuve (haut dépassé de 3 reps, ou effort « facile », §17.3) ; **deux crans seulement s'ils restent sous 10 % de la charge** *(borne remplacée le 29/10/2026, delta 186 : 15 %, et 10 % pour un débutant ou 65 ans et plus)* — corrigé le 19/09/2026 : l'ancienne limite « un cran sur les grosses barres » était à l'envers. L'ACSM prévoit des hausses plus faibles pour les exercices à petite masse musculaire et plus fortes pour ceux à grande masse ; l'APRE de Mann a été éprouvée au couché et au squat, avec des hausses de 2,5 à 10 kg. Au couché à 125 kg, deux crans font 4 % : permis ; au curl EZ à 30 kg, 17 % : un seul cran. Un cran reste toujours permis, même au-delà de 10 % : c'est le plus petit saut de la salle. En zone Lourd, une série de plus au maximum par séance (§9.7).

**Mesuré (banc M11, critère BANC §12.4, cinq profils).** Combien de fois sur 100 séances le réglage propose de monter, et combien de montées suivies tiennent :

| Réglage | Propose de monter | Tiennent |
|---|---|---|
| Prudent | 12,4 | 80 sur 100 (115 montées) |
| Normal | 27,6 | 79 sur 100 (386) |
| Franc | 33,2 | 81 sur 100 (448) |
| *Montées spontanées, sans consigne* | — | *80 sur 100 (1 153)* |

**Prudent est plus lent, pas plus sûr** : les montées tiennent autant quel que soit le réglage. C'est un fait pour qui conçoit le moteur, pas un argument affiché par l'app.

**Où il vit.** `profiles.intention` (progresser | entretien) décide si le moteur parle de charge ; `profiles.rythme_progression` (prudent | normal | franc, défaut normal, `v2_046`) règle le rythme. Écran : ECRAN-PROFIL §2.3. Chaque consigne écrite dans `predictions` porte son réglage (§9.11) : les premières semaines pourront comparer les réglages entre eux.

**Appui.** Chez des sujets entraînés, régler la charge sur la performance du jour fait mieux que des charges fixes, et APRE arrive en tête (Zhang et al. 2021 ; méta-analyse en réseau de 2025). Réserve : 8 études, 166 sujets, 5 à 10 semaines. L'ACSM (2009, PMID 19204579) recommande +2 à 10 % quand on peut faire 1 à 2 reps de plus que visé **sur deux séances consécutives** : c'est le réglage **Prudent** qui applique ce repère ; **Normal monte sans séance de confirmation**, plus permissif que la source (justifié par la mesure maison : 79 montées sur 100 tiennent en Normal, contre 80 pour les montées spontanées, §9.3).

**Delta 01/12/2026, décision d'Aurélien (103 et 124) — « Me ménager » protège, pour la sécurité seulement (I291).** La chaîne est faite : recherche, tours de table et contradicteur à froid (« grilles modulables », Q2). `Moteur.prudence(o)` reçoit `reglage` et rend un champ À PART, `menager` (`reglage === 'prudent'`), **à côté** de `protegee`, jamais dedans : le rythme, le jour sans, la capacité tenue, les chutes, la réserve affichée et les lignes test et haute ne lisent pas ce champ (table de vérité : `protegee` est identique avec et sans « Me ménager »). Quatre gardes :

1. **La réserve affichée n'est jamais sous 2** (EXISTAIT : `reserveVisee`, déc. 169 — la ligne vaut 2 dans toutes les zones). Exception de la déc. 124 : la ligne de TEST (et la ligne haute, qui en est un test) reste à 1. Rien n'est ajouté.
2. **Un saut de plusieurs crans va au plus à +10 %, première séance comprise.** Le dépassement ne saute déjà qu'un cran (EXISTAIT, §9.8 d'origine) ; ce qui manquait est le calage de la première séance (`monteeDuCalage`, qui lit `prudence.plafond`) : `prudence(o).plafond` vaut `PLAFOND_SAUT_DEBUTANT` (10 %) si `menager`. `Profil.prudenceDuProfil` donne `rythme_progression` au prédicat ; la prudence reste gelée par séance (`prudenceDeLaSeance`). Nouvelle `raison: 'menager'` (après débutant et âge) ; la phrase du « Pourquoi ? » dit « Le saut reste limité : tu as choisi de te ménager. » (jamais « les tendons » pour qui n'a pas d'âge de prudence).
3. **Jamais « Passer à 3-5 reps ».** `Moteur.versLourdInterdit` rend `'menager'` en dernière raison (le schéma Mix → Lourd, I282 étendu) ; **en plus**, la carte de bord (des simples ou doubles vers 3-5 après six séances sans monter), que I282 laisse ouverte parce qu'elle va vers moins lourd, ne se pose pas en « Me ménager » (`marchesIsolees`, `versLourdInterdit({ menager })` : le silence). « Passer à 6-8 reps » (Lourd → Mix) et les autres marches restent ouvertes. Le prédicat des zones à ménager reste celui d'I282 (`sansLourdDe`, zones choisies comprises, jamais `materiel.menagee`).
4. **Aucune dégressive PROPOSÉE** : `degressivePossible` lit `menager` (`conditionsDegressive` → l'escalier, le plafond de la salle, la réaction à un échec raté A5 et l'invariant I238). Hors périmètre ici : la dégressive que la routine pose elle-même à la barre, et le cran de +50 % (PR suivantes des grilles).

**I291** (`Plan.verifierMenager`, recalculé depuis les entrées) : en « Me ménager », aucune carte du schéma vers Lourd (bord compris) et aucune marche dégressive. I282, lui, ne lit pas le réglage (`sansLourdDe(…, horsReglage)`). **Rejeu** (`rejeu-fil`, base contre branche) : trois écarts attendus — la carte « Passer à 3-5 reps » qui ne vient plus, les dégressives proposées qui ne viennent plus (remplacées par la marche suivante de l'escalier), et la charge du calage plafonnée à +10 % (que `rejeu-fil` n'exerce peut-être pas) ; voir la PR. L'écran Profil garde sa phrase de rythme (« Monte quand toutes tes séries touchent le haut… ») : l'annonce des gardes est à valider avec la voix.

### 9.9 La reprise après une coupure — tranchée le 19/09/2026

**Delta 29/10/2026, décision d'Aurélien (186) — la reprise repart du dernier palier de travail**, jamais d'un hors-palier : le single de la dernière séance n'est ni le palier ni le repli (`repliDeReprise`, 10 % au plus sous le palier).

> **Après une coupure, le moteur ne demande pas de rep de plus. Au-delà de 12 semaines, il repart un cran sous le dernier palier.**

Coupure au sens du §12.6 : un écart depuis la séance précédente supérieur à 3 fois l'écart habituel de l'exercice.

**Précisé le 19/09/2026 (48b-3).** L'écart habituel est la médiane des **8 derniers** écarts, en jours, entre les séances consécutives de l'exercice antérieures à celle qu'on prescrit (§9.12) — **le rythme actuel, pas celui d'il y a un an** (précisé le 01/10/2026 : un militaire fait deux fois par semaine à l'automne 2025, une fois par semaine depuis, voyait 14 jours d'absence comme une reprise ; la zone se lit déjà sur les 8 dernières séances, même logique). **Une reprise, courte ou longue, ne vise jamais au-dessus du haut de la zone** (précisé le 01/10/2026 : 52,5 kg × 10 en zone Mix 6-8) ; les autres états ne sont pas bornés, l'étirement dépassant la zone exprès ; il faut au moins deux séances pour en avoir un ; **sans rythme (une seule séance antérieure), voir le delta du 16/11/2026 ci-dessous**. La coupure est stricte : à 3 fois l'écart habituel pile, il n'y en a pas. La durée qui départage les deux reprises se compte de la dernière séance à celle qu'on prescrit : jusqu'à 84 jours inclus, reprise courte ; au-delà, reprise longue.

**Delta 16/11/2026 (tour de table + contradicteur à froid ; trace : TOUR-DE-TABLE-REPRISE-SANS-RYTHME-2026-11-16) — la reprise sans rythme.** Quand l'exercice a **moins de 2 séances antérieures** (écart habituel `null`, une seule séance), une absence **strictement supérieure à 84 jours** (`SEUIL_REPRISE_LONGUE`) donne une reprise **longue** ; jusqu'à 84 jours inclus, aucune reprise. **Jamais de reprise courte devinée** (sans rythme, « 3 fois l'écart habituel » n'a pas de sens), **jamais de rythme emprunté aux autres exercices**. Zéro séance antérieure : aucune reprise (inchangé). Cas réel : UNE séance de hip thrust il y a 7 mois → aucune reprise → le coach proposait un test au cran au-dessus. Un seul prédicat, `repriseSansRythme(depuis)` (`moteur.js`), lu par `repriseDe` et par `coupureDansLaFatigue` (copie de 229 alignée : une seule séance avant = la même règle). Sources : Bosquet 2013, Mujika & Padilla 2000, Hwang 2017, Ogasawara 2013, Bickel 2011 ; borne interne M14 (84 jours). I204 à I206 s'appliquent sans changement ; aucun invariant neuf.

**Delta 19/11/2026 — l'écart habituel en jours civils distincts** (règle de cohérence avec §9.42 bis : deux séances le même jour comptent une). Seule la 1re séance de chaque jour civil local entre dans les écarts de l'exercice ; moins de deux jours distincts = sans rythme (delta 16/11/2026). Constat : deux séances le même jour donnaient un écart ~0,1, la médiane tombait à ~0 et toute absence devenait une reprise courte (fixture K009, 23/08 à 07:16 et 11:37). Une fonction, `ecartsDesJours` (`moteur.js`), lue par `ecartHabituel` (donc `repriseDe`, le compteur, `ecartDuRythme`) et par `coupureDansLaFatigue` ; l'absence (`depuis`) reste comptée depuis la dernière séance réelle. Tests : `tests/unit/v2-ecart-habituel-jours.test.js`.

**Delta 01/12/2026 (Q3 des grilles modulables, décision 104 déléguée ; chaîne faite : recherche, tours de table, contradicteur à froid ; trace : `GRILLES-MODULABLES.md` Q3, `CONTRADICTEUR-GRILLES.md` lignes 17 à 23, I290) — la reprise longue à 65 ans et plus.** À 65 ans et plus (âge connu, `plus65 === true`, jamais deviné), la reprise est **longue** quand l'exercice manque depuis **plus de 28 jours ET plus de 2 fois l'écart habituel** de cet exercice (au moins une séance sautée) ; sans rythme connu (une seule séance antérieure), plus de 28 jours suffisent. Pour les autres (moins de 65 ans, âge inconnu), **rien ne change**. Si la condition n'est pas remplie, la règle générale s'applique (courte au-delà de 3 × l'écart, longue au-delà de 84 jours). Le réglage (Prudent, Franc, Pousse) n'y joue pas : la reprise suit la physiologie de l'âge, pas un rythme choisi. Les **28 jours sont une CONVENTION prudente**, comme les 84 jours : aucune étude ne mesure quatre semaines d'absence d'un seul exercice pendant que l'entraînement continue (Grgic 2022, méta-analyse chez les âgés : rien de significatif à 12-24 semaines, une perte à 31-52 semaines ; Coetsee 2015 : après 16 semaines d'arrêt, la force reste au-dessus du départ ; Smith 2003). Le critère « 2 × l'écart » évite qu'un exercice fait une fois par mois soit en reprise à chaque séance (28 jours seuls le feraient). **Écart assumé** avec la décision 86 (« dès 4 semaines ») : la décision 104 le délègue. Exemple : 70 ans, presse toutes les 2 semaines, 60 kg × 10, puis 29 jours sans : « Reprise après une pause : un cran en dessous, sans rep de plus » ; avec 15 jours sans, rien. **Un prédicat, `Moteur.repriseApres(depuis, habituel, o)`**, lu par `repriseDe` et par `coupureDansLaFatigue` (la copie voulue de 229, qui reçoit `o` ; le test d'égalité de 229 reste) ; `repriseSansRythme(depuis, o)` en est la branche sans rythme. Les seuils vivent dans la table `PRUDENCE` (`repriseAgeJours`, `repriseAgeFacteur`). L'âge arrive par `options.plus65` (un drapeau du module, `plus65EnCours`, comme `protegeeEnCours`) donné par `optionsDeConsigne` ; `faits.reprisesAvantLeTest(c, slugs, debut, plus65)` le reçoit **gelé au début de la semaine de mesure** (`T.debut`) et `testBarreTestable` lit le fait. `horsCapacite` reçoit `o` pour la cohérence (sans effet : « protégée » passe avant). Non câblé exprès : `baisseGenerale` (la fatigue, toutes séances confondues) ne reçoit pas l'âge ; elle garde la règle générale. **I290** : la reprise à 65 ans et plus (vérifiée par `Moteur.repriseApres` et `tests/unit/v2-reprise-65-ans.test.js`, dont le cas qui échouait avant : 70 ans, presse toutes les 2 semaines, 29 jours sans).

| Coupure | Consigne |
|---|---|
| Jusqu'à 12 semaines | Dernier palier, cible = niveau validé, **sans +1** |
| Au-delà de 12 semaines | **Un cran sous** le dernier palier, cible = niveau validé ; la règle du test ramène la charge (§9.7). **Jamais plus de 10 % sous le dernier palier** (27/09/2026) : si le cran le plus proche descend plus bas, la consigne garde le dernier palier, sans rep de plus — **sauf niveau sous le bas de la zone : bas de zone, delta 16/11/2026 ci-dessous** |

**Précisé le 27/09/2026.** Le « cran » d'une machine peut valoir 15 à 30 % de la charge (curl pupitre : 32 → 23 kg, −28 %), alors que ce repli veut couvrir une perte de 6 à 9 %. Sur les cinq historiques, l'ancien cran descendait de 17 % en médiane (jusqu'à 67 %) dans une reprise longue sur deux (97 sur 181). **Mesure R1** : au retour, la performance vaut 94 à 101 % du niveau d'avant en médiane, la moitié des retours entre environ 84 et 105 % — que la personne se soit arrêtée ou que l'exercice soit sorti d'une rotation pendant que ses muscles travaillaient ailleurs.

**Mesuré (banc M14, coupures de plus de 21 jours, cinq profils)** : la reprise se fait à 100 % du palier en médiane, et la personne le tient dès la première séance 73 à 74 fois sur 100 jusqu'à 12 semaines, 73 fois sur 100 au-delà. **Appui** : pas de perte mesurable jusqu'à une semaine environ ; −6 à 9 % du maximum après 4 semaines d'arrêt complet chez des entraînés (Izquierdo et al. 2007), puis une perte qui s'accélère (Mujika & Padilla 2000, Partie II). Un recul de 6 à 9 % fait perdre 1 à 2 reps à charge égale : « même charge, sans rep de plus » l'encaisse. Au-delà de 12 semaines, les données se font rares ; la science et les coachs tranchent pour un cran en dessous.

**Ce que l'app dit** : « On reprend à ton dernier palier, sans rep de plus. » / « On reprend un cran sous ton dernier palier, 125 kg. » **Jamais la durée de l'absence** (CADRAGE §3.1 bis) : la date de la dernière séance reste dans la feuille « Pourquoi ».

**Delta 16/11/2026, décision d'Aurélien (contradicteur à froid, cas réel) — la reprise longue vise le bas de la zone quand le niveau est dessous. Exception à « sans rep de plus ».**

Cas réel : squat, dernière séance il y a 7 mois, 70 × 5, 70 × 8, 70 × 2 → niveau validé 3 ; zone Hypertrophie (8-10) choisie. Le coach proposait 65 × 3, « garde 0 », et après 50 × 10 : « La suite reste à 65 kg, vise 3 » — deux voix (la ligne vise 3, l'étiquette dit 8-10), un effort visé à l'échec après sept mois, et une cible sous la zone redite à une personne qui venait de faire 10.

> **En reprise longue, quand le niveau validé est SOUS le bas de la zone de la ligne (et seulement alors), la visée est le bas de la zone, la charge est l'estimation au bas de zone, et la réserve affichée vaut au moins 2.**

1. **La charge.** `Moteur.estimationAuBasDeZone` (UNE fonction, celle du report de zone §9.10, extraite) : P × (1 + n/30) — n le niveau, plus la plus petite réserve notée, 0 si inconnue —, divisé par (1 + (bas + réserve affichée)/30), **arrondie au cran du dessous** ; **PUIS** le repli de la reprise (`repliDeReprise`, 10 % au plus, au cran du matériel inférieur) appliqué **sur cette estimation**, pas en concurrence avec elle (un `min` des deux supprimerait la marge de désentraînement : l'estimation à plus de reps est presque toujours la plus basse). Jamais plus lourd que le dernier palier. Cas réel : 70 × 3 → 77 ; 8 + 2 en réserve → 57,75 → 57,5 → repli : **55 kg × 8** (crans de 2,5 kg ; avec des crans de 5 kg, 50 kg × 8).
2. **La marque.** La ligne porte `fondement.reprisePlancher` ({ depuis, reserve, base, bas }) : `consigneFigee` ne réapplique pas le repli sur le palier par-dessus, et I15 (le repli ≤ 10 % sous le palier) cède à I205, qui juge cette ligne contre son propre calcul.
3. **La réserve.** À la séance de reprise longue de CET exercice, la réserve AFFICHÉE (le pari, « garde N », le « Pourquoi ») vaut au moins 2 (`RESERVE_PLANCHER`, la constante du §9.26 bis), quel que soit le réglage — Franc compris. Ce n'est PAS la population protégée (`populationProtegee` vaut pour tout le plan) : un prédicat par exercice (`Moteur.enRepriseLongue`, passé à `reserveAffichee`). Le calcul de la charge utilise cette réserve (sinon « 60 × 8, garde 2 » supposerait un max au-dessus de celui d'avant la pause). La séance suivante n'est plus une reprise : le réglage normal. « 2 » est un choix de prudence, non prouvé (le max estimé a sept mois ; Bosquet et al. 2013 : la force sous-maximale baisse plus que la force maximale, de plus en plus avec la durée de l'arrêt).
4. **Ce qui n'est pas touché.** Niveau dans la zone ou au-dessus (un niveau 3 en zone Lourd 3-5 reste au repli d'avant) ; aide, lest, élastique, poids du corps (aucune estimation n'a de sens sur une charge qui n'est pas la masse levée) ; niveau à 1 ou 2 reps ou au-delà de 10 (I170 : un plancher, pas une projection — `Modele.modeDeReps`) ; matériel sans cran dessous ; la reprise COURTE (même double voix, hors de cette règle) ; la valeur du repli (10 %) ; un niveau fixé par une seule série basse.
5. **Les mots.** « Reprise après une pause : on repart au bas de ta zone, 55 kg × 8. » (jamais « un cran en dessous » : il ne ment plus). Le verbe est celui de la charge qui baisse (I162, « recule »).
6. **La réaction en séance** (§9.14 bis) ne dit jamais « La suite reste … vise N » avec N sous le bas de la zone de la consigne (hors ligne de test, qui vise moins par nature) : elle dit le fait (« 50 kg × 10, plus léger que prévu »), sans verdict.
7. **Invariants.** I204 (la visée d'une ligne chiffrée de reprise longue n'est pas sous le bas de la zone, sauf exemption), I205 (la ligne marquée = l'estimation au bas de zone avec la réserve affichée × le repli de 10 % au plus, recalculée depuis les entrées), I206 (la réserve affichée ≥ 2 à la séance de reprise longue), I41 étendu (aucune « suite … vise N » sous le bas). `verifierPlan`, `tests/unit/v2-reprise-vise-la-zone.test.js`.


> **Delta du 14/12/2026 — UN EXERCICE RETROUVÉ REPART À 80 % (décision d'Aurélien, aucun invariant de plus, I15 amendé).** Mesuré (backtest, 5 comptes, 31 retours d'un exercice absent plus d'un an) : le retour vaut en médiane la charge d'alors (1,00), 32 % reviennent sous 80 %, 23 % au-dessus de 120 % ; la séance d'alors n'est pas un plafond (35 % la dépassent) ; un exercice frère qui progresse surestime le retour réel 8 fois sur 10 : **jamais une estimation par un frère pour monter**. **Règle** : si le dernier passage de l'exercice date de plus de 365 jours civils (`SEUIL_EXERCICE_RETROUVE`, une CONVENTION, comme les 84 jours), la reprise longue pose 80 % de la charge de travail d'alors (`PART_EXERCICE_RETROUVE`, une convention : « mieux vaut trop bas que trop haut »), au cran en dessous ou égal (`auCranInferieur`), sans rep de plus ; le repli de 10 % ne s'y applique pas (`fondement.retrouve`, `consigneFigee` ne la remonte pas) ; I15 vérifie que la ligne ne dépasse jamais 80 % du palier. Ni sous un corps, une aide, un lest ni un élastique (la reprise d'avant). UN prédicat, `exerciceRetrouve`, lu par `consignePour`. **Phrase** (VOIX : un fait, aucune durée d'absence, CADRAGE §3.1 bis) : « Exercice retrouvé : je pars à 80 % de ta charge de travail, 80 kg × 8. » **Hors scope, noté** : les deux séries d'approche et la première série à 3 en réserve de la recherche (elles se règlent avec la montée de chauffe unique, `monteeDeChauffe`, chantier des chauffes) ; l'écran n'indique pas la date de la séance d'alors. Tests : `tests/unit/v2-exercice-retrouve.test.js`.

### 9.10 Phases et blocs — les prises du moteur, décidées le 19/09/2026

> **En powerbuilding, on périodise le côté force (les barres), pas le côté muscle. La phase appartient à chaque exercice, pas à la séance ni au programme.**

Appui : Moesgaard et al. 2022 (35 études, volume égal) — périodiser fait gagner un peu plus de force (ES 0,31, IC 0,04-0,57) et n'apporte rien au muscle ; l'avantage « chez les entraînés » (IC touchant zéro) vient de la comparaison linéaire / ondulatoire, et Harries et al. 2015 (17 études) ne trouvent aucune différence linéaire / ondulatoire sur la force : une convention, pas une preuve. Le moteur ne fabrique pas de programmes (§20.1), mais il doit pouvoir en suivre un. **Câbler tôt, remplir tard** — quatre prises :

| Prise | Ce que fait le moteur |
|---|---|
| **Bloc** : la zone d'une barre change pour plusieurs semaines | **La charge se reporte** (câblé le 05/10/2026, chantier 53 — pour tout changement de zone : correction, bloc ; **une reprise ne passe PAS par `reportDeZone`** : `SANS_REPORT` l'exclut, elle a sa propre règle d'estimation au bas de zone, §9.9, delta du 16/11/2026 — le « reprise » de cette ligne disait faux) : quand la zone retenue pour la séance diffère de la zone de la dernière séance non neutre (celle de son niveau validé), la charge = **la plus basse** de (a) la dernière charge **tenue dans la zone visée dans les 90 jours** et (b) l'**estimation** depuis le dernier palier, P × (1 + n/30) / (1 + bas/30), **arrondie au cran inférieur** de l'exercice ; la visée = **le bas de la zone**. **La réserve compte des deux côtés** (précisé le 06/11/2026, 255, décision d'Aurélien) : l'estimation est P × (1 + (n + r)/30) / (1 + (bas + v)/30), où **r** est la réserve notée de la séance d'où l'on part (précisé le 06/11/2026 : la **plus petite** parmi ses séries au palier, voir plus bas — `Palier.reserveDeSerie` ; **inconnue : 0**, l'hypothèse prudente, qui donne le max estimé le plus bas donc la charge la plus légère) et **v** la réserve visée de la zone pour le réglage (`reserveVisee`, la table de la consigne : Franc 1 en Lourd et en Mix, Normal 2). Avant, la source était traitée comme faite à l'échec et la cible comme visée à l'échec : 152,5 kg × 5 en Lourd → Mix donnait 147,5 × 6, soit 7 reps possibles avec 1 en réserve (max estimé 181,9 contre 177,9), 2 % plus dur que le plan ; c'est maintenant 142,5 × 6 en Franc (140 en Normal). La branche (a), la charge déjà tenue, ne change pas. Invariant **I143** : le max estimé de la charge reportée (à `bas + v` reps) ne dépasse jamais celui de la série d'origine. **(06/11/2026, décision du coach, déléguée par Aurélien — la marge lue côté source)** : au lieu de la réserve de la dernière série au palier, on prend la **plus petite** réserve notée parmi les séries de la séance source à cette charge (l'estimation la plus prudente) ; inconnue partout, `n` tel quel. **(06/11/2026, décision du coach, déléguée par Aurélien — les gros crans)** : quand la charge reportée arrondie au cran du dessous perd **plus de 10 %** par rapport à l'estimation exacte (`REPORT_GROS_CRAN`), la charge reste au cran du dessous et les **reps visées montent** au plus grand r de la zone [bas, haut] dont le max estimé à `r + v` reps ne dépasse pas celui de la série source (`Moteur.repsAuCranDuDessous`) — jamais hors de la zone ; en dessous de 10 %, rien ne change ; « Plus léger » (`reprisePour`) ne monte jamais les reps, l’allègement est le but (haltères de 5 kg, 25 kg × 6 Mix → Séries longues : estimation 19,6, cran 15 ; 15 × 15 avant, 15 × 20 après, `v` = 1). I143 vérifie le max estimé dans tous les cas, reps montées comprises, avec la réserve de la source (`fondement.report.depuis.reserve`). Avec une salle déclarée, l'arrondi se fait sur les crans de la salle (`voisineSalleComprise`), à partir de la charge de salle la plus proche de l'estimation, jamais d'une charge source hors grille (42 kg → estimée 40,98 : 40, et non 35). L'estimation reste en coulisse : la phrase grise dit d'où vient la charge — « Nouvelle zone : Mix. Ta charge déjà tenue en Mix, le 8 déc. : 110 kg × 6. » ou « Nouvelle zone : Mix. Estimée depuis ton 125 kg × 4, un peu en dessous pour démarrer. » ; **quand la charge reportée est plus haute que le dernier palier** (vers une zone de moins de reps), « Nouvelle zone : Mix. Moins de reps, plus de charge : estimée depuis ton 52,5 kg × 10. » (précisé le 05/10/2026, #368 : la phrase dit le vrai sens). **Quand le changement vient d'un début de bloc** (§9.22), la même phrase commence par « Nouveau bloc : Mix. » au lieu de « Nouvelle zone : Mix. » — le reste ne change pas (précisé le 06/10/2026, #369 : même fonction, l'origine de la ligne de zone en paramètre). La zone de la séance précédente se lit **à sa fin**, et c'est **celle de sa consigne**, pas celle de ses reps — **jamais un maximum**. Le compteur de stagnation repart à zéro (§12.2 bis, déjà câblé). Référence : `report_zone53.py`, cas `cas_report53.json` |
| **Ondulation** : deux zones pour une même barre dans la même semaine | Deux paliers avancent en parallèle, sans remise à zéro |
| **Semaine de décharge** | **Déclarée, jamais déduite** (tranché le 25/09/2026) : ni stagnation ni coupure. Une séance plus légère ne dit pas pourquoi elle l'est — décharge, jour sans, douleur ; d'ici à la déclaration, une séance où la consigne n'a pas été suivie est simplement neutre pour le compteur (§12.2 bis). **Déclarée — acceptée depuis l'escalier (§14) ou, plus tard, planifiée par un programme — elle a sa consigne** (précisé le 25/09/2026) : mêmes exercices, séries à 60 % de la routine, charge = min(source, palier) (§9.45), reps = visée − 2 (au moins 1), aucun test ni montée *(les mots affichés : §9.43 ; « même charge » et « rien ne monte » ne se disent plus)*. L'ancienne règle « aucune proposition de charge » est retirée |
| **Phase** | Notée dans `predictions` avec chaque consigne (§9.11) |

Aujourd'hui, la phase se **déduit** de l'historique. Le futur chantier programmes l'**écrira** : une zone par jour dans `routine_exercises`, avec la priorité plan > correction > déduction (§9.1.2).

*Delta 02/12/2026 (Q34, contradicteur « à corriger » : 12 reps cassait I170) — **le report de zone n'estime que depuis une série que `Modele.eligibilite1RM` admet.** `reportDeZone` rend `REPORT_AU_CALAGE` (`{ calage: true }`, distinct de `null` = « pas de report ici ») quand le niveau de la série source n'est pas admis par `Modele.modeDeReps` (1 à 10 reps : la borne n'est écrite que là ; I170, aucune borne de reps recopiée). `consigneNouvelleZone` en fait alors une « première fois » (`silence`, `premiere_fois`) : le calage s'ouvre, et la consigne ne retombe jamais sur le palier de l'ancienne zone (I80). Raison : Epley surestime quand les reps montent (Reynolds 2006 : sur la presse, l'erreur passe de 16 à 29 kg entre 5 et 20 reps) ; 60 kg × 20 ne dit presque rien de la charge pour 5 reps. **Ce delta remplace le « Écarté en codant » de C-3 ci-dessus** (la borne 3-10 sur la source) : Q34 le renverse, parce que la même borne vaut pour toute estimation de force (I170). **Exception : « Plus léger »** (`reprisePour`, `sansMontee`, la douleur) garde son estimation au-delà de 10 reps : l'allègement est le but, et sans elle le cas réel du « Écarté en codant » (militaire 20 kg × 12 → 15 kg × 15) se dégraderait en « Plus de reps : 20 kg × 15 » ; à confirmer par Aurélien. Écart noté : une source de 11 reps ou plus ne passe plus de la zone Volume ou Séries longues à Lourd avec une charge estimée, et la branche (a) (charge déjà tenue dans la zone visée) n'est plus lue non plus dans ce cas. Rejeu : voir la PR. Tests : `v2-report-de-zone.test.js` (bloc Q34), l'or `ondulation-or.json` régénéré (56 clés sur 1152, toutes `nouvelle_zone` → `silence`).*

### 9.11 Ce que le moteur écrit dans `predictions` — décidé le 19/09/2026

> **Une correction refait l'observation, jamais le pari — 05/11/2026 (245, C8 ; D-P1, D-P2).** Le pari (`valeur_predite`, `fondement`) est immuable. À l'enregistrement d'une **Édition**, pour chaque série que `Sync.seriesQuiEffacent` désigne (un champ qui compte a changé) : les paris de consigne qui l'observaient sont **réobservés** par le chemin d'`observerSerie` (`observerSerieDe`, sans la sortie « en Édition ») ; si la série ne remplit plus le pari, l'observation se **vide** (`valeur_observee`, `observee_a` et `set_observe` à `null`, comme le déclencheur `sets_efface_observation`) ; les paris d'**objectif** suivent (`observerObjectifs` retire l'observation d'un objectif qu'aucune série n'atteint plus). Une correction qui ne change que la note ne réécrit rien. Ce chemin ne tourne qu'à l'enregistrement d'une Édition : la validation d'une série en séance ne gagne rien.

> **Une ligne par série de travail proposée** — corrigé le 20/09/2026 (48c). `set_observe` ne désigne qu'une seule série : une prédiction en désigne une aussi. Depuis le 26/09/2026 (§9.13), une ligne s'écrit **pour chaque série de travail validée** que la consigne couvre, avec son rang : une séance de trois séries en écrit trois, une séance de deux en écrit deux. **Une série validée puis supprimée** vide l'observation de son pari (le trigger `sets_efface_observation` le fait en base) ; le pari reste, non observé : le coach a bien parié au moment de la validation, et un pari non observé ne ment pas (tranché le 26/09/2026, #322).

| Champ | Contenu |
|---|---|
| `grandeur`, `valeur_predite` | `reps` et les reps visées de cette série — **le pari du moteur**. La charge est une prescription qu'on suit ou non, pas une prédiction : elle vit dans le fondement et sert à l'appariement |
| `borne_basse`, `borne_haute` | les bornes de la zone : elles diront plus tard combien de fois le moteur a visé dedans |
| `fondement` (jsonb) | le rang de la série, sa charge, l'état, la zone, le réglage, le palier, le niveau validé, l'identifiant de la séance |
| `valeur_observee`, `observee_a`, `set_observe` | remplis après la séance — les seuls champs modifiables |

**Immuable** : le trigger `predictions_immuable` (`v2_046`) refuse toute modification d'une prédiction, hors ces trois champs. Aucune migration de plus : la table reste générique (CADRAGE §5). L'écriture est un chantier à risque (CADRAGE §2 septies), traité à part.

**Quand — révisé le 26/09/2026.** **À la validation de chaque série de travail couverte, juste avant son observation**, avec ce que sa ligne affichait à ce moment-là (charge, visée, rôle) : c'est ce que l'utilisateur a lu et sur quoi il a agi. Le rang est celui de la série au moment où elle est validée, et il ne change plus (§9.13). Ni à chaque redessin, qui noierait la table, ni la veille au constat, qu'un historique modifié peut encore changer. *(Le 20/09 : à l'affichage de la consigne, une fois par séance et par exercice — des paris pour des séries qui n'ont jamais existé quand la séance en comptait moins que `n`, et des paris qui changeaient de série à chaque ajout ou retrait.)* Rien n'est écrit quand le moteur se tait (silence, Entretenir, mesure sans charge). L'écriture passe par la file d'attente hors ligne, avec un identifiant créé sur l'appareil — **déterminé, pas tiré au hasard** (corrigé le 21/09/2026, 48c-2) : SHA-256 de (séance | exercice | rang), mis en forme d'UUID. *Précisé le 04/10/2026 (#363)* : quand un même exercice figure deux fois dans la séance, **l'occurrence** (son identifiant dans la séance) entre dans le calcul, pour que leurs paris ne se confondent pas ; sans occurrence, l'identifiant ne change pas — les paris déjà écrits restent lisibles. Deux instances de l'app ouvertes dans la même milliseconde avaient noté deux fois le même squat, chacune ayant lu le stockage local avant que l'autre n'écrive. Avec un identifiant déterminé, la seconde écriture est ignorée à destination : l'idempotence vit dans la donnée, pas dans une garde en mémoire.

**Une série qui cesse d'être une série de travail perd son observation — décidé le 28/09/2026.** Changer une série validée en échauffement (ou en dégressive) vide l'observation de son pari, comme la suppression : des reps d'échauffement ne jugent pas un pari de travail. **Une série marquée « échec » est une tentative manquée** (« Tentative manquée » à l'écran, « série ratée » dans Hevy) : elle ne compte pas pour la charge de travail (§7) et n'est pas couverte (§9.13) ; **la passer en échec vide aussi l'observation de son pari**, comme l'échauffement et la dégressive (précisé le 28/09/2026 ; remplace la précision du même jour qui en faisait une série de travail). Le déclencheur en base suit la même règle (migration `v2_050`, qui annule `v2_049`). L'app le fait (sur l'appareil et dans la file) ; la base le garantit aussi (le déclencheur de la suppression s'étend au changement de type).

**L'observation part après son pari — précisé le 28/09/2026 (#329).** Dans la file, l'observation d'un pari est une entrée à part, qui ne part qu'après la création du pari ; elle n'est tenue pour posée qu'une fois la base d'accord ; si sa série n'est pas en base, elle l'attend. « Terminer » renvoie les observations des séries encore validées. Détail : ECRAN-SAISIE §7 sexies.1.

**L'observation — corrigée le 21/09/2026 (48c-2), après la première séance réelle.** À la validation, la série faite **au même rang** est toujours reliée (`set_observe`), quelle que soit sa charge : une exploration dit quelque chose, elle ne doit pas disparaître de la table. Mais ses reps ne deviennent une observation (`valeur_observee`, reps **faites** — révisé le 11/10/2026, 68B : une série à fond n'en perd plus une) **que si la consigne a été suivie** : même charge ; ou, quand la charge proposée est inconnue (« le cran au-dessus »), n'importe quelle charge au-dessus du palier. Comparer « vise 4 à 130 » à « 3 à 135 » ne dirait rien de la visée du moteur. Trois cas se lisent ainsi : suivie (série et reps), **autre chose tenté** (série, sans reps), rien fait à ce rang (ni l'un ni l'autre). Corriger la charge ou dévalider refait ce calcul, et retire ce qui est devenu faux. La série partant avant la prédiction dans la file (`depend`), la clé étrangère de `set_observe` trouve toujours sa série.

**Les révisions — décidé le 25/09/2026 (§9.14).** Une consigne revue en cours de séance est **un nouveau pari**, écrit à côté du premier, jamais à sa place : la table est immuable. Chaque changement du plan porte un **numéro de révision** par séance et par exercice, qui commence à 1 : la proposition du coach, puis, si la montée tient, les séries suivantes passées à la charge montée. Une ligne par série dont la charge change, une seule fois. **Elle s'écrit quand la série déclencheuse est définitive** — à la validation de la série qu'elle concerne, juste avant son observation — et non à l'affichage : l'effort se saisit pendant le repos, jusqu'à 30 secondes après la validation et au-delà (§17.4), et un RPE 10 peut retirer la proposition. Affichée dès la validation, elle disparaît si l'effort la retire, et rien n'a été écrit : une intention retirée n'a jamais été un pari. Sans série suivante (l'exercice s'arrête là), rien ne s'écrit. Un retour au palier ne s'écrit pas : il rend sa valeur au pari de la consigne, qui n'a jamais cessé d'exister.

- **L'identifiant reçoit la révision** : SHA-256 de (séance | exercice | rang | révision), mis en forme d'UUID. **La révision 0 — la consigne de l'ouverture — garde la formule sans révision** : aucun identifiant existant ne change.

- **Quelle révision porte chaque ligne — précisé le 25/09/2026.** Une seule proposition par bloc (§9.14) : dans le plan, **la première ligne dont la source est le coach porte la révision 1** (la série proposée), **les suivantes la révision 2** (les séries passées à la charge montée, une fois la montée tenue). Une ligne de la consigne ou revenue au palier (« retour ») garde la révision 0 : son pari est celui de l'ouverture. La règle se lit sur le plan seul, sans mémoire de l'ordre des événements.
- **Une proposition refusée écrit aussi son pari** (tranché le 25/09/2026, #318) : à la validation de la série qu'elle concerne, comme une proposition prise ; son observation dit « autre chose tenté ». C'est un refus enregistré, pas un oubli : le coach a affiché une affirmation, `predictions` en garde la trace, et l'on saura combien de propositions sont prises, pas seulement si celles qui le sont tiennent.
- **La garde qui empêche d'écrire deux fois un pari porte sur (séance, exercice, rang, révision)** (#318) : plusieurs lignes peuvent porter la révision 2 ; sans le rang, seule la première s'écrirait.
- **Une observation ne change jamais de série tant que la sienne existe et reste validée** (précisé le 26/09/2026, diagnostic « + Série ») : corriger ou dévalider **la même** série refait l'observation ; une autre série qui prend son rang (une série ajoutée, une série supprimée plus haut) ne la remplace pas. Tant que le rang d'une série n'est pas figé à sa validation (§9.13 — à trancher avant l'escalier isolé), une série qui prend le rang d'une observation déjà faite n'est pas observée : mieux vaut un pari non observé qu'un pari faux.
- **Une série n'observe qu'un seul rang** (précisé le 26/09/2026, #321) : sans cette règle, après la suppression d'une série, une autre série qui prend le rang libéré pourrait se rattacher au pari d'un rang dont l'observation vient d'être vidée. Avec la séance en cours qui fait foi (§9.13, 26/09), ces deux gardes restent comme filet.
- **Le fondement** porte la révision, la série déclencheuse (rang, charge, reps saisies, reps comptées, marge), les charges proposées (une ou deux), la source de la borne haute (`programme`, `habitude`, `preconisation`), et tout ce que la consigne y mettait déjà (zone, réglage, palier, niveau validé, séance). `valeur_predite` : le bas de la zone ; `borne_basse` et `borne_haute` : la zone.
- **L'observation** suit la règle du 48c-2 **pour chacun des paris du rang**, jamais pour le premier trouvé (l'ordre de lecture suit l'identifiant haché, donc le hasard) : relié au même rang toujours ; reps faites (68B) seulement si la consigne de **ce** pari a été suivie — pour une proposition à deux charges, l'une ou l'autre. Deux paris sur un même rang se départagent ainsi seuls : celui dont la charge a été faite compte ses reps, l'autre se lit « autre chose tenté ».

**L'intégrité — décidée le 21/09/2026 (`v2_047`).** Deux séances de test supprimées avaient laissé 24 prédictions orphelines, dont 8 « comptées sans série » : la clé de `set_observe` ne vidait que le lien et laissait les reps. Une observation doit dire le vrai, quitte à se taire. Trois règles, tenues par la base et non par l'app :

- **Une séance supprimée emporte ses prédictions.** `predictions.session_id` est une colonne générée depuis `fondement ->> 'seance'`, avec une clé en cascade vers `sessions`. Le fondement **doit** donc porter la clé `seance` : une prédiction écrite sans elle survivrait à sa séance.
- **Une série supprimée emporte toute son observation** — lien, reps et heure (trigger `sets_efface_observation`), et pas seulement le lien.
- **Une observation comptée sans série est impossible** (contrainte `predictions_observation_coherente`) : des reps sans série seraient un fait faux.

Le verrou d'immuabilité ne se desserre pas : `session_id` est exclue de sa comparaison parce que PostgreSQL la calcule après les déclencheurs `BEFORE`, mais `fondement`, sa source, reste verrouillé. Détail et pièges de la migration : `SCHEMA-REEL.md`.

**Comment on jugera, plus tard.** Par exercice, jamais sur une moyenne tous exercices confondus : la relation entre reps et charge relative dépend surtout de l'exercice, au point que la méta-régression de Nuzzo et collègues (2024, 952 tests, 7 289 personnes) publie des tables séparées pour le couché et la presse. Et une erreur d'une rep n'est pas une erreur : les pratiquants eux-mêmes se trompent d'environ une rep sur ce qui leur reste (Halperin et collègues, 2021).

### 9.12 Le moteur ne lit jamais l'avenir — décidé le 19/09/2026

> **Tout calcul qui prescrit — l'habitude, le pas de salle, l'écart habituel, la coupure, le palier de référence — ne lit que les séances antérieures à celle qu'on prescrit.**

Deux raisons. Une séance corrigée après coup (mode Édition) ne doit pas changer la consigne qu'on a lue la veille. Et une consigne écrite dans `predictions` (§9.11) doit pouvoir se recalculer à l'identique. Le banc procède déjà ainsi, séance après séance.

**Exception : l'état de l'exercice** (§5.2), qui décrit une habitude sur tout l'historique. Depuis la correction de la rampe (48a), il ne change presque plus jamais le palier : un sur 6 531 séance-exercices mesurées.

**Les dates se comparent comme des instants, pas comme des textes** (précisé le 19/09/2026, 48b-3) : une même heure peut s'écrire « …Z » ou « …+00:00 », et deux écritures d'un même instant ne se classent pas pareil en texte — assez pour compter la séance qu'on prescrit parmi ses propres antécédents.

### 9.13 La consigne telle que le moteur la rend — décidé le 19/09/2026

`consignePour` rend `{ etat, zone, palier, niveau, n, ligne, haut }`. **La séance en cours fait foi — décidé le 26/09/2026 (chantier 49).** La consigne couvre **toutes les séries de travail de la séance en cours, telles qu'elles sont à chaque instant** : celles de la routine, celles que l'utilisateur ajoute ou retire, celles de « + Série ». `n` n'est plus qu'une proposition de départ (ci-dessous). **Une série validée est figée** : son rang et son rôle (ligne, test, proposition du coach) ne changent plus. Parmi les séries **non validées**, les `k` dernières reçoivent `haut` (charge, vise, k), les autres `ligne` (charge, vise) : ajouter une série non validée déplace le test sur la nouvelle dernière, retirer une série non validée ne touche à rien de ce qui est fait. **Une montée en charge se déclare en échauffement** (dans la routine ou à la saisie) ; une série plus légère notée en travail reçoit la consigne comme les autres — ce n'est pas un refus (un refus ne vise qu'une proposition du coach, §9.14) et son pari dit « autre chose tenté ». *(Remplace l'alignement sur les `n` dernières séries du 19/09 : il laissait une série de la routine hors consigne quand la routine en comptait plus que la dernière séance, écrivait un pari pour une série inexistante quand elle en comptait moins, et faisait glisser les paris à chaque ajout ou retrait. Dans les cinq historiques, 40 séance-exercices sur 100 n'ont pas autant de séries de travail que `n` : 24 en ont plus, 15 moins — `mesure_couverture49.py`.)*

**Le nombre de séries proposé au départ, hors routine — décidé le 26/09/2026.** Quand un exercice est ajouté sans routine, l'app pré-remplit ses séries de travail : **l'habitude d'abord** — le nombre de séries de travail de la dernière séance de l'exercice (`n`) ; **sans historique, l'intention** — 3 en Progresser, 2 en Entretenir (une à deux séries suffisent à maintenir force et muscle, Spiering et al. 2021, chez les jeunes adultes). Ce n'est qu'un pré-remplissage : l'utilisateur ajoute ou retire librement. Une routine garde ses propres séries. Une charge `null` se dit « le cran au-dessus » (ou « en dessous »), sans chiffre.

États : `progression` · `test_propose` · `garde` · `etend` · `rejoint` · `attend` · `tout_passe` · `retest_un_cran` · `etirement` · `retest` · `reprise_courte` · `reprise_longue` · `bord` · `silence` (première fois, pas de palier). L'appelant ajoute les silences d'Entretenir et des mesures sans charge. Ordre de décision : la reprise, puis l'absence de zone (règle de bord), puis une échelle en cours avant la bascule, puis après la bascule, puis un étirement en cours, enfin le déclencheur du réglage.

Validé sur tout l'historique des cinq profils (`banc_consigne48.py`) : 6 109 consignes par réglage, aucune anomalie ; tests proposés sur 100 séances : Prudent 7, Normal 17, Franc 21.

**Le fondement — ajouté le 19/09/2026 (48b-5b-1).** `consignePour` rend aussi `fondement`, les faits sur lesquels la consigne repose : la date de la dernière séance ; les reps saisies de ses séries au palier ; le test (charge, reps saisies de sa première série, niveau compté, date) et s'il valait un seul cran ; la cible d'un étirement ; la preuve d'un double saut (`haut` ou `facile`) ; le seuil d'une série qui attend ; le palier précédent, après la bascule ; la série à fond (rang parmi les séries au palier, charge, reps saisies, reps comptées, cause `rpe` ou `ressenti`) ; en silence, les charges de la dernière séance. Les phrases de l'en-tête (ECRAN-SAISIE §3.12), la feuille « Pourquoi » (ECRAN-SAISIE §3.10) et la table `predictions` (§9.11) le lisent : **aucune ne recalcule une règle du moteur**.

**Le pont depuis `analyser` — 19/09/2026 (48b-5b-2).** `analyser` ne connaît pas de rôle « palier » : une série au palier y est une série `travail` à la charge du palier. Traduction vers le contrat de `consignePour` : `travail` à la charge du palier → `palier` ; autre `travail` → `travail` ; `exploration` → `exploration` ; `rampe` → `rampe` ; `chauffe`, `chauffe_probable`, `degressive`, `descente_choisie` et `echec` → `autre`. **Une seule fonction fait ce pont**, dans l'ordre des séries de la séance. La date de coupure est le début de la séance ouverte.

**Le fondement enrichi — 20/09/2026 (48b-6a).** Pour la feuille « Pourquoi », le fondement porte aussi : **la dernière séance, série par série** (`seance` : charge, reps, RPE, ressenti, rôle du contrat, et `origine`, le rôle d'`analyser` — chauffe, chauffe probable, dégressive, descente, échec — que le contrat résume en `autre`) ; **l'habitude** (`habitude` : sa valeur, et le nombre de séances qui la fondent, 8 au plus) ; pendant un étirement, **la zone figée** (`zoneFigee` : la date du premier test raté de l'épisode). Le pont transmet `origine` avec chaque série.

### 9.13 bis Le plan de séance : un seul coach — décidé le 26/09/2026 (chantier 49)

> **Un seul calcul décide de tout ce que le coach dit et fait dans une séance. Tout le reste le lit, sans jamais refaire une règle.**

**La fonction.** `planDeSeance(entrées) → plan`, pure : mêmes entrées, même plan ; les entrées ne sont jamais modifiées. Les entrées : la séance en cours (exercices, séries, validées ou non, mode Édition), l'historique antérieur à la séance (§9.12), les états d'exercice, les zones, le réglage, l'intention, le catalogue (mesure, équipement), les paris déjà écrits de la séance. Le plan porte, pour chaque exercice : la consigne (gardée pour le « Pourquoi » et le constat, jamais relue ailleurs) ; **chaque ligne** — rôle (`ligne`, `test`, `coach`, `retour`, `elan`, `hors`), charge, visée, source, révision, figée ou non, à taper ou non, fantôme, pourquoi ; l'en-tête ; la phrase du coach ; le constat ; les paris à écrire. La consigne, la couverture (§9.13), la réaction (§9.14), le fantôme, l'en-tête, le « Pourquoi », le constat et les paris deviennent **des étapes de ce calcul**, dans cet ordre.

**Qui le lit.** La grille, l'en-tête, la feuille « Pourquoi », la phrase du coach, le constat, les paris et l'observation, le pré-remplissage — et, à venir, les chauffes (§9.15), l'escalier (§14) et les programmes. **Aucun ne recalcule une règle du moteur** (règle déjà posée au §9.13 le 19/09, que le code avait perdue couche après couche).

**La consigne est figée pour la séance** dès son premier calcul : une synchronisation, un import ou une séance corrigée ailleurs pendant la séance servent à la séance suivante. Exceptions, toutes des gestes de l'utilisateur : il change lui-même **la zone** de l'exercice, ou **son mode** (Entretenir, §9.17) ; ou il **répond à la carte du lest** (§9.17) — seules les consignes en attente de cette carte se recalculent, puisque la réponse vaut pour la personne et non pour un exercice (précisé le 04/10/2026, #363). Les séries non validées se recalculent ; une série validée ne change jamais. *(Un coach ne change pas d'avis au milieu d'une séance parce qu'une donnée est arrivée en arrière-plan.)*

**Un même exercice deux fois dans la séance** (décidé le 04/10/2026, #363 — un usage réel : le tapis en échauffement puis en cardio, un couché lourd puis léger). Le coach suit **une seule occurrence** : celle qui porte déjà des paris de la séance, sinon la première dans l'ordre — on ne déplace pas le coach d'un exercice déjà commencé. Les autres occurrences sont **libres** : ni ligne du coach, ni pari, ni message ; leurs séries comptent comme d'habitude pour le volume et l'historique. **Le remplaçant** d'un exercice reçoit les lignes que l'exercice remplacé n'a pas encore faites, et rien de plus ; les séries faites restent à l'exercice remplacé.


**Le fantôme d'une ligne vient d'une seule source : la ligne du plan** (décidé le 11/10/2026, 68A ; remplace la recopie de la dernière série, 49-U2). Une ligne non validée affiche sa charge et sa visée — pour une ligne du coach ou d'élan (§9.14 bis), sa charge seule et la fourchette de la zone (les reps se tapent). Quand l'utilisateur s'écarte du plan, **le plan reste affiché et la phrase du coach s'adapte** (§9.14 bis) : on ne recopie plus en silence une charge qui n'était peut-être qu'un essai. Contrepartie assumée : le gris s'enregistre à la validation sans saisie ; qui reste plus léger retape sa charge, et la phrase le lui rappelle. *(Le rowing du 10/10/2026 : consigne 79 × 12, test 81,3 en série 3 ; 73 × 12 puis 79 × 10 — les fantômes passaient à 73, puis le plan revenait sans un mot.)*

**Les invariants — un coach qui ne peut pas se contredire.** Vérifiés sur chaque plan, en test, au banc et, en développement, par une garde : **I1** chaque ligne a un seul rôle, seules les séries de travail sont couvertes ; **I2** aucune ligne du coach ne remplace une ligne de test non figée ; **I3** une proposition du coach n'est jamais plus basse que la charge prévue de la ligne qu'elle remplace, et toujours au-dessus de la charge de travail ; **I4** d'un plan au suivant, une ligne figée ne change jamais (rang, rôle, charge, visée) **tant qu'elle reste une série de travail validée** (précisé le 28/09/2026 : passée en échauffement, en dégressive ou en échec, elle sort de la couverture, comme le permet §9.11) ; dévalidée, elle redevient une ligne du plan et peut être revalidée sous une autre révision (précisé le 28/09/2026 : le code l'interdisait, contre le delta W3) ; **I5** les tests restants valent `k` moins les tests figés, sur les dernières lignes non validées (vérifié depuis le 16/10/2026, audit du 16/10, 01 #7 : il n'était vérifié nulle part ; lu sur le rôle de la couverture, les lignes « non validées » sont celles qui ne sont pas figées — une série validée sans pari reste une ligne du plan —, hors de la ligne de la série de plus, hors semaine allégée) ; **I6** l'en-tête décrit exactement les lignes (nombre de séries par charge, visées, ordre) ; **I7** (précisé le 28/09/2026) **un pari s'écrit avant que le plan suivant soit calculé** : à la validation, le pari de la ligne est enregistré sur l'appareil, puis l'écran se redessine. **Un pari ne s'écrit jamais après coup** : une série validée hors de l'app ou avant son plan (séance reprise d'un autre appareil, séance d'avant 49-C, coach silencieux) reste **non pariée**, et I7 ne l'exige pas. Pour toute autre ligne : chaque ligne validée et couverte a exactement un pari **de la révision qu'elle affichait à sa validation**, qui reprend sa charge, sa visée et son rôle — aucun pari sans ligne ; d'autres révisions du même rang peuvent exister à côté (§9.11 : une consigne revue est un nouveau pari, écrit à côté du premier), chacune observée selon sa charge (précisé le 27/09/2026 : la formulation « exactement un pari » contredisait §9.11 dès qu'une série est dévalidée puis revalidée sous une autre révision) ; **I8** les rangs sont uniques par exercice, un rang figé n'est jamais repris (précisé le 16/10/2026, prompt 122, le défaut trouvé au 115 : **ni le rang qu'une série faite a quitté** — supprimée, ou passée de travail à un autre type —, dont le pari reste non observé ; la couverture le donnait à la série suivante, dont le pari avait alors le même identifiant que l'ancien, ne s'écrivait pas, et la série nouvelle observait l'ancien pari. L'exercice de la séance en cours retient ces rangs, sur l'appareil ; « Annuler » après un glissement le rend) ; **I9** un message vise une ligne qui existe, « propose » implique une ligne du coach juste après, « ton test a avancé » implique que la ligne tenue était un test ; **I10** le constat n'apparaît que lorsque toutes les lignes de travail sont validées et ne contredit pas une montée tenue du jour ; **I11** (révisé le 11/10/2026, 68A) le fantôme d'une ligne non validée est sa ligne : même charge ; les reps sont sa visée, sauf sur une ligne du coach ou d'élan (nulles : on tape ses reps, la grille montre la fourchette) ; **I41** « plus léger que prévu » n'est dit qu'une fois par exercice, et seulement quand la dernière série validée est plus légère que sa ligne (sous un élan : que la ligne du plan qu'il remplaçait), jamais pour une série à la charge de travail faite sur une ligne de test ; **I42** en zone Lourd, au plus une ligne d'élan dans l'exercice ; **I43** une ligne d'élan n'est jamais plus légère que la ligne qu'elle remplace, ne remplace jamais une ligne du coach, ne survit pas à une série validée plus légère qu'elle, et le message « élan » (ou la suggestion d'effort) implique au moins une ligne d'élan posée par la série qu'il commente ; **I44** (68B) une ligne « à fond » (source `a_fond`) est à la charge de la série validée juste avant elle, qui est à fond, et vise ses reps moins une ; **I12** même entrée, même plan ; **I13** en Entretenir (le profil — « Juste un carnet » —, ou l'exercice, §9.17) ou en Édition : aucune ligne du coach, aucun pari, aucun message, ni charge de dégressive (§9.15.3), ni chauffe du coach (§9.15.1 et §9.15.2) ; **au profil seulement**, ni bandeau de décharge planifiée ni fenêtre de semaine allégée (faits du plan entier, §9.22 et §14.4), ni badge ni carte de fin de bloc d'un programme, ni la rangée « Faire de ce dossier un programme » (§9.22 ; la rangée précisée le 08/10/2026 : un bloc créé en carnet serait invisible et impossible à arrêter) — précisé le 07/10/2026 (#382, 60-2a) ; une mesure en durée ou en distance reste hors du coach (CADRAGE §2 ter) : **ni dégressive, ni chauffe, ni phrase du coach, avec ou sans consigne** (précisé le 16/10/2026, audit du 16/10, E6 : une ligne dégressive sur une planche faisait dire « Pas de charge de travail pour caler la dégressive. ») — **le poids du corps en reps, lesté ou assisté, est coaché** (§9.17, 03/10/2026). **I14** une proposition du coach suivie d'un test prévu a la charge de ce test (une seule montée par bloc, §9.14, 27/09/2026) ; **I15** le repli d'une reprise longue ne descend jamais de plus de 10 % sous le dernier palier (§9.9, 27/09/2026) ; **I46** (§10 bis, 108) une salle déclarée en vigueur : aucune charge proposée qu'elle n'a pas. **I47** (§10 bis, 16/10/2026, révisé le 16/10/2026 par 113) au plafond de la salle : seulement la série de plus, la dégressive et un frère plus chargeable, dans l'ordre, une marche par déclenchement — jamais le changement de schéma ni le repli, ni déclenchement de la semaine allégée ; **sauf le repli que la personne choisit** sur la carte de reprise, « Plus léger » après une douleur (§9.20 ; décision d'Aurélien du 16/10/2026, D11, audit du 16/10) : « « Plus léger » (après une douleur) passe avant la règle « pas de repli au plafond de la salle » ; I47 l'exempte. »

**Les invariants de l'escalier, de la couverture et du constat — écrits le 16/10/2026** (audit du 16/10, 01 #13 : vérifiés dans `verifierPlan` depuis 49-U14 à 49-U18, ils n'étaient définis que dans les commentaires de `plan.js` ; texte tiré du code). **I19** (§14.4, 49-U14) pendant une semaine allégée, aucune ligne de test, de ligne haute ni de proposition de montée (ni dans le plan initial, ni dans la réaction) ; chaque exercice avec une consigne a une consigne allégée et couvre 60 % des séries de sa routine, arrondi (moins s'il reste moins de séries de travail) ; ses paris le disent (`allegee`) ; **I20** (§14.4) au plus une carte de semaine allégée par séance, qui est UNE proposition — jamais pendant une semaine allégée, jamais sur une séance qui y a déjà répondu ; **I21** (§14.5, 49-U15) au plus UNE marche de l'escalier par exercice et par séance (une carte de semaine allégée qui cite l'exercice en est une ; un exercice présent deux fois n'en a qu'une), jamais pendant une semaine allégée, jamais une carte de schéma et un repli ensemble ; **I22** (§14.5, §14.2) une consigne de repli n'a pas de ligne haute, aucune ligne de test dès le départ, jamais pendant une semaine allégée ; sa charge est positive, strictement sous le meilleur du compteur, à 10 % au plus sous lui, **et strictement sous le palier actuel** (la consigne ; ajouté le 16/10/2026, audit 01 #5 : un repli ne monte jamais) ; **I23** (§14.7, 49-U17) jamais de série de plus — carte ou ligne en cours — en sèche, en zone force (Lourd, Mix), pendant une semaine allégée, **ni sans zone** (ajouté le 16/10/2026, audit 01 #6) ; une carte de série de plus seulement quand les muscles primaires ont de la place (§14.6) ; **I24** (§14.7) la ligne en plus n'est jamais une ligne de test ni du coach et suit les lignes de la routine : au-delà des séries de la routine, seulement la ligne ajoutée ; aucune ligne ajoutée parmi celles de la routine ; **I25** (§9.13, 49-U18, 01/10/2026) sous une consigne qui a une ligne ou une ligne haute, aucune série de travail à faire n'est laissée hors plan (elle prend la charge du coach, jamais une valeur d'une ancienne séance) — seule la semaine allégée (`couvre`, I19) en laisse ; **I27** (relevé du 01/10/2026) la suite du constat est calculée avec la zone en vigueur : la zone choisie de la consigne suivante est celle de la consigne du jour (ou aucune des deux). *(I26, la cohérence des phrases : §20 bis. I16 et I17 : §9.15 ; I18 : §9.16 ; I28 à I64 : leurs sections; I62-I64 : §9.26 (169); I65 : §9.1.2 (174); I66 : §14.9 (174); I67 : §9.1.2 (174); I68 : §9.7 bis (175); I69 : §10 bis (175); I70 : §9.2 (185); I231 : §14.10 (180, renuméroté le 19/11/2026); I71 : §9.1.2, §9.7, §9.8 (186); I59-I60 : §9.22 et §9.26 (165) ; I61 : §10.4; I56 à I58 : §9.26; I52 à I55 : §9.17 ter ; I49 et I50 : §9.17 bis ; I51 : §10 ter.)*

**La version du moteur (`VERSION_CONSIGNE`), précisé le 27/09/2026.** Chaque pari enregistre la version des règles qui l'ont produit, pour que le coach puisse comparer la justesse de ses règles d'une version à l'autre. **Elle monte à chaque changement d'une règle de la consigne ou de la réaction** : 1 jusqu'à 49-U5 exclu (les 24 paris du 26/09/2026 et d'avant), **2 à partir de 49-U5** (reprise mesurée, une seule montée par bloc). **Toute fonction future se branche sur le plan et doit passer ces invariants.**

*(Constat du 26/09/2026, séance simulée : la consigne prévoyait un test à 130 sur la série 2 ; la réaction, calculée à part, y a proposé 127,5 ; l'en-tête, rédigé à part, décrivait quatre séries ; la grille en montrait trois. Diagnostic : treize calculs, dont quatre qui refaisaient le travail des autres sans lire leur résultat.)*


**Qui vote : une table** (chantier « Le coach en un fil », lot 3, principe P6, 26/11/2026, sans changement de comportement). « Cette séance compte-t-elle pour ce lecteur ? » se décide en UN lieu : `THModele.vote(x, lecteur)` et la table `THModele.QUI_VOTE` (`modele.js`) ; un lecteur est la liste des drapeaux qui l'écartent (`neutre`, `decharge`, et sur un pari `allegee`, `jourSans`). Lecteurs : `palier`, `compteur`, `jetonDuJourSans` (séances lues I152, séance légère candidate, relèvement du jeton), `repli`, `ouvreUnJourSans`, `plafondDuZero`, `equilibres`, `paris` (`Bilan.compteLe`). La fin de séance ajustée à la forme n'y est pas : `faits.parisRatesALaSuite` la reçoit en liste d'identifiants. Une décharge porte toujours aussi `neutre` (`marquerSousConsigne`) : les filtres `decharge` seuls sont redondants dans la plupart des lecteurs. Reste hors table, avec sa raison : `chargesDeTravail` (`!v.neutre`, test 232). Gardée par le banc `rejeu-fil` (scripts `neutre_*`, `decharge_*`, compte du bilan ; mutations l3a, l3c, l3d, l3g).

**La prudence : une table, une fonction** (chantier « Le coach en un fil », lot 4, principe P9, 26/11/2026, sans changement de comportement). Les planchers et plafonds de prudence vivent dans la table `PRUDENCE` de `moteur.js` (`plafondDeSaut` 0,15, `plafondDeSautPrudent` 0,10, `agePlafondBas` 65, `ageUnCran` 50, `reservePlancher` 2, `plancherDeBarre` squat, couché et militaire 1, soulevé 2) et UNE fonction, `Moteur.prudence({ plus65, debutant, objectif, age, famille })`, rend la ligne qui s'applique : `{ protegee, plafond, unCran, raison, reservePlancher, plancherDeBarre }`. Les noms historiques (`PLAFOND_SAUT_DEBUTANT`, `AGE_PLAFOND_BAS`, `RESERVE_PLANCHER`, `PLANCHER_DE_BARRE`…) sont des alias de la table. `populationProtegee` et `prudenceDeMontee` restent exportées sous leur nom : ce sont des PROJECTIONS de `prudence` (`.protegee` ; `plafond`, `unCran`, `raison`), jamais des copies. ⚠️ `populationProtegee` décide aussi du jour sans (`jourSansOuvrable`), des chutes, des lignes test et haute et de I160 : ne pas la renommer ni la scinder. Les invariants I154, I160, I205, I206, I241 et leurs vérificateurs restent tels quels (aucun numéro retiré). Gardée par les mutations mu3, n3, n7, n9, l4a et l4b du banc `v2-atelier/banc/rejeu-fil/`.

### 9.14 La réaction série par série — décidé le 25/09/2026 (chantier 49)

> **Le coach lit chaque série que tu valides. Quand une série faite à la charge proposée dépasse sa visée de 3 reps comptées ou plus, il propose de monter dès la série suivante. Sinon, il se tait.**

Jusqu'ici, la consigne se calculait à l'ouverture de la séance et ne bougeait plus : le test entrait par la dernière série et gagnait une série par séance (§9.7). C'est la moitié de l'APRE (Mann 2010 ; §9.8), qui règle la charge d'une série sur les reps de la précédente, **dans la même séance**. La réaction fait l'autre moitié.

**Quand il parle.** Après une série de travail faite **à la charge du palier proposé**, avant toute montée dans le bloc, quand ses reps comptées (§17.4 : une série à RPE 10 ou « reste 0 » compte une rep de moins) dépassent la visée de cette série de **3 ou plus**. Jamais sur la dernière série de l'exercice : il n'y a rien après. Jamais sur les chauffes, la rampe, les dégressives. En superset, « la série suivante » est la suivante **du même exercice**.

**Ce qu'il propose.** La série suivante, avec **une fourchette de reps** : « 130, vise 3 à 5 » — à une charge qu'on n'a pas encore faite, le coach vise la zone, pas un chiffre. Le pari écrit dans `predictions` est le bas de la zone (§9.11). La charge :

| Borne | Ce qu'elle vaut |
|---|---|
| Basse, toujours | **Un cran** : la charge immédiatement au-dessus du palier, dans l'ordre du §10.2 (la même que celle d'un test). Sans chiffre connu, « le cran au-dessus » — une proposition sur neuf au rejeu —, et toute charge au-dessus du palier vaut acceptation, comme pour l'observation (§9.11) |
| Haute, seulement à 5 reps de marge ou plus | Dans cet ordre : **le programme**, quand il en fixe une (prise vide aujourd'hui, remplie par le chantier programmes, comme les phases du §9.10) ; sinon **ton saut habituel** sur cet exercice ; sinon **deux crans**, s'ils restent sous 10 % du palier (les garde-fous du réglage Franc). Si la borne haute ne dépasse pas la basse, une seule charge est proposée |

Le **saut habituel** est la médiane, sur les séances antérieures de cet exercice (§9.12), des montées en cours de séance — une série de travail plus lourde que la série au palier qui la précède —, rapportée au palier, puis ramenée à la plus petite charge déjà utilisée sur cet exercice qui l'atteint. Il faut au moins 5 montées antérieures, sinon on passe à la source suivante. C'est une habitude décrite, comme le pas de salle : **comment** la personne monte, jamais les seules fois où ça a tenu. Même ordre de priorité que pour les zones : ce que le plan fixe, puis ce que la personne fait, puis la préconisation (§9.1.2).

**Quelle montée il commente — précisé le 25/09/2026.** Seulement **celle qu'il a proposée et que tu as prise**. Un test prévu par la consigne suit la consigne (§9.7) : il se tait. ~~Une montée de ton propre chef est ton choix : il se tait.~~ **Révisé le 11/10/2026 (68A)** : une série plus lourde que sa ligne, de ton propre chef, est suivie de l'élan (§9.14 bis) — dite par un fait, sans « bravo ». Toute montée, quelle qu'elle soit, clôt les propositions du bloc. Rejoué sur l'historique, un coach qui commentait toutes les montées disait « tu as tenté plus tôt que prévu » à des tests exactement prévus : 830 messages faux.

**Ce qui suit la série montée.**

- **Elle tient** (reps comptées au moins au bas de la zone) : la charge montée reste pour les séries suivantes, visée à la zone ; une série que la consigne avait déjà prévue à cette charge garde sa visée. Le coach le dit par un fait (§20). **En zone Lourd, au plus une série de plus** à la charge montée que ce que la consigne prévoyait (le garde-fou du §9.7) : les autres gardent la consigne.
- **Elle ne tient pas** : retour à la charge et à la visée du palier pour les séries suivantes, dit en gris, avec « pas encore » (§20).
- **Une seule montée par bloc.** Après une montée, tenue ou non, le coach ne propose plus rien dans ce bloc.

**Quand il se tait.** *(Le 25/09, #318 : aussi quand la séance comptait moins de séries que la consigne. Retiré le 26/09/2026 : la consigne couvre désormais les séries de la séance en cours, §9.13 — il n'y a plus de séries à aligner sur des rangs.)* Sous la visée ou à 1-2 reps de marge ; **après un refus** — la série proposée validée **à une charge inférieure à la charge proposée** (la borne basse ; le palier ou moins, quand le cran n'a pas de chiffre) ; égale ou supérieure, c'est une acceptation —, jusqu'à la fin du bloc : reproposer serait insister après un non ; en **Entretenir** (ECRAN-PROFIL §2.3), qui coupe le coach, propositions et encouragements compris ; quand le moteur se tait déjà (silence, mesure sans charge, règle de bord sans zone) ; ~~les jours de reprise~~ — **retiré le 27/09/2026 : la réaction reste active pendant une reprise** (`reprise_courte`, `reprise_longue`, §9.9). La consigne de reprise reste sans rep de plus ; mais une série faite à sa charge avec 3 reps comptées de marge ou plus montre que la prudence n'était pas nécessaire, et le coach le dit (mesure R1 : retour à 98 % en médiane). **En reprise longue sous le dernier palier, la proposition ramène d'abord au dernier palier** (« on retrouve ton palier ») ; à partir du palier, la proposition habituelle (le cran du dessus). Sur les cinq historiques, la vraie première série d'une reprise aurait déclenché une proposition 29 fois (15 sur le compte A, dont les exercices tournent : 383 reprises courtes). Le réglage Prudent, Normal ou Franc ne change rien en version 1.

**Quand la série suivante est déjà un test — décidé le 26/09/2026.** Pas de proposition de charge : le test est déjà la montée. Une série au palier qui dépasse sa visée de 3 reps comptées ou plus, suivie d'une ligne de test, donne une phrase et rien d'autre : « 125 kg × 8, 3 de plus que prévu : ton test à 130 kg arrive dès la série 2, avec de la marge. » Ni la charge ni la visée du test ne changent, ni son pari. Même chose à 5 reps de marge : pas de seconde charge au-dessus d'un test. Appui : dans la pratique des coachs (autorégulation série par série, méthode APRE), quelques reps au-dessus de l'objectif ajoutent environ 2,5 à 5 kg à la série suivante — le test, déjà au cran du dessus, correspond à cet ajustement. *(Avant ce jour, la réaction posait sa proposition sur la série suivante sans regarder son rôle : le 26/09, 127,5 proposé sur une série prévue en test à 130 — une « montée » plus basse que le plan.)*

**Quand un test est prévu plus loin dans le bloc — décidé le 27/09/2026 (#327).** La proposition du coach **prend la charge du test** : le test avance d'une série (« ton test a avancé d'une série »). Une seule montée par bloc : proposer le cran du dessus avant un test plus lourd en ajouterait une seconde, plus petite. Le « plus loin » se lit sur **le rôle prévu par la consigne**, y compris sur une ligne déjà figée ou revenue à la charge de travail, pour que la décision ne change jamais après coup (I4). Sans test prévu, rien ne change : le cran du dessus. *(Constat de #327 : 125, puis 127,5 proposé, puis le test à 130 — trois charges différentes, aucune ne se répète, et la séance suivante ne proposait plus aucune charge, dans 68 constats sur 1 215 plans générés. Appui : quelques reps au-dessus de l'objectif ajoutent 2,5 à 5 kg à la série suivante dans la pratique des coachs ; le test est à +5 kg.)* **Invariant I14** : une proposition du coach suivie d'un test prévu a la charge de ce test.

**Ce qu'il lit.** Les séances antérieures, comme la consigne, **et les séries déjà validées de la séance en cours** — jamais une série seulement tapée. Corriger ou dévalider une série validée refait le calcul. **Une fonction pure** : consigne, séries validées et contexte (cran, seconde charge et sa source, calculés sur les séances antérieures) en entrée ; en sortie, le plan de **toutes** les séries de la consigne — validées comprises, avec la charge qui était proposée à chaque rang, dont la cascade du fantôme a besoin —, le message, la proposition en attente et le numéro de révision. Un effort saisi après coup (§17.4) refait le calcul pour la suite, jamais pour ce qui est déjà écrit. L'écran, la feuille « Pourquoi » et `predictions` lisent sa sortie, aucun ne la recalcule — le moteur ne connaît pas l'écran.

**Mesure** (rejeu de la consigne sur les cinq historiques, 4 679 séries faites à la charge proposée, 991 suivies d'une montée) — part des montées qui tiennent dans la zone :

| Marge de la série d'avant | Montées qui tiennent |
|---|---|
| Aucune (tests prévus d'avance, surtout) | 58 sur 100 (772) |
| 1 ou 2 reps | 69 sur 100 (117) |
| **3 reps ou plus** | **90 sur 100** (102) — après la série 1 : 78 sur 100 (36) ; après la série 2 ou plus tard : 97 sur 100 (66) |

Les montées de l'historique valaient +12 % en médiane, plus qu'un cran : pour le coach, qui propose un cran, ces chiffres sont une borne basse. Le saut habituel est propre à chaque exercice et régulier (sur 56 exercices assez fournis, la moitié des sauts tient dans 4 à 5 points autour de l'habitude ; de +5 % aux haltères à +26 % sur une poulie à plaques) ; les montées de la taille habituelle tiennent aussi bien que les autres (21 sur 25). **Réserve** : dans l'historique, les gens montaient quand ils se sentaient bien ; le coach le proposera aussi à ceux qui n'y auraient pas pensé. Chaque proposition étant un pari (§9.11), les premières semaines le mesureront.

**Confrontation.** L'APRE monte dès 2 reps au-dessus de la visée ; nous à 3. Leur série de référence est poussée jusqu'à l'échec, pas la nôtre, et à 2 reps de marge exactement nos montées ne tiennent que 58 fois sur 100 (33 cas ; 69 sur 100 pour 1 ou 2 reps ensemble). L'APRE décide après deux séries d'approche ; nos données trouvent aussi la décision plus sûre après la série 2. L'APRE baisse la charge après un gros raté ; pas nous (le niveau validé tolère la fatigue, §9.2, et la doctrine est de ne jamais imposer une baisse). Le retour d'information verbal et l'encouragement améliorent la performance chez des pratiquants entraînés (Weakley 2020), et le retour d'information améliore l'adaptation sur 4 à 6 semaines (méta-analyse, Weakley 2023) ; ce qui fait un encouragement efficace est mal connu, d'où le choix de dire un fait plutôt qu'un « bravo » (§20).

#### 9.14 bis Quand la série faite n'est pas celle du plan — décidé le 10-11/10/2026 (68A)

> **Le plan reste affiché ; le coach dit ce qu'il voit, sans question ni jugement. Plus lourd et ça tient : on profite
> de l'élan. Plus léger : une phrase, une fois.** La séance en cours fait foi : l'utilisateur décide, le coach suit.

Ces règles sont des étapes de la réaction (§9.14), sur les séries de travail couvertes ; elles gardent ses silences
(état muet, semaine allégée, poids du corps, Entretenir, Édition, I13) et ne jouent jamais **après un refus** d'une
proposition, jusqu'à la fin du bloc. « Sa ligne » : la ligne du plan à laquelle la série a été validée — `ligne`,
`test`, `retour` ou `elan` ; une série validée sur une ligne du coach reste régie par §9.14 (prise, refus).

- **Plus lourd que sa ligne, et ça tient** (reps comptées ≥ bas de la zone) : **l'élan**. Les lignes suivantes non
  validées plus légères que cette charge passent à cette charge, fourchette de la zone, pari au bas (rôle `elan`, affichée comme une ligne du coach), **tests
  compris** — un test déjà plus lourd ou égal garde la sienne. Jamais une ligne du coach. **Zone Lourd : une seule ligne
  d'élan dans l'exercice** (le garde-fou du §9.7). Un élan peut suivre un élan (84, puis 88 : la suite passe à 88). La
  phrase, si au moins une ligne a changé : « 84 kg × 12, au-dessus de ta charge de travail : la suite reste à 84 kg. »
  (toutes les lignes restantes à cette charge) ; « … : une série de plus à 135 kg. » (une seule) ; « … : 2 séries de
  plus à 84 kg. » (plusieurs, pas toutes). **Si aucune ligne ne change** (la suite est déjà plus lourde) : silence — un
  libellé ne contredit jamais son chiffre. **L'élan dure tant que tu suis** : une série validée plus légère qu'une ligne
  d'élan le termine — les lignes d'élan non validées reviennent à leurs lignes du plan, et la série se compare à la ligne
  du plan que l'élan remplaçait (revenue à ta charge de travail : rien à dire ; plus légère encore : « plus léger »).
  *(Audit du 11/10 : sans cette règle, 84 puis un retour à 79 faisait dire « plus léger que prévu, la suite reste à
  84 » à quelqu'un qui revenait simplement à son plan.)* *(Mesure du 11/10 sur le compte A : 16 séries plus lourdes de soi-même en deux
  semaines, 15 tiennent ; la série suivante était la même 7 fois sur 9.)*
- **La suggestion d'effort** : à la place de la phrase d'élan, **quand la série tient pile au bas de la zone** (reps
  faites = bas), **sans effort noté**, au plus **une fois par exercice** : « 84 kg × 10, pile au bas de ta fourchette.
  Si c'était à fond, note-le : on revient à 79 kg pour la série suivante. Sinon, on garde 84 kg. » (79 : la charge
  qu'avait la ligne suivante **juste avant cette série** — 82 si un premier élan l'y avait déjà portée.) Ce n'est jamais bloquant ; ignorée, l'élan reste. Noter l'effort après coup
  refait le calcul (§17.4 : aujourd'hui « à fond » compte une rep de moins — la série ne tient plus, retour au plan).
  Seulement là où « à fond » changerait la décision : un rep de marge ou plus au-dessus du bas, on garde le cap quoi
  qu'il arrive. *(≈ 1,5 suggestion par semaine au rejeu.)*
- **Plus lourd que sa ligne, et ça ne tient pas** : les lignes restent celles du plan ; **une fois par exercice** (un
  second essai manqué ne se commente pas : la grille dit déjà la suite) : « 84 kg × 9 : pas encore. La suite reste à
  79 kg × 12. » (en gris, §20). **Quand c'est « à fond » qui la fait passer sous la fourchette** (reps faites ≥ bas,
  reps comptées < bas, §17.4), jamais « pas encore » à côté d'un chiffre dans la fourchette : « 84 kg × 10 à fond : la
  suite reste à 79 kg × 12. »
- **« La suite »** dans une phrase : la ligne suivante telle que la grille la montre — « 79 kg × 12 » pour une ligne
  (charge × visée), « 84 kg, vise 10 à 12 » pour une ligne du coach ou d'élan (charge et fourchette).
- **Plus léger que sa ligne** : les lignes restent celles du plan ; **une fois par exercice** : « 73 kg × 12, plus léger
  que prévu. La suite reste à 79 kg × 12 ; tape 73 kg si tu restes à 73 kg aujourd'hui. » Aucune question, aucune
  raison supposée (un jour sans, ou garder du jus pour le test : le coach ne devine pas). La phrase n'accompagne que la
  dernière série validée : la série suivante remonte, elle disparaît ; une montée par paliers (70, 75, 79) ne dit donc
  rien de plus que cette phrase, une fois. *(Les cinq profils montent en cours d'exercice dans 49 à 80 % des cas.)*
  **Une série à la charge de travail sur une ligne de test n'est pas « plus légère »** : c'est le test remis à plus tard,
  et §9.14 s'applique comme sur une ligne (« ton test arrive… » avec 3 reps de marge ou plus, sinon rien). *(Audit du
  11/10 : 79 × 15 sur une ligne de test à 81,3 donnait « plus léger que prévu » au lieu de la marge.)*
- **Plus de reps à la charge prévue** : inchangé (§9.14 : la proposition, le test qui avance).
- **Avant un test, après des séries plus légères** : rien de plus — l'en-tête dit déjà le test (ECRAN-SAISIE 3.12).
- **Les paris.** Une ligne d'élan validée porte un pari comme une ligne du coach : `valeur_predite` = bas de la zone,
  bornes de la zone, `fondement.role = 'elan'`, `fondement.source = 'elan'`, son déclencheur (la série plus lourde).
  `VERSION_CONSIGNE` monte (la réaction change).
- **Le constat** compte une ligne d'élan tenue comme une montée tenue du jour (I10).
- **La feuille « Pourquoi »** décrit une ligne d'élan sur le patron de la ligne revenue : « on garde 84 kg après
  84 kg × 12 ».

Appui : APRE (Mann 2010), autorégulation série par série (Zhang 2021), les « joker sets » de Wendler (monter quand la
série du jour passe bien) ; la justesse du ressenti près de l'échec (Zourdos 2016) — d'où l'effort demandé seulement là
où il change la décision. Les deux façons de coacher, séries égales et « monte jusqu'à », coexistent : la forme des
séries compte peu pour la masse (Angleri 2017).

**Delta 14/12/2026 — moins d'une marche, c'est un ajustement (décision d'Aurélien).** Sur du matériel aux crans irréguliers (pile, poulie, machine), une série tapée à **moins d'une marche** de sa ligne, en haut ou en bas, n'est ni un élan ni un « plus léger » : la machine n'a pas la charge proposée. UNE notion, `fondement.marche` (`{ haut, bas }` : l'écart de la charge de travail à celle d'au-dessus et d'en dessous, par `voisine`), lue par UN prédicat, `dansLaMarche` (strictement moins d'une marche ; une marche pleine reste un choix). Jamais à la barre ni aux haltères (pas connu, `MATERIEL_AU_PAS_CONNU`), au poids du corps, ni avec une salle déclarée ; seulement sur la ligne de la charge de travail. L'ajustement ne clôt rien et ne propose rien ; les séries suivantes de la consigne à cette charge partent de la charge tapée (`revision`), et une phrase le dit, une fois (`message.type = 'ajuste'`) : « 16,1 kg × 8 : je note que ta machine n'a pas 15 kg. La suite part de 16,1 kg. » Aucun invariant de plus (I41 et I26 couvrent). Reste à faire (PR C) : la charge ajustée devient une charge RÉELLE de la machine à sa deuxième répétition ; aujourd'hui, une charge déjà notée est déjà lue comme voisine (§10.2, rang 2). Test : `tests/unit/v2-ajustement-marche.test.js`.

#### 9.14 ter « À fond » pendant la séance — décidé le 11/10/2026 (68B)

> **Une série à fond est tenue, mais sans marge : la charge ne monte pas sur sa foi, et la série suivante à la même
> charge en fera sûrement une de moins.**

Une série de travail est « à fond » quand elle porte un RPE de 10 ou le ressenti « reste 0 » (§17.3 ; un RPE de 9,5 ne
l'est pas). Ces règles sont des étapes de la réaction, avec ses silences (§9.14, §9.14 bis).

- **La suivante, une rep de moins.** Après une série à fond à la charge C faite avec r reps, la ligne suivante, si elle
  n'est pas validée, n'est pas une ligne du coach ni d'élan, et est à la même charge C, vise **r − 1 reps quand sa
  visée était plus haute** (jamais moins d'une rep, jamais plus que sa visée) ; seule la ligne suivante change. Son
  pari est une révision (source `a_fond`, `valeur_predite` = r − 1). La phrase : « 79 kg × 12, sans marge : la suite vise
  11. » *(20/11/2026 ; avant : « à fond : », puis « la suivante » ; une phrase partout, décision d'Aurélien)* *(Sur toute la base, après une série à fond suivie d'une série à la même charge : −1,4 rep en moyenne, 14 cas.)*
- **Pas d'élan.** Plus lourd que sa ligne, à fond : la suite reste au plan, même si la série tient. « 84 kg × 12 à fond :
  la suite reste à 79 kg × 12. » (sous la fourchette, sans réserve non plus : « 84 kg × 9 : pas encore. … », §9.14 bis).
- **La proposition prise, à fond.** Les lignes suivantes reviennent à la charge de travail, comme « pas encore », mais
  la phrase dit le fait : « 81,3 kg × 12 à fond : la suite revient à 79 kg × 12. » Le pari de la série est tenu (reps
  faites, §9.11) ; le constat la compte comme une montée tenue du jour (I10).
- **Ni proposition, ni « ton test arrive avec de la marge »** après une série à fond, même à 3 reps de marge.
- **Exception : à garde affichée 0 (19/11/2026, PR #716).** Quand la réserve AFFICHÉE de la ligne est 0 (`Moteur.reserveAffichee`, réglage Franc en
  Hypertrophie, Volume, Séries longues, hors plancher des protégés et de la reprise longue ; exercice à charge × reps et palier > 0, prédicat unique
  `Moteur.effortViseEligible(palier, mesure)` lu par `planDesLignes` et par le plan), « à fond » EST la cible : une série plus lourde que sa ligne, à fond
  et à au moins le bas de la zone, garde la charge (`gardeAffichee: 0` dans `reactionPour`) ; sous le bas de la zone le retour à la ligne reste. La phrase
  dit le fait en tête : « 72 kg × 8, pile au bas de ta fourchette : je garde 72 kg. Note ce qu'il t'en restait, ça pèse sur la séance suivante. »
  Écart connu, assumé : la séance suivante lit encore « à fond = r − 1 » (`Palier.cranDeSerie`) ; un chantier à part, avec rejeu, le traiterait.
  Hors scope : la ligne d'élan qui ne baisse pas après un 2e échec (retirer l'exclusion `elan` casse I43/I44 ; refonte à part).
  **Delta 19/11/2026 — « Une seule garde » (I232).** La garde lue est celle des LIGNES de travail (`Plan.gardeDeLigne`, rôle `ligne`, exposée sur
  `x.gardeDeLigne`), jamais celle de la visée (`x.reserveAffichee`, au rôle de la dernière ligne, parfois un test). « À fond sur la cible » est UN
  prédicat, `Moteur.aFondSurLaCible({ gardeAffichee, reserve, reps, bas })` = garde 0 ET réserve 0 ET reps ≥ bas, lu par `reactionPour` et par
  `rateSousLaZone` (la réaction au raté, la porte du cran, le niveau 2, I137) : voir §9.39. Non traité ici : la règle « la suivante, une rep de
  moins » (`a_fond_suite`, ci-dessous) lit encore `cranDeSerie` à garde 0.
- **« La suite »** dans une phrase se lit sur les lignes après cette règle : « 81,3 kg × 10 à fond : la suite reste à
  81,3 kg × 9. » quand la ligne suivante, un test à 81,3, vient de passer à 9.
- La dernière série de l'exercice : rien à dire.
- **I44** *(réécrit le 20/11/2026)* : une ligne de source `a_fond` suit la DERNIÈRE série validée avant elle (à fond, à sa charge, ses reps moins
  une) ou, à garde 0, la plus basse borne des séries à fond à sa charge (`max(bas, r − 1)`, CONTRA-723 B2).
- **Delta du 20/11/2026 — « à fond » à garde 0, étape 1 (Lot F, TT-AFOND-G0 corrigé par CONTRA-AFOND-G0 ; décision d'Aurélien : garde 0 seule, la
  garde ≥ 1 ne change pas).** À garde 0 des lignes (`contexte.gardeAffichee === 0`, `Plan.gardeDeLigne`), une série à fond **à la charge de sa ligne**
  (`plan[k].charge`, jamais une série plus lourde : élan, proposition prise, B09 gardent la règle d'avant) :
  - **r − 1 ≥ bas** : TOUTES les lignes suivantes à cette charge (non figées, ni coach ni élan ; test garde son rôle et sa marque ; « Au max » retiré le 20/11/2026, §9.30)
    qui visent plus visent **r − 1** ; une voix, la réaction au raté se tait (le bâillon) ;
  - **r = bas** : elles visent **bas** (jamais r + 1 : la non-monotonie de la table D est fermée) et la parole est **cédée** à la réaction au raté (D, ses
    leviers « +1 min », « Dégressive ») ; `poserSurLaLigne` ne relève jamais une visée ;
  - **sous le bas** *(corrigé le 20/11/2026, CONTRA-723 B2)* : les lignes à cette charge qui visent plus visent **bas** (jamais sous la zone, jamais un
    retour silencieux à la visée), la parole est cédée (L : « On passe à 62,5 kg… » : vrai devant 70 × 8, la charge ne baisse que
    sur un geste) ;
  - **réaction au raté muette** (débutant/calage, entretien, décharge, semaine de mesure, première fois, douleur, figure, propositions ignorées) : le message
    cédé garde la parole (`message.cede`, tranché par le plan : `x.message` s'efface seulement si `x.rate` parle ; I9 l'admet) : « 70 kg × 7, sans
    marge : la suite vise 8. » ;
  - **la monotonie (I243)** : la borne est la plus basse des séries à fond de la séance à cette charge, `max(bas, r − 1)` (r − 1 dans la zone, bas au
    bas de la zone ou dessous), relue à chaque série, lignes figées par les paris comprises ; aucune ligne non validée à cette charge ne la dépasse,
    quelle que soit la voix ;
  - **après un 0 rep** *(CONTRA-723 B1)* : la réaction au zéro parle seule (une voix, aucun message « à fond »), mais les bornes déjà posées par les
    séries à fond d'avant tiennent (`appliquerBornesAFond`, appliquée avant le retour de `reactionPour` sur un zéro) : 70 × 9 à fond puis 70 × 0, ou
    puis 75 × 0, laissent la suite à 70 × 8, jamais 70 × 10 ;
  - le pari `a_fond` d'une ligne propagée lit pour déclencheur la dernière série validée avant elle (`pariAFond`) ;
  - **la phrase** (VOIX-DU-COACH-V1 : la réserve 0 se dit « sans marge » ; décision d'Aurélien du 20/11/2026 : une seule phrase, partout) :
    « 70 kg × 9, sans marge : la suite vise 8. », qu'une ligne ou plusieurs changent, à garde 0 comme à garde ≥ 1 (« 79 kg × 12, sans marge : la suite
    vise 11. ») ; sans ligne qui change, le fait seul : « 70 kg × 7, sans marge. ».
  Écarts notés : « à fond » des phrases `pas_encore` (« la suite revient ») et `elan` reste (dette, CONTRA-723 N2) ; avec le plancher de réserve par barre
  (§9.26 ter, I241), les barres en « Me pousser » ne sont plus à garde 0 : la propagation ne vaut qu'aux machines, haltères et isolations (CONTRA-723 N1) ;
  étape 2 (garde ≥ 1, « la suite vise r − 1 − g » ou L) après la mesure Claude.ai (perte de reps par repos et par série). Interaction avec #721 (« une seule
  voix après un zéro ») : son `apresUnZero` appelait `reactionPour` sans les séries faites, et B1 revenait (rejoué le 20/11/2026 : I243 ×2 et ×3) ; le plan
  passe désormais `faites` avec `contexte.apresUnZero: true`, qui entre dans la condition du retour sur un zéro de `reactionPour` (bornes, aucun message).

---

### 9.15 Les chauffes et les dégressives — décidé les 26 et 29/09/2026 (chantier 49)

> **La routine (ou l'utilisateur) décide combien de chauffes et de dégressives ; le coach en calcule la charge, à partir de la charge de travail du jour. Les reps des chauffes sont celles de la routine ; les reps de la dégressive sont celles du coach.** C'est la règle de toute la séance (§9.13 : la routine décide de la structure, le moteur de la charge et des reps), appliquée sans exception : les reps d'une chauffe sont de la préparation, choisies avec Aurélien (10-6-3-1), donc de la structure ; les reps d'une dégressive sont un objectif, qui se déduit des reps du jour, donc de la consigne (précisé le 02/10/2026 : une même ligne disait « Vise 4 à 6 » en gris et portait les reps de la routine — deux voix).

> **Delta du 20/11/2026 — UNE SEULE MONTÉE (décision d'Aurélien ; TT6 « le coach choisit les chauffes » corrigé par son contradicteur à froid, TT5 et le sien pour « peu de temps » et le poids du corps ; I244 à I250).** *Remplace la table de §9.15.1, les marches réduites, la chauffe ajoutée de §9.15.5 et les paliers de §9.41 règle 2 : elles se ramènent à une fonction, `Moteur.monteeDeChauffe`, que lisent les lignes de la routine, les lignes posées par le coach (« Ajouter », l'ajout automatique, un programme du coach), la proposition, « + Chauffe » sans ligne et « peu de temps ». Aucune autre table de chauffes n'existe.*
>
> 1. **Qui fixe le nombre.** La personne, quand sa routine porte des lignes d'échauffement (*nombre fixé*) : ce nombre est gardé, il l'emporte sur « muscle déjà sollicité » et sur le seuil de 60 % ; seul « peu de temps » le réduit : les chauffes gardées viennent en tête, avec les reps de la règle (squat 135 à 4 lignes → 70 × 6 · 120 × 1, militaire 57,5 à 2 lignes → 40 × 3), et les lignes laissées vides APRÈS elles, avec « Tu as peu de temps : deux chauffes. » (CONTRA-725 D9 : avant, deux lignes vides en tête et les reps des lignes du bas, 70 × 3). Le coach, quand il a construit le programme (`routine_exercises.chauffes_du_coach`, §9.41 delta) ou qu'il propose (*le coach choisit*).
> 2. **La dernière marche D.** Nombre fixé : 88 % de la référence. Le coach choisit : selon la bande des reps visées de la 1re ligne de travail (`Modele.bandeDeReps` ; la visée de la ligne, sinon les reps tapées, sinon celles de la routine) — **88 % à 5 reps ou moins, 80 % de 6 à 8, 75 % à 9 et plus** (bande inconnue : 88 %). Les sources de ces parts : 88 % la table d'avant et la pratique (Hevy, StrengthLog, 90 % × 1 « en option ») ; 80 % Ribeiro 2020 (PMID 32971729 : 6 reps à 80 % de la charge de travail avant 3 × 6) ; 75 % un choix de pratique (StrengthLog, Hevy), qu'Enes 2025 permet sans le demander. Puis un pas plus bas tant qu'elle dépasse **90 %** de la référence ou n'est pas un pas sous elle.
> 3. **L'arrondi, écrit.** Au plus proche du pas, l'égalité vers le bas. Le pas : nombre fixé, celui d'avant (la dizaine dès 100 kg à la barre, 5 kg en dessous, jamais sous le pas des disques ; le cran ailleurs) — **les montées des routines ne bougent pas** : squat 135 → 20 · 70 · 90 · 120, couché 140 → 20 · 70 · 100 · 120, militaire 57,5 → 20 × 10 · 50 × 2 ; le coach choisit : les marches au même pas (squat 135 → 20 · 70 · 90 · 120, couché 140 → 20 · 70 · 100 · 120, la table de TT6) et **seule la dernière**, à la barre, descend sous le plafond de **5 kg en 5 kg**, jamais d'une dizaine (CONTRA-TT6 §2 : la dizaine écrasait la zone, squat 110 Lourd tombait à 90 ; il donne 95). *CONTRA-725 D1 : le pas de 5 kg sur toutes les marches donnait 20 · 65 · 95 · 120, hors de la table validée.* Salle déclarée : ses charges, sous la référence.
> 4. **La barre vide** est une MARQUE (`barre: true`), jamais reconnue à sa charge ; elle pèse la barre de la salle (`Moteur.barreDeLaSalle`, branchée par l'app : `brancherBarreDeLaSalle`, 20 kg sans réglage). Barre libre (jamais au sol), premier exercice du muscle, référence au moins un pas au-dessus d'elle, jamais en « peu de temps ». Nombre fixé : seulement à 4 lignes et plus (2 sous 70 kg) — elle tombe la première quand la routine en a moins.
> 5. **Le nombre k de marches chargées.** Fixé : les lignes moins la barre vide. Coach : **⌈(D − barre) / 40 kg⌉**, au moins 1 (hors barre la barre vaut 0) ; sans barre vide, une marche seule au-dessus de 70 % en devient deux (I248) ; muscle déjà sollicité : deux marches (60 %, D) sur une barre de 70 kg et plus, rien ailleurs ; **six lignes au plus**, barre vide comprise.
> 6. **Les marches (l'interpolation, écrite).** k = 1 : D après la barre vide ; sans elle, une marche à froid à 70 % au plus, arrondie vers le bas. k = 2 : 50 % (60 % après un exercice du même muscle), D. k = 3 : 50 %, 70 %, D quand 70 % reste au moins 10 points sous D ; sinon 50 %, le milieu de 50 % et de D, D (jamais deux marches égales, CONTRA-TT6 §1). k ≥ 4 : régulières de 33 % à D. Chaque marche au moins la barre, strictement au-dessus de la précédente ; une marche qui ne se distingue plus devient « Trop léger pour une chauffe de plus. », **rangée après les charges** (jamais une ligne vide entre deux charges, CONTRA-TT5 E3).
> 7. **Les reps** ne viennent du coach que si la ligne n'en porte pas (les reps de la routine sont la structure) : barre vide × 10 ; sous 55 % × 6 ; jusqu'à 75 % × 3 ; jusqu'à 85 % × 2 ; au-delà × 1.
> 8. **La phrase** dit l'unité et les reps de chaque chauffe : « Chauffes calées sur 135 kg : 20 kg × 10 · 70 kg × 6 · 90 kg × 3 · 120 kg × 1. » ; le Pourquoi d'une proposition dit la VRAIE part de la dernière (charge affichée ÷ référence) : « Tes séries visent 4 reps : la dernière chauffe est à 120 kg, 89 % de 135 kg. »
>
> *Ce qui change pour une routine à nombre fixé* : deux lignes sur une barre de 70 kg et plus passent de 60 % · 88 % à 50 % · 88 % (la même fonction que « peu de temps », CONTRA-TT5 C7) ; une ligne seule, de 60 % à 70 % au plus (« une marche seule à froid ») ; plus de quatre lignes : chacune sa marche au lieu de lignes vides ; une dernière au-dessus de 90 % descend d'un pas (soulevé 155 au sol : 140 → 130). *Ce qui ne change pas* : la référence (I184), une chauffe faite figée (§9.15.7, I186), « Annuler » (I190), le silence (I128, I130), Entretenir (I13), l'aide (I30).

**La charge de référence** *(amendée le 15/11/2026, chantier « les chauffes se calent sur la charge que tu tapes », I184)* est **la première charge saisie de la première ligne de travail de l'exercice** ; à défaut, la charge de la consigne figée de la séance (la ligne, pas le test) ; à défaut, rien (pas de montée, la ligne reste vide). *Avant, la consigne figée était la seule source : une charge tapée par la personne ne changeait aucune chauffe.* C'est « la séance en cours fait foi » appliquée aux chauffes : le plan et l'historique ne servent plus que de repli quand rien n'est saisi. Elle vaut pour **tout exercice, coaché ou non** ; une seule fonction la décide, `Moteur.referenceDesChauffes` (§9.41, règle 8). **Une chauffe faite reste figée** : si la première charge change après elle, les lignes non faites qui suivent se recalent par la règle de §9.15.7 (au-dessus de la plus lourde chauffe faite, 90 % au plus), sans aucun code propre. Si le coach fait monter une série en cours de séance, cela ne change aucune chauffe : la phrase d'avant visait la montée du COACH, elle ne vaut pas pour la saisie de la personne. Toutes les charges sont arrondies au cran existant (incrément de l'équipement, §10), jamais sous la barre vide, jamais au niveau de la charge de travail ou au-dessus.

#### 9.15.1 La règle des chauffes

**Le nombre de chauffes et leurs reps dépendent de la situation de l'exercice dans la séance ; leurs charges, de la charge de référence.** Validé par Aurélien le 29/09/2026 (sa montée, confrontée à la littérature et à la pratique des coachs) :

| Situation | Chauffes (charge · reps) |
|---|---|
| **Barre, 70 kg et plus, premier exercice sur ses muscles primaires** | barre vide × 10 · ~50 % × 6 · ~70 % × 3 · ~88 % × 1 |
| **Soulevé de terre et variantes au sol** (pas de barre vide) | ~50 % × 5 · ~70 % × 3 · ~88 % × 1 |
| **Barre, moins de 70 kg**, premier exercice sur ses muscles | barre vide × 10 · ~88 % × 2 |
| **Exercice dont les muscles primaires sont déjà sollicités** dans la séance, à la barre dès 70 kg | ~60 % × 5 · ~88 % × 2 |
| **Machine, poulie ou haltères, premier exercice sur ses muscles primaires** | ~60 % × 8 |
| **Isolation ou machine sur des muscles déjà sollicités** | aucune |

**Arrondi** : à la dizaine sur une barre dont la charge de référence atteint 100 kg ; à 5 kg en dessous ; au cran existant sur les machines et les haltères ; à égalité, vers le bas. Jamais sous la barre vide, toujours au moins un cran sous la charge de référence. **Repos** : environ 1 minute entre deux chauffes, 2 minutes avant la première série de travail (le minuteur de la séance l'applique).

**Exemples** (29/09) : couché ou squat à 125 kg → **20 × 10 · 60 × 6 · 90 × 3 · 110 × 1** ; soulevé à 155 kg → **80 × 5 · 110 × 3 · 140 × 1** ; militaire à 57,5 kg → **20 × 10 · 50 × 2** ; squat avec pause à 100 kg après le soulevé → **60 × 5 · 90 × 2**.

**Les chauffes de la routine** : quand l'exercice a des lignes de chauffe (routine ou saisie) **et qu'il n'est pas en Entretenir** (profil ou exercice : les lignes restent telles que la routine les donne, I13 ; précisé le 07/10/2026), **le coach remplit leurs charges d'office** selon la ligne de la table qui correspond (les reps restent celles de la routine). **Si la routine prévoit moins de lignes que la table**, le coach garde les marches les plus utiles : **une ligne → ~60 %** ; **deux → ~60 % puis ~88 %** ; **trois → ~50 %, ~70 % puis ~88 %** (la barre vide est la première marche à tomber). **Si elle en prévoit plus**, les lignes en trop ne sont pas remplies, et la feuille « Pourquoi » le dit. L'utilisateur peut taper une autre charge : sa saisie fait foi.

#### 9.15.2 Pas de chauffe prévue : le coach propose — *PÉRIMÉ depuis 237 (04/11/2026), à lire en §9.41*

> **Barré le 15/11/2026.** Le seuil « 60 kg à la barre, 80 kg ailleurs », la table fixe et les « trois Non merci » ci-dessous sont remplacés par §9.41 (raisons `muscle` / `zone` / `forme`, paliers de `propositionDeChauffes`, deux « Non merci » = silence de 4 semaines). Le texte d'origine est gardé pour l'histoire ; **il ne décide plus rien**.

~~Quand l'exercice n'a **aucune** ligne de chauffe, que la table en prévoit, **et que la charge de référence atteint 60 kg à la barre ou 80 kg sur un autre matériel** (en dessous, une chauffe spécifique n'apporte presque rien : l'échauffement général de la séance suffit, précisé le 30/09/2026), **le coach propose** la montée de la table dans une ligne à accepter, jamais des séries insérées d'office (ajouter des séries, c'est la structure, qui appartient à l'utilisateur). **Ajouter** insère les lignes au-dessus des séries de travail, typées échauffement ; **Non merci** retire la proposition pour la séance. **Après trois « Non merci » d'affilée sur un exercice, le coach n'en propose plus** sur celui-ci (§14.3).~~

#### 9.15.3 Les dégressives

> **Delta 02/12/2026, décisions d'Aurélien (102 et 123) — LA DÉGRESSIVE À LA BARRE ET LA RÉSERVE (I292, grilles modulables Q1).** Une seule fonction décide ce que demande une ligne dégressive, `Moteur.regleDeLaDegressive` (lue par `chauffesEtDegressive`, recalculée par `Plan.verifierDegressiveDeLaBarre`) ; la case la plus prudente gagne (vide > N en réserve > jusqu'au bout). **« La barre »** est `plancherDeBarre(cleDePlancherDe(catalogue, slug)) !== null` (le roumain et les jambes tendues y sont, déc. 93) — plus `estBarreLourde`, que cette règle ne lit plus.
> - **Barre, par défaut** : le coach ne remplit AUCUNE ligne dégressive (la première, la seconde, la troisième) ; la ligne reste, avec UNE phrase, `Moteur.PHRASE_PAS_DE_DEGRESSIVE_A_LA_BARRE` (« Pas de dégressive à la barre : fais-la à la presse, ou fais-en une série normale. »), et ses deux gestes (« En faire une série normale », « La retirer »). « À la barre lourde, une seule baisse. » n'est plus dit que sous une première ligne REMPLIE (« Me pousser »).
> - **« Me pousser » (`franc`)** : la barre est remplie, « N en réserve », N = le plancher de la barre (`PRUDENCE.plancherDeBarre` : 1, et 2 au soulevé). Jamais pour une personne protégée, en « Me ménager » ni sur un exercice à ménager : la barre y reste vide (« Me pousser » n'assouplit jamais une garde de profil).
> - **Personne protégée (65 ans et plus connus, débutant, Forme), « Me ménager » (`menager`, I291) ou exercice à ménager (le prédicat d'I282 : la zone du profil, choisie ou non, ou `fondement.menagee`)** : aucune dégressive PROPOSÉE (`degressivePossible` lit `protegee` et `zoneMenagee` ; l'exercice à ménager par le seul fondement de la consigne n'y est pas lu, la consigne n'y étant pas) ; une ligne de la routine dit « N en réserve », N = 2 (`RESERVE_PLANCHER`). Ailleurs : « jusqu'au bout ».
> - **Les mots** : « jusqu'à l'échec » n'est plus dit nulle part dans la dégressive (VOIX : « Jusqu'à l'échec » est interdit sous une ligne) ; la fin de phrase est `Moteur.finDeDegressive` (« jusqu'au bout » ou « N en réserve », le N cité comme constante). « Jusqu'au bout » reste la VISÉE d'une réserve de 0 (lexique C3 : permis après « sans repos, »).
> - **T2 / I144 amendé** : une ligne que le coach ne remplit pas (barre, « Trop léger… », « Pas de charge… ») **n'annonce rien** sur la série d'avant (plus de « puis baisse la charge et continue ») ; I144 refuse l'annonce d'une charge nulle. Quand une réserve est demandée, l'annonce la dit : « Dernière série : 10 reps, puis baisse à 10 kg, 2 en réserve. » ; sinon « …, puis baisse à 10 kg et continue. ».
> - **Le « Pourquoi »** (`DETAIL_DEGRESSIVE`, lu par DEUX cartes : l'escalier, le plafond) cite ce que la source a mesuré : « (Sødal et al. 2023, des 19-27 ans, à l'échec, sur machine) ». La carte ne vient que là où « jusqu'au bout » se dit, donc aucune variante « en réserve » : aucun écran n'affiche de « Pourquoi ? » sur la ligne elle-même. Refalo 2024 (1 ou 2 en réserve, presque autant) reste au registre des sources.
> - **Hors périmètre, noté** : la série « À l'échec » posée par la routine est un type CHOISI par la personne (`rendu.js`, « Tes reps comptent, sans marge ») : le coach ne la remplit pas et rien ne change (CONTRADICTEUR-GRILLES §31, diagnostic seulement). Le good morning, le rowing barre et le hip thrust barre n'ont pas de plancher : « jusqu'au bout » (déc. 93, une clé par décision).

> **Hors barre : la charge disponible la plus proche de la baisse visée — 05/11/2026 (245, C2, invariant I132).** Remplace « au cran inférieur ». La dégressive est la charge que le matériel fait (la salle déclarée, ou les multiples du cran) la plus proche de la cible (−22,5 % à la première baisse, −20 % à la seconde), **dans la fenêtre de la barre (−15 % à −30 % de la dernière série), vers le bas à égalité, toujours strictement sous la dernière série**. Rien dans la fenêtre : « Trop léger pour une dégressive. » (une baisse de 50 % sur une paire de 4 kg n'est plus une dégressive). Une seule fonction de choix (`degressiveLaPlusProche`) pour la salle déclarée et le cran générique ; la barre garde `disquesAEnlever`. 2 × 10 = 20 → 16 (et non 14, −30 %) ; 2 × 32 = 64 → 48 ; poulie au cran de 5 : 50 → 40 ; seconde baisse 16 → 12.

Quand l'exercice a une ligne **dégressive** (routine ou saisie) **et qu'il n'est pas en Entretenir** (profil ou exercice : la ligne reste vide, I13 ; précisé le 07/10/2026, #382), **le coach en remplit la charge** : **la charge de la dernière série de travail du jour moins 20 à 25 %** (au milieu, 22,5 %, arrondi au cran inférieur existant), et affiche **« jusqu'à l'échec »**, en indiquant environ la moitié des reps de la série de travail (par exemple 6-8 après 15). **Les reps pré-remplies de la ligne sont le milieu de cette fourchette** (7 pour « Vise 6 à 8 ») — jamais les reps de la routine ni celles de la fois d'avant : la phrase et la ligne disent le même chiffre (§20 bis). **Pas de repos** : le minuteur ne démarre pas entre la dernière série de travail et la dégressive, et le coach dit « sans repos ». **À la barre** (révisé le 14/10/2026, prompt 94 — remplace « Pas de dégressive à la barre ») : sur un mouvement polyarticulaire lourd (squat, couché, soulevé de terre, militaire et leurs variantes à la barre — les quatre barres et leurs frères à la barre, `mouvement` au catalogue, la définition de la barre lourde du générateur), **le coach ne propose jamais de dégressive de lui-même** ; en revanche, **si la routine ou l'utilisateur en a mis une, il la remplit comme hors barre**, arrondie au cran de la barre (les disques), et la phrase dit quoi enlever : « Enlève 2 × 10 kg : 120 kg. » *Précisé le 15/10/2026 (Claude.ai)* : la baisse reste −22,5 % (doctrine), mais à la barre la charge enlevée de **chaque** côté est **un seul disque standard** (25, 20, 15, 10, 5, 2,5, 1,25 kg), le plus proche de −22,5 % sans descendre sous −30 % ni rester au-dessus de −15 % ; si aucun disque seul ne tombe dans cette fenêtre, la plus petite combinaison de deux disques. La phrase devient « Enlève 15 kg de chaque côté : 110 kg. » (squat 140) ; curl EZ à 20 kg : « Enlève 2,5 kg de chaque côté : 15 kg. » Une isolation à la barre (curl EZ, barre au front…) : le coach la remplit, avec la même phrase. **Une ligne dégressive que le coach ne peut pas remplir ne reste plus vide en silence** : la phrase dit pourquoi (« Pas de charge de travail pour caler la dégressive. », « Trop léger pour une dégressive. »), et deux gestes proposent « En faire une série normale » ou « La retirer ». **Une seule baisse** : le coach ne remplit que la première ligne dégressive qui suit la dernière série de travail. **À la barre fixe d'une salle déclarée** (§10 bis, 108) : la barre déclarée au cran inférieur, « Prends la barre de 20 kg. » au lieu de « Enlève … de chaque côté ».

**La dégressive proposée par le coach — décidé le 16/10/2026** : le coach peut proposer de lui-même une dégressive, comme une marche de l'escalier, après la série de plus — sur une isolation seulement, hors sèche, jamais sur une barre lourde. La règle vit au §14.8 (« La dégressive proposée ») ; acceptée, elle ajoute une ligne dégressive que ce paragraphe remplit. La dégressive proposée reste **à une baisse**. *(Remplace le « Plus tard » du 29/09, précisé le 14/10/2026, 94.)*

**Deux baisses au plus — décision d'Aurélien du 23/10/2026 (151)** : « dégressive plusieurs baisses : garder » (remplace « Les plusieurs baisses (2 à 3) évoquées le 29/09 sont écartées : une seule baisse »). La routine ou l'utilisateur pose jusqu'à **deux** lignes dégressives après la dernière série de travail ; le coach remplit la seconde, il n'en ajoute jamais. *La seconde baisse* : **−20 % de la charge de la première** (faite, ou à faire : la charge de sa ligne), au cran inférieur que la salle fait (la même mécanique que la première : cran, haltères, barre fixe déclarée, disques à la barre), « **Vise 4 à 6** » (5 pré-remplies, le milieu, §20 bis), sans repos, jusqu'à l'échec ; phrase « Deuxième baisse : 17,5 kg, sans repos, jusqu'à l'échec. Vise 4 à 6. », rangée « D2 » (« 2ᵉ baisse »). *La chaîne s'arrête* si la première baisse est **validée à moins de 4 reps** : « 3 reps à la première baisse : on s'arrête là. » (le nombre réel) et les deux gestes. *À la barre lourde* (les quatre barres et leurs frères à la barre) : **une seule baisse** — « À la barre lourde, une seule baisse. » et les deux gestes. *Une troisième ligne* (ou au-delà) : « Deux baisses au plus : une troisième fatigue sans rien ajouter. » et les deux gestes — **jamais vide en silence**. Comme la première : aucune couverture, aucun pari, rien en Entretenir ni en Édition (I13), rien sous la cible (« Trop léger pour une dégressive. »), le minuteur ne démarre ni après la dernière série de travail ni après la première baisse. Recherche : `RECHERCHE-DEGRESSIVE-2026-10-23` (aucune étude ne montre plus de muscle avec plusieurs baisses : du temps gagné, pas plus de croissance ; les coachs en enchaînent 2 à 4).

#### 9.15.4 Ce qui ne change pas

**Une chauffe et une dégressive ne comptent jamais pour le coach** : ni couverture (§9.13), ni pari, ni réaction, ni stagnation. **Invariants** : **I16** les chauffes d'un exercice ont des charges croissantes et des reps décroissantes, toutes sous la charge de référence ; **I17** (réécrit le 14/10/2026, 94) une dégressive a une charge sous la dernière série de travail ; elle remplit toujours une ligne dégressive posée par la routine ou l'utilisateur — le coach n'en pose jamais, à la barre lourde comme ailleurs (la dégressive proposée du §14.8 se pose par le geste de l'utilisateur, « Ajouter une dégressive », 16/10/2026) ; à la barre, sa phrase dit quoi enlever (« Enlève 2 × … ») ; une ligne qu'il ne remplit pas a sa phrase et ses deux gestes. **I17 étendu (151, 23/10/2026)** : une seconde baisse a une charge strictement sous la première ; jamais remplie à la barre lourde, ni après une première validée sous 4 reps ; une troisième ligne dégressive n'a jamais de charge du coach (et sa phrase est dite). **I16** vaut aussi pour les chauffes de §9.15.5 : une chauffe de la routine n'est jamais vide en silence (en trop au-delà des marches, ou « Trop léger pour une chauffe de plus. »).

**Mesure et confrontation.** *Chauffes* (cinq historiques, 6 518 séance-exercices) : notées à la barre dès 80 kg, premier exercice sur ses muscles, 59 fois sur 100 ; rampes notées sur barre lourde 50 → 73 % (deux chauffes), 43 → 67 → 83 % (trois), 20 → 53 → 75 → 88 % (quatre). La littérature trouve le meilleur effet quand la dernière chauffe atteint environ 80 % de la charge de travail (Ribeiro et al. 2020 : au squat, 80 % ; au couché, 40 puis 80 %) ; une ou deux chauffes à 40-60 % seules apportent peu ; les coachs montent en 3 ou 4 marches, reps décroissantes. *Dégressives* (Aurélien, 182 dégressives sur 31 exercices) : baisse médiane 38 %, 10 reps en médiane — plutôt une série plus légère de plus ; les méta-analyses (Sødal et al. 2023 ; 2026) trouvent la même hypertrophie et la même force qu'en séries classiques, en deux à trois fois moins de temps, avec des baisses de 20 à 25 %, sans repos, jusqu'à l'échec ; les coachs la placent sur la dernière série, sur machine ou poulie. **La science et la pratique des coachs passent avant l'habitude** (décidé par Aurélien le 29/09, qui remplace « l'habitude d'abord » du 26/09).

#### 9.15.5 La chauffe ajoutée par l'utilisateur — décidé le 14/10/2026

« La routine ou l'utilisateur décide combien de chauffes ; le coach en calcule toujours la charge. » Quand l'exercice porte des lignes de chauffe que la table du §9.15.1 ne prévoit pas (isolation, muscles déjà sollicités, charge sous les seuils du §9.15.2), le coach les remplit quand même, selon leur nombre : 1 chauffe → ~60 % × 8 ; 2 chauffes → ~50 % × 8 puis ~75 % × 4 ; 3 chauffes ou plus → la rampe de la ligne « barre, 70 kg et plus » du §9.15.1 (en reprenant les dernières marches si elles sont moins de 4). Les reps viennent de la routine quand elle en porte, sinon de ces valeurs. Les arrondis, I16 et « jamais sous la barre vide, toujours au moins un cran sous la charge de référence » restent ceux du §9.15.1. Quand la charge de référence est trop basse pour placer une marche distincte, la ligne en trop reste vide, avec la phrase « Trop léger pour une chauffe de plus. ». Entretenir (I13) : inchangé.

*Précisions d'implémentation (94)* : « que la table ne prévoit pas » = la situation « aucune » du §9.15.1 ; une routine qui prévoit plus de lignes qu'une table non vide garde la règle du §9.15.1 (les lignes en trop ne sont pas remplies, la feuille « Pourquoi » le dit). Hors barre, la marche « barre vide » de la rampe devient ~30 % × 10. Au-delà de quatre lignes, les suivantes restent vides, comme au §9.15.1.

*Delta du 20/11/2026 (I247) — « + CHAUFFE » S'APPROCHE.* Sur un exercice qui a déjà ses lignes de chauffe (faites ou non), « + Chauffe » ajoute **UNE** ligne juste avant la 1re série de travail ; le geste `chauffe_plus` (`{ slug, serie }`) la nomme, et elle est **hors de la montée** (I244) : aucune autre ligne ne bouge. Sa charge est le **milieu du dernier saut** — de la chauffe d'avant (faite, sinon prévue) à la référence —, arrondi **vers le bas** au pas fin (5 kg dès 100 kg à la barre, sinon 2,5 kg, jamais sous le pas des disques ; le cran ailleurs ; la salle déclarée : sa charge du dessous), plafonné à **95 %** de la référence pour une visée de **3 à 5 reps**, hors population protégée (I160) et hors reprise longue (I206), à 90 % sinon (CONTRA-TT6 §5 : à 1-2 reps, 95 % serait une vraie série lourde). Phrase : « Chauffe ajoutée : 125 kg × 1, entre 120 et 135 kg. » (jamais « une de plus », réservé au verbe de §9.47) ; sans place, « Trop proche de ta charge de travail pour une chauffe de plus. ». Squat 135 après 20 · 70 · 90 · 120 : **125 × 1** (avant : « Trop proche ») ; une deuxième : « Trop proche ». Sans aucune ligne et rien de validé, I185 reste : « + Chauffe » pose la montée entière. *Si la question de fin de séance passe la routine à une ligne de plus, la séance suivante remplit cette ligne par la montée du nombre fixé, pas au milieu du dernier saut.*

#### 9.15.7 Une chauffe ajoutée après une chauffe faite — décidé le 07/11/2026 (265, I149)

*Validé par Aurélien le 07/11/2026 (maquette séance v4) ; relu par un contradicteur à froid, ses corrections 1 à 4 et 6 retenues, la 5 (écart minimal de ~8 % entre deux chauffes) écartée : aucune source, et la chauffe est demandée par la personne.* Une chauffe faite est figée. **Dès qu'une chauffe de l'exercice est faite, les lignes de chauffe non faites qui suivent la dernière chauffe faite (celles qu'on ajoute : « + Chauffe » les pose à la suite) montent au-dessus de la plus lourde des chauffes faites, jusqu'à 90 % de la charge de travail au plus** (`CHAUFFE_PLAFOND`, arrondi au cran **vers le bas**, toujours sous la charge de travail). Une ligne de la rampe du nombre de lignes déjà dans cet intervalle garde sa charge ; les suivantes se répartissent régulièrement dans l'intervalle, en crans distincts et croissants. **Plus de cran libre : la ligne reste sans charge, avec « Trop proche de ta charge de travail pour une chauffe de plus. »**, phrase dite même après une chauffe faite (49-U18 retire les autres), sans chiffre cité ; une ligne restée avant une chauffe faite (validée dans le désordre) garde la rampe, la montée se lisant dans l'ordre des lignes (I16) ; « Trop léger pour une chauffe de plus. » (§9.15.5) passe d'abord. Reps du coach : jamais plus que la dernière chauffe faite moins une (au moins 1) ; celles de la routine restent. La règle est une fonction pure des chauffes faites (dévalider rend la rampe). Exemples, squat à 100 kg : fait 50 × 8 et 80 × 3, une de plus → 90 × 1 ; fait 50 × 8 et 90 × 1, une de plus → vide et la phrase. Une seule fonction : `apresLesChauffesFaites`, dans `chauffesDe`. **I149** une chauffe laissée vide parce que trop proche porte sa phrase.

*Delta 15/11/2026 (chantier « les chauffes se calent sur la charge que tu tapes », I186).* La charge de travail de cette règle est la **référence unifiée** (§9.15, §9.41 règle 8) : la première charge saisie de la première ligne de travail, sinon la consigne. Une chauffe faite reste figée, quelle que soit la charge tapée ensuite ; les lignes suivantes se recalent sur la nouvelle référence par cette même fonction (exemple : 50 × 8 et 80 × 3 faites pour 100 kg, puis la personne tape 110 : une chauffe de plus → 90 × 1 ; tape 85 : vide et « Trop proche de ta charge de travail pour une chauffe de plus. »). **Aucun code neuf** : `apresLesChauffesFaites` lit déjà `e.reference`.

#### 9.15.6 La montée de chauffe comparée à la bonne pratique — écarté le 16/10/2026

« Le coach optimise ce qu'on fait, il ne nous encourage pas dans nos erreurs. »

**Plus tard** : Le coach comparera la montée habituelle de la personne (au moins 5 montées notées sur l'exercice) à la bonne pratique : charges croissantes, reps décroissantes, aucun saut de plus de ~25 % de la charge de référence entre deux marches, dernière chauffe vers 85-90 %. Conforme : il la reprend. Sinon : il propose la table et le dit en une phrase (« 60 → 140 : une marche à 110 × 2 entre les deux. »).

Écarté par Aurélien le 16/10/2026 : la chauffe actuelle lui convient sur le téléphone. Le critère « ~25 % » n'était écrit que dans ce “Plus tard” ; la table du §9.15.1 fait des sauts de 30 à 38 %, courants et sans risque avec peu de reps aux dernières marches. La règle en vigueur reste celle du §9.15.1 : la routine décide combien de chauffes, le coach en calcule la charge.

### 9.16 La phase — décidé le 30/09/2026 (chantier 49)

> **La phase est une entrée du plan unique, lue une fois et gelée pour la séance avec la consigne. Elle ne se définit qu'à un seul endroit (`QUESTIONNAIRE-COACH-V1` §3.2), et tout ce qui en dépend la lit là.**

**Les valeurs** : prise de masse, maintien ou recomposition, sèche (`profiles.phase` : `prise_de_masse`, `maintien`, `seche`). **Vide = maintien** (« je ne sais pas » ; le questionnaire et le Profil écrivent tous deux une phase vide pour cette réponse, précisé le 08/10/2026). `profiles.phase_depuis` date la dernière déclaration.

**Style et phase ne se recouvrent pas.** Le style (Prudent, Normal, Franc — « Me ménager, Normal, Me pousser ») règle **l'ampleur** des montées, rien d'autre. La phase règle **ce que le coach attend et quand il intervient**. Aucune règle ne lit l'un pour l'autre.

**Ce que la phase change** (vérifié contre la science, les coachs et les données le 30/09/2026) :

| | Prise de masse | Maintien ou recomposition | Sèche |
|---|---|---|---|
| Tests au haut de la zone, montées en séance | inchangés | inchangés | **inchangés** — la force progresse autant en déficit (Murphy et Koehler 2022) |
| Série de plus (escalier, §14) | permise | **permise** — à l'équilibre, rien ne freine la prise de muscle (Scarpelli et al. 2022 : +20 % de volume) | **non** — réglage prudent en sèche (décidé le 30/09/2026) ; l'étude de Murphy et Koehler traite du déficit énergétique, pas du volume : l'attribution est retirée (28/10/2026, audit C-F3) |
| Déclenchement du compteur de stagnation (§12) | 4 séances | 4 séances | **4 séances aussi** : le seuil ne s'adapte pas, les mots si (§12.8). Ce qui change, c'est la réponse : là où l'escalier isolé proposerait une série de plus, le coach **le dit et ne propose rien** — « 80 kg × 10 reste ta meilleure charge de travail depuis 4 séances. En sèche, je ne te propose rien de plus. » — puis passe à la marche suivante au déclenchement d'après |
| Fondement de chaque pari | **la phase gelée de la séance y est enregistrée** | | |

**Gelée pour la séance.** Changer de phase en pleine séance ne change rien à la séance en cours (ni la consigne, ni les paris suivants) : la nouvelle phase vaut à partir de la séance suivante, comme une correction de zone qui ne touche pas une série déjà validée. **Hors ligne**, la dernière phase connue s'applique.

**Ce qui était à venir (livré au chantier 49, noté le 04/11/2026)** : le compteur de stagnation (§12, qui ne lit la phase **que pour ses mots**) et l'escalier (§14, qui la lit pour sa première marche en zone muscle) lisent la phase ; ils sont câblés. Le texte d'origine disait : « d'ici là, la phase ne change **que le fondement des paris** ». **Le rappel de phase — câblé le 08/10/2026 (60-2b).** Quand une phase est déclarée (`profiles.phase` non vide) et que sa dernière confirmation — `phase_confirmee_le`, sinon `phase_depuis` — date de **42 jours ou plus**, un bandeau sur l'accueil de Saisie, hors séance ouverte et hors « Juste un carnet » : « Sèche depuis le 28 sept. » (la phase, puis la date de `phase_depuis` par le formateur `quand`) ; en gris, « Ta phase règle la série de plus et entre dans chaque pari du coach. » ; boutons « **C'est toujours ça** » (écrit `phase_confirmee_le = maintenant`) et « **Changer** » (ouvre la feuille de la phase du profil ; toute réponse y écrit aussi `phase_confirmee_le`). **Pas de question** (§20.2). Sans phase déclarée, pas de rappel : le maintien par défaut n'a rien à confirmer. Pourquoi 6 semaines : la plupart des phases durent de 8 à 16 semaines ; un rappel plus fréquent deviendrait du bruit.

**Invariant I18** : chaque pari posé porte dans son fondement la phase gelée de sa séance (`prise_de_masse`, `maintien` ou `seche`), la même pour tous les paris d'une séance.

**L'objectif, gelé comme la phase — décidé le 08/10/2026 (60-2b).** L'objectif du questionnaire (`profiles.objectif` : `force`, `muscle`, `les_deux`, `forme`, ou vide) est une entrée du plan, lue une fois et gelée pour la séance avec la phase. **Il ne change aucune consigne** : il entre dans le fondement de chaque pari, pour que les premières semaines puissent comparer la justesse du coach selon ce que la personne cherche.

**Invariant I40** : chaque pari posé porte dans son fondement l'objectif gelé de sa séance (une des quatre valeurs, ou `null` sans réponse), le même pour tous les paris d'une séance.

**Pourquoi maintenant** : c'est ce qui permettra de mesurer, pari par pari, si les montées tiennent moins en sèche **chez un pratiquant avancé** — les études portent surtout sur des moins avancés. Chaque séance de sèche sans phase enregistrée est une donnée perdue pour Apprendre.

### 9.17 Le poids du corps, l'aide et le lest — décidé le 03/10/2026 (chantier 50)

> **Le poids du corps est une charge qui ne bouge pas : il suit exactement la consigne des charges. Seule différence, quand le coach voudrait monter d'un cran et qu'il n'y en a pas : la carte du lest, ou l'étirement.**

**Portée.** Les exercices mesurés en reps sans charge (`mesure = reps` : tractions, dips, extension du dos, pompes, relevés…), lestés (`charge = ajoutee`) et assistés (`charge = assistance`). **Hors V1** : la durée et la distance (CADRAGE §2 ter), la variante plus dure (CADRAGE §2 quinquies). *L'élastique (« pas une charge ») en est sorti le 21/10/2026 : noté par son nom, il se lit par l'ordre de Ma salle (§10 ter).*

**Le poids du corps en reps.** La consigne est **celle des charges** (§9.1 à §9.16 : zone d'après l'habitude, niveau validé, progression, réaction, reprise, chute, compteur, escalier, phase), **la charge valant 0** (le poids du corps). En-tête : « Poids du corps × 8 ». **Un test sans cran** (test proposé, retest, retest d'un cran, sans charge au-dessus) devient :
- **la carte du lest**, si les **deux dernières séances** ont un niveau au moins égal au haut de la zone **et à 8 reps** (précisé le 21/10/2026, chantier B, maquette validée le 17/10 : au poids du corps, la marche au-dessus n'arrive qu'à partir de 8 reps, comme le recommandent les coachs ; un compte est passé au lest de lui-même à 8 tractions) et qu'elle n'a **pas de réponse** — une seule carte, posée **une fois**, sans point d'interrogation (§20.2) : « 8 reps sur toutes tes séries, deux séances de suite. » ; « Au haut de ta zone, un lest te fait continuer en force. Avec une ceinture ou un gilet, je te propose de commencer à 2,5 kg, en revenant à 6 reps. » ; boutons « **J'ai du lest** » / « **Pas de lest** » ; la réponse est datée au profil (`profiles.lest_reponse`, `lest_reponse_le`) ; on tient la ligne ;
- **l'étirement** sinon (« Pas de lest », une seule séance au haut, ou moins de 8 reps — en zone Lourd, à 5 tractions, le coach gratte des reps jusqu'à 8 avant la carte) : la ligne au niveau de la dernière séance + 1, **au-delà de la zone**, sans ligne haute (la règle des coachs quand on ne peut pas ajouter de poids : des reps).
Pas de chauffe ni de dégressive au poids du corps. Pas de repli ni de changement de schéma (pas de charge) : à ces marches, le silence. Pas de frère cité entre une charge et des reps.

*Delta du 20/11/2026 (décision d'Aurélien, TT5 et TT6 corrigés ; I249) — LES CHAUFFES AU POIDS DU CORPS ET AU LESTÉ.* « Pas de chauffe au poids du corps » et « le lest n'a ni chauffes ni dégressive » sont **remplacés pour les chauffes** (la dégressive reste exclue : 2,5 kg de lest moins 22,5 %, c'est « 0 kg »). **Au poids du corps** (tractions, dips) : une série du mouvement lui-même au **tiers des reps visées, arrondi au-dessus, entre 2 et 5** (visée 8 → 3 ; 5 → 2 ; 12 → 4 ; 2 ou moins : rien, la 1re série est déjà la chauffe) ; la visée de la 1re ligne de travail, sinon les reps tapées, sinon celles de la routine. Un choix de pratique (Bullbarfit : « 3 reps faciles (3-4 en réserve) » ; on n'en garde que la première étape), pas une donnée : 3 ou 4, aucune étude ne les départage. Jamais une négative ni une marche d'une autre échelle (I30, I131). **Pas de chauffe à part pour les pompes.** Phrase : « Chauffe : poids du corps × 3. » ; Pourquoi : « Le mouvement lui-même, avec de la marge. » **Au lesté** : cette série au poids du corps (lest 0), puis, **dès 20 kg de lest**, la moitié du lest (au cran de 2,5 kg, vers le bas) × 2, écrite « 15 kg de lest × 2 ». *La raison d'avant (« la montée se fait sur l'exercice libre, qui est une chauffe en soi ») ne tient plus depuis que « J'ai du lest » REMPLACE l'exercice libre : une traction à +20 kg démarrait à froid ; la moitié du lest dès 20 kg reste à 10 kg et plus, loin des « 0 kg » d'un petit lest.* Tractions +10 kg × 6 → poids du corps × 2 ; +30 kg × 5 → poids du corps × 2 · 15 kg de lest × 2. **Ce que la ligne ne fait pas** : typée échauffement, elle n'entre ni dans un record, ni dans la force, ni dans le volume, ni dans un pari (`Modele.estTravail` l'exclut ; `eligibilite1RM` exclut déjà le lest) ; le fantôme n'est jamais écrit (I185 : `charge_kg` vide jusqu'à la validation, 0 au lesté une fois validée) ; ajoutée par « Ajouter », elle compte pour l'apprentissage (deux séances → ajout automatique, `faits.chauffesAjoutees`), comme une chauffe à la barre.

*Précisé le 04/10/2026 (50-1 bis)* : la page d'un exercice en reps ne dit plus « pas de palier en kilos » ; elle dit, par le formateur, « Ta charge, c'est ton poids du corps : le coach suit tes reps. »

**Le lest.** La version lestée est un autre exercice (`tractions_leste`…) ; « J'ai du lest » l'ajoute à la place de l'exercice libre, et elle **démarre** à **2,5 kg, au bas de la zone** (§8.4, exception étroite) ; ensuite, la mécanique d'une charge, **le saut valant 2,5 kg** (les coachs : le plus petit disque, puis retour au bas de la fourchette). La colonne s'appelle « Lest (kg) ».

**L'aide.** Tapée **en positif** dans la colonne « **Aide (kg)** », rangée **en négatif** en base (la convention, 125 séries sur 129 ; comme Hevy, c'est le type d'exercice qui porte le sens), par **une seule fonction** à côté de `lireNombre` ; affichée « Aide 22,5 kg » ; **moins d'aide, c'est monter** (−25 → −22,5). Sur une aide : **ni chauffes, ni dégressive, ni repli, ni seconde charge, ni double saut** (ces règles en pourcentage n'ont pas de sens sur une aide). *Précisé le 04/10/2026 (50-1 bis)* : **l'éditeur de routine** dit « Aide (kg) » pour un exercice assisté, comme la séance (même grille, même en-tête) ; la **cible d'une aide y reste positive** (`charge_cible_kg` est borné de 0 à 1000, le brouillon garde ce qui est tapé) et la conversion en négatif se fait **à la validation d'une série**, par la même fonction unique — jamais à la frappe dans l'éditeur. La **jauge de la table par reps** d'une aide se lit à l'envers : moins d'aide, barre plus longue.

*Précisé le 05/11/2026 (245, A12, I131).* Sur une aide, la règle des 75 % du §4.1 ne classe aucune série : seules les étiquettes font une chauffe ; aucun poids du corps n'est lu.


**Entretenir par exercice** (`modes_exercice`) : un **réglage explicite**, depuis l'étiquette de l'exercice comme sa zone — **jamais proposé par le coach** (CADRAGE, 15/09 : l'intention ne se déduit pas des données). Il fait, **pour cet exercice**, ce que fait « Juste un carnet » au profil (I13) : ni ligne du coach, ni pari, ni message, ni chauffe ni dégressive du coach. Le bandeau de décharge planifiée, la semaine allégée et la fin de bloc, faits du plan entier, ne s'éteignent qu'au profil (précisé le 07/10/2026, #382). Le profil reste l'interrupteur général : en Entretenir au profil, tous les exercices le sont.

**Invariants.** **I28** au poids du corps, jamais une ligne haute avec une charge, **ni une dégressive** (mesure en reps, avec ou sans consigne — précisé le 16/10/2026, audit du 16/10, E6) ; **I29** la carte du lest au plus une fois, et jamais sans deux séances au haut ; **I30** sur une aide, ni chauffes, ni dégressive, ni repli, ni seconde charge, ni double saut ; **I31** un exercice en Entretenir : aucune ligne du coach, aucun pari, aucun message, ni chauffe ni dégressive du coach.

**Référence** : `coach49.py` (`consigne_pdc`, `carte_lest`, `depart_leste`, `aide_saisie`, `aide_affichee`) ; cas `cas_pdc49.json`.


**La première fois, les reps de la routine — 28/10/2026, décision d'Aurélien (180) (A-F-09).** Sans historique, un exercice au poids du corps part des reps visées de la routine (« Poids du corps × 12 », état `depart_routine`), jamais de « Première fois ici » sans chiffre ; une charge posée n'est pas du poids du corps. **Le compteur compte l'état `etirement_reps`** (palier 0, sans zone) : un progrès en reps le remet à zéro, sinon il monte, et l'escalier (§14) s'applique (A-F-02, §14.10).

### 9.17 bis L'échelle des variantes — décidée le 17/10/2026, précisée le 21/10/2026 (chantier B, prompt 127)

> **Le catalogue range les variantes d'un mouvement au poids du corps en échelle ; le coach propose la marche au-dessus
> quand tu tiens le haut de ta zone deux séances de suite. Depuis une aide ou une marche plus facile, elle s'ajoute ;
> depuis la marche stricte, c'est la carte du lest (§9.17), qui remplace. Une habileté n'est jamais proposée.**
> Maquettes : `maquette-echelle-v1.html`, `maquette-echelle-page-v1.html`. Référence : `echelle127.py` ; cas :
> `cas-127.json`.

**Les échelles** (`exercises.echelle`, `exercises.echelle_rang`, v2_099 ; 1 = la plus facile, un rang peut être
partagé). Six au 21/10/2026 :

| Échelle | Rangs (du plus facile au plus difficile) |
|---|---|
| tractions | élastique · machine d'aide → négatives → tractions → lestées → archer → un bras négatives → un bras |
| tractions_supination | élastique · machine d'aide → négatives → strictes → lestées |
| dips_torse | élastique · machine d'aide → négatifs → dips → lestés → anneaux |
| dips_triceps | élastique · machine d'aide → dips → lestés |
| pompes | genoux · inclinées → négatives → pompes → déclinées · lestées → archer → une main |
| muscle_up | élastique · machine d'aide → négatif → muscle-up → anneaux |

**La marche stricte** d'une échelle est l'exercice dont le slug porte le nom de l'échelle (`tractions`, `pompes`…).

**La marche suivante** (`marche_suivante`, une seule fonction, lue par la carte et par la page d'exercice) :
- depuis une **aide** (`charge = assistance`) : **la marche stricte** — « sans aide » (le compte C est passé de l'élastique aux
  strictes, sans négatives) ;
- depuis **la marche stricte**, si sa version lestée est au rang au-dessus : **le lest** — la carte du lest du §9.17,
  inchangée sauf son seuil (8 reps) ;
- sinon : **le rang au-dessus** (genoux → négatives, négatives → stricte, lestées → archer…) ;
- le rang au-dessus fait **seulement d'habiletés** (`nature = habilete` : archer, un bras, anneaux, tout le muscle-up) :
  la marche est **visible, jamais proposée** (décision du 21/10/2026).
Plusieurs exercices sur le rang au-dessus : le premier par l'ordre du slug, parmi ceux de nature force.

**La carte « marche suivante »** (hors lest, qui garde sa carte) :
- **Quand** : les deux dernières séances non neutres de l'exercice ont un niveau au moins égal **au haut de la zone et
  à 8 reps** (comme le lest, §9.17 : au poids du corps, la marche au-dessus n'arrive qu'à partir de 8 reps — maquette du
  17/10, écran 5 ; vérifié le 21/10 auprès des coachs : 3 × 8 à l'élastique léger avant les strictes), et, sur une aide,
  **à la même aide** ; la marche est proposable ; le coach est actif (ni « Juste un carnet », ni
  l'exercice en Entretenir — I13, I31) ; **la marche proposée n'a pas été faite dans les 28 derniers jours** (un compte
  faisait déjà ses strictes : la carte n'avait rien à proposer).
- **Une réponse, au profil** (`profiles.marche_reponses`, v2_099 : par exercice de départ, `{r, le, aide}`) :
  « Ajouter … » = `oui`, jamais reposée ; « Pas maintenant » = `non`. **Depuis une aide, « Pas maintenant » vaut pour
  cette aide** : la carte revient quand le haut de la zone tient deux séances à **une aide plus légère** (décision du
  21/10/2026 : simulée sur un compte, la carte arrivait au Noir (−35 kg) environ un an avant ses premières strictes ;
  reposée au Rouge (−25 kg), elle tombait la semaine où il les a ajoutées de lui-même). Hors aide, « Pas maintenant »
  vaut une fois.
- **Le texte** (voix du coach, sans point d'interrogation, §20.2) : « Aide 25 kg × 10 sur toutes tes séries, deux
  séances de suite. » (hors aide : « 16 reps sur toutes tes séries, deux séances de suite. ») ; « Une variante plus dure :
  Tractions. Je te propose d'en faire 2 séries avant, autant de reps que tu peux. » ; boutons « **Ajouter Tractions** »
  / « **Pas maintenant** ». On tient la ligne (rien ne change à la consigne du jour).
- **« Ajouter »** : la marche proposée entre dans la séance **juste avant** l'exercice, avec **2 séries de travail**,
  et l'exercice de départ **reste**. Elle n'a pas d'historique : « Première fois ici » (§8.4), le coach note ses reps.
  La question de fin de séance « mettre à jour la routine » la reporte, comme tout exercice ajouté (ECRAN-SAISIE §7
  septies.4, l'écran de fin de séance) ; le coach n'écrit jamais dans une routine.

**Invariants.** **I49** une carte « marche suivante » au plus une par exercice et par séance, jamais sur une habileté
proposée, jamais en Entretenir (profil ou exercice), jamais sans deux séances au haut de la zone et à 8 reps au moins (à
la même aide sur une aide), jamais avec une réponse `oui`, ni avec une réponse `non` hors aide ou à une aide qui n'est pas plus légère ;
**I50** la carte du lest jamais sous 8 reps sur les deux séances.

> **26/10/2026, décision d'Aurélien (175) — l'échelle propose aussi la variante sans matériel, et le plafond de 30 reps se dit.** *(Après délibération avec Gemini et lecture des coachs ; maquette « v3 ».)* **Avant** : depuis la marche stricte, la marche au-dessus est la version lestée seule (`proposable: false`, la carte du lest §9.17) ; sur les pompes, le rang 4 compte aussi les pompes déclinées, que personne ne proposait ; après « Pas de lest », il ne restait que des reps jusqu'à 30, dites « une rep de plus ».
>
> **Désormais**, `marcheSuivante` (la seule définition, lue par les cartes et par « Ton échelle ») porte `variante` — le slug du premier exercice de **force sans lest** (`charge ≠ ajoutee`, `nature = force`) du rang au-dessus — quand ce rang compte, avec la version lestée, un tel exercice. Elle ne le fait **que depuis la marche stricte** : depuis une aide ou une marche plus facile, la marche au-dessus est celle d'avant, sans variante. Une habileté n'est jamais la variante.
> - **La carte du lest, au même moment** (le haut de la zone et 8 reps, deux séances de suite — Franc : une — inchangé), propose **les deux** : « Ajouter du lest » / « [la variante] » / « Rester aux [exercice] ». Titre inchangé ; détail : « Le haut de ta zone tient. Une variante plus dure : du lest (2,5 kg, en revenant à 10 reps), ou Pompes Déclinées, sans matériel. » Sans variante (tractions : le rang 4 n'a que les lestées), la carte est celle d'avant, au mot près.
> - **Les trois réponses.** « Ajouter du lest » : le `oui` d'avant (`lest_reponse = oui`, la version lestée remplace). **La variante** s'ajoute **juste avant** l'exercice, comme toute marche de l'échelle (2 séries, l'exercice reste) : `marche_reponses[exercice] = { r: oui }`. « Rester aux … » : `marche_reponses[exercice] = { r: non }`, un refus **gardé et relu** (la carte ne revient pas). Ni l'une ni l'autre n'écrit « Pas de lest » au profil : pour l'exercice seul, une réponse à cette carte vaut « pas de lest » (les reps continuent, `lestReponseDeLExercice`) ; les tractions ne sont pas touchées.
> - **« Pas de lest » déjà répondu** (au profil) : la marche suivante est la variante, **proposable** (`marcheSuivante(…, { lestRefuse })`, type `marche`) ; la carte « marche suivante » la propose **seule**, par la carte de l'échelle (`echelles[slug]`) — pas une 3e carte ; mêmes conditions, « Pas maintenant » vaut une fois. « Ton échelle » dit les deux : « La suivante : Pompes Lestées ou Pompes Déclinées. » (la variante seule après le refus du lest).
> - **Le plafond sans lest.** Au poids du corps, les reps montent jusqu'à **30** (`PLAFOND_CIBLE`). À **30 sur toutes les séries**, la phrase n'est plus « Une rep de plus. » mais « Ton plafond sans lest. » ; à 29, « Vise 30 sur toutes tes séries. » (`fondement.plafondReps` : `vise` / `atteint`) ; la feuille « Pourquoi » dit « 30 reps est le plafond sans lest. ».
> - Le nom de l'exercice n'est pas dans la consigne : la phrase du plafond reprend la forme de la ligne grise (« Le 14 oct. : Poids du corps × 30, 30, 30. Ton plafond sans lest. »).

> **16/11/2026, décision d'Aurélien — « Ajouter » devient « Essayer » : la marche prend la place des séries restantes, pour aujourd'hui.**
> *(Retour réel : « Ajouter Tractions » s'est lu « passer aux tractions », l'exercice de départ a été supprimé à la main. Tour de table
> sourcé puis contradicteur à froid : document de projet `TOUR-DE-TABLE-MARCHE-ECHELLE-2026-11-16`.)* **Raison** : la Recommended
> Routine de r/bodyweightfitness et GMB font passer d'une marche à la suivante en la travaillant À LA PLACE de l'ancienne, pas en plus ;
> Hevy remplace un exercice dans la séance sans toucher à la routine ; Schoenfeld et al. 2021 (*Loading recommendations for muscle
> strength, hypertrophy, and local endurance*) : à séries égales, le volume compte plus que la variante — **le volume reste donc au
> nombre de séries de la routine** (les séries restantes, jamais 2 de plus). **Les figures en secondes (§9.17 ter) et la carte du lest
> (§9.17, sa variante sans matériel de 175) ne changent pas** : elles ajoutent.
> - **La carte (en reps).** Titre inchangé. Détail : « Une variante plus dure : <marche>. Je la mets à la place de tes séries restantes de
>   <départ>, pour essayer aujourd'hui. Ta routine ne change pas. » Boutons « **Essayer <marche>** » · « **Pas maintenant** ». **Pas de
>   carte** s'il reste moins de **2 séries de travail** à faire sur le départ (« J'ai peu de temps » compris), en séance douloureuse
>   (« J'ai mal », reprise après une douleur, deux séances avec douleur ou plus : I113), ni si la marche est déjà dans la séance ou dans
>   la routine. La zone à ménager n'écarte pas plus de marches qu'avant (décision 245, I133 inchangé : **I133** — aucune carte ne propose une marche de mesure différente de l'exercice en cours, ni le diamant ni la prise serrée sur un coude à ménager ; `Modele.verifierI133`, sur tout le catalogue ; une zone à ménager autre que le coude n'écarte aucune marche, élargissement non décidé).
> - **« Essayer »** = `Seance.essayerMarche` : le geste de « Remplacer » (la marche prend la place, reçoit les séries restantes vides,
>   garde repos et superset ; les séries faites restent sur le départ), la marche marquée `essai_marche` (brouillon : départ, copie de
>   l'objet d'origine, bas de zone, repli). **Rien au profil** (`marche_reponses` n'accepte que oui/non) : un geste `marche_essayee`.
>   La question de fin « mettre à jour la routine » n'en parle jamais (`Seance.exercicesPourLaRoutine`).
> - **Après le clic**, sur la marche : « C'est fait : <marche>, N séries, autant de reps que tu peux, en en gardant 2. » (+ « Ta série
>   de <départ> déjà faite reste notée. » / « Tes N séries de <départ> déjà faites restent notées. ») « La prochaine fois, je pars de ce
>   que tu auras noté. » ; « **Annuler** » tant qu'aucune série de la marche n'est faite (le départ revient TEL QUEL, `marche_annulee`).
>   « En en gardant 2 » pour tout le monde : la marche est une première fois (I151, I160) — jamais d'échec demandé sur elle (« Au max » retiré le 20/11/2026, §9.30).
> - **La tenue** (`Moteur.marcheTenue`, une fonction) : chaque série de travail faite (au moins 2) à au moins **max(3, min(5, bas de la
>   zone de la ligne))** reps (bas inconnu : 5).
> - **Le repli en séance** (`Moteur.repliDeLaMarche`) : la 1re série faite de la marche entre 1 rep et sous le seuil — une fois :
>   « <marche> × <reps>. Pour la suite, je remets <départ>. » [Remettre <départ>] [Continuer] (`marche_remise` / `marche_continuee`).
>   **À 0 rep, aucune voix de plus** : la règle existante (245 b, la marche d'en dessous à la séance suivante depuis une aide) parle seule.
> - **La fin de séance** (`Moteur.finDeLaMarche`), marche tenue, **routine manuelle seulement** (hors du dossier du programme construit
>   par le coach, hors d'un bloc : I145, I146) : « <marche> : 10 et 10 aujourd'hui. Je la mets à la place de <départ> dans <routine> ? »
>   [Oui, dans <routine>] [Juste aujourd'hui] (le défaut). « Oui » : la routine change par `poserRoutineVoulue` (la zone de la ligne remise
>   à null, I79) et alors seulement `marche_reponses[départ] = { r: oui, le }`. « Juste aujourd'hui » ou non tenue : rien n'est écrit,
>   la carte revient par la règle des 28 jours (`JOURS_MARCHE_FAITE`).
> - **Le générateur** (`marcheDeLaPersonne`) ne compte une marche comme acquise que tenue (`faits.marchesTenues`).
>
> **Invariants.** **I49** réécrit : en plus d'avant, jamais en séance douloureuse, jamais si la marche est dans la séance ou la routine,
> jamais avec moins de 2 séries de travail restantes, le bouton « Essayer … ». **I220** « C'est fait … en en gardant 2 » et « Annuler »
> tant qu'aucune série de la marche n'est faite, jamais d'échec sur elle. **I221** aucune carte de fin hors tenue, hors
> routine manuelle ou dans un bloc ; une carte de fin quand tout cela tient. **I222** le repli entre 1 rep et sous le seuil, une fois,
> jamais deux voix après un 0. **I223** (tests, pas `verifierPlan`) : le clic remplace (`Seance.essayerMarche`), aucune écriture de
> routine ni de `marche_reponses` sans « Oui », la question de fin muette, le générateur ne lit que les marches tenues
> (`tests/unit/v2-marche-essayer.test.js`).

**Delta du 12/12/2026 — la fin d'une échelle** (décision d'Aurélien, maquette validée le 12/12 ; recherche : `recherche/fin-d-echelle/FIN-D-ECHELLE-2026-12-12.md`). Au sommet, l'app ne se tait plus : elle DIT le fait, une carte sous « Tes échelles », sans « bravo », et laisse choisir ; rien ne change dans les séances sans l'accord de la personne.
- **Trois causes de « rien au-dessus » ne se confondent plus** (`Modele.finDeLEchelle`, qui lit `marcheSuivanteBrute`, SANS le filtre des zones) : `sommet` (aucun rang au-dessus), `objectif` (le rang au-dessus est une habileté que l'objectif ne propose pas : la phrase dit « que ton objectif propose »), et la marche écartée par une zone à ménager, qui n'est JAMAIS une fin. Une marche lestée (`charge = ajoutee`) n'a pas de fin : la charge monte (la carte du lest).
- **Quatre réponses**, écrites dans `profiles.cartes_semaine['sommet:' + échelle]` (colonne existante, aucune migration) par la file : « Garder cet exercice » et « Voir la suite » valent tant que le sommet est le même (rang et cause) ; « Plus tard » revient après `SOMMET_SEANCES_PLUS_TARD` (4) séances de l'échelle (`Modele.seancesDeLEchelle`, jamais en semaines) ; « Ne plus m'en parler » vaut pour l'échelle. Un sommet qui change rappelle la réponse d'avant dans la carte. « Changer ma décision » (page « Ton échelle », `vueEchelle.decision`) efface la réponse. Une réponse ne s'efface jamais en silence.
- **« Voir la suite »** : UNE proposition refusable (`Modele.propositionDeSuite`, table `VOISINES`), jamais une liste triée ni une estimation sans fait. Une voisine n'est ouverte que si ses prérequis sont un FAIT (une marche de l'échelle faite à ce rang ou au-dessus) ou DÉCLARÉS (« Je l'ai déjà fait », `cartes_semaine['declare:' + échelle]`, noté comme déclaré). Pas de back lever (épaule), pas de planche depuis les seules pompes. « Ouvrir cette échelle » ouvre la page de l'exercice de départ : RIEN n'est ajouté aux séances.
- **Choix de conception, pas résultats** : la table des voisines et ses prérequis (aucune étude ne dit quoi faire au sommet d'une échelle). Hors de ce delta, à faire plus tard : nordique et pistol débouchent sur la charge (« passages », chantier coach) ; l'entretien d'une figure quand on en prend une autre n'existe pas (`figureDeLaPersonne` n'en choisit qu'une) ; le générateur ne lit pas encore l'échelle ouverte.
- Tests : `tests/unit/v2-fin-d-echelle.test.js` ; mutations : `tests/banc/mutations-fin-echelle.json`.

### 9.17 ter Les figures en secondes et le réglage Franc — décidé le 23/10/2026 (prompt 149)

**Échelle de figures** : une échelle dont toutes les marches se mesurent en temps (`mesure = 'temps'`). Le seuil d'une marche
est lu au catalogue (`echelle_seuil_s`, entier > 0, migration v2_108) ; la carte « marche suivante » s'ouvre quand la tenue
max atteint ce seuil (deux séances de suite en Normal et Prudent, **une seule en Franc**, aujourd'hui comprise).

**Règle des secondes** (`planDeSeance`, `v2/js/plan.js`, `moteur.js` §9.17 ter) : la première ligne de travail est la
**tenue max** (étiquette « max », fantôme = le max de la dernière fois) ; les suivantes sont des **tenues** visant
`max(2, round(part × max du jour))`, part 50 % (Prudent), 60 % (Normal), 70 % (Franc). La cible se calcule sur la tenue max
validée, jamais sur une tenue plus longue. Aucun pari, aucune consigne, aucune chauffe, aucune dégressive. « Juste un
carnet » : rien. I13 ne s'ouvre que sur une échelle de figures.

**Franc** : une séance suffit pour la carte « marche suivante » et pour la carte du lest (I29, I49, I50 relus selon le réglage).

**Invariants** : I52 (une figure d'une échelle de figures, coach actif, a sa règle à la première occurrence) ; I53 (la tenue
max est la première ligne de travail, une seule) ; I54 (la cible suit la formule, la part du réglage, les fantômes et le
dernier max) ; I55 (ni pari, ni consigne, ni chauffe, ni dégressive, ni message ; phrases = recalcul). I49 est étendu à la carte en secondes.

### 9.18 « J'ai peu de temps » — décidé le 04/10/2026 (chantier 51)

> **Le temps se décide avant de commencer, sur la routine. Le coach coupe les dernières séries, pas les muscles ; les charges ne changent pas.**

**Où.** Sur l'écran de la routine, à côté de « Démarrer » : « **J'ai peu de temps** ». La routine affiche sa durée estimée (« Environ 75 min (estimation) »). Le geste ouvre un choix de durée (45 min, 60 min) — **ou, quand la durée déclarée au profil (`duree_seance_min`) est sous l'estimation, un seul choix : « Tenir en {durée} min »** (`ciblesDeTemps`, précisé le 07/10/2026, #382) — puis **une carte à accepter** (§1.1 : le coach propose, la personne décide) : « Pour tenir en 45 min (estimation) », la liste de ce qui change (« Soulevé de terre 3 → 2 séries », « Tapis 7 → 3 min », « Hip thrust : retiré, ses muscles sont déjà travaillés »), puis « Tous tes muscles du jour gardent leurs premières séries : ce sont celles qui comptent le plus. Les charges ne changent pas. » ; boutons « **Raccourcir** » / « **Garder la séance** ». « Raccourcir » démarre la séance avec cette structure : c'est un geste de la personne, la règle « la routine (ou l'utilisateur) décide de la structure » tient. **En séance, il n'y a pas de geste « temps »** : si le temps manque, terminer plus tôt suffit — les exercices non faits sont ignorés, sans compter comme un recul.

**Ce que la personne a dit de son temps** (`profiles.temps_reponse`, précisé le 08/10/2026, 60-2b) — seulement quand une durée visée est déclarée (`duree_seance_min`) et que l'estimation de la routine la dépasse, hors semaine allégée :
- **« Moins en ce moment »** (`moins`) : la carte de « J'ai peu de temps », à la durée visée, **s'ouvre d'elle-même** sur l'écran de la routine, **une fois par routine et par jour** (mémoire locale) ; « Garder la séance » la ferme pour la journée. C'est toujours une carte à accepter.
- **« Ça varie »** (`varie`) : **pas de question avant « Démarrer »** (un geste de plus à chaque séance, qu'on finit par fermer sans lire) ; l'estimation s'écrit en couleur du coach à côté de « J'ai peu de temps », pour que le dépassement se voie.
- **« C'est mon maximum »**, **« J'ai de la marge »** : rien en séance. Le programme construit (QUESTIONNAIRE-COACH-V2 §5 bis, 60-4) passe par cette fonction pour tenir la durée visée avec « C'est mon maximum », « Moins en ce moment » et « Ça varie » ; avec « J'ai de la marge », il n'est pas raccourci. **Les exercices d'une zone à ménager sont exemptés du raccourci** (précisé le 08/10/2026, 60-5, étendu en 60-6) : ni une série (étape 4), ni leur dégressive (étape 3), ni la ligne entière (étape 5) — sans quoi la presse, qui couvre les quadriceps du squat ménagé, aurait pu faire tomber le squat — ; le temps se prend sur les autres ; la cible est « inatteignable » dès que seuls les exemptés restent.

**L'estimation** (une seule fonction, en secondes ; calée sur les séances chronométrées du compte A) : par exercice, +30 (changement) ; cardio ou durée : durée × séries + repos × (séries − 1) ; chauffes : n × 60 + (n − 1) × 60 + 120 (les repos de chauffe de §9.15) ; séries de travail : séries × (60 + repos prévu ; 15 quand le repos est porté par l'autre exercice du superset) ; dégressive : 45. Affichée arrondie à la minute, toujours avec « (estimation) ». **Ces constantes sont des valeurs par défaut** — vérifiées sur les séances chronométrées du compte A, pas réglées sur lui : la référence reste la fourchette personnelle (méta-règle du projet). Quand l'historique chronométré d'une personne le permettra, elles se liront sur ses propres séances, séparément pour chaque personne (noté, pas fait). Les cas de test figent les valeurs par défaut pour vérifier l'**algorithme**, pas pour dire combien de temps dure une série.

**Raccourcir jusqu'à la cible**, dans cet ordre, en recalculant l'estimation à chaque pas et en s'arrêtant dès qu'elle tient :
1. le **cardio de fin** (exercice sans muscle, après le premier rang) est mis à part ;
2. le **cardio de début** (un exercice sans muscle au premier rang) passe à 3 minutes ;
3. les **dégressives** tombent, dans l'ordre de la séance ;
4. **une série de travail en moins**, à chaque tour, sur l'exercice de plus basse priorité — **1** isolation, **2** polyarticulaire (au moins 3 muscles principaux, secondaires et stabilisateurs), **3** le premier exercice qui travaille un muscle — puis celui qui a le plus de séries, puis le plus loin dans la séance ; **planchers** : 2 séries pour les priorités 2 et 3 (pour la force, environ 2 séries par séance portent presque tout le gain), 1 pour l'isolation ;
5. **un exercice entier** ne tombe (avec ses chauffes) que si **chacun de ses muscles principaux** est muscle principal d'un autre exercice gardé — jamais le premier ; plus basse priorité, puis le plus loin, d'abord.
**Les chauffes ne tombent jamais seules**, et **les charges ne changent pas** : les consignes des exercices gardés sont celles de la séance complète. **Une cible inatteignable** (les planchers atteints avant la cible) : la carte montre la version la plus courte possible, **sans prétendre tenir la cible** — « Au plus court : 35 min (estimation) » — et le bouton dit « Raccourcir à 35 min » ; la référence rend `tient = false`.

**Avec le reste du coach** (précisé le 04/10/2026) :
- **Une réduction s'applique une seule fois, sur la routine** (la règle du 02/10 pour le remplacement) : dans une séance raccourcie, la semaine allégée et la série de plus lisent **le nombre de séries de la routine complète**, jamais celui de la séance.
- **Pendant une semaine allégée, « J'ai peu de temps » n'apparaît pas** : la séance est déjà plus courte, et la routine affiche à la place sa durée allégée — « Semaine allégée : environ 50 min (estimation) ». En « Juste un carnet » au profil, il n'y a jamais de semaine allégée : le geste apparaît (précisé le 07/10/2026, #382).
- **La question de fin de séance** (ECRAN-SAISIE §6.3) ne propose jamais de retirer de la routine un exercice enlevé par le raccourcissement.
- **Dans l'estimation, un exercice retiré ou un cardio mis à part ne compte pas**, pas même son changement d'exercice.
- Une séance raccourcie, faite à la charge proposée, compte comme suivie pour le compteur de stagnation (§12.9) : sans progrès, il avance d'une séance.


**Invariant I32** : une séance raccourcie garde, pour chaque muscle principal de la routine, au moins une série de travail ; le premier exercice garde au moins 2 séries de travail et toutes ses chauffes ; aucune charge ne diffère de la consigne de la séance complète.

**Référence** : `simu_raccourcir.py` (`duree`, `raccourcir`) ; cas `cas_raccourcir51.json`.


> **Delta du 27/11/2026 — « J'ai peu de temps » sur l'accueil.** La carte « Prochaine séance » porte, à côté de « Autre routine › », un lien discret « J'ai peu de temps » : la MÊME feuille (`ouvrirPeuDeTemps`), sous les MÊMES conditions que sur la rangée de Saisie (`tempsDeLaRoutine(r).peuDeTemps` : absent pendant une décharge, ou quand la routine tient déjà dans la plus courte des durées proposées), pour la routine montrée (celle de « la séance d'aujourd'hui », §9.24). Une porte de plus pour le même geste, aucune logique copiée ; la tête garde son 3 + 1 (deux liens discrets partagent une colonne : « Démarrer » garde sa largeur à 360 px). Absent pendant une séance en cours (la carte décrit alors la séance). Ouverture d'office au « Démarrer » inchangée.

### 9.19 « Machine prise » — décidé le 04-05/10/2026 (chantier 51)

> **D'abord « Plus tard » : l'exercice prévu, un peu plus loin. Sinon un frère, avec sa propre consigne.**

**Où.** Dans les ⋯ d'un exercice en séance : « **Machine prise** ». Une feuille, deux sortes de choix :
- « **Plus tard** » — « Il passe après {exercice suivant}. Ta consigne ne change pas. » Le bloc de l'exercice passe **juste après le bloc suivant** ; un superset bouge en entier ; le geste se répète. **Absent** pour le dernier bloc, et dès qu'un exercice du bloc a une série de travail validée (on ne coupe pas un exercice commencé ; alors seul le frère reste).
- « **Un frère** : {nom} » — sous chaque frère, son dernier chiffre, **par la même fonction que « Dernière séance » de la page d'exercice** (« Dernière fois : 80 kg × 10, le 12 sept. »), ou « Première fois ici ». **Ordre** : d'abord les frères qui ne sont pas déjà dans la séance ; parmi eux, ceux qui ont un historique, le plus récent d'abord, puis les autres — ce que le matériel du profil permet d'abord, le reste ensuite, chacun par nom (`rangerParMateriel` : rangé, jamais caché ; un exercice déjà fait n'est jamais rétrogradé ; précisé le 07/10/2026, #382) ; un frère déjà dans la séance reste proposé, à la fin (il serait une seconde occurrence, libre, §9.13 bis) ; un frère **écarté** par la personne (ECRAN-SAISIE §7 quindecies.9) reste proposé, tout à la fin, avec la mention « écarté » (précisé le 08/10/2026, 60-4). Choisir un frère est un **remplacement** (§9.13 bis : il reçoit les lignes restantes, avec sa propre consigne, sans rien hériter, §8.4). Sans frère au catalogue : « Pas de frère au catalogue pour cet exercice. » et le bouton habituel « **Remplacer l'exercice** », qui ouvre le catalogue (précisé le 05/10/2026, #365).

**Le coach ne change rien d'autre.** « Plus tard » ne modifie ni la consigne, ni les paris, ni le compteur : la charge ne dépend pas de la position (mesuré sur le compte A, 2 089 cas) et §12 bis interdit une règle d'ordre sans mesure. Les paris de l'exercice décalé gardent leur fondement ; un effet de la fatigue sur les reps se lira dans leurs observations.

**Deux occurrences voisines d'un même exercice s'affichent en deux blocs** (précisé le 05/10/2026) : un bloc est une occurrence, jamais un regroupement par exercice.

**Référence** : `machine_prise51.py` (`plus_tard`, `freres_proposes`) ; cas `cas_machine_prise51.json`.


### 9.20 « J'ai mal » — décidé le 04-05/10/2026 (chantier 51)

> **Sans coach pour la séance, sans compter comme un recul, et jamais bloqué ensuite : la personne choisit comment reprendre.**

**Où.** Dans les ⋯ d'un exercice en séance : « **J'ai mal** ». Une feuille : « {exercice} : tu as mal » ; « Pour aujourd'hui, {exercice} est sans coach : il ne comptera pas comme un recul. » ; quatre choix — « **Alléger** » (moins lourd, plus de reps : la personne choisit la charge), « **Changer de position** » (amplitude, écart, tempo : ce qui ne fait pas mal), « **Un frère** » (la liste de §9.19), « **Arrêter cet exercice** » (passer au suivant : les lignes restantes ne sont pas faites) ; et **une seule phrase de sécurité**, factuelle : « Si la douleur est vive, est encore là le lendemain matin ou augmente d’une semaine à l’autre, demande l’avis d’un kiné ou d’un médecin. » **Jamais de diagnostic, de localisation, ni de conseil médical.**

**Ce que fait la marque.** Elle se pose **quand la personne choisit** l'un des quatre choix, jamais à l'ouverture de la feuille : fermer la feuille sans choisir ne marque rien (précisé le 05/10/2026 : un « J'ai mal » touché par erreur ne change rien). Les séries de cette occurrence dans la séance — déjà validées et à venir — portent `douleur` (une donnée de la série ; la charge et les reps validées ne changent pas). L'exercice passe **sans coach pour la séance**, comme en Entretenir (I13, I31) : ni ligne du coach, ni pari, ni message pour ses lignes restantes. **La séance-exercice est neutre** (§7.6, déclarée) : elle ne vote pas pour la charge ; le compteur ne la compte ni ne la juge ; le test, la chute et la carte du lest se lisent sur la dernière séance non neutre ; **sa présence compte pour le rythme** (une reprise se lit avec elle). Les paris déjà écrits restent (table immuable) ; leurs observations aussi.

**La reprise.** À la séance suivante de l'exercice, si **sa dernière séance porte la marque**, une carte, **sans question** (§20.2) : « {exercice} : tu as noté une douleur le 12 nov. » *(20/11/2026 : titre daté, sans « on » ni « hier » ; avant : « Ta dernière séance de {exercice} était douloureuse. » ; la date est celle du dernier jour noté, `Modele.jourCourt`, absente si le jour est inconnu)* ; « On reprend comme tu veux. Tu peux toujours changer d'avis depuis l'étiquette de l'exercice. » ; trois choix :
- « **Comme avant : {consigne}** » — la consigne normale (calculée sans la séance douloureuse) ;
- « **Plus léger, plus de reps : {repli}** » — par les mécanismes existants, **sans règle nouvelle** : une correction de zone vers **la zone suivante en reps** (lourd → mix → hypertrophie → volume → séries longues ; séries longues reste), et la charge par **le report de charge** (§9.10 : la plus basse entre la charge déjà tenue dans la zone suivante sur 90 jours et l'estimation depuis le dernier palier, au cran inférieur, au bas de la zone ; précisé le 05/10/2026, #368 — un seul calcul pour tout changement de zone) — ce choix est donc **toujours proposé** (précisé le 05/10/2026 : « il ne faut pas se bloquer ») ; **quand la charge proposée n'est pas plus basse que celle de « Comme avant »**, le choix s'appelle « **Plus de reps : {charge} × {reps}** » — le coach ne dit pas « plus léger » sans l'être (précisé le 05/10/2026, §20 bis) ;
- « **Sans coach cette fois** » — l'exercice est sans coach pour la séance. *(Amendé le 16/11/2026, PR « carte de reprise sans douleur » : ce choix pose la marque de silence `sans_coach` (`Seance.marquerSansCoach(…, { douleur: false })`, §9.41 ter), JAMAIS `douleur`. La douleur de la séance d'avant reste un fait : elle ne se réécrit pas et ne s'efface pas ; la séance où la personne répond « Sans coach » ne porte pas de douleur, donc la carte ne revient pas la fois d'après, ni la phrase du kiné (I113), sauf nouvelle douleur déclarée (« J'ai mal »). `douleurRecente`, le niveau, la zone à ménager et la mobilité ne lisent que `douleur` : ils ne voient pas cette réponse.)*
La carte revient tant que la dernière séance porte la marque ; elle disparaît dès une séance sans elle.

**La douleur répétée — décidé le 01/11/2026 (chantier 202, I113).** Quand l'exercice a **2 séances avec douleur ou plus** dans les 42 derniers jours (la fenêtre de `douleurRecente` ; `faits.seancesAvecDouleurParExercice`, la séance en cours exclue ; `Moteur.douleurRepetee`, seuil `DOULEUR_REPETEE_DES = 2`), la carte de reprise change d'ordre et de phrase, **sans règle de plus sur la charge** : « **Plus léger, plus de reps** » passe en premier (la proposition actuelle), « **Un frère : {nom}** » s'ajoute s'il en existe un (le premier de la feuille « Remplacer » — ni écarté, ni hors du matériel, ni déjà dans la séance ; il ouvre la liste de §9.19 sans rien écrire), « **Comme avant** » reste proposé, puis « Sans coach cette fois ». La phrase de la carte devient : « **2ᵉ séance avec douleur sur cet exercice en 6 semaines. Si ça revient, un kiné peut chercher pourquoi.** » (« 3ᵉ », etc. selon le compte : la 3ᵉ fois est la même carte). À la 1ʳᵉ marque, la carte reste celle d'avant. Jamais un diagnostic, jamais la phrase à chaque série (elle n'existe que sur la carte, une fois par séance), jamais une zone à ménager déduite d'une douleur (la zone est une déclaration du profil ; une proposition de zone est notée pour plus tard).

**L'occurrence en base.** Chaque série saisie dans l'app porte l'identifiant de son **occurrence** (`sets.occurrence`) : une séance relue sépare deux occurrences voisines d'un même exercice (§9.19) ; les séances importées ou anciennes (NULL) gardent le regroupement par voisinage.

**Invariants.** **I113** (202) à 2 séances avec douleur ou plus, le premier choix de la carte n'est jamais « Comme avant » et la phrase du kiné est là, une seule fois, refaite de la règle (en dessous, elle n'y est pas) ; **I33** une occurrence marquée « douleur » : aucune ligne du coach, aucun pari, aucun message pour ses lignes restantes ; **I34** une consigne ne lit jamais une séance-exercice marquée pour sa charge (elle est neutre) ; **I35** la carte de reprise n'apparaît que si la dernière séance de l'exercice porte la marque, et n'a pas de point d'interrogation.

**Référence** : `cas_douleur51.py` (`zone_plus_de_reps`, `carte_reprise`, la neutralité sur les séances du compte A) ; cas `cas_douleur51.json`.


**Delta 02/12/2026 (décision Q7, Silbernagel) — la phrase de sécurité ne porte plus de chiffre.** « 5 sur 10 » ne se mesure nulle part dans l'app : la phrase devient UNE phrase sans chiffre. Elle garde les deux signaux du modèle de suivi de la douleur (Silbernagel) : la douleur encore là le lendemain matin, et la douleur qui augmente d'une semaine à l'autre. Le mot « vive » vient de la relecture par le kiné : une douleur vive ne se surveille pas, elle s'arrête. Elle s'adresse à un kiné ou à un médecin, et reste la même pour tous les profils. Texte : `Moteur.TEXTES_DOULEUR.securite` (feuille « J'ai mal »). Le « Si une douleur dure » de la forme (`FORME_DOULEUR_PHRASE`) n'est pas touché.

### 9.21 La charge de départ — décidée le 05/10/2026 (chantier 52)

> **La routine donne un point de départ ; dès qu'il a des données, le coach décide seul — et le dit.**

Un exercice **jamais fait** par la personne (aucune série de travail dans son historique) et dont la routine porte une **charge de départ** (`charge_cible_kg`, ECRAN-SAISIE §7 quindecies.3) : la consigne part de cette charge, aux reps de la routine, et la phrase grise le dit : « Première fois ici : on part de ta charge de départ, 60 kg. » (par le formateur unique). Sans charge de départ : « Première fois ici » comme aujourd'hui. **Dès la première série validée, l'historique existe : le coach décide seul.** Une charge de départ n'est ni un pari sur un palier, ni une règle : c'est la seule donnée disponible.


**Le calage de la première séance — 29/10/2026, décision d'Aurélien (187).** > Un exercice sans historique ni charge de départ ne reçoit pas une charge devinée : **on la trouve ensemble**. Aucune charge ne se tire du poids du corps, du sexe ou du type de machine. UNE fonction pure (`Moteur.calagePremiereFois`), lue par `planDeSeance` (`x.calage`) ; l'écran ne décide rien. Elle ne s'ouvre que pour une consigne « première fois » (`silence`, `premiere_fois`) **sans charge de départ**, hors Édition, hors « Juste un carnet », sur une mesure à charge.
- **De l'autorégulation série par série, pas un bloc de séries à part.** Les séries de travail viennent de la **séance vivante** — la routine de la personne ou du coach (programme construit, série de plus §14.6, semaine allégée, raccourci de durée), puis ce que la personne ou le coach y change en cours de séance (série ajoutée ou retirée, « J'ai peu de temps »). **Le calage n'en crée, n'en ajoute ni n'en retire jamais**, et ne compte aucune « série de calage » : le plan le recalcule à chaque geste sur ce qui existe. Chaque série de travail validée, avec sa réponse « Il t'en restait combien ? », décide de la charge proposée en gris sur **la suivante** : **réserve 3 ou plus → +2 crans · 2 → +1 cran · 1 ou 0 → la même charge** ; sans réponse, la même. Une série ajoutée ou retirée ne change rien à la règle, qui porte toujours sur « la suivante » ; une série validée reste figée.
- **Pourquoi elle tient sans borne de séries.** La règle converge d'elle-même vers environ 1 à 2 reps de réserve ; la fatigue qui s'accumule fait baisser la réserve et la charge s'arrête de monter (autorégulation par la réserve, Helms 2016 ; Zourdos 2016). Le débutant sous-estime sa réserve (Steele 2017) : son erreur va du côté sûr.
- **Débutant** (`anciennete = moins_1_an`) : la première série de travail est au **plus petit cran** du matériel — la barre vide (20 kg) pour une barre, la plus légère charge de la salle déclarée, sinon le premier cran du repli (machine 5 kg, poulie 2,5 kg) — puis la règle ci-dessus.
- **Intermédiaire et plus** : d'abord « Ta charge habituelle ? » (facultatif, pour ~N reps) : donnée, elle est la charge de la première série de travail, et la règle ajuste ensuite. Sinon, **2 approches de 5 en montant, qui sont des CHAUFFES** (mécanisme du chantier 49 : `Seance.insererChauffes`, §9.15) : elles ne prennent aucune série de travail de la routine et ne comptent pas comme du travail ; elles mènent à la première série de travail (deux crans au-dessus de la dernière approche, sous le plafond), puis la règle s'applique.
- **Le saut** est plafonné comme au §9.1.2 (186) : **+15 % (+10 % pour un débutant ou 65 ans et plus ; un cran à la fois pour tout débutant — deltas 191 et 142)** de la charge de la série qu'on vient de faire. **Seule la première montée depuis le plus petit cran** n'est pas comptée en pourcentage (la barre vide n'est pas une charge de travail) : deux crans au plus. **Un seul cran reste toujours permis** (décision du 29/10/2026) : le plafond protège des sauts de plusieurs crans (Magnusson et Kjaer, 2019, J Physiol), pas du plus petit pas du matériel ; sans cela un débutant sur machine (10 kg, cran de 5) ne monterait plus jamais, contre la surcharge progressive (ACSM 2009). « 3 ou plus » donne 2 crans, ramenés à ce qui tient sous le plafond, jamais moins d'un ; « 2 » donne toujours 1 cran.
- **Les séries suivantes sont PROPOSÉES en grisé (`prerempli`), jamais écrites** dans une série. La séance d'après est lue par le coach ordinaire dès que l'historique existe : UNE séance lue, jamais une moyenne (I152, §9.1.2). *(Le champ `plusLourdeReussie` du calage est calculé mais n'est lu par personne : la phrase « repart de la série la plus lourde réussie » était périmée.)*
- **Le libellé** : « On trouve ta charge » et la consigne de la suivante, sans « 3 séries » ni aucun nombre figé.
- **Une série récente donnée au questionnaire** (QUESTIONNAIRE-COACH-V2 §3 bis) est une charge de départ : le calage ne s'ouvre pas pour cette barre *(Amendé le 02/12/2026, déc. 140 / Q22 : sauf si la série tapée est sous la visée de la place (140 × 3 pour 6 à 8 reps) : elle ne pose alors aucune charge et le calage s'ouvre, QUESTIONNAIRE-COACH-V2 §3 bis, delta du 02/12/2026.)*
- **Invariants.** **I72** un calage n'existe que pour une première fois sans charge de départ, hors Édition et hors carnet, sur une mesure à charge ; **I73** jamais une proposition plus légère que la série d'avant, jamais un saut de plus d'un cran au-dessus du plafond (hors première montée, 2 crans au plus), la première série au plus petit cran — et jamais de comparaison à un nombre de séries fixe ; **I74** la proposition est portée par UNE ligne non validée, jamais écrite dans une série.

**Une zone à ménager se lit en séance — 29/10/2026 (187, A4).** La zone à ménager (`profiles.zones_a_menager`, posée à tout le monde au questionnaire) est lue par `planDeSeance` : un exercice qui la charge (table du générateur, `Generateur.zonesQueChargeLExercice`) ne reçoit **aucune série lourde** — la zone Lourd (3-5 reps) devient Mix (6-8), le calage ne propose pas moins de 6 reps. Une « série lourde » est une série de **5 reps ou moins** (environ 85 % du maximum ou plus) ; jamais moins de 6 reps sur une zone ménagée (décision du 29/10/2026). Une zone que la personne a choisie elle-même l'emporte (le moteur propose, elle décide). **I75** : aucun exercice qui charge la zone ménagée ne porte la zone Lourd ni une série à 5 reps ou moins.


### 9.22 Les programmes à cycles — décidés le 05/10/2026 (chantier 53)

**Après la décharge, le coach reprend sur la dernière séance normale — 24/10/2026, décision d'Aurélien (chantier 165).** Une séance allégée (décharge planifiée ci-dessous, ou semaine allégée acceptée, §14.4) **ne sert jamais de référence** : pour la consigne, le palier, le niveau validé, la zone, l'habitude, le compteur de stagnation, les records-cibles et le « pourquoi », le coach lit la **dernière séance normale** de l'exercice (80 × 8 × 4, décharge 80 × 6 × 2, le lundi d'après : 80 × 8-9 sur 4 séries, pas 80 × 7 sur 2). Les séries allégées restent dans l'historique — faits, records, volume — rien n'est effacé ni caché à l'écran ; la séance reste une présence pour le rythme (§9.9). La garde est celle de la semaine allégée (`decharge`, §14.4), étendue de la consigne au compteur : `consigneDExercice` rend ces séances neutres pour la consigne (`sansLesAllegees`, périodes `periodesAllegees`). **La décharge s'applique à toutes les séances du jour**, pas seulement au dossier du programme : c'est voulu, la fatigue est générale (la spec ne le disait pas). La feuille « Pourquoi » dit « **Décharge, semaine k sur N** » pendant une décharge planifiée, « **Semaine allégée** » pour une semaine allégée acceptée. **Pas de constat** en fin d'exercice pendant une semaine allégée ou une décharge : une séance allégée ne se juge pas, et sa suite lirait la dernière séance normale, pas ce que la personne vient de faire. **Invariants** : **I59** pas d'effort visé, de réserve visée ni de question de réserve sur une consigne allégée ; **I60** aucune consigne ne cite une séance allégée comme référence (`fondement.date` hors des périodes allégées).

> **Delta du 09/12/2026 (précision de §9.22 et §9.9, aucune règle nouvelle, aucun chiffre changé, aucun invariant).** « Une présence pour le rythme » vaut AUSSI avec une zone de plan (§9.29). `sousHistoireDeZone` rangeait les séances par leurs reps RETENUES ; une séance neutre n'en a aucune (elle ne vote pas), donc elle sortait de la sous-histoire, et la première séance d'après une décharge, avec une routine qui fixe `zone = 'lourd'`, passait pour une « Reprise après une pause » (`reprise_courte`) alors que la personne s'entraînait chaque semaine ; sans zone de plan, le même exercice restait en `progression`. Désormais une séance neutre dont aucune zone n'est connue se range par les reps de ses séries faites : elle reste dans la sous-histoire comme PRÉSENCE (écart pour `repriseDe`), mais ne sert jamais de référence de charge (I60 inchangé : `compte` reste faux), et seule elle ne ferme pas l'historique de la zone (première fois dans la zone, comme avant). Une vraie reprise (4 semaines et plus sans AUCUNE séance de l'exercice) et `repriseApres` (65 ans et plus compris) ne changent pas. Test : `tests/unit/v2-apres-la-decharge.test.js`.

> **Un programme fixe la zone de tes barres, la durée du bloc et sa décharge. Il ne choisit jamais un exercice, ne touche pas à leur ordre, et ne décide pas des charges : le coach continue de le faire.**

**Ce qu'est un programme.** Les **blocs** d'un même **dossier** (§7 duodecies.3 d'ECRAN-SAISIE : le dossier reste une étiquette), chaînés (`blocs.precedent`) ; un seul bloc en cours par dossier. « **Faire de ce dossier un programme** » : la zone du premier bloc (**Lourd ou Mix**, §19.2 amendé), sa durée (**4 semaines par défaut**, de 3 à 6), sa décharge (la dernière semaine, oui par défaut), son début (le lundi qui suit, réglable) ; **les exercices du bloc** : par défaut **les barres polyarticulaires** des routines du dossier (au moins 3 muscles principaux, secondaires et stabilisateurs), **plus les exercices prioritaires** du questionnaire (`profiles.priorites`) qui sont dans les routines du dossier, même hors barre (précisé le 08/10/2026, 60-2b : la force se travaille lourde, sur l'exercice qu'on veut améliorer), décochables ; **la zone proposée pour le premier bloc suit l'objectif** : Force ou Les deux → **Lourd** ; Muscle, Forme ou sans réponse → **Mix** (Schoenfeld 2021 : le lourd fait la force, le muscle se gagne sur un large éventail de charges ; précisé le 08/10/2026) — toujours modifiable. Le bloc suivant garde sa règle fixe ; les autres gardent leur zone.

**La carte « Passer en cycles »** (décidée le 08/10/2026, 60-4). Un programme construit (QUESTIONNAIRE-COACH-V2 §5 bis)
est fait de routines simples. Pour l'objectif **Force** ou **Les deux** seulement, une carte sur Saisie, **une seule
fois** : 21 jours après la création du programme (`profiles.programme_construit_le`) et après au moins 6 séances faites
depuis ses routines, ni en « Juste un carnet », ni si son dossier est déjà un programme. Le texte et les boutons :
QUESTIONNAIRE-COACH-V2 §5 bis. « Passer en cycles » ouvre « Faire de ce dossier un programme » sur ce dossier ;
« Pas maintenant » écrit `profiles.carte_cycles_le` et la carte ne revient plus **pour ce programme-là** (décidé le
22/10/2026, validé par Aurélien, audit du 16/10 : un programme refait est une situation nouvelle, la carte peut revenir
une fois). La carte est déjà vue quand `carte_cycles_le` est postérieur ou égal à `programme_construit_le` ; un
programme reconstruit réécrit `programme_construit_le`, et le refus d'avant ne vaut plus. Aucune colonne de plus. Une question, parce que le coach
propose (VOIX-DU-COACH). Le calendrier des 21 jours ne commente pas l'assiduité : il n'est jamais dit.

**La zone.** Au début du bloc, une ligne de zone par exercice du bloc, datée du début, `origine = 'bloc'` (§9.1.2 amendé) : **la charge suit** (§9.10, le report). Une correction de la personne pendant le bloc l'emporte. Le compteur repart à zéro (un changement de zone est un bloc, §12.2 bis). **« Changer de schéma »** (escalier isolé) se tait pour un exercice d'un bloc en cours : le bloc fixe déjà son schéma ; le repli et la série de plus restent.

**Le calendrier.** « Semaine k sur N » = (jour − début) ÷ 7 + 1, **au calendrier** — jamais en séances : le coach ne commente pas l'assiduité. Une coupure en plein bloc ne le prolonge pas (la reprise gère la charge, §9.9).

**Delta du 25/11/2026 (bancs aléatoires) : la routine figée survit au recalcul d'une consigne.** « Une réduction s'applique une fois » (§14.4) valait au premier calcul seulement : une consigne recalculée en cours de séance (zone ou mode corrigés, ligne de zone d'un bloc) relisait les lignes VIVANTES, déjà allégées, et la décharge s'appliquait deux fois (3 → 2 → 1 : « Décharge : 1 série au lieu de 2. »). Le nombre de séries de la routine, une fois figé pour (séance, exercice), est gardé (`routinesFigees`, `routineAFiger`) et relu par tout recalcul ; I165 (« jamais N au lieu de N ») inchangé. Banc `tete-3plus1`, cas e : la zone corrigée en décharge garde « 2 séries au lieu de 3 ».

**La décharge planifiée.** La dernière semaine du bloc est **la décharge** (§14.4 : 60 % des séries, 2 reps de moins, même fréquence), posée par le programme, **sans carte** — un bandeau : « Décharge, semaine 4 sur 4 : prévue par ton programme. Moins de séries, avec de la marge. » (les mots : §9.43, 13/11/2026) ; ses séances sont traitées comme celles d'une semaine allégée (ni comptées ni jugées). **Pas de cumul** (§14.4, une réduction s'applique une fois) : elle saute si une semaine allégée s'est terminée **moins de 14 jours** avant son début ; et la carte d'une semaine allégée se tait des 14 jours qui précèdent la décharge **jusqu'à sa fin**. Ces mots ne la présentent jamais comme scientifiquement requise (la fréquence des décharges n'est pas tranchée par la science).

**La fin du bloc.** Une carte : « Ton bloc Mix est terminé. » puis **le bilan**, en faits, hors semaine de décharge — chaque exercice du bloc, de sa première à sa dernière charge de travail (« Squat : 110 kg × 6 → 117,5 kg × 6 » ; « inchangé » se dit, sans jugement), lue par **la même fonction que le report** (§9.10) — jamais par « Dernière séance », dont la meilleure série peut être un test isolé (précisé le 06/10/2026, #369) — et **les paris du coach** sur les exercices du bloc : « Le coach avait fait 46 paris sur ce bloc : 39 ont tenu. » (tenu = observé ≥ prédit). Puis **le bloc suivant**, par **une règle fixe** tirée des programmes de force (Mix → Lourd → Mix…, mêmes durée et exercices, une décharge à chaque fin) **qui lit le but depuis le 26/11/2026** (Muscle : Mix ⇄ Hypertrophie ; Forme : Mix ; Force et Les deux : Lourd ; sans réponse : Lourd — §19.2, delta D1) — **jamais déduite du bloc passé** (§20.1) ; « Commencer le bloc Lourd » / « Ajuster le bloc » / « Arrêter le programme ». **La proposition est un pari** (`module = 'programme'`, `grandeur = 'exercices_en_progres'`, valeur prédite = le nombre d'exercices du bloc, observé à la fin du bloc suivant : combien ont progressé), qui entre dans le bilan suivant. La carte du bloc suivant dit la règle sans jargon : « Le suivant, comme le font les programmes de force : Lourd (3-5) sur tes mouvements à la barre, 4 semaines, décharge la dernière semaine. Les autres exercices gardent leur zone. »

**Le début, la fin, l'arrêt — précisés le 06/10/2026 (#369).**
- **Le début.** Le premier bloc commence par défaut **le lundi qui suit**, ou **aujourd'hui** si la personne le choisit ; le bloc suivant commence **le jour où elle l'accepte**. **Avant son début, un bloc ne change rien** : ses lignes de zone sont datées de son début, et le coach ne lit pas l'avenir (§9.12) ; le badge dit « dès le lundi 12 oct. ».
- **Entre la fin et le choix.** Rien ne change sans la personne : les zones du bloc restent en vigueur, aucune décharge de plus n'est posée, le badge dit « Bloc Mix terminé » et la carte de fin reste jusqu'au choix.
- **L'arrêt** (corrigé le 06/10/2026, delta 53-2 ter). « Arrêter le programme » **pendant le bloc ou à sa fin** rend à chaque exercice du bloc **la zone d'avant le programme** — celle qui était en vigueur juste avant le début de son **premier** bloc (en remontant `precedent`), y compris « d'après tes séances » s'il n'y en avait pas : une ligne datée de l'arrêt, `origine = 'bloc'`, `bloc_id` du bloc arrêté. **Sauf** pour un exercice dont la personne a corrigé la zone pendant le programme : rien n'est écrit, sa correction reste. La charge suit (§9.10). Sans cela, les barres resteraient pour toujours dans la zone du dernier bloc — et rendre la zone automatique effacerait une décision de la personne d'avant le programme.
- **Un dossier vidé de ses routines garde son programme** (16/10/2026, audit du 16/10, 03 #5). Le badge et « Arrêter le programme » ne s'atteignaient que par l'en-tête d'un dossier de la bibliothèque, qui ne montrait que les dossiers ayant une routine : routines supprimées ou rangées ailleurs, le bloc restait en cours (sa décharge, ses zones) sans aucun moyen de l'arrêter. La bibliothèque montre donc aussi le dossier d'un bloc en cours qui n'a plus de routine, vide, avec son badge (et sa carte de fin) — le geste existant, rien de plus ; en carnet, rien (I13).
- **L'arrêt avant le début** n'écrit rien : les lignes de ce bloc, datées de son début, donc **après** son arrêt, sont **ignorées à la lecture, comme absentes** — jamais lues comme « sans zone ». Une seule lecture des zones le fait, pour tout le moteur.
- **Le pari de programme** s'écrit **quand le bloc proposé commence tel quel** (« Commencer le bloc Lourd ») — jamais à l'affichage de la carte : afficher n'écrit rien. **Un bloc ajusté ne porte pas de pari** : le coach ne parie pas sur ce qu'il n'a pas proposé.
- **L'étiquette de zone** d'un exercice de bloc porte l'origine : « Mix 6-8 · bloc ».

**Une phase — décidé le 31/10/2026 (chantier 193-2).** Le programme construit pour Force et Les deux (QUESTIONNAIRE-COACH-V2 §5 bis.1) n'alterne pas Mix et Lourd : ses zones sont portées par les routines (§9.29). Il garde du bloc le seul calendrier : **5 semaines, la dernière allégée** (la décharge planifiée ci-dessus : `dechargeDuJour` et `escalierDuPlan` ne lisent ni la zone du bloc ni ses exercices, elle s'applique telle quelle au plan du jour ; Rogerson et al. 2024, enquête de 246 athlètes de force et de physique, Sports Med Open 10:26, PMID 38499934 : une décharge toutes les 5,6 ± 2,3 semaines en moyenne ; Bell et al. 2023, consensus Delphi de 21 coachs, ne fixe AUCUNE fréquence). `creerBloc` reçoit l'option **`sansZones`** : le bloc s'écrit (zone `lourd` en placeholder, exigée par la base ; exercices = les barres lourdes), **aucune ligne de zone** (`zones_exercice`). **Sans colonne, sans migration** : un bloc est une phase quand **chaque exercice qu'il nomme a, dans une routine de son dossier, une ligne à zone du jour** (`Moteur.blocAPhases(bloc, routines)`, pure). Si la personne repasse une de ces lignes en Automatique, le bloc redevient un bloc classique : c'est cohérent. Ce que le bloc dit change : le badge « **Phase · semaine 2 sur 5** » (« Phase · dès le lundi 2 nov. », « Phase terminée »), la carte de fin « **Ta phase est terminée.** » puis « Pendant cette phase », le bilan, « La suivante : 5 semaines, la dernière allégée. Tes zones restent celles de tes routines. » et deux gestes — « **Commencer une phase de 5 semaines** » (le bloc identique, `sansZones`, jamais d'alternance, avec son pari de programme) et « Arrêter le programme » ; **pas d'« Ajuster le bloc »** (il n'y a pas de zone de bloc à ajuster). **Pas d'enchaînement automatique** : le coach propose, la personne décide (un geste toutes les 5 semaines). **L'arrêt** : aucune ligne de zone n'a été écrite, il n'y en a aucune à rendre. Jamais pour un débutant (moins d'un an), jamais avec un historique (193-2b), jamais en « Juste un carnet » (I13), jamais si un bloc est déjà en cours dans le dossier ; une panne du bloc ne défait pas les routines écrites.

**Invariants.** **I36** un bloc ne change que la zone de ses exercices (ni exercice, ni ordre, ni série, ni charge hors du report) ; **I37** un bloc porte une zone connue (Lourd, Mix ; Hypertrophie, 221 : proposée seulement en Muscle ou Les deux, mais un bloc lancé va à son terme si l'objectif change), et ne s'applique qu'à une barre ou un exercice coché ; **I38** jamais deux réductions à la fois (décharge planifiée et semaine allégée) ; **I39** « Changer de schéma » absent pour un exercice d'un bloc en cours.

**Référence** : `cycles53.py` ; cas `cas_cycles53.json` ; l'arrêt : `arret53.py`, cas `cas_arret53.json`.

**Delta 21/11/2026 — l'arrêt d'un bloc pendant sa décharge (I267 ; tour de table et contradicteur à froid du 20/11/2026, `TT-MARQUES-RESTPAUSE` point 2 corrigé par `CONTRA-MARQUES-RESTPAUSE` §2).** *Constat* : « Arrêter le programme » PENDANT la dernière semaine met le bloc en `arrete` (`blocTermine` n'est vrai qu'après `finDuBloc`), et `periodesDecharge` ne gardait que `en_cours` et `termine` : la période entière disparaissait, et les séances de décharge déjà faites redevenaient normales pour le compteur d'escalier, la référence de consigne et la stagnation (`periodesAllegees`) — la séance allégée du lundi devenait la référence de la suite. *Règle* : **la décharge d'un bloc arrêté a valu jusqu'à l'arrêt** : sa période va du début de la décharge (`debutDecharge`) au jour de l'arrêt, sans dépasser le 7ᵉ jour ; elle n'existe pas si l'arrêt précède la décharge, si la décharge a sauté (`dechargePlanifiee`) ou si la date d'arrêt est inconnue. `dechargeDuJour` et `regimeAVenir` (bloc `en_cours` seulement) ne changent pas : après l'arrêt, la séance du jour n'est plus allégée. *La date d'arrêt* : une colonne, **`blocs.arrete_a`** (timestamptz NULL, un INSTANT : `lignesDeZoneValides` compare des instants), écrite par `terminerBloc` au geste (`arrete_a` = `modifie_a` = l'instant du geste, statut `arrete` seulement), remplie pour les versions d'avant par un déclencheur de la base (`BEFORE INSERT OR UPDATE` : au passage à `arrete` sans date, `OLD.arrete_a` sinon `NEW.modifie_a`). **`modifie_a` n'est PAS une date d'arrêt** : c'est l'horloge de fusion (`fondreBlocs`), et « Renommer le dossier » la pousse sur tous les blocs du dossier, passés compris (`Routines.planRenommageDossier`). UNE lecture : **`Moteur.arretDuBloc(bloc)`** (`arrete_a`, à défaut `modifie_a` — une base sans la colonne, tolérée comme colonne facultative par `donnees.js`, `COLONNES_BLOC_FACULTATIVES` ; `null` pour un bloc non arrêté ; registre `NOTIONS`), lue par `periodesDecharge` (au jour civil) et par `lignesDeZoneValides` (à la place de son `instant(b.modifie_a)` : le même défaut fermé — un bloc arrêté avant son début puis renommé après ce début voyait ses lignes de zone redevenir valides). Le jour civil est local à l'appareil, le SQL lit Europe/Paris : les comptes réels sont en France. **I267** (pur, vérifié par `tests/unit/v2-arret-pendant-la-decharge.test.js` et `v2-cycles.test.js`, pas par `verifierPlan`) : `periodesDecharge` d'un bloc `arrete` = `[debutDecharge, min(debutDecharge + 6, jour de arretDuBloc)]` quand l'arrêt tombe à ou après `debutDecharge` et que `dechargePlanifiee` est vraie, sinon rien ; une séance faite pendant la décharge avant l'arrêt reste hors de la référence de consigne ; renommer le dossier après l'arrêt ne change ni la période ni les lignes inertes. *Ce qui change pour l'utilisateur* : rien de visible le jour de l'arrêt ; la séance suivante ne lit plus une séance allégée comme sa référence. **À trancher (hors de cette PR)** : un programme arrêté le 1ᵉʳ jour de sa décharge garde une période d'un jour, alors que `proposerSemaineDeTestHorsProgramme` (la semaine de mesure hors programme, qui se tait autour d'une décharge) lit les décharges à sa façon : faut-il qu'une décharge arrêtée compte pour elle comme une décharge faite ?

#### 9.22 ter — Un accessoire change au début d'un bloc (266, décision d'Aurélien du 07/11/2026)

Au début d'un bloc (de sa création à la fin de sa 1re semaine), le coach propose de changer UN accessoire par muscle
principal, deux au plus par bloc : un exercice du dossier, ni barre lourde ni frère à la barre, ni exercice du bloc, ni
priorité, fait 8 semaines de suite (trous de 2 semaines tolérés) et sans hausse de sa table des records depuis 6 semaines,
vers son frère d'un autre matériel (sinon un cousin), même mesure, dans Ma salle, hors du dossier, sans charger une zone à
ménager de plus. Carte « Élévation latérale : poulie → haltères ? », « Changer » / « Garder la poulie », « Pourquoi ? ».
Changer passe par le chemin des routines (toutes les routines du dossier qui le portent), se voit (« Fait : … ») et
s'annule ; « Garder » le tait jusqu'au bloc suivant (`profiles.cartes_semaine.variation[bloc][exercice]`). Silence en
« Juste un carnet », pour un débutant, sans bloc. Source : Kassiano et al. 2022 (8 études, 241 hommes jeunes : la variation
planifiée peut aider, la variation au hasard ou redondante peut nuire) ; Baz-Valle 2019 (8 semaines au hasard : pas mieux,
plus motivant). **Réglages de l'app, dits comme tels** (pas une donnée de la science) : 8 semaines, 6 sans record
(`VARIATION_SANS_RECORD_JOURS` = 42, strictement plus), 2 cartes par bloc. Faits : `faits.semainesDeSuite`,
`faits.derniereHausseDuRecord` ; décision : `Generateur.variationsDuBloc`. Rejoué sur le compte A (bloc du 02/11) : 16
accessoires à 8 semaines ou plus ; sans progrès sur 6 semaines, leg curl allongé (18) et élévation latérale poulie (14) —
les deux cartes ; tirage vers le visage (10) attend le bloc suivant. **I145** : jamais une barre lourde, un exercice du bloc
ou une priorité ; au plus un par muscle et `VARIATION_PAR_BLOC` au total ; la variante est un frère ou un cousin, de même
mesure, faisable, hors du dossier ; aucune carte après la 1re semaine. **I146** : aucune carte pour un exercice déjà répondu
dans ce bloc, aucune en carnet ou pour un débutant. Écran : la section « NOUVEAU BLOC » en tête de Saisie (la bibliothèque
est sur le même écran : pas de seconde carte).


> **Delta du 13/12/2026 — LA PREMIÈRE SÉANCE APRÈS UNE DÉCHARGE RECONFIRME LE NIVEAU D'AVANT (décision d'Aurélien, aucun invariant de plus).** Cas réel (couché, 96 × 8 avant une décharge planifiée) : la séance de décharge est neutre, le coach relisait la dernière séance normale et visait UNE REP DE PLUS (96 × 9) au retour. **Règle** : si la séance la plus récente avant la séance ouverte est une décharge (marque `decharge`, `sansLesAllegees`) ET qu'une séance normale la précède, la visée reste au niveau validé d'avant (`vise = niveau`, au lieu de `niveau + 1`), à la même charge. UNE fonction, `premiereApresDecharge` (moteur.js), qui pose l'option `reconfirme` lue à l'endroit où `vise` se calcule dans `consignePour` ; une séance normale faite depuis la décharge, ou un niveau déjà au haut de la zone (la montée de charge suit sa règle), ne changent rien. Raison : mieux vaut trop bas que trop haut au retour d'une semaine allégée. **Point de voix noté** : le gris d'une visée qui baisse d'une rep après la décharge dit « Ta cible passe à… » ; la formulation reste à valider. Tests : `tests/unit/v2-reprise-apres-decharge-reconfirme.test.js`.

### 9.23 Les records — décidés le 06/10/2026 (chantier 55)

> **Le journal est à sa date ; la Progression fait foi** (décision d'Aurélien du 06/11/2026, D-R1 de la carte des fils, tours de table `claude/TOURS-NE-RIEN-FAIRE-2026-11-06.md`). Corriger ou supprimer une séance efface les records de SES séries (déclencheur `sets_efface_records`) ; une correction n'ajoute rien après coup aux séances postérieures. Les écrans (médaille, Progression, bilans) recalculent et font foi ; le jeu, la guilde et le récap de groupe lisent le journal tel qu'il a été écrit. Écart accepté (un cas par an au plus), à ne pas rouvrir sans un cas réel.

> **Un record est un fait : une série que rien de ton passé ne dépasse. La médaille le dit à la validation, avec le record d'avant et sa date. Jamais un « bravo ».**

**Les records médaillés** (ceux de Hevy, plus l'ancien record) :
- **la charge pour au moins N reps** (N = les reps de la série) : battue si aucune série passée n'a fait cette charge ou plus pour N reps ou plus. Quand la même charge a déjà été faite, le record se dit en reps (« Record à 130 kg : 5 reps. Avant : 4 reps, le 22 nov. 2025. ») ; sinon en charge (« Record à 4 reps : 130 kg. Avant : 125 kg à 4 reps, le 15 sept. »). Au poids du corps : « Record au poids du corps : 9 reps. » ; avec une aide (charge négative) : « 50 kg d'aide » ; moins d'aide est un record ;
- **la charge la plus lourde**, toutes reps confondues ; à la barre, quand elle est un multiple de 10 kg : **le cap rond** (« Premier 150 kg au soulevé. ») ;
- ~~**le 1RM estimé**~~ — **retiré des records le 16/10/2026** (décision d'Aurélien D1, audit du 16/10) : « La force estimée reste, comme progression (page de l'exercice : « Force estimée ≈ 157 kg, d'après 140 × 5 », sa courbe) ; elle sort des records, des médailles, du fil et de l'XP ; les records sont les vraies barres. » Jusque-là, le 1RM estimé (Epley, 3 à 10 reps) était un record médaillé (`un_rm_estime`, « 1RM estimé : ≈ 147 kg. ») : une série moins bonne qu'une autre (100 kg × 10 après 100 kg × 12) pouvait le battre. Plus aucune ligne `un_rm_estime` ne s'écrit dans `records` ; celles d'avant restent (la table est immuable) et **tous les lecteurs les ignorent** (le jeu et le récap de fin de séance par `faits.recordsDuJournal`, le fil par `faits.medaillesDuSocial`, le récap du groupe par `groupe_recap_de`, migration v2_093). La force estimée se lit sur la page de l'exercice (ECRAN-SAISIE §7 bis.15, MOTEUR §16) ;
- **le volume de l'exercice dans la séance** (charge × reps ; au poids du corps, le total de reps), sur la série qui le fait dépasser, une fois, et seulement s'il y a déjà eu une série de cet exercice dans la séance (`volume_seance`) ; *22/10/2026 : le volume de la séance reste un record, partout, la guilde comprise (décision d'Aurélien, revient sur 05 #2 et sur l'exclusion du 14/10). Rare, un fait, sans jugement. Il redevient lu par le jeu, le récap de fin de séance, le fil et le récap du groupe ; seul `un_rm_estime` reste hors records (`faits.js`, `TYPES_HORS_RECORDS`).* ;
- **la plus longue durée, la plus longue distance** (cardio, gainage).
- **23/10/2026, décision d'Aurélien (153) — quatre records de plus, hors des barres** (journal : `allure`, `marche`, `denivele_m`, `etages`, `records.palier_m` ; `v2_109`). Les mêmes garde-fous (séries de travail, toute la vie, une médaille par série, journal immuable). Tous décidés par `recordsBattus` :
  - **l'allure pour au moins N** (course à pied et tapis ; natation ; rameur — la liste des exercices et des paliers est `SPORTS` dans `modele.js`, une seule ; **jamais** le vélo, dehors ou d'appartement, la marche, la randonnée, ni une série sans distance ou sans durée). Allure = durée ÷ distance de la **série entière**, en secondes par unité : course et tapis `s_km` (paliers 1 000 · 5 000 · 10 000 · 21 097 · 42 195 m), natation `s_100m` (400 · 1 000 · 1 500 m), rameur `s_500m` (500 · 2 000 · 5 000 m). Le palier d'une série est le plus grand palier ≤ sa distance (sous le premier : rien). Record si **aucune série passée du même exercice d'au moins ce palier** n'a une allure ≤ (plus vite ou égale) ; sans série passée d'au moins ce palier, rien à battre. **Plus bas = mieux** : seul `recordsBattus` compare `valeur`. Texte : « Record d'allure sur 1 km ou plus : 7:00 /km. » (« sur un semi », « sur un marathon » ; natation et rameur en mètres), gris « Avant : 7:13 /km, le 19 janv. » ;
  - **la première fois sur une marche** : la première série de travail d'un exercice d'échelle dont le rang est plus haut que tout rang déjà fait sur son échelle (au moins une marche déjà faite) — « Première fois : Tractions Lestées. », gris « Avant : Tractions, depuis le 5 févr. » ; **une habileté** (`nature = habilete`) faite pour la première fois, toute échelle, même sans marche d'avant — gris « Une habileté. ». **Jamais à la toute première séance de la personne dans l'app**, une seule fois par exercice. `valeur` = le rang, `ancien` = le rang d'avant ;
  - **le plus gros D+, le plus d'étages** : la règle de la plus longue distance, sur `sets.denivele_m` et `sets.etages` — « Record de D+ : 920 m. », « Record d'étages : 72. », gris « Avant : … » ;
  - ni le journal ni les faits ne rattrapent le passé : les nouveaux types ne s'écrivent que le jour même (les faits calculés les montrent). La guilde les compte (`guilde_semaine`, v2_109).

**Pas de « meilleure série » (charge × reps)** : elle récompense les séries légères et longues (celle d'Aurélien au couché : 60 kg × 20, en 2024) ; en septembre 2026, elle n'ajoutait aucune médaille.

**Ce qui compte.** Seulement les séries **de travail validées** : ni chauffe, ni dégressive, ni échec. Une série se compare aux séances antérieures **et** aux séries déjà validées de la même séance.

**Deux garde-fous.**
- **Pas de médaille à la première séance d'un exercice** : il n'y a rien à battre.
- **Machines, poulies, haltères et Smith** : comparés sur **les 12 derniers mois** — la même liste de matériels et la même fenêtre que §10.2 (un seul câblage) : d'une salle à l'autre, les piles et les haltères changent. La salle ne sert pas : elle ne se déclare qu'à la fin de la séance (relevé 55-0). À la barre et au poids du corps, toute la vie ; la durée et la distance, toute la vie.

**Une médaille par série**, même si elle bat plusieurs records : la phrase les nomme tous, dans cet ordre — le cap rond ou la charge pour N reps, la charge la plus lourde (si elle n'est pas déjà dite), le volume de la séance, la durée et la distance (16/10/2026, D1 : plus le 1RM estimé). La ligne grise dit le record d'avant et sa date (« le 15 sept. », l'année si elle diffère).

**Le journal des records** (chantier 58, 07/10/2026 ; migrations `v2_061` et `v2_062`). Chaque record battu s'écrit **une fois**
dans la table `records` : une ligne par série et par type (§9.23 : charge pour au moins N reps ou reps à charge, charge
la plus lourde, cap rond, volume de la séance, durée, distance ; le 1RM estimé jusqu'au 16/10/2026, D1), avec sa valeur, la charge d'un record « reps à charge »,
l'unité d'un record de volume (kg ou reps), l'ancien record et sa date, « sur 12 mois » pour un matériel de salle, et la date où il a été battu. **La règle reste celle de la médaille** : le
journal ne calcule rien, il garde ce que la fonction des records (le module des faits) a constaté. Il s'écrit **à
« Terminer »**, par la file d'envoi, pour les séries de la séance ; un envoi répété ne crée pas de doublon. L'historique
d'avant le journal est **rempli une seule fois par l'app**, avec la même fonction, au premier démarrage qui trouve le
journal vide pour ce compte. Une ligne écrite **ne se modifie jamais** ; elle disparaît avec sa série (supprimée, ou
corrigée en Édition : type, charge, reps, durée ou distance) ; l'app réécrit alors les records de cette séance. Les lecteurs (le jeu, plus tard le social) lisent le journal, jamais un recalcul.

**Où.** À la validation de la série, **sous la rangée de la série** (la phrase de réaction, au-dessus de la ligne suivante, parle de la suite ; la médaille parle de cette série : les deux cohabitent). Dans le **récap de fin de séance** (ECRAN-SAISIE §7 septies.4 bis, décidé le 11/10/2026 : il remplace « il n'y a pas d'écran de fin de séance »), la liste des records du jour (sans record, pas de bloc : le coach ne commente pas ce qui n'est pas arrivé) ; la feuille « Terminer la séance » ne les montre plus. Dans l'onglet Progression et la vue d'un exercice (ECRAN-SAISIE §7 bis.14 et §7 bis.15).

**Une seule source.** La charge pour au moins N reps se lit sur **la table par reps cumulée** (ECRAN-SAISIE §7 bis.16 : « cumulée, jamais brute ») ; la médaille, le tableau des records, le « record de charge » de la vue d'exercice et le bloc Records de l'onglet lisent tous la même fonction. L'ancien record se lit sur l'historique sans la séance en cours, plus les séries déjà validées de la séance. La date d'un record est le début de sa séance. Les explorations comptent (décision du 02/10/2026).

**Le tableau des records d'un exercice** : la charge pour au moins 1, 3, 5, 8 et 10 reps, à une date donnée, avec le même périmètre que la médaille ; affiché aujourd'hui, il y a 6 mois et il y a 1 an. **Un record ne baisse jamais** : le tableau ne montre jamais de recul, même en sèche ; l'écart s'écrit en couleur du coach quand il monte, rien quand il est nul. Pas de rouge. **Sauf la fenêtre de 12 mois** des machines, poulies, haltères et Smith : leurs records (le tableau, le « record de charge » de la vue d'exercice) se lisent sur 12 mois, et l'affichage le dit (« sur 12 mois ») — un vieux record peut en sortir ; on ne le présente jamais comme un recul (précisé le 06/10/2026, #371).

**Le rapport au poids** : la charge de travail (§8) divisée par la pesée la plus récente **de moins de 14 jours**, au centième ; sinon rien (« Pèse-toi pour voir ce rapport. »).

**Le bilan du mois** : séances, séries de travail, volume (charges positives), jours d'entraînement, records, séries par muscle comparées au mois d'avant — **comptées comme le bloc Volume** (REGLE-VOLUME : un muscle principal compte la série entière, un secondaire pour moitié, un stabilisateur pour un quart ; une seule fonction, précisé le 06/10/2026, #371), exercices les plus faits, et **les paris du coach** vérifiés et tenus (tenu = observé ≥ prédit), dits en « Sur 10 paris vérifiés, le coach en a tenu 9. » — ramenés à 10 dès 10 paris vérifiés (arrondi au plus proche), sinon les chiffres tels quels (« Sur 7 paris vérifiés, le coach en a tenu 6. »), rien sans pari vérifié. **Le temps d'entraînement** n'apparaît que si toutes les séances du mois ont une heure de fin. *Remplacé par la story du mois (98, BILANS-V1) ; le 16/10/2026 (audit du 16/10, 04 #13, #14), le code de l'ancien bilan qui n'était plus lu (jours, temps « tout ou rien », exercices les plus faits, paris) est retiré : ces faits se lisent dans la story (`THBilans`).* Aucune couleur de jugement, aucune phrase sur l'assiduité (CADRAGE).

**Référence** : `records55.py` ; cas `cas_records55.json`.


### 9.24 La semaine qui déraille — décidée le 15/10/2026 (chantier 99)

> **Le coach parle du plan, jamais de la personne. La référence est toujours le programme.**

**Les décisions d'Aurélien (15/10/2026), mot pour mot.**
1. Seulement avec un programme à jours prévus. Le coach s'en rend compte à l'ouverture de l'app après le jour manqué, jamais par une notification.
2. Une carte, sans reproche, qui parle du plan, jamais de la personne (« Il reste Jambes à placer cette semaine. » ; texte d'origine du 15/10 : « Jambes n'a pas eu lieu mardi. », remplacé le 27/11, voir le delta), avec trois choix : « Jambes aujourd'hui · la suite se décale » / « Répartir ses séries dans la semaine » / « Garder Pull, comme prévu ». Le coach met en avant celui qui garde le mieux le volume de la semaine et dit pourquoi en une ligne ; le choix reste à la personne.
3. Récupération, comptée en jours du calendrier, sans l'heure : jamais les mêmes muscles primaires le lendemain ; possible le surlendemain (J+2) ; débutant (niveau du questionnaire) : J+3. Un choix qui enfreindrait cette règle n'est pas proposé (le décalage comme la répartition).
4. Répartir : les séries de la séance manquée se répartissent sur les séances restantes de la semaine, un exercice choisi pour chaque séance qui ne recharge pas ce que cette séance fatigue déjà (muscles primaires et stabilisateurs, ex. pas de squat ni de soulevé après le rowing penché : lombaires), et dans la durée habituelle de la personne (questionnaire). Priorité au muscle le plus en retard sur son volume habituel de la semaine (relevé par muscle). Ce qui ne rentre pas est laissé.
5. Fin de semaine, plus la place de décaler : « Ajouter à la séance du jour » (un exercice, même règle que 4) ou « Non merci ».
6. Le bloc garde son calendrier (§9.22) ; le décalage ne fait que déplacer une routine dans la semaine ; rien n'est reporté à la semaine suivante.
7. « Garder … comme prévu » est respecté ; la question n'est posée qu'une fois par séance manquée. Deux séances manquées : une seule question, sur le muscle le plus en retard.
8. Jamais : un compteur de séances manquées, un mot sur l'assiduité, une mention dans les bilans.

Une décision de la personne (décaler, répartir) ne s'efface jamais en silence : si elle modifie une routine ou un plan, c'est pour cette semaine seulement, et elle se lit dans la séance (« ajouté : vient de Jambes » ; d'origine « séance manquée de mardi », remplacé le 27/11).

**Répartir, règle corrigée (Aurélien, 15/10/2026).** Elle remplace « ne recharge pas ce que la séance fatigue déjà » dans le cas où la séance d'accueil travaille les mêmes muscles. Dans une séance qui travaille déjà le muscle, le coach peut ajouter des séries de la routine manquée tant que ce muscle reste sous 10 séries dans la séance (séries pondérées comme le relevé), sans dépasser la durée habituelle ni la récupération en jours (J+2, J+3 pour un débutant). Il ne duplique pas un mouvement principal déjà présent : il prend d'abord les exercices de la routine manquée qui ne sont pas déjà dans la séance (exemple réel, programme Sèche du compte A : Bas A manqué, vendredi Bas B reçoit Presse 3 + Extension Jambes 3 + Mollets 1, ~85 min sous 90 ; pas de squat ajouté, le squat avec pause y est déjà). Dans une séance d'un autre groupe, la règle actuelle s'applique (pas d'exercice dont les muscles primaires ou stabilisateurs chargent ce que la séance fatigue déjà). Plusieurs exercices par séance sont maintenant permis dans cette limite.

**Un fil (Aurélien, 15/10/2026).** La référence de la carte et de la répartition est TOUJOURS le programme (les séries que prévoient ses routines), jamais l'historique. Le coach ne dit jamais « moins que d'habitude » et ne propose jamais plus que ce que prévoit la routine manquée. La « semaine » = les routines du programme qui ont un jour.

**Les jours prévus** (`routines.jours`, `v2_084` : `smallint[]`, 1 = lundi … 7 = dimanche, NULL = sans jour). La migration les remplit seulement pour les noms qui commencent exactement par « <Jour> — » ; le générateur les écrit à la création d'un programme, par la même règle (`THDeraille.jourDuNom`), en gardant le préfixe du nom. Lus, écrits et relus comme les autres colonnes de routines ; un renommage ou un réordonnancement ne les touche pas. Une routine sans jour n'est jamais concernée. Pas d'écran pour poser les jours à la main (noté pour plus tard).

**Ce que le code en a fait (99, choix tranchés).**
- **Une séance « a eu lieu »** quand une séance de la semaine (lundi → aujourd'hui, jour civil local) porte sa routine (`sessions.routine_id`) ; une routine prévue deux fois compte ses séances dans l'ordre des jours. Une séance hors routine ne remplace pas une routine prévue, mais compte pour la récupération (ses muscles principaux).
- **Le muscle le plus en retard** : le volume prévu par le programme pour la semaine (la règle du volume, 1, ½, ¼, sur les séries de travail des routines à jour), moins le volume fait cette semaine (`faits.semaineDuProgramme`). C'est la lecture de « volume habituel de la semaine » (décision 4) imposée par le fil : le programme, pas l'historique. La phrase de fin de semaine dit les deux chiffres : « Deltoïde antérieur : 0 série cette semaine ; ton programme en prévoit 10. »
- **Le décalage** : la séance manquée passe aujourd'hui ; chaque séance suivante glisse au jour suivant tant qu'elle se heurte à la précédente, et s'arrête au premier jour libre. Proposé seulement si rien ne passe dimanche et si chaque séance déplacée respecte la récupération (contre les séances faites des 14 derniers jours et les autres séances prévues).
- **La répartition** (règle corrigée du 15/10/2026) : pour chaque séance prévue d'aujourd'hui à dimanche, dans l'ordre des jours, autant d'exercices de la routine manquée que la règle le permet, chacun avec au plus les séries de travail que la routine prévoit (ni chauffe, ni série de plus ; une partie seulement si la durée l'exige). « La séance travaille déjà le muscle » : l'exercice a un muscle principal en commun avec elle ; alors chacun de ces muscles reste ~~**strictement sous 10**~~ **au plus à 11** séries pondérées (1, ½, ¼) dans la séance, ajouts compris. Sinon, aucun de ses muscles principaux ou stabilisateurs n'est déjà principal ou stabilisateur de la séance. **Le plafond se compte ajouts compris** (précisé le 16/10/2026, audit du 16/10, 01 #2) : un muscle principal que la séance **ou un exercice déjà ajouté** travaille reste sous le plafond — lu sur la séance d'origine seulement, Presse 5, Hack 5 et Extension 5 d'une séance Jambes manquée passaient l'un après l'autre dans un Pull (15 séries de quadriceps) ; désormais Presse 5 + Hack 5 + Extension 1 = 11. « Même groupe » et « ce que la séance fatigue » restent ceux de la séance prévue : un ajout ne lève pas la garde de la décision 4 (le leg curl ajouté à un Pull n'y fait pas entrer le soulevé roumain ni le squat après le rowing : lombaires). **Le plafond par séance, unifié le 16/10/2026** (audit du 16/10, 01 #4) : une seule constante, celle du générateur (QUESTIONNAIRE §5 quater, G4 : « au plus ~11 séries », Remmert, Pelland et al. 2025 ; `THGenerateur.PAR_SEANCE`), lue ici et là-bas. Les deux specs se contredisaient (« strictement sous 10 » ici, décision du 15/10 ; « au plus 11 » au générateur) : le générateur l'emporte, **à reconfirmer par Aurélien**. Le cas réel de Bas B (9 séries de quadriceps) ne change pas. « Un mouvement déjà présent » : le même exercice, ou le même `mouvement` au catalogue (le squat et le squat avec pause sont un même mouvement) ; il n'est jamais ajouté. Toujours : la récupération, et l'estimation de la séance (§9.18) sous la durée visée (`duree_seance_min` ; sans durée déclarée, pas de limite). Parmi les candidats, celui du muscle le plus en retard, puis l'ordre de la routine. La fin de semaine (décision 5) garde un exercice.
- **Mis en avant** : celui qui garde le plus de séries de la routine manquée ; à égalité, le décalage. La ligne : « Mis en avant : il garde les 10 séries de Jambes. » ou « … il garde 3 des 10 séries de Jambes. » « Garder » n'est jamais mis en avant.
- **La fin de semaine** : aucune séance prévue après aujourd'hui. Aussi quand ni le décalage ni la répartition ne sont possibles (précisé le 16/10/2026, audit du 16/10, 01 #10 : les deux cas sont une seule carte, qui dit les deux chiffres ; le second omettait la première phrase. Avec les règles d'aujourd'hui il ne trouve d'ailleurs jamais d'exercice : la répartition essaie déjà la séance du jour en premier, avec les mêmes entrées). Sans séance prévue aujourd'hui, ou sans exercice qui passe la règle 4 : pas de carte (une carte sans choix utile serait un reproche).
- **Deux séances manquées** : la question porte sur la routine dont un muscle principal a le plus grand retard ; toutes les séances manquées ouvertes sont marquées comme posées.
- **Le nom montré** est celui de la routine sans son préfixe de jour (« Mardi — Jambes » → « Jambes »).
- **Ce que la personne décide** est en base (`semaine_choix`, v2_085 : `user_id`, `semaine` = le lundi, `routine_id`, `choix` ∈ decaler / repartir / garder / ajouter / non, `detail` jsonb, `cree_le` ; clé (`user_id`, `semaine`, `routine_id`) ; RLS propriétaire) : une ligne par séance manquée de la carte, la séance de la question portant le détail (le planning décalé, les exercices ajoutés). L'app l'écrit par la file d'envoi (un `upsert` sur la clé, jamais en direct), le relit au démarrage (les deux dernières semaines) et le garde aussi en cache local pour le hors-ligne ; la plus récente gagne par clé. Rien n'est écrit dans une routine. Un exercice ajouté porte sa mention dans la séance et n'est jamais proposé à l'écriture dans la routine par la question de fin.
- **En « Juste un carnet »** (profil), le coach se tait : pas de carte.
- **Le module** : `v2/js/deraille.js` (`semaineQuiDeraille`, `decider`, `ajoutsDuJour`, `bandeDeLaSemaine`), pur. La carte vit avant toute séance : elle n'est pas une décision de `planDeSeance`. Un exercice ajouté entre dans la séance comme les autres, et le plan le coache comme les autres.

**Maquette** : `v2-atelier/maquettes/maquette-semaine-deraille-v3.html` (validée le 15/10/2026). **Tests** : `tests/unit/v2-deraille.test.js` ; banc : section `deraille`.

**Delta du 27/11/2026 (décision 77 du fondateur, « la semaine qui déborde », amélioration 2) — la carte parle au futur.** Le delta CADRAGE du 20/11 interdit « manqué » ; trois phrases du 15/10 nommaient encore une absence. Elles disent maintenant ce qui reste : titre « Il reste Jambes à placer cette semaine. » ; trace « Jambes : semaine gardée comme prévue. » ; mention en séance « ajouté : vient de Jambes ». Aucune phrase ne nomme un jour passé, « manqué » ni « n'a pas eu lieu ». La détection, les choix et leurs règles ne changent pas. Le nom de la routine d'origine (`de`) s'écrit dans le `detail` jsonb de `semaine_choix` avec l'ajout (même écriture, une clé de plus, aucune colonne) ; une ligne d'avant le 27/11, qui ne l'a pas, se lit « ajouté : vient d'une autre séance ». Tests : `tests/unit/v2-deraille.test.js` (inversés) ; banc : section `deraille` (D99).

**Delta du 27/11/2026 (décision 77, amélioration 5) — « Moins en ce moment » ne reçoit pas « Répartir ».** Quand le profil dit `temps_reponse = 'moins'`, la carte ne propose ni « Répartir ses séries dans la semaine » ni, en fin de semaine, « Ajouter » : le coach n'ajoute pas d'une main ce que « J'ai peu de temps » (§9.18) coupe de l'autre. Il reste « décaler » et « garder » ; sans décalage possible, il n'y a pas de carte (une carte sans choix utile serait un reproche). `semaineQuiDeraille` reçoit `tempsReponse` (`profil.temps_reponse`, passé par `entreeDeLaSemaine`) et le lit par `Moteur.disaitMoinsDeTemps`, la fonction que lit aussi `reponseDeTemps` : une déclaration lue, rien déduit des séances écourtées. Les autres réponses (max, varie, marge, vide) ne changent rien. Ni la détection ni la règle de coupe de §9.18 ne changent ; aucune colonne, aucune écriture nouvelle. Pas de nouvel invariant : la règle se prouve par `tests/unit/v2-deraille.test.js`.

**266 (07/11/2026, décision d'Aurélien) — annuler un choix.** Chaque choix de la semaine reste lisible sous la bande (« Haut B réparti : vendredi et samedi. », « Bas B : hip thrust ajouté samedi. ») avec « Annuler » tant qu'aucune séance qu'il porte n'est commencée (une séance de la semaine, commencée après le choix, sur une routine qu'il touche ; pour « Garder » et « Non merci », n'importe quelle séance) ; une séance déjà faite garde ce qu'elle a fait. Annuler écrit, par la file, une ligne `choix = 'annule'` par clé du choix (même `semaine`, même `routine_id`, `detail.avant` = le choix d'avant) : la plus récente gagne partout (`fondreChoix`), la question revient. Pas de DELETE : `choixAReposer` (178) renverrait la ligne effacée depuis un autre appareil. Base : le CHECK `semaine_choix_choix_check` accepte `annule` (migration Claude.ai, `V2-137-SEMAINE-CHOIX-ANNULE.sql`). Lecture : `Deraille.choixDeLaSemaine` ; écriture : `Deraille.lignesDAnnulation` (`poserChoixDeSemaine`).


> **Delta du 27/11/2026 (« La semaine qui déborde », amélioration 6) — une seule notion, « la séance d'aujourd'hui ».** Après « {Routine} aujourd'hui · la suite se décale », l'accueil montre CETTE routine : « Prochaine séance » lit d'abord le planning décalé (`Deraille.routineDuJour`, pure : la routine que `etat.planning` place au jour courant, dans la semaine courante, routine vivante, aucune séance commencée aujourd'hui), puis seulement, à défaut, `Routines.routineSuivante` (la routine qui suit la dernière faite). UNE fonction câblée, `laSeanceDAujourdhui` (`app.js`), lue par la carte ; « Démarrer » et « J'ai peu de temps » en reçoivent l'identifiant, et la séance qui démarre porte les ajouts de la semaine de cette routine (`avecLesAjoutsDeLaSemaine`, inchangé). Une annulation (266) rend le planning, donc la main à `routineSuivante`. En « Juste un carnet », aucun planning n'est lu. La vue « après » de Saisie (`semaineDecalee`, un état de l'écran après le geste) nomme la même routine par construction (testé) ; elle n'est pas un second lecteur de « la séance du jour ». Aucun invariant nouveau : `tests/unit/v2-seance-du-jour.test.js`. 

### 9.25 L'objectif — à l'essai, décidé le 16/10/2026

> **« On essaye avec une date, on enlèvera si c'est pas bien. »** (Aurélien, 16/10/2026)

**Les décisions, mot pour mot** (le plafond et la grandeur du pari précisés par Claude.ai le 16/10/2026) :

« La personne pose elle-même un objectif sur un exercice, en charge × reps (« 150 kg × 1 au squat ») ; le coach ne l'impose jamais. Un objectif par exercice ; elle peut le changer ou le retirer.

Le rythme : le meilleur record « charge pour au moins N reps » (N = les reps de l'objectif, à reps égales, jamais un maximum estimé) aujourd'hui, comparé à celui d'il y a un an (ou au plus ancien s'il y a moins d'un an d'historique), en kg par mois ; plafonné par le seuil « hors littérature » du REFERENTIEL-BORNES, selon l'ancienneté déclarée (moins d'un an : 40 % sur 12 semaines ; 1 à 3 ans : 20 % par an ; 3 à 5 ans : 15 % par an ; plus de 5 ans : 10 % par an ; non renseignée : 20 % par an — table revue le 13/12/2026, voir le delta ci-dessous), converti en kg par mois une fois, à la pose, sur le record d'il y a un an ; ce plafond ne coupe que l'impossible. Il faut au moins 8 semaines d'historique et 3 records à au moins N reps sur l'exercice ; sinon, ou si le rythme est nul : « Pas encore de date. » et aucun pari.

La date : projetée au moment où l'objectif est posé, arrondie à la fin du mois (« Au rythme actuel : fin février. »). Au-delà de 12 mois : « Au rythme actuel : plus d'un an. » et aucun pari. La date affichée est celle du pari, figée : elle ne bouge pas d'une séance à l'autre. Atteint : « Atteint le 12 février. »

C'est un pari, dans `predictions` : module « objectif », grandeur « jours », valeur prédite = le nombre de jours entre la pose et la fin du mois annoncée, écrit quand l'objectif est posé ou changé ; valeur observée = le nombre de jours réellement mis, rattaché à la série qui atteint l'objectif (`set_observe`), écrite quand ça arrive, même après l'échéance. Tenu = observé ≤ prédit ; sans observation passé l'échéance, il est non tenu à la lecture. Un objectif changé ou retiré n'efface pas l'ancien pari : il reste et s'observe comme les autres. Ces paris ne comptent pas dans le total des paris des bilans (« 38/41 ») tant qu'une règle ne l'a pas décidé.

Où : la page de l'exercice (« Mon objectif », jauge depuis le record, la ligne de date), et une ligne dans la story du mois quand l'objectif avance (« Squat : 145 → 147,5 kg, objectif 150. »). Jamais dans les phrases du coach pendant la séance. Jamais « impossible », jamais en rouge.

Exception à « jamais le délai » : la règle d'ECRAN-SAISIE §3.5, §7 bis.15 et ECRAN-PROFIL §2.6 reste en vigueur partout, sauf pour un objectif posé par la personne, à l'essai. »

**Le plafond « moins d'un an », révisé — décision d'Aurélien du 16/10/2026 (D12, audit du 16/10, objectif à l'essai)** : « « moins d'un an » = +40 % sur les 12 premières semaines, puis +20 %/an. » Remplace « moins d'un an : 40 % sur 12 semaines » converti en kg par mois et appliqué jusqu'à 12 mois (≈ 14,5 % par mois, +174 % par an : le plafond ne coupait rien, audit 01 #12). Le plafond a désormais deux temps, comptés depuis la pose : pendant 12 semaines, 40 % du record d'il y a un an sur 84 jours ; ensuite, 20 % par an ; le rythme de chaque temps est le plus petit du rythme personnel et de son plafond. Les autres tranches sont inchangées (1 à 3 ans : 20 % par an ; au-delà ou non renseignée : 15 % par an). Le pari porte les deux temps (`fondement.plafond_apres`, `rythme_apres`) ; le module des paris d'objectif passe en version 2.

**Delta du 13/12/2026 — la table des plafonds, revue (recherche + deux tours de contradicteur, notes : `recherche/PLAFOND-OBJECTIF-2026-12-13.md`).** UNE table, `PLAFONDS` (`objectif.js`), chaque entrée étiquetée : les PLAGES plausibles sont **sourcées** (REFERENTIEL-BORNES §1.2 ; Latella 2020 ; Ferrari 2025 ; Barbell Medicine : entraînés +2 à +6 %/an, bruit de test 3 à 5 %), chaque SEUIL est une **convention** (le seuil « hors littérature » du référentiel, posé au bord haut de sa tranche, 1,6 à 5 fois le haut de la plage, jamais dérivé d'une formule). Valeurs : moins d'un an 40 % sur 12 semaines puis 20 %/an ; 1 à 3 ans 20 % ; 3 à 5 ans 15 % ; **plus de 5 ans 10 % (avant 15 %)** ; **non renseignée 20 % (avant 15 % : on ne coupe que l'impossible, donc le plus permissif des plafonds d'un an complet)**. Le seuil ne dit pas que la date est validée par la littérature : il ne coupe que l'absurde. « 10 ans et plus : 8 %/an » du référentiel n'est PAS appliqué : `profiles.anciennete` n'a que 4 tranches (une 5e exigerait une migration, Claude.ai). Sans objet : le retour après une pause (le record est la table CUMULÉE, le rythme reste nul tant qu'on ne le dépasse pas) et la composition sur plusieurs années (projection limitée à 12 mois). **Point ouvert, non codé** : un plancher en kg pour un débutant à très faible charge (aucune source scientifique, convention de programmes de force) ; l'ancienneté est globale, pas par mouvement. Test : `tests/unit/v2-objectif-date.test.js`.

**Les trois points tranchés ensuite (Claude.ai, 16/10/2026).** Un objectif déjà atteint est refusé, avec le fait (« Déjà fait : 152,5 kg × 3, le 3 mars. »). En « Juste un carnet », l'objectif et la jauge s'affichent, mais ni la date ni le pari. **Au retour en Progresser** (précisé le 16/10/2026, audit du 16/10, 01 #11, prompt 122 : « la date se calcule au retour en Progresser, une seule fois, pari posé à ce moment ») : un objectif posé en carnet reçoit sa date à l'instant où l'intention repasse en Progresser, comme à une pose (même règle, même plafond, la salle comprise), et son pari est posé à cet instant (sa pose et ses jours comptent de là) ; la ligne garde sa pose et son départ (la jauge, la série qui l'atteint). Une fois : la ligne n'est plus « carnet » ensuite. Atteint entre-temps : rien (« Atteint le … »). Sans ce calcul, la page disait « Pas encore de date. », qui veut dire « pas assez d'historique ». La contrainte `predictions_observation_coherente` n'est pas étendue : l'observation se rattache toujours à une série.

**L'objectif lit Ma salle (16/10/2026, audit du 16/10, 01 #3 ; choix du prompt 122 : « refuser à la pose avec le fait »).** Un objectif sur un exercice à barre fixe ou aux haltères (§10 bis), au-delà de la plus lourde de la salle déclarée, est refusé à la pose, avec le fait : « Ta salle va jusqu'à 30 kg en barre EZ. », « Ta salle va jusqu'à 2 × 40 kg en haltères. » — sans quoi le pari porterait sur une charge que le coach s'interdit de proposer. Aussi en « Juste un carnet ». Une charge entre deux charges de la salle (27,5 kg entre les barres de 25 et 30) n'est pas refusée : elle s'atteint à 30. La salle en vigueur se juge comme au §10 bis sur la plus lourde série faite : à la barre, au-delà de la plus lourde barre fixe, c'est une barre qu'on charge, et rien n'est refusé. Sans salle déclarée, rien ne change. Un objectif posé avant la déclaration de la salle reste tel quel (la date est figée).

**Ce que le code en a fait (109, choix validés le 16/10/2026).**
- **Le module** : `v2/js/objectif.js` (`projection`, `pariDe`, `vue`, `observationDe`, `estTenu`), pur, déclaré à la garde d'architecture ; l'identifiant du pari, `THMoteur.idDObjectif` : UUID v5 sur `objectif|exercice|instant de la pose` (l'instant, pas le jour : deux poses le même jour sont deux paris). Le record se lit par `Modele.recordsDeLExercice`, la fonction de la médaille et du tableau des records — même périmètre (12 mois pour un matériel de salle).
- **« 3 records à au moins N reps »** : trois hausses de la table cumulée à N reps ou plus sur la vie de l'exercice, la première série comprise. **« 8 semaines d'historique »** : depuis la première séance de l'exercice. **« Le plus ancien »** : la première hausse, quand l'exercice a moins d'un an ou rien à N reps ou plus il y a un an. Un mois = 365,25 / 12 jours. « Au-delà de 12 mois » se juge sur la date projetée ; l'échéance est le dernier jour de son mois ; les jours se comptent au calendrier, du jour de la pose.
- **Une seule ligne de date** sur la carte, selon le cas : « Au rythme actuel : fin février. » (suivie, en gris, de « C'est un pari du coach : on verra s'il tombe juste. », maquette), « Au rythme actuel : plus d'un an. », « Pas encore de date. », ou « Atteint le 12 février. » — un fait, montré aussi en « Juste un carnet ». L'année n'est dite que si le mois annoncé est celui d'aujourd'hui, un an plus tard. Rien en « Juste un carnet » sinon.
- **150 (23/10/2026, décision d'Aurélien) — le pari figé, et la date « au rythme d'aujourd'hui ».** La ligne du pari devient « Le pari du coach : fin avril. » suivie, en gris, de « Posé le 16 oct. On verra s'il tombe juste. » (`objectifs.pose_le` ; l'année seulement si elle diffère d'aujourd'hui) ; sa date ne bouge jamais. Sous elle, séparée d'un trait fin, une ligne **recalculée à chaque rendu** : « Au rythme d'aujourd'hui : fin février. » — un **second appel** de `projection` (la seule règle), à la date d'aujourd'hui, mêmes séances, même salle, mêmes options. États : même mois que le pari → « toujours fin avril » ; autre mois → « fin février » ; `plus_d_un_an` → « plus d'un an » ; `pas_encore` → « pas encore de date » ; tout autre état (`deja`, `hors_salle`, `carnet`, `elastique`) → pas de ligne. **Rien n'est écrit** (ni pari, ni ligne, ni file). Pas d'écart chiffré, jamais en rouge. Jamais en « Juste un carnet », une fois l'objectif atteint, ni sans pari (la carte reste « Au rythme actuel : plus d'un an. » / « Pas encore de date. »), ni dans les phrases du coach.
- **266 (07/11/2026, décision d'Aurélien) — l'objectif sans date reste suivi.** La jauge et « Aujourd'hui : 130 kg × 1 · 82 % du chemin » (la part de la jauge) restent affichées. Au-delà de 12 mois : « Pas de date : à ton rythme actuel, plus d'un an. » puis, en gris, « Je te dis dès que ça passe sous les 6 mois. Pas de pari tant qu'il n'y a pas de date. » ; « Pas encore de date. » est suivi de « Je te dis dès qu'une date passe sous les 6 mois. ». À chaque rendu, sans rien écrire, un second appel de `projection` : une date à 183 jours ou moins donne « Au rythme d'aujourd'hui : fin avril. Ça passe sous les 6 mois. » et le geste « Parier sur fin avril » (jamais un pari automatique : le rendu ne s'écrit pas). Le geste pose le pari (module objectif, comme à une pose) et réécrit la ligne (`date`, échéance, pari) en gardant sa pose et son départ (`ligneQuandUneDateArrive`, patron de `ligneAuRetour`). Pourquoi 6 mois et non 12 : une hystérésis — une projection qui oscille autour de 12 mois ne fait pas naître un pari. Jamais un maximum estimé (la maquette disait « ≈ 131 kg estimés » : écarté).
- **La jauge** va du record « au moins N reps » de la pose à l'objectif ; sous elle, « Aujourd'hui : 145 kg × 1 » (le record d'aujourd'hui, à au moins N reps). La jauge est dans la couleur du coach, la ligne en texte ordinaire : jamais de rouge.
- **Atteint** : la première série de travail de l'exercice, à la charge de l'objectif ou plus, pour ses reps ou plus, faite après la pose (sa validation, sinon le début de sa séance). L'observation s'écrit à « Terminer » et à la synchronisation (une séance importée), par la file, derrière la séance de la série ; elle n'est jamais retirée par l'app : une série effacée vide l'observation en base (`sets_efface_observation`), et une autre série qui atteint l'objectif la reprend.
- **Le pari** : `exercise_slug` vide (l'exercice dans le fondement, comme l'escalier), pas de `seance` dans le fondement ; il ne vit pas dans `local.predictions` (le circuit des paris de la séance) mais à part. Les bilans ne comptent que les paris de consigne ; le score de guilde les ignore aussi.
- **157 (24/10/2026, décision d'Aurélien) — l'objectif part toujours après son pari (la file d'envoi).** `ecrireObjectif` pose l'entrée `objectifs` avec `depend` = l'id du pari et `alaFin` (reposé hors ligne, l'objectif passe derrière le nouveau pari ; un pari refusé définitivement retient l'objectif). Un 23503 sur `objectifs` n'est plus un refus définitif : l'objectif attend tant que son pari est en file, et s'abandonne (raison en console) quand le pari n'y est plus. « Juste un carnet » (sans pari) : inchangé. Prépare la clé étrangère `objectifs.pari_id` (Claude.ai). Tests : `tests/unit/v2-file-objectif-pari.test.js`.
- **167 (24/10/2026, décision d'Aurélien) — l'objectif refusé : lire la vraie raison.** Un 23503 sur `objectifs` ne vaut « le pari manque » que si le `message` ou les `details` citent le pari (`/pari/`), comme `seanceDisparue` lit `/session/` ; toute autre clé (utilisateur, exercice) reste un refus ordinaire, visible. Un objectif qui attend un pari sorti de la file sans monter est réévalué par `prochaine` ; s'il est encore refusé pour le pari, il part SANS pari (`pari_id` null, le choix de l'utilisateur tient), puis « refusé » visible si la base le refuse. Retirer un objectif de la file remet sa dépendance à zéro. L'objectif n'est donc plus jamais abandonné en silence.
- **Les objectifs exclus** : un exercice au poids du corps, avec une aide, en durée ou en distance — un objectif se pose en charge × reps, à charge positive. Le même objectif reposé tel quel ne change rien (la date ne bouge pas).
- **La table** `objectifs` (migration proposée `v2_089`) : `user_id`, `exercise_slug`, `charge_kg`, `reps`, `pose_le`, `depart_kg`, `projection` (`date` / `pas_encore` / `plus_d_un_an` / `carnet`), `echeance`, `pari_id` ; clé (`user_id`, `exercise_slug`), RLS propriétaire ; écrite par la file (un `upsert` sur la clé, ou une suppression). **À la synchronisation (139)** : la lecture des objectifs partie avant un geste (poser, changer, retirer) ne le remplace pas — une version des gestes (`versionObjectifs`, comme `versionProfil`) écarte cette lecture si elle a bougé, et un geste déjà dans la file quand la lecture est partie (son envoi a pu arriver en base après elle) garde la ligne de l'appareil ; la synchronisation suivante relira la base. **Sans la migration**, la lecture répond « table absente » (PGRST205) : la carte ne s'affiche pas, rien ne part vers elle.
- **La story du mois** : la ligne « Squat : 145 → 147,5 kg, objectif 150. » attend la story du mois — la story est fusionnée (PR #433), la ligne de l'objectif n'y est pas encore (`annee.js` et `bilans.js` ne lisent aucun objectif ; relevé par l'audit du 16/10, 06 #18) — notée pour après.

**Maquette** : `v2-atelier/maquettes/maquette-salle-objectif-v1.html`, écrans 3 et 4 (validée le 15/10/2026 ; l'écran 3 n'affiche qu'une ligne de date). **Tests** : `tests/unit/v2-objectif-date.test.js` ; banc : section `mon-objectif`.


**Delta du 02/12/2026 (Q52, l'échéance passée)** : quand l'échéance d'un objectif à date est PASSÉE (fin de mois antérieure au jour civil d'aujourd'hui), `ligneDeDate` (`objectif.js`) n'écrit plus « Le pari du coach : fin avril. » (ambigu) mais « Fin avril 2027 est passée : pas encore. » : le mois, l'année toujours, et « pas encore » (VOIX) ; jamais « raté ». La ligne « Au rythme d'aujourd'hui : fin juin. » (`ligneDuRythme`) suit, inchangée. Le pari reste celui de la pose : `objectifs` et `predictions` immuables, seule la lecture change. Échéance future ou du jour : rien ne change. Aucune décision du coach, aucun invariant.

### 9.26 L'effort visé — « réserve N » (ex-« garde-en N ») — décidé le 23-24/10/2026 (chantier 154)

> **Delta du 20/11/2026 (revue des règles, VOIX « Un mot par notion »).** La marge visée sur la dernière série se dit **« réserve N »** en en-tête et **« N en réserve »** dans les phrases (« vise 1 en réserve ») ; une réserve visée de **0** se dit **« jusqu'au bout »** (jamais « réserve 0 », jamais « sans marge »). Aucun calcul ne change : `reserveAffichee`, les plafonds et I216/I232/I241 sont ceux d'avant ; seuls les mots changent. Là où ce texte dit encore « garde-en N » ou « garde N », lire « réserve N ».

**Pendant le plafond après un zéro (13/11/2026, PR 4b, §9.42 bis).** La consigne `tenue_apres_zero` n'a ni effort visé ni réserve visée (`x.reserveVisee === null`, I154/I155) : la ligne est le palier tenu, rien n'est « à viser ».

**Pendant une semaine allégée ou une décharge — 24/10/2026, décision d'Aurélien (chantier 165).** Ni « garde-en N », ni « Il t'en restait combien ? » : la consigne allégée est « loin de l'échec ». Une réserve notée pendant (ressenti, RPE) **n'est jamais comptée** par cette règle, ni la semaine même ni après (la séance allégée n'est pas une référence, §9.22) : un « 3 et + » en décharge ne pose pas de test la séance suivante. I59.

> **« Effort visé avant l'IA. »** (Aurélien, 23/10/2026 18 h 53 ; « ok pour tout », 24/10/2026 1 h 05)

Jusqu'ici le coach prescrivait des reps, jamais une réserve : 85 paris sur 100 tombaient pile parce que la personne fait ce qu'il demande, et il n'apprenait presque jamais que « c'était facile ». Un coach dit « 125 kg × 8, garde-en 1 ». Recherche : `RECHERCHE-EFFORT-VISE-2026-10-24.md` (la force dépend peu de la proximité de l'échec, l'hypertrophie profite de 0 à 2 en réserve ; l'estimation d'une réserve est juste à environ 1 rep près, et elle sous-estime : Halperin 2021).

**La table** (`reserveVisee({ zone, role, reglage })`, `moteur.js`, une fonction pure) — 24/10/2026, décision d'Aurélien :

| Zone | Prudent | Normal | Franc |
|---|---|---|---|
| Lourd, Mix | **2** *(169 : était 3)* | 2 | 1 |
| Hypertrophie, Volume, Séries longues | 2 | 1 | 0 |

**25/10/2026, décision d'Aurélien (169, « Oui, sans l'option »)** : le Prudent vise **2** en Lourd et en Mix, comme le Normal. À 3, le plafond de la réserve notée (« 3 et + »), toute réponse de 0, 1 ou 2 bloquait la montée, même au haut de la zone, et Halperin 2021 (on sous-estime sa réserve) en faisait un blocage double. La prudence du réglage reste dans son déclencheur à deux séances de suite (§9.8), sans seconde barrière sur la réserve. Rien d'autre ne change dans la table.

Une ligne de **test** : celle de sa zone **moins 1** ; bornée à [0, 3]. `null` sans zone, sans coach (Entretenir, « Juste un carnet », Édition, « J'ai mal »), sur une durée, une distance, une chauffe, une dégressive. Un seul chiffre, jamais une fourchette. *Les bornes sont sourcées, la grille est un choix (aucune table publiée) : à relire sur les réponses réelles dans quatre semaines.*

**Où elle vit.** Dans le plan : `x.reserveVisee` (l'en-tête de l'exercice, une fois, jamais sur chaque ligne) et `x.effortVise` (`{ visee, serie, reponse, demande, effet, phrase }` : la dernière série de travail, la réponse notée, si les puces se posent, la phrase d'après). Dans le **fondement** de chaque pari couvert : `reserve_visee` (aucune colonne neuve ; les bilans pourront séparer « exécuté » et « testé »).

**La réponse.** Les puces « Il t'en restait combien ? » — 0 · 1 · 2 · 3 et + · Passer — sous la dernière série de travail validée d'un exercice dont toutes les lignes de travail sont validées. Elles écrivent le ressenti de la série (`reste_0` … `reste_3_plus`, la même écriture que la feuille de l'effort). « Passer », ou ne rien toucher : rien n'est écrit, aucune réserve présumée. Déjà un ressenti ou un RPE : pas de puces. Jamais bloquant. Le coach doit marcher sans réponse (aujourd'hui : l'effort est noté 11 fois sur 100).

**La règle** (dans `consignePour`, au déclencheur du réglage — §9.8 —, donc dans `planDeSeance` par la consigne figée). Sur la **dernière série de travail** de la dernière séance, faite **au moins au bas de la zone** (la visée d'une ligne n'est pas gardée sur la série : le bas de la zone en tient lieu), avec une réserve notée R (`reserveDeSerie` : le ressenti, ou 10 − RPE, borné à [0, 3] ; « à l'échec » = 0) et une réserve visée V :

- **R ≥ V + 2** → la séance suivante pose le **test** (la charge du dessus), même si le haut de la zone n'est pas atteint ; en **Franc**, cette réponse vaut la preuve « effort facile » **si R ≥ visée AFFICHÉE + 2** (delta 19/11/2026, « Une seule garde », C-2, I234 : `effortVise.visee`, le plancher des populations protégées ; hors population protégée l'affichée vaut la table, rien ne change ; un protégé qui note 2 sur une table à 0 a le test d'un cran, « c'est ce que je visais », §9.26 bis ; `effortVise.preuveFacile` dit que la réponse a compté) (double cran permis, mêmes garde-fous que §9.8 : 10 %). Une seule montée par bloc (§9.14) inchangée. Le fondement porte `effortVise: { effet: 'test', charge, reps, reserve, visee }`. *Delta 19/11/2026 (C-1, §9.30) : sur une série « Au max », R se compare aussi à la réserve DEMANDÉE (`demandee` au fondement) : ni garde quand R l'atteint, ni preuve « facile » sous `demandee + 2`.*
- **R < V** → **pas de montée sur sa foi** (comme « à fond », 68B), même si le haut de la zone est atteint — **une seule fois** (169, ci-dessous). Le fondement porte `effet: 'garde'` (`auHaut`, `deja: false`) — seulement quand cela a retenu une montée qui aurait eu lieu.
- **La sortie — 25/10/2026, décision d'Aurélien (169, « jamais bloqué »).** La garde ne dure qu'**une séance au haut de la zone**. Si la séance **d'avant** de cet exercice (la dernière séance normale : une séance allégée est neutre, §9.22) finissait déjà sa dernière série de travail **à la même charge, au haut de la zone, avec R < V** (l'échec compris, R = 0), et que la dernière séance est **encore** au haut de la zone, à la même charge, avec R < V, alors — pourvu que le déclencheur du réglage (§9.8) joue — le coach **pose un test** au cran au-dessus (le test ordinaire : mêmes règles d'échec et de retour, **un seul cran**, jamais le double cran du Franc), **quelle que soit la réserve notée**. Le fondement porte `effortVise: { effet: 'test', sortie: true, deja: true, … }`. Elle passe **avant** le plafond « pas de test plus lourd après une série à fond » (§17.4, plafond 2) : sans cela, une dernière série toujours à l'échec ne monterait jamais. **Sous le haut de la zone : inchangé** (R < V retient, `auHaut: false`, jamais de test sur cette foi). **Sous le bas de la zone** : la règle ne parle pas (pas de fait, pas de phrase) ; les puces restent, la série peut changer. Le **Franc** n'est pas touché là où il ne bloque jamais (V = 0 : Hypertrophie, Volume, Séries longues) ; en Lourd et en Mix (V = 1), R = 0 garde, puis la sortie joue comme ailleurs.
- **L'éligibilité** (une seule fonction, `effortViseEligible(palier)`, lue par le moteur et par le plan) : la règle ne joue **ni au poids du corps (palier 0) ni avec une aide (palier < 0)**. Alors `x.reserveVisee` et `x.effortVise` sont `null` : pas de « garde-en N », pas de puces « Il t'en restait combien ? ».
- **R = V ou V + 1** → rien ne change (l'erreur de mesure est d'environ 1 rep).
- **La capacité tenue — delta du 20/11/2026 (« Au max » déduit, PR 1 sur 3 ; décision d'Aurélien : variante A de TT-CAPACITE-BARRES, la règle vaut aussi sur les barres ; I252, I252 bis, I254).** Une série de travail dont les **reps SAISIES + la réserve notée ≥ les reps visées + la réserve visée AFFICHÉE** (plancher de barre I241 compris) a fait ce qui était prévu. **UN prédicat**, `Moteur.capaciteTenue({ reps, reserve, vise, visee, apresZero, protegee, repriseLongue })` (registre `GARDEES`). Quand il est vrai : **aucune garde R < V** ; la règle de bord ne garde pas non plus (§9.1.2). *Delta CONTRA-726 B1 : une séance d'avant au haut de la zone, R < V, compte pour la sortie 169 que sa capacité soit tenue ou non (`precedenteAuHautSansMarge` ne lit pas la capacité) : faire plus ne retient jamais plus (6 puis 5 sans marge teste, comme 5 puis 5).* **Les reps visées (C1, décision d'Aurélien du 20/11/2026) : la ligne de travail de la consigne REÇUE par la séance** (`consigneRecue`, celle que l'écran a montrée, recalculée comme la règle de bord la relit, hors calcul prudent ; à la charge de la série), partout : déclencheur des zones, phrase, règle de bord (`visees`) ; **le haut de la zone seulement en repli** (aucune consigne reçue lisible : au-delà de `BORD_PROFONDEUR`, ou une charge autre que la ligne) ; le niveau en repli à la règle de bord. Consigne reçue 100 × 4 (garde 1) : 4, 4, 5 sans marge tient la capacité (aucune garde) ; 6 sans marge dit « 2 de plus que prévu ». **Exclusions** (la garde reste), lues sur la consigne reçue (C4, une seule notion) : après un zéro rep (`Moteur.estApresZero` : `zero_rep`, `tenue_apres_zero`, le silence au plancher), reprise longue (`Moteur.enRepriseLongue`, I206), population protégée (I160) ; en repli sans consigne reçue, le plafond R-A actif au début de la séance AU PALIER de la séance (un zéro à ou sous le palier n'est jamais une limite) et `repriseDe` ; une garde que seule une exclusion maintient le dit (`effortVise.horsCapacite` : `apres_zero` ou `reprise_longue`). **Les barres ne sont pas exclues** (contraire écrit de CONTRA-AUMAX C1, tranchée par Aurélien : sous B, la décision dépend du bit 0/1 de la saisie, et la sortie 169 donne de toute façon le test une séance plus tard). Le coach ne vise jamais l'échec : la visée affichée reste celle de `reserveAffichee`, test compris ; « facile » reste au seuil (`reserveAtteintLeSeuil`, I242), jamais par la capacité.
  - **I252 bis : les reps SAISIES** (`Palier.repsComptees`), jamais les reps prudentes de 68B (`repsPrudentes`) : sinon le calcul prudent (§17.4) rétablit la garde (100 × 6 sans marge compté 5). Le calcul prudent tourne toujours ; c'est la capacité qu'il lit sur les reps saisies, et les quatre plafonds comparent alors deux consignes qui testent.
  - **Les lecteurs de `'max'` et de la garde** : 68B (`repsPrudentes`) — inchangé, la capacité ne le lit pas ; les quatre plafonds §17.4 — inchangés (le plafond 2 rend l'état et le test du calcul prudent, qui teste aussi) ; `fondement.sansMarge` — inchangé (un fait : une série à fond à la charge de la ligne), et I162 tient (« sans marge » jamais comme cause devant une ligne qui monte : le verbe de la consigne est `teste`) ; I162 — inchangé ; la porte (§9.39) — la porte ne se ferme pour « échec » que si reps < visée, or la capacité exige reps ≥ visée + V − R ≥ visée : jamais fermée sur une série qui la tient, par construction ; la réaction au raté — le cas M (pile sur la cible, réserve 0) se lit `!capaciteTenue({ reps, 0, vise, gardeAffichee })` : il ne la tient qu'à garde 0, ce qu'exprimait déjà I232 ; le cas L exige reps < visée (jamais tenue) ; la règle de bord — lit la capacité (ci-dessus). `Palier.cranDeSerie` ne la lit pas (il ne connaît pas la visée) ; son exemption « Au max » et C-1 (I233) restent jusqu'à la PR 2 : I252 et I233 ne se contredisent pas (deux exemptions de la même garde, aucune n'en crée une ; « facile » reste borné par I233 et I234).
  - **Une notion avec `aFondSurLaCible`** (I232, I243, CONTRA-AUMAX C2 bis) : il en est le cas « garde 0 » — `capaciteTenue({ reps, reserve: 0, vise: bas de la zone, visee: 0 })` à garde affichée 0 et réserve 0. Les reps visées y sont le bas de la zone parce qu'à garde 0 la ligne demande la zone, pas une marge.
  - **Ce que le coach dit (I254).** En séance : rien de nouveau (une série au-dessus de la visée se tait déjà, silence O). En fin d'exercice, seulement quand la réserve notée est sous la visée affichée et la capacité tenue (la consigne suivante porte `fondement.capacite = { charge, reps, reserve, vise, visee, barre? }`) : « 100 kg × 7, sans marge : 2 de plus que prévu. » (l'écart aux reps de la consigne reçue ; par `Moteur.annonceDe('effort', { capacite })`, I164) ; **seulement quand le plancher de la barre relève la table** (CONTRA-726 B2, comme `phraseDeLaBarre` ; `barre` en est la marque) : « Sur cette barre, je vise N en réserve. », N = la visée affichée (`visee`) — le soulevé et le couché en Franc Hypertrophie, jamais le squat en Normal (la table vise 2). Jamais avec « je garde », jamais un « bravo » ni une injonction ; l'annonce de la suite dit le test.
  - **Les invariants** (`Plan.verifierCapacite`, `tests/unit/v2-capacite-tenue.test.js`). I252 juge la garde des zones ET la garde de bord (`bord.capacite`). **Recalculé depuis les entrées** : les reps de la série (la dernière série de travail à la charge gardée de `entrees.precedents`, si c'est la séance d'où repart la consigne : I252 bis), la population protégée (`plan.protegee`), le plafond des reps visées (le haut de la zone dans la table) ; I254 : la consigne suivante (`entrees.suites`), la famille (catalogue), la table de la zone, l'écart dit et le chiffre de la visée. **Cohérence avec le fondement seulement** (le plan n'a ni la réserve de la séance d'avant ni la consigne qu'elle a reçue) : la réserve notée, les reps visées (`effortVise.vise`, `bord.capacite.vise`), les exclusions « après un zéro » et « reprise longue » (`horsCapacite`).
  - **Avant / après (Franc, la fois suivante)** : squat visée 5 garde 1, 100 × 6 sans marge : garde → test 102,5 ; 100 × 5 sans marge : garde (inchangé) ; 100 × 7 : garde → test ; soulevé visée 5 garde 2, 180 × 6 sans marge : garde (inchangé, 6 < 7) ; 180 × 7 : garde → test 182,5 ; couché Hypertrophie visée 10 garde 1, 80 × 11 sans marge : garde → test 82,5 ; curl machine 30 × 11 sans marge : test (inchangé). Protégé, reprise longue, après un zéro : la garde reste.
  - **Le double cran à l'échec est voulu** (décision d'Aurélien du 20/11/2026) : une série à l'échec avec beaucoup de reps monte de deux crans par le dépassement (§9.1.2, 186), 68B y comptant déjà une rep de moins — Franc 100 × 8 sans marge pour 5 : un cran ; 100 × 9 sans marge : deux crans.
  - **Aveu.** Une consigne figée avant cette PR peut porter une garde que I252 refuse : sur la prévisualisation, la garde de développement peut le signaler pendant la vérification, ce n'est pas un défaut. I252 ne voit pas la consigne qu'a reçue la séance d'avant : il relit `horsCapacite` pour l'après-zéro et la reprise longue.
- **Jamais pendant la séance en cours** : l'élan et la suggestion d'effort (§17) restent ce qu'ils sont (ils servent une autre situation : une série plus lourde que prévu, en séance).
- Conséquence assumée : avec une réserve plafonnée à « 3 et + », R ≥ V + 2 n'est atteignable que pour V ≤ 1 — Lourd et Mix en Normal (V = 2) et Prudent ne posent jamais de test par la réserve ; ils gardent seulement la règle R < V. *(20/11/2026, §9.26 quater : Normal Lourd et Mix testent désormais à « 3 ou + » ; le Prudent reste exclu.)*

**La visée sur la série de test (169).** Quand la dernière ligne du coach d'un exercice est une ligne de **test**, l'en-tête affiche la visée de la table pour un test (**V − 1**), celle que le moteur compare ; `x.reserveVisee` et I56 la lisent par `roleDeLaVisee`.

**Les invariants** (`verifierPlan`). **I62** *(169)* la garde au haut de la zone ne dure jamais plus d'une séance (une garde au haut porte `deja: false` ; une sortie est un test posé après une première garde, d'un seul cran, au-dessus de la ligne) ; **I63** *(169)* ni puces ni réserve visée sur un exercice où la règle ne joue pas (palier 0 ou négatif) ; **I64** *(169)* la visée du fondement vaut la table et sa charge vaut le palier de la consigne (ce que I56 et I57 annonçaient sans le vérifier). **I56** une réserve visée n'existe que là où le coach parle (un pari, hors Édition, une mesure charge × reps), vaut la table, et l'effort visé de l'écran porte sur la dernière série de travail ; **I57** un test posé « par la réserve » cite dans son fondement la série (charge, reps) et sa réserve, qui vaut au moins la visée + 2 (sauf la sortie, I62), dans l'état `test_propose` ; **I58** une réserve sous la visée n'ouvre jamais une montée (ni test, ni ligne haute, ni double cran).

**La voix** (VOIX-DU-COACH, 24/10/2026) — jamais « bravo », jamais un reproche quand il n'en restait pas assez. L'en-tête : « garde-en 1 ». Après la réponse : R ≥ V + 2 → « 34 kg × 9, il t'en restait 3 ou plus. Au-dessus de ce que je visais : la prochaine fois, on essaie 36 kg. » ; R < V, au haut de la zone → « 30 kg × 10, sans marge. On garde 30 kg : encore une fois au haut de ta zone et je teste plus lourd. » (avec R > 0 : « 100 kg × 5, avec 1 en réserve. On garde 100 kg : encore une fois au haut de ta zone et je teste plus lourd. ») ; R < V sous le haut de la zone → « 130 kg × 4, sans marge. On garde 130 kg la prochaine fois. » ; **la sortie** (169), à la fin de la séance : « Deux fois 30 kg × 10 au haut de ta zone. Prochaine fois : on teste 32,5 kg × 8. » (« ≈ » devant une charge jamais faite, §10.2 bis) et, en tête de la séance du test : « Deux fois 30 kg × 10 au haut de ta zone : aujourd'hui, on teste ≈ 32,5 kg × 8. » ; le « Pourquoi » dit la même chose sans jargon (« Deux séances de suite, 30 kg × 10 au haut de ta zone, sans la marge visée : on teste le cran au-dessus sur la dernière série. ») ; sinon : rien. À la séance suivante, le « pourquoi » du test : « On essaie 36 kg : la dernière fois, 34 kg × 9 avec 3 en réserve. »

**Écarté.** Une grandeur « réserve » dans `predictions` (seulement si un bilan prouve qu'il le faut) ; la visée d'une ligne gardée sur la série (le bas de la zone en tient lieu).


**Le débutant n'est pas arrêté par la garde — 28/10/2026, décision d'Aurélien (180) (D3, C-F5).** Pour une personne dont l'ancienneté est « moins d'un an », la garde R < V (« pas de montée sur sa foi ») est neutralisée : une estimation de réserve y est trop bruitée pour retenir une progression facile. Le test R ≥ V + 2 est inchangé, la question et l'affichage restent. L'ancienneté est gelée avec la séance (`Profil.estDebutant`, option `debutant` de la consigne).

**9.26 bis Le plancher de réserve — delta du 13/11/2026 (chantier « première séance sûre », PR 4a), décision d'Aurélien du 12/11/2026.** *Pour les 65 ans et plus connus, les débutants (« moins d'un an ») et l'objectif Forme, la réserve visée AFFICHÉE ne descend jamais sous 2.* **« 2 » est un choix de prudence, non prouvé pour ces populations** : il correspond au bas de la fourchette « proche de l'échec » des adultes sains (ACSM 2026, source secondaire non relue) ; l'erreur d'estimation du RIR chez les 65 ans et plus (étude 2025, 68 ± 4 ans : RIR prédit 2, il en reste ≈ 4 ; résumé lu) est du même ordre ; on n'écrit pas que les débutants se trompent plus que les autres (non démontré). Une seule constante, `RESERVE_PLANCHER` (`moteur.js`). *Delta 20/11/2026 (lot E, A3, §9.30)* : la dernière série « Au max » du débutant suit le même plancher — le coach ne la pose plus, la marque de la personne est relevée à « en gardant 2 reps » (`Moteur.publicPrudentAuMax`) ; convention de prudence, non démontrée pour les novices (l'exactitude de leur réserve notée est discutée dans la littérature). *Delta 20/11/2026 (capacité tenue, §9.26, I252) : la population protégée est EXCLUE de la capacité tenue — son zéro n'est pas une mesure (Steele 2017) ; la garde R < V reste, sur la visée relevée au plancher.*
- **Un seul prédicat** : `Moteur.populationProtegee({ plus65, debutant, objectif })` = `plus65 === true || debutant === true || objectif === 'forme'` ; calculé une fois par le plan (`plan.protegee`), donné au moteur par l'app (`options.protegee`, `optionsDeConsigne`) ; `plus65` n'est jamais deviné (`Profil.plus65DuProfil`). Les emplois voisins `reglage === 'prudent' || objectif === 'forme'` de la réaction (§9.14) sont une autre notion, non touchés.
- **DEUX fonctions.** `Moteur.reserveVisee` reste **la table** (§9.26), inchangée : elle seule déclenche le test (`R >= table + 2`) et les marges d'estimation (le report de zone lit l'affichée depuis le 19/11/2026, ci-dessous) (grosse série, recul, max du jour). `Moteur.reserveAffichee` = la table relevée au plancher (`min(3, max(2, table))`) ; sur une ligne de test ou haute d'une population protégée : **`null`** (aucun chiffre, donc aucun « garde N », aucun effort visé, aucune question de réserve, aucun pari `reserve_visee` sur cette ligne : la réserve notée sur une série de travail hors test alimente toujours la consigne). Hors population : `reserveAffichee === reserveVisee`, octet pour octet.
- **Où le plancher joue** : l'affichage (« garde-en N », la puce « 6-8 reps · garde N »), le pari (`fondement.reserve_visee` écrit la visée AFFICHÉE ; la table n'est plus écrite pour cette population — un pari déjà écrit n'est JAMAIS réécrit : le plancher n'est pas rétroactif, `predictions` est immuable, et le bilan lit la valeur écrite, ne la recalcule jamais ; `VERSION_CONSIGNE` reste 13), la garde de bord (§9.1.2 : `R < visée relevée`, jamais pour un débutant), la garde d'effort visé (`R < visée relevée`, jamais pour un débutant) et la veille « plus léger » (§9.40 : réserve affichée + 2, 3 au plus — le plafond de 3 rend la différence invisible sur une barre en Lourd). **Où il ne joue pas** : le déclencheur du test (`Rn >= table + 2`), les marges d'estimation. *Delta 19/11/2026 (« Une seule garde », C-3, I235) : le plancher joue aussi dans le **report de zone** (§9.10), comme dans la reprise longue au bas de la zone (§9.9) : une estimation, une réserve. `reportDeZone` reçoit `protegee` (`reportSur`, `consigneNouvelleZone`, `reprisePour` : `protegeeEnCours` ou l'option) et lit `reserveAffichee({ role: 'ligne', protegee })` pour la charge au bas de la zone et pour les reps d'un gros cran ; il écrit la réserve lue au fondement (`report.reserve`), que **I143** relit (une consigne d'avant, sans elle : la table) et que **I235** recalcule depuis les entrées (zone, réglage, population protégée) ; la clé du gel d'une consigne (séance, intention, réglage) ne porte pas la population, donc une consigne figée avant que l'objectif, l'ancienneté ou l'âge changent garde la réserve de la population d'avant : I235 admet l'affichée de l'une OU de l'autre population (contradicteur final, R1, le patron de I64), toute autre valeur est une erreur. Coût : 2,6 à 6 % plus léger au premier passage après un changement de zone, pour les protégés seulement ; hors population, rien ne change (seul le champ `report.reserve` s'ajoute). **Écarté en codant** : la borne de domaine 3-10 reps sur la série SOURCE du report (proposée avec C-3) supprimait tout report estimé depuis une source au-delà de 10 reps (Volume → Lourd, 80 kg × 12 → 95 kg : plus de report) et faisait retomber « Plus léger » (§9.10, `reprisePour`, la douleur) depuis 12 reps sur un autre repli que le report (militaire 20 kg × 12 → 15 kg × 15 : plus obtenu) : un cas réel se dégradait, elle n'est pas appliquée (écart d'Epley au-delà de 10 reps, ≈ 2 % dans le sens risqué, noté).*
- **Ce qu'il protège, dit honnêtement.** Le plancher est surtout un affichage, un pari et une garde : il garantit que la consigne ne demande jamais 0 ou 1 en réserve à cette population. Il ne ralentit la montée qu'une seule fois, de 1 séance au plus, et seulement quand un protégé non débutant note 0 ou 1 ; il ne protège pas de la montée : quand la réserve notée vaut 2 sur une cible de 2, le coach monte (à R = 2 noté par un 65+, la réserve vraie est de l'ordre de 4). Mesuré au rejeu : 65+ Franc, `R = 1` stable, 40 kg × 9 → premier test à la séance 6 au lieu de 5, puis 16 au lieu de 15 (la durée d'un cycle ne change pas) ; `R = 2` stable et `R` alternant 1/2/3 : identique ; réglage Prudent (visée de table déjà à 2) : identique.
- **La voix.** Zone grise, R notée > visée affichée : « 34 kg × 9, il t'en restait 3 ou plus. Au-dessus de ce que je visais : la prochaine fois, on essaie 36 kg. » ; R = visée affichée (le plancher sur une table à 0 ou 1 : le test se déclenche sur la table) : « 34 kg × 9, il t'en restait 2 : c'est ce que je visais ; avec Me pousser, c'est assez pour tester. La prochaine fois, on essaie 36 kg. » (jamais « au-dessus » ; la cause, le réglage, est dite : CONTRA-723 C1). « Me pousser » (Franc) écrasé par le plancher : une ligne du « Pourquoi », une fois par exercice : « **Pour cet exercice, je vise 2 en réserve. Tu notes ce que tu veux.** » (`pourquoi.plancher`, citée ; elle n'affirme aucune garde que le débutant n'a pas). Aucune phrase en Normal ou Prudent (le réglage n'est pas écrasé).
- **Invariants.** **I56** (réécrit) : la réserve affichée est celle de `reserveAffichee`, la table celle de `reserveVisee` ; **I57** (adapté) : un test par la réserve se lit sur la TABLE ; **I58** : une garde pour une réserve sous la visée AFFICHÉE ; **I64** (réécrit) : `ev.visee` est l'affichée, `ev.viseeTable` la table (seulement quand `ev.protegee`) ; **I160** (neuf) : population protégée = aucune réserve affichée sous 2 hors test, `null` sur une ligne de test (donc aucune question), `plan.protegee === populationProtegee(entrées)`, hors population l'affichée est la table ; **I161** (neuf) : le test se déclenche sur la table, « Au-dessus de ce que je visais » seulement si R > visée affichée, « c'est ce que je visais » si R = elle. (I160 et I161 sont ceux de la table de renumérotation de la spec V4 ; le plancher est donc livré avant la règle R-A de la PR 4b, qui prendra les numéros suivants.)
- **Effet à nommer.** Pour un débutant, la cible écrite d'un pari passe de 1 à 2 ; la fenêtre « ± 1 » (« vu juste ») colle mieux à ce qu'il note : le taux de « vu juste » de cette population monte mécaniquement. **Aucune comparaison avant/après autour du déploiement.**
- **Risques.** Stagnation du 65+ qui note toujours 1 (+1 séance au plus, une fois par cycle) ; le plancher retarde sans éviter le test (la règle ne le promet pas) ; le débutant n'a aucune garde (affichage, pari, veille seulement) ; le niveau qui monte seul (272) ôte le plancher sans à-coup ; Forme seul protège ; une consigne sauvegardée avant le déploiement garde sa visée d'alors (le plan ne la compare pas : inoffensif).

**9.26 ter Le plancher de réserve par barre — delta du 20/11/2026 (Lot F, A1), décision d'Aurélien du 20/11/2026 (TT3-A1, corrigé par CONTRA-TT3-A1).** *Sur un exercice à la barre, la réserve AFFICHÉE ne descend jamais sous le plancher de sa barre, quel que soit le réglage : squat, développé couché et militaire **1**, soulevé de terre **2**. L'échec sur une barre passe par la série « Au max » du squat ou du couché.* (I241)
- **Une table, une fonction.** `Moteur.PLANCHER_DE_BARRE = { squat: 1, couche: 1, militaire: 1, souleve: 2 }`, lue par `Moteur.plancherDeBarre(famille)` (indexée par `classeDeBarre`, avant le 20/11/2026 `classeAuMax`) ; `famille` est `Generateur.familleDeBarre(slug, catalogue)` (la barre ou un frère à la barre ; Smith, haltères, lest, poids du corps, aides : `null`, aucun plancher ; un nom inconnu n'est jamais deviné). L'app la pose dans les options de la consigne (`optionsDeConsigne`, `famille`), portée en profondeur par un drapeau de module comme `protegeeEnCours` (`familleEnCours`, lu par `familleDuCalcul`) ; le plan la recalcule depuis le catalogue (`Plan.familleDeLExercice`). `auMaxDe` lit **la même table** pour le militaire (1) et le soulevé (2), à la place de ses littéraux.
- **Le mécanisme des populations protégées (deux valeurs).** `reserveAffichee({ …, famille })` = `min(3, max(table, plancher de barre, plancher protégé ou reprise longue))`, à tous les rôles à réserve (la ligne de test d'une protégée reste `null`, D-B1). La garde R < V, le bord (`Vb`), le report de zone, la reprise au bas de la zone, la réaction au raté (`gardeAffichee` ; `plancher` quand la barre relève la table, I216), la porte, l'en-tête, le pari (`fondement.reserve_visee`), les reculs (la marge supposée de la grosse série) et le pari « Au max » (la marge de la série de référence) lisent l'affichée. **Le test par la réserve reste sur la TABLE** (`R ≥ table + 2`). « Facile » reste contre l'affichée (I234). `effortVise.viseeTable` s'écrit dès que l'affichée diffère de la table (I57, I64).
- **Exemptée et nommée : la semaine de mesure** (§9.32, `testEssai`, `testSerieAuMax`) garde ses propres réserves : c'est le test planifié, sur les sécurités.
- **Ce qui change, chiffré** (vrai moteur, 100 kg, Hypertrophie 8-10, trois séries égales). Franc : squat, couché, militaire 0 → 1 (ligne et test) en Hypertrophie, Volume, Séries longues ; soulevé 0 → 2 (Hyp/Vol/SL), 1 → 2 (Lourd/Mix). Normal : soulevé 1 → 2 (Hyp/Vol/SL), lignes de test S/C/M 0 → 1 et du soulevé 0 → 2 ; Prudent : ligne de test du soulevé 1 → 2. Franc, 10 reps, R 0 au squat : la charge reste (avant : test 102,5) ; R 1 au soulevé : la charge reste ; **R 2 sur une barre : un cran (102,5) au lieu de deux (105) — le coût le plus fréquent, assumé** (la convention du plancher prime sur la correction de Halperin dans les deux sens) ; « 3 ou + » : deux crans, comme avant. Bord du soulevé en Franc à R 1 : `bord_garde`. Report de zone et reprise : ~3 % (squat) à ~6 % (soulevé) plus légers. La porte du cran d'un squat en Franc se ferme après un échec dans la zone (garde 1). Machines, haltères, poulies, isolations, poids du corps, aides : rien. Note : le cas M en séance annoncé par CONTRA (F1) ne parle pas tant qu'« à fond » parle sur la même série (le bâillon `if (x.message) return`).
- **La voix.** Une ligne du « Pourquoi », une fois par exercice, quand le plancher de barre relève la table, dans tous les réglages (`Moteur.phraseDeLaBarre`) : « Sur cette barre, je vise 1 en réserve, même avec Me pousser. Tu notes ce que tu veux. » (delta du 20/11/2026, §9.30 : la phrase « L’échec sur une barre passe par la série « Au max » » est retirée avec l'objet) (squat, couché, le jour où leur « Au max » va à l'échec : `sorte === 'echec'`, ligne ou proposition — CONTRA-723 C2 ; en Force, en Hypertrophie « en gardant 1 », débutant, première fois, reprise longue, la phrase du militaire) ; le militaire sans la deuxième phrase ; le soulevé « …je vise 2… » (« même avec Me pousser » seulement en Franc). Le test à R = visée affichée dit sa cause : « …laissait 2 en réserve, ce que je visais ; avec Me pousser, c’est assez pour tester le cran au-dessus sur la dernière série. » L'accord : « plus que le 1 visé ». Profil, Me pousser : « Dès qu'une série touche le haut de ta zone avec la réserve visée, la charge monte… ».
- **Invariants.** **I241** (nouveau, `verifierPlancherDeBarre`) : sur un exercice dont la barre, recalculée depuis le catalogue des entrées, n'est pas nulle, `x.reserveAffichee` et la garde des lignes (du plan et recalculée) ne sont jamais sous le plancher (`null` admis) ; une proposition « Au max » du coach au militaire ou au soulevé ne demande jamais moins ; semaine de mesure exemptée. **I56**, **I160** lisent la famille ; **I57** lit `viseeTable` ; **I64** compare `viseeTable` dès qu'elle est écrite et admet l'affichée sans barre (consigne figée avant le déploiement) ; **I235** idem ; **I216** vaut aussi quand la barre relève la table ; **I232** : `gardeDeLigne` ne vaut plus 0 sur une barre (voulu).
- **Mesures demandées à Claude.ai** (TT3-A1 §8, CONTRA 6) : gardes nouvelles par barre et réglage ; dernières séries de barre en Franc notées 2 (deux crans perdus) ; séries de barre sur la cible notées 0 ; le catalogue des frères (barre hexagonale, soulevé roumain, déficit, développé incliné à la barre).

- **Delta du 27/11/2026 — le roumain et le soulevé jambes tendues à la barre : plancher 1 (décision d'Aurélien, 23 h 15 ; FOURCHETTES-CHIFFRES-TOURS, changement 1, corrigé par CONTRADICTEUR-FOURCHETTES-CHIFFRES, point 2).** Avant, le soulevé de terre roumain à la barre (`mouvement` `jambes_tendues`) n'était pas un frère du soulevé : `Generateur.familleDeBarre` rendait `null`, aucun plancher ne le protégeait, et le coach pouvait écrire « 8-10 reps · jusqu'au bout » (réserve 0 en Franc, ligne de test à 0 en Normal ; à 9 reps, rangé en `hypertrophie`, pour qui demande de **ménager le dos**). Maintenant : réserve affichée minimale de **1**, quel que soit le réglage, sur tout exercice de `mouvement` `jambes_tendues` **à la barre** (`equipement === 'barre'` ; le roumain aux haltères en est exclu). **Une table, une fonction** : la clé `jambes_tendues: 1` s'ajoute à `PRUDENCE.plancherDeBarre` (les quatre premières clés sont des classes de barre, les autres des mouvements), lue par `Moteur.plancherDeBarre` seule. **Ni `classeDeBarre` ni `Generateur.familleDeBarre` ne changent** (le plancher fuirait sinon dans `structureDeBloc`, la semaine de mesure `testClasse` et le générateur : le roumain deviendrait un « soulevé » de bloc, une barre testable) : le plan et l'app passent, dans le même champ `famille` de la réserve, la **clé du plancher** (`Moteur.cleDePlancher(famille, mouvement, equipement)`, `Plan.cleDePlancherDe`, `Modele.mouvementDe` : la barre d'abord, sinon le mouvement à plancher d'un exercice à la barre, sinon `null`). **I241 est étendu** à cette clé (`familleDeLExercice` rend la clé ; aucun nouveau numéro). Ce qui change : la ligne de test du roumain (Normal : 0 → 1, Franc : 0 → 1 ; Prudent déjà à 1) et toutes ses lignes en Franc (0 → 1). **Franc : une séance de garde de plus** : un roumain à 60 kg × 10 noté « 0 en réserve » (la consigne d'avant) ne tient plus la capacité (10 + 0 < 10 + 1) : le coach garde la charge une séance (`effet: garde`, visée 1) au lieu de la monter ; Normal et Prudent : la ligne ne change pas (1 et 2 dans la table). **Hors périmètre, noté** : le good morning à la barre (même cas en pire ; son `mouvement` doit d'abord être relu au catalogue par Claude.ai) ; le rowing penché à la barre (à instruire si une mesure le demande). Tests : `tests/unit/v2-plancher-roumain.test.js`. Règle du coach : à jouer sur les vraies données par Claude.ai avant la fusion.

**9.26 quater « 3 ou + » vaut le seuil — delta du 20/11/2026 (Lot F), décision d'Aurélien du 20/11/2026, hors Prudent (TT-3PLUS et ses 3 corrections).** *La saisie de la réserve plafonne à « 3 ou + » (`reste_3_plus`, le RPE à `min(3, 10 − RPE)`) : la case du haut est censurée à droite. Quand le seuil (visée + 2) dépasse la grille, la case du haut vaut le seuil.* (I242)
- **UNE fonction.** `Moteur.reserveAtteintLeSeuil(R, visee, { reglage })` = `R > visee && R ≥ min(RESERVE_GRILLE_MAX, visee + RESERVE_ECART)` (visée 0 → 2, 1 → 3, 2 → 3, 3 → jamais : la clause `R > visee` empêche qu'« Au max en gardant 3 » noté « 3 ou + » soit un signal). `RESERVE_GRILLE_MAX = 3`, relié par un test au plafond de `Palier.reserveDeSerie` et à `reste_3_plus`. Elle remplace les deux comparaisons du moteur (le test par la réserve, sur la TABLE ; « facile », sur l'affichée ou la demandée d'un « Au max ») ET leurs relectures dans I57, I161, I233, I234 ; plus aucun `+ RESERVE_ECART` ailleurs (garde par test).
- **Exclue en Prudent** (`reglage === 'prudent'` : le seuil reste visée + 2, sans borne) : sa prudence est dans son déclencheur (169, « 2-pour-2 ») ; un test qui force `declenche` sur une seule série la court-circuiterait (TT-3PLUS C1). Un test échoue si elle s'y applique.
- **Ce qui change.** Normal Lourd et Mix (table 2) : « 3 ou + » (ou RPE ≤ 7) sur la dernière série, au moins au bas de la zone, pose le test d'un cran (140 × 4 → 142,5 ; avant : rien). RPE 7,5 (2,5 en réserve) : rien. Normal Hypertrophie, Franc : inchangés (le seuil y était déjà dans la grille ; en Franc, « 3 ou + » est déjà le cran `facile`). Avec A1, le soulevé (affichée 2) : « 3 ou + » vaut aussi la preuve facile par la réserve.
- **La voix.** À la case du haut : « Ta dernière série, 140 kg × 4, laissait 3 en réserve ou plus, au-dessus des 2 visées : on teste le cran au-dessus sur la dernière série. » ; l'annonce « On essaie 142,5 kg : la dernière fois, 140 kg × 4 avec 3 en réserve ou plus. » ; sous le maximum, aucun « ou plus ».
- **Invariant I242** : le seuil d'un signal de réserve se lit par `reserveAtteintLeSeuil`, et seulement par elle (I57, I161, I234 l'appellent ; I233 retiré le 20/11/2026 ; `tests/unit/v2-lot-f-trois-ou-plus.test.js` refuse un `+ RESERVE_ECART` hors de la fonction) ; en Prudent, aucun test par la réserve sous visée + 2.
- **Écart noté, non corrigé** : le cran `facile` de `Palier.cranDeSerie` dit « facile » à RPE 7,5 (2,5 en réserve) quand la fonction dit non (Franc seulement, 288 séries sur 28 768). Mesures demandées à Claude.ai : les « 3 ou + » au bas des zones Lourd/Mix par réglage, et la part suivie d'un raté.

### 9.27 Ta semaine et tes équilibres — le socle et les équilibres — décidé le 29/10/2026 (chantier 188-1)

Module pur `v2/js/equilibres.js` (`THEquilibres`), sur le modèle de `deraille.js` : il lit des faits (séances, séries, gestes, routines, réponses) et rend des cartes ; il n'écrit rien. L'écran lit et dessine (`rendreEquilibres`, `rendreLigneEquilibre`). Sources : Gemini S1-S8 du 29/10/2026 ; maquette `v2-atelier/maquettes/maquette-semaine-equilibres-v6.html`. La fréquence (Grgic 2018 : deux séances par semaine donnent un peu plus de force, surtout parce qu'on fait plus de séries ; à volume égal, aucune différence) et les deux jours sont en 188-2.

**Les gestes** (`sessions.gestes`, `v2_118`). Une séance enregistre ce que la personne a fait pendant qu'elle la menait : `raccourci` (« J'ai peu de temps », `retires: [slugs]`), `machine_prise` (`slug`, `vers` ou absent), `remplacement` (`slug` → `vers`), `ajout_serie` (`slug`, `n`), `retrait`. Les séances d'avant valent `[]` : une cause s'en déduit quand c'est possible (exercice sauté, remplaçant hors routine du même mouvement, un seul), sinon elle est absente. **Jamais une cause devinée.**

**Fenêtre.** Les 12 dernières semaines NON NULLES (une semaine sans séance de musculation n'existe pas : une coupure ne défait rien), au moins 4 semaines et 12 séances ; en dessous, aucune carte (« Pas assez de recul »). Semaines du lundi, volume fractionnaire (poids 1, ½, ¼). *(Précision du 19/11/2026 : les rapports par classe — poussée, tirage, jambes… — comptent des séries ENTIÈRES, une série = une classe ; seule la carte « Un muscle sans série » lit le volume fractionnaire, donc « à 0 » veut dire 0 série, directe OU indirecte : un deltoïde postérieur reçoit ½ de chaque rowing.)*

**Seuils** (au-dessous : une carte ; au-dessus : « Équilibré · rien à signaler »).
- Tirage / poussée, à l'horizontale et à la verticale : rapport sous **0,60**. Le sens vient de `sensDuMouvement` (seule lecture de `schema_mouvement`, avec `cousinsDe`).
- Chaîne postérieure / quadriceps : rapport sous **0,40**.
- Un muscle principal à **0 série sur 4 semaines** (les deltoïdes postérieur et latéral compris). Le rapport deltoïde postérieur / antérieur est abandonné.
- « Tes priorités, faites ou non » : une priorité déclarée dont le travail prévu n'a pas eu lieu ; un constat, jamais un reproche.

Chaque carte donne le fait (« Aucune série de tirage pour 88 de poussée »), le repère d'une pratique (« En musculation, beaucoup de coachs visent… » : une pratique de coaching, jamais un risque de blessure), la tendance sur l'année quand une fenêtre valide existe.

**D'où ça vient.** Des faits, chacun avec sa proposition : ce que les routines prévoient (ajouter), l'exercice sauté et sa place (avancer), « J'ai peu de temps » (fusionner), machine prise (remplacer), remplacement (remplacer), retrait à la main, séance non faite — **jamais** une séance non faite qui ne porte pas le muscle —, « J'ai mal » marqué, séries ajoutées en séance. Programme construit par le coach : prévu contre fait, puis « Je l'ai mal construit : je corrige ton programme ? ». Une proposition passe par le chemin d'écriture existant des routines (`poserRoutineVoulue`, la file), se voit (« Fait : … ») et s'annule ; « remplacer » et « fusionner » ouvrent l'éditeur de la routine, rien n'est écrit en silence. Aucun nombre de séries ni d'exercices n'est fixé par une règle.

**Mécanique des cartes** (`profiles.cartes_semaine`, `{cle: {r, le, refus}}`, écrit par la file).
| Réglage | Habitude (semaines de 8) | Cartes | Silence |
|---|---|---|---|
| Prudent | 6 | 1 | 12 semaines |
| Normal | 5 | 2 | 8 semaines |
| Franc | 4 | 3 | 4 semaines |
Deux « Pas maintenant » de suite doublent le silence. Ordre : jours > temps > équilibres/fréquence > ordre. Une proposition acceptée qui refait le programme périme les autres cartes (elles repartent d'une habitude neuve). « Juste un carnet » (`intention = 'entretien'`) : aucune carte ni ligne ; les constats restent lisibles. Une carte qui se tait s'affiche en constat, sans bouton.

**Placement.** Tête de « Ton parcours » (section « Ta semaine et tes équilibres » ; l'ancienne « Tes équilibres » reste dessous) et une ligne sous la barre de la semaine de l'écran Séances. Le rendu est pur ; rien ne s'applique sans un geste.

> **Delta du 16/11/2026 — « Le coach te dit » sur l'accueil (I214, I215 ; maquette du 16/11/2026, décision d'Aurélien après tour de table et contradicteur).** La ligne sous la barre de la semaine (`#ligne-equilibre`, « Voir mes équilibres ») est SUPPRIMÉE ; à sa place, `#coach-accueil`, SOUS « Prochaine séance » et au-dessus de la barre : UNE carte, la première qui PARLE de `analyse.cartes` dans l'ordre des familles, choisie par `Equilibres.carteDeLAccueil(analyse, cartes, jour, contexte)` (registre `NOTIONS` ; l'app ne donne que le contexte). « N autres › » (compté AVANT le plafond du réglage : jamais muet en Prudent quand d'autres parlent) ouvre « Ta semaine et tes équilibres » ; rien s'il n'y en a pas d'autre. Sur l'accueil : la tête, le fait en une phrase (`court`, sinon `fait`) et les boutons ; le détail (le report, la conséquence, les causes, le repère) se replie derrière « Détail ». Le « oui » est SECONDAIRE à liseré ambre (`.oui`) : l'ambre plein reste à « Démarrer ». Après un « oui » : « C'est fait : … » + « Annuler » à la place de la carte, et « Prochaine séance » se redessine ; après « Pas maintenant » : « Noté. Je ne t'en reparle pas avant le <date absolue>. » + « Annuler », la date étant la fin du silence écrite (`Equilibres.phraseDuSilence` ← `finDuSilence` ← `silenceDe`, doublé au 2ᵉ refus de suite ; la phrase prospective de la carte des jours, « je ne repose pas la question avant N semaines », lit le même `silenceDe`). **Une par jour** : un jour où une carte a reçu une réponse datée, aucune autre ; les réponses aux gestes écrivent donc aussi `cartes_semaine[cle] = { r: 'oui', le, refus: 0 }` dans le même `poserProfil` que `geste_routine` (`Equilibres.reponseAuGesteDatee`). « Ton parcours » garde tout ; la porte du sommaire l'ouvre aussi quand une carte parle (sans phrase de bilan).
> - **I214** au plus une carte du coach sur l'accueil ; aucune en séance, en « Juste un carnet », avant que les routines soient chargées (`etatRoutines.code === 'ok'`), un jour où l'annonce du niveau (`#niveau-accueil`) parle, un jour où une carte a reçu une réponse datée ; aucune carte de geste sur un exercice qu'une carte de variation du bloc ouverte touche (I145-I146 : une voix).
> - **I215** la carte de l'accueil est LE MÊME OBJET que la carte de « Ton parcours » (`analyse.cartes`), jamais une copie recalculée.
> Vérifiés par `Equilibres.verifierCarteDeLAccueil` (la garde de développement, à chaque rendu de l'accueil) et `tests/unit/v2-coach-accueil.test.js`, jamais par `verifierPlan`.

**Amendement 224 (02/11/2026) — l'ajout par une carte.** Constat réel : trois « oui » ont ajouté des exercices en fin de séance, après le cardio, dans une routine de l'autre côté (un développé militaire dans une séance de jambes), sans reps. Désormais une seule fonction décide de l'ajout, lue par la carte ET par l'écriture : (1) la routine travaille déjà le même côté/la même famille ; à égalité, la plus fréquentée ; aucune routine du bon côté → pas de proposition « ajouter » ; (2) la place : après le dernier exercice de la même famille, sinon avant les finitions (cardio, exercices au temps, gainage), jamais après un cardio final ; (3) 2 séries de travail (convention « commencer petit », pratique de coachs), reps reprises des dernières séries de travail de l'exercice (sinon de sa zone), jamais une ligne sans reps, la charge au moteur ; (4) la carte dit la place exacte avant le geste (« Ajouter X, 2 × 10, à « R », après Y. »), le « Fait : » dit la même chose, l'annulation reste.

> **Delta du 09/12/2026 (décision 165) — où placer un exercice ajouté par une carte : jamais un mouvement déjà là, la plus courte à égalité, « +N min » (I289 ; tour de table du sujet 3, `TOUR-ESCALIER-PRIORITES-PLACEMENT`, décisions 151 et 165).** UNE fonction, `Equilibres.ajoutPropose`, lue par les trois chemins qui ajoutent (la carte d'un côté qui manque, la cause « séance non faite », le 2ᵉ passage de la fréquence). L'ordre : (1) une routine du bon côté, qui n'a NI l'exercice NI un de ses frères (le même `mouvement`, `Modele.freresDe`, la seule lecture de la colonne ; pas la famille `schema_mouvement`, que §13.6 bis réserve à « Remplacer » : jamais un squat de plus dans une séance qui a déjà du squat) ; (2) qui travaille déjà un de ses muscles principaux ; (3) la plus fréquentée ; (4) **nouveau : la plus courte une fois l'ajout fait** (`Moteur.dureeEstimee` sur `Moteur.structureDeRoutine`, la fonction de la durée affichée sur la routine, appliquée à la routine telle que `Routines.ajoutDExercice` l'écrirait : 2 séries, ses reps, sa place), SEULEMENT parmi les routines restées à égalité aux trois critères précédents et SEULEMENT si toutes ont une estimation fiable ; sinon (5) la première de la liste, comme avant. La fréquence reste avant la durée : une routine de 55 minutes faite une semaine sur trois ne porte pas l'exercice. Le critère 3 reste un classement strict (M-L1, qui dirait s'il doit devenir un seuil, n'est pas mesurée ici).
> **La carte dit le temps ajouté** : « Ajouter le squat avant, 2 × 8, à « Bas B », après le leg extension (+6 min). » (`a.minutes`, `Math.max(1, round(secondes / 60))` ; formateur `Modele.dureeEnMinutes` ; le « Fait : » ne change pas). **Estimation non fiable ⇒ aucun chiffre, aucune invention** : routine vide, exercice sans fiche au catalogue, ligne au temps dont la durée n'est pas lue (mesure qui ne dit pas le temps, ou `duree_cible_s` resté au vocabulaire de la base). La durée visée du profil n'entre pas dans la phrase (« reste dans ta durée visée » reste à décider) ; la carte « temps » prend le relais si la routine la dépasse. Le réglage du coach n'y joue rien. Aucun mot sur la fréquence ni une absence.
> **Écart noté** : M-L4 (`dureeEstimee` contre la durée réelle des séances) n'est pas mesurée ; le contradicteur du sujet 3 demandait de ne dire que « la plus courte » si l'écart médian dépasse 5 minutes. Décision d'Aurélien : afficher le chiffre.
> **I289** : l'ajout d'une carte n'atterrit jamais dans une routine qui porte déjà l'exercice ou un de ses frères ; à égalité des trois premiers critères, la routine choisie est la plus courte après l'ajout quand toutes les égales ont une estimation fiable ; le « +N min » est celui de la routine choisie (`Moteur.dureeEstimee` d'après − d'avant) ou rien. Vérifié par `tests/unit/v2-placement-routine-courte.test.js`, jamais par `verifierPlan`.

> **Note du 04/11/2026 (243).** `Equilibres.clesAPerimer` (périmer les autres cartes quand une proposition « refait le programme » est acceptée) n'était câblée nulle part : non câblée, retirée le 04/11 ; à reprendre si une proposition refait le programme.

> **Delta du 27/11/2026 — « corriger » n'est proposé que si la correction corrige (§9.27).** La carte d'un programme du coach sous le seuil (« Je l'ai mal construit : je corrige ton programme ? ») promettait une correction que `completer` ne tenait pas : le programme refait revenait souvent sous le seuil, et la carte avec lui. Désormais la proposition `corriger` ne se pousse que si le programme que « Je corrige » produirait (`e.refait`, les routines refaites par le même chemin que l'aperçu, à la demande, rien d'écrit) passe le rapport de la carte **avec `MARGE_DU_COACH` = 1** : `(tirage − 1) / poussée ≥ seuil` (`SEUIL_TIRAGE` 0,60, `SEUIL_CHAINE` 0,40), les séries comptées par `classesDe` (série de travail + reculs). UNE fonction, `Equilibres.correctionCorrige`. Rien de refait (catalogue absent, erreur, liste vide) ou rapport inconnu : pas de « corriger ». Sinon la carte reste un fait, avec « Pas maintenant » et ses causes existantes ; aucun repli nouveau (« ajouter 2 séries » ne corrigeait aucun des 24 cas mesurés). Aucun invariant posé (I273 à I279 restent réservés). Tests : `tests/unit/v2-equilibres-corriger.test.js`.

> **Delta du 16/11/2026 — « la routine apprend de tes gestes » (§9.27 quater).** La phrase « « remplacer » et « fusionner » ouvrent l'éditeur de la routine » ne vaut plus pour UN cas : une paire récurrente (un exercice de la routine remplacé par le MÊME exercice 3 fois sur 4) et un exercice retiré à la main 3 fois sur 4 s'écrivent **sur un geste** (« Remplacer », « D'accord », « Retirer de … »), se voient et s'annulent. Les causes des cartes d'équilibre gardent l'éditeur.

### 9.27 quater La routine apprend de tes gestes — décidé le 16/11/2026 (Aurélien, en autonomie) (I208 à I213 ; I217 à I219 le 16/11/2026, B)

**Constat.** Un pratiquant retire à la main le même exercice séance après séance, ou le remplace toujours par le même ; la routine ne change jamais (l'interrupteur de fin de séance « Mettre à jour la routine » est faux par défaut et se pose une séance à la fois). Le coach le remarque, le dit, propose, agit sur un geste et retient la réponse.

**Le seuil, un seul décompte** (`Equilibres.gestesRecurrents`, qui lit `Equilibres.gesteDeLExercice`, la même lecture que les causes d'équilibre ; registre `NOTIONS`). Un exercice DE LA ROUTINE retiré à la main (`retrait`) dans au moins **3 des 4 dernières séances terminées de cette routine**, ou remplacé par le MÊME exercice (la paire `slug → vers`) au moins 3 fois sur 4. Ne comptent pas : une séance sans routine, une séance allégée (décharge, semaine allégée, forme du jour : `preparer.allegee`), une séance en cours, « J'ai peu de temps » (`raccourci`), « Machine prise » (`machine_prise`) — dans cet ordre, le premier geste qui explique l'absence l'emporte —, un exercice ajouté en séance, un exercice fait ce jour-là. Moins de 4 séances de la routine : rien. Un remplaçant déjà dans la routine : rien (un doublon). Rien dans `planDeSeance` : ce n'est pas une décision d'une séance.

**Où.** Les cartes de « Ta semaine » (`THEquilibres.analyser`), famille `gestes` (après `temps`, avant `equilibre`), la mécanique des cartes : « Pas maintenant » et son silence, le nombre de cartes du réglage, rien en « Juste un carnet ». Elles ne demandent pas 12 semaines de recul : en « peu de recul », la section s'ouvre pour elles seules. En silence : le fait seul, sans bouton.

**Le coach parle** (VOIX : « je » décide, « tu » fait ; un fait). Tête : « Le coach te dit » (l'identité déjà présente, la ligne des avis en séance), filet d'accent à gauche (`eq-coach`).
- Retrait, avec report : « Tu as retiré <X> 3 fois sur tes 4 dernières séances « <R> ». Je peux l'enlever et mettre ses N séries de <muscle> sur <Y>, que tu fais déjà : A séries au lieu de B. » · « D'accord » · « Garder <X> » · « Pas maintenant ». Le report : un autre exercice de la routine dont les muscles primaires contiennent le PREMIER muscle primaire de X ; celui qui a déjà le plus de séries de travail, le plus haut dans la routine à égalité, **parmi ceux qui ont encore de la place** ; l'ajout est plafonné à 6 séries par exercice (« 2 de ses 3 séries ») ; aucun n'a de place : pas de report. Les séries ajoutées copient la dernière série de travail de Y (`Routines.ajoutDeSerie`) : la charge ne change pas.
- Retrait, sans report : « … Je peux l'enlever de « <R> ». » et la conséquence, un fait du programme : « <Muscle> : tes routines prévoient N séries par semaine, M sans cet exercice. » (`prevuPourMuscle`, poids 1, ½, ¼). *Écart à la décision* : la décision demandait « sous ta fourchette de A à B » ; la règle de volume n'a pas de fourchette basse calculée dans le code (`placeDeVolume` ne rend que le troisième quartile et le plus haut) : aucune borne n'est inventée, le fait prévu est dit. · « Retirer de « <R> » » · « Garder » · « Pas maintenant ».
- Remplacement : « Tu as remplacé <A> par <B> 3 fois sur tes 4 dernières séances « <R> ». Je mets <B> à sa place ? Mêmes séries ; la charge repart de ton historique sur <B>. » · « Remplacer » · « Garder <A> » · « Pas maintenant ». Écriture par `Routines.exerciceRemplace` (comme la carte « variation »).
- Après le geste : « C'est fait : « <R> » sans <X>[, <Y> à A séries]. » / « C'est fait : <B> à la place de <A> dans « <R> ». » + « Annuler » (la routine d'avant ET les réponses d'avant). « Garder » : « Noté : je garde <X> dans « <R> » et je ne te le redemande plus. » + « Annuler ».

**Les écritures.** Le retrait : `Routines.retraitDExercice(routine, slug, report)` (pur, une copie ; les supersets se relisent par `renumeroter`), relu par `Equilibres.verifierRetrait` avant d'écrire (sinon « Ta routine a changé depuis : je recalcule. ») ; la routine par `poserRoutineVoulue` ; la réponse durable dans `profiles.cartes_semaine.geste_routine[routine_id][slug]` = `'retirer' | 'remplacer' | 'garder'` (`Equilibres.reponseAuGeste`, la file du profil ; aucune migration, la colonne jsonb existe). Le programme construit par le coach reçoit la même carte.

**« Ce que le coach a retenu »** (Profil › Mon programme) : une ligne quand `geste_routine` porte une réponse, la feuille des « Exercices écartés » (`rendreFeuilleEcartes`) avec « Effacer » sur chacune ; effacée, la carte peut revenir.

**Invariants** (vérifiés par `Equilibres.verifierGestes` / `verifierRetrait` et `tests/unit/v2-routine-apprend-gestes.test.js`, jamais par `verifierPlan`) :
- **I208** aucune carte pour une séance sans routine, allégée, en cours, un raccourci, une machine prise, un exercice hors routine ou fait ce jour-là (UNE fonction, `Equilibres.exerciceFaitDansLaSeance` — une série de travail, cardio compris —, lue par le décompte ET la relecture) ; aucune carte sans des retraits (ou la même paire) sur au moins **2 semaines civiles** ; chaque carte est relue sur SA fenêtre (les 4 dernières séances des routines du groupe, ou de sa routine) par une lecture à part. *(Réécrit le 16/11/2026, B.)*
- **I209** après « Garder », plus jamais de carte pour ce (exercice, rôle), dans AUCUNE routine du programme (`geste_routine[<rôle>][slug]` ; une réponse d'avant, sous l'identifiant d'une routine, vaut encore pour cette routine). La clé de silence et de réponse est `geste|<exercice>|<rôle>[|<vers>]`, la même pour une carte d'une routine : une carte absorbée ne revient jamais sous une autre clé. *(Réécrit le 16/11/2026, B.)*
- **I210** rien n'est écrit sans un geste (l'analyse est pure, le rendu n'écrit rien) ; « Annuler » rend la routine ET les réponses.
- **I211** aucune phrase d'assiduité ni de cause devinée (lexique refusé : assiduité, « manqué », « oubli », « absence », « parce que », fatigue, douleur, « ! »…).
- **I212** un seul décompte (`gestesRecurrents` ← `decompteDuGroupe` ← `gesteDeLExercice`, lus aussi par les causes d'équilibre ; registre `NOTIONS`) : la carte transversale et la carte d'une routine en sont deux cas, jamais deux décomptes. *(Réécrit le 16/11/2026, B.)*
- **I213** un report ne porte jamais un exercice au-delà de 6 séries de travail, ajoute ce qu'il dit, et ne change ni la charge ni un autre exercice.
- **I217** un regroupement ne mêle jamais deux rôles : chaque routine de la portée porte l'exercice au rôle de la clé (`Routines.roleDansLaRoutine`).
- **I218** la portée est EXACTEMENT les routines nommées (la phrase, le bouton « Retirer des N routines », le « C'est fait ») : les routines du groupe où l'exercice a été retiré (ou remplacé) à CHACUNE de leurs séances de la fenêtre ; une carte transversale a des retraits dans au moins 2 routines, une carte d'une routine n'en nomme qu'une.
- **I219** « Retirer », « Remplacer », « Garder » et « Annuler » valent pour TOUTE la portée : l'écriture est tout ou rien (chaque routine calculée et vérifiée, `verifierRetrait`, avant la première écriture) ; « Annuler » ne rend une routine que si ses exercices portent encore la signature de ce que le geste a écrit (`Routines.signatureDesExercices`), sinon il la laisse et le dit (« « Haut B » a changé depuis : je ne la touche pas. ») — défaut corrigé aussi pour une seule routine.

> **Delta du 16/11/2026 (B) — un exercice compté sur toutes ses routines, au même rôle (décision d'Aurélien, tour de table et contradicteur à froid ; cas réel : le tapis, 1ᵉʳ exercice de ses 5 routines, retiré le 10/11 en « Bas A », le 12/11 en « Haut B », le 13/11 en « Bas B », le 16/11 en « Bas A »).**
> - **Le rôle** (`Routines.roleDansLaRoutine(routine, slug, catalogue)`, registre `NOTIONS`) : par rapport au PREMIER et au DERNIER exercice qui porte du volume et n'est pas une finition (`estFinition`, qui compte désormais la mobilité, `nature = 'mobilite'`, même en reps) — avant le premier `ouverture`, après le dernier `fin`, entre `travail` ; un exercice dans un superset prend le rôle de son bloc ; une routine sans exercice de volume : `null` (la routine reste seule, clé `seule:<id>`). Séries, reps, zone et superset ne séparent pas les groupes ; deux rôles = deux décomptes (« un exercice peut être fait d'une manière différente d'une séance à l'autre »).
> - **Le décompte unique** : groupe = (exercice, rôle[, vers]) sur les routines non archivées du programme ; fenêtre = les 4 dernières séances terminées, non allégées, dont la routine contient l'exercice dans ce rôle ; seuil = au moins 3 sur 4 ET sur au moins 2 semaines civiles. Retraits dans ≥ 2 routines → carte transversale ; sinon la carte d'une routine (sa fenêtre, le même seuil). Un remplaçant déjà dans une routine l'écarte du groupe de la paire.
> - **Les mots** : « Tu as retiré <X>, en début de séance | en fin de séance | (rien pour travail), K fois sur tes 4 dernières séances de ces routines : 2 en « Bas A », 1 en « Bas B », 1 en « Haut B ». » puis « Je peux l'enlever de ces 3 routines. » (ou des routines nommées si la portée n'est pas toute la liste) · [Retirer des 3 routines] [Garder <X>] [Pas maintenant] ; « C'est fait : <X> retiré de « Bas A », « Haut B » et « Bas B ». » ; « Noté : je garde <X> en début de séance dans tes routines et je ne te le redemande plus. » Remplacement : « Tu as remplacé <A> par <B>, …, K fois sur tes 4 dernières séances de ces routines : … » · [Remplacer dans les N routines]. Sur l'accueil, le fait court : « …, K fois sur tes 4 dernières séances qui le prévoient. », la liste par routine et la proposition dans « Détail ». Une seule routine : les mots d'avant ; « Garder » dit « dans tes routines ».
> - **L'absorption** : une carte de retrait SANS report dont l'exercice est du côté qui MANQUE d'une carte d'équilibre qui parle (rapport : le côté `a` ; zéro : le muscle) ne parle pas seule — retirer ce qui manque déjà contredirait la carte : son fait devient une cause de la carte d'équilibre (à la place de la cause générique « X a été retiré à la main N fois. »), en constat dans « Ton parcours ». Rien n'est écrit d'office : la carte d'équilibre garde ses propositions, sur un geste.
> - « Ce que le coach a retenu » (Profil › Mon programme) dit la réponse pour tout le programme (« Tapis de course : je le garde en début de séance dans tes routines. ») ; « Effacer » la retire.
> Vérifiés par `Equilibres.verifierGestes` (la fenêtre transversale relue par une arithmétique à part : membres par le rôle, séances, semaines civiles, portée) et `tests/unit/v2-geste-toutes-routines.test.js` (le cas réel compris), jamais par `verifierPlan`.

### 9.27 bis Ta semaine : les jours, le temps, la fréquence, l'ordre, les repos — décidé le 30/10/2026 (chantier 188-2)

Même mécanique que §9.27 (`THEquilibres`, réglage habitude/cartes/silence, `profiles.cartes_semaine`, `sessions.gestes`) ; quatre cartes de plus, une règle sans carte. Ordre des familles : `jours`, `temps`, `equilibre`, `frequence`, `ordre`. Aucune colonne, aucune migration. Un rendu ne lit ni n'écrit rien ; une proposition passe par le chemin existant, rien n'est remplacé ni écrit en silence.

| Carte | Déclenchement (8 dernières semaines non nulles) | Proposition / « Garder » | Source |
|---|---|---|---|
| **Jours** | *(20/11/2026)* Prévu P = les jours posés sur les routines, sinon le nombre de séances d'un programme du coach ; **jamais `seances_par_semaine`** (sans P, la carte se tait : les comptes à routines sans jours posés ni programme du coach n'ont pas la carte). Habitude = médiane des jours des 8 dernières semaines non nulles, **au moins 6 semaines**. Prévu ≤ 4 : médiane à 1 jour ou plus sous (ou au-dessus) de P. Prévu 5 ou 6 : la même séance de routine sautée au moins 4 semaines sur 8, ou médiane ≤ P − 1,5. Le sens « moins » ne parle qu'après **les 3 dernières semaines finies, chacune à au moins 1 jour et à moins de P jours** ; une semaine à zéro remet le compte à zéro (3 semaines non nulles après elle). Le sens « plus » ne change pas. | « Refaire mon programme sur N jours » (au moins un jour de moins quand la règle des séances sautées parle ; ouvre le générateur pré-rempli, rien n'est remplacé avant la confirmation habituelle) / « Garder N jours ». **Texte** : « Ton programme a 4 jours. La plupart de tes 8 dernières semaines d'entraînement en ont eu 3. » puis « Un programme en 3 jours tiendrait sur la semaine que tu fais. » (le chiffre est la médiane, sans le mot) ; plus aucune cause « les séances qui sautent sont surtout … » ; la note ne dit plus « (vacances, coupure) ». | Méthode (médiane, pas de moyenne) ; exception unique de CADRAGE §3.1 bis (delta du 20/11/2026) |
| **Temps** | Une séance est écourtée si moins de 75 % des séries de travail de sa routine, ou si ses `gestes` contiennent `raccourci`. Une séance plus longue que prévu ne compte jamais ; une semaine allégée est écartée. Carte quand au moins la moitié des séances des 8 semaines sont écourtées, sur au moins N semaines différentes (6 / 5 / 4 selon le réglage). | Durée proposée = médiane des durées réelles des séances écourtées, arrondie aux 5 min. « Régler mes séances sur N min » écrit `duree_seance_min` par le chemin du Profil (`Profil.preparerChamps`) puis propose « Refaire mon programme pour N min » / « Garder N min ». Aucun pourcentage de « stimulus » dans le texte. | inspiré d'Iversen 2021 |
| **Fréquence** | Une priorité-mouvement faite moins de 1,5 fois par semaine en moyenne. Le soulevé de terre se satisfait d'environ 1 si un autre jour porte une charnière plus légère (soulevé roumain, hip thrust) ; sinon on propose d'ajouter cette variante, jamais un second soulevé lourd. | « Ajouter … à … » (une priorité) ou « Ajouter un 2e passage à mes priorités » (plusieurs ; *20/11/2026* : le bouton disait « Répartir mes priorités sur deux jours », or la carte AJOUTE des séries, elle ne répartit rien) ; proposé seulement pour les barres et les tractions, jamais un muscle ; séries = la moitié de l'habitude, jamais un nombre fixe : le nombre de séries et le lieu ne se disent que s'ils sont vrais (ceux de la proposition). | Pelland et al. 2026, *Sports Med* 56(2):481-505 (force : un peu plus par séance hebdomadaire ajoutée sur un mouvement ; la part due au volume en plus et celle due à la pratique ne se séparent pas — « indépendamment du volume » n'est pas établi) ; Schoenfeld 2019 (hypertrophie : la fréquence compte peu, à volume égal aucune différence) ; REGLE-VOLUME §11.7 (delta du 20/11/2026) |
| **Ordre** | Une priorité placée en moyenne dans le dernier tiers des séances où elle apparaît (au moins 3 exercices). Grand mouvement : « La mettre en premier ». Isolation d'un muscle qui travaille aussi dans les gros mouvements du jour : « La placer juste après les gros mouvements », jamais en premier. Isolation sans lien : « La mettre en premier ». Sinon la ligne calme « Bien placées ». | Déplacement dans l'éditeur de routine (`poserRoutineVoulue`), annulable. | Simão 2012 |
| **Repos** | Aucune carte. | Une ligne dans le « Pourquoi » d'un gros mouvement qui stagne (compteur §9) : les reps chutent d'au moins 30 % de la série 1 à la série 3 (même charge) sur 3 séances de suite, et le **repos réel** de l'exercice (`reposReel`, §9.27 ter : l'écart entre deux séries de travail validées du MÊME exercice ; `entrees.reposReels[slug]`) est **court** (`Moteur.reposCourt(reel, cible, true)`, delta 02/12/2026 : moins de 120 s sur un gros mouvement, quel que soit le réglage ; avant : 90 s ou moins) — le minuteur n'est plus lu comme mesure. « Sur un gros mouvement, 2 min 30 à 3 min de repos aident. » Passe par `planDeSeance` ; invariant **I76** (la ligne a son fait, les trois conditions, jamais en Juste un carnet, en Édition ni en semaine allégée). | Schoenfeld et al. 2016 (3 min de repos entre séries donnent plus de force et d'hypertrophie que 1 min chez des pratiquants entraînés) ; revue de Grgic et al. 2017 |

**La compression d'une séance (§9.18 révisé, inspiré d'Iversen 2021).** La revue dit de privilégier les polyarticulaires et de garder au moins 4 séries par semaine et par muscle ; l'ordre de coupe ci-dessous et « jamais sous 2 séries » sont **notre choix**, pas ceux de la revue. Pour « J'ai peu de temps » et le générateur : (1) supersets de deux isolations libres sans muscle en commun, (2) repos des isolations ramenés à 90 puis 60 s, (3) une série de moins sur les exercices secondaires, **jamais sous 2**, (4) seulement alors, retrait d'une isolation redondante. **Jamais** une priorité, **jamais** un grand mouvement (barre, ou poids du corps polyarticulaire : voir le delta 191 ci-dessous). Le raccourci ne réduit plus un exercice à une série ; des cibles autrefois « tenues » à 1 série par isolation sont désormais « au plus court » (cas 51-1 recalés). La structure vient toujours de la routine : aucun nombre fixe de séries ou d'exercices.


> **Delta du 30/10/2026 (191, décision d'Aurélien) — un grand mouvement, une seule définition.** Un **grand mouvement** est un polyarticulaire (au moins 3 muscles, `estPolyarticulaire`) **à la barre OU au poids du corps** : tractions, dips, pompes, rowing inversé, et leurs variantes **lestées, assistées** ou à l'élastique. `THMoteur.estGrandMouvement({ slug, prim, sec, stab, equipement })` en est la seule définition (le poids du corps se lit sur le slug, par mots, comme `demandeUneBarreDeTraction` : le catalogue n'a pas de colonne qui le dise ; un isolement au poids du corps n'en est jamais un). Ses lecteurs, tous câblés dessus : la compression (`raccourcirRoutine` : « J'ai peu de temps » et le programme construit) et la ligne du repos long au « Pourquoi » (`reposDuPlan`). **La carte de l'ordre ne le lit pas** (voir ci-dessous : deux notions). Raison : la compression retire d'abord les isolations (notre choix, inspiré d'Iversen 2021), et couper les tractions creuse le tirage, l'équilibre le plus souvent en défaut (188-1). Les machines et haltères polyarticulaires restent compressibles, **après toutes les isolations** (priorité 2 contre 1, étape 6) ; une priorité reste toujours exemptée. Cas 51-1 recalés : C06, C15 et L21 (des tractions qu'on coupait) passent de « tient » à « Au plus court » — 9 raccourcis tiennent, 11 sont inatteignables (C07 et L25 le restent, plus longs).


> **Delta du 30/10/2026 (191, §9.27 bis) — deux notions, deux lecteurs.** « **Grand mouvement** » (`THMoteur.estGrandMouvement` : polyarticulaire à la barre ou au poids du corps) est ce que **la compression protège** ; lecteurs : `raccourcirRoutine` et la ligne du repos long (`reposDuPlan`, I76). « **Polyarticulaire** » (`THMoteur.estPolyarticulaire` : au moins 3 muscles, quel que soit le matériel) est ce que **l'ordre des exercices met en premier** ; lecteurs : la carte de l'ordre (`estGros` d'`equilibres.js`), le rang P/S/I du générateur, les repos par défaut d'« En faire une routine ». La science de l'ordre (Simão 2012 ; Nunes 2021) classe par priorité, pas par type de mouvement ; notre choix est polyarticulaire avant isolation, sans égard au matériel : un développé haltères ou une presse passent avant leurs isolations, et l'extension qui suit une presse est bien « synergiste ». La carte de l'ordre ne garde donc ni définition locale ni `estGrandMouvement`.

**Réglage.** Me ménager 6 semaines / 1 carte / silence 12 ; Normal 5 / 2 / 8 ; Me pousser 4 / 3 / 4. Les faits ne changent pas selon le réglage, seul « quand » change. Juste un carnet : aucune carte.

> **Delta du 02/11/2026 (220, §9.27) — le bonhomme des muscles vit sur « Volume par muscle ».** Le bonhomme (218, `rendu.rendreBonhomme`) n'est plus dans « Ta semaine et tes équilibres » (« Ton parcours », trois niveaux sous Progression) : il est en haut de la page « Volume par muscle » (Progression), sous la barre de semaine, et **suit la semaine affichée**, semaines précédentes comprises. Sa source est `faits.semaineDe(…).muscles` (`Semaine.volumeParMuscle` → la somme unique `Semaine.sommeDesSeries`), **la même que le relevé par zones** de la page ; le fait `muscleDesSeptJours` (sept jours glissants) est supprimé. Un seul endroit : plus de carte dans `rendreEquilibres`. Le sexe du dessin reste une préférence d'appareil.

### 9.27 ter Le repos réel — décidé le 04/11/2026 (chantier 233)

> **Delta de §9.27 bis.** Le repos d'un exercice est **le temps entre deux séries de travail validées du MÊME exercice** (`validee_a`) — *un « délai entre séries », pas un chronomètre de repos : il contient la durée de la série elle-même (30 à 60 s) et le retard de validation ; comparé à un repos cible, il fait donc déclencher « repos court » MOINS souvent qu'un repos pur (biais conservateur, jamais dangereux)* — pas la
> valeur du minuteur (`repos_cible_s`) ni `repos_s` (l'écart à la validation précédente, tout exercice confondu). Dans un superset de
> minuteur à 90 s, A2 vient ~3 min après A1 : c'est ce repos-là que le corps a eu.
>
> - **Une seule fonction** : `THMoteur.reposReel(series)` (la médiane des écarts d'une séance, chauffes et dégressives écartées, écart > 1 h =
>   interruption, sans `validee_a` = pas de mesure → `null`, on ne devine pas) et `THMoteur.reposReelHabituel(parSeance)` (la médiane des
>   séances) ; le fait `faits.reposReelsDe(c, slug, n)` range les séries par séance (les `n` dernières qui ont au moins deux séries validées).
> - **Lecteurs** : la ligne du repos long (188-2, `reposDuPlan` → `Moteur.reposAConseiller`, seuil depuis le 02/12/2026 : `Moteur.reposCourt`) lit le repos RÉEL
>   (`entrees.reposReels[slug]`) ; en superset à 90 s de minuteur la règle ne se déclenche plus. La réaction « repos réel court » du coach
>   temps réel (236) lit la même fonction. La fatigue (§14.11) ne lit aucun repos aujourd'hui : si elle en lit un, c'est celui-ci.
> - Aucune règle nouvelle ; I76 inchangé (son `reposS` est désormais le réel).

> **Delta du 02/12/2026 (décision Q39, contradicteur) — UN SEUL « REPOS COURT ».** Il y en avait deux : la ligne du repos d'un gros mouvement qui stagne (`reposAConseiller`, I76) disait « court » à **90 s ou moins**, sans regarder la cible ; la réaction sous un raté (cas A, `reposCourtDe`) disait « court » sous **75 % de la cible** (120 s sans cible, donc 90 s). Deux verdicts pour le même repos réel : 80 s avec une cible de 60 s était « court » pour la ligne, « normal » pour le raté ; 150 s avec une cible de 240 s, l'inverse. **UNE fonction**, `Moteur.reposCourt(reel, cible)` : avec une cible, `reel < 75 % × cible` ; sans cible, `reel < 120 s` (`REPOS_COURT_SANS_CIBLE_S`, le plancher des grands mouvements `REPOS_PLANCHER_GRAND_S`). Sans mesure : jamais court (on ne devine pas). Lue par `reposAConseiller` (le plan lui passe `exo.repos_cible_s`), par `reposCourtDe` (raté) et par `Plan.verifierReposLong` (I76) ; `REPOS_COURT_S`, `RATE_REPOS_DEFAUT_S` et `RATE_REPOS_PART` disparaissent. **Convention** : 75 % et 120 s sont des conventions (le repos réel contient la durée de la série, §9.27 bis : le biais reste conservateur). Seul changement de verdict d'un raté : sans cible, de 90 à 119 s, « court » (cas A) au lieu de « normal » (cas B). Aucun nouvel invariant. Rejeu (`rejeu-fil`) : 0 signature changée, le banc ne branche ni `validee_a` ni cible ; sur la grille (7 cibles × 55 repos), 50 verdicts de la ligne du repos et 6 de la réaction au raté changent. Test : `tests/unit/v2-repos-court-q39.test.js`.
> **Correction du même jour (banc EQ1882).** Un squat réglé à 75 s, reposé 75 s, perdait sa ligne du repos (75 ≥ 75 % × 75) : comparer à la cible faisait taire le conseil chez qui règle court, l'inverse de Q39 A (« pour la force, au moins 2 minutes »). `reposCourt` prend un troisième argument, `grand` : **sur un gros mouvement, moins de 120 s est court quel que soit le réglage** ; sinon la règle ci-dessus. La ligne du repos (toujours un gros mouvement) et I76 passent `true`. La réaction au raté passe `c.grand === true` ; le plan ne le pose pas encore : son verdict ne change pas (noté pour plus tard : la poser change des « +1 min » sur les gros mouvements, à rejouer avant).

### 9.28 La série de recul — décidé le 31/10/2026 (chantier 193-1) (I78)

> **251 (05/11/2026) — la visée d'un recul enregistré.** `Seance.typerSelonLePlan` écrit `reps_visees` avec `type_serie: 'recul'` (la visée du BLOC, pas celle de la routine) : le 2e recul ne remonte plus après le 1er validé. `reps_visees` est une intention du brouillon, pas une colonne de `sets`.

**Un type de série de plus : `recul`** (`sets.type_serie`, `routine_sets.type_serie`, migration v2_120). Une série plus légère que la grosse série du jour, faite après elle, au repos de l'exercice. Une seule lecture, `THModele.estRecul` (sur le modèle de `estTest`) ; `typeLu` rend `'recul'`. **Une série de recul reste du travail** pour tout ce qui compte ce qui a été fait (`estTravail` : volume, records, e1RM, jeu) et **n'est jamais** ce qui décide d'une charge ou d'un palier. « Non, ne compte pas » (`hors_calcul`) l'emporte, comme partout. Aucun mappage d'import (Hevy) ne produit un recul : un type inconnu n'est jamais deviné.

**La grosse série décide.** Le palier (`palier.js`) ne lit pas le recul : rôle `recul`, qui ne vote nulle part (ni palier, ni habitude, ni crans, ni test). Une seule grosse série est son propre niveau (§9.2) ; la consigne a `n = 1`, la ligne haute du test tombe sur cette série (152,5 × 3 après 150 × 5). `seriesHorsChauffe` exclut le recul ; `couvertureSeance` ne le couvre pas (rôle de ligne `hors`, type `recul`, comme une dégressive).

**La charge d'un recul** (`reculDe`, `ecartDeRecul`, `cranLePlusProche`) : la **grosse série du jour** (la plus lourde série de travail de l'exercice dans la séance, faite sinon proposée) moins un **écart**, arrondie au cran le plus proche du matériel de la consigne (la salle déclarée, §10 bis), **vers le bas à égalité** (137,25 → 137,5 ; 138,75 → 137,5 ; 123,75 → 122,5) ; jamais la grosse série ni plus lourd. Sans grosse série : la ligne reste vide, avec la phrase « Pas de grosse série pour caler tes reculs. ».

**L'écart se lit, il ne se replie pas sur 8 séances** : sur la dernière séance de l'exercice qui avait des reculs (`THSeance.precedentAReculs`), écart réel = 1 − (charge des reculs ÷ charge de la grosse série), arrondi au demi-point, **borné 5 à 20 %**, puis ±2,5 points selon les reps (au moins un recul sous la cible : on s'éloigne ; tous au moins 2 reps au-dessus : on se rapproche). La cible est celle de la routine de CETTE séance (`routine_id`) quand elle est chargée et porte encore des reculs ; sinon celle d'aujourd'hui — une **approximation**, dite dans le code (la routine a pu changer entre-temps). **Sans séance antérieure à reculs (266, décision d'Aurélien du 07/11/2026, « aucun réglage »)** : l'écart de départ se lit sur la table des reps (`PCT_MAX_PAR_REPS`, Tuchscherer, celle de 193-5) : 1 − pct(reps du recul, en gardant 2) ÷ pct(reps de la grosse série, sa marge), au demi-point, borné 5 à 20 % (`ecartDeDepartDeRecul`). 130 kg × 3 en gardant 1, reculs × 3 → 11 % depuis le 09/12/2026 (3,5 % de la table + 7,5 % de fatigue ; avant, 5 %, le plancher : voir le delta du 09/12/2026, décision 182). Reps inconnues ou hors de la table : 10 % (convention des coachs). Les reculs à PLUS de reps restent sur 193-5 (le max du jour). La correction ±2,5 points ne change pas. Rejoué sur 21 séances du compte A (grosse série suivie de séries plus légères, typées « travail ») : mêmes reps 6-10 %, +1-2 reps 9-13 %, +3-4 12-15 % — des tendances, pas des lois. I147.

**Pari.** Un pari par recul : module `moteur.consigne`, grandeur `reps`, valeur prédite = les reps visées de la ligne, `fondement.role = 'recul'`, `fondement.rang = 'r1'`, `'r2'`… (un **rang texte**, jamais un rang de la couverture ; `dejaNote` et `figeesDe` ne le croisent pas), sans compteur (la stagnation l'ignore). Identifiant dans l'espace de noms `recul|séance|exercice|rang|occurrence` (`idDeRecul`, sur le modèle d'`idDEscalier`). La table `predictions` reste immuable.

**Autour du recul.** La dégressive se cale sur la dernière série de travail **ou de recul**. Le calage de la première séance, le nombre de séries de départ, la question d'effort (la grosse série) et la charge de départ ignorent le recul. « + Série » est inchangé. La **semaine allégée** garde 60 % des séries de la routine, **reculs compris** (02/12/2026, décision 134, I19 amendé, sans nouveau numéro, décision 132) : après la grosse série (les lignes de travail couvertes) et les reculs déjà validés, `Plan.lignesARetirer` garde les **PREMIERS** reculs non validés jusqu'au compte `allegee.series` ; les autres partent (jamais un recul validé, qui compte). 1 + 1 → la grosse série seule · 1 + 2 → la grosse série et 1 recul · 1 + 3 → la grosse série et 1 recul · 1 + 4 → la grosse série et 2 reculs · « Les deux » (193-2) → la grosse série et 1 recul. **Le recul gardé est celui d'une semaine NORMALE** : mêmes reps, même charge (couché 115 × 8) ; la décharge le touche par le **nombre** de reculs, jamais par sa charge. Deux lectures de `reculsDuPlan` le garantissent : (1) sur une consigne allégée, la marge supposée d'une grosse série non notée est la réserve visée **plus les reps perdues par la ligne** (`avant.vise` − `ligne.vise`, `REPS_EN_MOINS`) : « 135 kg × 2 avec 3 en réserve… environ 156 kg », jamais « avec 1 en réserve » ; (2) le choix 193-1 / 193-5 se lit sur les reps d'AVANT la décharge (`allegee.avant.vise`) : un recul aux mêmes reps que la grosse série de la routine reste sur son écart appris. Le pari d'un recul gardé porte `allegee: true` (I19 ; hors du compte `Bilan.compteLe`). **La base** (`allegee.routine`, `allegee.base`) est `seriesRoutine` + `reculsRoutine`, ce dernier figé avec elle à l'ouverture (`routinesFigees`, comme `seriesRoutine`, jamais relu sur les lignes vivantes comme `degressiveRoutine` : il survit au recalcul et à la coupe) et transmis par un remplacement ou un raccourci depuis la routine complète (`e.rec`) ; `seriesRoutine` ne change pas de sens (série de plus, de moins, « alléger », G7, I32 le lisent). **I19 amendé** : T lignes de travail ou de recul, R celles que la coupe retire, N celles qu'elle ne retire jamais (validées ou couvertes) : **T − R = max(min(a.series, T), N)**. I32 compare `allegee.routine` à `tr + rec`. L'estimation de durée (`structureAllegee`) garde la même part. La phrase « Décharge : N séries au lieu de M » est celle de §9.43 : elle devient vraie, aucune phrase nouvelle. **« J'ai peu de temps »** : compteur `rec`, durée comptée comme une série de travail ; après les dégressives et **avant toute grosse série**, un recul de moins par exercice, **jamais le dernier**. La fatigue (§14.11, I77) ne lit que les grosses séries (`valeurDeFatigue`).

**Phrases** (VOIX-DU-COACH, un fait, « tu »). Sous le premier recul : « Recul : 135 kg, 10 % sous ta grosse série. » ; dans le « Pourquoi » : l'écart, l'arrondi, ce que la dernière fois a fait et, le cas échéant, « Je les rapproche / Je les éloigne » ; au constat : « Tes reculs tiennent 6-6-6. » ou « Tes reculs : 6, 5 et 5 pour une cible de 6. ». Chaque chiffre est cité (I26 : `regle|recul`, `recul.grosse`, `recul.ecart`, `recul.reps`).

**I78** : une ligne de recul n'est jamais couverte (rôle `hors`, jamais figée) ; la charge du recul est strictement sous la grosse série du jour, l'écart reste dans 5 à 20 % ; le fantôme d'un recul non validé est la charge du plan (`source: 'recul'`), et la ligne reste vide sans grosse série ; le pari d'un recul porte le rôle `recul` et un rang texte, un seul par rang, observé sur un recul validé. **I1 amendé** : le recul est la seule ligne hors couverture qui parie. **I7 amendé** : les paris de rôle `recul` ne sont pas des paris de la couverture.

**Un test raté à une seule grosse série (option A, décidée le 31/10/2026).** Avec des reculs, une grosse série seule à sa charge, plus lourde que le palier d'avant et dont les reps comptées sont sous le bas de la zone (152,5 × 2 après 150 × 5, zone Lourd), n'est pas un nouveau palier : la séance est **neutre** (`sansPalierRetenues`) — palier inchangé, le même test est reproposé la fois suivante. Une série unique **sans recul** garde son comportement d'avant (la règle ne s'étend pas sans décision).

**Reste à décider (option B).** Retest d'un cran et étirement après ce test raté : ils passent par des épisodes qui supposent des séries au palier et un test lu par `testDe` — une refonte de `consignePour`.

**Dans le programme construit (193-2).** Pour **Les deux** seulement (en Force, les jours lourds sont en séries égales : un recul à mêmes reps a toujours −10 %, non réglable), le générateur écrit **une grosse série suivie de 2 reculs à plus de reps** (couché et militaire × 8, squat × 6, soulevé × 5 : la condition de la 193-5, leur charge se cale sur le max du jour) : la ligne porte `reculs` et `reps_recul`, la routine créée `1` série de travail puis `N` séries `recul` (`routineDeduite`), aux reps du recul. **La charge de départ** d'un exercice (§9.21) ne va jamais sur un recul (`estTravail` est vrai pour lui : il faut l'exclure à la main). Le raccourci (§9.18) retire des reculs, jamais le dernier ; la grosse série n'est jamais coupée. Une priorité sur la barre ajoute **un recul**, jamais une seconde grosse série. Une zone à ménager sur la place : grosse série et reculs redeviennent des séries égales.

**Serveur.** Le récap de groupe, la guilde et les défis (v2_121) lisent `type_serie` côté SQL : hors du dépôt.

**Delta du 31/10/2026 (chantier 193-5) — les reculs à PLUS de reps se calent sur le max du jour (I82, I78 amendé).** Défaut constaté : « 1 × 4 puis 2 reculs × 8 », le départ à 10 % sous la grosse série est trop lourd. **Seulement quand les reps visées des reculs dépassent celles de la grosse série** (faites si validée, sinon proposées ou visées) ; sinon (mêmes reps, moins, reps inconnues, au-delà de 12) la 193-1 reste, inchangée.

1. **Le max du jour** = charge de la grosse série ÷ `pctDuMax(reps de la grosse, marge de la grosse)`. La **marge** : la réserve notée (`THPalier.reserveDeSerie` : RPE → 10 − RPE, `reste_N`, « à l'échec » = 0), sinon la visée de la consigne (`reserveVisee`, rôle `roleDeLaVisee`), sinon **0**.
2. **La table** (`PCT_MAX_PAR_REPS`, Tuchscherer, RPE 10 = marge 0, une **convention**, dite comme telle) : reps 1 à 12 → 100, 95,5, 92,2, 89,2, 86,3, 83,7, 81,1, 78,6, 76,2, 73,9, 70,7, 68,0 %. Une marge m décale de m reps (`pct(r, m) = pct(r + m, 0)`, interpolée si fractionnaire) ; au-delà de 12 : pas de règle. **Elle coexiste avec Epley** (`unRMEpley`, §9.10 et §9.23 : le report, les records « ≈ » et les bilans) : deux usages, aucune ne remplace l'autre, Epley n'est pas touché.
3. **La charge du recul** (`reculSurLeMaxDuJour`) = max du jour × `pct(reps visées du recul, marge 2)` × (1 + correction), arrondie au cran le plus proche du matériel (`cranLePlusProche`, la même fonction que la 193-1 : vers le bas à égalité, jamais au niveau de la grosse série). Cas : couché 132,5 × 4 marge 1, reculs × 8 → max ≈ 154 kg, 74 %, 112,5 kg ; 135 × 4 + 2,5 % → 117,5 ; squat 135 × 4 reculs × 6 → 122,5 ; soulevé 170 × 4 reculs × 5 → 160 (réglage Franc, visée du Lourd = marge 1).
4. **La correction personnelle** (`correctionDeRecul`), **rejouée** (rien n'est écrit en base) sur les **4 dernières séances de l'exercice dont les reculs étaient à plus de reps** (`THSeance.seancesAReculs` ; la cible de la routine d'alors quand on l'a, sinon les reps faites), du plus ancien au plus récent, **un pas par séance**, cumulée, bornée à **± 10 %**. Prévision d'une séance = les reps que la table donne à la charge de son dernier recul, à partir de son max du jour d'alors (même fonction), pour la marge de ce recul tel que fait (`reserveDeSerie`, échec = 0 ; sans note : pas de prévision, depuis le 20/11/2026, §9.30 C4). Fait ≥ prévision + 2 : +2,5 % ; fait sous la cible : −2,5 % (noté ou non) ; sinon 0.
   **Une séance d'une période allégée n'est jamais lue comme séance à reculs** (01/12/2026, I60 étendu, sans nouveau numéro, décision 132) : décharge planifiée, semaine allégée acceptée, séance ajustée à la forme, veille légère (`periodesAllegees()`). Le filtre (`Seance.sansPeriodesAllegees`) porte sur `local.seances` AVANT `Seance.seancesAReculs(…, 12)` ; ni l'écart ni la correction n'en apprennent. `Plan.verifierApresLaDecharge` (I60) relit `entrees.reculs[slug].historique[].seance.debut`.
5. **L'écart de la 193-1 ne se lit que sur une séance dont les reculs avaient les mêmes reps que la grosse série** (`reculDePlusDeReps`) ; la dernière séance à reculs plus hauts n'y entre pas (sans autre séance : 10 %).
6. **`ecart` reste un fait descriptif** (1 − recul ÷ grosse), **non borné** dans ce mode ; le plan et le fondement du pari portent en plus `max_du_jour` (entier), `marge`, `correction` (rien n'est retiré). Le recalcul dans la séance est celui de la 193-1 : la grosse série validée, les reculs non validés suivent (section de banc `recul-max`).
7. **Phrases** (VOIX-DU-COACH) : sous le recul « Recul : 112,5 kg, 74 % de ton max aujourd’hui. » ; au « Pourquoi » : « Ta grosse série, 132,5 kg × 4 en gardant 1 rep, dit que ton max aujourd’hui est d'environ 154 kg. Pour 8 reps en en gardant 2, c'est 74 % : 112,5 kg. » (« sans marge » quand la marge est 0) ; avec correction : « Ta dernière série à 112,5 kg a fait 12 reps, 4 de plus que la table ne le prévoyait pour toi : je te compte 2,5 % de plus. » (« … a fait 6 reps pour une cible de 8 : je te compte 2,5 % de moins. »). Chaque chiffre est cité (I26 : `recul.max`, `recul.pct`, `recul.marge`, `recul.correction`, `recul.derniere`).
8. **I82** : un recul sur le max du jour a des reps visées au-dessus de celles de la grosse série (connues) ; sa charge est celle de `reculSurLeMaxDuJour` (hors salle déclarée : le cran de la salle n'est pas rejoué), strictement sous la grosse série ; la marge est positive ou nulle, la correction dans ± 10 % par pas de 2,5 % ; le max du jour est celui de la grosse série. **I78 amendé** : les bornes d'écart 5 à 20 % valent pour la 193-1 seule.

> **Delta du 09/12/2026 (décision 182) — LE DÉPART DE L'ÉCART D'UN RECUL : LA TABLE, PLUS LA FATIGUE (193-1, I147 amendé, I78 inchangé ; aucun nouvel invariant, décision 132).** Constat réel (08/12) : après 137,5 × 4, le coach proposait trois reculs × 4 à 130 kg (5 %) et les deux pratiquants ont mis 120 et 105 (12,5 %). Le plancher de 5 % de `ecartDeDepartDeRecul` n'était pas une fatigue : il REMPLAÇAIT la table (lourde « garde 1 » et recul « garde 2 » à 4 reps : 3 % de table, donc toujours 5 %) et tuait la sensibilité à l'effort noté de la lourde (marge 0, 1 ou 2 : 130 kg dans les trois cas). **Règle** : le départ (193-1, sans séance antérieure aux mêmes reps ou moins) = 1 − pct(reps du recul, 2 en réserve) ÷ pct(reps **RÉELLES** de la lourde quand elle est faite, sinon visées ; sa marge notée, sinon visée) **+ 7,5 % de fatigue** (`RECUL_FATIGUE`, une CONVENTION : RTS compte 7 % de fatigue « élevée » (Tuchscherer, *fatigue percentages*), Helms et al. 2018 environ 4 % par point d'effort), au demi-point, **borné 7,5 à 20 %** (`RECUL_DEPART_MIN`) ; **10 % au moins** (`RECUL_DEPART_MIN_PRUDENT`) pour la personne protégée (`populationProtegee` : 65 ans et plus connus, débutant, Forme), « Me ménager » (`prudence(o).menager`) : prédicats EXISTANTS, calculés par `reculsDuPlan` (`departPrudent`) et passés en 4e argument, jamais réécrits dans la fonction. Cas (cran 2,5 kg) : **137,5 × 4, 1 en réserve → reculs × 4 à 122,5** (10,5 %) ; **notée 0 → 120** (13,5 %) ; **120 × 5, 1 en réserve → reculs × 4 à 110** (7,5 %). L'exemple « 130 × 3 → 5 % » de ce § est corrigé : 11 %, 115 kg. **Phrase** (VOIX, un fait, une seule phrase écrite par `pourquoiRecul`) : « … tes reculs à 4 avec 2 en réserve, plus 7,5 % pour la fatigue de ta grosse série. » (clé citée `recul.fatigue`, source Convention) ; pour qui est ménagé, « … ; jamais moins de 10 %. » (`recul.plancher`). **I147 amendé** : même définition, avec `departPrudent` (`verifierPlan` rejoue `ecartDeDepartDeRecul(…, R.departPrudent)`). **Ne change PAS** : l'écart APPRIS (193-1 avec séance aux mêmes reps) et son ±2,5 points, **toujours borné 5 à 20 %** (I78 inchangé : la borne de 5 % vaut pour l'appris, 7,5 et 10 % pour le départ seul) ; `RECUL_ECART_DEPART` (10 %, reps inconnues) ; 193-5 (reculs à plus de reps, correction ±10 %) ; le nombre de reculs ; la décharge 134 (le recul gardé reste celui d'une semaine normale : la marge supposée compte les reps perdues, le départ est identique, vérifié). Le départ ne décide qu'**une fois** par exercice et par rapport de reps : dès la séance suivante, l'écart réellement fait est lu. **Hors scope, noté** : un % du lest n'est pas un % de la charge totale (poids du corps lesté), défaut préexistant de toute la 193-1. **Question gardée ouverte (décision 170)** : des reculs « volume » à 3 en réserve en bloc force. Sources : `claude/TOUR-PLANCHER-RECULS.md`, `claude/CONTRADICTEUR-PLANCHER-RECULS.md`. Tests : `tests/unit/v2-recul-charge.test.js` (les trois cas, la borne des protégés, la décharge, 193-5) ; mutations : `tests/banc/mutations-recul-depart.json`.

### 9.29 L'ondulation — une zone par jour dans la routine — décidé le 31/10/2026 (chantier 193-3) (I79 à I81)

**Le problème.** La même barre deux fois dans la semaine à deux zones (lundi squat Lourd 130 × 4, jeudi squat Mix 110 × 7) : le moteur lisait l'historique par exercice seul. La dernière séance était toujours celle de l'autre zone : il proposait l'inverse du plan (`nouvelle_zone`, 11 fois sur 11 dans la simulation de six semaines), et le compteur de stagnation restait à 0 (il se remet à zéro à chaque changement de zone). Les « deux paliers en parallèle » que le §12.9 annonçait n'étaient pas réalisés.

**La zone du jour ne vient que d'un choix explicite** : `routine_exercises.zone` (migration `v2_122`, NULL = Automatique ; l'éditeur de routine, plus tard le générateur). **Jamais déduite par le moteur** de `routine_sets.reps_visees` : une routine existante reste en Automatique (**delta du 12/12/2026, option B** : le programme construit ÉCRIT la zone des reps de chaque ligne, hors Lourd et Mix, par `Moteur.zoneDe` dans `deduiteDuProgramme` ; c'est un choix du générateur, modifiable, que la séance lit comme tout choix explicite) et le code se comporte exactement comme avant (banc de comparaison exacte contre main après la 193-1). La séance démarrée copie la zone de la ligne dans `zone_plan` de l'exercice (figée : la séance en cours fait foi).

**Rang 1 (§9.1.1).** `zoneRetenue(correction, habitude, plan)` : la zone du plan pour CE jour passe avant la correction de l'exercice (`zones_exercice`, un bloc), qui passe avant l'habitude. Une correction ou un bloc ne l'efface jamais en silence : ils valent pour les jours sans zone de plan.

**Le filtre.** Quand `zonePlan` est posée, `consigneDExerciceCalcul` ne relit que les séances de l'exercice de cette zone (`sousHistoireDeZone`, la SEULE fonction de filtre), avant `contratDe` : palier, habitude, couple, test, report, compteur, repli et escalier se calculent sur cette sous-histoire. L'appartenance d'une séance passée, dans cet ordre : (1) la séance vient d'une routine (`sessions.routine_id`) dont la ligne de cet exercice porte une zone : cette zone ; (2) sinon la zone FAITE : la médiane (arrondie au-dessus) des reps des séries retenues est dans les bornes d'une zone OU rangée par `RANGEMENT` (le OU garde un jeudi Mix à 8 reps, que `RANGEMENT` seul range en Hypertrophie) ; (3) sous 3 reps (des maximaux) : aucune zone. **Jamais la zone « reçue »** (rejouée sans le plan, elle décale les zones d'un cran — mesuré). Si l'utilisateur change plus tard la zone de sa routine, ses séances passées de cette routine changent d'étiquette : une routine changée est un plan changé. La sous-histoire se rejoue DANS la zone du plan (`correction = zonePlan`, sans les lignes de zone datées) : sans cela un jeudi Mix à 8 reps serait lu « Hypertrophie » et déclencherait un faux `nouvelle_zone` à chaque séance.

**La première fois dans une zone** (sous-histoire vide) **et la sous-histoire périmée** : la dernière séance de la zone date de plus de **56 jours** (8 semaines, convention d'Aurélien : au-delà, la force a assez bougé pour qu'un calcul depuis la séance la plus récente soit plus juste) ET l'exercice a été fait depuis dans une autre zone. Alors l'historique COMPLET est lu, le passé garde sa vraie zone (`correctionsDeZone` vide) et le report de zone du §9.10 s'applique, UNE SEULE FOIS, depuis la dernière séance de l'exercice ; la zone d'avant du report est celle que cette séance a faite (pas son rejeu : une habitude mêlée d'anciennes séances Mix la lirait « Mix »). Dès qu'une séance est faite dans la zone, elle devient la dernière de la sous-histoire. Cas du couché : Mix en juin (100 × 7), Lourd en octobre (132,5 × 3) → `nouvelle_zone` Mix à ~125 kg, jamais 97,5 kg ni une reprise longue.

**Reprise (§9.9).** La règle périmée passe avant elle et (56 j < 84 j) la sous-histoire d'un exercice actif ailleurs ne produit jamais de reprise longue ; une reprise courte reste possible (écart > 3 × l'écart habituel de la zone, jusqu'à 56 j : « pas de rep de plus » au retour dans la zone, sans commentaire sur la durée). Un exercice à l'arrêt partout joue la reprise §9.9 comme avant.

**Étiquette et phrase.** « Mix · ta routine » ; « Mix · aujourd'hui » après « Juste pour aujourd'hui ». Le « Pourquoi » dit « Ta routine fixe cet exercice en Mix. Je ne lis que tes séances en Mix… » (aucun chiffre : la garde I26 en exige l'origine ; les bornes sont dans l'étiquette).

**Plan contre correction.** Toucher l'étiquette d'un exercice à zone de plan ouvre deux choix : « Changer la zone de cette routine » (écrit la ligne de routine par la file ; la consigne se recalcule) ou « Juste pour aujourd'hui » (`zone_plan` de l'exercice de la séance, dans le brouillon de l'appareil : rien en base ; la séance faite rejoint la sous-histoire de la zone FAITE). `poserZone` n'est jamais appelé pour lui. La page d'exercice dit les zones que les routines lui fixent.

**Blocs (§9.22).** Un exercice dont la ligne de routine du jour a une zone de plan est HORS du bloc ce jour-là (`enBlocDuJour`) ; il y reste les autres jours. Le bilan de fin de bloc lit tout l'historique du slug : on avertit, on ne filtre pas (cas rare).

**Une zone à ménager prime sur la zone de la routine (revue du 31/10/2026).** Comme elle prime sur la correction et la déduction (§9.1, 187 A4) : un exercice qui charge une zone à ménager (santé, kiné) garde la règle de ménagement existante, aucune série lourde, même si sa ligne de routine dit Lourd. La zone de plan Lourd est SUSPENDUE pour ce jour (la sous-histoire n'est pas lue, la règle de 187 prend la main) ; rien n'est écrit, la ligne de routine reste Lourd. Seul Lourd est concerné : un plan Mix, Hypertrophie, Volume ou Séries longues tient. Le plan porte `suspendue: true` (mode `suspendue`) ; l'étiquette dit « Mix · zone à ménager » ; le « Pourquoi » dit en une phrase que la routine fixe Lourd, que l'exercice charge une zone à ménager, que la zone est mise en pause et que la routine ne change pas. Une zone choisie par la personne elle-même reste la sienne (I75). Invariant : I79 vaut aussi pour un plan suspendu : la consigne n'est pas Lourd (sauf zone choisie par la personne), et I81 (hors bloc) tient toujours.

**Le générateur pose la zone (193-2).** Pour Force et Les deux, le programme construit écrit la zone du jour sur la ligne de chaque barre (`brouillonDeStructure` : la zone de la ligne, plus `null` en dur) ; les accessoires restent en Automatique. Les deux lignes d'une même barre (deux zones) sont **liées** et se remplacent ensemble (QUESTIONNAIRE-COACH-V2 §5 bis.1). La zone à ménager prime (ci-dessus) : le générateur ne pose pas Lourd sur une place qui la charge. La phase de 5 semaines qui l'accompagne n'écrit aucune ligne de zone (§9.22, « Une phase »).

**La variante à pause (266, 07/11/2026).** En objectif Force, la place liée du squat et du couché (la deuxième exposition, zone Mix) est leur version à pause quand elle est faisable, non écartée, hors débutant et hors zone à ménager (QUESTIONNAIRE §5 bis.1). Elle se décide comme sa barre (jamais « au max » de plus, la priorité de la barre la suit) et a son palier à elle. I148.

**Inchangés** : les paris (un par ligne couverte), les records (par exercice et reps), la fatigue 189, les reculs 193-1 (ils suivent la grosse série de la consigne du jour).

**Invariants.** I79 : une zone de plan n'est jamais remplacée en silence (la consigne d'un exercice à zone de plan porte cette zone). I80 : sous-histoire vide ou périmée (zone d'avant connue) : le report ou « première fois », jamais un palier d'une autre zone. I81 : un exercice à zone de plan n'est pas dans `programme.enBloc`.

**Limites connues.** La 1re séance d'une zone n'est pas comptée au compteur (rejouée sur sous-histoire vide) ; le compteur démarre à la 2e. Un exercice qui n'a que des maximaux (< 3 reps) n'a pas de zone d'avant : une zone de plan posée lui donne la consigne de cette zone depuis son palier, comme une correction posée à la main. Le même exercice deux fois dans une routine avec deux zones : la première ligne.

### 9.30 « Au max » disparaît — décidé le 20/11/2026 (I251 ; remplace la 193-6 du 31/10/2026, I83 à I87, et ses deltas)

*Décision d'Aurélien du 20/11/2026 : « plutôt un comportement déduit qu'une option dans le menu ; noter le ressenti ou le RPE suffit ». Règle :
TT-AUMAX-DEDUIT, corrigée par CONTRA-AUMAX-DEDUIT (C1 à C9). Deuxième des trois PR : (1) la capacité tenue, I252, fusionnée ; (2) celle-ci, la
suppression ; (3) l'identité persistée de la série de test (C5), avec sa migration. L'historique de la 193-6 (la table d'`auMaxDe`, ses deltas du
12/11, 16/11 et 20/11) vit dans l'historique git de ce fichier et dans `claude/` : il ne pilote plus rien.*

**La règle.**
1. « Au max » n'existe plus : ni carte « Dernière série au max ? », ni entrée « Au max » du menu ⋯ (séance et éditeur de routine), ni phrase
   « Au max en gardant N » ou « Jusqu'à l'échec » sous la ligne, ni étiquette « 5+ · garde N », ni marque `au_max` écrite par le générateur,
   l'éditeur, la séance ou la carte, ni réserve demandée. Le coach ne demande l'échec que par la **visée affichée** (`reserveAffichee` :
   la table, le plancher des populations protégées I160, celui de la reprise longue I206 et celui de la barre I241 ; en Franc une isolation
   reste à 0).
2. Celui qui va au bout le **note** (« sans marge », reste 0, RPE 10, « à l'échec ») : c'est un fait, lu comme toute réserve
   (`Palier.reserveDeSerie`, `Palier.cranDeSerie` — **l'exemption « Au max » du cran est retirée**).
3. **La capacité tenue** (§9.26, delta du 20/11/2026, I252, `Moteur.capaciteTenue`) remplace l'exemption du cran et C-1 (I233) : une série
   dont les reps saisies + la réserve notée atteignent les reps visées + la visée affichée a fait ce qui était prévu — aucune garde
   « sans marge », aucune sortie 169 comptée, aucun cas M, aucune porte fermée. « Facile » reste sur `reserveAtteintLeSeuil` (I234, I242).
4. Pas d'invitation à l'échec (CONTRA-AUMAX-DEDUIT C7 : la décision tient sur le coût — Refalo 2023, Morán-Navarro 2017 —, la calibration
   par l'échec est une question aux données mêlées). À revoir seulement si la mesure 4 de TT-AUMAX-DEDUIT §8 le demande.

**Ce que le coach dit** (VOIX-DU-COACH-V1, C9) : en séance, **le silence** (la dernière série redevient une série de travail, avec sa
réaction normale, bornée par I232) ; en fin d'exercice, ce que dit déjà I254 (« 100 kg × 10, sans marge : 2 de plus que prévu. ») puis
l'annonce, jamais « sans marge » comme cause devant une ligne qui monte (I162). Le « Pourquoi » ne promet plus de « série au max » : la
phrase du plancher de barre (`phraseDeLaBarre`, I241) perd sa deuxième phrase (« L'échec sur une barre passe par la série « Au max » »).

**Ce qui disparaît avec l'objet** (inventaire : le corps de la PR). `auMaxDe`, `publicPrudentAuMax`, `motsDeLAuMax`, `consigneAuMax`,
`pourquoiAuMaxEchecRecent`, `pourquoiAuMaxSouleve`, `constatAuMax`, `niveauHorsAuMax`, `AU_MAX_RESERVE_PAR_DEFAUT` ; C-1
(`reserveDemandeeAuMax`, `auMaxCommeDemande`, `effortVise.demandee`) ; l'échec par barre de la 193-6b (`faits.echecsDeBarre`,
`Moteur.echecRecentDeBarre`, §9.30 bis) ; au plan `auMaxFaitsDe`, `auMaxDuPlan`, `retirerLAuMax`, `x.auMax`, `x.propositionAuMax`,
`x.auMaxMots`, `x.auMaxEtat`, `lignes[].auMax`, le pari de la table (`fondement.au_max`, I85 : accepté perdu), le constat « Ta dernière
série me dit où tu en es » ; à la réaction au raté, le rôle `au_max` (silence K) et `pasDAuMax` (« Pas d'« Au max » sur cet exercice
aujourd'hui ») ; l'habitude (`reposPlafonne`) et le dépassement (`depassementLong`) lisent toutes les séries ; le rest-pause de
« J'ai peu de temps » ne garde plus une ligne marquée ; la fatigue (I87) ne compte plus l'arrivée ou le retrait de la marque ; la
série ajoutée (« + Série », `Routines.ajoutDeSerie`) se place après la dernière série de travail ; `Seance.definirAuMax`,
`Seance.poserAuMaxReserve`, `Routines.marquerAuMax`, `Generateur.marquerAuMax`. **Renommés, gardés** : `classeAuMax` → `classeDeBarre`
(I241, `structureDeBloc`, `testClasse`) ; `prevoirRepsAuMax` → `prevoirRepsDeLaTable` (la réaction au zéro) ; les fonctions du recul sur le
max du jour (193-5, sans rapport avec l'objet) `reculAuMax` → `reculSurLeMaxDuJour`, `phraseReculAuMax` → `phraseReculMaxDuJour`,
`pourquoiReculAuMax` → `pourquoiReculMaxDuJour`.

**La correction des reculs (193-5, §9.28 ; C4).** Un recul **sans note de réserve ne monte plus la correction** (`sansNote`, `prevision: null`) :
il n'est plus supposé « en gardant 2 » (un recul à l'échec non noté donnait une prévision plus basse de 2, donc +2,5 % à chaque séance, jusqu'à
+10 %). **La baisse reste** (CONTRA-728 D1) : elle ne lit aucune marge, un recul non noté sous la cible compte −2,5 % comme avant. *Dette notée
(CONTRA-728 N5, déjà sur main) : la grosse série non notée est supposée à 0 dans la correction (`mg === null ? 0`), à la visée affichée au plan du
jour (CONTRA-723 C4) — deux lectures à aligner.* Le « dernier recul » est le dernier recul tel que fait (plus de « dernière série Au max » qui le remplace).

**La semaine de test (C5, PR 3).** Sa « Série au max » (mode « série », §9.32) n'est **pas** touchée : « Ajouter ces lignes » la pose encore
avec `au_max: true` et sa réserve dans `au_max_reserve`, et le plan la reconnaît par cette marque. Cette lecture est **isolée** derrière deux
fonctions nommées, `Modele.estSerieDuTestEnSerie` et `Modele.reserveDeLaSerieDuTest` (avant : `estAuMax`, `reserveDemandee`), seules
autorisées par la garde (I251). Effets visibles assumés : la ligne de test perd son étiquette « Au max » / « garde N » ; son « 5+ » reste.
La PR 3 donne à la série de test une identité persistée (C5) et renomme « Série de test ».

**Données (C6).** L'app cesse de lire `routine_sets.au_max` (plus dans `COLONNES_ROUTINE_SET`) et de l'écrire (plus dans `CHAMPS_SERIE`) ;
`sets.au_max_reserve` reste dans `COLONNES_SET` pour la seule série de test, envoyée à NULL pour toute autre série ;
`profiles.cartes_semaine.au_max` n'est plus lue ni écrite. Aucune migration dans la PR. Claude.ai, ensuite : `routine_sets.au_max = false`
(un UPDATE), puis la suppression des deux colonnes et de la clé `cartes_semaine.au_max` quand plus aucune version installée d'avant
n'écrit ni ne sélectionne (`COLONNES_ROUTINE_SET` d'avant **sélectionne** `au_max` : une colonne supprimée casse leur chargement).
Les `predictions` à `fondement.au_max` restent (immuables).

**Invariants.** Supprimés : I83, I84, I85, I86, I87, I99, I150, I151, I207, I233 ; la partie « Au max » de I238/I239 ; les clauses
« Au max » de I91, I104, I120, I142, I154, I220, I26 (`regle|au_max.*`), I241. **I251** (`verifierPlan`, `verifierSansAuMax`) : aucun
exercice ne porte `auMax`, `propositionAuMax`, `auMaxMots`, `auMaxEtat`, aucune ligne marquée, aucun pari à `fondement.au_max`, aucun texte
du coach (phrases, message, constat, « Pourquoi », réaction) ne dit « Au max », la semaine de test exceptée et nommée ; **garde
d'architecture** (`v2-architecture.test.js`, « I251 ») : `au_max` / `au_max_reserve` n'apparaissent dans `v2/js/` qu'aux lignes inscrites
(la série de test : `modele.js`, `seance.js` ; I251 lui-même : `plan.js`), aucun identifiant de l'objet retiré, aucun « Au max » dans un
texte d'écran. I252 et I254 (fusionnés) restent ; I253 (21/11/2026) est la série de mesure (§9.32, delta du 21/11/2026), qui retire l'exception de la semaine de test.

### 9.30 bis L'échec sur une barre, une fois par semaine — RETIRÉ le 20/11/2026 (I99)

La 193-6b ne bornait que la réserve demandée de la dernière série « Au max » ; l'objet disparaît (§9.30), la règle et son fait
(`faits.echecsDeBarre`, `Moteur.echecRecentDeBarre`) avec lui. I99 est retiré.

### 9.31 La mobilité en fin de séance — décidé le 31/10/2026 (chantier 194-1) (I94 à I98)

*Delta daté du 31/10/2026. Maquette : `maquette-mobilite-v1`. Colonne : `profiles.zones_raides text[]` (`v2_124`, passée).*

- **Les zones raides** (`profiles.zones_raides`) : chevilles, hanches, ischios, quadriceps, épaules, haut du dos. `NULL` = pas répondu, `{}` = aucune. Saisie : écran « Des zones raides ? » du questionnaire (facultatif, après « Une zone à ménager ? ») et ligne « Zones raides » du Profil (la même feuille à puces). Écriture par la file (`poserProfil`). Colonne FACULTATIVE (`COLONNES_FACULTATIVES`).
- **Une table, dans le moteur** (`Moteur.MOBILITE_ZONES`) : par zone, les étirements tenus (famille `etirement`), la mobilité en mouvement (famille `mobilite`), les muscles que la séance doit avoir travaillés pour passer en premier, les exercices du jour qu'elle sert, la zone à ménager qui lui répond. Rapprochée de `Profil.ZONES_RAIDES` par un test.
- **Le bloc de fin** (`Moteur.blocDeMobilite`, appelé par `planDeSeance` seulement) : deux zones au plus, celles qui ont reçu le moins cette semaine, en priorité celles que la séance a travaillées ; 3 à 4 minutes par zone ; tenues de 30 à 60 s (45 s), 2 à 3 séries ; un étirement fait de chaque côté compte deux fois ; rien pour une zone qui a ses 10 minutes de la semaine (Ingram 2024). Les minutes déjà faites sont un fait de `faits.js` (`minutesDeMobiliteParZone`).
- **Avant la séance** : 2 minutes de mobilité EN MOUVEMENT, seulement si une zone raide sert un exercice du jour (chevilles → squat ; hanches → squat, soulevé ; épaules → militaire, tractions ; haut du dos → squat, militaire). Jamais d'étirement tenu avant la charge (I94).
- **Facultatif** : « Ajouter » / « Non merci » comme les chauffes, la mémoire des refus étant la leur (clé `__mobilite`) : silence après trois « Non merci » (DELTA 02/12/2026 ci-dessous : quatre semaines, dit une fois) ; valider les zones dans le Profil remet le compte à zéro. « Ajouter » pose les exercices dans la séance avec des séries VIDES (`Seance.insererMobilite`) ; le plan pré-remplit la durée. Rien n'est écrit sans le geste.
- **[RETIRÉ le 11/12/2026 : plus de zone à ménager ni de « J'ai mal » ; texte d'origine gardé pour l'historique]** **Zone à ménager** (revue des casquettes) : une zone raide qui est aussi à ménager (hanches/hanche, épaules/épaule, haut du dos/dos), ou qu'un « J'ai mal » récent touche, ne reçoit aucun étirement ; le plan dit « Ta hanche est à ménager : pour l'étirer, demande l'avis d'un kiné. » Le choix d'exercice évite une articulation à ménager (`MOBILITE_CHARGE` : genou à ménager → hanches 90/90 au lieu du pigeon) (I96).
- **[RETIRÉ le 11/12/2026 : plus de zone à ménager ni de « J'ai mal » ; texte d'origine gardé pour l'historique]** **Ajouts du kiné** : genou à ménager → les quadriceps ne reçoivent aucun étirement (flexion complète du genou), phrase du kiné comme pour la hanche ; dos à ménager → les ischios s'étirent seulement couché, dos neutre (`etirement_ischios_allonge_elastique`), jamais penchés en avant.
- **« J'ai peu de temps »** retire le bloc d'abord, avant toute série (I97) ; la carte de raccourci le dit en première ligne.
- **Consigne** : « Sans douleur : une tension nette, pas plus. » (I98). Voix : « amplitude », « souplesse » ; jamais « récupération », « courbatures », « prévention ».
- **Lecteurs** : une série de mobilité (aucun muscle primaire) est hors volume, équilibres, fatigue, palier, jeu (`porteDuVolume`) ; hors records (`optionsDeRecord.sansRecord`, `recordsBattus`) ; `serie_de_travail` (serveur) n'a aucun lecteur par muscle qui la voie — aucun SQL.
- **[RETIRÉ le 11/12/2026 : plus de zone à ménager ni de « J'ai mal » ; texte d'origine gardé pour l'historique]** **Invariants** : I94 (rien de tenu avant, 2 min au plus) · I95 (2 zones, 10 minutes, tenues 30-60 s, 3 séries) · I96 (zone à ménager) · I97 (séance raccourcie) · I98 (consigne, voix, silences).

> **Delta du 02/12/2026 (Q13 : la mobilité dit son silence ; contradicteur PR 11).** Jusqu'ici, trois « Non merci » de suite éteignaient la mobilité POUR TOUJOURS et sans un mot (`REFUS_DEFINITIFS`) ; la seule sortie était Profil › Zones raides. Désormais :
> - **UNE mémoire, UN silence** : la clé `__mobilite` suit la mécanique des chauffes (§9.41, `Plan.refuserChauffes` / `miseEnSilence` / `refusChauffesDe` / `annulerRefusChauffes`, `Moteur.chauffesEnSilence`). Seule différence : le seuil, **3** « Non merci » (`Moteur.seuilDeSilence`, `MOBILITE_REFUS_SILENCE`) au lieu de 2 ; la durée est la même, `CHAUFFE_SILENCE_JOURS` (4 semaines). `REFUS_DEFINITIFS` disparaît.
> - **Dit une fois**, au 3e « Non merci » : « Je ne te propose plus la mobilité pendant 4 semaines. » (`Moteur.phraseDuSilenceDeLaMobilite`, une seule source), avec « Annuler ». Le geste est le même que celui des chauffes (`chauffes_silence`, `slug` = `__mobilite`) ; `plan.mobilite` vaut alors `{ retiree: 'silence', avant: null, fin: null, silence: { texte, annuler } }` ; aux séances suivantes du silence, `plan.mobilite` est `null`, sans un mot de plus.
> - **« Annuler »** retire ce dernier refus (`chauffes_silence_annule`) : la proposition revient tout de suite.
> - **Au bout de 4 semaines**, la proposition revient seule et le compte repart de zéro. Valider les zones dans le Profil ou « Ajouter » remet toujours le compte à zéro.
> - **I98 amendé** : un bloc (`avant` / `fin`) n'existe jamais pendant le silence ; le silence annoncé porte la phrase du moteur et « Annuler », sur un geste de mise en silence non annulé (même forme que I130). Aucune migration : la mémoire reste sur l'appareil (la migration vers le profil, Q13 d'origine, est écartée par le contradicteur).

### 9.32 La semaine de mesure — décidé le 31/10/2026 (chantier 193-4) (I88 à I93)

> **Delta du 20/11/2026 (VOIX « Un mot par notion »).** Cette semaine s'appelait « semaine de test » : elle s'appelle désormais **« semaine de mesure »** (« Ta semaine de mesure commence le 23 nov. », « Faire une semaine de mesure »), pour ne plus rencontrer « Au max » ni le « test » de la charge au-dessus, qui reste « test ». Aucun calcul ne change.

**Delta v2 / v2 bis / v2 ter du 31/10/2026 (15 h 10, 15 h 32, 16 h 55), qui priment sur la première rédaction du prompt.** Pas de « rep lourde + contrôle » : deux façons, au choix barre par barre, et la semaine de mesure **suit** la semaine allégée.

**Quand.** Dans un programme du coach (phases de 5 semaines, 193-2), à la fin de la **2ᵉ** phase — comptée par la chaîne `blocs.precedent` du dossier, un maillon manquant = rien — **et** la semaine allégée qui la clôt terminée : allégée → test → phase suivante (la phase suivante commence une semaine plus tard). Hors programme : « Faire une semaine de mesure » dans le Profil (« Mon programme »), après 4 semaines d'entraînement au moins ; la semaine précédente allégée, sinon on propose d'alléger d'abord (le geste « Faire quand même » reste) ; pas dans les 14 jours qui précèdent une décharge planifiée. Une seule fonction : `Moteur.testProposable` (pure). Le coach propose, la personne décide ; la réponse vit dans `profiles.cartes_semaine.test` (par `poserProfil`, la file, sans colonne), elle s'annule (« Annuler la semaine de mesure »).

**Deux façons**, barre par barre (par défaut : « Viser mon max », sauf les trois cas du défaut prudent ci-dessous — `Moteur.testModeParDefaut`) ; la façon se change à la carte (Profil) ou en séance, **jusqu'au premier essai**.

**Le défaut prudent — décidé le 01/11/2026 (chantier 202, I90).** `Moteur.testModeParDefaut({ debutant, plus65, repsDuMax })` rend « **Série au max** » si la personne est **débutante** (moins d'un an), **ou a 65 ans ou plus** (`plus65`, le fait de la 197 : pas un seuil de plus, un âge inconnu ne compte pas), **ou si son max estimé vient d'une série de plus de 5 reps** (`TEST_REPS_FIABLES_MAX`) ; sinon « Viser mon max ». Les reps de `unRM` ne sont plus jetées : `faits.seriesDesMaxEstimesAvantLeTest` rend `{ charge, reps }` par barre (un max sans reps connues — import, ancien — n'a pas de condition sur les reps), le plan les lit dans `semaineDeTest.seriesDuMax`, la feuille « Semaine de mesure » du Profil donne les mêmes faits à la même fonction. La feuille **dit la raison** quand la façon n'a pas été choisie (`Moteur.testPhraseDuDefaut`) — « Ton max estimé, 160 kg, vient de 130 kg × 8. Au-delà de 5 reps, ce calcul est moins fiable : le coach propose une série au max plutôt qu'une tentative. » (Reynolds 2006, 70 adultes : étude) ; « À partir de 65 ans, le coach propose une série au max. Tu peux viser ton max si tu le connais. » (convention : aucune étude ne fixe d'âge) ; pour le débutant, sans source — et l'autre façon reste à un toucher. La façon choisie prime toujours ; la douleur récente arrête déjà le test (I92), elle n'est pas une condition du défaut. Écarté : un seuil de 50 ans (aucune source).

**Delta du 27/11/2026 — en objectif Forme, le défaut est la série de mesure (décision n° 54, étape 1 du générateur ; I90 inchangé).** `testRaisonDuDefaut` et `defautDeTest` ne lisaient ni le but ni la population protégée : un compte Forme (population protégée) recevait « Viser mon max » par défaut, sans qu'aucune source ne soutienne un max tenté pour ce but. Le défaut lit maintenant la **fiche de spécialité** : `Modele.SPECIALITES[but].testParDefaut` (`max` pour force, muscle, les deux, calisthénie et sans réponse ; `serie` pour Forme), jamais un littéral « forme » (garde `specialiteDe`). `defautDeTest` (plan) et la feuille « Semaine de mesure » (app) passent `objectif` ; la raison s'ajoute APRÈS le débutant et le 65 ans et plus (leurs phrases d'abord), AVANT les reps : « En objectif Forme, le coach propose une série de mesure plutôt qu’une tentative. Tu peux viser ton max si tu le connais. » (sans source : aucune étude ne la fonde ; le lien vers « Viser mon max » reste à un toucher). **Seul le défaut change** : la façon choisie prime toujours (`testModeValide`), la proposition de la semaine de mesure reste affichée seulement s'il y a une barre testable (D1 : le lourd reste au menu de Forme). **Muscle est inchangé** (le changement prévu est retiré : aucune source). I90 recalcule le défaut par la même fonction avec les mêmes faits (aucun invariant de plus) ; vérifié par `v2-semaine-de-test-moteur.test.js` et `v2-semaine-de-test-plan.test.js`.

1. **La montée**, commune : 50 % × 5, 60 % × 3, 70 % × 2, 80 % × 1, 87 % × 1 du max estimé, au cran de la salle (`Moteur.testMontee`).
2. **Viser mon max (1 rep)** : trois essais, jamais de 4ᵉ (`Moteur.testEssai`). 1ᵉʳ ≈ 92 % « en gardant 2 » ; 2ᵉ ≈ 97 % ; 3ᵉ réglé sur le 2ᵉ : facile (réserve notée ≥ 1) → ≈ 101 %, sans marge (ou non noté) → un cran de plus, raté (0 rep) → arrêt. Repos 4-5 min. Squat et couché « sur les sécurités ou avec un pareur ». Un 1ᵉʳ essai sans marge (alors qu'il devait garder 2) arrête : le max estimé était haut.
3. **Série au max** (`Moteur.testSerieAuMax`) : ≈ 85 % du max estimé, visée 5 reps, autant que possible, arrêt à la technique ou à 10 reps ; soulevé « en gardant 1 », 6 reps au plus ; débutant ≈ 80 %, visée 6 à 8. Pas de rep lourde ni de contrôle dans ce mode.
4. **Un seul mouvement testé par séance** (le premier non mesuré, ni refusé aujourd'hui — `Moteur.testBarreDuJour`) ; **squat et soulevé jamais le même jour** (le second reste en séance normale, `testBarresEnConflit`) ; **accessoires** : un ou deux gardés (`TEST_ACCESSOIRES_MAX`), légers, **sans « Au max »** (le plan passe la semaine de mesure à `auMaxFaitsDe` comme une allégée).

**Le max estimé** est la force estimée (Epley, `Modele.recordsDeLExercice(...).unRM`) sur les séances **strictement avant** le début de la semaine (`faits.maxEstimesAvantLeTest`) : il est figé, un essai ne déplace pas le suivant.

**Le max mesuré** (`Moteur.testMesure`) : un essai réussi à RPE 10 (réserve 0 ou non notée) **est** le max (record s'il bat l'ancien : l'essai est une série `test` comme les autres, le journal des records habituel) ; sinon l'essai lu à sa réserve (table 193-5, `maxDuJour`). Série au max : ses reps, lues à la réserve notée (0 sinon). Il est rangé dans `cartes_semaine.test.mesures[slug]` à la fin du test, et **prime sur l'estimation pendant 90 jours** (`Moteur.testMesureValable`, lu par `recordsDeLExercice` : `unRM` daté « mesuré », affiché « Max mesuré » sur la page de l'exercice). **Il n'entre jamais au journal des records** (`un_rm_estime` reste exclu, 120/D1) et **ne touche ni aux paliers ni aux consignes de travail** (I71 : un test reste hors palier ).

**Le pari.** Un par barre, posé **au lancement de la semaine, avant toute série** (`predictions.module = 'test'`, `grandeur = 'charge_kg'`, `valeur_predite` = le max estimé au cran, « ton max tombera vers X kg »). Observé à la mesure (`valeur_observee` = le max mesuré, `set_observe` = la série qui le donne ; la cohérence de la base l'exige). Aucun SQL : `predictions.module` n'a pas de CHECK.

**L'arrêt.** « J'ai mal » (sur l'exercice, ou récent : 42 jours), un essai raté, un 1ᵉʳ essai sans marge, « Arrêter le test » (la technique lâche, le dos s'arrondit ; au militaire, le bas du dos se cambre) : aucune charge de plus n'est proposée. « Pas aujourd'hui » : la barre est écartée aujourd'hui et se teste au jour suivant où elle est travaillée ; la semaine passée, elle est retirée et le bilan dit « pas testé ».

**Pas d'essai sur un vieux max — décidé le 19/11/2026 (tour de table + contradicteur à froid ; I224 à I227).** Constat réel : le squat d'Aurélien, fait une seule fois le 18/04 (100 kg × 5, force estimée 116,7 kg), a reçu en semaine de mesure (16/11) un essai à 107,5 kg × 1 (92 %), après sept mois sans squat. Un max estimé sur une série ancienne dit ce que la personne portait alors, pas ce qu'elle porte : régler un essai maximal dessus est faire un pari à l'aveugle (la force se perd en semaines d'arrêt, lentement d'abord : Bosquet 2013, https://pesquisa.bvsalud.org/bvsms/resource/pt/mdl-23347054 ; Stronger by Science, détraining, https://www.strongerbyscience.com/detraining/). **Règle** (`Moteur.testBarreTestable({ max, reprise })`, UNE fonction) : une barre SANS max (`unRM` nul) ou EN REPRISE LONGUE (`Moteur.repriseDe` = `longue` au PREMIER JOUR de la semaine, sur les séances strictement antérieures de la barre — la notion de §9.9, ses 84 jours, aucune fenêtre de plus ; `faits.reprisesAvantLeTest`) ne reçoit, en semaine de mesure, ni essai, ni montée, ni série « Au max », ni pari, proposés d'office. Le max d'une barre testable reste `unRM`, sans décote ; les chauffes ne changent pas (`e1rms` du plan, `maxEstimesAvantLeTest` inchangée). **Le max mesuré** (90 jours, `testMesureValable`) n'entre pas dans le max d'avant la semaine (`unRMAvantLeTest` ne lit que l'estimation) : une barre en reprise longue n'est pas testée même avec une mesure encore « valable » — la condition est la reprise, une seule notion. **Le créneau** : `testBarreDuJour` écarte les barres non testables AVANT de choisir, `testBarresEnConflit` ne les compte pas : une barre récente ne passe pas « en conflit » à cause d'une vieille. **La proposition** : `testProposable` reçoit `barresTestables` (le nombre de barres testables sur les quatre) ; zéro = pas de semaine proposée (`aucune_barre`), ni par la carte de fin de phase ni par le Profil. Les paris du lancement ne se posent pas pour une barre sans essai. **Les mots** (`Moteur.phraseSansEssai`, I26 : la série et sa date citées, date absolue, jamais une durée) : « Squat : pas d’essai cette semaine. Ta force estimée vient de 100 kg × 5, le 18 avr. : je n’ai pas de série assez récente pour régler un essai. » ; sans aucune série estimable : « Squat : pas d’essai cette semaine. » Là où la semaine liste ses barres (la carte en séance, la feuille du Profil) ; le bilan dit « pas d’essai », jamais « pas testé ». Aucun geste « Faire quand même une série au max » n'existe, aucun n'est ajouté. **Invariants** (`verifierSemaineDeTest`, relus dans les ENTRÉES : `maxEstimes`, `reprises`) : I224 aucun essai, montée, série au max, ajout ou pari proposé pour une barre en reprise longue ou sans max, et elle dit « pas d’essai » ; I225 une barre non testable ne prend jamais le créneau du jour, et la première barre testable non faite ni refusée le prend (I89 relu) ; I226 (I90) sans max, aucune charge proposée (le « vrai par défaut » de `pres` est fermé) ; I227 (I93) pas de pari sans max.

**Les écrans.** La carte de fin de phase (« Faire la semaine de mesure »), la feuille « Semaine de mesure » du Profil (façon barre par barre, lancer, annuler), la carte de la barre testée en séance (montée, consigne, « Pourquoi », mesure), le bilan en tête de Saisie à la fin (« Couché : 154 kg → 157,5 kg. », l'objectif à 1 rep « Pas encore »). Le plan **propose** des lignes, il n'en écrit aucune : la structure de la séance reste celle de la routine.

**Invariants.** I88 : jamais plus de trois essais, le 3ᵉ plus lourd que le 2ᵉ. I89 : une seule barre testée par séance, squat et soulevé jamais ensemble, aucune semaine de mesure hors de sa semaine. I90 : la montée, les essais et la série sont aux pourcentages du max estimé (à un cran près) ; la série au soulevé garde 1 rep, 6 au plus ; la façon proposée est celle choisie. I91 : aucun « Au max » en semaine de mesure ; au plus deux accessoires gardés. I92 : un arrêt ne propose plus rien. I93 : le max mesuré n'est jamais sous un essai réussi à RPE 10 ; le pari est du module `test` et vaut le max estimé au cran.

**Lecteurs traités.** Plan (`semaineDeTestDuJour`, `semaineDeTestDExercice`), `verifierSemaineDeTest`, page de l'exercice (`recordsDeLExercice`), carte de fin de phase, Profil, Saisie (bilan), paris. **Non touchés, avec la raison** : les paliers, la consigne de travail et le compteur de stagnation (le test reste hors palier) ; le journal des records (immuable, pas d'estimation) ; l'objectif et sa projection (ils lisent la table cumulée des records, que les essais alimentent déjà : un vrai max la fait monter) ; le générateur (il ne sait rien de la semaine de mesure).

**Les lignes.** Sur la carte de la barre testée, « Ajouter ces lignes » (un geste, rien en silence) pose, par le chemin d'insertion des chauffes (`Seance.insererChauffes`), la montée (échauffements) puis le 1ᵉʳ essai en type `test` — ou la « Série au max » avec sa `au_max_reserve` — aux charges du plan ; « Ajouter l'essai suivant » pose les suivants un à un, quand les lignes posées sont validées ; « Annuler les lignes » retire celles que personne n'a validées (`test_pose`). Le plan ne pose jamais plus d'un essai à la fois (I88).

**Limites connues.** Un essai noté sans RPE compte comme sans marge. Le bilan n'indique pas « record » (le journal des records le dit à son heure).
**Correctif 20/11/2026 — l'essai raté garde son type.** « Oui, manquée » et « J'ai eu mal » sur un essai à 0 rep ne le retypent plus `echec` (`Seance.marquerManquee`) : il reste `test`, `faitsDeTest` le compte, `testEssai` s'arrête (`arret = 'rate'`, ou `'mal'`), aucune charge n'est plus proposée (I92) et le max mesuré se range depuis les essais réussis (I93). Aucune réaction au zéro n'est posée sous un essai de test (`estTest` l'exclut de `estZeroDeTravail`).

**Delta 27/11/2026 — « Sur les sécurités » à la série de mesure (sécurité, décision du fondateur ; contradicteur à froid « Technique et sécurité », §2).** La série poussée au bout (réserve 0, « autant que tu peux ») au squat et au développé couché à la barre ne rappelait pas les sécurités : `testSerieAuMax` calculait bien `surLesSecurites` (classe `squat` ou `couche`), `testConsigneSerie` ne le lisait pas. Elle dit maintenant, à la FIN de la même consigne (aucun élément de plus : la consigne jaune compte pour 1, I269 à I271), comme l'essai (`testConsigneEssai`) : « Tu t'arrêtes quand la technique lâche. Sur les sécurités ou avec un pareur ; sinon, vise 1 en réserve. » L'issue pour qui n'a pas de sécurités est écrite : jamais « sur les sécurités » sans elle. Le « 1 » est une constante (`TEST_SERIE_RESERVE_SANS_SECURITES`), citée par la source `test.reserve_sans` (I26). Le développé militaire et le soulevé de terre ne sont pas concernés (leur série ne change pas). Aucun invariant nouveau : I26 (la citation), I162 et I165 (aucun verbe de la consigne ne change), I269 à I271 (la tête) tiennent ; `tests/unit/v2-serie-de-mesure-securites.test.js`.

**Delta 21/11/2026 — la série de mesure, une marque en base (fin du chantier « Au max », I253 ; tour de table et contradicteur à froid du 20/11/2026, `TT-MARQUES-RESTPAUSE` point 1 corrigé par `CONTRA-MARQUES-RESTPAUSE` §1).** *Avant* : la série du mode « série » se reconnaissait à `sets.au_max_reserve` (0 à 3) ou à `au_max` (`Modele.estSerieDuTestEnSerie`, `reserveDeLaSerieDuTest`), une colonne d'« Au max » que les versions installées d'avant #728 écrivent encore sur la dernière série « Au max » d'une routine et qui doit disparaître (C6). *Règle* : **la série de mesure est la série qui porte `sets.serie_de_mesure = true`** (boolean NOT NULL DEFAULT false, v2_1xx). Seul le geste « Ajouter ces lignes » la pose (`Seance.insererChauffes`, la ligne du plan `{ test: true, type: 'travail', mesure: true }`) ; elle part dans `lignes()` (toujours envoyée, `false` compris), se relit de la base (`reprendre`), et `refaire` ne la recopie jamais (`vider`). Sa place et sa réserve ne disent rien. UNE lecture : `Modele.estSerieDeMesure(s)` = la marque ET `typeDe(s) === 'travail'` ET une série qui compte (pas `hors_calcul`) — changée en chauffe par « Modifier », elle ne mesure plus ; un seul lecteur de la mesure, `faitsDeTest`, qui prend la **première** série marquée par `validee_a`, puis par sa place dans l'exercice (deux appareils hors ligne peuvent en poser deux ; **aucun index unique** : son refus, définitif, bloquerait la file). Colonne **facultative** côté app tant que la migration n'est pas passée (`donnees.js`, COLONNES_SERIE_FACULTATIVES) ; la migration passe AVANT la vérification sur la prévisualisation (elle tourne sur la vraie base). `au_max_reserve` n'est plus ni lue ni écrite (plus dans COLONNES_SET) : la colonne reste en base, sans lecteur, jusqu'à sa suppression (C6). *Le mot* : « Série de mesure » (consigne « Série de mesure : 85 kg, visée 5 reps, … »), le bouton « Plutôt une série de mesure », le bandeau « … · série de mesure », le défaut « le coach propose une série de mesure » ; l'autre façon garde « viser ton max ». *Anciennes versions et séances faites* : hors du jour de mesure rien ne lit la marque (la mesure vit dans `cartes_semaine.test.mesures`, le pari dans `predictions`) ; une série d'une version d'avant (`au_max_reserve` seule) n'est pas reconnue : la mesure se tait, jamais une mesure fausse ; la reprise SQL marque les séries déjà observées par un pari `test`. **I253** (`verifierSemaineDeTest`, relu depuis les ENTRÉES : la marque par son prédicat, le choix de la première refait à part) : en mode « série », `mesureSerieId` est l'id de la première série validée de l'exercice qui porte la marque, de type travail, qui compte (`null` s'il n'y en a pas) ; aucune mesure sans série marquée ; la mesure (charge × reps) vient de cette série ; une série sans la marque n'entre jamais dans la mesure, quelle que soit sa place. **Garde d'architecture** : `serie_de_mesure` ne se lit que par `Modele.estSerieDeMesure`, ne s'écrit que dans `seance.js` ; la garde I251 perd l'exception de la semaine de test (plus aucune ligne `au_max*` dans `modele.js` ni `seance.js`) et sa garde textuelle vise aussi les littéraux de `moteur.js`, en minuscules comme en majuscules. I88 à I93 inchangés. *L'ordre de la première* : l'INSTANT de `validee_a` (jamais le texte), une série validée sans `validee_a` (relue de la base, `partEnBase`) après les autres, puis sa place ; une règle lue par `faitsDeTest` et par I253, qui lit l'exercice par `x.iExo`. *La passerelle d'un brouillon d'avant* : à la relecture d'un BROUILLON seulement (`chargerSeanceLocale`, `Seance.marquerLeBrouillonDAvant`), une série validée posée par le test (`test_pose`) et qui porte `au_max_reserve` reçoit la marque — sinon le plan reproposerait « Ajouter ces lignes » à qui a déjà fait sa série ; jamais sur une séance lue de la base (`au_max_reserve` y est aussi un « Au max » de routine) ; la mesure déjà rangée ne s'écrase pas (même séance, même valeur). *Base (Claude.ai, À APPLIQUER)* : `sets_efface_observation_type` devient `BEFORE UPDATE OF type_serie, serie_de_mesure` : une série qui perd sa marque perd l'observation de ses paris, comme une série qui change de type. **Comportement voulu** : « À l'échec » (ou tout changement de type) sur la série de mesure lui retire la mesure — le type n'est plus `travail`, `estSerieDeMesure` ne la lit plus, et la base efface l'observation du pari ; la mesure se tait, jamais une mesure fausse. La reprise SQL est idempotente et se rejoue une semaine après le déploiement (les versions d'avant posent encore l'ancienne forme). *Non traité, noté* : les trois lectures `test_pose !== true` du plan (la charge saisie de référence, les reps de la 1re ligne, le décompte du repos) ne reconnaissent pas une série de mesure relue de la base sans `test_pose`.

### 9.33 Le rest-pause (lecture seulement depuis le 21/11/2026) et le muscle étiré — décidé le 31/10/2026 (chantier 196) (I105, I106, I268)

*Delta daté du 31/10/2026. Maquette : `maquette-muscle-et-phase-v1` (4 passes de casquettes). Colonne : `exercises.accent_allonge` (`v2_126`, passée, 23 exercices marqués). Aucun SQL de plus : le rest-pause n'a ni type ni colonne.*

- **Une seule notion, sans stockage** : « on ne stocke que l'observé » (MODIFICATEURS-SERIE §2.2). Un rest-pause est une série de travail suivie de lignes `degressive` à la MÊME charge ; `Modele.restPauseDe` le lit (une mini-série marquée `rest_pause` en séance, pas encore chargée, en est une aussi). La première partie est LA série de travail : elle seule décide du palier (une mini-série à bout de souffle ne mesure pas ta charge), les mini-séries sont des dégressives donc hors travail : le rest-pause compte pour UNE série. Les reps cumulées se disent à part sur la ligne (« N reps avec les mini-séries »).
- ~~**Le geste**~~ **RETIRÉ le 21/11/2026** (voir le delta ci-dessous) : le menu ⋯ n'offre plus « Rest-pause » (`Moteur.peutRestPause`, `Seance.ajouterRestPause`, `restPauseDeLaFeuille` supprimés). Ce qui reste : le plan ne traite jamais une mini-série en dégressive du coach (pas de baisse de 22,5 %, pas de phrase) ; son fantôme est la charge de la série de travail (`source: 'rest_pause'`).
- ~~**« J'ai peu de temps », objectif Muscle**~~ **RETIRÉ le 21/11/2026** : l'étape 0 de la coupe (3 → 2 séries, la dernière en rest-pause), sa ligne de carte et son « Pourquoi » (qui citait Sødal 2023 à tort : cette méta-analyse porte sur la dégressive) n'existent plus ; la coupe commence au cardio de fin, comme pour les autres objectifs. La routine n'est jamais touchée.
- **Le muscle étiré** (`accent_allonge`, `Modele.estAccentAllonge`) : à égalité, le générateur (`choisirBrut`, `unExercice`) préfère l'exercice qui charge le muscle étiré (Maeo 2021 : leg curl assis +14 % contre +9 % couché), et l'échange d'exercice le propose en premier, après l'historique (un exercice déjà fait n'est jamais rétrogradé). Jamais de changement d'une routine existante.
  - **Delta 27/11/2026 — jamais devant une barre** : `choisirBrut` ne laisse plus l'allongement passer devant un candidat de tête dont l'engin est la barre (le mouvement principal : `squat_barre`) ; sur le vrai catalogue, un compte neuf en Force ou « Les deux » recevait `split_squat_bulgare` à la place. Test : `tests/unit/v2-generateur-squat-catalogue-reel.test.js` (extrait du catalogue réel, avec la colonne).
- **Invariants** : I105 (la mini-série reprend la charge de sa série de travail, sans dégressive ni phrase du coach) · I106 (hors couverture, sans pari : une série rest-pause = une série de travail).

**Delta 21/11/2026 — le coach ne propose plus le rest-pause (décision du fondateur ; tour de table du 21/11/2026, `TT-RESTPAUSE-RETRAIT` ; I268).** Trois portes retirées : le bouton du menu ⋯, l'étape 0 de « J'ai peu de temps » en objectif Muscle (avec sa ligne de carte et son « Pourquoi »), et le levier « Rest-pause » de la réaction après un raté (§9.39, libellé compris). Raisons du tour de table : (1) la science ne donne qu'un argument de temps : Prestes 2019 (JSCR, PMID 28617715, petit échantillon) et Enes 2021 (APNM, PMID 34260860 ; protocole à reps fixées, pas « à l'échec ») ne montrent aucun gain de muscle par rapport à des séries classiques à volume égal ; Refalo 2023 (Sports Med, PMC9935748) : aucune preuve que l'échec fasse mieux que s'arrêter avant ; Tsartsapakis 2026 (méta-analyse sur les méthodes avancées, PMC12922048) : aucun avantage pour le muscle chez des récréatifs ; Sødal 2023 (Sports Med Open, PMID 37523092) porte sur la dégressive, pas sur le rest-pause (citation fautive retirée) ; (2) aucune application de référence vérifiée ne le propose d'elle-même (Hevy : quatre types de série à choisir à la main, aucun rest-pause ; Alpha Progression : une entrée de glossaire) ; RP et StrengthLog le déconseillent sur les mouvements lourds et techniques, et au débutant ; (3) l'ergonome : la décision tombait au pire moment (fatigué, entre deux séries), sans minuteur de 15 s, à côté de « +1 min », « Prendre X kg » et « Dégressive », et le levier du raté poussait vers l'échec, y compris une population protégée. **Ce qui reste** : `Modele.restPauseDe`, une LECTURE : une dégressive faite à la MÊME charge que sa série de travail s'affiche « rest-pause » avec les reps cumulées (MODIFICATEURS-SERIE §2.2), rien n'est stocké ; le lexique garde le mot, comme description (« Des mini-séries à la même charge que ta série de travail… », sans « échec », sans source). **Un brouillon en cours qui porte encore une mini-série marquée `rest_pause`** ne casse rien : la marque est lue par `restPauseDe` (donc la mini-série reste affichée, hors travail), `plan.js` la lit (`ligne.restPause`, rôle `hors`, fantôme à la charge de la série de travail), I105 et I106 la tiennent ; testé par `v2-rest-pause-plan-196.test.js`. **Invariants** : I105 (une mini-série : sa charge est celle de sa série de travail, ni dégressive du coach ni phrase sur elle ; la clause du fantôme reste pour les vieux brouillons) · I106 (hors couverture, sans pari : une série rest-pause = une série de travail) · **I268** (`verifierSansRestPause`, `Plan.verifierPlan`) : aucune chaîne d'un plan (phrase, bouton, levier, carte) ne dit ni ne nomme le rest-pause ; seules la clé `restPause` d'une ligne et `fantome.source` en gardent la lecture ; garde d'architecture `tests/unit/v2-sans-rest-pause.test.js` (plus de `peutRestPause`, `ajouterRestPause`, ni de journal, levier ou bouton « rest_pause »). À mesurer côté Claude.ai (lecture seule) : les `sessions.gestes` `rate_prise` avec `bouton = 'rest_pause'` depuis le 31/10, et les dégressives à la même charge faites à la main.


### 9.34 La sèche : une baisse attendue n'est pas une alerte — décidé le 31/10/2026 (chantier 198) (I107, I108)

*Delta daté du 31/10/2026. Maquette : `maquette-muscle-et-phase-v1`. Diagnostic : aucune règle ne baisse le volume d'office en sèche (propositions et choix de la personne seulement) ; la phase `seche` existe déjà et plusieurs règles la lisent (§14.11, I23, I48, relecture N3 du générateur).*

- **Rien d'autre ne change** : la sèche garde ses règles (pas de série de plus, pas de dégressive proposée, « une série de moins » à la demande). Le coach ne baisse jamais ton volume d'office en sèche : le couper n'aide pas à garder ton muscle (revue de 15 études).
- **La baisse générale (§14.11)** : la carte exige plus de 5 % par exercice. En sèche, quand au moins 4 exercices et 40 % des suivis baissent de 2 à 5 % (moyenne arrondie de 5 % au plus ; sous 2 % : bruit), le plan porte `baisseAttendue` à la place de la carte, sans geste : « Tes séries baissent un peu » / « Couché, squat, rowing : −3 % en moyenne depuis 3 semaines. En sèche, une baisse jusqu'à 5 % est attendue : tu manges moins, pas encore de quoi alléger. Garde tes charges. » (« en sèche » une seule fois). Mêmes garde-fous que la carte : une fois par épisode (4 semaines), ni semaine allégée ni « série de moins » en cours. Au-delà de 5 %, la carte habituelle (semaine allégée, ou une série de moins) revient.
- **Aucune règle sur le poids (202)** : la vitesse de perte de poids n'est jamais commentée (l'en-tête de `poids.js` prime). La baisse attendue dit seulement d'où ça vient, repliée : une convention du coach (une baisse de 2 à 5 % des charges en sèche), registre `SOURCES`, clé `seche.baisse`, type convention. Garthe 2011 (24 athlètes) suit la masse maigre, pas la force : il ne mesure pas cette baisse et n'est plus cité comme sa source (revue des règles, lot D).
- **Invariants** : I107 (la phrase n'existe qu'en sèche, sans carte ni semaine allégée, 0 à 5 % en moyenne, se refait de la règle, « sèche » une fois) · I108 (une carte de baisse en sèche annonce plus de 5 %).

### 9.35 La calisthénie, cinquième objectif — décidé le 31/10/2026 (chantier 195) (I100 à I104)

**Delta daté du 31/10/2026.** `profiles.objectif` accepte `calisthenie` (`v2_125`). Ce que le moteur et le plan en font :

- **La marche d'habileté (I100).** `Modele.marcheSuivante(index, slug, { objectif })` : un rang au-dessus fait seulement d'habiletés (pistol, pistol lesté,
  pompes en équilibre mur et libre, archer, un bras) ne se propose QUE si l'objectif gelé du plan est `calisthenie`. Partout ailleurs la règle du
  17/10 tient (jamais proposée) : le générateur ne propose jamais un pistol à qui ne fait pas de calisthénie. Quatre échelles de plus (`v2_125`) :
  `squat_poids_du_corps` (squat, squat bulgare, pistol, pistol lesté), `pont_fessier` (pont, une jambe, soulevé une jambe, nordique assisté, nordique),
  `rowing_inverse` (rowing inversé, pieds surélevés), `pompes_pike` (pike, pike surélevées, équilibre mur, équilibre libre). La clé d'une échelle est le
  slug de son rang 1 (le nom que montre la carte « Tes échelles »). Le passage de marche est celui de §9.17 bis (8 reps, deux séances ; une en Franc).
- **Au max (§9.30) — retiré le 20/11/2026.** Avant : `Moteur.auMaxDe` en calisthénie : un exercice de poids du corps = « Au max, en gardant 1 » (réserve 1, la Recommended Routine évite
  l'échec) ; une figure (mesure en secondes) : rien, jamais d'échec (`figure: true`).
- **Invariants.** I100 : une marche d'habileté proposée hors objectif calisthénie est refusée. I104 (retiré avec « Au max », 20/11/2026 ; I251 le couvre) : jamais « Au max » (ligne marquée ou proposition) sur
  une figure. I101 à I103 sont ceux du programme (`Generateur.verifierCalisthenie`) : I101 au plus 3 séances avec une figure par semaine et jamais deux séances
  de suite (une séance sur deux) ; I102 aucune figure avec une zone à ménager coude ou épaule ; I103 aucun exercice qui demande une barre de traction quand
  Ma salle la dit absente.
- **Le programme.** Corps entier, 2 à 4 séances, trois supersets par séance (tirage + jambes, poussée + charnière, tirage + poussée), une figure en tête de
  séance (tête fraîche, en secondes : `duree_cible_s`, jamais `reps`). Chaque exercice est la marche de la personne sur son échelle (la plus haute déjà faite,
  sinon la marche de départ du questionnaire). Sans barre de traction, le coach dit : « Pour progresser en tirage, il te faut une barre ou des anneaux. »

- **Delta du 28/11/2026 — la calisthénie respecte les zones à ménager (mise en conformité, aucune règle nouvelle).** Rejeu : calisthénie 3 j, poids du corps, « genou à ménager », « pistol : oui » donnait `pistol_squat` 3 × 5, `menage: false`, aucune phrase. Maintenant : les places `cal_*` entrent dans `CHARGE_ZONE` (genou : jambes ; hanche : jambes, charnière ; dos : jambes, charnière, tirage, rowing ; épaule et coude : poussée, pompes) et `genererCalisthenie` lit `estMenagee`, la fonction des autres buts. Une place ménagée **descend d'un cran** sur son échelle (plancher : la première marche), **jamais le pistol ni le bulgare avec un genou ou une hanche ménagés**, garde toutes ses séries, a des reps au moins celles d'un secondaire (`repsDeLaPlace`, la même fonction que `ligne()`), est marquée `menage` (donc exemptée du raccourci) et l'aperçu la dit avec la phrase existante : « Tu ménages ton genou : …, sans série lourde. Toutes ses séries restent. ». La figure reste retirée avec coude ou épaule (I102, inchangé). **Lecture en séance** : `MOTIFS` reçoit les motifs `cal_*` (les marches des échelles : pistol, dips, ponts, nordiques, rowing inversé, pompes), pour que `zonesQueChargeLExercice` (séance, I282, plan) voie un pistol déjà dans une routine ; ils ne servent pas à choisir. **Même jour, place lourde** : `generer` essaie d'abord une barre de la famille (`familleDeBarre`) pour une place `lourd`, même devant l'historique (rejeu : « hack squat 12 séances, squat à la barre 2 » donnait Hack squat 4 × 4 `lourd: true`) ; le repli sur une autre sélection ne change pas. **Non traité, décision de coaching** : « Remplacer » une grosse place par une machine garde zone Lourd et `lourd: true`, comme le fait le repli quand aucune barre n'est faisable (fixtures 193-2 : couché écarté → haltères) ; à trancher avant de toucher `ligneDeFamille`. Vérifié par `tests/unit/v2-calisthenie-generateur.test.js` et `tests/unit/v2-generateur-force-lignes.test.js`.
- **Delta du 03/12/2026 — épaule et coude à ménager : dips, tractions, tirage vertical (SEC-08, décision 107, Q6, aucun invariant).** Dans `CHARGE_ZONE` : l'épaule ménagée ajoute un motif `dips` (lecture seule, comme les `cal_*` : aucune place ne le choisit, mais `zonesQueChargeLExercice` voit tous les dips d'une routine, barres, banc, machine, anneaux, assistés, lestés) ; le coude ménagé ajoute `tirage_vertical`, `forme_tirage_vertical` et `cal_tirage` (les tractions et le tirage à la poulie, le motif entier). **Pas le développé incliné.** Une place qui charge la zone garde son exercice et toutes ses séries, sans série lourde (`menage`) ; l'aperçu nomme les exercices par sa phrase existante (« Tu ménages ton coude : …, sans série lourde. Toutes ses séries restent. »). Mesure du 02/12/2026 (Claude.ai) : les 3 comptes réels qui ménagent l'épaule ou le coude n'ont fait aucune série de dips, de tractions ni de tirage vertical : seuls les programmes générés à l'avenir changent. Le programme `neuf_4j_muscle_epaule_coude` du fichier de cas 60-6 change : ses deux places de tirage vertical passent `menage: true` ; le fichier reçu de Claude.ai reste intact (octets épinglés), l'écart s'écrit dans `v2-generateur.test.js` et `v2-generateur-force.test.js` (`ECART_SEC08`). **Source des dips, à lire avec ses limites** : McKenzie, Crowley-McHattan, Meir, Whitting et Volschenk, « Glenohumeral Extension and the Dip: Considerations for the Strength and Conditioning Professional », *Strength and Conditioning Journal* 43(1), 2021, 93-100 (DOI 10.1519/SSC.0000000000000579), qualifient l'extension gléno-humérale en fin d'amplitude, celle du bas du dips, de « position vulnérable » ; les mêmes auteurs (*IJERPH* 19(21), 2022) rappellent que le risque pour la capsule antérieure est « suggéré » et peu étayé, et ne mesurent ni la capsule ni l'articulation acromio-claviculaire. C'est donc une prudence d'ordre conservateur (garder l'exercice, retirer la série lourde), pas une preuve de lésion ; aucune source trouvée ne porte l'articulation acromio-claviculaire. **Non traité, noté** : un coude ménagé ne lit toujours pas les dips (`dips_triceps`, `dips_banc`) alors qu'il lit déjà `dips_torse` par `cal_poussee` ; à trancher par Aurélien. Vérifié par `tests/unit/v2-zones-epaule-coude-sec08.test.js`.
- **Delta du 03/12/2026 — le coude ménagé lit tous les dips (décision 168, aucun invariant).** `CHARGE_ZONE.coude` ajoute le motif `dips` de l'épaule (le même, jamais une seconde liste) : il couvre `dips_triceps` et `dips_banc` (le cas demandé), mais aussi `dips_torse`, `dips_negatif`, les dips assistés, élastiques, lestés, `machine_dips_assis` et `dips_anneaux`. Une place ou une ligne déduite qui charge le coude garde son exercice et toutes ses séries, sans série lourde (`menage`). Le « non traité, noté » du delta SEC-08 ci-dessus est tranché. Aucune place du gabarit ne choisit un dips : ce sont les routines et les programmes déduits qui changent, jamais un programme généré ; aucun cas de 60-6 ne change. Vérifié par `tests/unit/v2-zones-epaule-coude-sec08.test.js`.
- **Delta du 09/12/2026 — Forme : un tirage horizontal à chaque séance (décision 167, aucun invariant).** Constat : le gabarit Forme alternait le tirage (vertical aux séances A et C, horizontal à la B) : 3 séries de rowing par semaine pour 6 à 9 de poussée, soit 0,50 à 2 séances et 0,33 à 3, sous le `SEUIL_TIRAGE` de 0,60 de la carte « Tirage et poussée, à l'horizontale » : l'app aurait corrigé son propre programme. Règle : chaque séance du gabarit porte un `forme_tirage` (3 × 10) ; le `forme_tirage_vertical` reste aux séances A et C (rangs pairs), placé avant lui. Rapport horizontal : 1,0 à 2 et à 3 jours ; coût : 3 séries de plus aux séances A et C. Tour de table (kiné, coach, pratiquant) du 09/12/2026 : confirmé ; la science ne fixe pas 0,60 (rapport de force poussée/tirage mesuré à 1,57:1 chez l'homme actif, Negrete et al. 2013 ; ACSM : chaque grand groupe au moins 2 fois par semaine), la raison est la fréquence du haut du dos et la cohérence avec la carte. Aucune règle du coach ne change ; seuls les programmes générés à l'avenir changent. Vérifié par `tests/unit/v2-forme-rowing-chaque-seance.test.js`.

> **246 — trois notions du poids, distinctes.** `poidsDeFatigue` (198) reste une autre notion : médianes de deux fenêtres pour la baisse attendue en sèche ; il ne lit PAS `Poids.tendanceDuPoids`. `Poids.poidsALaDate` est le seul « poids à une date » pour un calcul (rapport au poids, score publié) ; `Poids.poidsAutourDe` est l'interpolation du bilan seul.

### 9.36 Forme et santé — décidé le 31/10/2026 (chantier 197) (I110 à I112)

*Delta daté du 31/10/2026. Maquette : `maquette-forme-sante-hybride-v1`. Recherche : OMS 2020, ANSES, ACSM 2026. Aucune colonne nouvelle.*

- **Le générateur** (objectif `forme`, `Generateur.generer`) : 2 à 3 séances « Corps entier » (jamais plus de 3, même à 5 jours déclarés) de six mouvements — squat ou fente, charnière, poussée, tirage, porté, gainage —, 2-3 séries, « en gardant 2 reps » (un seul chiffre, jamais une fourchette : §9.26, plancher `RESERVE_PLANCHER` = 2 ; la fourchette « 2 à 3 » de l'ancien texte n'est jamais affichée) ; pas de figure, pas d'échec (`auMaxDe` forme = rien). La durée de séance du profil raccourcit comme pour les autres objectifs (`duree_seance_min`). Les gainages et l'équilibre se visent en durée (30 s) : `duree_s` sur la ligne, `duree_cible_s` sur la série de la routine. `famille: false` rend le gabarit d'avant (les cas de 60-6). **Le porté n'a aucun exercice au catalogue** (relevé du 31/10/2026) : sa place saute tant qu'il n'y en a pas.
- **65 ans et plus** (`Moteur.plusDe65Ans`, la borne de la prudence de montée ; lu sur `profiles.date_naissance`, inconnu = rien de deviné) : un exercice d'équilibre (`equilibre_une_jambe`) par séance du générateur ; et, posée par le PLAN (`plan.puissance`, jamais l'écran), la consigne « Monte vite, descends en contrôlant. » sur UN polyarticulaire léger de la séance (`Moteur.exerciceDePuissance` : le premier dans l'ordre, jamais une barre, mesuré en reps, hors zone à ménager et douleur récente). Raison : la puissance à 30-70 % améliore la fonction physique (ACSM 2026, adultes en bonne santé ; la source ne parle pas de chutes). Le plan se tait en Édition et en « Juste un carnet ». **La dernière série « Au max » (chantier « première séance sûre », PR 1, I150) : jamais à l'échec pour un 65+ connu, au plancher « en gardant 2 reps » (§9.30).**
- **« Ta semaine »** (`faits.semaineDeForme`, un fait de `faits.js`) : renforcement = les jours de la semaine avec une séance de musculation, sur 2 ; cardio modéré = les minutes des séries d'exercices de nature `cardio`, sur 150 min, **l'intense compte double** — l'intensité est lue sur ce qui existe : le RPE de la série (8 ou plus = intense, convention) ; sans RPE, tout est modéré. Descriptive : « Il te reste N min », jamais « en retard », jamais l'assiduité reprochée. Affichée sur « Ton parcours » en objectif Forme seulement, jamais en « Juste un carnet », cachable (`profiles.cartes_semaine.forme_semaine = { masquee: true }`). Les repères sont dits comme tels : « pas une prescription ».
- **Phrases** : aucune promesse médicale (ostéoporose, dos, diabète) ; la phrase d'alerte : voir le delta du 02/12/2026 (SEC-18) ci-dessous (elle remplace « Si une douleur dure, demande l'avis d'un médecin ou d'un kiné »). Le sport sur ordonnance relève du médecin.
- **La mobilité en priorité** : `priorites` ne contient que des clés de zones musculaires et des exercices — pas de mobilité (relevé du 31/10/2026). Non ajoutée : la mobilité a ses `zones_raides` (§9.31).
- **Invariants** : I110, la consigne de puissance seulement avec un âge connu de 65 ans ou plus, jamais en Édition ni en « Juste un carnet », la phrase est celle du moteur ; I111, l'exercice est dans la séance, polyarticulaire, léger, en reps, hors zone à ménager et douleur récente ; I112, aucune promesse médicale.

*Delta daté du 02/12/2026 (Q5, « la poulie d'abord »). Constat : à « 1 à 3 ans » de pratique, le tirage vertical de Forme donnait 3 × 10 tractions (55 ans, 2 ans de salle, jamais de tractions). Règle : dans `forme_tirage_vertical`, le tirage à la poulie passe avant les tractions, à toute ancienneté ; le tri par historique de `choisirBrut` rend les tractions à qui en a déjà fait (une traction assistée compte, l'aide se règle). Aucune règle nouvelle, aucun invariant ; Muscle, Force, Les deux et Calisthénie ne changent pas. Source : Flanagan et al. 2003, apprendre la traction à des femmes.*

*Delta daté du 02/12/2026 (SEC-18, décision 84 d'Aurélien). La phrase d'alerte de la Forme.* Constat : la seule phrase de sécurité de la carte « Ta semaine » était « Si une douleur dure, demande l'avis d'un médecin ou d'un kiné » ; elle ne disait rien des signes du cœur. Règle : UNE phrase, `Moteur.FORME_ALERTE_PHRASE` (remplace `FORME_DOULEUR_PHRASE`, supprimée), lue par `vueDeLaSemaineForme` (`vue.alerte`) et rendue par `rendreSemaineForme` au même endroit que l'ancienne (dans « Pourquoi ces chiffres ? »). Elle nomme les signes (douleur ou gêne dans la poitrine, essoufflement inhabituel, palpitations, malaise), dit « à l'effort ou juste après », dit d'arrêter et de consulter un médecin ; aucun diagnostic, aucun âge. Source : les « 10 règles d'or » du Club des Cardiologues du Sport (règles 1 à 3), citée dans Profil › À propos › Crédits (`mentions.js`) avec son lien https://www.clubcardiosport.com/10-regles-or ; la phrase est écrite dans la voix de l'app, non recopiée. La page Santé n'est pas touchée (elle attend sa maquette). I112 inchangé (aucune promesse médicale). Tests : `v2-forme-sante.test.js` (SEC-18).

### 9.37 Hybride : les jambes lourdes loin du cardio — décidé le 31/10/2026 (chantier 199)

*Delta daté du 31/10/2026. Maquette : `maquette-forme-sante-hybride-v1`. Recherche : Schumann 2022 (43 études). Aucune colonne nouvelle.*

- **Le fait** (`faits.joursDeCardioReguliers`, `faits.js`) : un jour de la semaine (lundi = 0) est un jour de cardio régulier quand, sur les QUATRE semaines pleines (lundi au dimanche) qui précèdent la semaine du jour, il porte un jour de cardio au moins 3 fois. Un jour de cardio : les séries de travail des exercices de nature `cardio` de ce jour civil durent PLUS de 30 min en tout, ou l'une est intense (RPE de 8 ou plus, `Moteur.CARDIO_RPE_INTENSE`, convention de l'app). Rien n'est demandé à la personne. Rend `{ jours, semaines }`.
- **Le générateur** (`Generateur.placerLesJambesLourdes`, appelée par `generer`) : une séance de jambes lourdes = un squat ou un soulevé (la place) en zone Lourd ou Mix. Elle est placée à DEUX JOURS AU MOINS d'un jour de cardio régulier (ni la veille, ni le lendemain, ni le jour même — le jour même est écarté aussi : moins de 3 h d'écart). Le programme ne connaît pas les jours de la semaine : ses séances tombent sur des jours types (2 : lun, jeu · 3 : lun, mer, ven · 4 : lun, mar, jeu, ven · 5 : lun, mar, mer, ven, sam · 6 : lun à sam) ou sur `entree.joursSeances` s'il est donné. Le générateur ne fait que RÉORDONNER les séances : choisir, parmi les ordres possibles, celui qui laisse le moins de jours de jambes lourdes trop près du cardio, puis déplace le moins de séances. Impossible de les écarter toutes : l'ordre le plus proche de l'ordre d'avant reste et le générateur le DIT (`hybride.impossible`). Sans cardio régulier, sans jambes lourdes (Muscle, Forme) ou au-delà de 6 séances : aucun changement.
- **Les phrases** (`Generateur.phrasesHybrides`, ajoutées à la voix de l'aperçu du programme) : « Tu fais du cardio le mercredi (4 des 4 dernières semaines). Ton jour de jambes lourdes (Jour A) passe au lundi, pas au jeudi : la veille ou le lendemain d'un cardio dur, tes jambes sont moins fraîches. » Puis la science, sans dramatiser : « Courir ne te fait pas perdre de force : 43 études, ni force maximale ni muscle en moins quand on mélange les deux. Seule l'explosivité baisse un peu, surtout si les deux sont dans la même séance (Schumann 2022). » Puis la convention, dite comme telle : « Éviter les jambes lourdes la veille et le lendemain d'un cardio dur est une convention de coachs (plans Hyrox, Tactical Barbell), pas une règle prouvée. »
- **Une routine existante** : aucun chemin simple (les routines n'ont pas de jour de la semaine ; `jours_vises` est retiré) — limité au générateur, la proposition annulable de réordonner reste à faire.
- **Delta du 02/12/2026 (Q46, décidé par Aurélien, relu par le contradicteur)** : la phrase « passe au jeudi » promettait un jour calculé sur des jours TYPES (lundi, mercredi, vendredi…) que rien n'écrit sur les routines. Sans jour déclaré (`joursSeances`, `Generateur.joursDeclares`), `phrasesHybrides` le dit comme un conseil : « Tu fais du cardio le lundi. Mets plutôt tes jambes lourdes (Jour A) le jeudi que le lundi : la veille ou le lendemain d'un cardio dur, tes jambes sont moins fraîches. » Avec des jours déclarés, la phrase d'avant reste. Écrire les jours sur les routines va plus loin que nécessaire (déc. 132) : non fait. L'app ne passe aujourd'hui aucun `joursSeances` : tout programme généré dit le conseil. Le placement (`placerLesJambesLourdes`) ne change pas.

### 9.37 bis Le générateur classe ses candidats par ancienneté — décidé le 02/12/2026 (Q47, PR 7 de la relecture du contradicteur ; spec du générateur : QUESTIONNAIRE-COACH-V2 §5 bis)

*Delta daté du 02/12/2026. Aucune colonne. Le contradicteur a corrigé la décision : « n'est repris que s'il a été fait ces 4 dernières semaines » CASSAIT la règle 60-1 (« un exercice déjà fait n'est JAMAIS rétrogradé » : quelqu'un qui revient après six semaines aurait perdu tous ses exercices) ; ce n'était pas non plus la même notion que Q29 (écart + 28 jours, par exercice). Il faut CLASSER l'historique par ancienneté, pas le COUPER. Le plafond « +2 séries par zone » n'a pas de source et ne corrige aucun défaut constaté : abandonné (déc. 132).*

- **Le fait** (`faits.recentsDesExercices`, `faits.js`) : `{ slug: true }` des exercices avec une série de travail dans les 28 jours qui finissent à la dernière séance de la personne (la fin de la fenêtre de `historiqueDesExercices`, jamais « aujourd'hui »). L'écran de création le passe au générateur (`entreeDuProgramme`, clé `recents`).
- **Le tri** (`choisirBrut`, `generateur.js`) : la clé devient zone douce, PUIS récent (les 4 dernières semaines avant le reste), puis le plus fait sur 12 semaines, puis l'élastique, puis l'ordre du motif. Rien n'est exclu : `faisable` garde `possede(faits, slug) → true` (60-1), testé exprès (`tests/unit/v2-generateur-anciennete.test.js`, retour après six semaines). Sans `recents`, ou quand tout est récent, le programme est celui d'avant.
- **La phrase** de l'aperçu (famille Force et Les deux) : « Même volume à tous les niveaux : le coach l'ajuste ensuite. » Vraie : la série de plus (déc. 68 et 69) et les cartes d'équilibre ajustent. Pas de plafond de priorité. Reste non dite pour Muscle, Forme et le débutant (leur aperçu n'a pas de phrase de famille).

### 9.38 D'où ça vient, et les mots du coach — décidé le 31/10/2026 (chantier 201)

*Delta daté du 01/11/2026. Maquette : `maquette-lexique-et-sources-v1`. Aucune colonne, aucune écriture : le registre et le lexique se LISENT.*

- **Le registre** (`SOURCES`, `moteur.js`) : une entrée par clé de règle (les clés que I26 cite, `regle('…')`, plus quelques clés sans chiffre : `reserve`, `test`, `allegee`, `repos_long`…) : `{ texte, type, auteur?, annee?, effectif? }`, ou une liste. Trois types, dits tels à l'écran : **Étude** (auteur, année, effectif), **Pratique de coachs** (qui), **Convention** (un choix de l'app). `sourcesDeRegles(cles)` les rend sans doublon. Pas de source : pas de ligne — jamais une source devinée ; un test LISTE les règles citées sans source (rapport, pas un échec). Les textes viennent des recherches du 31/10 et de ce que §9.28 à §9.37 citent déjà.
- **Le « Pourquoi »** : le plan (`clesDeSources`, `poserLesSources`) choisit les clés des règles que l'exercice applique (zone, garde N, recul sur le max du jour et sa correction de 2,5 %, dernière série au max, dégressive, semaine allégée, repos long, marche, semaine de mesure) ; `x.pourquoi.sources` porte les entrées ; l'écran dessine la ligne repliée « D'où ça vient » avec l'étiquette.
- **Honnêteté** : jamais « prouvé », « garanti » ni « toujours » dans un texte de source ou de lexique (test) ; une étude dit ce qu'elle a trouvé, avec son effectif.
- **Le lexique** (`LEXIQUE`, `lexique()`, `motDuLexique(cle, n?)`) : zone, palier, recul, ton max aujourd'hui, garde N, semaine allégée, phase, semaine de mesure, marche, figure, rest-pause, zone à ménager — une phrase chacun. Profil › Les mots du coach les liste ; la feuille de zone ouverte par la puce d'intention (« 6-8 reps · garde 1 ») commence par la définition de « Garde 1 » (ou « Zone »), chacun avec sa source (« Au max » et « 5+ » retirés du lexique le 20/11/2026, §9.30).

### 9.39 Le coach en temps réel après un raté — décidé le 04/11/2026 (chantier 236) (I115 à I122)

*Delta 20/11/2026 (capacité tenue, §9.26, I252).* Le cas M (pile sur la cible, réserve 0) et l'échec à garde 0 (`aFondSurLaCible`) se lisent par `Moteur.capaciteTenue` : M part seulement si la série ne tient pas la capacité de sa LIGNE (visée = la garde de la ligne : elle ne la tient qu'à garde 0, I232 inchangé) ; `aFondSurLaCible` est le cas garde 0 (reps visées = le bas de la zone). La porte ne se ferme pour « échec » que sous la visée : jamais sur une série qui tient sa capacité. En séance, rien ne change (aucune phrase nouvelle).

*Delta daté du 04/11/2026 (« §9.37 » dans le prompt : ce numéro était déjà pris par l'hybride, la règle prend le suivant libre). Constat : la séance réelle d'un compte du 03/11 (des tractions et un incliné sous leur visée ; la personne baisse seule la charge du rowing et des élévations) : le coach gardait ses cibles. Aucune colonne : les propositions et les réponses vont dans `sessions.gestes` (`Seance.noterGeste`, jamais ailleurs).*

**Une fonction, un câblage.** `Moteur.reactionAuRate(contexte)` (pure, sous la garde) décide ; `planDeSeance` la LIT (`x.rate`, `plan.formeDuJour`, `x.parisRates`) ; l'écran dessine, ne calcule rien. Réutilise sans recopier : le max du jour (`maxDuJour`, 193-5), `peutRestPause` (196), la dégressive (§14.8), la marche d'en dessous (195), `reserveVisee`, la zone à ménager, la semaine de mesure, le calage, la décharge, Ma salle (`salle`), la sèche (198). `contexte.niveau` : `serie` (défaut), `exercice`, `seance`, `paris`.

**Niveau 1 : la série** (sous la série validée, une phrase au plus). Format « N au lieu de M. » puis la **charge** (on garde, ou on baisse à X kg), **garde R**, la **fourchette** de reps. Boutons d'un toucher (« +1 min », « Prendre X kg », « Dégressive » ; « Rest-pause » retiré le 21/11/2026, §9.33), tout s'ignore, la saisie fait foi, rien n'est écrit dans une série ; le pari de la série suivante est la fourchette (`borne_basse`, `borne_haute`). *Delta 20/11/2026 : « +1 min » ajoute une minute au minuteur qui tourne ; si aucun minuteur ne tourne (repos jamais réglé, désactivé ou déjà fini), il arme une minute à partir du toucher. C'est un geste de la personne : il ne lit ni le repos conseillé (R2, §9.52) ni `repos_cible_s`.*
- **A** raté d'une rep, repos réel court (moins de 75 % du repos cible) : même charge, garde 1, [faites − 1 ; faites + 1], « +1 min ». **B** raté d'une rep, repos normal : idem sans repos. **C** raté de 2 ou plus, dans la zone : idem avec « +1 min ». **D** sous la zone (barre, haltère, machine) : baisse au max du jour (crans du matériel), garde 1, de bas de zone à bas + 2. **E** sous la zone au poids du corps : garde 1, [faites − 1 ; faites], et l'élastique ou les négatives (échelle 195). **F** 1re série ratée : recale toutes les suivantes d'un coup ; sans chauffe validée sur l'exercice, une série d'approche d'abord. **G** grosse série de bloc ratée : les reculs se recalculent sur le max du jour (193-5), « ta grosse série dit ≈ X kg ». **H** recul raté : B à D sur la charge du recul. **I** test ou haut d'escalier raté : rien (« pas encore »). **J** dernière série : rien (elle compte pour les niveaux 2 et 3 et pour la séance suivante). **K** « Au max » : rien. **L** échec franc (réserve 0 avant la cible) : comme D, et plus d'« Au max » sur l'exercice aujourd'hui. **M** pile sur la cible avec réserve 0 notée : même charge, garde 1, [faites − 1 ; faites]. **N** dépassé de 3 ou plus : la règle existante (§9.14, cran au-dessus). **O** dépassé de 1 ou 2 : rien.
- **Par réglage.** Me pousser (franc) : le repos, puis la dégressive (isolation où elle est permise ; plus de rest-pause depuis le 21/11/2026) ; la charge ne baisse qu'après 2 séries sous la zone. Normal : le repos, même charge et fourchette, baisse si sous la zone. Prudent : baisse dès sous la zone, garde 2, jamais de poussée. **Par objectif.** Force protège la charge (la grosse série ne baisse presque jamais) ; Muscle protège le volume (la baisse vient plus tôt : à la borne basse de la zone) ; Les deux : la charge sur les barres, les reps sur les accessoires ; Forme : Prudent toujours et le rappel « J'ai mal » ; Calisthénie : la marche d'en dessous, jamais l'échec sur une figure.
- **Contextes qui se taisent** : Entretenir et « Juste un carnet », décharge, débutant ou calage, semaine de mesure, exercice marqué « J'ai mal », exercice fait pour la 1re fois. **Contextes qui parlent autrement** : sèche (« en sèche, c'est attendu »), zone à ménager ou douleur la veille (« si ça tire, “J'ai mal” est dans le menu », jamais pousser : pas de dégressive), « J'ai peu de temps » (pas de levier repos), superset (le repos se juge sur le tour : le temps entre deux séries du MÊME exercice), autre salle que d'habitude (le dire). Deux propositions ignorées sur un exercice : silence jusqu'à la fin de l'exercice. Une réussite après proposition : un fait (« 8 cette fois. »), jamais un bravo.

**Niveau 2 : l'exercice.** Après 2 séries sous la cible, la suivante vise ce qui vient d'être fait (charge inchangée), au format garde / fourchette.

**Delta 16/11/2026 (« le coach se tait à tort »).** Une **proposition** est une réaction à **au moins un bouton** (`Moteur.estUneProposition` : ni silence, ni R, au moins un levier) ; une **phrase seule** (un constat : cas B, X du niveau 2, G, M) n'est jamais comptée parmi les propositions ignorées et ne fait jamais taire le coach. `RATE_IGNOREES_MAX = 2` ne compte que les propositions ignorées, lues sur la réaction **affichée** (niveau 1 ou 2, `dn` dans `plan.js`) : un X posé par-dessus un A n'a montré aucun bouton. Raison : le rejeu 10, 9, 9, 7 (rowing, cible 10, 93 kg) taisait le −3 de la 4e série, les trois premières phrases étant des constats sans bouton comptés « ignorés » ; et, en salle, un coach se tait après deux conseils refusés mais continue de dire les faits. La mesure ne change pas : `rate_ignoree` est noté pour toute réaction passée, avec ses `boutons` (`[]` = phrase seule).

**Niveau 3 : la séance, « forme du jour ».** Signal : 2 exercices sur les 3 derniers flanchent (la majorité des séries de travail sous la cible, OU la charge baissée en cours d'exercice par la personne) ; hors exercice fait pour la 1re fois et calage. Une carte, UNE fois par séance, en haut de l'exercice suivant, des faits seulement : « Tes séries sont sous la cible sur 2 des 3 derniers exercices, et tu as baissé la charge au rowing. Pour la fin de séance ? ». « Ajuster la fin à ma forme du jour » : cibles recalées, une série de moins par exercice restant, pas d'« Au max ». « Comme prévu » : jamais reposée. Une séance ajustée n'est pas une stagnation pour la suite ; les paris sont vérifiés tels qu'émis.

**Entre les séances : paris ratés à la suite.** Après 2 séances de suite où le pari d'un exercice n'a pas tenu, la séance suivante propose UNE fois « un cran dessous » (charge × reps du palier) ou « je retente » ; la personne choisit (même fonction, `niveau: 'paris'`).

**Mesure.** Chaque proposition et sa réponse s'écrivent dans `sessions.gestes` (`rate_prise`, `rate_ignoree`, `forme_ajustee`, `forme_gardee`, `paris_cran`, `paris_retente`) pour recaler les seuils dans deux mois. Aucune colonne (le CHECK de `gestes` est « tableau » seulement). `equilibres.js` ne lit que ses cinq gestes : les autres lui sont étrangers. `rate_ignoree` porte `cas` et `boutons` (les clés proposées sous la réaction, vide = une phrase seule) ; seule une réaction à `boutons` non vide compte comme proposition ignorée pour la relecture des seuils (règle A7 : 10 cas par proposition).

**Invariants.** I115 au plus une phrase de réaction par série validée, et seulement sous la dernière série validée de l'exercice · I116 jamais une charge baissée sans geste : la ligne garde sa charge tant que « Prendre X kg » n'a pas été touché · I117 « Comme prévu » respecté : la carte de la forme du jour ne revient pas dans la séance · I118 aucune réaction en Entretenir, décharge, semaine de mesure, calage, « J'ai mal » · I119 la fourchette contient les reps faites et sa borne basse ne dépasse pas la haute · I120 jamais d'« Au max » après un échec franc ni après « Ajuster la fin » · I121 la carte de la forme du jour : au plus une, jamais avec moins de 2 exercices flanchants parmi les 3 derniers · I122 la proposition « un cran dessous » est le palier ou en dessous, jamais plus lourde que la charge du pari raté.

**La forme du jour et la veille d'une activité dure (complément du 04/11/2026, 237 ; I129).** Quand la carte de la veille (§9.40, `plan.veilleActivite`) a reçu sa réponse dans la séance : après « <barre> plus léger aujourd'hui » (253, X2 : avant, « en Mix aujourd'hui ») la séance est DÉJÀ allégée, la carte de la forme du jour se tait (`raison: 'veille_leger'`) — « Ajuster la fin » serait un second allègement par-dessus ; après « Comme prévu », si la forme flanche, la carte nomme le FAIT noté, sans cause : « Tes séries sont sous la cible sur les 2 derniers exercices. Tu as noté football hier. Pour la fin de séance ? ». Le sport est celui de `faits.activiteDeLaVeille` (une activité NOTÉE, jamais une habitude déclarée). **I129** : aucune carte de forme du jour après « plus léger aujourd'hui » ; le fait de la veille n'est nommé que si le plan est gardé et que l'activité est notée.

**Le repos réel du raté (complément du 04/11/2026, 237).** Le cas A (« repos réel court ») lit `Moteur.reposReel` (233 : l'écart entre deux séries validées de l'exercice), sur cette série et la précédente validée de l'exercice (au superset, le tour) — plus de `repos_s`, plus de calcul local. La première série n'a pas de repos à mesurer.

**Exemption de stagnation (complément du 04/11/2026).** Une séance terminée dont `sessions.gestes` porte `forme_ajustee` est NEUTRE pour la suite, comme une séance allégée : `periodesAllegees()` (`app.js`) y ajoute son jour, donc ni le compteur d'escalier, ni la référence de consigne, ni la stagnation ne la lisent (I59, I60 les gardent) ; `faits.parisRatesALaSuite` l'ignore aussi (« un cran dessous » ne compte pas ses paris). La séance ouverte n'en fait pas partie. Limite : le neutre porte sur le jour civil.

**La porte du cran — décidé le 05/11/2026 (chantier 251, D2 ; I134 à I139).** Un cran de test (la ligne `test` de la consigne, ex. 110 kg × 3 pour un couché de travail à 107,5) se MÉRITE dans la séance. Le nom « porte du cran » est interne : la phrase du coach ne dit ni « porte » ni « rampe », et le Pourquoi parle de « ta force du jour », jamais de « max ». `Moteur.decisionDeLaPorte` (pure) lit les séries de travail validées du jour (hors reculs) dont la charge est strictement sous le cran, et ferme la porte à la PREMIÈRE qui est (1) sous la zone (`Moteur.rateSousLaZone`, la même notion que le niveau 1 : reps sous le bas de la zone, au poids du corps exclu), ou (2) allée à l'échec (RPE 10 / 0 en réserve), ou (3) quand la fin de séance a été ajustée à la forme avant cet exercice (geste `forme_ajustee`, sans phrase sous la série : le Pourquoi seul le dit). (4) un **« Prendre X kg » accepté** sur cet exercice (décision d'Aurélien du 06/11/2026 : `rate_prise`, bouton `prendre` ; la série qui l'a fait naître est sous le cran) ferme aussi la porte — « sous la zone » reste strict pour les séries seules, le geste est la décision de la personne de baisser (phrase : « Pas de test à 110 kg aujourd'hui : tu as baissé la charge. » ; Pourquoi : « Tu as baissé la charge après ta série à 107,5 kg × 3 : le test à 110 kg × 3 attend une autre séance. »). Une porte fermée le reste pour toute la séance : une 2e série excellente ne la rouvre pas. Fermée, la couverture ne pose plus de ligne `test` (`Seance.couvertureSeance`, `o.sansTest`) : la ou les lignes de test repassent à la charge de travail, avec leur pari de rôle `ligne` ; l'en-tête ne promet plus « Si ça passe » ; la phrase d'approchée du test est retirée avec lui (I26, I61). La phrase sous la série qui ferme : « Pas de test à 110 kg aujourd'hui : ta série est sous ta zone. » (ou « …allée jusqu'à l'échec. »), avec le geste **« Tenter 110 kg quand même »** ; tenté : « Le test à 110 kg revient. » et **« Annuler »**. Les gestes s'écrivent par `Seance.noterGeste` : `cran_tente` et `cran_tente_annule` (avec `{slug, rang}`), dans `sessions.gestes` (aucune colonne). Le Pourquoi dit la raison et ce que ta force du jour donne au cran (« environ 2 reps à 110 kg ») — et se TAIT une fois le test tenté (il ne dit pas le contraire de l'écran ; il revient après « Annuler »). Aucune porte en semaine de mesure, « J'ai mal », Entretenir, semaine allégée, Édition ; elle parle même au calage et au débutant (le plan change, ce n'est pas une réaction au raté : I118 amendé). La porte n'est PAS une réaction : `ou: 'porte'`, jamais `'rate'` (I115 compte une seule réaction par série).

**Le niveau 2 ne masque plus le niveau 1 sous la zone (251, D2).** `reactionDExercice` ne remplace la décision du niveau 1 par celle du niveau 2 que si la dernière série n'est pas classée D ou L (sous la zone, échec franc) : « Prendre 92,5 kg » reste proposé, au lieu de « 2 puis 2, sous la cible ». Au poids du corps (E), le niveau 2 garde la parole. **La baisse se lit contre la charge de travail (251, D1).** La carte de la forme du jour ne cite un exercice dans `baisses` que s'il a une série de travail validée sous min(charge de la ligne, charge de travail) : un cran de test non pris n'est pas une baisse. **La grosse série ratée (251, D2 bis).** Dans un bloc à grosse série, la grosse série n'est jamais « la dernière » (ses reculs suivent) et se lit en cas G (« Ta grosse série dit ≈ X kg : tes reculs se recalent dessus »), jamais en I ni en J, qu'elle soit en ligne de travail ou de test.

**Invariants de 251.** I116 (amendé) jamais une charge sous la charge de travail sans geste : une ligne abaissée par la porte ne porte aucune charge de réaction (`l.rate.charge`) · I118 (amendé) la porte parle même au calage et au débutant · I134 la carte de la forme du jour ne cite un exercice dans `baisses` que s'il a une série validée sous min(ligne, travail) · I135 dans un bloc à grosse série, `x.reculs.vise` est la visée du premier recul non validé (le premier si tous le sont) et tous les reculs visent les mêmes reps · I136 porte fermée et non tentée : aucune ligne `test` non validée, une ligne non validée plus lourde que la charge de travail seulement pour le coach ou l'élan, aucune porte fermée sans série validée sous la zone ni sans geste `forme_ajustee` pour la raison forme ; un « Prendre » accepté sans « Tenter » ne laisse aucune ligne de test, et la porte « prise » exige le geste ; une porte ouverte ne change aucune ligne · I137 `x.rate.niveau === 'exercice'` n'apparaît jamais quand la dernière série de travail validée est classée D ou L · I138 la voix de la porte (fermée : la phrase exacte et le bouton sous la PREMIÈRE série qui ferme, relue sur la séance ; tentée : pas de phrase au Pourquoi ; tentée : « Le test à … revient. » et « Annuler » ; forme : la phrase du Pourquoi seule ; rien en semaine de mesure, « J'ai mal », Entretenir, allégée, Édition ; jamais la phrase sans porte fermée) · I139 quand le coach parle sous la première série de travail d'un exercice à `x.reculs`, le cas est G, jamais I.

**Delta 16/11/2026 — le plancher de la réaction (I216).** Décidé par Aurélien le 16/11/2026 : ce n'est pas une règle nouvelle, c'est l'application à la réaction des planchers déjà validés (I160, population protégée ; I206, reprise longue). Constat (relecture à froid, prouvé) : en reprise longue Franc, la ligne affichait « garde 2 » (§9.9) et la réaction au raté disait « Même charge, garde 1 » puis « On passe à 77,5 kg, garde 1 » : une même carte contredisait elle-même ; préexistant pour les 65 ans et plus, l'objectif Forme (le débutant se tait : calage), étendu à la reprise longue. **Règle : le « garde N » d'une réaction au raté n'est jamais sous le plancher de réserve AFFICHÉE de la ligne.** Le plan passe `plancher: x.reserveAffichee` (la valeur déjà calculée par `Moteur.reserveAffichee`, jamais recopiée ni recalculée) dans `contexteDuRate`, **là où cette réserve est un plancher** : population protégée (`plan.protegee`) ou séance de reprise longue de l'exercice (`Moteur.enRepriseLongue`) ; ailleurs `null` (aucun plancher). `Moteur.reactionAuRate` le lit par UNE fonction, `rateGardeAuPlancher(garde, contexte)` = max(garde, plancher), aux trois endroits où elle écrit un garde : le cas M (pile sur la cible, réserve 0 : « 1 » en dur avant), le cas général et la grosse série G (`reg === 'prudent' || obj === 'forme' ? 2 : 1`), le niveau 2 X. Conséquence assumée : la charge de la baisse (cas D/L, `pctDuMax(bas + 2, garde)`) se calcule avec le garde relevé, donc plus prudente d'un cran au plus ; hors de ces deux cas rien ne change, y compris là où la TABLE affiche 2 (Lourd, Mix en Normal : la réaction y garde sa règle propre, « garde 1 » — écart noté, NON tranché : à décider séparément, ce n'est pas un plancher). Le pari des lignes recalées (`poserSurLaLigne`) ne porte aucune réserve de réaction : `fondement.reserve_visee` reste la réserve affichée de la ligne, donc égale ou inférieure au garde dit. **I216** (`verifierRate`) : sous population protégée ou reprise longue, `x.rate.garde` ≥ `x.reserveAffichee` quand les deux existent, et aucun pari de ligne recalée dont `reserve_visee` dépasse le garde dit. La phrase (§9.39, I26) cite le garde relevé (`regle|rate.garde`). Hors périmètre, noté sans correction : une série validée à 0 rep sur le chemin du niveau 1 donne « 0 au lieu de 9. Même charge, garde 1, entre 1 et 1. » (I119) ; la réaction au zéro Z1/Z2 (§9.42 bis) est l'autre chemin, qui ne dit aucun garde (I158). Tests : `tests/unit/v2-rate-plancher-reserve.test.js`.
**Delta 19/11/2026 — « Une seule voix après un zéro » (tour de table, contradicteur à froid, décidé par Aurélien ; I158 étendu, I236, I237).** Constat réel : une série à 0 rep (charge > 0) faite à ou sous le palier, ou après une série réussie, n'était pas prise par la réaction au zéro (§9.42 bis : porte « plus lourd que tout succès » et palier) ; elle tombait dans `reactionDeSerie` et donnait « 0 au lieu de 5. Même charge, garde 1, entre 1 et 1. » (I119 violé, le défaut noté « hors périmètre » au delta du 16/11/2026) ; même défaut au poids du corps (cas E) et au niveau 2 (X, la paire contenait le zéro). **Règle.** (1) Toute série à 0 rep, de travail ou manquée, charge > 0 (`Modele.estZeroDeTravail`, UNE lecture), passe par la réaction Z en séance (`zeroPartiel` en `porte: false` ; entre les séances, `porte: true`, rien ne change) : Z1 « 85 kg est resté à 0 rep : je propose 75 kg pour les séries qui restent. » + [Prendre 75 kg], Z2 « 85 kg est resté à 0 rep. » sans bouton (« pour les séries qui restent », jamais « pour la suite » : réservé à l'annonce I164). (2) **Le cran `D` de la séance** (`Moteur.descenteEnSeance`, UNE fonction ; `x.contexte.descenteDeLaSeance`) : `D` = le cran disponible ≤ min( le cran proche de 95 % de `C` — la descente de B ; `C / (1 + v / 30)` — l'Epley inverse), avec `C` = min(la charge de la dernière série à 0, le plus léger zéro de la séance : jamais au-dessus d'une charge déjà ratée) et `v` = la visée de la ligne la plus lourde qui reste. Une série RÉUSSIE du jour plus légère que `C` relève `D` à la plus lourde d'entre elles, jamais jusqu'à `C`. Exemples : 0 à 85 kg, visée 5 → 72,5 kg (et non 80 × 5) ; 0 à 100 kg, visée 3 → 90 kg (90,9 arrondi au cran) ; visée 1 → le cran des 95 %. Aucun cran sous la borne (charge minimale du matériel) : Z2. (3) Une série RÉUSSIE du jour à `C` ou au-dessus est un incident, pas une limite : Z2 sans bouton (85 × 5 puis 85 × 0). (4) **UNE réaction par série à 0 rep, la sienne**, jamais `reactionDeSerie` à aucun niveau (le moteur se tait : `silence « zero »`) : la même sert à l'affichage (`x.rate`), aux étapes, au compte des propositions ignorées (Z1 non pris compte, Z2 jamais ; les zéros « manquée », qui ne sont pas des lignes de travail, comptent aussi, dans l'ordre des séries) et au geste `rate_ignoree` ; `x.zeros` la liste pour I237. Le niveau 2 exclut la série à 0 de sa paire et ne parle jamais sous un 0. Aucune fourchette (« entre … et … ») ni « garde » sur une série à 0 rep. (5) Lest et aide (`charge: ajoutee` / `assistance`) passent par la branche du poids du corps, le cas E : « 0 au lieu de 8. » + leviers, sans fourchette ni garde ; un levier « Plus d’aide » remplace « Avec un élastique » sur une machine assistée. (6) Exclus : mini-séries de dégressive, de rest-pause, chauffes, « J'ai mal » (désormais muet pour Z aussi), décharge, semaine de mesure, calage, Entretenir. *Dette notée* : l'essai de test et la dégressive « manquée » gardent leur type (20/11/2026, `Seance.marquerManquee` : le raté se lit par `reps === 0`) ; la mini-série de dégressive ou de rest-pause n'atteint jamais ce chemin (la question « 0 rep : tu l'as manquée ? » ne se pose que sur une série de travail, un test ou un recul). **Question ouverte FERMÉE le 20/11/2026 (R1, décidé par Aurélien ; I237 étendu)** : un recul « manquée » GARDE son type (`TYPES_QUI_GARDENT_LE_LEUR` + `recul`) et se lit par `reps === 0` ; UNE seule lecture du zéro en séance l'admet (`estZeroDeTravail`), et la réaction du rôle `recul` est toujours Z2, une phrase seule (« 125 kg est resté à 0 rep. »), jamais de bouton « Prendre », de fourchette ni de « garde » (I236, I237) : la grosse série a déjà mesuré la force du jour ; le plafond entre les séances (`zeroPartiel`, la porte) exclut toujours le recul ; son origine reste `recul` : il sort de la stagnation (`manqueAuTravail`) ; hors volume à 0 rep (`estEssaiRate`, la lecture de #729 étendue, une seule) ; au journal « recul · manquée ». `ecartDeRecul` lit le 0 (§9.28) : l'écart s'éloigne de 2,5 points (« Je les éloigne »), SAUF (a) un recul a réussi à cette charge ou plus lourd dans la séance, (b) « J'ai eu mal » est noté, (c) la grosse série a raté elle aussi (`rateSousLaZone`) sans que les reculs aient été recalés sur le max du jour (cas G : une grosse série de 1 rep ou plus sous la zone recale les reculs, un 0 après ce recalage dit bien « l'écart est trop petit »). Sources et objections O3, O4, O4 bis : `claude/TOURS-DE-TABLE-2-ET-CONTRADICTEUR-2026-11-20.md`. (7) Un « Prendre » déjà pris reste appliqué jusqu'à « Annuler », même si le zéro est corrigé ensuite : le geste `rate_prise` porte `cas: 'Z1'` et son `kg`, le plan le relit à chaque rendu et repasse à `kg` les lignes non validées plus lourdes (une décision ne s'efface jamais en silence). (8) Pendant la tenue après un zéro (`tenue_apres_zero`, les deux séances plafonnées), un NOUVEAU 0 fait parler Z1 avec le `D` corrigé. **Sources.** Catalyst Athletics, *When to Move On and When to Punch Your Missed Lift in its Stupid Face*, https://catalystathletics.com/article/132/When-to-Move-on-and-When-to-Punch-Your-Missed-Lift-in-its-St/ : après un raté, réduire à une charge faite proprement, se guider sur la dernière série bien faite (d'où le relevé à la plus lourde série réussie du jour) ; Tuchscherer, *Auto-regulation fundamentals: fatigue percentages*, https://www.allthingsgym.com/mike-tuchscherer-auto-regulation-fundamentals-fatigue-percentages/ — cité pour dire que le −5 % N'est PAS une réaction à l'échec : c'est un pourcentage de fatigue entre séries d'une séance qui marche, pas une réponse à un raté ; ici il ne reste que le PLAFOND de `D`, la borne de l'Epley inverse et la dernière série réussie décident. **Invariants** (`verifierVoixDuZero`, relus dans les séries de la séance) : **I158** étendu — pour CHAQUE série validée à 0 rep : `D` < min(`C`, le plus léger zéro) et ≤ le cran des 95 %, compatible avec la visée par l'Epley inverse sauf relevé à une série réussie du jour, Z2 si une série réussie du jour est à `C` ou au-dessus ; **I236** aucune fourchette ni « garde » sur une série à 0 rep, à aucun niveau ; **I237** une série à 0 rep a UNE réaction, la même pour l'affichage, les étapes (`x.zeros`), le compte des propositions et `rate_ignoree` ; **I157** relu dans ce sens (une seule voix sous un 0 rep). Tests : `tests/unit/v2-une-seule-voix-apres-un-zero.test.js`.

**Delta 19/11/2026 — « Une seule garde » (I232, I216 étendu).** Contradicteur à froid (CONTRA-B, C-K1), prouvé sur le vrai chemin du plan :
la réaction au raté et la porte du cran ne savaient rien de la garde 0 (Franc, Hypertrophie, 70 × 9 à RPE 10 sur une ligne 70 × 10 :
« Pas de test à 72,5 kg aujourd'hui : ta série est allée jusqu'à l'échec », alors que l'échec était la consigne ; 70 × 10 à RPE 10 :
« Pile sur la cible, sans marge. Même charge, garde 1 » ; 70 × 9 à RPE 9 : « garde 1 » sous une puce « garde 0 ») ; et le plancher de I216 lisait
`x.reserveAffichee`, la garde de la VISÉE, `null` pour une personne protégée dont la dernière ligne est un test (65 ans et plus : « garde 1 » au lieu
de 2). **Règle : la garde que le coach compare à ce que la personne a noté est celle des lignes de travail.** `Plan.gardeDeLigne(consigne, o)`
(= `Moteur.reserveAffichee` au rôle `ligne`, si `Moteur.effortViseEligible(palier, mesure)`, sinon `null`) est calculée UNE fois par exercice,
avant la porte, passée à `planDesLignes` et exposée sur `x.gardeDeLigne` ; `x.reserveAffichee` garde son sens (la puce, le pari de la dernière
ligne). `contexteDuRate` passe `gardeAffichee: 0` quand elle vaut 0, et le **plancher** lu sur elle. `Moteur.aFondSurLaCible` (garde 0, réserve 0,
reps ≥ bas) : `rateSousLaZone` rend `echec` = réserve 0 ET non `aFondSurLaCible` ; tous ses lecteurs reçoivent la garde (la réaction, la porte,
le niveau 2, le vérificateur I137 et la relecture de I138). À garde 0 : pas de cas M, ni dans la zone ni sous son bas (silence `tenue`, comme toute cible tenue ; contradicteur final, C1 : sous le bas, le cas M
disait « garde 1 » que I232 refuse), `garde: 0` dans la
donnée et la phrase n'écrit pas la clause (« 9 au lieu de 10. Même charge, entre 8 et 10. » ; la puce garde « garde 0 », c'est un libellé),
`pasDAuMax` suit le nouvel échec. Sous le bas de la zone, « à fond » reste un échec. Rien ne change pour Prudent, Forme, la reprise longue, les
protégés (jamais à garde 0), le poids du corps, l'aide, le lest. Risque assumé : à garde 0, une baisse sous la zone se calcule avec
`pctDuMax(bas + 2, 0)` : un cran plus lourd en Hypertrophie (62,5 kg au lieu de 60), mais un cran plus LÉGER en Volume (60 kg au lieu de 62,5 :
`pctDuMax(12, 1)` est nul, la baisse retombait sur le repli de 92,5 %) ; une proposition seulement (« Prendre 60 kg »), un cran au plus dans les deux sens.
Après un zéro rep (`Moteur.estApresZero` : descente, tenue, silence au plancher), `gardeDeLigne` rend `null` (contradicteur final, C3) : le plan
n'affiche aucun effort visé (I154), la réaction garde sa propre garde et l'échec allège, comme avant. **I232** (`verifierRate`, `verifierPorte`), garde des lignes recalculée depuis les entrées
(`gardeDeLigneDesEntrees`, jamais `x.gardeDeLigne`) : à garde 0, aucune réaction ne dit « garde N » > 0, aucun cas M, aucun cas L ni « Pas
d'Au max » (retiré le 20/11/2026) sur une série à au moins le bas de la zone, aucune porte fermée pour « échec » sur une telle série. **I216 étendu** : le plancher se
recalcule au rôle `ligne`, il vaut donc aussi avec un test en dernière ligne. Tests : `tests/unit/v2-une-seule-garde.test.js`.

**Delta 20/11/2026 — lot E « revue des règles », A5 : pas de dégressive après un raté hors de la règle de l'escalier (I238).** Tour de table
(TT2-A, Q5) et contradicteur à froid (CONTRA-TT2, A5 : « tient »). Constat : `reactionDeSerie` avait une 3e branche (« sinon dégressive si
`peutDegressive` ») qui proposait le bouton « Dégressive » sur les haltères polyarticulaires (ni isolation, ni matériel de rest-pause), en
zone Lourd ou Mix et en sèche, alors que la dégressive proposée par l'escalier (§14.8) y est interdite. **Règle : le levier « Dégressive »
d'une réaction n'existe que si `Moteur.degressivePossible` la permet** (une isolation, ni Lourd ni Mix, ni sèche, ni décharge, ni Entretenir,
ni débutant), lue par le plan (`contexteDuRate` → `conditionsDegressiveDuRate`, la lecture de l'escalier `conditionsDegressive`, une seule) ;
seule la condition « la routine en a déjà une » est ignorée (la réaction propose une ligne, elle ne se cumule pas). Le matériel et la mesure
d'avant restent (pas de barre, pas de durée ni de distance). La 3e branche est supprimée : sans dégressive permise, la réaction
garde sa phrase (« +1 min » si le repos est court, « Prendre X kg » si la charge baisse), sans levier de poussée ; « en sèche, c'est attendu »
reste. Ce qui change à l'écran : plus de bouton « Dégressive » après un raté sur un développé aux haltères, en zone Lourd ou Mix, en sèche.
**Écart fermé le 21/11/2026 (le rest-pause)** : le levier « Rest-pause » n'existe plus (§9.33, I268), la question « pas en Lourd/Mix, pas en sèche » est sans objet. **I238** (`verifierRate`) : tout bouton « Dégressive » d'une réaction satisfait
`degressivePossible`, relu depuis les entrées. Tests : `tests/unit/v2-lot-e-degressive-rate.test.js`.


**Delta 27/11/2026 — le jour sans reste neutre sous 3 reps (singles et doubles) ; remise en conformité avec §9.42 bis et I255, pas une règle nouvelle.** Constat (diagnostic `DIAGNOSTIC-JOUR-SANS-SOUS-3.md`, prouvé sur `origin/main`) : sous 3 reps la règle de bord s'applique (aucune zone) ; `legerePasse` rendait `false` faute de zone, donc la séance légère du jour sans n'entrait jamais dans `legeres` et votait comme une séance ordinaire, et `retourDuJourSans` rendait `base` telle quelle (`bord` absent de `ETATS_DU_RETOUR`). Un zéro à 180 kg × 1 donnait 172,5 puis `bord_vague` à 165 (8 séances pour revenir) au lieu de `retour_jour_sans` 180 × 1 ; même défaut en doubles et dans les trois réglages. Défaut né de #731 (20/11) ; #737 n'avait corrigé que la ligne du jeton. **Correctif (trois lignes de `moteur.js`).** (1) `legerePasse(se, zoneBas, niveau)` : sans zone, « elle passe » = aucune série couverte sous les reps du NIVEAU de `base` (la même notion que `ratee` de la règle de bord : reps faites < reps visées) ; (2) la ligne de `jourSansDe` qui reconnaît la séance légère passe `ouvert.niveau` ; (3) `bord: true` entre dans `ETATS_DU_RETOUR` : le retour rend la charge de travail ET le niveau, jamais la montée de `base`. Inchangé : le jeton (sa parade « sans zone connue, la lecture d'avant » reste, deux définitions de « réussie » à unifier plus tard) ; une légère sous le niveau est une séance ordinaire (`bord_recul`) ; une légère à 0 relève de la règle B ; à 3 reps et plus rien ne bouge. Aucun nouvel invariant : I255 (rejoué sur un retour de bord), I152, I240, I162 (« Je reviens à ta charge de travail : 180 kg × 2. ») relus. Test : `tests/unit/v2-jour-sans-sous-3.test.js` (échoue sur `origin/main`). **À jouer sur les vraies données par Claude.ai avant fusion** (comptes dont une consigne `bord*` suit un zéro, avant / après) ; la définition de « passe » sans zone reste à confirmer par un tour de table court et le contradicteur à froid.

### 9.40 Objectifs en entretien, activités notées, la veille des jambes lourdes — décidé le 04/11/2026 (chantier 225) (I123, I124)

*Delta daté du 04/11/2026. Recherche : `RECHERCHE-225-OBJECTIFS-ACTIVITES`. Migration proposée (appliquée par Claude.ai) : `v2_129_objectifs_activites`. (Le numéro §9.38 du prompt était déjà pris par le chantier 201.)*

- **Objectifs.** `profiles.objectif` reste l'objectif PRINCIPAL (79 lecteurs, aucun ne change) ; le libellé de `les_deux` se lit « Force et muscle » (affichage seul). Nouveau : `profiles.objectifs_entretien` (text[], force · muscle · calisthenie · forme, trois au plus, jamais le principal ; « Force et muscle » contient déjà force ET muscle), lu par UNE fonction, `Profil.objectifsDe` ; écrit par `preparerChamps` (qui retire du tableau un principal qui change, sinon le CHECK refuserait la ligne entière). Colonne absente : `[]`, rien ne change (facultative).
- **Effet, en ENTRETIEN** — 1 à 3 séries dures par semaine, l'intensité gardée (Spiering 2021 : l'intensité est la variable clé, volume et fréquence peuvent chuter fortement ; chiffre de maintien tiré de jeunes adultes en laboratoire, dit comme tel) : `force` → une grosse série lourde (Lourd, 1 × 4) par barre (squat, couché, soulevé) et par semaine, suivie de reculs aux reps du principal (le mécanisme 193-1/221), jamais sans barre, jamais au débutant, jamais quand Force ou Les deux ont déjà leur famille ; `calisthenie` → UNE figure de son échelle (195) en tête de la première séance, jamais avec un coude ou une épaule à ménager ; `forme` → UN cardio facile (rameur, sinon vélo) de 15 min en fin de la dernière séance (le bloc de mobilité de 194 se propose déjà de lui-même pour les zones raides déclarées) ; `muscle` n'ajoute rien (le volume du principal le couvre). **Jamais de bloc** pour un objectif d'entretien. `Generateur.generer` (`specEntretienForce`, `avecEntretien`).
- **Activités notées.** « Ajouter une activité » (à côté de « Séance vide ») écrit une SÉANCE COURTE (`Seance.activite`, mêmes tables `sessions`/`sets`) : un exercice du catalogue hors salle de nature cardio (`mesure` temps ou distance_temps), une durée, une distance facultative, une intensité dans **`sets.rpe`** (légère 3 · moyenne 6 · intense 9 ; `Moteur.ACTIVITE_RPE`, la colonne et la borne du cardio intense `CARDIO_RPE_INTENSE`). Aucun muscle primaire : jamais dans le volume par muscle (`Semaine.porteDuVolume`). `Semaine.estActivite(series, index)` : toutes les séries sont celles d'exercices `hors_salle` et `nature = cardio` ; l'historique et Ta semaine la disent « Activité intense · 45 min » (`Modele.resumerSeance.activite`). Une activité d'une habitude déclarée (`profiles.activites_habituelles`, réservée) n'est jamais lue.
- **Une règle du coach, une seule.** Le fait (`faits.activiteDeLaVeille`) : la veille civile porte une activité NOTÉE, intense, d'un sport de la table `Moteur.ACTIVITES_JAMBES` (course, trail, football, basket, handball, rugby, volley, tennis, badminton, padel, squash, roller : une convention de coachs, un jugement, pas une source ; la phrase de la veille ne cite plus Wilson 2012 depuis le 19/11/2026 : Schumann 2022, 43 études, ne trouve aucun effet du mode sur la force maximale ni sur le muscle, et le texte du générateur le dit déjà). La décision (`planDeSeance` → `plan.veilleActivite`, `Moteur.veilleActivite`) : une barre de jambes (squat, soulevé) en zone Lourd ce jour-là propose UNE fois « <Exercice> en Mix aujourd'hui » (la zone de CET exercice pour la séance, rien n'est écrit sur la routine) ou « Comme prévu » (respecté, la carte se tait) ; rien sur une simple habitude déclarée, rien en Édition ni en « Juste un carnet ». La phrase dit la convention : « Garder les jambes lourdes pour le lendemain d'un effort dur est une convention de coachs, pas une règle prouvée » ; Schumann 2022 ne trouve aucune perte de force max ni de muscle. **I123** : la proposition ne naît que d'une activité notée, intense, d'un sport de la table, pour la première barre de jambes en Lourd, avec les deux gestes du moteur et la convention dite comme telle ; **I124** : une réponse donnée fait taire la proposition, et sans activité notée le plan ne propose rien.

*253 (X3, 06/11/2026) — **La réponse de la veille vaut pour la JOURNÉE** (I140). Une séance abandonnée est supprimée (ses gestes aussi) : la réponse (Mix ou Garder) est gardée sur l'appareil, `localStorage` `th-v2-veille-du-jour` `{ jour local, choix, heure }`, sans colonne. Une nouvelle séance du même jour, quand la question naîtrait, reprend la réponse à sa création (« Mix » re-posé sur la zone de la barre, « Garder » ne change rien) et ne repose pas la question ; `plan.veilleReprise` dit : « Comme ce matin : squat (barre) en Mix. » / « Comme ce matin : plan gardé. » (« tout à l'heure » si la réponse date de midi ou après), avec « Changer » qui lève la zone Mix de la séance, oublie la réponse du jour et rouvre la carte. Une douleur reste régie par sa propre règle (§9.20). **I140** : la question ne revient pas quand sa réponse est reprise ; la ligne dit la réponse de la séance, dans la voix du coach, avec « Changer » ; jamais sans activité notée, ni en Édition, ni en « Juste un carnet » ; « en Mix » dit vrai (la zone de la barre est Mix).*

*253 (X2, 06/11/2026, décision d'Aurélien, après contradicteur) — **La veille d'une activité dure n'est plus un passage en zone Mix : c'est une variante de la consigne du jour** (I142, I123/I124/I129/I140 adaptés). Raisons (le contradicteur, sur le code) : le report de zone convertissait reps contre reps sans tenir compte de la réserve (147,5 × 6 avec 1 en réserve = 181,9 kg de max estimé, plus que le plan, 177,9) ; « Mix » à 5 reps aurait eu deux sens ; passer par `poserZoneDePlanDe` déclenchait toute la mécanique de zone de plan (I79, report, hors bloc). Règle : le choix devient « <barre> plus léger aujourd'hui » / « Comme prévu » ; accepté, il NE change PAS la zone de la barre (aucun appel à `poserZoneDePlanDe`, aucun `reportDeZone`) ; mêmes reps, même nombre de séries ; **charge = charge du plan × 0,95**, au cran le plus proche (`chargeDeMarche`, la fonction des chauffes : la salle déclarée comprise, l'égalité vers le bas), **au moins un cran sous le plan, au plus −10 %** ; la réserve affichée = **min(réserve du plan + 2, 3)** (le RIR se vérifie mal au-delà de 3 : Halperin 2022). Exemple : plan 152,5 × 5 → 145 × 5. Équivalence : +2 reps de capacité = −5,4 % (Epley) ou −6 % (table RTS). Si la baisse ne fait pas descendre d'un cran ou dépasse −10 %, pas de proposition (on garde le plan). Ne s'applique pas : haut du corps (seules les barres de jambes), semaine de mesure, décharge ou semaine allégée, calage, Entretenir, Édition, « Juste un carnet », consigne déjà allégée (repli, « Plus léger » de la douleur) ou qui porte un test. Ce jour-là, sur cette barre : pas de « Au max », pas d'échec, pas de pari (donc ni pari perdu, ni compteur d'escalier), pas de réserve visée de la table, pas de réaction au raté, la barre ne compte pas dans la forme du jour. **La séance volontairement plus légère est NEUTRE pour la suite** : le geste `veille_legere` (`sessions.gestes`, annulé par `veille_legere_annulee` = « Changer ») la range avec les séances ajustées à la forme du jour (`periodesAllegees` : ni compteur, ni référence de consigne, ni stagnation, ni baisse générale ; une seule lecture, `Plan.veilleLegereDesGestes`). Phrases : carte « Tu as noté football hier. Squat plus léger aujourd'hui ? » [Squat plus léger] [Comme prévu] ; Pourquoi « Plan : 152,5 kg × 5. Aujourd'hui : 145 kg × 5, 2 en réserve : tu as noté football hier. » ; la réponse donnée dans la séance devient la ligne « Squat plus léger aujourd'hui. · Changer » (« Plan gardé. · Changer ») ; reprise par une nouvelle séance du jour (X3) « Comme ce matin : squat plus léger. » (UNE fonction de phrase, `Moteur.phraseDeLaVeilleReprise`). **Sources corrigées** : Nédélec 2012 (la fonction neuromusculaire reste diminuée 48 à 72 h après un match de football) et Sporer et Wenger 2003 (un effort aérobie réduit les reps au leg press pendant 4 à 8 h) pour l'effet aigu ; Schumann 2022 (adaptations à long terme) ne justifie PAS la fatigue du lendemain et n'est plus citée ; Robinson 2024 et Refalo 2023 : pour la force la réserve ne change pas nettement le gain, l'hypertrophie, elle, augmente près de l'échec — la phrase ne dit donc pas « mêmes gains », seulement qu'une séance un peu moins stimulante ne coûte rien sur un bloc. **I142** : sur la barre allégée, charge du jour ≤ plan − 1 cran et ≥ plan × 0,90, mêmes reps, zone inchangée, aucun « Au max », aucun pari, réserve affichée = min(plan + 2, 3), et seulement si la réponse est « plus léger ». *Reste hors règle (chantier à part)* : `reportDeZone` ignore l'écart de réserve entre deux zones pour tout changement Lourd → Mix ordinaire.*

### 9.41 Les chauffes proposées par le coach — décidé le 04/11/2026 (chantier 237) (I125 à I128)

*Règles validées par Aurélien le 04/11/2026. Elles REMPLACENT le seuil de proposition de 49-24 (60 kg à la barre, 80 kg ailleurs) et la table fixe 50/70/88 % pour une PROPOSITION ; la table de §9.15.1 reste celle des lignes de chauffe que la routine ou la personne a posées. Une seule fonction décide : `Moteur.propositionDeChauffes` (sous `GARDEES`) ; `planDeSeance` la lit (`chauffesEtDegressive`), l'écran lit le plan.*

1. **Quand proposer.** Le PREMIER exercice de la séance qui sollicite ce muscle principal (`deja_sollicite`, §9.15) ET dont la charge de travail dépasse ~60 % du max estimé connu (`faits.maxEstimesAvantLeTest`, la force estimée d'avant la séance) ; OU un exercice sur une zone à ménager ; OU l'objectif Forme. Sinon : rien. *Sans max connu* (un exercice sans historique), le premier exercice du muscle reçoit la proposition (la charge ne peut pas être comparée : on ne devine pas qu'elle est légère). Au poids du corps (sans lest ni aide), la condition « charge » n'existe pas : le premier exercice du muscle suffit.
2. **Paliers.** Écart = charge de travail − la barre (20 kg) ou, hors barre, la charge mini du matériel (son cran). Un palier par ~40 kg d'écart (1 à 4 ; ~25-30 % de l'écart pour une barre lourde), répartis régulièrement jusqu'à une dernière chauffe vers 85 % de la charge de travail (`CHAUFFE_VISEE`), JAMAIS au-delà de 90 % (`CHAUFFE_PLAFOND`), toujours sous la charge de travail ; arrondis par `chargeDeMarche` (la fonction de 49-U10 : dizaine dès 100 kg à la barre, 5 kg en dessous, cran du matériel, la salle déclarée de §10 bis). Reps décroissantes : 1 palier 5 ; 2 paliers 8 · 3 ; 3 paliers 8 · 5 · 2 ; 4 paliers 8 · 5 · 3 · 1.
3. **Poids du corps** (mesure en reps, matériel « aucun », ni lest ni aide) : UNE série facile, sans charge.
4. **Isolation en tête de séance** (le tout premier exercice, une isolation au sens de `estIsolation`) : UNE série légère de 15 (~50 % de la charge de travail).
5. **« J'ai peu de temps »** (`entrees.raccourci`) : une chauffe (~60 %), **jamais zéro sur un exercice qui n'est ni une isolation ni au poids du corps** (barre OU NON : smith, presse, hack squat, haltères polyarticulaires, machine guidée lourde — 237-bis, 04/11/2026 ; avant : « sur une barre » seulement, le reste partait à zéro). Zéro sur une isolation (`estIsolation`, la notion unique du plan) et au poids du corps, sauf une zone à ménager (une).
6. **Apprentissage.** Après 2 séances d'affilée où la personne a ajouté elle-même ses chauffes sur cet exercice (`faits.chauffesAjoutees` : une série typée échauffement, ou un geste `chauffes_ajoutees` / `chauffes_auto` ; pas une séance où l'ajout a été annulé), les chauffes s'ajoutent d'elles-mêmes, avec « Annuler » : à la CRÉATION de la séance seulement (jamais au rendu), geste `chauffes_auto` noté, le plan expose `x.chauffesAuto` (« Annuler »). « Annuler » retire les chauffes non faites (une série validée n'est jamais touchée), note `chauffes_annulees` et compte comme un « Non merci ». 2 « Non merci » d'affilée sur cet exercice (mémoire de l'appareil, `th-v2-refus-chauffes`, `{ n, seance, quand }`) : silence pendant 4 semaines (`Moteur.chauffesEnSilence`), puis la proposition revient, le compte repartant de zéro. La mobilité (§9.31) garde ses trois « Non merci » de suite. Jamais d'ajout silencieux sans « Annuler ».
7. **Voix.** « 60 kg × 5 », « tu ». Le Pourquoi (`Moteur.pourquoiDesChauffes`, sa propre capture de citations) dit la règle : « Premier exercice de la séance sur ce muscle (pectoraux), et tu montes au-dessus de 60 % de ta force estimée. » (la garde de la voix interdit le mot « max » hors figures).

*Les lignes posées après « Ajouter » (ou l'ajout automatique) se remplissent avec les MÊMES paliers que la proposition (`chargesDuCoach`, lues sur le geste de la séance) : la charge affichée est celle qu'on a vue.*

**Invariants.** **I125** aucune proposition hors des trois conditions (raison dite ; zone à ménager réelle ; objectif Forme ; premier exercice du muscle au-dessus de 60 % du max estimé connu). **I126** les charges proposées montent, aucune n'atteint la charge de travail, la dernière ≤ 90 %. **I127** « J'ai peu de temps » sur une barre : exactement une chauffe. **I128** en silence (2 « Non merci » depuis moins de 4 semaines) aucune proposition ; un ajout automatique expose toujours « Annuler ».

*237-bis (04/11/2026) — **I127 adapté** : « J'ai peu de temps » sur un exercice qui n'est ni une isolation ni au poids du corps : exactement une chauffe. **Le silence annoncé (règle 6)** : au 2ᵉ « Non merci » (ou « Annuler » des chauffes ajoutées d'elles-mêmes, qui compte comme un refus), la mise en silence de 4 semaines est dite, UNE fois, au geste : `Moteur.phraseDuSilenceDesChauffes(nom)` — « D'accord, je ne te les propose plus sur <exercice> pendant 4 semaines. » — avec « Annuler », qui retire ce dernier refus (`Plan.annulerRefusChauffes`, l'état d'avant est gardé dans l'entrée `avant`). Deux gestes de séance (`sessions.gestes`) : `chauffes_silence` (le plan en tire `x.silenceChauffes`, tant qu'aucune série de l'exercice n'est faite) et `chauffes_silence_annule`. **I130** : une mise en silence (geste non annulé, exercice pas commencé) sans sa phrase annoncée, avec une autre phrase ou sans « Annuler » est une erreur ; la phrase sans geste aussi. Hors scope, rangé avec le chantier iPhone : les refus restent sur l'appareil (pas de synchronisation).*

*253-X1 (06/11/2026, décision d'Aurélien) — **règle 7 : pas de chauffe proposée sur une isolation (`estIsolation`) dont un muscle primaire a déjà été travaillé (`Semaine.musclesPonderes` : primaire, secondaire ou stabilisateur, la notion du volume) par un exercice PLACÉ AVANT elle dans la séance**, sauf zone à ménager ; le premier exercice n'est jamais concerné. **I141** le vérifie.*

*Delta du 20/11/2026 (I244 à I250) — le coach choisit, une seule montée.* **Règle 2 remplacée** : les paliers sont ceux de `Moteur.monteeDeChauffe` (§9.15 delta : la barre vide, ⌈(D − barre) / 40⌉ marches, la dernière selon la bande des reps visées) ; `paliersDeChauffe`, `chargesDuCoach`, `CHAUFFE_REPS_PAR_PALIERS`, `CHAUFFE_VISEE` et `CHAUFFE_CORPS_REPS` sont retirés. **Règle 3** : le poids du corps et le lesté de §9.17 delta. **Règle 5 réécrite (I127)** : « peu de temps » — dès 100 kg à la barre libre (`CHAUFFE_PEU_DE_TEMPS_BARRE`, une constante à part de `SEUIL_DIZAINE`), **deux** chauffes (50 %, D : squat 135 → 70 × 6 · 120 × 1 ; avant 80 × 5) ; en dessous et hors barre, une seule, 70 % au plus × 3 (militaire 57,5 → 40 × 3) ; rien sur une isolation (sauf zone à ménager) ni au poids du corps ; au lesté, la série au poids du corps seule. ~3 min 40 contre ~2 min 25 avant sur un squat lourd : plus que « peu de temps » ne promettait, dit dans le Pourquoi. **Règle 0, nouvelle — le programme du coach** : un exercice que le coach a posé dans un programme qu'il construit (le gabarit, ou un exercice ajouté par le générateur) porte `routine_exercises.chauffes_du_coach = true` (colonne FACULTATIVE tant que la migration n'est pas passée : absente, l'app se comporte comme avant) ; sans ligne de chauffe, ses chauffes sont posées **d'office, avec « Annuler »** (raison `programme`, mode `auto`, geste `chauffes_auto` marqué `programme`), dès la 1re séance, sans carte à accepter — sous 60 % du max estimé, rien (inchangé). **La personne reprend la main (CONTRA-725 D5)** : dès qu'elle fixe elle-même le nombre de chauffes de cet exercice — des lignes d'échauffement ajoutées ou retirées dans l'éditeur, ou par le report de fin de séance (`Routines.planEcritures`, le nombre de lignes change) — la marque s'écrit `false` ; et des lignes de chauffe qu'elle a écrites ne sont jamais lues comme celles du coach (la part de la zone) : « du coach » veut dire posées par lui dans la séance (le geste `chauffes_ajoutees` / `chauffes_auto`), sinon c'est un nombre fixé (88 %). Une routine déduite de tes séances (médiane 0) et une routine que tu as écrite sans ligne de chauffe restent « aucune chauffe » : la carte de la règle 1 (choix tranché, CONTRA-TT6 §8). **Silence** : deux « Annuler » d'affilée sur ces chauffes valent deux « Non merci » (règle 6) : quatre semaines sans rien poser — l'analogue d'I128, sans code neuf. Des chauffes posées par le programme ne disent pas que la personne les ajoute : la séance est **neutre** pour `faits.chauffesAjoutees` (ni comptée, ni rupture). « Déjà sollicité » ne retire rien à une chauffe proposée pour une zone à ménager ou en Forme.

**Invariants (20/11/2026).** **I244** une seule montée : toute montée affichée (proposition, demande, lignes hors « + Chauffe » et hors chauffes faites) monte strictement, reste sous la référence, finit à 90 % au plus ; « Trop léger » jamais avant une ligne chargée ; la marque `barre` seulement en 1re ligne, jamais au sol ; la demande = la proposition (I185). **I245** la dernière d'une montée du coach est à 7,5 kg au plus (un cran et demi hors barre) de la part de sa bande (88 / 80 / 75 %), d'une routine fixée de 88 %. **I246** sans nombre fixé, sur une barre libre et un 1er exercice du muscle, la proposition compte la barre vide plus ⌈(D − barre) / 40⌉ marches. **I247** une chauffe ajoutée est strictement entre la chauffe d'avant et la référence, ≤ 95 % (90 % hors d'une visée de 3 à 5, protégée ou en reprise longue), avec « Chauffe ajoutée : … » ; sans place, « Trop proche ». **I248** une seule chauffe chargée sans barre vide avant : ≤ 70 % (I127 réécrit : deux en « peu de temps » dès 100 kg à la barre libre). **I249** au poids du corps ⌈visée / 3⌉ entre 2 et 5, rien à 2 ou moins ; au lesté la 1re à lest 0, la 2e seulement dès 20 kg, à la moitié au cran de 2,5 vers le bas, × 2 ; rien aux pompes. **I250** un exercice du programme du coach n'a jamais de carte à accepter : sa proposition est un ajout automatique avec « Annuler ». *Touchés* : I16 (la barre vide reconnue à sa marque, une ligne « peu de temps » a sa phrase), I125 (la raison `programme`), I126 (90 % reste la règle générale, I247 l'exception), I127 (réécrit).

### 9.41 bis Les chauffes se calent sur la charge que tu tapes — décidé le 15/11/2026 (chantier « chauffes depuis la charge », PR 1 sur 3) (I184 à I193)

*Décisions d'Aurélien (15/11/2026) : règle GÉNÉRALE, exercice coaché ou non ; la séance en cours fait foi, le plan et l'historique ne sont que le repli. Tour de table, contradicteur à froid et maquette : `TOUR-EXERCICE-LIBRE-ET-CHAUFFES` §1, §1 bis, §3, §4, §5. Hors de cette PR : « Sans coach cette fois » pour un exercice ajouté (PR 2), la neutralité de l'historique et sa migration (PR 3), le calage « On trouve ta charge » (`seriesDeDepartPour`), la montée plus longue d'un max-out, le renommage d'« Entretenir ».*

8. **La référence des chauffes, une seule.** `Moteur.referenceDesChauffes({ saisie, plan })` rend `{ charge, source: 'saisie' | 'plan' | null, plan }` : (a) la **première charge saisie > 0 de la première ligne de travail** (`Modele.estTravail`, jamais `type_serie === 'travail'` ; une valeur non nulle dans `charge_kg` est tapée par la personne, ou acceptée depuis le fantôme : le fantôme n'est jamais écrit) ; (b) sinon la charge de la consigne figée (`chargeDeTravail`, jamais celle d'une consigne « silence ») ; (c) sinon rien. Si la première ligne est vide mais pas la deuxième : on **ne devine pas**, la référence est celle du plan, ou rien. Le matériel est celui de `MATERIELS_DE_CHAUFFE` (barre, machine, Smith, poulie, haltères) : élastique, disque, kettlebell, lest, aide, poids du corps → pas de montée calculée (inchangé). **Une seule fonction, câblée par `planDeSeance`** (`chauffesEtDegressive`) pour toutes les lectures — les lignes de chauffe posées (`chauffesDe`), la proposition et la demande (`propositionDeChauffes`), `apresLesChauffesFaites` ; aucun écran ne la calcule.
9. **« + Chauffe » = la montée entière, une fois.** Quand une référence existe, qu'**aucune ligne de chauffe** n'est posée et que **rien n'est validé** sur l'exercice, « + Chauffe » pose TOUTE la montée par le **même chemin qu'« Ajouter »** (une seule fonction de l'app, un paramètre `demande`) : les lignes de `x.surDemande`, typées échauffement (`Seance.insererChauffes`, seul écrivain de ce type), reps visées, **charge vide** (le plan la remplit en fantôme, « une proposition n'est jamais écrite dans une série »). Exemple : barre, 100 kg tapés → **50 × 8 · 80 × 3**. Les pressions suivantes, ou une ligne de chauffe déjà posée, ne posent qu'**une ligne de plus** (§9.15.7, inchangé) ; sans référence, une ligne vide (inchangé). `x.surDemande` est calculé par **le même appel** que `x.proposition` (`Moteur.propositionDeChauffes`, avec `demande: true`) : mêmes charges, mêmes reps — il n'y a qu'une table. La demande n'est pas une proposition : elle **ignore** la règle 1 (une personne qui demande n'a pas besoin d'une raison), la règle 7 (isolation déjà échauffée) et le silence de la règle 6 ; « J'ai peu de temps » (règle 5) vaut toujours — une chauffe. Au poids du corps : la série facile de la règle 3.
10. **Une demande n'est ni un refus ni une acceptation.** Elle ne touche pas la mémoire des « Non merci » (`th-v2-refus-chauffes`) : ni compteur, ni remise à zéro ; « Annuler » d'une montée demandée ou ajoutée ne note aucun refus (seule l'origine `auto` compte comme un « Non merci », règle 6). La phrase du silence annoncé (237-bis) **se retire dès qu'une ligne de chauffe est posée** (elle dirait « je ne te les propose plus » à côté de chauffes posées) et revient si elles sont retirées.
11. **« Annuler » pour les trois sources.** Les chauffes posées par le coach — ajoutées d'elles-mêmes (`chauffes_auto`), ajoutées par « Ajouter » ou par la demande (`chauffes_ajoutees`) — exposent « Annuler » (`x.chauffesPosees`) tant qu'une ligne de chauffe posée reste à faire, **un seul composant, une seule fonction** (`chauffesPoseesDe`, qui généralise `chauffesAutoDe`). « Annuler » retire les chauffes non faites (jamais une série validée) et note `chauffes_annulees`. Le dernier des deux gestes (pose, annulation) fait foi. C'est un bouton **secondaire** (jamais le bouton plein ambre : il n'est pas l'action principale). Phrases : « Chauffe ajoutée, comme d'habitude. » (auto) ; « Montée posée sur ta 1re série : 100 kg. » (référence saisie) ; « Montée posée sur ta charge de travail : 90 kg. » (référence du plan).
12. **La carte et la demande se disent d'où vient la charge.** Quand la référence saisie diffère de celle du plan, le Pourquoi de la carte coachée ajoute : « Calée sur ta 1re série, 100 kg. Le plan disait 90 kg. » ; sans écart, rien. La charge de la LIGNE du coach (le fantôme 90 kg de la série 1) **ne change pas** : seule la montée suit la saisie (« la séance en cours fait foi » vaut pour la référence des chauffes, pas pour un recalcul de la consigne, qui reste figée).
13. **Une occurrence que le coach ne suit pas** (la 2ᵉ occurrence d'un exercice, §9.13 bis ; « J'ai mal ») n'a **jamais de carte** non sollicitée (`x.proposition` nul, pas d'ajout automatique) ; la demande, elle, calcule — c'est un geste de la personne. En **Entretenir** (« Juste un carnet » ou l'exercice), le coach se tait tout entier (I13, I31) : la demande n'y calcule rien et « + Chauffe » pose la ligne vide d'aujourd'hui.
14. **Ce que le coach apprend des gestes — et ce qu'il n'apprend pas.** La demande est notée par le **geste existant** `chauffes_ajoutees` (une seule notion, un seul mot) : le fait que `faits.chauffesAjoutees` relit (deux séances de suite → ajout automatique, règle 6) est donc inchangé et compte la demande comme un ajout de la personne ; une série typée échauffement le compte déjà. Aucun apprentissage nouveau, aucune lecture nouvelle. **Règle pour l'avenir (non codée ici) : un geste n'est un signal que s'il diffère de ce que le coach avait proposé** — une montée tapée à la main identique à la proposition n'apprend rien ; « on peut toujours noter autre chose et le coach apprend de notre façon de faire, après avoir vérifié qu'on ne fait pas la même chose que le coach » (Aurélien, 15/11/2026).

**Invariants.** **I184** la référence des chauffes est UNE : si la première ligne de travail porte une charge saisie > 0, `x.chauffes.reference`, `x.proposition.reference` et `x.surDemande.reference` valent cette charge (`source: 'saisie'`) ; sinon la consigne figée ; sinon aucune (`x.chauffesReference`). **I185** la montée demandée est celle de `propositionDeChauffes` : mêmes charges et mêmes reps que la proposition quand elle existe, croissantes, reps décroissantes, dernière ≤ 90 %, toutes sous la référence ; posée, ses lignes sont typées échauffement et `charge_kg` reste nul. **I186** une chauffe validée est figée : changer la première charge après elle ne change ni sa charge ni ses reps ; les lignes suivantes restent au-dessus de la plus lourde faite et ≤ 90 %, ou vides avec leur phrase (I149). **I187** une demande n'est jamais refusée par le silence et ne compte pas comme un « Non merci » (compteur identique avant et après) ; « Annuler » d'une montée demandée ou ajoutée ne note aucun refus. **I188** sans référence (ni saisie ni consigne), aucune montée n'est calculée : `x.surDemande` nul, aucun fantôme de chauffe ; « + Chauffe » pose la ligne vide. **I189** une occurrence que le coach ne suit pas n'a jamais de carte (`x.proposition` nul) ; *le reste (une seule ligne de départ, « Sans coach cette fois ») : PR 2*. **I190** `x.chauffesPosees` (« Annuler ») est exposé après toute chauffe posée par le coach (auto, ajoutée, demandée) tant qu'une ligne posée reste à faire (étend I128) ; la phrase du silence n'est jamais exposée avec une ligne de chauffe posée (I130 complété). **I191** et **I192** : réservés à la PR 3 (neutralité de la séance-exercice sans coach ; « Remettre le coach »). **I193** I13 et I31 intacts : en Entretenir, la demande n'ajoute ni fantôme `source: 'chauffe'` ni `x.surDemande`.

*Impact relevé sur les invariants existants.* **I125** (aucune proposition hors des trois conditions) : inchangé — une demande n'est pas une proposition (`x.surDemande`, pas `x.proposition`) ; les conditions lisent la référence unifiée (le seuil de 60 % du max estimé lit la charge saisie). **I126** : vaut pour la référence unifiée. **I127** : conservé pour la demande (une chauffe). **I128** : étendu par I190 (« Annuler » pour les trois sources). **I130** : complété (la phrase du silence se retire dès qu'une ligne de chauffe est posée). **I160 et I161** (réserve visée affichée ≥ 2, aucune question de réserve sur une ligne de test protégée pour 65 ans et plus, débutants, Forme) : **non touchés** — une chauffe n'affiche ni réserve ni chiffre de test ; le plancher de réserve est inchangé. **I16, I149** : valent pour la référence unifiée. *Ce qui ne change pas : aucune décision du coach (palier, escalier, paris, recul, test, population protégée) ne lit la référence des chauffes.*

*Réserves honnêtes.* (1) Un exercice « première fois » (consigne silence) dont la charge vient d'être tapée reçoit désormais, au redessin suivant, la carte des chauffes si la règle 1 le permet (le premier exercice du muscle, sans max connu) : la carte était muette faute de référence. (2) Une saisie absurde (500 kg) donne une montée en fantôme calée dessus (rien n'est écrit : la question de vraisemblance, 185, tombe à la validation de la série). (3) « Tape la charge de ta 1re série : la montée se cale dessus. » (phrase de la ligne vide) est notée pour plus tard, non livrée par cette PR.

### 9.42 Une séance de zéro rep : plus léger, jamais la même charge — décidé le 12/11/2026 (chantier « première séance sûre », PR 2) (I153, I154)

> **Zéro rep à une charge, c'est que le maximum du jour est sous cette charge. Le coach ne la reconduit pas, ne la propose pas à l'échec, et ne nomme aucune cause.**

*Décisions d'Aurélien (12/11/2026) : garder la charge sur une seule séance sous 3 reps (A, §9.1.2) ; 95 % pour le zéro rep (B) ; borné par la ligne d'avant ; `VERSION_CONSIGNE` inchangée ; première séance toute à zéro : le calage recommence.*

1. **La définition, une.** `Modele.seanceAZero(series)` : les séries de l'exercice dans la séance, hors chauffes, hors « Non, ne compte pas » (`hors_calcul`), hors `test`, sont **toutes** à 0 rep (au moins une ; une rep vide ou différente de 0 → pas de zéro) → `{ n, charge }`, `charge` = la plus légère charge tentée (`null` si une charge manque). Lue par `contratDe` (le drapeau `zero`, charge positive et mesure `charge_reps` seulement) et par `faits.premierEssaiRate` (équivalence : une rep vide n'y vaut plus zéro).
2. **L'étape**, en tête de `consignePour` (`consigneApresUnZero`) : toutes les séances `zero` deviennent neutres (une présence) ; `base` = la consigne sans elles. Si `base` est un silence, une reprise (`reprise_courte`, `reprise_longue` : la reprise prime, §9.9), un élastique, ou si la séance la plus récente (neutres comprises) n'est pas de zéro ou est allégée → `base`. Sinon **`zero_rep`** : zone `null` (aucune zone ne se déduit d'un zéro), pas de ligne haute, pas de test.
3. **La charge.** `C = min(dessous, charge de la ligne de base, palier)`, où `dessous` = le **cran le plus proche de 95 %** (`BORD_VAGUE`, la constante de la vague de bord, 174) de la plus légère charge échouée, **au moins un cran sous elle** (donc UN OU PLUSIEURS crans : 102,5 → 97,5 est deux crans de 2,5 ; le coach ne dit jamais « un cran »). **Le palier borne aussi** : une ligne de base qui MONTE (`bord`) ne se reprend pas après un zéro. `bornee` : `C ≠ dessous` (« Je reviens à… »). Les reps de la ligne sont celles de `base`. Jamais sous le plus petit cran du matériel (`plancherDuCalage`) : rien de plus léger → `silence/zero_plancher` (muet). La ligne passe par la lecture « approchée » (I51, §10.2 bis) comme toute charge jamais faite.
4. **Première séance toute à zéro.** `base` est `premiere_fois` : le calage RECOMMENCE (`silence/premiere_fois` avec `fondement.zeroRep`) ; ni la charge de départ de la routine, ni une charge habituelle déjà déclarée à cette charge ou au-dessus, ni le grisé de la séance d'avant (`preremplir`) ne la re-prescrivent ; le calage repart de son plus petit cran (I153).
5. **Exclusions** : poids du corps, aide, charge manquante (drapeau jamais posé : I231/I133 intacts) ; séance « douleur » ; semaine allégée ; séries `test` ; élastiques. **Plusieurs zéros de suite** : chacun est neutre, le plus récent descend d'un cran de plus (100 → 95) jusqu'au plancher.
6. **Après** : « garde 2 » au moins (`Moteur.estApresZero` ; « Au max » retiré le 20/11/2026, §9.30) ; le coach en temps réel (236) ne réagit pas (`ETATS_MUETS_REACTION`) ; `zero_rep` n'est pas compté ni jugé par le compteur (zone `null`), mais le compteur lit le contrat brut (la tentative manquée, 185, inchangée).
7. **Phrases** (VOIX-DU-COACH) : en-tête « 102,5 kg × 0 : pas encore. Je baisse à 97,5 kg. » (bornée : « Je reviens à 100 kg. ») ; Pourquoi « Tes séries à 102,5 kg sont restées à 0 rep. Je repars du cran le plus proche de 95 % de cette charge : 97,5 kg × 9. Je remonte dès que les reps passent. » Badge « plus léger » (le fait ; pas « un cran »).
8. **Invariants.** **I153** : toute consigne qui porte `fondement.zeroRep` a une ligne strictement plus légère que la charge échouée ; une `zero_rep` est la ligne dite (`vers`, `visees`), au plus le palier, sans ligne haute ni zone, et aucune ligne non validée n'est préremplie au-dessus de `vers`. **I154** : sur `zero_rep` et `silence/zero_plancher`, aucune carte « Au max » proposée, aucune réserve sous « garde 2 », aucun effort visé sous 2, aucune ligne de test.

**Delta 12/11/2026 (PR 3, B5-03) — le calage connaît la charge à zéro.** `calageDuPlan` passe `borne: fondement.zeroRep.charge` à `Moteur.calagePremiereFois`, qui ajoute à cette borne la plus légère série de TRAVAIL de la séance en cours restée à 0 rep (une chauffe, une rep vide, une charge manquante n'en sont pas). La « suivante » ne reprend jamais cette charge ni une plus lourde : elle est ramenée au **cran du matériel juste sous la borne** (`cranDuCalageEnDessous`, le symétrique de `cranDuCalage` : la salle déclarée, sinon le repli du matériel, jamais un pas recopié), puis, depuis la PR 4b (13/11/2026), par `Moteur.descenteApresUnZero` (UNE descente `D` : le cran le plus proche de 95 % de la borne, la décision de la règle B ; `cranDuCalageEnDessous` n'est plus que la primitive de grille). `D` et « le cran juste sous » coïncident tant que borne ≤ 30 × pas (pas 2,5 : 75 kg) et divergent au-delà ; sur une grille de salle à pas variable, ils divergent plus tôt (O15). **Aucun cran** sous la borne au-dessus du plus petit du matériel : `suivante = null`, le calage se tait, la personne a la main. Les approches (chauffes) qui montent restent sous la borne, intactes. **Phrase** (voix : un fait, un chiffre vrai) : « 27,5 kg est resté à 0 rep : je propose 25 kg. » (`pourquoi: 'borne'`) ; **jamais** « Il t'en restait peu : je garde cette charge. » ni « Sans ta réponse, je garde cette charge. » sur une série à 0 rep (la borne les remplace, la proposition étant ≥ borne avant bornage). **I73** : « jamais une proposition plus légère que la série d'avant » admet la proposition `bornee` (une charge restée à 0 rep ne se reprend pas : I153 prime) et refuse une `bornee` qui n'est pas strictement sous sa `borne`. **I153** (calage) tient désormais pendant toute la séance de calage. Sans borne, la sortie est identique octet pour octet. *Non traités ici (PR 4)* : le plafond après un zéro isolé (R-A), le plancher de réserve (R-B), la cascade du fantôme (`seance.js`, niveau 3, qui regrise la dernière séance sur un silence `pas_de_palier`/`zero_plancher`). *Interactions constatées* : la question « Il t'en restait combien ? » est encore posée après une série à 0 rep (sans effet sur la proposition, bornée) ; B5-02 (le calage ne finit pas à petits crans) touche la même fonction, la borne passe d'abord.

**Delta 13/11/2026 (PR 4b, R-A) — §9.42 bis : le plafond après un zéro rep.** *Énoncé* : zéro rep à une charge, c'est que le maximum du jour est sous cette charge ; le coach ne la reproposera pas pendant les deux séances suivantes, sauf si tu en fais une rep à cette charge ou si tu décides de la tenter. Le plafond ne vote ni palier, ni niveau, ni zone, ni habitude : il rend la consigne du palier tenu (`tenue_apres_zero`, patron de `tenue_apres_chute`), jamais plus que la consigne reçue, jamais moins que le palier. Il ne tue pas le yo-yo, il le ralentit.

**Delta 19/11/2026 — §9.42 bis : une seule voix après un zéro (réaction en séance).** La réaction Z1 / Z2 ne dépend plus du palier ni de la porte « plus lourd que tout succès » : toute série à 0 rep (charge > 0) en séance a sa réaction, avec le cran `D` de la séance (≤ 95 % et Epley inverse de la visée, relevé à la plus lourde série réussie du jour, jamais au-dessus d'une charge déjà ratée), Z2 sur un incident ; entre les séances (le plafond, le gris, B), rien ne change (`porte: true`, `descenteApresUnZero`). Voir §9.39, même date, pour la règle, les sources et I158 / I236 / I237.

**Delta 20/11/2026 — §9.42 bis : le « jour sans » (R2, décidé par Aurélien le 20/11/2026 ; I255).** *Énoncé* : un 0 rep à ou sous la charge de travail n'est pas le maximum de la personne, c'est un mauvais jour. Avant : `seanceAZero` lisait la plus légère charge de TOUTES les séries, reculs compris (la grosse série à 140, deux reculs à 125 : `Ch` = 125), la règle B descendait à 120 × 4 (−14 %), puis le palier devenait 120 et la montée repartait cran par cran (120 × 5 le 28 nov.) : plus on essayait, plus la baisse était forte. **Règle.** (R2a) `Modele.seanceAZero` : la charge `Ch` IGNORE les reculs (`estRecul`), sauf s'il n'y a que des reculs ; la DÉTECTION ne change pas (toutes les séries lues, reculs compris, sont à 0 : des reculs réussis après une grosse série à 0 ne font pas une séance à zéro — contradicteur, O1). (R2b) Une séance `zero_rep` dont `Ch` est à ou sous la charge de travail tenue `P` (le palier de la consigne d'avant le zéro, lue sans lui), HORS population protégée (`populationProtegee` : 65 ans et plus connus, débutant, Forme), avec au moins deux séances lues à `P` (I152, `JOUR_SANS_LUES`), ouvre UN jour sans. La séance suivante est plus légère (la descente de B, I153, `zero_rep`) mais NEUTRE : elle ne vote ni pour la charge de travail (`neutres` de `consigneApresUnZero`), ni pour le compte long de la règle de bord, ni pour la stagnation et le compteur (la consigne reçue est `zero_rep`, sans zone : le compteur l'ignore déjà), et ses paris portent `fondement.jourSans` (`Bilan.compteLe`, comme les paris de décharge, §9.46). Si elle PASSE — au moins une série couverte (palier ou travail), aucune sous le bas de la zone de `base` (`Moteur.rateSousLaZone`, UNE notion) — la fois d'après est `retour_jour_sans` : la charge de travail ET le niveau de `base`, jamais au-dessus (140 kg × 3 et non 140 kg × 4), sans ligne haute, état traité comme une tenue imposée (neutre pour le compteur et la règle de bord). Si elle rate à 0 : la règle B, la vraie baisse (jamais un 2e jour sans). Si elle rate sous la zone sans être à 0 : une séance ordinaire (elle vote). UN SEUL jour sans par charge de travail, jusqu'à une séance réussie à cette charge (`jeton` : un 2e zéro avant elle passe à B directement — objection O2 ; le yo-yo 0, légère, 0 donne B). Un zéro AU-DESSUS de `P` (un essai raté) garde B telle quelle. La reprise (§9.9) prime ; la décharge oublie le zéro (la séance la plus récente décide) ; jamais en semaine de test (aucune série de test n'est lue) ; « plus léger aujourd'hui » et « J'ai eu mal » sont des séances sans coach qui n'ont jamais de drapeau zéro (pas de 2e baisse cumulée, objection O10) ; en sèche, la même règle (un zéro n'y est pas « attendu » ; aucune règle à part, objection O11). Le jour sans se lit sur l'HISTOIRE (le début de chaque zéro et de la séance qui le suit) et la consigne reçue par la séance suivante est REJOUÉE : elle n'est « jour sans » que si elle a reçu `zero_rep` avec `jourSans`. **Les mots** (aucune promesse dans le Pourquoi : elle tomberait en cas de reprise, de décharge ou de bloc, objection O5 ; l'annonce de fin d'exercice dit la suite quand elle est vraie, `Moteur.annonceDe`) : « Le 20 nov., ta grosse série à 140 kg est restée à 0 rep, et tes reculs aussi. Le 16 nov., tu tenais 140 kg × 3. Je baisse à 132,5 kg pour cette séance. » (« ta grosse série » seulement en bloc à reculs, les reculs seulement s'il y en a, des dates absolues) ; au retour : « Je reviens à ta charge de travail : 140 kg × 3. » (« je » : le coach décide la charge, I162 ; jamais « on »). Jamais l'assiduité ni la durée d'une absence. **Histoire (squat, 140 × 3 et reculs 125 × 6 × 2 les 8 et 12 nov., tout à 0 le 16)** : avant, 120 kg × 4 puis 120 kg × 5 ; après, 132,5 kg × 4 puis 140 kg × 3 (le retour). Sans reculs, grosse série seule à 0 : 132,5 kg (−5 %) comme avant, mais neutre et suivie du retour. **I255** (`verifierJourSans`, plan ; relu avec le rejeu de l'histoire dans `tests/unit/v2-jour-sans.test.js`) : un jour sans ne porte jamais une population protégée, une charge restée à 0 au-dessus de la charge de travail, un pari qui se compterait ; un retour a pour ligne la charge de travail ET son niveau, jamais au-dessus, sans ligne haute ni zéro rep ; la séance légère ne vote nulle part et un 2e zéro donne B (rejeu). Relus : I152 à I158, I236, I78, I89 à I93, I164, I169. *Dette notée* : la zone du bas (`zoneBas`) lue sur `base` est celle de la consigne d'avant le zéro ; la fréquence réelle des « tout raté » n'est pas connue (`requete-reculs-rates.sql`, Claude.ai) ; un 0 de peur et un 0 de force ne se distinguent pas. **Sources.** Tour de table 2 et contradicteur à froid 2 du 20/11/2026 (`claude/TOURS-DE-TABLE-2-ET-CONTRADICTEUR-2026-11-20.md` ; `claude/RECUL-RATE-2026-11-20.md`, `claude/ESSAI-RATE-GARDE-SON-TYPE-2026-11-20.md`) ; Grgic et al. 2020, test-retest du 1RM à 1-10 jours, CV médian 4,2 % (https://link.springer.com/article/10.1186/s40798-020-00260-z) ; Craven et al. 2022, perte de sommeil aiguë ≈ −2,85 % de force (https://www.strongerbyscience.com/research-spotlight-sleep-loss/) ; StrongLifts, une seule séance ratée ne justifie pas de décharge, −10 % après trois échecs à la même charge (https://stronglifts.com/stronglifts-5x5/failure/) ; Tuchscherer / RTS, « bad days happen », les reculs mesurent un pourcentage de fatigue (https://www.powerliftingtowin.com/?p=2747, https://www.allthingsgym.com/mike-tuchscherer-auto-regulation-fundamentals-fatigue-percentages/) ; Catalyst Athletics, alléger puis passer à la séance suivante (https://catalystathletics.com/article/1829/You-Just-Had-a-Crap-Training-Session-What-Now/) ; 5/3/1 Primer, le TM ne baisse que sous 3 reps à la semaine de test (https://thefitness.wiki/5-3-1-primer/). Limites assumées : un test-retest de 1RM n'est pas une séance de travail ; StrongLifts parle de reps manquées en 5×5, pas de 0 rep ; Juggernaut n'est lu que par une mise en œuvre tierce.

**Delta 21/11/2026 — §9.42 bis : le jour sans, trois interactions corrigées (relecture à froid, prouvées sur `origin/main` ; aucun nouvel invariant de `verifierPlan` : ce sont des lectures d'HISTOIRE, comme le dit I255).** (1) *Une séance légère d'un jour sans n'est jamais un palier de comparaison.* La règle 193-1 (§9.28, « test raté à une seule grosse série ») lisait sa consigne d'avant sans les drapeaux de zéro (posés après `sansPalierRetenues`) : elle prenait la séance légère (132,5 kg) pour le palier et le retour à 140 × 2 sans marge pour un test raté au-dessus, donc neutre ; la consigne suivante disait « Le 12 nov. : 140 kg × 3. Une rep de plus : 140 kg × 4. » Désormais `sansPalierRetenues` reçoit le contrat avec ses drapeaux (`poserLesZeros`, mêmes indices) et la consigne d'avant passe par `consignePour` sur cette histoire : le retour raté se lit comme sans jour sans (« Le 24 nov. : 140 kg × 2, la dernière sans marge. Tu restes à 140 kg × 2. »). (2) *Les rejeux de la consigne REÇUE connaissent le jour sans.* `consigneApresUnZero` passait aux rejeux (`consigneRecue` de la capacité tenue I252, `consigneDeBord` de la règle de bord) la liste `neutres`, dont les zéros ont perdu leur drapeau : le retour « Je reviens à ta charge de travail : 140 kg × 3. » était rejoué comme une progression à 140 × 4 ; 140 × 5 sans marge donnait « Je garde 140 kg » au lieu de la capacité tenue (5 + 0 ≥ 3 + 2 : « 140 kg × 5, sans marge : 2 de plus que prévu. », I254). Les rejeux lisent l'histoire brute (`opt.brutes`, posée par `consigneApresUnZero`) : la branche `retour_jour_sans` de la tenue neutre de la règle de bord (§9.1.2) est enfin atteignable. (3) *Le jeton du jour sans ne se lève que sur une séance RÉUSSIE à la charge* (aucune série couverte sous le bas de la zone du jour sans ouvert, `legerePasse`), jamais sur un retour raté : 0, légère, retour 140 × 2, 0 donne la règle B (« 140 kg × 0 : pas encore. Je baisse à 132,5 kg. »), plus un 2e jour sans neutre, plus de chaîne sans fin 0, légère, retour raté, 0… Sans zone connue, la lecture d'avant. **Corrections du contradicteur (21/11/2026, mêmes tests).** (4) *193-1 après un zéro* : la consigne `zero_rep` n'a pas de zone (`zone: null`) ; la zone de la règle 193-1 se lit alors sur la consigne calculée SANS les zéros, le palier restant celui de `cAvant` (essai 145 × 0, puis 147,5 × 2 sans marge, une seule grosse série : séance neutre, « Une rep de plus : 140 kg × 4 », comme sans le zéro). (5) *La règle de bord garde son compte* : la consigne `zero_rep` porte `_bord` et `_lues` de `base` (non énumérables, comme `copieDeConsigne`) ; 140 × 2 trois fois, 0 à 145, 137,5 × 2 donne `bord_vague` (record 140 depuis le 8 nov.) comme avant, et non une remise à zéro du compte long. (6) *La séance légère se reconnaît à sa charge* : une séance suivant un jour sans n'est LA séance légère (neutre, `legeres`) que si sa charge (`chargeDeLaSeance` : le palier, sinon la plus lourde série couverte) est STRICTEMENT sous la charge de travail `P` du jour sans (`ouvert.palier`, 140 kg) : entre la ligne proposée et `P` (137,5 ou 135 pour une ligne à 132,5), elle reste LA légère (neutre) et le retour est « Je reviens à ta charge de travail : 140 kg × 3. » (jamais un palier à 137,5) ; faite à `P` ou au-dessus (140 ou 145), c'est une séance ordinaire : elle vote, et si elle réussit elle lève le jeton (0, 140 × 3, 140 × 2, 0 : un nouveau jour sans). (7) *La règle de bord lit l'histoire brute seulement pour `retour_jour_sans`* : une consigne reçue `zero_rep` s'y rejoue comme avant sur les séances neutres (le plafond de la tenue après un zéro, la dette de B : T-A19 `v2-plafond-zero.test.js`) ; sinon la séance qui suit un zéro compterait dans le compte long. La capacité tenue (I252) garde la `zero_rep` reçue : `estApresZero` l'exclut déjà. Conséquence assumée : le retour 140 × 3 d'une personne qui a ignoré la ligne légère se lit comme une séance normale (« Une rep de plus : 140 kg × 4 ») et non plus comme `retour_jour_sans`. Tests : `tests/unit/v2-jour-sans-corrige.test.js` (échouent sur `origin/main`).

**Delta 25/11/2026 — §9.42 bis : « YO-YO-ZERO », le jeton du jour sans (décidé par Aurélien le 21/11/2026 ; lecture d'HISTOIRE, aucun nouvel invariant de `verifierPlan`, I255 inchangé).** *Constat* (squat 140 × 3 × 3, rejeu sur 24 séances et 8 zéros) : 140 × 4 (la consigne « Une rep de plus ») → 0 → jour sans → légère 132,5 × 4 → retour imposé 140 × 3 réussi → 140 × 4 → 0 → jour sans… La vraie baisse (règle B) ne venait jamais : le retour imposé relevait le jeton alors que l'étape qui échoue (140 × 4) n'était jamais réussie. *Règle.* (1) **Le retour imposé ne relève jamais le jeton** (la séance qui suit immédiatement une séance légère de jour sans, `legeres`). (2) **Une séance ORDINAIRE réussie relève le jeton, quelle que soit sa charge** : ordinaire = ni neutre, ni légère, ni retour, ni décharge ; réussie = aucune série couverte sous le bas de la zone du jour sans ouvert (`legerePasse`) ; sans zone connue, la lecture d'avant. La condition « palier ≥ charge du jeton » est RETIRÉE : une séance ordinaire à 137,5 après une reprise relève un jeton posé à 140 (S12 = S13). (3) **Un zéro qui donne la règle B consomme le jeton** : à la nouvelle charge, un futur zéro peut ouvrir un jour sans (S3 : B à 132,5, séances réussies à 132,5, puis 0 à 132,5 = un jour sans à 132,5). **La consommation vaut aussi quand le zéro suivant est AU-DESSUS de `P`** (un essai raté, déjà en B, qui n'ouvre jamais de jour sans) : le palier change, le jeton de l'ancienne charge est périmé. (4) Rien d'autre ne change : seuil ≤ `P`, population protégée, I152 (deux séances lues), reprise (§9.9), décharge (neutre, ne relève rien), semaine de test, « J'ai eu mal » / « Sans coach cette fois », le bouton « Tenter » de la règle B, la phrase de B (« 140 kg × 0 : pas encore. Je baisse à 132,5 kg. »). *Remplace*, au delta du 20/11, « UN SEUL jour sans par charge de travail, jusqu'à une séance réussie à cette charge » par « … jusqu'à une séance ordinaire réussie (jamais le retour imposé) ; une règle B consomme le jeton », et, au delta du 21/11 (3), « le jeton ne se lève que sur une séance RÉUSSIE à la charge » par « … ORDINAIRE réussie, quelle que soit sa charge, jamais le retour imposé » : 0, légère, retour RÉUSSI (140 × 3), 0 donne désormais B (inversé : `v2-jour-sans.test.js` R2b, `v2-jour-sans-corrige.test.js` défaut 3). *Rejeu.* Yo-yo 0 / légère / retour / 0 : le 2e zéro donne « Je baisse à 132,5 kg. » puis 132,5 × 5, la montée repart ; zéro toutes les 4 séances avec 140 × 4 réussi entre : un jour sans à chaque fois (inchangé) ; zéro au retour : B (inchangé) ; S1 (des mois à 140 × 3 sans jamais × 4, puis 0) : un jour sans (pas de baisse punitive, inchangé). Réalisation : `jourSansDe` (`moteur.js`), `estRetour` et `dejaOuvert`. Tests : `tests/unit/v2-yoyo-zero.test.js` (yo-yo, S1, S3, S12 contre S13, témoin à 4 séances, zéro au-dessus de `P`).

**Delta 26/11/2026 — I255, le retour du jour sans : « jamais au-dessus du niveau » est un plafond (le vérificateur avait tort, la règle ne change pas).** `Moteur.retourDuJourSans` écrit `vise = min(niveau, ligne de la progression de base)` : quand le niveau de `base` dépasse le haut de la zone (100 kg × 13 en zone Volume, haut 12 ; 6 en Lourd, 5 ; 9 en Mix, 8), la ligne est le haut de la zone, 1 rep SOUS le niveau, et la phrase « Je reviens à ta charge de travail : 100 kg × 12. » est vraie. `verifierJourSans` exigeait `ligne.vise === niveau` et signalait quatre fois un « défaut » (h48, h52, h125, h142 du banc du 25/11) : il lit désormais `ligne.vise > niveau`, comme la spec (« la charge de travail ET le niveau de `base`, jamais au-dessus »). Retourner au niveau 13 dans une zone 10-12 rendrait faux I252 : le moteur n'a pas tort. Aucune phrase, aucune décision du coach ne change. Test : `tests/unit/v2-tri-erreurs-nuit2.test.js`.

**Delta 26/11/2026 — I252, plus de borne `vise > haut de la zone` (le vérificateur avait tort ; `vise` n'est JAMAIS borné).** `fondement.effortVise.vise` est la ligne de la consigne REÇUE (`repsVisees(consigneRecue())`, §9.26) ; après un `etirement`, un `zero_rep`, une `tenue_apres_chute` ou un `retour_jour_sans`, elle dépasse légitimement le haut de la zone (h79 : `zero_rep` à 7 reçu en zone Lourd haut 5 ; h82 : `etirement` à 8). `verifierCapacite` refusait `vise > z.haut` sur la prémisse fausse « la consigne reçue ne vise jamais au-dessus » : la clause est retirée (le repli `vise = z.haut` d'une consigne figée avant la règle reste). Borner `vise` à 5 aurait fait tenir la capacité et supprimé la garde : une décision du coach changée pour faire taire un vérificateur. I252 et I252 bis (la ligne lue = la séance des entrées) restent. Test : `tests/unit/v2-tri-erreurs-nuit2.test.js`.

**Delta 26/11/2026 — D2 en Normal et Prudent :** l'essai de dépassement est gardé (écart B), la visée est bornée au haut.

**Delta 26/11/2026 — I272 sens 3 : une garde sous la cible d'avant dit la baisse (défaut de la RÈGLE, affiché).** Constat (h79 ; h82 et h15 sur nuit-1, même cause) : `progression 90 kg × 5`, `cibleAvant` 7, `effortVise.effet = 'garde'` : le gris disait « 90 kg × 6, sans marge. Je garde 90 kg : encore une fois au haut de ta zone et je teste plus lourd. » alors que la cible passait de 7 à 5 : « une cible qui baisse ne se tait jamais » (§9.2 ter, 25/11). Deux corrections, une seule source chacune : (1) `Moteur.verbeDeLaConsigne` ne pose `garde_charge` que si la ligne n'est PAS sous `cibleAvant` ; sinon le calcul commun donne `borne` avec `baisse` ; (2) `phraseDeLaGarde` reçoit la ligne de la baisse (`cibleQuiBaisse`, lue sur `verbeDeLaConsigne`, jamais recopiée) et ajoute « Ta cible passe à 90 kg × 5. » (au gris, au « Pourquoi », et à l'annonce de fin d'exercice sous la forme « Ta cible passe à … » avec la nature `cible_suivante`) ; sous un régime à venir (tête factuelle seule) rien ne s'ajoute. « Je garde 90 kg » reste vrai pour la CHARGE. I272 sens 3 et I162 relisent sans changement. Hors protégés aussi : l'écart A du 25/11 (`cibleAvant` posée pour tous) exposait les protégés au même défaut. Tests : `tests/unit/v2-tri-erreurs-nuit2.test.js` (h79, h82, témoin).
1. *Le fait* (`Modele.zeroPartiel(series, { porte })`, `Modele.zeroDeSeance`) : candidates au zéro = série `travail` OU manquée (`Modele.estManquee` : le zéro saisi dans l'app est typé `echec`, « Oui, manquée »), jamais un recul, une dégressive (mini-séries du rest-pause), un test ni une chauffe. `porte` (défaut) : charge strictement plus lourde que la plus lourde série lue à 1 rep ou plus (le plafond, le gris, la réaction) ; `porte: false` : toute série de travail à 0 rep (le calage de la PR 3, déjà livré). Une fonction de fait, deux portées.
2. *La pose* (`poserLesZeros`, après `sansPalierRetenues`) : `plafondZero: { charge, n, suivantes }` sur la séance du zéro (entier ou partiel) ; jamais sur une séance importée (`source_ref` : l'importeur lit « 0 » comme 0 ; B, livré, baisse tout de même la charge sur un zéro importé : asymétrie assumée), jamais sous « douleur », jamais hors `charge_reps`. `suivantes` : les séances postérieures, au plus `SUIVANTES_MAX = 8`, arrêt au premier `atteint` (une série hors chauffe à ≥ 1 rep et ≥ Ch, test compris).
3. *La levée* (`Moteur.plafondActif(seances, avant, palier)`, pure) : un zéro est levé par (A) une rep à Ch (séance antérieure à `avant`, de toute zone, O17) ; échu par (N) `SEANCES_DU_PLAFOND = 2` séances comptées (un jour civil distinct, après le zéro, avec une série de travail, hors décharge ; une séance neutre ou « douleur » compte ; deux séances le même jour comptent une) ; au-delà de 8 séances sans (A) ni (N), tenu pour échu. Un zéro à ou sous le palier tenu n'est pas une limite. `Ch` = la plus légère charge de zéro non levée ni échue ; `reste` se lit sur le zéro le plus récent de cette charge (O9 : un nouveau zéro à Ch relance l'horloge). Le geste « Tenter » (G) lève pour la séance du jour (commit 6). Pas de regard vers l'avant : une consigne rejouée ne voit rien après `avant`.
4. *L'effet* (`plafonner`, UN enveloppeur) : `consignePour` = `plafonner(consigneSansPlafond(…))`, et `consigneDExerciceCalcul` rappelle `plafonner` EN DERNIER (après le report de zone, les départs et la salle). `mord` = la ligne ou le haut vaut Ch ou plus (une ligne sans chiffre, haltères : on suppose le cran au-dessus, prudent). Quand il mord : `etat = 'tenue_apres_zero'`, `ligne = { charge: palier, vise: min(niveau, zone.haut) }`, `haut = null`, `palier/niveau/n/zone` inchangés, **fondement reconstruit minimal** (`date, reps, seance, habitude, deuxSeances`, plus `plafondZero { charge, reste, n, mord, sans }` : `sans` = la consigne d'avant plafond, que le geste restitue) ; `_bord` et `_lues` (non énumérables) recopiés. Idempotent. Les états `zero_rep`, `reprise_*`, `silence`, `fini`, `arret`, `depart_*` ne sont jamais touchés (ils portent le drapeau, `mord: false`). Jamais dans la récursion `sansZero` de B. Ni en semaine allégée, ni avec des élastiques.
5. *Rien d'ambitieux* : `Moteur.estApresZero` inclut `tenue_apres_zero` (I154 étendu : jamais sous « garde 2 », aucune ligne de test, `x.reserveVisee` nul — `rvX = null`, O5). La réaction §9.14 se tait pendant la tenue (`ETATS_MUETS_REACTION`, O6) ; après « Tenter » la consigne affichée est `sans` et les réactions reprennent.
6. *Le compteur de stagnation* (I2) : une séance dont la consigne reçue est la tenue est traitée comme une décharge (ni comptée, ni jugée, une présence pour la reprise). *Règle de bord (O2, « 3b »)* : dans `consigneDeBord`, une séance dont la consigne reçue est la tenue (et dont la barre n'est pas ratée) est neutre pour le compte long (`etatSuite = prec` : `meilleur, sans, recul, record, total, aRecule` repris) ; sinon deux séances suivies à la lettre mèneraient à `bord_vague` (−5 %). `zero_rep` (B, livré) n'est pas traité (dette : mesurée en campagne). Le drapeau `plafondZero` suit la séance neutralisée par B (`consigneApresUnZero`), pour que les consignes rejouées relisent la même tenue.
7. *Phrases* (VOIX : « je » quand le coach décide, un fait, ni « bravo », ni assiduité, jamais « plafond », aucun nombre de séances en chiffres) : en-tête « 102,5 kg × 0 : pas encore. Je garde 100 kg. » ; Pourquoi (reste 2) « Ta série à 102,5 kg est restée à 0 rep : je garde 100 kg pour cette séance et la suivante. Une rep à 102,5 kg, et je reprends la montée à la séance d'après. » ; (reste 1) « … je garde 100 kg pour cette séance. » ; « Tes séries… » si plusieurs. Tous les chiffres passent par `cite` (I26).
8. *Invariants* : I155 (plafond qui mord : état, ligne = palier, rien à Ch ou au-dessus, pas de haut, palier/niveau/n/zone de `sans`, fondement minimal). I156 à I159 aux commits suivants. I160 et I161 sont ceux de la PR 4a (R-B).
*Réserve honnête* : N = 2 est un choix d'ingénierie, non sourcé (aucune étude lue sur le zéro rep ; StrongLifts retente jusqu'à 3 séances puis −10 %, Catalyst et Barbell Medicine ne retentent pas) ; la campagne synthétique du commit 9 le mesure. *Pour qui fait l'exercice une fois par mois*, 2 séances = 2 mois : la promesse est un nombre de séances, jamais un calendrier.

*Réserve honnête.* 95 % est un choix d'ingénierie, pas une valeur sourcée (aucun essai contrôlé sur « que faire après 0 rep » ; la pratique des programmes de force remet 5 à 10 % plus bas après un échec répété). Une seule constante, `BORD_VAGUE`. Non traité ici (noté) : un zéro à une charge très en dessous de l'habitude (série d'essai, charge mal saisie) descend sous elle ; le lest en `reps` n'est pas concerné (drapeau limité à `charge_reps`).

## 10. L'incrément

### 9.43 La Décharge : un seul nom, ce qui change et rien d'autre — décidé le 13/11/2026 (chantier « Les mots disent vrai », PR 1) (I165)

**Les chiffres ne changent pas** (charge de la ligne, 60 % des séries, 2 reps de moins, au moins 1 : §9.22, §14.4) ; seuls les **textes affichés** changent. *(La charge au palier et les séries hors routine : PR 3, §9.45.)*

- **Un seul nom : « Décharge »** — la planifiée (« Décharge, semaine 4 sur 4 ») comme la carte acceptée (« Décharge jusqu'au 24 nov. »). « Semaine allégée » n'apparaît plus dans aucun texte affiché (bandeaux, gris, « Pourquoi », carte, bouton, durée de la routine, lexique, sources, phrase du programme construit, texte de « Ta semaine »). « Alléger » garde son sens propre (la marche de l'escalier, §14.5). **« 7 jours » ne se dit que pour la carte acceptée** (vrai : du jour d'acceptation à J+6) — jamais pour la décharge planifiée, qui suit la semaine du bloc ; « cette semaine » disparaît des deux.
- **Ce qui change, dit une fois.** Le gris d'un exercice : `Décharge, semaine 4 sur 4 : 2 séries au lieu de 3.` (séries réduites) · `Décharge, semaine 4 sur 4.` (même nombre de séries, ou routine inconnue) · `Décharge, semaine 4 sur 4 : cet exercice ne change pas.` (séries, reps et charge égaux à la consigne normale). Pour la carte acceptée, sans le rang : `Décharge : 2 séries au lieu de 3.` La feuille « Pourquoi » : `Décharge, semaine 4 sur 4 : moins de séries, avec de la marge. 2 séries au lieu de 3. 52,5 kg × 6 au lieu de 52,5 kg × 8.` — la clause des cibles (la cible d'avant est `allegee.avant`, la consigne normale que la personne ne voit pas) seulement si les deux cibles diffèrent ; « des cibles plus basses, avec de la marge » à la place de « moins de séries » quand les séries ne baissent pas. Plus de « 2 reps de moins » : le référent était invisible (la cible normale, pas ce que la personne a fait) ; les chiffres que la personne recompte le remplacent.
- **Hors routine** (aucun compte de séries de routine, ou 0 : un exercice ajouté avant ses séries), le plan porte `allegee.routine = null` : aucune clause « N séries au lieu de N », aucun « comme ta routine », et « cet exercice ne change pas » n'est jamais dit (la routine inconnue ne le prouve pas). *(PR 3, §9.45 : le nombre de séries gardées hors routine est désormais 60 % de celles de la consigne normale, plus le défaut « 1 ».)*
- **Les constantes** : « mêmes charges » (faux pour `zero_rep`, `repli`, `bord_recul` et `tout_passe` tant que la PR 3 n'est pas faite), « loin de l'échec » (un mot de risque devant une population protégée : « avec de la marge », contraire exact de « sans marge ») et « Rien ne monte » (la charge ≤ palier est garantie depuis la PR 3 par I166, §9.45 ; la phrase ne revient pas : la voix dit ce qui change, pas ce qui ne change pas) sont retirés de `FIN_ALLEGEE`, `FIN_DECHARGE`, du bandeau, du « Pourquoi », de la carte et du lexique. Bandeau planifié : « Décharge, semaine 4 sur 4 : prévue par ton programme. Moins de séries, avec de la marge. » ; bandeau accepté : « Décharge jusqu'au 24 nov. : moins de séries, avec de la marge. » ; carte : « Je te propose une décharge : mêmes exercices, 60 % des séries, des cibles plus basses, pendant 7 jours. » ; bouton : « Décharge 7 jours » ; durée de la routine : « Décharge : environ 40 min (estimation) » ; lexique : « Décharge — Moins de séries et des cibles plus basses, pour récupérer. » et « 5 semaines : 4 de travail, 1 de décharge. »
- **Ce qui ne change pas** : les identifiants (`consigneAllegee`, `plan.allegee`, `fondement.allegee`, `MARCHE_SEMAINE_ALLEGEE = 'semaine_allegee'`, les clés du lexique et des sources) et tout ce qui est stocké (`predictions.fondement`, `sessions.gestes`) : aucune chaîne renommée n'est lue comme une donnée.
- **I165** (`verifierDecharge`, dans `verifierPlan`) : jamais « N … au lieu de N » (séries ou cibles) ; une clause de séries seulement si la routine est connue et que les nombres diffèrent ; « cet exercice ne change pas » si et seulement si séries, reps et charge sont ceux de la consigne normale ; la clause des cibles au « Pourquoi » seulement si elles diffèrent ; aucun « mêmes charges », « reps de moins », « loin de l'échec », « Rien ne monte », « cette semaine » ni « semaine allégée » dans un texte de décharge affiché — le gris, le « Pourquoi », le bandeau, la carte et son bouton, **et les textes fixes** (`Moteur.textesFixesDeLaDecharge` : constantes, lexique, sources), que `verifierPlan` ne balayait pas avant. Garde : `tests/unit/v2-mots-decharge.test.js`.

### 9.44 « Cible faite » et « Pas encore » : le verdict ne contredit jamais le chiffre — décidé le 13/11/2026 (chantier « Les mots disent vrai », PR 2) (I163)

**Les chiffres, les charges et les montées ne changent pas** ; seul le mot du verdict de fin d'exercice change. Avant, la dernière branche du verdict disait « Pas encore » pour tout ce qu'elle ne savait pas dire autrement : 8, 8, 8 pour une cible de 8 (niveau abaissé par la prudence d'une série à fond), une charge plus lourde que la ligne, un test proposé et jamais tenté. Désormais **une seule fonction décide**, `Moteur.cibleFaite(consigneAvant, consigneApres, séries)`, lue par `verdictDuJour` (la phrase) et rendue dans `constat.cible` (`{ etat, charge, vise }`) pour I163.

| Situation (ligne 70 kg × 8, 3 séries, réglage normal) | Phrase |
|---|---|
| 8, 8, 8 | `Cible faite : 70 kg × 8, 8, 8.` |
| 8, 8, 7 (tolérance du moteur : la 3e série et les suivantes à −1) | `Cible faite : 70 kg × 8, 8, 7. Une série à une rep sous la cible est tolérée.` |
| 8, 8, 6 · 7, 7, 7 | `Pas encore : 70 kg × 8, 8, 6 pour une cible de 8.` |
| Franc : 8, 4, 4 | jamais « Cible faite » (le niveau validé est 4, pas la meilleure série) ; `Pas encore : 70 kg × 8, 4, 4 pour une cible de 8.` |
| 72,5 kg × 6, 6, 6 · 2 séries sur 3 · 8, 8, 8, 6 · aide inversée | `Aujourd'hui : …` (aucun jugement) |
| Test proposé non fait | `Aujourd'hui : 70 kg × 8, 8, 8. Le test à 72,5 kg n'a pas été fait.` |

**Règle.** « Cible faite » seulement si (1) le niveau VALIDÉ de la consigne d'après ≥ la cible de la LIGNE du jour ; (2) les séries jugées sont à la MÊME charge que la ligne (la seule comparaison sûre : une aide inverse « plus lourd ») ; (3) TOUTES les séries que la ligne couvre (`n` moins celles de la ligne haute) sont faites à cette charge — une série en plus ne juge pas ; (4) aucune série n'est à plus d'une rep sous la cible, et celles à −1 sont NOMMÉES ; (5) aucune ligne haute (test) n'est proposée et laissée de côté. « Pas encore » demande qu'une série couverte ait réellement été sous la cible, jamais après un zéro rep (§9.42) ni sur une histoire d'une seule séance lue (I152). Tout le reste se dit « Aujourd'hui », sans jugement. La branche 68B « tenu, sans marge » n'existe plus (PR 4b, §9.47 ter) : « Cible faite » porte elle-même sa cause. « La montée du coach a tenu » est réécrite en « X, dans ta zone : la montée a tenu. » (PR 4b, §9.47 ter).

**I163** (`verifierPlan`), dans les deux sens, par une arithmétique à part de `cibleFaite` : « Pas encore » ⇒ la ligne est faite en entier à sa charge, une série est sous la cible, la phrase dit la cible de la ligne, le jugement du moteur est `pas_encore` ; « Cible faite » ⇒ la ligne est complète, aucune série à plus d'une rep sous la cible, aucun test proposé laissé de côté, la tolérance nommée si elle joue, le jugement du moteur est `faite`. Tests : `v2-cible-faite.test.js`, `v2-cible-faite-plan.test.js`.

### 10.1 Règle

> **Aux haltères, la charge notée est la PAIRE, les deux ensemble (05/11/2026, 245)** — ce que tous les comptes tapent depuis toujours. Aucune conversion en base ; aucun lecteur ne double ni ne divise (l'image de l'année écrit la charge notée, « 40 kg », depuis le 06/11/2026). Dégressive : voir §9.15.3. Une seule notion, `Modele.chargeEstLaPaire`.

> **Delta 14/12/2026, décision d'Aurélien — LE ROWING HALTÈRE SE NOTE EN PAIRE.** `rowing_haltere` sort de la liste `EXERCICES_A_UN_SEUL_HALTERE` : sa charge est la paire, comme tous les autres haltères (son historique est déjà en paire : 48 à 52 kg en décembre, alors que le moteur le lisait comme un seul haltère, donc des crans de +2 kg qui ne sont pas des poids réels et des seuils de vraisemblance faux). L'aide sous le champ dit « kg, les deux haltères ». Aucune série n'est réécrite : seule la LECTURE change. Les cinq autres exercices à un bras restent notés en haltère tenu. Tests : `v2-un-bras-un-haltere`, `v2-bilan-annee-medailles`, `v2-lot-256`.

> **Delta 14/12/2026, décision d'Aurélien — À LA POULIE, UN OU DEUX CÂBLES.** La charge notée est le TOTAL des deux piles sur un exercice à deux câbles (écarté, élévation latérale, oiseau : 9 = 4,5 × 2 ; l'appoint compte double, 1,25 par pile = 2,5 au total), UNE pile sinon (pushdown, tirage : l'appoint reste 1,25). UNE liste nommée, `EXERCICES_A_DEUX_CABLES` (`modele.js`), jamais une variante « Un Bras » ; l'aide sous le champ dit « kg, total des deux câbles » ou « kg, une pile ». Aucune série n'est réécrite et le moteur ne change pas : le pas se lit dans l'historique, que l'utilisateur note déjà ainsi. Le réglage par exercice (un câble ou deux, changé plus tard : l'historique se relit ×2 ou ÷2 à la lecture seulement) vient avec la question posée au bon moment (PR C, colonne facultative sur carte). Test : `tests/unit/v2-poulie-deux-cables.test.js`.

> **Delta 15/12/2026 — CE QUE LA PERSONNE A DIT L'EMPORTE (v2_164).** `profiles.reglages_exercices` (jsonb NULL, facultative) range, par slug, ce que la personne a dit de son matériel : `cables` (1 ou 2), `halteres` (`paire` ou `un`), `pas`, `appoints`. UNE validation, `Profil.reglagesExercicesValides` (double de la contrainte SQL), UN accesseur, `Profil.reglageDeLExercice` ; `Modele.deuxCables`, `chargeEstLaPaire` et `unSeulHaltere` prennent le réglage en second argument et le LISENT avant la liste du catalogue ; `grilleDe(exo, programme, reglage)` en tire l'aide. Rien ne se devine, rien ne s'écrit sans la question (tranche suivante). Test : `tests/unit/v2-reglages-exercices.test.js`.

> **Delta 16/11/2026, décision d'Aurélien — À UN BRAS, la charge notée est L'HALTÈRE TENU, pas la paire.** Pour un exercice aux haltères fait à un bras, la charge est celle d'un seul haltère (un rowing un bras noté à 56 kg est un seul haltère de 56 ; les données réelles d'autres comptes, de quelques kg à une vingtaine de kg, vont dans le même sens : un seul haltère). Aucune conversion en base : les séries passées restent telles quelles. **Une seule notion**, `Modele.unSeulHaltere(exo)` : une liste NOMMÉE de slugs (`EXERCICES_A_UN_SEUL_HALTERE` — aucune colonne du catalogue ne porte « un bras », le côté est une variante du catalogue, §782 ; le nom n'est jamais lu) : `rowing_haltere` (« Rowing Un Bras »), `developpe_couche_un_bras_haltere`, `developpe_militaire_un_bras_haltere`, `elevation_laterale_un_bras_haltere`, `extension_triceps_dessus_tete_un_bras_haltere`, `rowing_kroc_haltere` (le Kroc, un bras par définition). Les exercices « Une Jambe » aux haltères gardent la paire (on y tient un ou deux haltères). `chargeEstLaPaire` devient `equipement = haltere` ET pas `unSeulHaltere`. **Lecteurs** : l'aide sous le champ de charge (« kg, l'haltère » au lieu de « kg, les deux haltères » ; `AIDE_DE_L_HALTERE`) ; le moteur reçoit un matériel EFFECTIF de plus, `haltere_seul` (`Moteur.equipementEffectif`, comme le lest), dont le pas du repli est la MOITIÉ de la paire — 1 kg jusqu'à 10 kg, puis 2 (`REPLI_MATERIEL.haltere_seul`, bascule à 10) : le cran au-dessus, l'arrondi au cran inférieur, la marche vers le bas, le calage de la première séance, les chauffes (`MATERIELS_DE_CHAUFFE`), la dégressive (la fenêtre −15 % à −30 % se lit sur les mêmes crans, §9.15.3), le plafond de saut et la baisse après un raté (`RATE_PAS_PAR_DEFAUT`) ; la phrase « vise l'haltère au-dessus » et « Ton haltère ne permet pas un plus petit cran » ; la question de la charge habituelle (« Ta charge habituelle, avec un haltère ? ») ; les seuils de vraisemblance de la saisie (2 kg au lieu de 4, la moitié de la paire). Quand l'historique donne le pas (rang 1), il prime, comme toujours (§10.2). *Ma salle* ne lit plus les haltères depuis le 24/10/2026 (163) : les charges proposables « 2 × l'haltère » de la salle déclarée (lignes ci-dessous) ne sont plus produites ; le cas ne se présente plus, et ne se présentera pas pour un bras si la salle haltères revient (il faudrait alors ne pas doubler). Le matériel `haltere` (deux bras) est inchangé.

> **L'app ne demande jamais de combien monter. Elle déduit le pas de la salle depuis les charges déjà utilisées sur cet exercice.**

Méthode : trier les charges distinctes du top set sur les 24 derniers mois, calculer les écarts consécutifs, retenir **le plus petit écart qui revient au moins 3 fois**. Un écart isolé est du bruit, pas un pas de salle.

| Exercice | Pas déduit | Interprétation |
|---|---|---|
| Développé couché barre | 2,5 kg | 2 disques de 1,25 kg |
| Squat barre | 2,5 kg | idem |
| Soulevé de terre barre | 2,5 kg | idem |
| Développé couché haltère | 4 kg | 2 kg par haltère × 2 |
| Élévation latérale haltère | 2 kg | 1 kg par haltère × 2 |

Les charges d'haltères sont enregistrées en **total des deux** (92 kg = 2 × 46).

### 10.2 Repli sur les machines

**Delta 29/10/2026, décision d'Aurélien (186) — le cran de la barre et des haltères est le pas du matériel.** Pour la barre et les haltères (pas connu : `REPLI_MATERIEL`), le rang 2 (« une charge voisine déjà notée au-dessus du palier ») est ÉCARTÉ, dans les deux sens : une charge déjà notée (un single à 190 kg) n'est jamais le cran ; le cran est le rang 1 (le pas exact de l'historique) ou le rang 3 (le pas du matériel). Le rang 2 reste pour la poulie, la machine, le Smith et le kettlebell, dont les pas ne se devinent pas. Ainsi le rejeu A4 (squat barre, 150 kg, un single à 190) rend un test à 152,5 kg, sans blocage « faute de cran ». Les textes disent le matériel : « ta barre », « tes haltères », « ta machine ».

**Delta 30/10/2026, décision d'Aurélien (190) — Ma salle dit le plus petit disque et la barre de traction.** Deux clés de plus dans `profiles.ma_salle` (v2_119) : `plus_petit_disque` (kg **par côté**, de 0,25 à 5 au pas de 0,25 ; `null` ou absent = inconnu) et `barre_traction` (booléen ; absent = inconnu). **« Je ne sais pas » écrit `null` et retire la clé — jamais `false`** (`false` veut dire « pas de barre »). Une seule saisie : l'éditeur de Ma salle (questionnaire « Ajuster Ma salle » et Profil → Ma salle). **1. Le cran d'une barre = 2 × `plus_petit_disque` quand il est connu, sinon 2,5 kg (le défaut du `REPLI_MATERIEL`, inchangé).** Une seule fonction, `THMoteur.pasDeLaBarre`, que le moteur (pur, il ne lit pas le profil) lit par un seul branchement de l'app (`brancherPlusPetitDisque`) : la consigne, la marche vers le bas, le dépassement et le plafond (186), le calage de la première séance (187, plus petit cran, +1 et +2 crans), les chauffes, la dégressive et la phrase « avec ton plus petit disque » (dite seulement quand le disque est connu) lisent tous `repliDe` ; aucun ne porte un 2,5 de plus. Le Smith garde son pas. Le hors-palier lit le même cran par `pasMaxDuMateriel`. **2. La barre de traction.** `barre_traction = false` : le générateur ne propose ni tractions ni exercice suspendu, l'échange d'exercice (frères, cousins, mentions) les range « hors de Ma salle » comme un équipement absent, la marche « vers les tractions » n'est pas proposée ; `true` les permet même à la maison ; absent, le comportement selon `materiel` (la maison minimale n'a ni tractions ni relevé suspendu). **Une seule définition de « demande une barre »** : `THProfil.demandeUneBarreDeTraction` (le catalogue n'a pas de colonne pour cela : les tractions sont `aucun`), qui remplace la liste `BARRE_FIXE` du générateur et couvre les relevés de genoux et de jambes suspendus (défaut G-maison-suspendu du bêta-test). **Une routine existante n'est jamais modifiée en silence** : un exercice déjà dans une routine reste, la personne le remplace elle-même. Aucun invariant nouveau : ni ligne, ni décision du coach n'est ajoutée, seul le cran change.

Sur les poulies et machines, les charges viennent d'une conversion livres → kilos et produisent des écarts non ronds (0,2 / 0,4 / 1,7 kg). Le plus petit écart récurrent y est faux.

*Le pas qui n'est pas un multiple de 0,5 kg : voir la précision du 19/09/2026, plus bas.*

**Quelle charge proposer — ordre tranché le 19/09/2026.** Le moteur ne propose que des charges que la salle fait :

1. **pas exact** déduit de l'historique (§10.1) : palier + pas ;
2. pas approximatif : la **charge déjà utilisée juste au-dessus** du palier (élévation latérale poulie : 9 → 11,5, et non 9 + 2,2) ;
3. aucune charge utilisée au-dessus : le **repli du matériel**, lu dans `exercises.equipement` — **barre et Smith : 2,5 kg** (disques de 1,25 kg) ; **haltères**, charge notée pour la paire : **+2 kg sous une paire de 20 kg, +4 kg à partir de 20** (élévations latérales : 18 → 20 → 24 ; curl barre EZ : 30 → 32,5). Décidé le 19/09/2026 : le plus petit saut est le plus prudent ;
4. sinon : « **le cran au-dessus** », sans chiffre.

**Précisé le 19/09/2026 (48b-3) :**

- Le pas se mesure sur **la plus lourde série de chaque séance**, explorations comprises (hors chauffes, dégressives et séries ratées), sur les séances des **24 mois** qui précèdent celle qu'on prescrit (§9.12). Un écart est récurrent s'il revient **au moins 3 fois** ; on retient **le plus petit** écart récurrent, et il n'est exact que s'il est un multiple de 0,5 kg. Sinon, le pas est **approché** : il vaut l'écart médian, et la charge se choisit au rang 2 (la charge déjà utilisée).
- Les « charges déjà utilisées » du rang 2 sont les charges de travail et d'exploration des séances antérieures : **pour chercher plus lourd sur une machine, une poulie ou des haltères, seulement celles des 12 derniers mois** (précisé le 01/10/2026 : un 25 kg du 30/04/2024, sur une autre machine, passait devant le 27 kg de la poulie actuelle — un test à +0,2 kg ; d'une salle à l'autre, les piles et les haltères changent) ; **à la barre, sans limite de date** (les disques sont les mêmes partout) ; **vers le bas, sans limite de date** (le repli a sa propre limite de 10 %). Le rang 1 (pas de salle, 24 mois) et le rang 3 (repli matériel) ne changent pas.
- **Vers le bas, même ordre** (reprise après plus de 12 semaines, §9.9) : le palier moins le pas exact ; sinon la charge déjà utilisée juste en dessous ; sinon le repli du matériel (barre et Smith −2,5 kg ; haltères −2 kg jusqu'à une paire de 20 kg incluse, −4 kg au-delà) ; sinon « un cran en dessous », sans chiffre.

**Précisé le 16/10/2026 (108)** : quand la personne a déclaré sa salle (barres fixes, haltères), la salle décide du cran avant ces quatre rangs — §10 bis. **REMPLACÉ le 24/10/2026 (163) : voir §10.4 ; la déclaration des barres fixes et des haltères n'existe plus.**


**205 — Mes disques (01/11/2026).** La ligne « Le plus petit disque » est remplacée par dix puces à griser (`ma_salle.disques_absents`, v2_127) et « Ta barre » (`ma_salle.barre_kg`, 25, 20, 15 ou 10 ; 20 par défaut). Le plus petit disque PRÉSENT donne le cran de la barre : UNE fonction, `plusPetitDisquePresent` (moteur.js), lue par `Profil.plusPetitDisqueDe` ; à défaut de `disques_absents`, l'ancien `plus_petit_disque` (tous les disques plus petits sont absents) ; rien de déclaré : 1, 0,5 et 0,25 supposés absents, cran de repli inchangé. La feuille « Disques » (grande charge d'un exercice à la barre, ou ⋯ › Disques) décompose `(charge − barre) ÷ 2` du plus lourd au plus léger (`decomposerCharge`, pur, avec retour en arrière) ; une charge introuvable le dit, jamais d'arrondi.

### 10.4 La charge suivante : toujours un chiffre — décidé le 24/10/2026 (prompt 163, décision d'Aurélien)

**24/10/2026, décision d'Aurélien.** Le rang 4 (« le cran au-dessus », sans chiffre) est **aboli** pour tout exercice en kg : le pas automatique est **toujours un nombre**. Ordre : l'historique de l'exercice d'abord (rangs 1 à 2 ci-dessus), puis **le pas du matériel** (rang 3, `REPLI_MATERIEL`) :

| Matériel | Pas |
|---|---|
| barre, Smith | 2,5 kg |
| haltères (charge notée pour la paire) | +2 kg jusqu'à 20 kg, puis +4 kg (1 kg par haltère jusqu'à 10, puis 2) |
| machine | 5 kg |
| poulie | 2,5 kg |
| kettlebell | 4 kg |
| sacs à poignées | 5 kg (n'existent pas au catalogue) |
| lest | inchangé |

**La charge approchée.** Une charge jamais faite sur cet exercice (le pas vient du matériel, pas de l'historique) est **approchée** : le plan porte `fondement.approchee` (rôle par rôle), la consigne la dit « **≈ 35 kg** », et la phrase du matériel se lit sous la ligne (« ≈ 35 kg : vise la charge la plus proche que ta machine permet — la plaque au-dessus, ou un petit poids ajouté si elle en a. Note ce que tu as mis. »). Une charge **notée**, même une fois, devient une charge **connue** : l'historique suffit, plus de « ≈ ». La case est préremplie et reste modifiable. **I61** (vérifié sur chaque plan) : une charge approchée est positive, n'est pas le palier, n'existe pas sous une salle en vigueur ; fondement, lignes marquées et clé du plan s'accordent ; la phrase du matériel existe ; les segments d'en-tête marqués sont ceux qui portent « ≈ ». *Limite connue : les propositions de la phase de réaction (`phraseReaction`) ne portent pas encore le « ≈ ».*

#### 10.2 bis — Les machines à gros cran (delta 175)

Sur une machine dont le plus petit cran est gros (9 → 11,5 kg : +28 %), le coach ne condamne pas le test : voir §9.7 bis (plancher du test, cible d'étirement bornée, puis les poids d'appoint de la machine dans Ma salle). Depuis le 02/12/2026 (Q4, I293), une personne de 65 ans et plus, en « Me ménager » ou sur une zone à ménager n'a qu'UN essai sur un gros cran de plus de 10 % : voir §9.7 bis.

### 10.3 Le progrès en pourcentage est interdit

Référentiel §1.3 : +5 kg sur un squat à 135 kg fait +3,7 %, sur un squat à 405 kg fait +1,2 %, et c'est la même quantité de tissu contractile nouveau. **Un algorithme qui progresse en pourcentage fixe sous-charge le débutant et sur-charge l'avancé.** L'incrément est toujours absolu, dérivé du pas de la salle.


### 9.45 La charge de la Décharge ne dépasse jamais le palier — décidé le 13/11/2026 (chantier « Les mots disent vrai », PR 3) (I166)

**Un seul chiffre change** : la charge. Avant, `consigneAllegee` reprenait la charge de la ligne de la consigne normale (sans ligne, celle de la ligne haute = le test), sans la comparer au palier : en état `bord` (la ligne est un cran AU-DESSUS du palier) ou en `tout_passe` d'un test Franc tenu sur une seule série, la Décharge demandait plus lourd que la dernière charge tenue (142,5 kg pour un palier de 140 ; 72,5 kg pour 70). Une décharge ne monte jamais.

- **Règle (D1)** : charge de la Décharge = `min(charge de la source ; palier)`, au sens du moteur (une aide est codée négative : −25 est plus léger que −22,5, `min` est donc uniformément « pas plus dur que le palier »). `min` et non « palier » : une ligne déjà plus légère (`zero_rep`, recul, `bord_recul`) ne remonte jamais (95 kg après un zéro à 100 reste 95). Les reps restent `max(1, vise − 2)`.
- **Les `null` ne sont jamais « falsy »** (K1, N1) : `0` est le poids du corps et « sans aide » (charge 0 + palier 10 reste 0 : jamais lesté d'office). Charge de la source **inconnue** et palier chiffré : le palier, la charge réellement tenue. Palier nul : pas de plafond (départs de routine et de lest).
- **Le palier plafonne seulement s'il est celui de la zone de la ligne** (N5, I80) : en `nouvelle_zone` (ou avec un `fondement.report`), la ligne est une charge reportée d'une autre zone, son palier est celui de l'ancienne ; aucune charge d'une autre zone n'est forcée. Les états `bord*`, `reprise_*`, `zero_rep` ont le palier de leur zone : plafonnés, jamais remontés (`Moteur.consigneAllegee`, `palierQuiPlafonne`, `chargeDeLaDecharge`).
- **« Approchée » suit la charge retenue** (B3) : un palier est une charge faite, jamais « approchée » (`estApprochee`) ; une ligne ramenée au palier perd son « ≈ » (ligne et fondement, I61) ; une ligne gardée sous le palier le garde.
- **Hors routine (D3, N9)** : le nombre de séries gardées est 60 % de celles que la consigne normale demande (`c.n`) ; sans `c.n`, 1 série et aucune base (`allegee.base = null`, rien n'est dit des séries). `allegee.routine` reste `null` (aucune clause « au lieu de ») ; `allegee.base` porte la base de comparaison. Le gris dit les séries gardées : `Décharge, semaine 4 sur 4 : 2 séries.` (B2). I19 lit `allegee.series` et vérifie `series = seriesAllegees(routine ?? base)`, plus le défaut inventé « 1 » (B1). **Conséquence de produit (N7)** : une séance libre sans routine passe de 1 série à 60 % de `c.n` pour chaque exercice qui a une consigne.
- **Les mots**. La clause de charge du « Pourquoi » (« 140 kg × 1 au lieu de 142,5 kg × 2 ») est dite si et seulement si les cibles diffèrent en reps **OU en charge** : UNE fonction, `Moteur.ciblesDifferent`, lue par le texte, par I165 et par I166 (N6) ; « Cet exercice ne change pas » n'est jamais dit quand seule la charge change. Une charge inconnue d'un côté ne se compare pas et ne s'écrit jamais « le cran au-dessus » (une décharge ne monte pas, N3) : « 125 kg × 3 au lieu de 5 reps », « 3 reps au lieu de 5 reps ». **« Avec de la marge » ne se dit que si une cible baisse** (reps ou charge, `Moteur.cibleBaisse` ; B4) : un simple au palier dit « moins de séries. » (Pourquoi), et le bandeau « Moins de séries. » quand aucun exercice allégé de la séance ne baisse une cible (`plan.allegee.marge === false`). « Rien ne monte » n'apparaît dans aucune phrase affichée (D4).
- **Zéro rep en Décharge (N4)** : `zero_rep` et `tenue_apres_zero` allégés ne lèvent plus I153 (la ligne est l'allègement de la ligne dite : au plus `vers`, 2 reps de moins), I155 (`n` est réduit par la Décharge) ni I157 (le gris est celui de la Décharge, pas la phrase du plafond).
- **I166** (`verifierDecharge`, dans `verifierPlan`, arithmétique à part, jamais relue de `consigneAllegee`) : charge de la ligne ≤ palier (sauf palier nul, nouvelle zone/report) ET ≤ charge d'avant (`allegee.avant`), au sens du moteur, `null` jamais comparé ; la clause de charge du « Pourquoi » est dite si la charge change ; « avec de la marge » (Pourquoi et bandeau) si et seulement si une cible baisse ; aucune décharge à plus de reps que la consigne normale. I165 est adapté : le nombre de séries gardées se dit hors routine (sans « au lieu de »), « ne change pas » se prouve sur la base. Garde : `tests/unit/v2-mots-decharge-palier.test.js`, mutations `tests/banc/mutations-mots-pr3.json`.
- **Limite héritée, NON corrigée ici (K4)** : le plancher de reps `max(1, vise − 2)` ne baisse rien sur un simple ; sur un double il retire une rep. Un simple ou un double au palier gardent une charge et des reps proches de la séance normale : seules les séries baissent, et le texte le dit désormais (« moins de séries. »). Une règle qui baisserait aussi la charge d'un cran sur un simple au palier dépend de la réserve réelle : renvoyée au chantier « Le coach monte et recule ».
- **Hors PR (D2)** : les paris de Décharge (tenus par construction) ne sont plus comptés dans « le coach en a tenu N sur M » : PR 3 bis, §9.46.

### 9.46 Les paris de Décharge ne comptent pas dans « le coach en a tenu N sur M » — décidé le 13/11/2026 (chantier « Les mots disent vrai », PR 3 bis)

Un pari de Décharge (`predictions.fondement.allegee === true`, module `consigne` : la charge de la ligne, `vise − 2` reps) est tenu par construction : ce n'est pas une vérification. Il est donc **exclu du compte « tenus sur vérifiés », À LA LECTURE SEULEMENT, par un seul prédicat** : `Bilan.compteLe(q)` (`q.allegee !== true`), lu par `Bilan.compterParis` (récap de fin de séance, bilan de période), par le choix du premier pari (`faits.premierPariDuCompte`, la phrase « Mon premier pari »), par les lignes du récap, par le « depuis » du bilan de période et par `bilanDuBloc` (qui coupait déjà la semaine de décharge par date). `parisDeConsigneConnus` et `parisDeConsigneDuCompte` (`app.js`) reprennent le drapeau. **`faits.parisRatesALaSuite` n'est pas touché** : un pari de Décharge raté reste un signal de forme (§9.39). Rien n'est écrit ni supprimé en base (`predictions` immuables) ; un pari écrit avant le drapeau (fondement sans `allegee`) reste compté. Si, après exclusion, aucun pari n'est vérifié (séance de Décharge seule), le bloc des paris disparaît : aucun « 0 sur 0 ». Effet connu : le « N sur M » peut baisser légèrement pour les comptes existants (mesure du 13/11/2026 sur le compte d'Aurélien : 509 sur 563 → 446 sur 500, 63 paris de Décharge tous tenus). Tests : `tests/unit/v2-paris-decharge-hors-compte.test.js`.

### 9.47 Le verbe unique de la consigne — décidé le 13/11/2026 (chantier « Les mots disent vrai », PR 4a) (I162)

**Le défaut.** Le gris, le « Pourquoi » et le constat d'une même consigne se rédigeaient chacun de leur côté ; « une rep de plus » se disait devant une ligne qui ne monte pas (rejeu sur 120 situations : 4 contradictions ; campagne de 880 séances : « rep de plus » à tort dans 21 % et 28 % des cas, gris et Pourquoi). **Aucun chiffre, aucun pari, aucun plafond ne change** : seuls les mots.

**La règle.** UN verbe par consigne, calculé UNE fois par `Moteur.verbeDeLaConsigne(c)` (garde GARDEES) sur la consigne PASSÉE EN ARGUMENT — la finale du plan —, posé sur `x.verbe` et lu par les trois champs ; `planDeSeance` re-rédige gris, Pourquoi et constat sur la consigne finale (variante « plus léger aujourd'hui » comprise). Le verbe lit la LIGNE affichée (jamais `serieAFond`), l'axe de la CHARGE d'abord (ligne ≠ palier : `monte_charge`, `recule`, `reprend`), l'axe des reps seulement à charge égale :

| verbe | ligne | phrase |
|---|---|---|
| `monte_reps` | même charge, vise > niveau | « Une rep de plus : 70 kg × 9. » (le chiffre toujours dit, jamais « plus » nu) |
| `garde_cible` | même charge, vise = niveau | « Tu restes à 70 kg × 8. » (jamais « Je garde 8 reps ») |
| `borne` | même charge, vise < niveau | « Ta zone Lourd va jusqu'à 5 reps : 160 kg × 5. » (sans verbe) |
| `garde_charge`, `recule`, `reprend`, `teste` | bord, zéro, effort visé ; baisse ; retour ; ligne haute | « Je garde 130 kg. », « Je baisse à 97,5 kg. », « On essaie 72,5 kg. » |
| `allege`, `repli`, `alleger`, `neutre` | décharge, repli, marche d'en dessous ; tout le reste | phrases d'I165, I166 ; inchangées |

**La cause « sans marge »** (la série faite à la charge de la ligne était à fond, `cranDeSerie === 'max'`, portée par `fondement.sansMarge` : `plafonnerAFond` la pose sur la ligne FINALE) ne se dit que devant un verbe qui garde (`garde_cible`, `borne`), jamais devant une ligne qui monte (elle est alors comptée, voir le sens 3), jamais pour une population protégée (`protegee`). « Sans marge » est DÉFINI une fois, au Pourquoi : « il ne t'en restait aucune ». « La dernière » seulement si le rang est la dernière série de la séance, sinon « une série sans marge ». « Échec » seulement si la marque est posée, jamais pour un protégé.

**Les personnes (D1).** « je » = le coach décide la charge (« Je garde », « Je baisse », « Je reviens ») ; « tu » = ce que fait la personne (« Tu restes à … ») ; « on » = l'essai à deux seulement (« On essaie »). « On garde » devient « Je garde » (phrase de garde, bord, effort suggéré, salle max, raisons du Pourquoi).

**Hors périmètre, exempté et listé** : « Même cible » (supprimé en PR 5a, I164, §9.48), les cartes de réaction (I115 à I122), la décharge, le repli et l'alléger (I165, I166), la semaine de mesure, le calage, la nouvelle zone, les aides et élastiques dont la charge change, les variantes de poids du corps hors calisthénie (I133, I70), la carte du lest et la suite « garde » de l'échelle. L'assistant « Demander au coach » et le verdict de fin d'exercice sont en PR 4b (§9.47 ter).

**I162** (`verifierVerbe`, `verifierPlan`) : sens 1, le verbe ↔ le chiffre, par une arithmétique indépendante de `verbeDeLaConsigne` ; sens 2, les trois champs disent le même verbe (aucun « rep de plus » devant une ligne qui garde, aucun « tu restes à » devant une ligne qui monte ou à une autre charge, aucun « je garde C kg » ≠ ligne, aucun « je baisse à » sans `recule`, aucune cause hors de sa famille ni pour un protégé) ; sens 3, `causesTues(plan)` compte les causes tues par une ligne qui monte, avec un seuil de veille (chantier « Le coach monte et recule » : une ligne qui monte après une série sans marge est un chiffre, donc une décision de PR ultérieure). Les littéraux « rep de plus » et « tu restes à » ne s'écrivent que dans la région du verbe (`v2-verbe-litteraux-4a.test.js`) ; le lexique fermé est balayé par `v2-voix.test.js` (`voix-verbes-162.json`).

### 9.47 ter Les lecteurs restants — décidé le 14/11/2026 (chantier « Les mots disent vrai », PR 4b) (I162, I163)

**La branche 68B est fusionnée.** « 70 kg × 8, 8, 8 : tenu, sans marge. » (`verdictDuJour`, avant `cibleFaite`) disparaît en tant que branche : une série à fond qui tient la cible est « Cible faite » (UN prédicat, `Moteur.cibleFaite`, I163 inchangé), avec sa cause dite à la fin de la liste des séries : « Cible faite : 70 kg × 8, 8, 8, la dernière sans marge. » (« une série sans marge » quand ce n'est pas la dernière de la séance). La cause se lit sur le verbe de la consigne d'après (`verbeDeLaConsigne(cApres).cause`, le même prédicat que le gris et le Pourquoi) : jamais devant une ligne qui monte, jamais pour une population protégée (I160, I161), seulement à la charge de la ligne ; elle est portée par `constat.cible.sansMarge` (`{ derniere }`), que I162 (sens 2, lieu « le constat ») relit : le verdict raconte la séance FAITE, sa cause est celle du jugement du moteur, pas celle du verbe de la consigne du jour, qui parle de la séance d'avant. La branche supprimée n'était atteinte par aucun test, aucune campagne ni aucun rejeu : aucun chiffre ne change.

**« La montée du coach a tenu » : la troisième personne disparaît, l'information reste.** « La montée du coach a tenu : 127,5 kg × 4, dans ta zone. Elle compte comme un test tenu. » devient « 127,5 kg × 4, dans ta zone : la montée a tenu. Elle compte comme un test tenu. » Même déclencheur (la plus haute ligne du coach ou d'élan validée à sa charge, reps dans la zone, qui contredit « Pas de palier » ou « Pas encore »), même arithmétique (I10, dont les messages internes ne changent pas).

**Le rejeu** (`rejeu.js`) imprime `x.verbe` (le verbe, les reps de plus, la cause dite ou tue) sous l'en-tête de chaque exercice : lecture seule.

**L'assistant « Demander au coach » n'est pas touché** (décision d'Aurélien, 14/11/2026) : aucun champ `verbe` n'est envoyé, l'Edge `demander-coach` et sa liste blanche (`controle.js`) restent tels quels (aucun déploiement). Les phrases que l'assistant recopie (`x.entete.jaune`, `p.etat`, `p.donc`) sont déjà écrites par `verbeDeLaConsigne` depuis la PR 4a. Les puces fixes de `assistant.js` ont été relues contre le lexique d'I162 à I167 : aucune ne contredit un verbe (« Pourquoi pas une rep de plus ? » est une question sur une alternative après une reprise plus bas, pas une affirmation ; « Pourquoi tu gardes cette charge ? », « Pourquoi tu baisses la charge ? », « Pourquoi tu tiens la charge ? » disent la charge, jamais les reps) : inchangées.

### 9.48 Les annonces disent vrai — décidé le 14/11/2026 (chantier « Les mots disent vrai », PR 5a) (I164)

**Le défaut.** Une annonce est un texte qui parle d'un état FUTUR de l'exercice. Il y en avait quatre familles, écrites à six endroits, aucune par le même appel que la consigne qu'elle promet : (1) la suite du constat de fin d'exercice (« Prochaine séance », « Même cible la prochaine fois », « Il te manque N reps pour tester X kg »), (2) les phrases de l'effort visé après la réponse (« Je garde 130 kg la prochaine fois », « la prochaine fois, on essaie 36 kg »), (3) les promesses du gris et du « Pourquoi », (4) les promesses d'un autre ordre (dates, récap). Mesuré (campagne synthétique de 880 séances, journaux du banc) : « Même cible » suivi, à la fois suivante, d'« Une rep de plus » au même chiffre (une ambiguïté de référent : « même cible » compare cible à cible, « une rep de plus » compare à ce qui a été fait) ; « Il te manque N reps pour tester X » démentie quand la personne fait exactement ces reps (la zone change au lieu du test) ; le mémo de la suite périmé par un retypage de série. **Aucun chiffre, aucun pari, aucun plafond ne change** : les mots, et ce qui se tait.

**La règle (5a).**
- **UNE source** : `Moteur.annonceDe(genre, données)` (garde GARDEES, région « L'ANNONCE » de `moteur.js`). Genre `suite` : la fin d'un exercice, lue par `constatEnDeux`. Genre `effort` : les phrases de l'effort visé (`phraseDeLaGarde`, `phraseDeLaSortie`, `phraseEffortVise`, dites `apres` — « la prochaine fois » — ou `aujourdhui`, dans le gris et le « Pourquoi »). Les littéraux « la prochaine fois », « Prochaine séance » et « il te manque » ne s'écrivent que dans cette région ; les exceptions (le gris et le « Pourquoi » de la famille 3, textes inchangés ; les libellés d'interface « PROCHAINE SÉANCE » ; le consentement des notes) sont listées avec leur raison par `v2-annonce-litteraux-5a.test.js`.
- **« Même cible » est supprimé (A1).** Quand rien n'est gagné et que la ligne d'après est celle du jour, l'annonce redit le VERBE de la consigne suivante (`verbeDeLaConsigne`, la même fonction que son en-tête : elle ne peut pas être démentie par elle) : « La prochaine fois : une rep de plus, 65 kg × 9. » / « La prochaine fois : tu restes à 157,5 kg × 4, la dernière sans marge. » / « La prochaine fois : ta cible, 160 kg × 5. » / « La prochaine fois : je garde 130 kg. ». La **cause** (A3) ne s'ajoute que pour un verbe qui GARDE ou BORNE la ligne, jamais devant « de plus ».
- **Un seul libellé, « La prochaine fois : »** (PR 5b-2, 16/11/2026, accord d'Aurélien : « Ok pour moi »). « Prochaine séance » n'existe plus dans une annonce (un exercice n'est pas dans chaque séance) ; le repli sans verbe (une ligne haute, aucune ligne seule : les lignes de la consigne suivante telles quelles) et la sortie dite (« Deux fois 30 kg × 10 au haut de ta zone. La prochaine fois : on teste 32,5 kg × 8 ») disent le même mot. I164 (`verifierAnnonce`) refuse « Prochaine séance » et « Prochaine fois » nu ; le repli (corps qui commence par un chiffre) n'a, comme avant, aucun verbe à relire. Le libellé de la CARTE D'ACCUEIL (« PROCHAINE SÉANCE », la routine qui suit, 173) n'est pas une annonce du coach : inchangé.
- **La phrase de la proposition de test ne dit plus « une semaine plus tard »** (`phraseProposeTest`) : la proposition ne porte pas la date de la phase suivante ; date ou silence (I164 sens 3), la clause se tait.
- **« Il te manque N reps pour tester X kg » (A7, B2)** n'est dite que si le moteur CONFIRME : `suiteDExercice` rejoue la condition (`testConfirme`) — la personne revient à son rythme habituel (médiane de ses derniers écarts, 1 à 14 jours, 7 sans histoire) et fait EXACTEMENT ce qui manque : **Normal**, TOUTES les séries de la consigne suivante, à sa charge, au haut de la zone (le niveau est la plus faible) ; **Franc**, UNE série au haut (son déclencheur) et, en plus, « toutes au haut » donne la même réponse (faire plus ne retire jamais le test) ; **la réserve réellement notée sur la dernière série du jour** (rpe, ressenti, « Au max ») est reportée sur la dernière série simulée, jamais une réserve favorable inventée. N = haut de la zone − niveau du jour (Franc : la meilleure série). Le test est « proposé » si `consigneDExercice` rend `test_propose` au cran annoncé. Sinon : **silence** — `constat.suite = null`, JAMAIS `suite = null` en entrée (le verdict resterait, I10 lit `suiteCharges` et `suiteEtat`). Mesuré (80 pratiquants × 12 semaines, un exercice à poulie) : 77 candidates en Normal, 18 confirmées (toutes tenues à la fois suivante) ; 60 en Franc, 30 confirmées (toutes tenues).
- **La clé du mémo de la suite** (`app.js`, `empreinteSerie`) porte `type_serie` et `hors_calcul` (`au_max_reserve` retirée le 20/11/2026, §9.30) : un retypage d'une série validée (travail → test, recul) recalcule l'annonce (une sonde de banc le prouve). Les régimes (blocs, décharge acceptée en séance, jour civil de référence) y entreront en 5b.
- **3g** : « Le test te ramènera à X kg » (reprise longue) est retiré — la fois suivante est « une rep de plus », le test vient deux séances plus tard (simulé) : une promesse non datée ne se dit pas. **3i** (« la prochaine séance dira si c'est ta zone ») : simulée, la 2e séance rend bien l'état `bord` ; notée, inchangée. **A9** : le récap dit « une charge ou des reps pour les exercices que je sais suivre » (un tapis ou un gainage chronométré ne reçoivent aucune charge).

**I164** (`verifierAnnonce`, `verifierPlan`) : sens 1, aucune annonce hors `annonceDe` (la garde de littéraux) et le lexique fermé (jamais « Même cible », « la séance d'après / suivante », « Prochaine fois » nu) ; sens 2, la ligne dite est `suiteLignes.ligne` (jamais une ligne haute), le nombre de « reps de plus » est `vise − niveau` recalculé ICI, « tu restes à » ⇔ 0, « ta cible » ⇔ < 0, « je garde C kg » à la charge de la ligne, la cause jamais devant « de plus » — **aveu** : la ligne et le niveau sortent du même objet que le texte, donc ce contrôle ne peut pas voir une dérive entre l'annonce et la fois suivante RÉELLE ; c'est la campagne (`v2-mots-campagne.test.js`) qui rejoue la séance suivante et compare, et la section de banc de la clé du mémo ; sens 4, « Il te manque N reps pour tester X kg » ⇒ `constat.testConfirme`, N et X recalculés. **Sens 3 (la date : « Ta décharge commence le D », date lue d'une fonction du moteur, horizon par l'écart habituel de l'exercice, plancher 7 jours, plafond 14) est la PR 5b**, avec la zone de la routine suivante, la pause et la reprise (exemption déclarée : la durée d'une absence ne se dit jamais), la semaine de mesure et le bloc.

**Hors périmètre (5b)** : (décharge / test / bloc à venir, date-ou-silence et horizon : traités par le §9.50, PR 5b-1) zone de la routine suivante, pause et reprise, (le libellé « La prochaine fois : » partout et « une semaine plus tard » de `phraseProposeTest` : faits en 5b-2, §9.48), les options de la routine suivante pour la suite, le jour civil de référence (`jourCivil` lit l'heure locale de l'appareil). **Hors catalogue** : les promesses du gris et du « Pourquoi » (famille 3, textes inchangés), les projections d'objectif (§9.25), le jeu.

### 9.48 bis La suite lit aujourd'hui — décidé le 14/11/2026 (chantier « Les mots disent vrai », PR 5a-bis) (I167)

**Le défaut** (diagnostic « live contre rechargé », 14/11/2026). En séance, `app.js suiteDe` donnait au moteur la séance du jour SANS `routine_id`. La zone d'une séance passée se lit par sa routine (`zonesDeLaSeanceDePlan`, rang 1), sinon par la médiane de ses reps : 5, 5, 5, 5 sous une routine qui fixe Hypertrophie (8-10) tombait dans Lourd (3-5), le jour sortait de la sous-histoire de la zone du plan, et la suite (`suiteDExercice`) redonnait la consigne d'HIER : « La prochaine fois : une rep de plus, 90 kg × 5 » après 90 × 5, 5, 5, 5 (la vraie suite, rejouée avec aujourd'hui dans l'histoire : **90 kg × 6**). Né de 193-3 (31/10/2026), révélé et rhabillé par la 5a (le verbe est devenu fidèle à la mauvaise consigne) ; I162 et I164 sens 2 ne le voyaient pas (aveu écrit en §9.48 : la ligne, le niveau et le texte sortent du même objet).

**Les règles.**
- **Le groupe du jour a une seule fabrique** : `faits.groupeDuJour(seance, series)` (`faits.js`) rend `{ seance: { debut, routine_id }, series }` ; `suiteDe` l'appelle, et les campagnes aussi (« la campagne appelle la fabrique de l'app, elle ne la recopie pas »). **Pas de `neutre`** : « J'ai mal » est lu sur les séries (`sets.douleur`, `seanceDouloureuse`) et `contratDe` en fait la séance neutre ; aucun champ de groupe, passé ou du jour, ne le porte.
- **Quand le test n'est pas confirmé, la ligne vraie, jamais le silence** (arbitrage d'Aurélien-délégué, 14/11/2026) : la branche « Il te manque N reps pour tester X » de `annonceDe('suite')` retombe, si `testConfirme` n'est pas vrai, sur « La prochaine fois : <verbe de la consigne suivante>, <ligne> » (`verbeDeLaSuite`, le même appel que l'en-tête de la 4a) ; sans ligne seule à dire, « Prochaine séance : … ». I164 sens 2 la relit à l'identique ; sens 4 reste (« Il te manque » ⇒ confirmée). Jeu de 120 situations réelles (rejeu du 14/11) : annonces tues **39 / 120 (32,5 %) → 4 / 120 (3,3 %)** ; les 4 restantes sont des consignes d'après en silence (§9.14), pas des tests non confirmés. Campagne de 880 séances-exercices : 0 silence en Normal comme en Franc.

**I167** (`verifierSuiteAujourdhui`, `verifierPlan`) : **quand une charge est répétée aujourd'hui** (au moins deux séries de travail faites à la même charge, §7.6 — `constat.chargeRepetee`), la consigne dont l'annonce est écrite est celle d'APRÈS la séance du jour : `constat.suiteDate` (le jour civil de `suite.consigne.fondement.date`) est `constat.jourDuConstat` (le jour civil de la séance). Une date ANTÉRIEURE est une erreur ; une date inconnue n'est pas jugée ; sans charge répétée (séance neutre, §7.6), la suite d'une séance d'avant reste légitime. Mutation témoin : retirer `routine_id` de la fabrique fait échouer la section de banc `5a-bis` (90 × 5 × 4, dernière « Au max » réserve 0, routine en Hypertrophie : « La prochaine fois : une rep de plus, 90 kg × 6. »).

**Hors périmètre (traité par le §9.49, F2)** : après un rechargement de la page en séance, `chargerRoutines()` n'est pas appelé, `routines` est vide, `zonesDeRoutine = {}` et la suite redit « Prochaine séance : 80 kg × 8 » ; la reprise de séance (et le mode avion) devra charger les routines, avec un filet de silence. Le libellé « La prochaine fois » partout et la puce de zone après rechargement restent à la 5b / à F2.

### 9.49 La reprise d'une séance relit les routines — décidé le 14/11/2026 (chantier « Les mots disent vrai », F2) (I168)

**Le défaut** (diagnostic F2, contre-vérifié à froid). Après un rechargement de `/saisie` avec une séance en cours, le premier rendu part AVANT l'arrivée des routines : `zonesDeRoutine = {}`, aucune séance passée n'est « dans la zone » du plan, et la suite redit « Prochaine séance : 80 kg × 8 » au lieu de « La prochaine fois : une rep de plus, 90 kg × 6 ». Quatre causes : (a) le premier rendu précède les routines ; (b) les re-rendus de `chargerSiBesoin` et `afficherSaisie` ne jouent que si `vues.saisie` est visible, alors que la vue visible est la séance ; (c) le mémo du plan (`planActuel`) n'a aucune clé sur les routines ; (d) `consigneDe` FIGE la consigne (et l'écrit sur le disque) avec `routines = []` quand aucun brouillon `consignes` n'existe (séance ouverte sur un autre appareil). Hors ligne, les routines ne se chargent jamais.

**Les règles.**
- **Prêtes** : `routinesPretes()` (`app.js`) = `etatRoutines.code === 'ok'` OU des routines gardées en mémoire d'une lecture réussie (un échec tardif ne les vide pas : le geste « dans la routine » continue de passer par la file). Une seule fonction, lue partout ; l'entrée du plan est `entrees.routinesPretes`, ABSENTE = prêtes (les campagnes, le rejeu et les tests de plan n'ont pas d'app).
- **Tant qu'elles ne le sont pas, le coach se tait sur ce qu'elles décident** : la consigne d'un exercice à zone de plan n'est ni calculée-figée ni écrite sur le disque (`consigneDe` rend `null`, rien en cache) ; sa suite est nulle (`suiteDe`) ; l'exercice FINI n'affiche ni constat ni l'en-tête de la consigne d'avant (`x.suiteMuette`, lu par `libellesDe`) — le verdict du jour naît de la même consigne suivante : il se tait avec la suite, il ne se recompose pas ; la carte « Dernière série au max ? » (« dans ma routine ») ne se propose pas.
- **Un seul point de re-rendu** : le succès de `chargerRoutines`, quel que soit le chargeur, si les routines n'étaient pas prêtes. Jamais pendant la frappe dans un champ du journal (le redessin attend le `focusout`), ni sous une feuille (sa fermeture redessine), ni pendant « Il t'en restait combien ? ». Le re-rendu n'écrit rien (ni `apresGeste`, ni `redessinerSiSaisieFinie`). Le mémo du plan a pour clés `generationRoutines` et l'état « prêtes ».
- **Retentative** : à l'ouverture de la séance (au plus toutes les 20 s) et au retour du réseau (`online`), si la dernière lecture a échoué sans routine en mémoire.
- **Jamais « La routine change » sans qu'elle change** : routine illisible ou ligne introuvable, « Changer la zone de cette routine » est grisé avec sa raison (« Je ne vois pas ta routine pour l'instant… Juste pour aujourd'hui reste possible. ») et `poserZoneDePlanDe` refuse sans écrire ; la carte « Oui, dans ma routine » refuse de même ; le remplacement au plafond lit d'abord les routines. Justifié sans changement : la question de fin de séance « mettre à jour ta routine ? » (`Seance.ecartsRoutine(seance, null)` rend « vide » : elle se tait, sans rien dire de faux) et `unExerciceALElastique` (lit aussi la séance et le catalogue).

**I168** (`verifierRoutinesPretes`, `verifierPlan`) : `entrees.routinesPretes === false` (INDÉFINI ne déclenche rien ; « routines en mémoire mais état en échec » est prêt) ET une zone de plan posée sur l'exercice ⇒ `entrees.suites[slug]` nulle et aucun `x.constat` ; et la carte « Au max » n'est pas proposée sur une séance de routine. La consigne non figée est tenue à la source (`consigneDe`, banc `f2` avec le brouillon `consignes` effacé). La garde de développement ne tourne qu'en `localhost`, aperçus `*.pages.dev` ou `?garde=1` : en production la tenue repose sur le code, pas sur l'invariant.

**Hors ligne, ce qui reste dit** : la séance se joue (les lignes, les charges du plan, les paris des séries), mais les exercices à zone de plan finis ne disent ni verdict ni suite jusqu'au retour des routines.

## 10 bis. Le matériel de la salle — décidé le 15/10/2026 (prompt 108) — **REMPLACÉ le 24/10/2026 (163) pour les barres fixes et les haltères**

> **24/10/2026, décision d'Aurélien : « Ma salle » ne garde que les élastiques (§10 ter).** Les barres fixes, les haltères et la bascule « barre chargée » sont retirés : `salleDeLExercice` ne répond que pour les élastiques, `barre_charge_fixe` n'a plus d'effet, aucune migration (les colonnes restent, ignorées). L'état `salle_max`, I48 et `salleMax` restent pour les bouts de liste d'élastiques. L'ancienne « Ma salle » du compte A n'est pas convertie. Ce qui suit décrit l'ancien mécanisme : **remplacé**, conservé pour l'historique des décisions.


Maquette validée par Aurélien le 15/10/2026 : `v2-atelier/maquettes/maquette-salle-objectif-v1.html`, écrans 1 et 2.

**Les décisions, mot pour mot :**

- Seulement pour qui le déclare ; non renseigné, rien ne change (on suppose qu'on peut ajouter des disques).
- Profil → « Ma salle », une fois : barres fixes EZ et droites (poids cochés, ex. 10, 15, 20, 25, 30 kg), haltères (jusqu'à X kg, de Y en Y). Les machines : pas pour l'instant.
- Le coach ne propose jamais une charge que la salle n'a pas, pour les exercices à barre fixe (barre EZ, barre droite légère : utilise la donnée du catalogue qui dit le matériel, et dis laquelle ; une barre olympique chargée de disques n'est pas concernée) et aux haltères : ses propositions sont arrondies aux charges déclarées (même logique que le repli sur les machines du §10.2).
- *Décidé le 16/10/2026 (Claude.ai, délégué par Aurélien ; remplace « Quand le programme demande plus que la salle n'a : le coach fait progresser en reps à la charge maximale, puis en séries ») :* « Quand la charge demandée dépasse la plus lourde de la salle, le coach garde la plus lourde et progresse en reps, jusqu'au haut de la fourchette de la zone ; sur un exercice d'isolation (non polyarticulaire), la fourchette s'étend jusqu'à 15 reps — à cette distance de l'échec, le muscle progresse aussi bien (Schoenfeld et al. 2017, 2021). La zone est gelée au moment où l'exercice atteint la plus lourde de la salle, comme pendant un étirement (§9.7) : les reps prescrites au-delà ne la font pas glisser. Au plafond, le coach maintient : la phrase le dit comme un fait (« 30 kg × 15, la plus lourde de ta salle. »). ~~Tant que l'exercice est à la plus lourde de sa salle, l'escalier ne propose rien sur cet exercice — ni changement de schéma, ni série de plus, ni repli — et ne pose aucun pari ; le compteur continue, sa phrase reste un fait.~~ *(Remplacée le 16/10/2026, 113 : voir la décision suivante.)* Si la personne déclare une barre plus lourde, ou si la charge demandée redescend sous la plus lourde, tout reprend normalement. »
- *Décidé le 16/10/2026 :* « Le gel tombe dès qu'une charge plus lourde est déclarée : la zone suit de nouveau l'habitude, et la charge plus lourde sera testée au haut de la zone en vigueur ; la personne peut corriger la zone si elle veut tester plus tôt. »
- *Décidé par Aurélien le 16/10/2026 (prompt 113 ; « c'est le coach qui décide du programme, donc c'est aussi à lui de suggérer une série de plus ou de moins, toutes les modifs possibles » ; remplace « Tant que l'exercice est à la plus lourde de sa salle, l'escalier ne propose rien sur cet exercice … » et révise I47) :* « Au plafond de la salle (la plus lourde de la salle, au haut de la fourchette), l'escalier propose, une marche par déclenchement, dans cet ordre :
  1. La série de plus (§14.7), dans la limite de la règle de volume du §14.6.
  2. La dégressive (§14.8), aux conditions du §14.8.
  3. Un autre exercice de la même famille, qui permet de charger plus dans la salle déclarée (par exemple « Curl aux haltères : ta salle va jusqu'à 2 × 40 kg. »). Accepté, il remplace l'exercice dans la routine de la personne ; refusé, rien ne change.
  4. Au-delà, le coach maintient, et la phrase reste un fait.

  Le changement de schéma et le repli ne sont jamais proposés au plafond : c'est la salle qui bloque, pas la personne. Une marche sans objet (pas de place de volume, dégressive hors conditions, aucun frère plus chargeable) est sautée. ~~La série de moins garde ses règles, plafond ou non.~~ *(Retiré le 16/10/2026, audit du 16/10, 01 #9 : la phrase renvoyait à une règle qui n'existe ni en spec ni en code — la « série de moins » n'apparaît qu'en mesure, au tableau du §14. « Suggérer une série … de moins » (la décision du 113) reste à écrire : noté pour plus tard.)*
  Le pari, pour la série de plus et la dégressive au plafond : « tu tiens le plafond (la plus lourde × le haut de la fourchette) sur toutes les séries de travail, la nouvelle comprise, avant le prochain déclenchement » (1 ou 0), dans le module escalier, avec `fondement.origine = 'salle_max'`. Pour l'exercice de remplacement : aucun pari d'escalier ; l'exercice nouveau a ses paris ordinaires. Un refus s'écrit comme les autres refus de l'escalier (§14). »

  La carte : la même que la série de plus ou la dégressive, avec cette première phrase au plafond : « 30 kg × 15 depuis 4 séances, et ta salle n'a pas plus lourd. » suivie de la question de la marche (« Une série de plus ? », « Une dégressive après ta dernière série ? », « Passer au curl aux haltères ? »). Boutons du remplacement : « Changer d'exercice » / « Non merci ».
- La dégressive à barre fixe : « Prends la barre de 20 kg. » au lieu de « Enlève … de chaque côté ».
- Cas réel d'une salle de grande enseigne : curl EZ, barres de 10 à 30 kg de 5 en 5 ; au-dessus de 30 impossible.
- *Demandé par Aurélien le 16/10/2026 (prompt 123, audit du 16/10, 03 #7), mot pour mot :* « Ok ma salle, par contre pour les petites haltères de 1 à 10 c'est de 1 en 1 » — sa salle : haltères de 1 en 1 jusqu'à 10 kg, puis de 2 en 2 jusqu'à 40 kg. **Les haltères se déclarent par tranches** (1 à 3) : « jusqu'à X kg, de Y en Y », puis « jusqu'à X' kg, de Y' en Y' ». Une tranche donne les multiples de son pas, de la fin de la précédente (exclue ; 0 pour la première) à son « jusqu'à » (inclus) : sur le compte A 1, 2 … 10, puis 12, 14 … 40 — **11 kg n'existe pas : 10 ou 12**.

**Ce que le code en a fait (108).**

- **La donnée du catalogue** : `exercises.equipement`. `haltere` → les haltères déclarés ; `barre` → une barre fixe **seulement si le catalogue le dit** (`exercises.barre_charge_fixe`, v2_099, décidé le 21/10/2026 — audit du 16/10, 03 #14 : un rowing, une fente, un hip thrust ou un good morning à la barre se font avec une barre qu'on charge, et l'app les arrondissait aux barres fixes déclarées). Les 21 exercices à barre à charge fixe : les curls à la barre (droite et EZ), les poignets, la barre au front et l'extension à la barre EZ, l'élévation frontale, le rowing debout, le pull-over. Tous les autres exercices à la barre : une barre qu'on charge, la salle n'en dit rien. **Une fiche sans la colonne** (cache d'avant v2_099, faux serveur) garde l'ancienne règle : une barre fixe sauf la barre lourde (`estBarreLourde`). `equipement` ne distingue pas l'EZ de la droite : **le nom au catalogue** le fait (« Curl Biceps (Barre EZ) ») ; sinon, la barre droite. **Garde** : à la barre, un palier au-delà de la plus lourde barre fixe déclarée ne peut venir que d'une barre qu'on charge — la salle n'en dit rien et rien ne change (un rowing à 80 kg ne se plafonne pas à la barre droite de 30).
- *Delta 16/11/2026 : à un bras (`Modele.unSeulHaltere`), les charges proposables sont les haltères du râtelier tels quels, 1 × l'haltère, jamais doublés ; voir §10.1. Ma salle ne lit plus les haltères depuis 163.*
- **Les haltères se déclarent par haltère** (« jusqu'à 40 kg, de 2 en 2 », comme une salle les range ; par tranches depuis 123, plus bas) et les séries les notent **pour la paire** (§10.1) : les charges proposables sont 2 × 2, 2 × 4… 2 × 40 kg.
- **Le cran** (§10.2) : la salle déclarée décide seule — la charge déclarée juste au-dessus (au-dessous pour la reprise longue). Elle passe avant les quatre rangs du §10.2 : une salle déclarée n'a pas de « cran au-dessus » sans chiffre.
- **Les propositions arrondies** : toute charge que le coach pose et que la salle ne fait pas (une charge d'une autre salle, une estimation de nouvelle zone, un report « plus léger ») s'arrondit à la charge déclarée **juste en dessous** (sous la plus légère : la plus légère). Un repli d'escalier (§14.2) à une charge que la salle ne fait pas est **sauté** (se taire, comme un repli sans palier). Une reprise longue sans charge plus légère dans la salle garde la charge de travail.
- **À la charge la plus lourde de la salle**, là où le coach testerait le cran au-dessus (ou monterait la charge, sous 3 reps) : l'état **`salle_max`** — la ligne à cette charge, **une rep de plus que la dernière fois, jusqu'au plafond** (`plafondALaSalle`) : le haut de la zone ; **15 sur une isolation** (moins de 3 muscles au catalogue, la définition `estPolyarticulaire` ; la salle de l'exercice porte alors `isolation: true` ; *précisé le 16/10/2026, audit du 16/10, 01 #15* : au moins un muscle — un exercice sans muscle connu n'est ni une isolation ni un polyarticulaire, `estIsolation`, la même définition que la dégressive) dont la zone s'arrête plus bas ; sans zone (règle de bord), 15 sur une isolation et **pas de plafond** sur un polyarticulaire (une rep de plus, validé le 16/10/2026). Sans ligne haute. Phrase grise : « 30 kg, la plus lourde de ta salle : on monte en reps. » ; feuille « Pourquoi » : « Ta salle n'a pas plus lourd que 30 kg : je ne te propose jamais une charge qu'elle n'a pas. Tu gagnes des reps, une de plus que la dernière fois. » **Au plafond** (le niveau validé de la dernière séance l'atteint ; fondement `salle.plafond`, `salle.maintien`) : la ligne au plafond, « 30 kg × 15, la plus lourde de ta salle. » ; feuille « Pourquoi » : « … Tu es au haut de ta fourchette : on garde la charge. » En séance, **la réaction se tait** (§9.14 : pas de proposition au-delà de la salle, ni « le cran au-dessus » sans chiffre).
- **Le gel de la zone** (`gelALaSalle`) : les dernières séances à la plus lourde de la salle, sans interruption ; la zone est celle de l'habitude lue juste après **la première** d'entre elles (son couple, ses 8 séances d'alors). Le gel le plus ancien l'emporte sur celui d'un étirement ; une zone choisie l'emporte sur les deux. Les rejeux (zone d'une séance passée, compteur, report de §9.10) reçoivent la même salle : la zone d'une séance passée à la plus lourde est la zone gelée, sans quoi le report verrait une « nouvelle zone » que le gel empêche. Sans gel (une barre plus lourde déclarée, une charge demandée plus basse), la zone suit l'habitude.
- ~~**L'escalier se tait** (`aLaPlusLourdeDeLaSalle` : la salle en vigueur, le palier et la charge demandée à la plus lourde) : aucune marche du blocage isolé (ni schéma, ni série de plus, ni repli, ni la phrase de sèche), aucune série de plus active, aucun pari. L'exercice **ne déclenche pas la semaine allégée** (son pari le nommerait), mais **son compteur compte pour les autres** — un fait (validé le 16/10/2026). La phrase du compteur reste dans l'en-tête.~~ *Remplacé le 16/10/2026 (113) : « Ce que le code en a fait (113) », plus bas.*
- **Les chauffes** (§9.15.1, §9.15.5) : la charge déclarée la plus proche de la marche, sous la référence ; la « barre vide » est la barre fixe la plus légère ; aucune charge sous la référence : la ligne reste vide, « Trop léger pour une chauffe de plus. ».
- **La dégressive** (§9.15.3) : la même baisse, −22,5 %, à la charge **la plus proche que la salle fait** (245 ; avant : le cran inférieur) — curl EZ à 30 kg : la barre de 25 kg (cible 23,25). À la barre fixe : « Prends la barre de 25 kg. Sans repos, jusqu'au bout. Vise 5 à 7. » (« N en réserve » quand le §9.15.3 delta du 02/12/2026 en demande une) Aux haltères, la phrase hors barre (« Dégressive : 28 kg, sans repos… »). Rien sous la cible : « Trop léger pour une dégressive. » et ses deux gestes.
- **Invariant I46** : pour un exercice dont la salle déclarée est en vigueur, aucune charge que le coach propose n'en sort — la ligne et la ligne haute de la consigne, une proposition de la réaction, le fantôme d'une ligne qu'il couvre, d'une chauffe ou d'une dégressive qu'il remplit ; jamais un test ni une proposition sans chiffre.
- **Invariant I47** (16/10/2026, **révisé le 16/10/2026, 113**) : ~~pour un exercice à la plus lourde de sa salle, aucune marche d'escalier, aucune ligne en plus (série de plus), aucune consigne de repli, et la carte de semaine allégée ne le prend pas pour déclencheur.~~ Pour un exercice **au plafond de sa salle** (la plus lourde, au haut de la fourchette) : seulement les marches 1 à 3 de la décision du 16/10/2026 (série de plus, dégressive, un frère plus chargeable), jamais le changement de schéma ni le repli (ni la phrase de sèche, ni le silence de l'escalier ordinaire) ; aucune consigne de repli ; la carte de semaine allégée ne le prend pas pour déclencheur ; une carte proposée est la première marche, après la dernière proposée, qui a un objet (les marches entre les deux sont sans objet), jamais une marche déjà proposée ; un remplacement va vers un exercice plus chargeable que le plafond. **Exception (D11, décision d'Aurélien du 16/10/2026, audit du 16/10)** : « « Plus léger » (après une douleur) passe avant la règle « pas de repli au plafond de la salle » ; I47 l'exempte. » La consigne de repli que pose « Plus léger, plus de reps » (§9.20 : le repli figé au choix, `seance.reprises[slug]`, à la charge de son repli — I35) est une décision de la personne, pas une marche de l'escalier : I47 ne la juge pas. Le reste d'I47 s'applique (les marches, la semaine allégée).
- **En base** : `profiles.ma_salle` (jsonb, `v2_088`), `NULL` = non renseignée. Tant que la migration n'est pas lancée, la colonne est **facultative** : la base la refuse, elle quitte la lecture et l'écriture pour la session, et le profil se lit et s'écrit normalement.

**Ce que le code en a fait (123, 16/10/2026, audit du 16/10, 03 #7).** *Précisions d'implémentation (Claude Code, à relire par Claude.ai).*

- **Les charges** (`THProfil.salleDeLExercice`, `chargesDesTranches`) : toutes tranches confondues, par haltère, puis en paire (§10.1) — sur le compte A 2, 4 … 20, puis 24, 28 … 80. Le moteur ne change pas : il reçoit la liste (`salle.charges`), et tout ce qui la lit lit les tranches — l'arrondi au cran inférieur (2 × 11 d'une autre salle → 2 × 10), le cran au-dessus (après 2 × 10, 2 × 12 ; sous 10 kg, de 1 en 1 : après 2 × 7, 2 × 8), le plafond (**le plus lourd de la dernière tranche**, 2 × 40), I46, I47, le remplaçant plus chargeable, et l'objectif (règle du 122 : « Ta salle va jusqu'à 2 × 40 kg en haltères. » ; 2 × 11 n'est pas refusé, il s'atteint à 2 × 12).
- **La dégressive aux haltères** : la règle écrite (§9.15.3, ci-dessus « La dégressive ») ne change pas — −22,5 %, au cran inférieur **que la salle fait**, toutes tranches confondues. 2 × 24 = 48 → 37,2 → **2 × 18** (36 kg, −25 %) ; 2 × 20 (−17 %) est au-dessus de la cible. *Tranché le 05/11/2026 (245, C2) : le cran le plus proche dans la fenêtre — 2 × 10 → 2 × 8.* *(Noté le 16/10/2026)* : sous 10 kg, le cran inférieur peut tomber plus loin que la fenêtre de 20 à 25 % alors qu'un haltère y tombe juste au-dessus de la cible — 2 × 10 → 15,5 → 2 × 7 (−30 %) quand 2 × 8 serait à −20 % ; la barre, elle, prend le disque le plus proche de −22,5 % dans sa fenêtre (§9.15.3, 15/10/2026).
- **Deux formes écrites** (`v2_095`) : une tranche → l'ancienne `{ max, pas }` (acceptée par `v2_088` comme par `v2_095`, lue par toutes les apps en circulation) ; deux ou trois → la liste `[{ jusqua, pas }, …]`. L'ancienne forme est lue comme une tranche unique, jamais réécrite sans geste. **Avant `v2_095`**, une salle à deux tranches est refusée par la base (23514) : la colonne sort de l'envoi, la salle d'avant est gardée et le Profil le dit (« Pas enregistré : Ma salle. », le mécanisme du prompt 116) — aucune tranche « équivalente » n'est écrite à la place de celle déclarée. Bornes (doublées dans `THProfil.salleValide`) : « jusqu'à » de 1 à 100 kg, pas de 0,5 à 10 kg, au demi-kilo ; des « jusqu'à » croissants ; chaque pas au plus la longueur de sa tranche (il y a toujours une charge dedans — `pas ≤ max` d'avant).

**« Puis en séries » — retiré le 16/10/2026 (Claude.ai, délégué par Aurélien).** Arrêté et rapporté le 16/10/2026 : la série de plus du §14.7 n'arrive que par l'escalier (compteur, pari « débloqué avant le prochain déclenchement », I23 : jamais en zone force). À la plus lourde de la salle, il n'y a plus de pari tenable, et la routine décide de la structure : la personne peut ajouter une série elle-même. *(Le même jour, la décision de 113 rend la série de plus au coach, au plafond, avec un pari tenable : « tu tiens le plafond ».)*

**Ce que le code en a fait (113).** *Précisions d'implémentation (Claude Code, à relire par Claude.ai).*

- **« Au plafond »** : à la plus lourde de la salle (`aLaPlusLourdeDeLaSalle`) **et** le maintien (`fondement.salle.maintien` : le niveau validé de la dernière séance au plafond des reps) — `auPlafondDeLaSalle`, une définition que le plan, I47 et l'observation lisent. **À la plus lourde sous le plafond** (30 kg × 12, on monte en reps), la décision ne parle pas ; la phrase qui y taisait l'escalier est remplacée, et sa raison (« c'est la salle qui bloque, pas la personne ») ne vaut qu'au plafond : là, la personne peut encore gagner des reps — **l'escalier ordinaire** (§14.5 : série de plus, dégressive, repli à une charge que la salle fait, schéma en zone force) et la semaine allégée comme ailleurs. *Lecture à confirmer.*
- **Une marche par déclenchement, dans l'ordre** (`marcheAuPlafond`) : à un déclenchement (compteur 4, 8, 12…), la première marche **après la dernière proposée** depuis le dernier progrès (acceptée ou refusée, son pari existe) qui a un objet ; une marche sautée ne revient pas (une série de plus sans place au 1er déclenchement n'est plus proposée au 2e, même si la place revient). Déjà proposée au même déclenchement (cette séance, ou une autre au même compteur) : elle reste, avec sa réponse, sans carte. Aucune : le maintien. Entre deux déclenchements : rien.
- **Les objets.** La série de plus : la place du §14.6 sur chaque muscle primaire, hors sèche, hors zone force (§14.7, I23). La dégressive : `degressivePossible` (§14.8 : isolation, sans ligne dégressive dans la routine, hors sèche, zone force, décharge, Entretenir, débutant). Le remplacement : un frère plus chargeable.
- **« La même famille »** se lit comme **les frères** (`Modele.freresDe`, même `mouvement`) : §13.6 bis réserve la famille (`schema_mouvement`) à la feuille « Remplacer » et dit que l'escalier lit les frères, eux seuls. Dans l'ordre de « Remplacer » (`Seance.freresProposes` : le déjà fait d'abord, le plus récent d'abord) ; ni écarté, ni hors du matériel du profil, ni déjà dans la séance ; le premier **plus chargeable** (`remplacantAuPlafond`).
- **« Plus chargeable dans la salle déclarée »** (`plusChargeableALaSalle`) : un frère qui se charge (mesure charge et reps) et dont la salle (`Profil.salleDeLExercice`, la même lecture que pour l'exercice) — déclarée — va au-delà de la plus lourde d'aujourd'hui, dans l'unité des séries (la paire pour des haltères, §10.1 : 2 × 40 = 80 kg contre 30 kg). **Sans salle pour lui** (une machine, une poulie, une barre qu'on charge, un matériel non déclaré) : non plafonné, donc plus chargeable. Au curl EZ d'Aurélien : la barre droite de 30 ne l'est pas, les haltères jusqu'à 2 × 40 le sont.
- **La carte** : « 30 kg × 15 depuis 4 séances, et ta salle n'a pas plus lourd. » puis la question ; le détail de la série de plus et de la dégressive inchangé. Le remplacement : « … Passer à Curl Biceps (Haltère) ? » — **le nom du catalogue, sans article** (le catalogue ne dit pas le genre : « au », « à la », « à l' ») ; détail « Curl Biceps (Haltère) : ta salle va jusqu'à 2 × 40 kg. », ou, sans salle pour lui, « … : aucune limite déclarée dans ta salle. » ; « Changer d'exercice » / « Non merci ».
- **« Changer d'exercice »** : le frère prend la place dans **la routine de la séance**, par le geste de « Remplacer » de l'éditeur (`Routines.exerciceRemplace` : même rang, même superset, mêmes séries et repos, sans charge de départ ; **la note part**, comme dans la séance), écrite par la file (`poserRoutineVoulue`, le chemin de « Le coach relit ta semaine ») ; puis dans la séance ouverte (le geste de « Machine prise »), rattaché à sa nouvelle ligne : la question de fin de séance ne voit pas d'écart. **Une séance libre** (sans routine) : la séance seule. **Aucun pari** à l'acceptation ; **le refus** s'écrit comme les autres (`marche : remplacement`, `reponse : refusee`, `vers`, `origine : salle_max`). *Limite* : une acceptation sans pari n'a pas de mémoire — si l'ancien exercice revient (une autre routine, une séance libre), la marche peut revenir au déclenchement suivant.
- **Le pari** de la série de plus et de la dégressive au plafond : `module = 'escalier'`, la marche, `reponse`, `origine : salle_max`, `plafond : { charge, reps }`, `n_routine` (les séries de la routine). **Son observation** (`observationPlafond`, sur les faits `faits.seancesDeLExercice` et les compteurs figés des paris) : à partir de la séance du pari, dans l'ordre, **0** à la séance dont le compteur à l'ouverture atteint le prochain déclenchement ; **1** à la première séance qui tient le plafond — toutes ses séries de travail à la plus lourde (ou au-delà) et au plafond des reps (ou au-delà), au moins *n* + 1 pour la série de plus (« la nouvelle comprise »), *n* pour la dégressive (une dégressive n'est pas une série de travail ; « la nouvelle comprise » ne peut viser que la série de plus). Refusé, jamais observé.
- **Acceptées, elles durent comme ailleurs** : la série de plus (§14.7) et la dégressive (§14.8) reviennent à chaque séance de l'exercice jusqu'à son prochain progrès.
- **La semaine allégée** : au plafond, l'exercice ne la déclenche pas (son pari « le déclencheur progresse » parierait sur ce que la salle empêche) ; son compteur compte pour les autres.
- **I48** (§14.8) : au plafond, la dégressive suit l'ordre du plafond (dès le 1er déclenchement si la série de plus est sans objet) — « au 2e déclenchement, après une série de plus » ne s'y vérifie pas ; I47 vérifie l'ordre.
- **Démonstration** (prévisualisation, jamais en production) : `?escalier=plafond` — le premier exercice d'isolation chargé de la séance est mis, dans les entrées du plan seulement, au plafond d'une salle inventée (une barre EZ à sa charge de travail, 15 reps), ses muscles avec de la place ; son compteur avance d'un déclenchement à chaque réponse : la série de plus, la dégressive, un frère plus chargeable (« Changer d'exercice » remplace dans la séance seule), puis le maintien. Aucun pari ne s'écrit.

- **Une barre qu'on charge (24/10/2026, décision d'Aurélien, prompt 159)** : Ma salle porte deux booléens, `barre_ez_chargee` et `barre_droite_chargee` (absents = non). Pour un exercice à barre fixe (`barre_charge_fixe === true`) dont le type a la bascule, la salle de l'exercice est **les barres fixes déclarées, puis, au-delà de la plus lourde, des crans de 2,5 kg jusqu'à 100 kg** (30 → 32,5, 35…). Sans barre fixe déclarée de ce type, la bascule seule donne `null` (la salle n'en dit rien). Rien d'autre ne change. Conséquence : à 30 kg au haut de la zone, le coach teste 32,5 kg au lieu de l'état `salle_max` ; `salleEnVigueur` et `salle_max` lisent cette liste, sans autre code.

> **26/10/2026, décision d'Aurélien (175) — « à la plus lourde de la salle » : TOUS LES LEVIERS D'UN COUP, dès la première séance.** *(Après délibération avec Gemini ; le plafond de la salle n'est pas un mur, c'est un point où il reste plusieurs façons de continuer.)* **Avant (113)** : au plafond, l'escalier proposait ses marches une par déclenchement — série de plus, dégressive, puis un frère plus chargeable (le remplacement, troisième marche, au 3e déclenchement, après douze séances). **Maintenant** : la **première séance où le plafond est atteint**, sans attendre un déclenchement, **une seule carte** — « 30 kg × 15, la plus lourde de ta salle. Pour continuer à monter : » — avec les leviers qui ont un objet, **dans cet ordre** :
>
> 1. **un frère plus chargeable** (le remplaçant d'avant, `remplacantAuPlafond`, la même fonction) — « Curl Biceps (Haltère) » ; son détail dit la limite de la salle déclarée ;
> 2. **« Tempo lent : 3 s en descente »** — même charge, même zone ; la consigne le dit jusqu'au prochain progrès (« 3 s en descente, jusqu'à ton prochain progrès ») ; il ne revient pas dans les leviers tant qu'il est en cours ;
> 3. **« Viser [haut + 3] reps à [charge] »** — **au plus 30** (le plafond des reps au poids du corps) ; **au plus 8 quand le haut est ≤ 5** (la force : on ne pousse pas des triples vers dix reps). L'allongement passe par `plafondALaSalle` (`salle.visee`, la seule définition du plafond) : la visée acceptée vaut pour CETTE plus lourde (`avecRallonge`) ; la consigne figée au maintien se recalcule une fois (`rallongeChangeLePlafond`) ; le plafond devient la visée, la ligne monte d'une rep de plus ; atteint, la carte revient avec une nouvelle visée (30 au plus) ;
> 4. **« Ajouter une charge dans Ma salle »** — ouvre Ma salle (la feuille des élastiques) ; toujours le dernier.
>
> **« Garder » est un refus, gardé et relu** : la phrase de maintien reste (« 30 kg × 15, la plus lourde de ta salle. »), la page de l'exercice garde les leviers (« Pour continuer à monter », `leviersGardes`) ; ensuite **la série de plus et la dégressive continuent** aux déclenchements (§14.7, §14.8), **le remplacement n'est pas reproposé** (ce n'est plus une marche : `MARCHES_PLAFOND = [leviers, serie_de_plus, degressive]`). **Une réponse par carte, gardée** : tant qu'aucun progrès n'a rouvert un plateau, la carte des leviers ne revient pas (`marcheProposee`, la même règle que les autres marches). Le pari d'une réponse (`marche : leviers`, `levier`, le plafond au moment du choix, la visée de « reps ») est écrit **sans `origine`** : il s'observe comme toute marche, par le progrès avant le prochain déclenchement ; le remplacement accepté n'a aucun pari (le nouvel exercice a les siens). *Aller à l'échec n'est jamais un motif* ; la carte ne cite ni réserve ni échec, et aucun levier n'est une habileté.
>
> **Invariants.** **I47** est révisé : au plafond, les leviers (dont le frère plus chargeable, vérifié comme avant), puis la série de plus et la dégressive, jamais le schéma ni le repli. **I69** (nouveau, 175) : la carte des leviers présente les leviers dans l'ordre, chacun une fois, « Ma salle » le dernier ; le tempo absent quand il est en cours ; « Viser N reps » à N = plafond + 3, au plus 30 et au plus 8 quand le plafond est de 5 reps ou moins ; ni réserve ni échec. *(I67 est pris par la zone 3-5 (174) : le « I67 » du prompt est I69 ici.)*

---

## 10 ter. Les élastiques — décidé le 17/10/2026, précisé le 21/10/2026 (chantier B3, prompt 132)

> **24/10/2026, décision d'Aurélien (163) : « Ma salle » est désormais la liste des élastiques, et rien d'autre.** Elle n'apparaît dans le Profil que si un exercice à l'élastique est dans une routine, l'historique ou la séance en cours. À la première utilisation, en séance, la colonne « Élastique » d'une ligne sans élastique déclaré propose « **Ajoute tes élastiques** » : une feuille pour les choisir par leur nom ou par leur poids (réglage `elastiques_par_nom` existant). Un élastique déclaré ne s'efface jamais de lui-même.


> **Une liste d'élastiques de Ma salle est une salle (§10 bis) dont les crans sont des noms.** Le coach ne lit que
> l'ordre de la liste, jamais un chiffre : jamais de pourcentage, jamais de kg inventé. Référence : `elastiques132.py` ;
> cas : `cas-132.json` ; maquettes : `maquette-echelle-v1.html` (écrans 1-2), `maquette-elastiques-v2.html`.

**Le catalogue** (v2_102) :
- `charge = 'assistance'` et `type_elastique = 'grand'` : l'élastique **aide** (tractions, dips, muscle-up, et le Leg
  Curl Nordique Assisté, passé de `reps` à `charge_reps` / `assistance` par v2_102) ; **monter = un élastique plus
  léger** ;
- `charge = 'elastique'` (mesure `reps`) : l'élastique fait **résistance** (curl, face pull, clamshell…, 37 exercices) ;
  **monter = un élastique plus fort** ;
- `type_elastique` dit la liste : `grand` (`ma_salle.elastiques`) ou `mini` (`ma_salle.mini_bandes`).

**Quand un exercice se note par nom** (`par_nom` de la référence) : sa liste a au moins un élastique, et
- en résistance, toujours ;
- sur une aide à l'élastique, si `ma_salle.elastiques_par_nom` est vrai.

Sinon, rien ne change : l'aide en kg suit le §10.2 comme aujourd'hui, et la résistance sans liste se note en reps seules
(le moteur la traite comme un exercice en reps).

**La charge pour le moteur.** Chaque élastique reçoit une charge **virtuelle**, ordonnée dans le sens où monter est plus
dur : sur une aide, la liste [Noir, Rouge, Vert] donne −3, −2, −1 ; en résistance, 3, 2, 1. La salle de l'exercice
(`Profil.salleDeLExercice`) rend ces charges : **tout le §10 bis s'applique tel quel** :
- le cran au-dessus est l'élastique suivant (sur une aide, le plus léger ; en résistance, le plus fort) ;
- au bout de la liste, l'état `salle_max` : on monte en reps jusqu'au plafond, puis l'ordre du plafond (série de
  plus, dégressive, un frère) ;
- les propositions arrondies, le gel de la zone.

La charge virtuelle **n'est jamais affichée, ni écrite** : une série par nom écrit `sets.elastique` = le nom et
`sets.charge_kg` = −kg déclaré d'une aide (sinon `NULL` ; toujours `NULL` en résistance).

**Une série, au sens du coach** (`elastique_de_serie`) :
- un nom présent dans la liste : cet élastique ;
- un nom **absent** de la liste (élastique retiré ou renommé) : la série est **neutre** pour la consigne. On ne devine
  jamais un nom ; la séance reste dans l'historique avec son nom ;
- une aide notée en kg, sans nom : rattachée à l'élastique dont le kg déclaré est **exactement** celui de l'aide ;
  sinon neutre (un 20 kg sans élastique de 20 kg ne devient pas « Rouge »).

**Ce qui ne se propose pas sur un élastique noté par nom** : ni chauffe, ni dégressive au cran inférieur — un élastique
n'est pas un disque, et l'ordre dit seulement « plus fort, plus léger ». Pas d'objectif chiffré non plus : l'objectif
(§9.25, « L'objectif lit Ma salle ») se refuse sur un exercice noté par nom, avec la phrase « Un objectif se pose en kg :
cet exercice se note par élastique. ».

**Le journal des records** (§9.23) ne reçoit **aucune** ligne d'une série notée par nom : un record est immuable, et
l'ordre d'une liste peut changer. Le meilleur de la page d'exercice (`meilleur`) se calcule à l'affichage : l'élastique
le plus dur, puis le plus de reps, sur les séries non neutres (« Rouge × 10 »). *Noté pour plus tard* : un record par
élastique.

**La consigne et l'écran** (maquettes) : « Noir, vise 12, puis Rouge en dernière série, vise 10 » ; la phrase « Noir ×
12 sur toutes tes séries, deux séances de suite : le Rouge en dernière série. » La carte « marche suivante » (§9.17
bis) depuis un élastique lit l'ordre : « une aide plus légère », c'est plus loin dans la liste.

**Invariant I51** : sur un exercice noté par nom, aucune charge proposée hors de la liste (ligne, ligne haute, test,
proposition de la réaction, fantôme), aucune chauffe, aucune dégressive, aucune ligne de record ; une série neutre ne
compte ni pour le niveau, ni pour le compteur, ni pour le meilleur.

## 11. Définition du progrès

Une séance progresse par rapport à la précédente du même exercice **et du même format** si :

- la **charge du palier** a augmenté, **ou**
- la charge est identique **et**, rang par rang sur les séries communes, aucune série n'est en baisse **et** au moins une est en hausse (ou une série a été ajoutée).

Charge en baisse → pas un progrès, mais pas nécessairement un problème (§14).

> **Gratter des reps au même poids est une progression à part entière.** C'est la deuxième voie de Plotkin 2022, et elle compte autant que la charge.

---

## 12. Compteur de stagnation

### 9.50 Les régimes à venir : la date ou le silence — décidé le 14/11/2026 (chantier « Les mots disent vrai », PR 5b-1) (I169)

**Le défaut.** L'annonce de fin d'exercice (« La prochaine fois : une rep de plus, 70 kg × 9. ») est calculée sans calendrier. Quand la fois suivante tombe dans une décharge planifiée, une semaine de mesure acceptée ou un bloc qui pose une autre zone, elle est démentie : la décharge (§9.22) change les reps, le nombre de séries, et plafonne la charge au palier. La phrase d'effort (« Je garde 130 kg la prochaine fois », « on essaie 36 kg ») l'est aussi. Démentie dès que la fois suivante tombe dans le régime (on n'écrit pas « 100 % de faux » : seule la campagne mesure la fréquence).

**La règle.**
1. `Moteur.regimeAVenir({ jour, ecart, blocs, finsAllegees, test, slug, famille, zone })` rend `{ genre: 'decharge' | 'test' | 'bloc', debut }` ou `null`. Il est calculé AU RENDU par le plan (`suiteSousRegime`, `plan.js`), jamais écrit, jamais mémorisé ; `jour` = `Moteur.jourCivil(seance.debut)` (une seule horloge, jours civils).
2. **La fois suivante est une FENÊTRE** : `[max(1, e − 2), min(14, e + 3)]` jours après la séance, `e` = l'écart habituel de l'exercice (`Moteur.ecartHabituel`, médiane des 8 derniers écarts, arrondie au jour, 7 sans histoire ; `suiteDExercice` le rend). Décharge : dite si ses 7 jours RECOUPENT la fenêtre et commencent après aujourd'hui. Test : idem sur `[debut, fin]`. Bloc : dit s'il commence après aujourd'hui et au plus à `jour + hi`, ET s'il pose une ligne de zone à cet exercice (`Moteur.zonesPosees`) ET que la zone posée diffère de celle de la suite (sinon rien ne change : silence). La fin d'un bloc ne change aucune consigne : jamais dite.
3. **Une médiane, deux bornes** : `ecartHabituel` reste la seule médiane ; la fenêtre ci-dessus et le retour SIMULÉ de « Il te manque N reps » (`ecartDuRythme`, 1 à 14 jours, 7 sans histoire, inchangé depuis la PR 5a) sont deux décisions distinctes sur elle (test d'invariance contre l'ancienne fonction).
4. **Un seul régime par annonce** : le plus proche ; à égalité, la décharge, puis le test, puis le bloc. La décharge se lit par `dechargePlanifiee` (pas de cumul : une semaine allégée acceptée la fait sauter, donc aucune date) et ne vaut que pour un bloc `en_cours`.
5. **L'annonce** (`annonceDe('suite', { regime })`) devient la phrase de la date, ou rien : « Ta décharge commence le 16 nov., prévue par ton programme. » (les mots du bandeau ; « séances plus légères » refusé, la charge reste ; « semaine allégée » interdit par I165), « Ta semaine de mesure commence le 23 nov. », « Ton bloc commence le 23 nov. ». Date absolue, jamais relative, jamais « jusqu'au ». Le régime REMPLACE une annonce (« il te manque N reps », « on retestera », « on reteste d'un seul cran » comprises) ; il n'en crée jamais : un silence reste un silence. `suiteCharges`, `suiteEtat`, `suiteLignes` restent posés (I10, I162, I164, I167).
6. **La phrase d'effort** (`annonceDe('effort', { moment: 'apres', regime })`) se réduit à sa tête factuelle : « 130 kg × 5, sans marge. », « 34 kg × 9, il t'en restait 3 ou plus. Au-dessus de ce que je visais. » (ou « : c'est ce que je visais. »), « Deux fois 30 kg × 10 au haut de ta zone. ». Retirés : « Je garde », « on essaie », « on teste », « la prochaine fois ». Sans régime, les phrases d'avant, inchangées.

**I169** (`Plan.verifierRegimes`) : sens 1, sous un régime la suite est exactement l'une des trois phrases, sans `kg`, `×`, `rep` ni « la prochaine fois », et l'effort ne promet rien ; sens 2, la date dite est RECALCULÉE depuis les entrées (`blocs`, cartes acceptées, `semaineDeTest` : `debutDecharge`, `dechargePlanifiee`), jamais lue du champ du plan, et tombe dans `[jour + 1, jour + 14]` ; sens 3, une décharge ou un test qui recoupe la fenêtre recalculée est dit, et un régime dit sans période qui recoupe est une erreur ; sens 4, aucune phrase « commence le » sans régime ; sens 5, lexique fermé (`demain`, `semaine prochaine`, `bientôt`, `plus tard`, `dans N jours`, `jusqu'au`, `repos`, `semaine allégée`, `séances plus légères`) sur la suite et l'effort ; sens 6, le silence ne crée rien (par construction, et testé). La date citée a sa source au contrôle I26 (`regime.debut`). **Aveu** : le bloc n'est recontrôlé par I169 que par sa date ; le contrôle indépendant de la fois suivante RÉELLE est la campagne (`v2-regimes-campagne.test.js`).

**Mesure** (campagne synthétique, 60 pratiquants × cadences 2 / 3,5 / 7 / 10 / 14 jours, gigue ± 2 j, blocs de 4 semaines enchaînés) : 2 612 annonces, 38,5 % remplacées par la date (inflation due aux décharges toutes les 4 semaines), SUR-SILENCE 16,6 % (une annonce vraie remplacée par la date : le prix de la fenêtre, non plafonné), MENSONGE RÉSIDUEL 0,5 % (1,9 % à 14 jours ; plafond testé : 2 %). L'horizon scalaire du tour 7 donnait 2,1 à 2,5 % de mensonge et 17 à 37 % de sur-silence.

**Limites déclarées.** Une personne SANS bloc daté garde les annonces chiffrées (jamais de décharge de fatigue devinée) ; une décharge réactive (carte « semaine allégée ») ne se date pas ; la personne qui arrive hors fenêtre (retard de plus de 3 jours sur son rythme) reçoit encore l'annonce chiffrée (mensonge résiduel mesuré) ; un voyage de fuseau décale d'un jour (`jourCivil` lit l'heure locale) ; la campagne joue la décision de décharge (`dechargeDuJour`), pas `planDeSeance` de la séance suivante ; la pause (A6), la zone de la routine suivante (5b-3), le libellé « La prochaine fois » partout et « une semaine plus tard » de `phraseProposeTest` (5b-2), et les promesses du gris (famille 3) restent hors périmètre.

### 9.51 Un seul max estimé : une éligibilité, un plancher à 1 ou 2 reps, une courbe qui dit sa fenêtre, des mois calendaires — décidé le 15/11/2026 (chantier « Un seul max », SPEC SEULE, aucun code) (I170 à I177)

*Décisions d'Aurélien du 15/11/2026 (« Je valide » : la recommandation corrigée après le tour de table, la relecture à froid de la 2ᵉ ronde et le contradicteur de la 3ᵉ). Maquette : `v2-atelier/maquettes/maquette-un-seul-max-v1.html`. Aucun fichier de `v2/` ni de `tests/` ne change avec ce texte ; l'implémentation se fait en deux PR (plan en fin de section). Le code fait foi : les numéros de ligne cités sont ceux de `origin/main` au 15/11/2026 et se retrouvent par grep.*

**1. Le défaut.** Trois définitions éparses de « la série qui compte pour le max estimé » : `Modele.estimable1RM` (modele.js, avec `UN_RM_REPS_MIN/MAX` : 3 à 10 reps, jamais au poids du corps ni lesté), `POINTS_REPS_MAX = 10` et `rp >= 1` dans `faits.pointsDeLExercice` (1 à 10 reps, sans exclure le lest), et la baisse générale (`Moteur.valeurDeFatigue`, une autre notion, §9.51.9). Conséquences mesurées sur le code actuel : 140 kg × 1 et 120 kg × 5 dans une séance donnent 145 sur la courbe (140 × (1 + 1/30)) et « ≈ 140 kg, d'après 120 × 5 » sur la fiche ; 150 kg × 1 + 120 × 5 : la fiche dit 140, une charge plus basse que ce qui a été soulevé ; le lest seul est estimé par Epley sur la courbe (25 kg × 6 : « 30 kg ») ; l'assisté est AUJOURD'HUI dans la fiche (`optionsDeRecord` : `corps` ne vaut que pour le lest, `natureDeCharge` = `'aide'` passe : 30 kg d'aide × 8 donne « ≈ 38 kg », la valeur d'une aide qui monte quand la personne est plus faible) ; la courbe « Tout » d'une machine garde un pic de 14 mois que la fiche (12 mois, §9.23 H1) a sorti de son périmètre, sans le dire ; un max mesuré par une semaine de mesure (90 jours, §9.32) est affiché par la fiche, pas par la courbe.

**2. L'éligibilité unique — `Modele.eligibilite1RM(serie, exo)`** (modele.js, exportée, inscrite au registre `NOTIONS`). Rend `{ mode: 'plancher' | 'projection' | null, charge, reps, valeur }` ; `valeur` = la charge nue (plancher) ou `Moteur.unRMEpley(charge, reps)` (projection, lecture tardive de `THMoteur`, comme aujourd'hui) ; `mode: null` ⇒ la série n'entre dans aucun max. Trois étages, dans l'ordre :
1. **L'exercice** : `exo.mesure === 'charge_reps'` (une mesure inconnue se lit `charge_reps`, le même repli que `gabaritDe` ; un `exo` absent aussi, comme `optionsDeRecord(null)` aujourd'hui) ET `natureDeCharge(exo) === null` (ni lest `ajoutee`, ni aide `assistance`) ET `equipement !== 'aucun'`. Hors de là : `null`, pour la fiche, la courbe et Progression.
2. **La série** : `Modele.estTravail(x)` (travail, test, recul, échec ; « Non, ne compte pas » l'emporte) ET `charge_kg > 0` ET pas `x.elastique`. Une série notée par nom ou sans charge n'y est pas.
3. **Les reps** : 1 ou 2 → `plancher` ; 3 à 10 → `projection` ; sinon `null`. La plage est une constante nommée unique (`ELIGIBILITE_1RM`, exportée avec la fonction).
**Supprimés** : `estimable1RM`, `UN_RM_REPS_MIN`, `UN_RM_REPS_MAX` (modele.js) et `POINTS_REPS_MAX` (faits.js), et toute comparaison de reps contre 10 hors de `modele.js` (garde, §9.51.8). La fenêtre de 12 mois reste l'affaire du périmètre (`seancesDuPerimetre`, `plancherDuMateriel`), hors de la fonction.

**3. Le plancher et la force affichée.** 1 à 2 reps = une BORNE BASSE : la charge nue, dite « au moins ». 3 à 10 reps = Epley, inchangé. La fiche affiche `force` = le plus grand de : la meilleure projection (celle d'avant), la plus lourde charge à 1 ou 2 reps ; hors max mesuré actif (qui prime 90 jours, §9.32, comme aujourd'hui), hors assisté, lesté, élastique, poids du corps. **Libellés** : plancher « au moins 150 kg », sous-ligne « d'après 150 kg × 1 » ; projection « ≈ 145 kg », « d'après 124 kg × 5 » (inchangé). **Égalité** (à 1e-6) : le libellé d'avant est gardé, la projection l'emporte sur le plancher ; aucun changement de libellé non dit (140 × 1 + 120 × 5 : « ≈ 140 kg, d'après 120 × 5 » comme aujourd'hui) ; deux planchers égaux : le plus ancien (`plusTot`, comme aujourd'hui). Pourquoi charge nue et pas Epley à 1 rep : si le single était un vrai max, Epley ajoute 3,3 % qui n'existent pas ; si c'était un single facile, l'erreur vraie reste de −9 % ou plus, la projection ne la répare pas ; un max estimé inférieur à une charge soulevée est une incohérence visible. Pourquoi 2 reps avec le single : sinon 145 × 2 donnerait 145 et 140 × 3 donnerait 154.

| Séance | Avant (fiche) | Après |
|---|---|---|
| 140 × 1 et 120 × 5 | ≈ 140 (120 × 5) | ≈ 140 (120 × 5), inchangé (égalité) |
| 140 × 1 et 124 × 5 | ≈ 145 (124 × 5) | ≈ 145 (124 × 5), inchangé |
| 150 × 1 et 120 × 5 | ≈ 140 (120 × 5) | au moins 150 (150 × 1) |
| 100 × 1 seule | rien | au moins 100 (100 × 1) |
| 30 kg d'aide × 8 | ≈ 38 | rien |

**4. Ce que le coach continue de lire : RIEN ne change.** `recordsDeLExercice` garde `unRM` (la meilleure projection 3 à 10 reps, ou le max mesuré actif) : c'est la valeur que lisent `faits.unRMAvantLeTest` → `maxEstimesAvantLeTest` / `seriesDesMaxEstimesAvantLeTest` (semaine de mesure §9.32 : montée, essais à 92/97/101 %, pari `testPari`, « Série au max »), les chauffes (§9.41, `e1rms` du plan) et le pari. Le plancher n'y entre PAS : la semaine de mesure ignore les singles comme aujourd'hui, le pari de test reste inchangé, aucune décision du coach ne change. Le plancher vit dans un second champ, `force` (`{ valeur, charge, reps, date, mode }`, `mode` ∈ `plancher`, `projection`, `mesure`), que seul l'affichage lit (la fiche, la courbe). Deux champs, deux lecteurs, une seule éligibilité : `force.valeur ≥ unRM.valeur`, et `force` = `unRM` dès que le plancher ne le dépasse pas. **Dit, pas fait ici** : un single ou un double lourd ne pilote donc pas la semaine de mesure ; la base de test « actuel 90 jours » (le vrai remède à un max ancien) est un chantier séparé (§9.51.14).

**5. Assisté, lesté, élastique : ce que ça change, et le choix.**
- *Chauffes* (§9.41, `propositionDeChauffes`, I125) : un exercice assisté perd son max estimé (`e1rm = null` : « premier exercice du muscle » au lieu de « premier exercice du muscle au-dessus de 60 % du max »). Effet réel quasi nul (avec 3 à 10 reps, la charge de travail dépasse presque toujours 60 % du max projeté) ; quand il y en a un, il va vers PLUS de chauffes, jamais moins. Le « Pourquoi » perd la clause « et tu montes au-dessus de 60 % de ta force estimée » (`pourquoiSur.max = false`). I125 inchangé.
- *Progression* (`exercicesDeProgression`, `admissible` : au moins 2 points ; `ceQuiAProgresse` ; mini-courbes d'`app.js`) : les exercices lestés (`charge: ajoutee`, 19 au catalogue d'après Claude.ai le 15/11/2026) et assistés (`assistance`, 11) n'ont plus aucun point : ils quittent « Tes exercices » et la courbe de la fiche. **Option retenue (reco) : les laisser disparaître, sans courbe de remplacement dans cette PR.** Pourquoi : un chiffre qu'on ne peut pas vérifier trompe (Epley sur le lest seul se trompe d'un facteur 2 à 3 ; sur l'aide, il va dans le mauvais sens), et la meilleure série plus les records en vraies barres (`Charge la plus lourde`, le tableau à reps égales) restent sur la fiche. Alternatives écartées : (b) une courbe de la « charge ajoutée » ou « de l'aide » (une autre grandeur, une autre unité, un sens inversé pour l'aide : un chantier d'écran, à noter) ; (c) Epley sur poids du corps + lest (exige le poids du jour, que la série n'enregistre pas). Aucune phrase n'annonce la disparition (un silence reste un silence).
- *Élastiques* : exclus partout (`x.elastique`, étage 2). Leur charge est un nom (`charge_kg` vide) : l'effet réel sur la fiche est probablement nul, à confirmer en base par Claude.ai avant de le présenter comme un delta ; « élastiques avec une charge en base » est noté hors périmètre.
- *Lesté* : déjà exclu de la fiche ; la courbe cesse de le tracer.

**6. La courbe.**
1. **Un seul prédicat plein/gris : `Moteur.plancherDuMateriel(equipement, aujourd'hui)`** (celui de la fiche), appelé par `faits.pointsDeLExercice(c, slug, maintenant)` (qui prend l'ancre ; la clé du mémo porte le jour civil). Un point est GRIS ⇔ `plancher !== null` ET sa séance précède ce plancher. Sur une barre, jamais de point gris (`plancher === null` : tout l'historique compte). La fenêtre est ANCRÉE SUR AUJOURD'HUI, jamais sur la dernière séance (sinon la fiche et la courbe divergent le jour où l'on reprend). `NOTIONS` : `plancherDuMateriel` gagne `faits.js` comme lecteur.
2. **La période choisie ne change pas le prédicat.** 3 mois (90 j), 6 mois (183 j), 1 an (366 j), Tout gardent `THPeriode.JOURS_DE` ; la fiche est 12 mois CIVILS. Un point entre 12 mois civils et 366 jours est donc dans la vue « 1 an » ET gris (exemple de la maquette : le 14 nov. 2025 pour un 15 nov. 2026). Les vues 3 et 6 mois tiennent dans les 12 mois : jamais de gris.
3. **La ligne de fenêtre**, écrite sous le titre, un mot de matériel et un seul lexique fermé : « Barre : tout l'historique. » ; « Machine : 12 derniers mois. », « Haltères : … », « Poulie : … », « Smith : … » ; un autre matériel sans fenêtre : « Tout l'historique. ». (VOIX : « 12 derniers mois » rejoint « 3 / 6 derniers mois » et « 12 mois ».)
4. **Le point gris est creux** (un anneau `--texte-3`, rien de coloré, aucun verbe) ; il ne porte pas l'anneau « record » ; il est dans la bulle (« Le 18 sept. 2025 · 200 kg × 5 · max estimé 233 kg »). L'échelle le contient (sinon il sortirait du cadre) ; **le trait lissé et le trajet (§9.51 bis) ne lisent que les points pleins ; la tête ne lit aucun point, elle lit `force` (§9.51 bis, I179).** Une note de pied (« creux : avant les 12 mois, hors de la tendance ») n'existe que si un point creux est dans la vue.
5. **« Pic ancien ».** Si le plus haut point gris de la vue dépasse la force affichée (§9.51 bis ; avant : le dernier point plein), une ligne, sous le trajet : « Pic ancien 233 kg, le 18 sept. 2025, hors fenêtre. » **Écart avec l'énoncé validé (« il y a 14 mois »)** : la date absolue remplace la durée, parce que le lexique des périodes est fermé (VOIX principe 2, PR 6 : aucun « il y a N mois », jamais une durée) ; à confirmer par Aurélien (« À trancher », fin de §9.51). Sans point gris dépassant le dernier plein, aucune phrase. Sans aucun point plein dans la vue : « Aucune séance sur cette période. » et la ligne « Pic ancien » seule si un gris est dans la vue.
6. **Pas de « sommet nommé » créé** — *corrigé le 15/11/2026 (§9.51 bis) : la tête de la courbe est la `force` de la fiche (même objet, même série, même date), pour toute période ; ce n'est ni le dernier point ni un sommet recalculé sur la vue ; aucun mot nouveau.*
7. **Le max mesuré d'une semaine de mesure est un point DISTINCT** (`{ mesure: true }`, un losange, un par semaine de mesure, la date de la séance du test), jamais un point Epley : il n'entre ni dans le trait, ni dans le sommet, ni dans l'écart ; la bulle dit « Max mesuré 150 kg, à ta semaine de mesure ». Quand il est actif (90 jours), la fiche dit « Max mesuré » et la courbe le montre à côté de ses points : deux chiffres sur l'écran, tous deux étiquetés. Pas dessiné dans la maquette : à valider sur la prévisualisation de la PR A.
8. **Point à 1 ou 2 reps** : sa valeur est la charge nue ; la tête de courbe dit « au moins 150 kg » (« au moins » en petit devant le chiffre) quand le dernier point plein est un plancher ; la note de pied dit « Séries de 1 à 10 reps ; à 1 ou 2 reps, la charge elle-même » (remplace « Seules les séries de 10 reps ou moins comptent »).

**7. Les mois calendaires.** `THPeriode.moisAvant(jour, n)` existe (jour plafonné à la fin du mois d'arrivée) ; on ajoute `THPeriode.moisApres(jour, n)`, symétrique. Ils remplacent `setMonth` / `setUTCMonth` / `setFullYear` à : `moteur.js` `plancherDuMateriel` (12 mois, ~1402) et `pasDeSalle` (24 mois, ~1232) ; `objectif.js` ~203 (la référence « il y a un an ») et ~233 (la limite « plus d'un an », `moisApres(…, MOIS_MAX)`) ; `faits.js` ~1565 (`exercicesRecents`, 3 mois). `JOURS_PAR_MOIS` (objectif.js ~44, le rythme en kg par mois) RESTE en jours : c'est une durée, pas une date. **UTC → local, tranché** : une borne de mois est un JOUR CIVIL LOCAL (celui de l'appareil, comme `jourCivil` et `THPeriode`) ; le début de fenêtre est le minuit local du jour `moisAvant` (`debutDeJournee`), inclus ; l'état « à cette date » d'un record est la fin de ce jour (`finDeJournee`, comme le tableau des records d'`app.js`). Effet : la borne se déplace de moins d'une journée (jamais de plus), et `plancherDuMateriel` n'est plus un instant mais un début de jour. `moteur.js` lit `racine.THPeriode` en lecture tardive : `periode.js` (pur, sans dépendance) se charge AVANT `moteur.js` dans `index.html` ; les tests qui chargent `moteur.js` chargent aussi `periode.js`. **Garde** : `setMonth(`, `setUTCMonth(`, `setFullYear(`, `setUTCFullYear(` interdits dans `v2/js/` hors de `periode.js` (liste blanche vide). Bornes testées : 31 mai −3 mois = 28 février ; 31 août −6 mois = 28 février ; 31 décembre −3 mois = 30 septembre ; 29 février 2028 −12 mois = 28 février 2027 ; `moisApres` : 31 janvier +1 mois = 28 février (29 en bissextile), 29 février 2028 +12 mois = 28 février 2029 ; un instant à 00:30 local le 1ᵉʳ mars est le 1ᵉʳ mars, pas le 28 février ; le dimanche de changement d'heure. Écart à la limite « plus d'un an » : une échéance projetée le jour anniversaire reste datée (borne = fin de journée, incluse).

**8. Registre `NOTIONS` et garde.** (a) Ajouter « l'éligibilité au max estimé » : `modele.js` `eligibilite1RM`, lecteurs `modele.js` (`recordsDeLExercice`), `faits.js` (`pointsDeLExercice`) ; raison : une définition, trois étages. (b) Retirer la notion « le 1RM estimable » (`estimable1RM`, `lecteurs: []`). (c) `unRMEpley` : lecteurs inchangés ; ses lecteurs hors éligibilité (`reportDeZone`, `plan.js` I143, `valeurDeFatigue`) ne passent PAS par `eligibilite1RM` (autres notions, §9.51.9). (d) Inscrire `maxEstimesAvantLeTest` (qui lit `unRM`) avec ses lecteurs : semaine de mesure, chauffes, paris. (e) `plancherDuMateriel` : + `faits.js`. (f) `moisAvant` / `moisApres` : la seule « n mois avant/après », lecteurs `moteur.js`, `objectif.js`, `faits.js`. **Garde** (`v2-architecture.test.js`) : aucun autre fichier que `modele.js` ne contient `POINTS_REPS_MAX`, `UN_RM_REPS_` ni une comparaison de reps contre les bornes de `ELIGIBILITE_1RM` ; aucun `setMonth`/… hors `periode.js` ; la garde du `rp > POINTS_REPS_MAX` (comparaison nommée) échoue aussi.

**9. Ce qui reste une AUTRE notion, nommée.** La baisse générale (`Moteur.valeurDeFatigue`, §14.11) : une CAPACITÉ (1 à 12 reps, la réserve ajoutée aux reps, Epley dès 1 rep, lest et assisté inclus), pas un max estimé. Elle est inscrite au registre sous son propre nom (« la valeur de fatigue ») et son texte ne dit jamais « max estimé ». Deux chiffres pour un même set (140 × 1 : 144,7 là, 140 ici) sont donc possibles sur deux écrans qui ne se mélangent pas ; la mettre sur l'éligibilité est un chantier à part (§9.51.14).

**10. Invariants proposés** (I170 à I177, libres après I169 ; vérifiés par des fonctions de `modele.js` / `faits.js` et des tests, PAS par `verifierPlan` : aucune décision du coach). **I170** une éligibilité : aucun lecteur ne juge une série d'un max autrement que par `eligibilite1RM` (garde + test sur un lot fixe : toutes les surfaces sortent le même `mode` pour la même série). **I171** non-régression : hors max mesuré actif, assisté, lesté, élastique, poids du corps, `force.valeur = max(unRM.valeur d'avant, plus lourde charge à 1 ou 2 reps)` ; `force.mode = 'plancher'` ⇔ cette charge dépasse `unRM` de plus de 1e-6 ; sinon `force` = `unRM` (même série, même libellé). **I172** le coach ne lit pas le plancher : `unRM`, `maxEstimesAvantLeTest`, la montée, le pari et les chauffes sont identiques avec ou sans les séries à 1 ou 2 reps de l'historique. **I173** assisté, lesté, élastique, poids du corps : aucun `mode`, aucune `force`, aucun `unRM`, aucun point de courbe. **I174** parité par période (3 mois, 6 mois, 1 an, Tout) : le sommet des points pleins d'une vue = la `force` recalculée par `recordsDeLExercice` sur les séances de cette vue ET du périmètre de la fiche, hors max mesuré ; sur 1 an et Tout (barre), égal à la fiche entière. *Adapté le 15/11/2026 (§9.51 bis) : cette parité porte sur le SOMMET des points ; le chiffre de TÊTE est la `force` de la fiche (I179) et ne dépend pas de la période.* **I175** un seul plein/gris : gris ⇔ `plancherDuMateriel(equipement, aujourd'hui) !== null` et séance antérieure ; jamais gris sur barre ; le trait et le trajet ne lisent que les pleins (la tête lit `force`, I179) ; fenêtre ancrée sur aujourd'hui (un changement de la « dernière séance » ne bouge rien). **I176** « Pic ancien » écrit ⇔ un point gris de la vue dépasse la force affichée (arrondie comme affichée ; avant : le dernier point plein), en date absolue ; jamais « il y a N mois » *(adapté le 15/11/2026, §9.51 bis : il ne remplace plus l'écart, et I182 lui donne son mode)*. **I177** le max mesuré est un point distinct : jamais dans le trait, le sommet, l'écart ni la parité. Les bornes de mois (§9.51.7) sont testées à part ; **I178** leur est attribué, amendé et précisé par §9.51 ter (PR B, 15/11/2026).

**11. Tests à écrire** (PR A et PR B). *Parité par période* : un lot fixe d'historiques (barre, machine avec points à 13 et 14 mois, haltère, point à 366 jours exacts, assisté, lesté, élastique, poids du corps, `test`, 1/2/3/10/11 reps) ; pour chaque période, le sommet des pleins = la `force` de la fiche calculée sur la même fenêtre. *Propriété aléatoire (non-régression)* : 20 000 historiques tirés au hasard (graine fixe, comme le rejeu du contradicteur) ; `force.valeur = max(ancienne meilleure projection 3 à 10 reps, plus lourde charge 1 ou 2 reps)` EN EXCLUANT les trois cas : max mesuré actif, assisté/lesté/élastique/poids du corps, égalités à 1e-6 (pour lesquelles seule la source change et le libellé d'avant est tenu) ; le même tirage vérifie I172 (`unRM` indifférent aux singles). *Bornes de mois* : tous les cas du §9.51.7, en TZ Europe/Paris et en TZ UTC. *Tests existants à adapter* : `v2-records.test.js` (la force estimée 3 à 10 reps), `v2-faits-points.test.js` (« une série de plus de 10 reps, une chauffe, une série sans charge » ; le lest ne trace plus), `v2-faits.test.js`, `v2-fiche-rapide-232.test.js`, `v2-faits-points-perf.test.js` (garder le plafond), `tests/banc/seance-ecran.js` [P55] (la ligne `exo-force` « Force estimée … d'après 125 kg × 5 », libellé et classe gardés). *Voix* : la garde des phrases (`v2-voix.test.js`) lit « au moins », « Pic ancien ».

**12. Mutations proposées** (trois, `muter.js`, bancs : unitaires seulement ; confirmer par grep en PR A qu'aucune section du banc de séance autre que [P55] ne lit la fiche). **M1** retirer `natureDeCharge(exo) === null` de l'étage 1 : l'assisté revient dans la fiche et la courbe (tuée par I173 sur 30 kg d'aide × 8). **M2** à l'égalité, faire gagner le plancher (`>=`) : le libellé d'avant change (tuée par I171 sur 140 × 1 + 120 × 5). **M3** ancrer le prédicat plein/gris sur la date de la dernière séance au lieu d'aujourd'hui : (tuée par I174/I175, la parité de la période 1 an). Un témoin qui survit : retirer la note de pied (texte seul).

**13. Plan de PR.** **PR A** (`v2/js/modele.js`, `faits.js`, `rendu.js`, `courbe.js`, `app.js`) : `eligibilite1RM`, `force`/`unRM`, courbe (plein/gris, ligne de fenêtre, « Pic ancien », point mesuré), suppression des trois définitions, `NOTIONS`, garde, tests et mutations ci-dessus. **Avant fusion : un rapport de changement produit par Claude.ai sur les vraies séances** (lecture : la liste des exercices dont la fiche ou la courbe bouge, dont les lestés et assistés qui quittent Progression) — Claude Code ne lit pas de données personnelles (CLAUDE.md §2) ; vérification sur l'appareil. **PR B** (`periode.js`, `moteur.js`, `objectif.js`, `faits.js`, `index.html`) : `moisApres`, les cinq sites, la garde `setMonth`, les bornes ; indépendante de A (A lit `plancherDuMateriel` tel quel, B n'en change que la borne de moins d'une journée). Les deux sont en brouillon, jamais fusionnées par Claude Code.

**14. Hors périmètre, à noter pour plus tard.** La baisse générale sur l'éligibilité (§9.51.9) ; élastiques avec une charge en base ; la péremption d'un max après une longue coupure (reprise après blessure : un single de trois ans sur une barre n'a aucune fenêtre) ; l'import Hevy (une série `failure` compte dès 1 rep ; un échauffement mal typé `normal` devient un plancher) ; un max « actuel 90 jours » à côté du record sur la fiche d'une barre et comme base de la semaine de mesure (le vrai remède aux deux points précédents) ; une ligne « lest estimé » (poids du corps connu, ≤ 5 reps) ; une courbe de la charge ajoutée ou de l'aide (§9.51.5) ; le vocabulaire « force estimée » (fiche et courbe, §9.51 bis) contre « max estimé » (le texte du coach) et « max » (plan) ; la mise à jour de CLAUDE.md §4 ter (I170 à I177) quand le code arrive.

**À trancher par Aurélien** : (1) « Pic ancien 233 kg, le 18 sept. 2025 » (reco, lexique fermé) ou « il y a 14 mois » (énoncé validé) ; (2) lestés et assistés : disparaître de Progression (reco) ou garder une courbe de remplacement dans la PR A ; (3) le losange du max mesuré dans la PR A (reco) ou plus tard.


### 9.51 bis Un seul chiffre de force : la tête de la courbe est la force de la fiche — décidé le 15/11/2026 (chantier « Un seul chiffre de force », suite de la PR A #666) (I179 à I183)

*Décisions d'Aurélien du 15/11/2026 (la méthode validée, l'autonomie laissée). Documents de raisonnement : diagnostic « titre de la courbe contre max », contradicteur à froid (verdict « tient avec corrections » : c'est SA version corrigée qui s'applique), audit des doublons de notions (F-04). `I178` reste réservé à la garde des mois (PR B, §9.51.7).*

**1. La cause (ce n'est pas un bug de calcul).** Après la PR A, deux chiffres portaient encore le même nom. Le gros chiffre de la courbe (« 92 kg max estimé ») lisait `Courbe.resume(fenetre).fin` : la valeur du DERNIER point plein de la vue, un point par séance, bruité. La ligne « Force estimée » de la fiche (« ≈ 93 kg, d'après 73,5 kg × 8 ») lit `recordsDeLExercice(...).force` : la MEILLEURE valeur du périmètre de la fiche (12 mois civils pour un matériel de salle, tout l'historique pour une barre), indépendante de la période choisie. Le spec se contredisait lui-même : §9.51.6.4 disait « le trait, le dernier chiffre, le sommet et l'écart ne lisent que les pleins » (le « dernier chiffre » = le dernier point), §9.51.6.6 disait « le sommet des points pleins est le chiffre de la fiche ». I174 et le test de parité ne comparaient que le SOMMET à `force` : personne ne comparait le chiffre de tête à la fiche. Aggravants : l'écart « −10 kg » d'un Squat soustrayait une borne basse (150 × 1, « au moins ») d'une projection (140) ; « Pic ancien » se comparait au dernier point ; huit endroits formataient le même chiffre (dixième ici, entier là, avec ou sans « ≈ »).

**2. Ce qui est décidé.**
1. **Le chiffre de tête de la courbe est la `force` de la fiche**, lue de l'OBJET `recordsDeLExercice(...).force` (le même objet que la ligne de la fiche, passé aux deux rendus), JAMAIS recalculée depuis les points, quelle que soit la période affichée (3 mois, 6 mois, 1 an, Tout) : une barre dit son record de toujours (« barre = record de toujours »), un matériel de salle le meilleur de ses 12 mois civils. Max mesuré actif : la tête est le max mesuré, avec son mot. La tête se masque quand la vue n'a aucun point plein (« Aucune séance sur cette période. » reste), jamais ressuscitée par la force de la fiche.
2. **Aucun « Dernière séance »** : le mot est déjà pris sur la fiche (la meilleure série de la dernière séance FAITE, toutes mesures). La forme récente se dit par le **trajet**, `Courbe.trajet` : « 87 → 92 kg, du 18 mai au 18 oct. » (le premier et le dernier point plein de la vue, leurs deux dates), écrit **seulement si les DEUX bouts sont des projections** (jamais plancher contre projection, jamais deux planchers) et seulement avec deux points pleins ou plus. Aucun trajet pour une séance unique. Si les deux chiffres affichés sont égaux : « 92 kg, inchangé, du 18 mai au 18 oct. » (Progression dit toujours le début de la phrase de la page). La page et Progression disent le même trajet (une fonction, les mêmes bouts) ; Progression n'écrit que les chiffres (« 87 → 92 kg »), la légende dit la fenêtre ; sans trajet, Progression écrit le dernier point plein dans son mode (« 140 kg », « au moins 150 kg »).
3. **UN SEUL formateur : `Modele.libelleDeForce(force)`** absorbe les huit sites qui formataient ce chiffre (la fiche, trois branches ; la valeur et la bulle d'un point ; la tête ; l'écart ; « Pic ancien » ; l'aria-label ; Progression). Il rend le mot, le « au moins » éventuel, le chiffre arrondi, la série d'où il vient. Trois modes : **projection** `≈ 93 kg` (au kg), **plancher** `au moins 150 kg` (au dixième, jamais arrondi à l'entier : 152,5), **mesure** `150 kg` sous le mot « Max mesuré » (sans ≈). Les mots (« Force estimée », « Max mesuré », « au moins », « Force estimée par séance ») ne s'écrivent que dans `modele.js` (`MOTS_DE_FORCE`).
4. **Ligne 2 de la tête** : « force estimée · d'après 73,5 kg × 8, le 12 juil. » (mesure : « max mesuré · à ta semaine de mesure, 150 kg × 1, le 3 nov. ») : la série d'où vient la force et sa DATE absolue (« 1er » pour le premier du mois, l'année seulement hors de l'année de la date du jour). *Écart avec l'énoncé du diagnostic, tranché : la date s'écrit toujours (les trois textes cibles la portent) ; la place est tenue parce que le trajet, qui portait les deux dates, vit sur sa propre ligne.*
5. **« Pic ancien »** rend son mode (« Pic ancien au moins 152,5 kg, le … » quand le pic est un plancher) et se compare au chiffre AFFICHÉ de la force (les deux valeurs arrondies comme elles s'affichent), plus au dernier point. Il ne remplace plus l'écart : le trajet et le pic peuvent coexister.
6. **Vocabulaire** : « force estimée » partout où c'est cette valeur (la courbe, la bulle d'un point, l'aria-label), « Force estimée par séance » dans la légende de Progression à la place de « Max estimé ». « max estimé » ne s'écrit plus dans un écran que dans la phrase du coach (voir 7).
7. **Ce qui ne change PAS (dette notée)** : le texte du coach « Ton max estimé, 140 kg, vient de 120 kg × 5 » (semaine de mesure, `moteur.js`), `unRM`, `maxEstimesAvantLeTest`, les chauffes, `valeurDeFatigue`, le glossaire `LEXIQUE.max_estime` (« Max estimé : ce que ta meilleure série dit de ta force, calculé »). Le coach lit `unRM` (la meilleure PROJECTION 3 à 10 reps), l'écran lit `force` : « force estimée » (écran) et « max estimé » (coach) peuvent donc dire deux valeurs pour un exercice qui a un single lourd. À trancher plus tard (renommer en « Ton max de référence » ou ouvrir le « max actuel 90 jours », §9.51.14).
8. **Hors périmètre** : reps et temps (la tête reste le dernier point : `Courbe.resume`), le « max actuel 90 jours », les mois calendaires (PR B), les autres formateurs (kg, tonnes, dates, durées : chantier suivant, audit F-01, F-02, F-05, F-10).

**3. Les textes** (lexique fermé de VOIX-DU-COACH-V1 : aucun verbe d'appréciation, aucune durée d'absence ; les phrases sont ajoutées au lexique).

| Cas | Tête | Ligne 2 | Trajet |
|---|---|---|---|
| Smith (machine, vue 6 mois) | `≈ 93 kg` | force estimée · d'après 73,5 kg × 8, le 12 juil. | 87 → 92 kg, du 18 mai au 18 oct. |
| Squat avec single (barre) | `au moins 150 kg` | force estimée · d'après 150 kg × 1, le 1er oct. | aucun (plancher contre projection) |
| Une seule séance | `≈ 117 kg` | force estimée · d'après 100 kg × 5, le 18 oct. | aucun |
| Max mesuré actif | `150 kg` | max mesuré · à ta semaine de mesure, 150 kg × 1, le 3 nov. | selon les points |

La bulle d'un point : « Le 18 sept. 2025 · 200 kg × 5 · force estimée 233 kg » ; plancher « … · au moins 152,5 kg » ; mesuré « Max mesuré 160 kg, à ta semaine de mesure ». L'aria-label du dessin : « Force estimée par séance, Squat, sur 6 mois, de 87 kg à 92 kg » (« de … à … » seulement quand le trajet s'écrit).

**4. Invariants** (I179 à I183, libres ; vérifiés par `Modele.libelleDeForce`, `Courbe.trajet`, `Courbe.picAncien` et `tests/unit/v2-un-seul-chiffre-de-force.test.js`, PAS par `verifierPlan` : aucune décision du coach ne change). **I179** la tête de la courbe = la `force` de la fiche, pour CHAQUE période : même valeur, même mode, même série, même date, même libellé, max mesuré compris ; jamais recalculée depuis les points ; absente sans point plein dans la vue. **I180** un seul formateur : tout chiffre de force (fiche, tête, bulle, aria, Pic ancien, Progression) sort de `Modele.libelleDeForce` ; un plancher n'est jamais arrondi à l'entier ; garde `interditAilleurs` sur les mots. **I181** le trajet n'est écrit que si ses deux bouts sont des projections (jamais plancher contre projection, jamais avec moins de deux points) ; il dit ses deux chiffres et ses deux dates ; Progression et la page disent le même trajet. **I182** « Pic ancien » porte son mode (plancher ⇒ « au moins », au dixième) et se compare au chiffre affiché de la force. **I183** un seul mot : aucun écran n'écrit « max estimé » hors de la phrase du coach (la courbe, sa bulle, son aria-label, la légende de Progression disent « force estimée »). **I174 adapté** : le sommet des points pleins d'une vue = la `force` recalculée sur les séances de cette vue ; ce n'est PAS le chiffre de tête (I179) ; il ne dépasse jamais la `force` de la fiche. **I175** : « trait, dernier chiffre, sommet et écart ne lisent que les pleins » devient « le trait et le trajet ne lisent que les pleins ; la tête ne lit aucun point, elle lit `force` ». **I176** : « Pic ancien » écrit ⇔ un point gris de la vue dépasse la force affichée (arrondie comme affichée), en date absolue ; l'écart ne disparaît plus à sa place.

**5. Mutations** (trois, `muter.js`, lot `mutations-un-seul-chiffre.json`) : **M-A** la tête relit `resume.fin` au lieu de `force` (tuée par I179 sur Smith 92/93 et Squat 140/150) ; **M-B** `Courbe.trajet` écrit l'écart sans tester le mode des bouts (tuée par I181 sur plancher 150 → projection 140, « −10 kg ») ; **M-C** `libelleDeForce` arrondit le plancher à l'entier (152,5 → 153) (tuée par I180/I182). Témoin qui survit : la taille de la ligne du trajet (CSS, `.courbe-trajet`). *Les trois textes cibles sont figés par les tests : retirer la date de la ligne 2 est tuée, ce n'est donc pas un témoin.*

**6. Lecteurs.** Touchés : `modele.js` (`libelleDeForce`, `MOTS_DE_FORCE`), `courbe.js` (`trajet`, `picAncien`), `rendu.js` (la fiche, la tête, la bulle, l'aria-label, « Pic ancien »), `app.js` (la courbe de la page reçoit `force` et `trajet`, Progression lit `Courbe.trajet`). Laissés : `partage-image.js`, `export.js`, `jeu.js`, `annee.js`, `social.js`, `routines.js`, `bilans.js` (aucune lecture de `force` ni de point de courbe), `unRM` et tout ce que lit le coach (autre notion, §9.51.4), `recordsDeLExercice().lourde` et la table (records en vraies barres), reps et temps.


### 9.51 ter Un seul mois : une date « il y a N mois » s'écrit une fois — décidé le 15/11/2026 (chantier « Un seul mois », PR B de « un seul max et un seul mois », suite de §9.51.7) (I178, I194 à I196)

*Cette section précise et amende §9.51.7 (« Les mois calendaires »). Documents de raisonnement : audit des doublons de notions (F-03, F-08), diagnostic 6 bis / 6 ter. Règle d'Aurélien : une notion = une seule fonction câblée partout, jamais une copie.*

**1. Le défaut.** « 12 mois » avait six définitions : calendaire UTC au moteur (`setUTCMonth`), 365 jours à la carte de variations (`app.js`) et au générateur (`JOURS_PLAT`), 366 jours à `THPeriode.JOURS_DE['1a']`, calendaire local au social, `setFullYear` à l'objectif ; « 3 mois » avait `setMonth` (`faits.js`) et un `getMonth() - 3` (`social.js`). Ces `setMonth` DÉBORDENT : 31 mai − 3 mois donne le 3 mars (le 31 février n'existe pas), pas le 28 février. Un point à 365 ou 366 jours exacts était dedans ou dehors selon l'écran.

**2. La règle (deux notions, nommées).** Une DATE (« il y a N mois », « dans N mois », le début d'une fenêtre de N mois civils) se calcule par `THPeriode` : calendaire, fuseau LOCAL (celui de l'appareil), jour plafonné à la fin du mois d'arrivée. Une DURÉE (un nombre de jours, une cadence, un taux par mois) reste en jours et ne devient jamais un mois. `THPeriode` offre quatre entrées, toutes bâties sur `moisAvant` (une seule arithmétique de mois) :
- `moisAvant(jour, n)` / `moisApres(jour, n)` : un jour « AAAA-MM-JJ » → un jour (`moisApres(j, n) = moisAvant(j, -n)`) ;
- `instantMoisAvant(instant, n)` / `instantMoisApres(instant, n)` : un instant → un instant, le JOUR calendaire local de `moisAvant`, la même HEURE LOCALE que l'instant d'entrée (celui de `plancherDuMateriel`, de la référence « il y a un an » de l'objectif, du début des « plus faits ») ;
- `debutDeFenetreDeMois(jour, n)` : le LENDEMAIN de `moisAvant(jour, n)`, début inclus d'une fenêtre de `n` mois civils qui finit à `jour` inclus (« 3 mois », « 12 mois » du social ; la même que la base, `social_meilleures_charges` et `social_periode`).

**3. Amendement à §9.51.7 (le seul écart).** §9.51.7 disait : « le début de fenêtre est le minuit local du jour `moisAvant` ». Cela déplacerait CHAQUE fenêtre du coach (charge voisine 12 mois, pas de salle 24 mois) de zéro à vingt-quatre heures, tous les jours, pas seulement en bord de mois. Or la règle de cette PR est : une unification ne change AUCUNE décision du coach ni aucune valeur lue par la personne, hors un décalage de quelques jours en bord de mois (le débordement de `setMonth`). Le début de fenêtre garde donc l'heure locale de l'instant d'entrée (`instantMoisAvant`) : hors fin de mois, le résultat est celui d'avant, à la milliseconde, sauf le déplacement UTC → local (au plus l'écart horaire de l'appareil, et seulement pour un instant proche de minuit). La limite « plus d'un an » de l'objectif suit la même règle (`instantMoisApres`) ; l'écart de §9.51.7 (« une échéance projetée le jour anniversaire reste datée ») est retiré : il aurait déplacé la limite d'un jour, tous les jours. L'état « à cette date » d'un record, lui, reste la FIN de la journée locale (`finDeJournee`, tableau des records, PR 6).

**4. Les lecteurs** (grep exhaustif de `v2/js`, 15/11/2026).
| Lecteur | Avant | Notion | Après |
|---|---|---|---|
| `moteur.js` `pasDeSalle` | `setUTCMonth(−24)` | date | `instantMoisAvant` |
| `moteur.js` `plancherDuMateriel` | `setUTCMonth(−12)` | date | `instantMoisAvant` |
| `objectif.js` référence « il y a un an » | `setFullYear(−1)` | date | `instantMoisAvant(t0, 12)` |
| `objectif.js` limite « plus d'un an » | `setMonth(+MOIS_MAX)` | date | `instantMoisApres(t0, MOIS_MAX)` |
| `faits.js` `exercicesRecents` (3 mois) | `setMonth(−3)` | date | `instantMoisAvant` |
| `app.js` `variationsDuDossier` (matériel fait dans les 12 mois) | 365 j | date | `moisAvant(jour, 12)` |
| `generateur.js` « pas encore dépassé » (record d'au moins 12 mois) | `JOURS_PLAT = 365` | date | `r.date ≤ moisAvant(auj, 12)` |
| `social.js` `bornesDouzeMois`, `bornesDePeriode('3mois')` | `new Date(y, m−k, d+1)` (déborde) | date | `debutDeFenetreDeMois` |
| `social.js` `debutSixMois` | `new Date(y, m−5, 1)` (sans débordement) | date | `moisAvant(<1er du mois>, 5)` |
| `poids.js` fenêtres « 3 mois », « 1 an » | 90 / 365 j | date | `debutDeFenetreDeMois` |
| `objectif.js` `JOURS_POUR_PARIER` (183) | littéral | durée | lit `THPeriode.JOURS_DE['6m']` (même valeur) |
**Laissés, avec leur raison.** `THPeriode.JOURS_DE` (90 / 183 / 366) et les fenêtres du Parcours, de la courbe et de « ce qui a progressé » : des DURÉES de deux fenêtres contiguës de même longueur (PR 6, R-FENETRE), pas des mois ; `JOURS_PAR_MOIS` (objectif.js, 365,25 / 12) : un TAUX en kg par mois ; `AN_MS` et les 182 jours de `profil.js` : l'ancienneté d'entraînement et le choix « de moins de 6 mois » (une décision de niveau, durée ; la mettre à 183 la déplacerait d'un jour, hors périmètre) ; les plafonds `jours: 365` d'`objectif.js` (« 20 % par an » : une durée) ; `new Date(y, m + 1, 0)` (dernier jour du mois, sans débordement) et `new Date(y, m ± 1, 1)` (premier du mois) ; l'âge (`profil.js` : différence de dates) ; les cadences en jours du plan (42 j, 56 j, 84 j : des semaines, pas des mois) ; **`JOURS_DE_LA_FATIGUE` (366 j, `faits.js`)** : la matière de « tes séries baissent » (§14.11), une fenêtre du moteur nommée en jours — la passer en 12 mois civils déplacerait d'un jour l'entrée d'une décision du coach, hors périmètre de cette PR (noté, à trancher avec le coach) ; `tests/unit/fixtures/relire66.py` (la relecture externe du générateur, hors app) garde son `JOURS_PLAT = 365`.

**5. Invariants** (vérifiés par `tests/unit/v2-mois-calendaires.test.js` et la garde d'architecture, PAS par `verifierPlan` : aucune décision du coach ne change hors du bord de mois). **I178** les bornes de mois : `moisAvant` / `moisApres` plafonnent à la fin du mois d'arrivée (31 mai − 3 = 28 février ; 29 février 2028 − 12 = 28 février 2027 ; 31 janvier + 1 = 28 février ; 29 février 2028 + 12 = 28 février 2029), et `moisApres(moisAvant(j, n), n)` ne dépasse jamais `j`. **I194** une seule arithmétique de mois : aucun `setMonth`, `setUTCMonth`, `setFullYear`, `setUTCFullYear` ni `getMonth() − k` / `getMonth() + k` (k ≥ 2) dans `v2/js/` hors de `periode.js` (liste blanche vide). **I195** une date, un résultat : pour une même date, la fenêtre de 12 mois du moteur (`plancherDuMateriel`), la fiche et les points gris (`faits.js`), la référence de l'objectif et le « faitDans12Mois » de la carte de variations ont le même jour calendaire (le jour de `moisAvant`), en fuseau Europe/Paris comme UTC et au passage à l'heure d'été / d'hiver. **I196** aucune durée de mois en jours hors de `periode.js` : ni `365`, `366` ni `31557600000` multipliés par un jour en millisecondes, ni `30 * 86400000`, hors les durées nommées (liste blanche avec raison : `profil.js` `AN_MS`, `objectif.js` `JOURS_PAR_MOIS`).

**6. Mutations** (trois, `muter.js`, lot `mutations-un-seul-mois.json`) : **M-A** `moisAvant` ne plafonne plus (le débordement de `setMonth`) ; **M-B** `plancherDuMateriel` retombe sur `setUTCMonth` ; **M-C** la fenêtre « 3 mois » du social retombe sur `new Date(y, m − 3, d + 1)`.

**7. Hors périmètre, noté.** La question du fuseau d'un instant proche de minuit (l'appareil à l'étranger) reste celle de `jourCivil`. Un « 6 mois » du social (mois en cours + 5) est une fenêtre de mois ENTIERS et reste telle. Les fonctions SQL `social_meilleures_charges` / `social_periode` (v2_078, v2_079, v2_091) : à confirmer par Claude.ai (lecture) qu'elles plafonnent comme `moisAvant` (`current_date - interval 'N months'`), ce que `debutDeFenetreDeMois` suppose.

### 9.41 ter « Sans coach cette fois » par exercice — décidé le 16/11/2026 (chantier « sans coach par exercice », PR 2) (I202, I203)

*Décisions d'Aurélien (15/11/2026, tour de table « exercice libre et chauffes »). Diagnostic : « Sans coach cette fois » et « J'ai mal » étaient la MÊME marque (`douleur`), donc un FAIT de douleur : une perf entre potes marquée ainsi écrivait une douleur que la personne n'avait pas déclarée (carte « Ta dernière séance … était douloureuse », phrase du kiné à la 2ᵉ fois, `douleurRecente` 42 j, niveau gelé…). Ce que §9.41 bis nommait « sans coach = marque douleur » n'est plus vrai.*

**Le geste.** Dans le ⋯ de TOUT exercice de séance (bloc d'un seul ou exercice d'un superset), entre « J'ai mal » et « Remplacer l'exercice » : « **Sans coach cette fois** ». Il pose la marque `sans_coach` sur l'occurrence et sur toutes ses séries (validées comprises ; charges et reps ne changent pas), et note le geste `sans_coach` dans `sessions.gestes` (mesure). L'entrée devient « **Remettre le coach** » quand la marque vient de ce geste ; elle n'existe pas sur une douleur (déjà sans coach, sans inverse). « Remettre le coach » retire la marque et note `coach_remis`. Une fonction : `Seance.marquerSansCoach(seance, iExo, { douleur })` (`marquerDouleur` n'en est qu'un appel, `douleur: true`, qui ne pose PAS `sans_coach`) et son inverse `Seance.retirerSansCoach`.

**Un prédicat, deux familles de lecteurs.** `Seance.occurrenceSansCoach(exo)` = `sans_coach` OU `douleur` : c'est LE prédicat du **silence** (plan : consigne, lignes, paris, messages, cartes, calage, repos long, au-max, ménagé, test ; `x.sansCoach`) et de la **neutralité** (moteur : la séance-exercice ne vote pas pour la charge et compte pour le rythme, `sansPalierRetenues` ; aucun plafond après un zéro). Les lecteurs d'un **FAIT de douleur** restent sur `douleur` : `faits.js` (jours de douleur, séances avec douleur), la carte de reprise (§9.20), la phrase du kiné (I113), `douleurRecente`, `niveauBloque`, la zone à ménager, la mobilité « arrêt mal », « non compté : J'ai mal ». *Reste sur `douleur` aussi : le défaut prudent de la semaine de mesure (§9.32, un fait) ; sous « sans coach » sans douleur, la semaine de mesure se tait comme sous Entretenir.*

**Persistance.** Colonne `sets.sans_coach boolean NOT NULL DEFAULT false` (migration lancée par Claude.ai, jamais par le dépôt ; aucun backfill : le prédicat fait `sans_coach || douleur`). **FACULTATIVE** tant que la migration n'est pas passée (modèle `pente_pct`, `COLONNES_SERIE_FACULTATIVES`) : sans elle la marque vit dans le brouillon local et `sessions.gestes` ; après rechargement ou sur un autre appareil, la série redevient du travail pour le palier.

**Ce qui reste possible.** La demande « + Chauffe » (§9.41 bis) se calcule depuis la 1re charge tapée (`x.surDemande`) ; aucune carte ne se pose d'elle-même. Les trois lignes de départ de l'exercice ajouté (`seriesDeDepartPour`) ne sont pas rognées ici : la personne en supprime une en un geste.

**Invariants.** **I202** une occurrence sans coach, douleur ou non (`x.sansCoach`), n'a aucune ligne du coach, aucun pari, aucun message, aucune carte (reprise, lest, marche, escalier, proposition de chauffes) et aucun calage ; `x.surDemande` reste possible (vérifié dans `verifierDouleur`, `sansCoach(x)` ; I33 reste celui de la douleur). **I203** « Remettre le coach » rend le plan identique à celui d'avant la marque (`verifierPlan` avant/après, test unitaire et banc `sans-coach-pr2`) et ne touche jamais une marque `douleur` (`retirerSansCoach` rend la séance inchangée).

### 9.51 quater Un seul formateur : un nombre, une date, une durée s'écrivent par UNE fonction — décidé le 15/11/2026 (chantier « Un seul formateur », audit des doublons F-01, F-02, F-05, F-10) (I197 à I201)

*Décision d'Aurélien : « une notion = une seule fonction câblée partout, jamais une copie ». Suite de §9.51 bis, point 8 (« les autres formateurs : chantier suivant »). Les mots de la voix du coach ne changent pas ; ce chantier ne change ni une décision, ni un calcul, ni un seuil.*

**1. La cause.** La couche d'affichage avait écrit ses nombres, ses dates et ses durées par une quinzaine de chemins : trois formateurs de tonnes (`rendu.tonnes`, `Bilan.tonnesDuRecap`, `annee.tonnes`), six helpers `kg()` (0, 1 ou 2 décimales, espace sécable ou insécable), des `Math.round(x * 10) / 10` natifs (asymétriques sur les négatifs), le « 1er » géré par 3 formateurs de date sur 10, sept formateurs de durée. Le bloc du mois de Progression disait « 12 t soulevées » ; la story du même mois, « 12,3 t ». Une charge de 127,25 kg s'écrivait « 127,25 kg » au journal et « 127,3 kg » dans la story et l'image de partage (un disque de 0,25 kg disparaissait).

**2. Arrondi d'AFFICHAGE contre arrondi de CALCUL (la ligne qu'on ne franchit pas).** Ce chantier ne touche que ce que l'écran écrit. Un arrondi qui alimente une décision, une donnée écrite ou un seuil est un arrondi de CALCUL et reste où il est : `Moteur.auDixieme` (le pas d'une série d'approche), `arrondiMin` (les minutes d'un plan), `faits.js` (valeur du record au dixième), `moteur.js` (`meilleur.valeur`), `seance.js` (borne d'une colonne de pente), `importhevy.dixieme` (lecture d'un fichier), `plan.js` (message d'un invariant : une erreur de développement, jamais lue par la personne). Chacun est dans la liste blanche motivée de la garde. Un formateur d'affichage ne rend jamais un nombre à un calcul : il rend du texte.

**3. La règle de chaque type** (la convention majoritaire déjà documentée — « 130 kg × 4 » de VOIX-DU-COACH-V1, le commentaire de `Modele` sur l'espace insécable « entre le nombre et kg, autour du × et dans la date » — et la typographie française, §5) :

| Type | Fonction (modele.js) | Règle |
|---|---|---|
| Une charge, un poids, un écart en kilos | `kgTexte(v, { decimales = 2, fixe, plus })` | virgule décimale ; l'arrondi symétrique `arrondi` (jamais `Math.round` natif) ; au plus 2 décimales, zéros finals retirés (0,25 kg se lit 0,25 kg : un disque de micro-charge ne disparaît pas) ; aucun séparateur de milliers (une charge reste sous 1 000 kg ; un volume se dit en tonnes) ; espace INSÉCABLE (U+00A0) entre le nombre et « kg » ; le vrai signe moins U+2212 ; `plus` écrit « + » devant un positif ; `fixe` garde les zéros (« +0,30 kg ») ; vide pour `null`, `''`, `NaN`. `chargeTexte` (la voix : zéro = poids du corps, négatif = aide) l'appelle. Un chiffre DÉRIVÉ (force estimée, tendance de poids) garde la précision que sa spec fixe, passée en paramètre (§9.51 bis : projection au kg, plancher au dixième ; la tendance de poids au dixième fixe) |
| Un volume soulevé | `tonnesTexte(kg)` (`tonnesValeur(kg)` pour un compteur) | en tonnes, TOUJOURS au dixième (« 12,3 t », « 123,4 t », « 0,0 t » jamais écrit : sous 50 kg, « 0 t ») ; espace fine insécable U+202F entre milliers (« 1 234,5 t ») ; espace insécable avant « t ». La règle du récap (la tuile de séance, « 10,1 t soulevées », ECRAN-SAISIE §7 bis) devient celle de tous : Progression, story (mois, saison, année), bilan, plaque, image de partage, fil social |
| Un pourcentage | `pourcentTexte(v, decimales = 0)` | « 71 % » : espace insécable avant « % » (typographie française et usage déjà posé par `moteur.js`, `pente`) |
| Un jour | `jourDit(jour, { annee, mois, nom })` | « 1er nov. » seulement pour le PREMIER du mois, « 2 nov. » ensuite (jamais « 01 nov. ») ; mois abrégés du lexique (`MOIS_COURTS`, « mars », « août » entiers) ou longs (`mois: 'long'`, « 1er novembre ») ; l'année seulement quand `annee` la demande (`true` : toujours ; un nombre : hors de cette année) ; `nom: true` : « lundi 2 nov. » ; espace insécable entre le jour, le mois et l'année. Tous les formateurs de date (`jourMois`, `jourCourt`, `jourNomme`, `jourCourtDeNote`, `plageDeSeance`, `quandTexte`, `jourEtMois`, `dateDeLaMedaille`, `dateCourte`, `importhevy`, `partage-image`, `objectif`, `annee.jourTexte`) gardent leur CONTEXTE (« le 13 sept. », « du 12 avr. au 11 oct. », « il y a… ») et ne dessinent plus le jour : ils l'appellent. `dateCourte` n'écrit plus « 02 oct. 2026 » mais « 2 oct. 2026 » (« 1er nov. 2026 ») |
| Une durée | `formatDuree(secondes)` (+ `heureDite(h, min)` pour une heure du jour) | « 45 s », « 12 min 30 », « 1 h 05 », « 6 h » ; minutes à deux chiffres derrière l'heure ; jamais de secondes au-delà d'une heure ; espaces ORDINAIRES (la spec ne tranche pas : c'est la forme la plus fréquente à l'écran et celle des exemples de la voix, « 1 min 30 », « 12 min 30 » ; une durée peut se couper entre ses groupes, jamais entre le nombre et sa lettre dans une phrase du coach, qui garde son espace insécable). `formatDuree` prend des secondes ; `dureeEnMinutes(min)` des minutes (le chrono d'une séance : « 0 min », « 45 min », « 1 h 03 » — jamais « 0 s »). `dureeDite`, `Bilan.texteTemps` (supprimé), `importhevy.dureeLongue`, les branches « sous l'heure » recopiées de `texteDePartage` et du récap l'appellent. Le chronomètre (`mmss`, « 1:30 ») et le repos d'une liste (`libelleRepos` : « 45 s », « 1:30 ») restent l'horloge d'un repos ou d'une tenue (rendu, inchangé) |
| Le milliers | `nombreGroupe` | espace fine insécable U+202F (inchangé) |

**4. Avant → après** (exemples chiffrés ; la colonne « lit » dit si la personne lit une autre VALEUR que la typographie) :

| Écran | Avant | Après | Lit |
|---|---|---|---|
| Progression, bloc du mois (12 345 kg) | « 12 t soulevées » | « 12,3 t soulevées » | oui, l'unification voulue : un mois, un chiffre |
| Story du mois, récap de séance, fil, plaque | « 12,3 t » | « 12,3 t » | non |
| Story de l'année (123 456 kg) | « 123 t » | « 123,5 t » | oui, même raison |
| Image de partage, story de l'année, charge 0,25 kg près | « 127,3 kg » (127,25) | « 127,25 kg » | oui : plus rien n'est perdu |
| Journal, fiche | « 127,25 kg » | « 127,25 kg » | non |
| Carte sociale `kgSocial`, `kg()` de Progression, poids du corps | « 72,5 kg » (espace ordinaire) | « 72,5 kg » (insécable) | non |
| Le 1er novembre, fiche d'exercice | « 01 nov. 2026 » | « 1er nov. 2026 » | typographie |
| Le 1er novembre, phrase du coach, bilan, importation | « 1 nov. » | « 1er nov. » | typographie |
| Un volume de 12 345,6 kg | « 12 t » / « 12,3 t » / « 12 346 kg » selon l'écran | « 12,3 t » | voir plus haut |
| Une pente de 0 % à 35,5 % | « 35,5 % » (ordinaire ou insécable) | « 35,5 % » (insécable) | non |
| « Dure 6 h 00 » (alerte de séance longue, import), chrono d'une séance à l'heure pile | « 6 h 00 », « 1 h 00 » | « 6 h », « 1 h » | typographie (même durée) |

**5. Sources de la typographie** (consultées le 15/11/2026) : l'Office québécois de la langue française, *Banque de dépannage / Vitrine linguistique — Espace insécable* (https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/8360213/espace-insecable) et sa liste des *Abréviations des noms de mois* (https://vitrinelinguistique.oqlf.gouv.qc.ca/23619/les-abreviations-et-les-symboles/les-abreviations/listes-dabreviations/abreviation-des-noms-de-mois) ; les règles d'écriture des nombres et des symboles « élaborées, pour l'essentiel, par l'Imprimerie nationale de France » (https://axl.cefan.ulaval.ca/monde/regles-4CHIFFRES.htm : « on doit toujours laisser une espace entre le dernier chiffre d'un nombre et la première lettre d'un symbole », « 2 kg », « le 2 février » et non « le 02 février », l'espace pour les milliers) ; les règles d'orthotypographie (https://travail-emploi.gouv.fr/sites/travail-emploi/files/2024-09/Pr%C3%A9sentation-Orthotypo.pdf). Le « 1er » du premier du mois et les mois abrégés sont ceux de BILANS-V1 (« 1er déc., mars, juin, sept. ») et de §9.51 bis, point 4. Aucune règle n'est inventée : là où la spec se taisait (l'espace insécable dans une durée, la précision des tonnes), on a pris la convention la plus fréquente de l'écran (le récap) et on l'écrit ici.

**6. Invariants** (vérifiés par `tests/unit/v2-un-seul-formateur.test.js` ; la garde d'architecture refuse la copie) :
- **I197** — une même charge s'écrit par le même texte sur chaque écran qui l'affiche (fiche, journal, carte sociale, Progression, story, image de partage, poids) : `Modele.kgTexte` ; 0,25 kg reste 0,25 kg ; −0,5 kg écrit U+2212 ; vide pour `null` et `NaN`.
- **I198** — un volume soulevé s'écrit par `Modele.tonnesTexte` : Progression, story du mois, de la saison et de l'année, bilan, plaque, image de partage, récap, fil social disent le même texte pour le même nombre de kilos (12 345,6 kg → « 12,3 t »).
- **I199** — le premier du mois s'écrit « 1er » dans tout formateur de date, jamais « 1 » ni « 01 ».
- **I200** — une durée s'écrit par `Modele.formatDuree` (secondes), `dureeEnMinutes` (minutes) ou `heureDite` (une heure du jour) : une même valeur, le même texte partout.
- **I201** — aucun formateur recopié : ni suffixe « kg » ou « t » écrit à la main sur un nombre, ni `Math.round(x * 10) / 10` d'affichage, ni `getDate()` suivi d'un mois, ni « 1er » hors de `modele.js`, ni liste de mois (garde d'architecture : registre `NOTIONS`, `interditAilleurs`) ; la liste blanche est celle du §2, chaque entrée avec sa raison.

**7. Ce qui n'est PAS fait** (noté, hors périmètre) : les mois en arithmétique (PR « mois », §9.51 ter) ; les pluriels recopiés (F-16) ; les zones de reps du bilan (F-06) ; les autres doublons de l'audit. **Dette notée (phrases du coach)** : les phrases de `moteur.js` qui écrivent « 33 % » ou « kg. » avec l'espace ordinaire restent telles quelles, comme leurs fixtures de simulateur (`cas-49u17`, `cas-49u14`) : les passer par `Modele.pourcent` et `Modele.kg` demande de citer leurs chiffres dans le registre du coach (I26) et de rejouer ces fixtures — une décision à part, avec les mots du coach inchangés. Une seule phrase (le pas d'un cran, `moteur.js` 1727) passe déjà par le formateur. La garde les inscrit dans sa liste blanche, avec cette raison.

### 9.51 quinquies Une seule table des coupures de reps : décrire une série par ses reps — décidé le 15/11/2026 (tour de table « zones de reps », PR A ; aucun changement visible)

**1. Le défaut.** « Série lourde », « force », « mix », « muscle » se coupaient à quatre endroits : `ZONES` et `RANGEMENT` (moteur.js : la prescription), `ZONES_DE_REPS` (bilans.js : force ≤ 5, mix ≤ 8, muscle au-delà), `REPS_LOURDES_MAX` du plan (5, I75) et de `faits.js` (**6**, la fiche d'une barre). Aucune garde ne surveillait ces littéraux : le mot « lourd » changeait de borne d'un écran à l'autre, et le seau « muscle » (9 reps et plus) avalait 71 % des séries des cinq comptes.

**2. La table (PR A).** `Modele.COUPURES_DE_REPS = { lourdMax: 5, milieuMax: 8, hautMax: 12 }`, quatre bandes de DESCRIPTION : `lourdes` (≤ 5), `moyennes` (6 à 8), `hautes` (9 à 12), `longues` (13 et plus). `bandeDeReps(reps)` (`null` pour des reps absentes, nulles ou négatives : aucune bande devinée), `libelleDeBande(cle)` (« 5 reps ou moins », « 6 à 8 », « 9 à 12 », « 13 et plus », fabriqués depuis la table) et `estSerieLourde(reps)` (≤ 5) vivent dans `modele.js`, le seul module que lisent bilans, faits et plan. Les clés disent des reps, jamais un objectif (« force », « muscle » restent ceux du profil).

**3. Description, pas prescription.** La table ne dérive PAS de `ZONES` et le coach ne la lit pas : décrire le passé par une table de prescription réécrirait l'histoire dès qu'une zone est retouchée. Le lien est un TEST (`tests/unit/v2-coupures-de-reps.test.js`) : `lourdMax`, `milieuMax` et `hautMax` sont les bornes hautes de Lourd, Mix et Volume ; le rangement change de zone à `lourdMax` et à `hautMax`. Deux écarts sont connus, nommés dans le test et acceptés : le **8** (description « 6 à 8 », rangement Hypertrophie) et **13-14** (aucune zone de menu, « longues » des deux côtés). Tout autre écart fait échouer le test.

**4. Ce qui ne bouge pas.** `ZONES`, `RANGEMENT`, `ZONES_FORCE`, le générateur (ses cibles 5/7/9/12/15 sont des cibles, pas des zones), les phrases du coach, l'invariant I75 (même valeur 5). Aucun écran ne change : la PR A ne branche aucun lecteur.

**5. La garde (registre `NOTIONS`, `interditAilleurs`).** Aucun fichier hors `modele.js` n'écrit `REPS_LOURDES_MAX`, `ZONES_DE_REPS`, `hautMax`/`lourdMax`/`milieuMax`, ni une comparaison `reps`/`rp` contre 5, 6, 8, 9, 12 ou 13. Trois exceptions nommées, chacune avec sa raison et retirée par la PR qui câble son lecteur : `plan.js` (PR B, même valeur), `bilans.js` (PR C, bilan à quatre bandes, maquette validée avant le code), `faits.js` (PR D, 6 → 5, **faite le 18/11/2026**, §9.51 septies : la liste blanche est vide). Une exception qui ne sert plus fait échouer la garde (§9.51 quater, test 75).

**6. Dette, dite.** Les autres coupures de reps du moteur (`allegerForce`, `haut <= 5`, la phrase « force / mixte » de moteur.js:613, I-numérotés du plan) restent des décisions du coach, hors de cette table ; la garde ne couvre que la DESCRIPTION. Aucun nouvel invariant `I` : le lien est un test, pas une règle de `verifierPlan`.

### 9.51 sexies Le profil de reps du bilan à quatre bandes — décidé le 16/11/2026 (PR C ; maquette « B » validée par Aurélien)

**1. Ce qui change.** Le profil de l'année (et de la saison, du mois : un seul écran, `annee.js`) lit les quatre bandes de la table unique (`Modele.bandeDeReps`, §9.51 quinquies) au lieu des trois seaux `ZONES_DE_REPS` (force ≤ 5, mix ≤ 8, muscle au-delà), supprimés. `sortie.profil` = `{ lourdes, moyennes, hautes, longues, premier, egalite }` : quatre parts entières qui font 100 (`pourcents`, plus grands restes), affichées par le formateur unique `Modele.pourcentTexte`. Les séries à reps absentes ou nulles ne comptent dans aucune bande.

**2. Les mots.** Quatre lignes « 11 % · Force · 5 reps ou moins », « Mix · 6 à 8 reps », « Muscle · 9 à 12 reps », « Longues séries · 13 reps et plus » (fourchettes fabriquées depuis `libelleDeBande`). Le mot est un LIBELLÉ de la fourchette, jamais un verdict : « muscle » ne vaut que 9 à 12, la 4e bande ne dit rien de la charge — jamais « léger » (la charge n'est pas mesurée ; 9 à 12 reps à l'effort ne sont pas légères).

**3. Le titre.** « Surtout muscle, 9 à 12 reps. » : la bande la plus fournie, SEULE en tête (comptée en séries, non en pourcents arrondis). À égalité de séries en tête : « À égalité : 6 à 8 reps et 9 à 12 reps. », un fait sans « plutôt ». Plus de « Plutôt … que … », plus de « Plutôt entre les deux ».

**4. Ce qui ne bouge pas.** Les bornes (5 · 8 · 12), `ZONES`, `RANGEMENT`, le coach. **Dette.** La fiche d'une barre (`faits.js`, « séries lourdes », seuil 6) était la PR D : faite (§9.51 septies). Aucun nouvel invariant `I` : la garde `NOTIONS` (plus aucune exception pour `bilans.js`) et les tests de `v2-bilans` / `v2-annee-ecrans` suffisent.

### 12.1 Ce que le compteur déclenche — et ce qu'il ne déclenche pas

> **Le compteur ne déclenche pas l'action, il déclenche le changement de méthode.**

L'utilisateur n'attend jamais. Le moteur lui donne une consigne **à chaque séance** : une rep de plus, ou un cran de charge (§9.1). Ce que le compteur signale, c'est que **la double progression ne suffit plus sur cet exercice** — ce qui appelle un deload, un changement de zone ou un changement d'exercice.

C'est pourquoi le seuil peut être plus lent qu'une alarme ordinaire : il fait abandonner une méthode qui fonctionne dans la grande majorité des cas. Et c'est aussi pourquoi **rien ne doit paraître bloqué entre-temps** : le §3.7 de l'écran de saisie affiche le chemin parcouru (« 122,5 kg : 4 reps il y a un mois, 6 aujourd'hui »), qui rend le mouvement visible sans attendre un record.

### 12.2 Définition du progrès — la correction décisive

> **Il y a progrès dès qu'un record est battu sur l'exercice : un record de charge, OU un record de reps à la charge courante.**

La v2.2 ne comptait que la charge. Ce compteur déclarait bloqué quelqu'un passant de 4 à 6 reps à 122,5 kg — c'est-à-dire quelqu'un faisant **exactement ce que la double progression lui demande**. Les deux chapitres se contredisaient.

Effet de la correction, mesuré sur les cinq profils :

| Profil | Durée médiane d'un épisode — charge seule | — charge ou reps |
|---|---|---|
| compte A | 5 séances | **2** |
| compte B | 5 | 2 |
| compte C | 6 | 4 |
| compte D | 4 | 2 |
| compte E | 3 | 1 |

Un vrai blocage dure **2 séances en médiane**, pas 5. L'ancien tableau du §12.1 (90 % des épisodes sous 3 séances) était en outre faussé dans l'autre sens : il comptait comme progrès toute montée de charge, **retours d'oscillation compris** — or une montée sur deux chez le profil assidu est un retour, pas un record (§9.1.3). Il voyait du progrès partout et concluait à des plateaux courts.

### 12.2 bis Sous consigne — corrigé le 25/09/2026 (chantier 49)

Le §12.2 a été écrit avant le moteur du chantier 48 : il compte la meilleure série, quand le moteur avance sur le **niveau validé** (§9.2). Deux définitions de « progresser », c'est la duplication que le CADRAGE §2 undecies interdit.

> **Il y a progrès quand le palier monte, ou quand le niveau validé monte au même palier — la même fonction que celle de la consigne. Un test tenu dans la zone (§9.7) compte aussi, s'il fait mieux que le meilleur test précédent. Le tout se juge contre le meilleur (palier, niveau) depuis la dernière remise à zéro, jamais contre les records de toute une vie.**

**Quelles séances comptent.** Seulement celles qui ont reçu une consigne **et** où elle a été suivie : les séries au palier proposé faites à la charge proposée, ou au-dessus. Une séance faite sous la charge proposée n'est **ni un progrès ni une stagnation** : le compteur se tait. Faire plus que demandé sans progresser, c'est avoir essayé ; faire moins, c'est une consigne non tentée, qui ne dit rien de la méthode. Cette frontière n'est pas celle de l'observation (§9.11), qui ne compte les reps qu'à la charge exacte : les deux répondent à deux questions différentes — « le pari du moteur a-t-il été vérifié ? » et « la personne a-t-elle au moins tenté la consigne ? ».

**Par exercice et par zone**, pas par format. Le format n'a que trois cases : des séries de 11 et de 15 tombaient dans la même, et un 66 × 11 bloquait tout ce qui suivait à 15 reps (extension jambes du compte A : 41 séances de stagnation fictive, 13 par zone). Un changement de zone est un bloc (§9.10) et remet le compteur à zéro. **La zone d'une séance se lit à sa fin** — une seule fonction pour le report (§9.10), le compteur et le repli de l'escalier : une zone changée pendant la séance est celle de cette séance (précisé le 06/10/2026, relevé 54-0 : le compteur et le repli la lisaient au début, le report à la fin). La zone **d'aujourd'hui**, pour la séance qui commence, reste la zone en vigueur maintenant. **Une séance sans heure de fin** (6 des 22 séances du compte A en septembre 2026, importées de Hevy) **finit 3 h au plus après son début, et jamais après le début de la suivante** (précisé le 06/10/2026) : sans cette borne, une zone changée entre deux séances comptait pour la précédente.

**Remises à zéro** : une reprise après coupure (§9.9, la même règle que la consigne), un changement de zone.

**Deux pièges trouvés en rejouant.** Compter tout test réussi faisait passer pour un progrès le même test refait à l'identique, séance après séance. Et sans le test, la fausse alarme type revenait : presse d'Aurélien, 275,7 kg avec un test à 295,7 × 12, compteur à 14 parce que 275,7 avait déjà été son palier des mois plus tôt.

**Mesure** (rejeu de la consigne sur les cinq historiques, réglage Normal) — chance qu'un exercice reparte seul dans les deux séances suivantes, selon les séances déjà passées sans progrès :

| Séances bloquées | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Repart seul | 53 % | 45 % | **40 %** | **30 %** | 28 % | 29 % | 25 % | 27 % |

| | 3 blocages sur 4 durent au plus | Exercices à 4 ou plus à l'ouverture |
|---|---|---|
| compte A | 3 séances | 7 sur 38 |
| compte C | 3 | 2 sur 32 |
| compte D | 2 | 1 sur 38 |
| compte B | 2 | 1 sur 11 |
| compte E | 1 | 0 sur 17 |

Ne compter que les séances suivies retire 28 % des déclenchements (177 → 128). **Réserve** : ces historiques n'ont jamais reçu de consigne. Une séance « suivie » y est une coïncidence de charge, pas une intention : les chiffres bornent ce que le coach aurait pu déclarer, les premières semaines réelles diront ce qu'il déclare.

### 12.3 Le seuil est un choix, pas une découverte

Chance qu'un exercice reparte seul dans les deux séances suivantes, selon le nombre de séances déjà passées sans aucun progrès (tous profils) :

| Séances bloquées | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Repart seul | 47 % | 40 % | **32 %** | 30 % | 33 % | 30 % | 25 % | 25 % |

> **La courbe s'aplatit dès la troisième séance et ne décroche plus.** Il n'existe aucun point où la donnée dirait « maintenant c'est bloqué pour de bon ». Attendre au-delà de 3 séances n'apporte **aucune information supplémentaire** — c'est du délai pur.

Le seuil n'est donc pas déductible. C'est un arbitrage, et il est tranché du côté du coaching.

### 12.4 Borne opérationnelle

> **Déclenchement à 4 séances consécutives sans aucun progrès** (ni rep, ni kilo), par exercice et par format.

Trois raisons. L'information est stabilisée dès 3 séances, donc attendre plus ne fiabilise rien et coûte des semaines. Une séance de marge au-delà, parce que la performance journalière varie pour des raisons étrangères à l'entraînement — 3 séances est encore dans le bruit (le seuil de 4 est **décidé** sur la mesure maison, la courbe 40 % → 30 % entre 3 et 4 séances du §12.3-12.4, pas démontré par une étude ; le « ±18 % (Jovanovic & Flanagan 2014) » qui figurait ici n'a pas été retrouvé, audit du 28/10/2026, C-F2). Et sur un exercice pratiqué tous les cinq jours, 4 séances font environ trois semaines, l'ordre de grandeur retenu par les coachs pour un plateau.

**Coût assumé : 30 % des déclenchements auraient repris seuls.** Acceptable parce que le déclenchement n'est pas une alarme mais une proposition de piste. L'erreur inverse — laisser quelqu'un bloqué un mois de plus pour préserver un taux de justesse — est bien plus coûteuse.

**Confirmé sous consigne le 25/09/2026** (§12.2 bis) : la courbe ne reste plus plate, elle **décroche entre 3 et 4 séances** (40 % puis 30 % de reprises seules). Le seuil de 4 n'est plus seulement un arbitrage, la mesure le soutient. Les programmes pour débutants réagissent plus tôt (GZCLP change de schéma dès la séance qui suit un échec ; le 5×5 baisse la charge après trois échecs) : une borne calée sur des peu entraînés, que le pratiquant assidu n'a pas à reprendre. Ce que la comparaison enseigne vaut pour l'escalier : sa première marche doit être légère.

Le seuil est une constante, pas un percentile personnel. Le 9-sur-10 par utilisateur donnait 23 séances chez le profil assidu, soit près de quatre mois sur un exercice : attendre la certitude quand elle n'apporte rien.

### 12.5 Le compteur est en séances, pas en jours

La corrélation entre l'écart médian entre séances et la durée des épisodes est de **−0,006** sur 50 exercices. Un exercice fait tous les 2 jours et un fait tous les 10 jours ont le même seuil.

> **Ce qui fait progresser, c'est la séance, pas le calendrier.**

**Note du 13/11/2026 (PR 4b, O18 — refusée, sans enjeu).** Le plafond après un zéro (§9.42 bis) compte ses deux séances en jours civils distincts avec au moins une série de travail, et exclut les décharges (`decharge` lue par la date) : même fragilité que `periodesAllegees` (le jour civil, pas la séance), laissée telle quelle ; aucune correction.

### 12.6 Reset après coupure — confirmé par la mesure

> **Le compteur repart à zéro si l'écart depuis la séance précédente dépasse 3× l'écart habituel de cet exercice.**

Écart habituel = médiane des **8 derniers** écarts entre séances sur cet exercice (§9.9, une seule définition). Couché : 7 jours → reset à 21 jours. Sur l'ensemble, écart médian 4 jours, 90ᵉ centile 19 jours ; **14,5 % des séances suivent une coupure ainsi définie**.

Effet mesuré : le reset abaisse le taux de reprise spontanée de 4 à 5 points sur toute la plage utile. Il fait donc bien son travail — mais **pas celui qu'on lui prêtait** : il n'explique pas la bosse observée à 6 séances dans la mesure charge-seule, qui lui survit. Après trois semaines sans toucher un mouvement, ne pas progresser n'est pas un blocage, c'est une reprise.

*Delta 16/11/2026 : sans rythme (une seule séance antérieure, écart habituel `null`), il n'y a pas de « 3 × l'écart habituel » ; la coupure se réduit à une absence strictement supérieure à 84 jours (reprise longue, §9.9). Les appelants du compteur (`compteurDeCalcul`) héritent de `repriseDe` : une reprise remet le compteur à zéro (§12.9, « une reprise n'est pas une stagnation »), donc la règle est cohérente.*

### 12.7 Point clos le 25/09/2026

La mesure charge seule montrait une remontée de la reprise spontanée autour de 6 séances, qui résistait au reset après coupure. **Elle disparaît avec la définition du §12.2 bis** : c'était un artefact de la mesure charge seule, qui comptait comme progrès les retours d'oscillation. Rien à expliquer de plus.

### 12.8 Sous consigne — décidé le 19/09/2026, détaillé au chantier suivant

- **Le compteur ne compte que les séances qui ont reçu une consigne, et où elle a été suivie** (précisé le 25/09/2026, §12.2 bis). Un historique sans consigne ne dit pas si la personne a essayé ; une consigne non tentée non plus.
- **Le seuil ne s'adapte pas, les mots si** (tranché le 25/09/2026). Le déclencheur reste 4 séances pour tout le monde (§12.4). Ce qui s'adapte, c'est la phrase : « plus long que d'habitude pour toi » ne se dit **que si c'est vrai pour cette personne** — au moins 3 de ses blocages sur 4, terminés sous consigne, ont été plus courts que le seuil. Sans assez de blocages sous consigne (moins de 8, choix produit), la phrase reste neutre : « 122,5 kg × 6 reste ta meilleure charge de travail depuis 4 séances. » (Le mot est précisé le 02/10/2026 : « ton meilleur » prêtait à confusion avec le « Record de charge » de la page d'exercice, qui est la série la plus lourde, essai compris ; le compteur parle de la **charge de travail**, l'expression de la voix du coach.) **Elle cite le meilleur (palier, niveau validé) depuis la dernière remise à zéro, jamais la charge du jour** (corrigé le 30/09/2026) : le compteur mesure le temps écoulé depuis ce meilleur, et la charge du jour peut osciller sous lui (au rejeu : « 88 kg ne bouge plus depuis 5 séances » alors que 88 kg n'avait été fait qu'une fois). Au rejeu, la phrase aurait été vraie chez les cinq profils (§12.2 bis) ; c'est un constat sur eux, pas une garantie.
- **Pourquoi ne pas le calculer sur l'historique** : mesuré (banc M4), 8 exercices du compte A dépasseraient déjà le seuil à l'ouverture (extension jambes 13 séances, presse 10, curls 10, tirage poitrine 7…).

### 12.9 Le compteur dans l'app — câblé le 30/09/2026 (chantier 49)

> **Le compteur est un fait calculé une fois, dans le plan unique, à l'ouverture de chaque exercice ; l'écran le lit.**

- **Quelles séances comptent.** Seulement celles qui **ont reçu une consigne** — dans l'app : une séance qui porte **au moins un pari** sur l'exercice (table `predictions`) — **et** où elle a été **suivie** (séries au palier à la charge proposée ou au-dessus, §12.2 bis). Les séances importées ou d'avant le coach ne comptent pas (§12.8 : pas de calcul sur l'historique).
- **Ce qui se calcule** : par exercice et par zone, le meilleur (palier, niveau validé) depuis la dernière remise à zéro, le nombre de séances suivies sans progrès depuis lui, et les blocages terminés (pour « plus long que d'habitude »). Le niveau est celui du §9.2, chute exclue (§9.2 bis).
- **Ce qui s'affiche** : à **4 séances ou plus**, une phrase grise dans l'en-tête de l'exercice, à l'ouverture, et une ligne dans la feuille « Pourquoi ». Sous 4, rien. La phrase est la même dans toutes les phases : ce que la phase change, c'est la réponse de l'escalier (§9.16, §14), câblé à part.
- **La remise à zéro vaut dès l'ouverture** (précisé le 30/09/2026, #343) : si la séance qui s'ouvre est une **reprise** (§9.9 : la consigne du jour est une reprise) ou **change de zone**, le compteur est à zéro **à l'ouverture** — pas de phrase. Une reprise n'est pas une stagnation, même quand les séances d'avant en étaient une.
- **Le meilleur test se retient à chaque séance où un test est tenu dans la zone** (précisé le 30/09/2026, #343), **même quand le progrès de la séance vient du palier** : sinon, le même test refait à l'identique passe pour un progrès (§12.2 bis).

- **La charge proposée, pour juger qu'une séance est suivie** (précisé le 01/10/2026, #344) : celle de la ligne de la consigne ; **sans ligne basse** (toutes les séries à la charge haute, état « rejoint »), **celle de la ligne haute**. Une séance faite sous la charge proposée n'est pas suivie : ni progrès ni stagnation.
- **La présence, pour la reprise** (rappel de §7.6) : l'écart habituel et la dernière présence comptent **toutes** les séances datées de l'exercice, y compris une séance faite uniquement de chauffes ou de séries ratées.

- **Rien d'autre ne change** : ni la consigne, ni les paris, ni la réaction. Le compteur ne déclenche que des mots, jusqu'à l'escalier.
- **Référence** : `coach49.py` (`deroule_compteur`, `phrase_compteur`) ; cas `cas_compteur49.json`.


---

## 12 bis. L'ordre des exercices dans la séance — chantier ouvert le 11/09/2026

Le moteur lit aujourd'hui **chaque exercice isolément**. Il ne sait pas qu'un écarté suit un
développé couché, donc il lit une charge basse comme une régression alors que c'est de la
fatigue accumulée **sur le même muscle**.

> **Deux exercices qui se suivent sur le même muscle fatiguent plus que si un autre muscle
> s'intercale.** Le moteur doit le savoir avant de conclure quoi que ce soit sur une charge.

### 12 bis.1 L'information est déjà là

`sets.rang` donne l'ordre, `exercises.muscles_primaires` donne le muscle. Croiser les deux
donne la **séquence de sollicitation** d'une séance. Rien à ajouter au schéma, rien à
demander à l'utilisateur.

### 12 bis.2 Trois usages, par ordre d'utilité

**1 — Ne pas se tromper.** Une charge basse sur un exercice placé en cinquième position n'est
pas comparable à la même charge en ouverture. C'est de la **non-contradiction**, c'est-à-dire
le rôle que le moteur s'est donné (§11 du banc d'essai).

**2 — Comparer ce qui est comparable.** Un couché en ouverture et un couché après quinze
séries de pectoraux sont deux contextes différents. Le palier et la cible devraient en tenir
compte.

**3 — Proposer un ordre.** Le plus ambitieux, et le dernier. Suppose les deux premiers acquis.

### 12 bis.3 La mesure à faire AVANT toute règle

> **Hypothèse à vérifier sur les cinq profils : la charge tenue baisse-t-elle réellement
> selon la position dans la séance et la proximité musculaire de ce qui précède ?**

C'est exactement le type d'hypothèse qui paraît évidente et que la mesure contredit — comme
l'e1RM-PR (§9.5) ou la règle 2-pour-2. **Aucune règle ne s'écrit avant ce chiffre.**

Ventilation attendue : position dans la séance · nombre de séries déjà faites sur le même
muscle primaire · présence d'un exercice intercalé sur un autre muscle.

### 12 bis.4 La limite doctrinale

> **Décrire, pas réordonner.** « Cette charge est basse parce que le muscle était déjà
> fatigué » décrit. « Réorganise ta séance » impose une organisation — donc la vie de la
> personne, ce que `CADRAGE-V2.md` interdit.

L'usage 3 ne pourra être qu'une **proposition de routine**, jamais un reproche sur une séance
passée.

### 12 bis.5 Place dans l'ordre des chantiers

**Après** le moteur de base et son écran, **avant** la construction de programmes.

C'est un raffinement de ce que le moteur lit, pas une fonctionnalité séparée : il n'a de sens
qu'une fois que le moteur parle, et il conditionne tout ce qui touchera à la construction
d'un programme — dont l'ordre des exercices est la première question.

---

## 13. Contrôle des exercices frères

> **Avant de signaler un blocage, l'app vérifie si un exercice du même pattern progresse.**

Si oui, le message change de nature : ce n'est plus « tu bloques », c'est « ta barre tient pendant que tes haltères montent ».

### 13.1 Le muscle limitant reste descriptif

La v1.1 proposait de désigner un maillon faible par soustraction. **Retiré.** La stagnation est un signal ambigu qui peut vouloir dire cinq choses opposées : c'est le maillon faible, c'est ce qui vient d'être corrigé et repart tout juste, c'est un exercice de fin de séance à faible volume, c'est une butée matérielle, ou c'est un muscle qui attend que les autres rattrapent. Les données ne distinguent pas ces cas.

> **L'app affiche côte à côte ce qui monte et ce qui stagne. Elle ne conclut pas.** Le tableau pose une question, il n'y répond pas.

Réserve affichée avec le tableau : les exercices ne sont pas comparables à égalité — place dans la séance, volume, matériel.

### 13.2 Le tap « où ça bloque » est définitivement retiré

Proposition initiale : demander en un tap si la barre bloque en bas (→ pectoraux) ou au verrouillage (→ triceps). **Réfuté par la littérature :**

- Le point de blocage est déterminé par la **géométrie du système**, pas par la force des muscles (modèle à chaîne articulée, *JFMK* 2025).
- Ce qui sort le lifter du blocage, ce sont les pectoraux et les deltoïdes, pas les triceps (van den Tillaar 2013).
- **Là où la barre s'arrête n'est pas le point le plus faible** — celui-ci est déjà passé (Sheiko Gold).
- Le point est détectable, mais uniquement par la vitesse de la barre. Rien dans la charge et les reps ne le donne.

### 13.3 La famille comme niveau de repli — mesuré le 10/09/2026

Le §13 servait jusqu'ici à nuancer un message de blocage. Une seconde fonction, plus structurante, est confirmée par la mesure : **la famille est le niveau de calcul quand l'exercice seul est trop rare.**

Part des séance-exercices couvertes par un historique d'au moins 8 séances, selon le niveau d'agrégation :

| Profil | Par exercice | Par famille | Exercices → familles |
|---|---|---|---|
| compte A | 97 % | 99 % | 151 → 57 |
| compte B | 89 % | 95 % | 62 → 32 |
| compte C | 86 % | 95 % | 100 → 42 |
| compte D | 84 % | **97 %** | 93 → 40 |
| compte E | 75 % | **93 %** | 68 → 36 |

Le repli famille rattrape **jusqu'à 18 points** chez le profil le plus dispersé. Les 5 à 7 points restants sont les essais uniques — rien à rattraper, c'est le coût normal de l'exploration.

**Piège de comptage à ne pas refaire.** En comptant des *exercices* plutôt que des *séances*, la dispersion paraît catastrophique : sur le compte E, 21 exercices sur 68 n'ont été faits qu'une fois, et le compte D ne réalise que 34 % de ses séances sur des exercices vus plus de 20 fois. En séances réelles, la couverture est de 75 à 97 % avant même le repli famille. **Un exercice essayé une fois pèse une séance, pas un tiers du catalogue.**

### 13.4 La rotation d'exercices n'a pas d'effet mesurable sur la progression

Hypothèse testée puis **écartée** : se disperser sur beaucoup d'exercices coûterait des gains, et le moteur aurait à conseiller un recentrage.

Progression annuelle de la charge, exercices d'au moins 6 séances sur au moins 120 jours :

| Profil | Piliers (>20 séances) | Accessoires (6-20) |
|---|---|---|
| compte A | +16,3 %/an | +16,0 % |
| compte B | +46,0 % | +26,8 % |
| compte C | +36,6 % | +44,9 % |
| compte D | +23,6 % | **+46,6 %** |
| compte E | **+94,4 %** | +25,1 % |

Deux profils progressent mieux sur leurs piliers, deux sur leurs accessoires, un à l'identique. **Aucune direction commune.** Biais à signaler par ailleurs : un accessoire démarre souvent à charge basse, donc son pourcentage part d'un petit dénominateur et gonfle mécaniquement — le +94 % sur cinq exercices n'est pas interprétable.

> **Rien à conseiller sur la sélection d'exercices.** La rotation existe et est massive (un exercice donné est absent de deux semaines actives sur trois), mais elle ne se paie pas en progression et ne prive pas le moteur de matière. Chantier fermé sans règle nouvelle.

Ce que la mesure valide, en revanche : deux populations d'exercices existent bel et bien, séparées par leur durée de vie — **environ 200 jours pour un accessoire contre 720 pour un pilier sur le compte A, 93 contre 304 sur le compte B**, un facteur trois à quatre chez tous. Cette séparation justifie le repli famille du §13.3 ; elle ne justifie aucun conseil.

### 13.6 Les frères dans l'app — câblés le 02/10/2026 (chantier 49)

> **Quand un exercice est bloqué et qu'un frère progresse pendant ce temps, le coach le montre côte à côte, sans conclure ; l'escalier propose sa marche comme d'habitude.**

- **Frères** : les exercices de même `mouvement` au catalogue (`exercises.mouvement`, migration `v2_053`). `NULL` = sans frère. Plus fin que la `famille` (affichage, repli de calcul §13.3).
- **Le blocage** court depuis le dernier progrès de l'exercice bloqué (§12.2 bis). **Un frère progresse pendant le blocage** s'il a un progrès strictement après ce début et avant la séance, **et si son meilleur (palier, niveau validé) a augmenté** — un test tenu qui ne change pas le meilleur n'a rien à montrer. Plusieurs : le progrès le plus récent, puis l'ordre alphabétique. Ses verdicts sont ceux du compteur (§12.9), par la même fonction.
- **La phrase** suit celle du compteur, en gris, chaque fois qu'elle s'affiche (4 séances ou plus) : « Pendant ce temps, Développé couché (haltère) : 40 kg × 10 → 42 kg × 10. » — **sans flèche** si le frère n'a pas de séance avant le blocage, **ou si son « avant » est dans une autre zone** : « Pendant ce temps, Développé couché (haltère) progresse : 42 kg × 10. » **Entre deux zones, le palier doit avoir monté** (revue des règles, 19/11/2026) : un « avant » d'une autre zone à une charge égale ou plus lourde (100 kg × 5 en Lourd → 80 kg × 10 en Hypertrophie) n'est pas un progrès, la phrase se tait ; 50 kg × 20 en Volume → 80 kg × 8 en Séries longues reste « progresse » (cas F006). Elle passe par le formateur unique (§20 bis) : « avant » et « maintenant » sont des faits passés.
- **La marche de l'escalier reste proposée** (§14) : le transfert d'une variante à l'autre est partiel et asymétrique, et le coach ne conclut pas (§13.1). La personne décide.
- **Pas de cousins** dans les messages : entre mouvements différents, le transfert est plus faible encore (§13.5).

#### 13.6 bis La même famille, dans « Remplacer » — décidé le 11/10/2026 (67A)

> **Les frères d'abord ; puis, au plus 5, les exercices de la même famille.** Les coachs remplacent par schéma de
> mouvement (NSCA ; les mouvements de base de Dan John) ; un frère garde presque le même travail, un exercice de la
> même famille à peu près — d'où l'ordre.

- **Deux niveaux au catalogue.** `mouvement` (les frères, §13.6) : le même mouvement, les mêmes muscles principaux.
  `schema_mouvement` (la famille, `v2_074`) : pousser à l'horizontale, pousser vers le haut, tirer à l'horizontale,
  tirer vers le bas, s'accroupir, se pencher en avant ; les isolations par muscle (mollets, biceps, triceps, épaules
  côté / arrière / avant, pectoraux, quadriceps, ischios, fessiers, adducteurs, abducteurs, abdos, avant-bras,
  trapèzes). Chaque mouvement tient dans une seule famille. `NULL` : jamais proposé par la famille — **une habileté
  (`habilete`), une technique à part (maintien, négative, scapulaire, walkout), un doublon désactivé, ce qui n'est
  pas de la musculation (burpee, épaulé-jeté), la prévention (rotations externes, bird dog, superman)** — C.
- **Où** : seulement la feuille « Machine prise » / « Remplacer » (la séance, l'éditeur de routine, l'aperçu du
  programme). **Jamais** dans un calcul : les variantes à la barre du bilan, la barre lourde du générateur, les
  supersets, le frère qui progresse et l'escalier lisent les frères (`mouvement`), et eux seuls.
- **Lesquels** : `Modele.cousinsDe(index, slug)` (la seule lecture de `schema_mouvement`) — même famille, ni
  l'exercice lui-même ni un de ses frères ; rangés comme les frères (`Seance.freresProposes` : le déjà fait d'abord,
  le plus récent d'abord, le hors matériel après, ceux déjà là à la fin), les écartés à la fin, **puis les 5
  premiers**. Le catalogue garde le reste (« Chercher dans le catalogue »).
- **L'écran** : sous les frères, un intitulé « Même famille », puis chaque exercice avec son nom seul (sans « Un
  frère : ») et la même sous-ligne (« Dernière fois : … » ou « Première fois ici » ; « écarté · » devant). Sans frère,
  la phrase « Pas de frère au catalogue pour cet exercice. » reste, puis la famille. Sans frère ni famille : rien ne
  change.
- **« Je n'en veux pas »** dans l'aperçu du programme et « Plus tard » ne changent pas : ils ne lisent que les frères.

**Référence** : `coach49.py` (`frere_qui_progresse`, `phrase_frere`) ; cas `cas_freres49.json`.


### 13.5 Transfert isolation → polyarticulaire

Aucune source ne valide la démarche. La littérature dit « identifie tes points faibles », jamais comment les détecter à partir de données, et le principe de spécificité limite le transfert. Reste le tableau descriptif, rien de plus.

---

## 14. L'escalier — une marche à la fois

> **Tranché le 25/09/2026 (chantier 49) : l'escalier lit d'abord le contexte, puis propose une marche — une seule, jamais deux.** Un blocage vient rarement d'une seule cause ; la même réponse ne convient pas à tous les blocages.

**Deux contextes, lus sur ce que l'app voit déjà.**
- **Blocage généralisé** : au moins deux **autres** exercices de la personne ont leur compteur à 4 ou plus sur une séance des 7 jours **antérieurs**, le jour même compris — la proposition arrive à l'ouverture de la séance et le moteur ne lit jamais l'avenir (§9.12 ; précisé le 25/09/2026, #319). Signe probable d'une fatigue globale.
- **Blocage isolé** : sinon. Le contrôle des frères (§13) reste fait d'abord : si un exercice du même pattern progresse, le message change de nature (« ta barre tient pendant que tes haltères montent »).

**Blocage généralisé → alléger, une fois pour la séance.** Une seule proposition, à l'ouverture de la séance, pas une par exercice : **une semaine allégée**, pendant 7 jours. Acceptée, c'est **une décharge déclarée** (§9.10) : ni stagnation ni coupure. **Son format, tranché le 25/09/2026 après confrontation à la littérature :**

| | Semaine normale | Semaine allégée |
|---|---|---|
| Exercices, zone, format | ceux de la routine | **les mêmes** |
| Séries de travail | *n* | **60 % arrondi au plus proche**, au moins une : 1 → 1, 2 → 1, 3 → 2, 4 → 2, 5 → 3, 6 → 4 |
| Charge | le palier | **la même** : garder l'intensité est ce qui garde la force |
| Reps | la consigne | **2 de moins que la visée**, jamais moins d'une, loin de l'échec |
| Test, montée en séance (§9.14) | oui | **non** : rien ne monte cette semaine |

Le coach **dit** la consigne allégée (« 125 kg, vise 3 · 2 séries ») : sans elle, chacun baisse la charge à l'instinct — précisément ce qu'il ne faut pas faire. Appui : l'intensité est la variable clé pour garder force et muscle quand le volume baisse fortement (Spiering et al. 2021) ; les coachs réduisent le volume d'une décharge par moins de séries, de reps ou de séances (Bell et al. 2023, consensus Delphi) ; en sport de force, pour la décharge, une baisse de volume de 25 à 45 % (besoin faible), 40 à 60 % (moyen) ou 60 à 90 % (fort), intensité gardée, ou baisse de charge d'environ 10 % en gardant les reps, ou charge gardée avec plus de reps en réserve (Bell et al. 2025). **Le coach suggère, il ne demande pas pourquoi** (décidé par Aurélien le 25/09) : pas de question sur la semaine, le sommeil ou le stress ; une carte, deux réponses. **Fréquence mesurée** (`mesure_escalier49_generalise.py`, sur les 7 jours antérieurs, une proposition par épisode) : compte A 7 fois en 169 semaines (environ 2 par an), compte C 3 en 145, compte D 1 en 69, compte B 1 en 50, compte E 0 — un filet rare, pas un rythme ; les décharges planifiées relèvent du chantier programmes.

**Blocage isolé → stimuler cet exercice, selon sa zone.**
1. **Zones muscle** (hypertrophie, volume, séries longues) : **une série de plus** (environ +20 % sur l'exercice), si la règle de volume laisse de la place sur le muscle ; sinon, marche suivante. **« Laisse de la place »** : sur chaque muscle primaire, la moyenne des 3 dernières semaines actives ne dépasse pas les trois quarts de ses moyennes habituelles — symétrique du premier quart de REGLE-VOLUME, qui en sera la source (décidé le 25/09/2026). **La série de plus passe par la consigne** (*n* + 1 séries couvertes), jamais par le bouton « + Série », et **dure jusqu'au prochain progrès de l'exercice** : ensuite, la routine redevient celle de la personne (décidé le 25/09/2026). **Zones force** (lourd, mix) : **changer de schéma de reps** — la seule marche qui pose une question, parce qu'elle change ce que la personne entraîne ; plus de séries aide peu la force.
2. **Redescendre au dernier palier tenu** (§14.2).
3. Au-delà : le coach se tait sur cet exercice et le signale dans le constat de fin de bloc, sans alarme.

**Toujours.** Un levier à la fois ; la marche suivante seulement au déclenchement suivant (4 nouvelles séances suivies sans progrès) ; une marche refusée n'est pas retentée **avant le prochain progrès de l'exercice** (§14.3), le coach passe à la suivante au déclenchement d'après ; **après une semaine allégée refusée ou sans effet, le déclenchement suivant passe à l'escalier isolé, exercice par exercice** (précisé le 25/09/2026, #319). **Chaque proposition est un pari** dans `predictions` : elle affirme **« débloqué avant le prochain déclenchement »** (1 ou 0) ; refusée, elle s'écrit aussi, avec `reponse : refusee` dans son fondement, et **n'est jamais observée** — le refus est enregistré par le pari lui-même (précisé le 01/10/2026 : une observation « autre chose tenté » suppose une série, ce pari n'en a pas). **Identifiant sans rang**, dans un espace de noms à part : le même UUID v5 que les paris de consigne, calculé sur `escalier|séance|exercice|marche` (exercice vide pour la semaine allégée) — il ne peut jamais rencontrer l'identifiant d'un pari de consigne. Son observation ne se rattache à aucune série : la contrainte `predictions_observation_coherente` l'autorise **pour `module = 'escalier'` seulement** (migration `v2_052`, décidée par Aurélien et appliquée le 01/10/2026). La proposition d'une série de plus ou de moins est une **proposition de structure** : la routine reste celle de la personne, qui décide.

**Ce qui n'est pas tranché** : le réglage des marches selon la vitesse de progression de l'exercice (prise vide : les données ne permettent pas de trancher). *La forme de la semaine allégée et de la carte est tranchée le 01/10/2026 (maquette v4, §14.4).*

**Mesure** (cinq historiques, 112 blocages suivis d'au moins 3 séances ; débloqué = le maximum estimé, en coulisse, dépasse de 2 % le meilleur des 8 séances d'avant, dans les 8 séances d'après) :

| Réponse dans les 2 séances suivantes | Blocage isolé | Blocage généralisé |
|---|---|---|
| Rien | 21 sur 100 (14) | 43 sur 100 (21) |
| Une série de plus | **62 sur 100** (8) | 25 sur 100 (8) |
| Une série de moins | 0 sur 100 (4) | **53 sur 100** (17) |
| Charge baissée | 25 sur 100 (8) | 62 sur 100 (8) |
| Pause | 75 sur 100 (8) | 43 sur 100 (7) |

*Rejoué le 25/09/2026 sur les 7 jours antérieurs (#319) ; la première version regardait 7 jours autour — la conclusion ne change pas.* Le blocage généralisé est le plus fréquent (65 sur 112 ; 48 sur 70 sur le compte A). **Cases de 4 à 26 cas : des tendances, pas des lois** ; le changement de schéma (9 cas, 22 sur 100) n'est pas jugeable, la mesure est biaisée contre lui (le maximum estimé se calcule plus haut sur les séries longues). **Descriptif seulement** : personne ne change de méthode au hasard, et la mesure ne dit jamais « fais X parce que ça a marché ».

**Confrontation.** Coachs : décharger quand plusieurs exercices calent ensemble (échauffements lourds, articulations irritées, motivation en baisse), corriger l'exercice quand il cale seul ; un levier à la fois ; vérifier d'abord technique, sommeil, alimentation, stress ; une décharge réduit le volume de 30 à 50 % une semaine, mêmes exercices. Science : environ +20 % de volume par rapport à l'habitude a mieux fait grossir le muscle de pratiquants entraînés (Scarpelli et al. 2022), sans avantage à une hausse brutale (+120 %, 2026) ; pour la force, un groupe qui gardait son volume a le plus gagné au maximum — d'où « changer de schéma » plutôt que « une série de plus » en zone force. Décharges des pratiquants sérieux : environ 6 jours toutes les 5 à 6 semaines, aussi quand la performance cale (Rogerson et al. 2024).

*L'échelle d'origine, remplacée ci-dessus le 25/09/2026, est conservée pour mémoire.*

| # | Marche | Ce que ça change | Statut |
|---|---|---|---|
| **1** | **Rien** | des reps sont encore gagnées | — |
| **2** | **Accepter la décroissance** | le palier se valide sur un profil descendant au lieu d'exiger un plateau plat | Choix produit |
| **3** | **Déplacer une série lourde vers l'assistance** | 3 séries lourdes + 1 série d'assistance en plus. Même compte de séries, moins de fatigue | Soutenu (§14.1) |
| **4** | **Redescendre au dernier palier validé en entier** | charge mesurée dans l'historique, pas un pourcentage | Choix produit assumé |
| **5** | **Changer de format** | change *ce que* l'utilisateur entraîne | **Seule marche où l'app demande** |

> **Delta du 09/12/2026 (décisions 162 et 185) — LE SEUIL DE L'ESCALIER SUIT LE RYTHME DE L'EXERCICE (Q27, I283).** Jusqu'ici, « ça stagne » se disait après **4 séances** sans progrès pour tous, les marches à 4, 8, 12 : à deux séances par semaine, c'est deux semaines de ligne plate. **Règle** : `N = max(4, ⌈21 jours ÷ l'écart habituel de l'exercice⌉)`, l'écart habituel étant celui de `repriseApres` (`ecartHabituel`, médiane des 8 derniers écarts en jours civils distincts des séances de l'exercice) ; les marches suivantes à `n × N` (la 2e à 2N, l'alléger à 3N). UNE fonction, `Moteur.seuilDeStagnation(ecart, debutant)` ; le compteur la porte (`compteurDe(…).pas`, figé avec la consigne : `compteurFige`) et tout le reste la lit par `Moteur.pasDuCompteur` : la phrase du compteur (« … depuis N séances »), l'ouverture du repli, d'alléger et du frère, `estDeclenchement`, `nIsole`, `declenchementsRepondus`, `marcheAuPlafond`, la carte de la semaine allégée (« aucun n'a progressé depuis N séances », N = le plus bas des seuils cités), `autresAvancent`, la ligne du repos d'un gros mouvement (I76) et les observations (`observationMarche`, `observationPlafond`, `observationSemaineAllegee`, qui lisent le seuil ÉCRIT avec le pari : `fondement.pas`, 4 pour un pari d'avant, ce qu'il était). Pour les AUTRES exercices du blocage généralisé (dont le compteur n'est pas rejoué), `Moteur.pasDesCompteurs` lit le rythme des séances de leurs compteurs figés. `SEUIL_COMPTEUR` (4) reste le PLANCHER.
>
> **Les cas.** Écart 3,5 j (2 séances par semaine) : N = 6, marches à 6, 12, 18. Écart 3 j : 7. Écart 2,33 j (3 par semaine) : 9 ; en jours entiers, la médiane tombe souvent à 2 j : 11. Écart 7 j (1 par semaine) ou plus : ⌈21 ÷ 7⌉ = 3 → **4, inchangé**. **Débutant** (`anciennete = moins_1_an`) : toujours 4 (marches 4, 8, 12). **Sans rythme connu** (une seule séance de l'exercice) : 4. **Le réglage ne module PAS** (déc. 139) : ni Franc, Normal, Prudent, ni Me pousser, Me ménager (qui gardent leurs gardes de sécurité propres, pas de « Passer à 3-5 reps », pas de dégressive). **Le compteur reste un compte de séances OÙ L'EXERCICE A ÉTÉ FAIT** (déc. 148), jamais une date : seul le seuil lit des jours. **Garde monotone** : au cours d'un même épisode (depuis la dernière remise à zéro ou le dernier progrès), le seuil ne baisse jamais (`max` des seuils vus depuis) ; un progrès ouvre un épisode au rythme d'aujourd'hui. Une marche déjà écrite garde son seuil (`fondement.pas`), et le rang des déclenchements répondus se lit sur le seuil d'aujourd'hui, qui ne baisse pas.
>
> **Ne change PAS** : les phrases (elles lisent N au lieu de 4), la zone, les marches et leur ordre, la table de §14.5, le schéma de dépassement (son propre compte de séances au-dessus du haut), le premier essai de la marche d'en dessous (compteur 0), les paris (`predictions` immuable ; `fondement.pas` est une clé de plus, facultative, sans migration), la fatigue sur plusieurs semaines (§14.11). **Convention** : 21 jours ne sort d'aucune étude sur l'exercice (Hevy et Barbell Medicine parlent de 3 à 4 semaines pour une stagnation) ; c'est le coude de la simulation du tour de table (21 jours : 6 fausses alertes pour 100 séances à 2 par semaine au lieu de 13). **Mesure M-2 (09/12/2026, décision 185 ; lecture seule, agrégats, 5 comptes réels, v2 seulement, record = e1RM de séance)** : compteur à 4 → 12 blocages, 3 sortis seuls en 2 séances (25 %) ; compteur à 6 → 3 blocages, 0 sorti seul (2 avec 2 séances suivantes) ; compteur à 8 → 2, 0. Sous le seuil de 40 % décidé en 162 : la règle tient. **Mesure du 12/12/2026 (Hevy d'avant TrainHub, 604 séances, validation seulement, rejeu simplifié ; `programme-creation/MESURE-SEUIL-STAGNATION-2026-12-12.md`)** : 131 déclenchements de cette règle, 88 % tombent déjà à 21 jours ou plus après le meilleur ; un plancher en jours écoulés (« 4 séances ET 21 jours depuis le meilleur ») n'en retarderait que 12 % : **le seuil par le rythme EST le plancher de 21 jours** (décision d'Aurélien du 12/12 : plateau en semaines ; source externe, non contredite par la mesure), aucun second seuil ne se code. **Échantillon très petit (17 blocages) : à remesurer dans 3 mois** ; si plus de 40 % des blocages à 6 se résolvent seuls en 2 séances, passer à 28 jours. **Invariant I283** (`Plan.verifierSeuilDeStagnation`) : le seuil du compteur est un entier d'au moins 4 ; un débutant reste à 4 ; une marche déclenchée (hors dépassement, règle de bord et premier essai) l'est à un multiple du seuil que porte le plan. I231 et I76 lisent le seuil de l'exercice (amendés : « 4 » devient « le seuil »). Tests : `tests/unit/v2-escalier-21-jours.test.js` ; mutations : `tests/banc/mutations-escalier.json`.

### 14.1 Justification de la marche 3

Remmert 2025 : rendements décroissants dès **~2 séries directes par séance** pour la force. Pelland 2025 : au niveau hebdomadaire, supériorité indétectable au-delà d'environ 3 séries fractionnelles. La 4ᵉ série lourde coûte de la fatigue pour un gain de force indétectable.

Mais la supprimer sèchement retire du volume, et le volume fait grossir le muscle. D'où : **déplacer, pas supprimer.**

Observation dans les données, à prendre pour ce qu'elle est — une seule comparaison, pas une preuve :

| Séance | Couché | Incliné haltère qui suit |
|---|---|---|
| 04/08 | 4 séries | 84×8, 84×7, 84×7 (descend) |
| 12/08 | **3 séries** | 84×8, 84×8, **88×4** (monte) |

### 14.2 Le repli n'est pas un pourcentage — et il ne monte jamais

Le « −10 % » est une convention de coach. Le repli utilise **le dernier palier validé en entier dans l'historique** — pour le compte A au couché : un palier validé en entier sur `5-5-5-5`.

**Quatre garde-fous, sans lesquels la règle est fausse.** Rien dans sa formulation initiale n'obligeait le repli à descendre : après une blessure ou un long détour sur une autre variante, le dernier palier tenu en entier peut être **au-dessus** du palier où l'utilisateur bloque. Le repli lui proposerait alors de monter, au moment précis où il stagne.

> **Le repli est le dernier palier qui soit à la fois : (1) strictement inférieur au palier actuel, (2) sur le même exercice et la même zone, (3) dans les 3 derniers mois, (4) tenu — son niveau validé (§9.2) a atteint le bas de la zone, (5) à 10 % au plus sous le meilleur — la même limite que le repli de la reprise longue (`PLAFOND_REPLI`, 49-U5 ; ajouté le 01/10/2026 : sans elle, le rejeu proposait 90 kg après un meilleur de 130 kg).** Parmi ceux-là, **le plus récent**. *(Traduit le 25/09/2026 : « validé en entier » et « même format » dataient d'avant les zones du chantier 48 ; l'intention ne change pas — une charge réellement tenue, jamais un pourcentage.)*
>
> **Si aucun palier ne remplit les quatre conditions, le repli est sauté : le coach se tait sur cet exercice** (§14, marche 3 ; précisé le 25/09/2026, #319).

**La condition (1) dans le code — corrigé le 16/10/2026 (audit du 16/10, 01 #5).** Le palier actuel est celui de la consigne (`consigne.palier`). Le code ne bornait le repli que par le meilleur du compteur : or le meilleur peut être au-dessus du palier actuel (des séances suivies à une charge plus basse, après une chute, comptent sans progrès), et un repli entre les deux faisait **monter** la charge. Le repli est désormais strictement sous le plus bas des deux ; la limite de 10 % reste lue sous le meilleur (condition 5). Même borne pour le repli que prend « Plus léger » (§9.20). I22 le vérifie (« un repli ne monte jamais »).

Sauter plutôt que retomber sur un pourcentage : quand l'historique récent ne contient pas de palier plus bas déjà tenu, l'app n'a aucune base pour en inventer un. Se taire est la bonne réponse à une absence de donnée.

La fenêtre de 3 mois est un **choix produit**. Elle vient du même raisonnement que le reset du compteur (§12.4) : au-delà, ce n'est plus le même athlète sur ce mouvement.

Corollaire du référentiel §6.3 : **réduire vaut mieux qu'arrêter** pour un athlète de force (composante d'habileté ; Coleman 2024 — une semaine d'arrêt complet n'améliore rien).

### 14.3 Une correction utilisateur n'est jamais retentée

Si l'utilisateur retire une série, l'app **ne la repropose pas** — ni sur minuteur, ni jamais. Trois raisons, par ordre de solidité :

1. **Il n'y a presque rien à récupérer** (Remmert 2025, Pelland 2025).
2. **Un délai de re-proposition serait un choix produit déguisé en fait scientifique.** La science ne dit rien sur le bon moment pour retester.
3. **C'est le piège du niveau 3 du cadrage.** Une app qui prescrit puis observe les conséquences de ses propres consignes ne s'optimise pas, elle se confirme.

Le filet existe déjà : si le retrait fait descendre le volume sous la fourchette personnelle, la règle de volume le signale, selon ses propres conditions — REGLE-VOLUME fait foi, le nombre de fenêtres ne se recopie pas ici (précisé le 25/09/2026, #319).

### 14.4 La semaine allégée dans l'app — câblée le 01/10/2026 (chantier 49)

> *Mots périmés par §9.43 (13/11/2026) : l'app affiche « Décharge », jamais « semaine allégée », « mêmes charges », « loin de l'échec » ni « Rien ne monte ». Les textes entre guillemets ci-dessous sont ceux d'origine ; les textes affichés sont ceux de §9.43. La charge est celle de la consigne normale, plafonnée au palier (§9.45).*

**Une séance allégée ne sert jamais de référence — 24/10/2026, décision d'Aurélien (chantier 165).** La garde du compteur (« ni comptée ni jugée ») vaut aussi pour la consigne : la séance suivante repart de la dernière séance normale (§9.22). Ni « garde-en » ni question de réserve pendant la semaine allégée (§9.26).

> **Une carte, en tête de la séance, quand plusieurs exercices calent ensemble. Acceptée : 7 jours, mêmes exercices, 60 % des séries, des cibles plus basses (13/11/2026 : « Décharge », les mots de §9.43).**

**Le compteur, figé dans chaque pari.** Chaque pari de consigne porte dans son fondement le **compteur de son exercice à l'ouverture** (§12.9). Le blocage généralisé se lit **dans les paris** des 7 jours antérieurs : aucun rejeu, aucune table ; seules comptent les séances sous consigne, comme pour le compteur.

**La détection, à l'ouverture de la séance.** Un exercice de la séance a un **déclenchement** — son compteur à l'ouverture vaut 4, 8, 12… (la marche suivante seulement au déclenchement suivant, §14) — **et au moins deux autres exercices** ont eu un compteur à l'ouverture de 4 ou plus sur une séance de 0 à 7 jours avant, le jour même compris. Plusieurs déclencheurs : le plus grand compteur, puis l'ordre alphabétique. Les exercices **cités** : le déclencheur, puis les autres par compteur décroissant, puis ordre alphabétique.

**La carte** (une seule, en tête de la séance, pas une par exercice) :
- « {les noms} : aucun n'a progressé depuis 4 séances. » — au plus 4 noms ; au-delà, les 3 premiers puis « et N autres exercices » ;
- « Quand tout cale en même temps, c'est souvent de la fatigue. Je te propose une semaine allégée : mêmes exercices, mêmes charges, 60 % des séries, 2 reps de moins, pendant 7 jours. Rien ne monte. » *(affiché aujourd'hui : « Je te propose une décharge : mêmes exercices, 60 % des séries, des cibles plus basses, pendant 7 jours. », bouton « Décharge 7 jours »)*
- deux boutons : **« Alléger 7 jours »** et **« Non merci »**. Pas de question (le coach suggère, il ne demande pas pourquoi).

**Acceptée** — une **décharge déclarée** (§9.10), du jour d'acceptation au 6ᵉ jour suivant compris :
- un bandeau en tête de chaque séance de la période : « Semaine allégée jusqu'au 7 oct. : mêmes charges, moins de séries, loin de l'échec. Rien ne monte. » *(affiché aujourd'hui : « Décharge jusqu'au 7 oct. : moins de séries, avec de la marge. »)* ;
- **la consigne allégée** de chaque exercice qui a une consigne : la charge de la ligne de la consigne normale, **plafonnée au palier** (§9.45 ; « même charge » ne se dit plus) ; **reps visées − 2**, au moins 1 ; **séries couvertes = 60 % des séries de travail de la routine, reculs compris (02/12/2026, décision 134, §9.28), arrondi au plus proche, au moins une** (1 → 1, 2 → 1, 3 → 2, 4 → 2, 5 → 3, 6 → 4) — les premières lignes de la routine, les autres ne sont pas proposées cette semaine ; **aucun test, aucune montée en séance** (§9.14) ; en-tête « 125 kg × 3 » et, en gris, « 2 séries au lieu de 4, cette semaine » ; les chauffes (§9.15) se calent sur cette charge ;
- **les paris de consigne continuent** (ils parient sur la consigne allégée), avec `allegee : true` dans leur fondement ;
- **le compteur ignore les séances de la période** : ni comptées ni jugées (§12.9), comme une séance neutre. Ce sont des présences pour la reprise (§9.9) : elles ne créent aucune coupure.

**Refusée** : séance normale ; un bandeau d'un instant, « Séance normale. Au prochain blocage, je regarderai exercice par exercice. »

**La mémoire.** Une carte, acceptée ou refusée, **ne revient pas tant que son déclencheur n'a pas progressé** (§14.3 : pas retentée avant le prochain progrès) ; aucune carte pendant les 7 jours d'une semaine allégée acceptée. Au déclenchement suivant, faute de carte, l'escalier isolé prend le relais (PR suivantes ; d'ici là, le compteur parle seul).

**Le pari de la semaine allégée** (`module = 'escalier'`), écrit à la réponse : fondement `marche : semaine_allegee`, `reponse : acceptee | refusee`, `declencheur`, `cites`, `debut`, `fin`, `phase`. **Acceptée, il s'observe sans série** : **1** si le déclencheur progresse avant son prochain déclenchement, **0** à son prochain déclenchement (`observee_a` = la séance qui tranche). Refusée, jamais observée (§14).

**Toutes les phases** : un blocage généralisé est d'abord de la fatigue, en sèche comme ailleurs ; la carte et la semaine allégée ne lisent pas la phase.

**Référence** : `coach49.py` (`blocage_generalise`, `phrase_carte`, `consigne_allegee`, `series_allegees`, `fin_allegee`, `deroule_compteur` qui ignore `decharge`) ; cas `cas_allege49.json`.


### 14.5 Le blocage isolé dans l'app — câblé le 01/10/2026 (chantier 49, PR 2a)

> **Un exercice cale seul : une marche à la fois, selon sa zone et la phase. La série de plus (zones muscle) arrive avec la règle de volume (PR 2b, 2c).**

**Quand.** À l'ouverture, un exercice a un **déclenchement** (compteur à 4, 8, 12…) **et** aucune carte de semaine allégée ne s'ouvre pour lui (pas de blocage généralisé, ou carte retenue par la mémoire de §14.4). **Un exercice cité par une carte de semaine allégée de la même séance, acceptée ou refusée, n'a pas de marche isolée dans cette séance** (tranché le 01/10/2026, #346 : sinon une carte surgirait juste après « au prochain blocage »).

**Quelle marche.** Le **n-ième déclenchement isolé** depuis le dernier progrès de l'exercice — n = (compteur − 4) / 4 + 1, moins les déclenchements répondus par une carte de semaine allégée dont il était le déclencheur :

| n | Zones force (Lourd, Mix) | Zones muscle, en sèche | Zones muscle, hors sèche |
|---|---|---|---|
| 1 | **changer de schéma** (la seule question) | **le coach le dit**, sans rien proposer | **la série de plus** si la règle de volume laisse de la place sur chaque muscle primaire (§14.6) ; **sinon le repli tout de suite** (§14.7) |
| 2 | **le repli** (§14.2) | le repli | **le repli** si une série de plus a été proposée depuis le dernier progrès (acceptée ou refusée) ; **sinon le silence** (le repli a déjà eu son tour) |
| 3 et plus | **le silence** | le silence | le silence |

*Précision du 19/11/2026 (revue des règles, lot D) : les silences du tableau pour n = 3 et plus sont repris par §14.9 (« Alléger au lieu de se taire ») ; les marches du plafond sont, dans l'ordre du code (`MARCHES_PLAFOND`), les leviers, la série de plus, la dégressive.*

Exception : ~~un exercice à la plus lourde de sa salle n'a pas de marche (§10 bis).~~ *(Révisé le 16/10/2026, 113)* au plafond de sa salle (la plus lourde, au haut de la fourchette), l'escalier du §10 bis : la série de plus, la dégressive, un frère plus chargeable, une marche par déclenchement — jamais le changement de schéma ni le repli.

*Depuis le 16/10/2026 (§14.8)* : en zones muscle hors sèche, quand les conditions de la dégressive proposée sont réunies, n = 2 est la dégressive et le repli recule à n = 3.

**Changer de schéma** — une carte **sous l'exercice** (le composant des propositions d'exercice) : « 125 kg × 5 reste ta meilleure charge de travail depuis 4 séances, et tes autres exercices avancent. » (la fin seulement si aucun autre exercice n'a eu un compteur à 4 ou plus sur 0 à 7 jours ; sinon un point) ; « En force, une série de plus aide peu. Changer de schéma quelques semaines relance souvent la barre, avant d'y revenir. » ; boutons « **Passer à 6-8 reps** » / « **Garder 3-5** » (Lourd → Mix ; Mix → Lourd : « Passer à 3-5 reps » / « Garder 6-8 »). **Oui** = le geste de la correction de zone (48b-7), comme si la personne l'avait choisie ; elle revient depuis l'étiquette ; le compteur repart de zéro (changement de zone). **Non** = rien ne change.

> **Delta du 26/11/2026 (texte seul, sans décision nouvelle ; suite de la décision D1 du fondateur, §19.2) — « En force… » ne s'écrit qu'à Force et Les deux.** `Moteur.carteSchema(zone, meilleur, compteur, avancent, objectif)` : le détail « En force, une série de plus aide peu. Changer de schéma quelques semaines peut relancer la barre, avant d'y revenir. » reste celui de **Force** et **Les deux** ; aux autres (Muscle, Forme, Calisthénie, sans réponse), le détail est le fait seul : « Changer de schéma quelques semaines peut relancer la barre, avant d'y revenir. » Le plan passe `objectifDuPlan(e.objectif)` (l'objectif gelé de la séance, I40). **La règle de l'escalier ne change pas** : mêmes marches, mêmes boutons, mêmes conditions (I21, I23, I39, I48 relus, inchangés) ; seul le texte change. Tests : `v2-blocage-isole.test.js`, `v2-voix.test.js`.

**En sèche, zone muscle** — la phrase grise de l'en-tête devient « 27 kg × 12 reste ta meilleure charge de travail depuis 4 séances. En sèche, je ne te propose rien de plus. » ; pas de carte, pas de pari.

**Le repli** — pas de question : **la consigne de la séance devient celle du repli** (la charge du palier de repli, visée = son niveau validé borné à la zone, **sans ligne haute**), avec en gris « On repart de 120 kg, ta dernière charge tenue : 120 kg × 4, 4, 4, 4 le 3 févr. » (la date par le formateur `quand`). Repli sauté (aucun palier ne remplit les cinq conditions) → silence. Ensuite, la consigne repart normalement de ce qui est fait.

**Le silence** — aucune proposition ; la phrase du compteur quitte l'en-tête et passe une fois dans le constat de fin de bloc (« 80 kg × 10 reste ta meilleure charge de travail depuis 12 séances. »), sans alarme.

**Les paris** (`module = 'escalier'`, identifiant `escalier|séance|exercice|marche` ; **colonne `exercise_slug` vide, l'exercice dans `fondement.exercice`** — tranché le 01/10/2026, #346 : remplie, cinq lecteurs de paris les prendraient pour des paris de consigne) : **schéma**, écrit à la réponse (`reponse : acceptee | refusee`), accepté observé sans série (1 si l'exercice progresse avant son prochain déclenchement, 0 à son prochain déclenchement), refusé jamais observé ; **repli**, écrit à l'ouverture (`reponse : appliquee`), observé de même. La sèche (« le coach le dit ») et le silence ne sont pas des propositions : pas de pari.

**Référence** : `coach49.py` ; cas `cas_isole49.json`.

### 14.5 bis Jamais « Passer à 3-5 reps » à un exercice à ménager ni à une personne protégée — décidé le 27/11/2026 (sécurité, décision du fondateur) (I282)

- **La règle.** La carte qui propose la zone Lourd (« Passer à 3-5 reps ») ne se pose JAMAIS (a) à un exercice qui charge une zone à ménager du profil (`zonesMenagees`, choisie ou non par la personne : elle la ménage), ni à un exercice que le moteur a déjà tenu hors de Lourd (`fondement.menagee`, §9.29, 187 A4) ; (b) à une personne de la population protégée (`populationProtegee` : 65 ans et plus CONNUS, débutant, objectif Forme ; jamais deviné). Ces cas reçoivent la marche suivante de l'escalier, ou le silence, jamais le lourd. **Aucun autre profil ne change.**
- **Le chemin fermé** : le schéma, Mix → Lourd (`SCHEMAS.mix`), au 1er déclenchement d'une barre en Mix : `marcheIsolee` ne rend aucune marche (`null`, comme entre deux déclenchements : ni carte ni pari, la phrase du compteur reste un fait en tête), le repli du 2e déclenchement reste le sien, `carteSchema` rend `null` vers Lourd. **Restent ouverts (correction du 27/11/2026, décision du fondateur : on interdit de MONTER vers le lourd, pas d'en sortir)** : la règle de bord (§9.1.2), qui propose 3-5 reps à partir de simples ou de doubles, donc MOINS lourd ; le schéma Lourd → Mix (« Passer à 6-8 reps »), la zone suivante après trois séances au-dessus du haut (186 : Volume → Séries longues) et le choix d'une zone Lourd par la personne (feuille de zone, bloc de programme).
- **UNE fonction** : `Moteur.versLourdInterdit({ menagee, protegee })` (la raison `'menagee'` ou `'protegee'`, sinon `null`), lue par `Plan.marchesIsolees` (`sansLourdDe`) et par l'invariant.
- **I282** (`Plan.verifierSansLourd`, `tests/unit/v2-sans-lourd-282.test.js`) : RECALCULÉ depuis les entrées par la même fonction, aucun exercice dont la marche est le schéma vers Lourd (Mix → Lourd) n'est à ménager ni à une personne protégée.
- **Voix** : aucune phrase nouvelle (la carte disparaît, rien ne la remplace).


### 14.6 La place pour une série de plus — la règle de volume, câblée le 01/10/2026 (chantier 49, PR 2b)

> **Un fait par muscle, calculé une fois sur tout l'historique : la moyenne des 3 dernières semaines actives dépasse-t-elle le troisième quart de ses moyennes habituelles ?**

- **Volume d'une semaine, pour un muscle** : les séries de travail de la semaine (lundi à dimanche), **1** si le muscle est primaire de l'exercice, **0,5** s'il est secondaire, **0,25** s'il est stabilisateur (REGLE-VOLUME §1 bis, v2_069) (`THSemaine.volumeParMuscle`). **Toutes les séances comptent**, importées comprises : c'est un fait descriptif de l'historique, pas un jugement sous consigne.
- **Semaine active** : au moins une séance, quel que soit l'exercice. **Fenêtre** : la moyenne des 3 dernières semaines actives, calculée à chaque semaine active ; une semaine vide ne compte pas et ne casse pas la fenêtre (REGLE-VOLUME §11.3).
- **Époque** : 4 semaines vides consécutives ouvrent une nouvelle époque — la référence repart de zéro, le suivi continue (REGLE-VOLUME §11.4).
- **Seuil** : le **troisième quartile** des fenêtres d'avant de la même époque, au **rang le plus proche** (rang ⌈0,75 n⌉ dans les fenêtres triées). **Au moins 6 fenêtres de référence**, sinon **pas de base**.
- **Place** : la dernière fenêtre (les 3 dernières semaines actives **avant** la semaine de la séance) est **inférieure ou égale** au seuil. **Pour un exercice** : il faut de la place sur **chacun de ses muscles primaires** ; un seul muscle sans base ou sans place, et la série de plus n'est pas proposée. **Un muscle prioritaire** (sa zone de `ZONES` est dans `profiles.priorites`, précisé le 08/10/2026, 60-2b) a de la place jusqu'à **son plus haut volume** : la dernière fenêtre est inférieure ou égale au **maximum** des fenêtres de référence de la même époque, au lieu du troisième quartile — jamais au-delà de ce que la personne a déjà fait (la fourchette personnelle), et toujours avec la même base (6 fenêtres au moins). C'est la spécialisation des coachs (plus de volume sur le muscle prioritaire), bornée par l'historique. **En sèche, rien ne change** : la série de plus n'y est jamais proposée (§9.16) (se taire faute de donnée, comme le repli, §14.2).
- **Quatre semaines vides ou plus juste avant la séance** : la séance ouvre une époque qui n'a encore aucune fenêtre — **pas de base** (précisé le 01/10/2026, #347 : on ne compare pas à un état perdu, REGLE-VOLUME §11.4).
- **Rien ne s'affiche** : le fait est une entrée du plan, que lit la série de plus (§14.7).

**Référence** : `coach49.py` ; cas `cas_volume49.json`.


### 14.7 La série de plus dans l'app — câblée le 01/10/2026 (chantier 49, PR 2c)

> **Un exercice de zone muscle cale seul, hors sèche, et son muscle a de la place : le coach propose une série de plus, jusqu'au prochain progrès.**

**La carte**, sous l'exercice (le composant des propositions d'exercice) : « 27 kg × 12 reste ta meilleure charge de travail depuis 4 séances, et tes autres exercices avancent. » (la fin seulement si aucun autre exercice n'a eu un compteur à 4 ou plus sur 0 à 7 jours ; sinon un point) ; « Sur cet exercice, une série de plus aide souvent : environ 20 % de travail en plus. Tes pectoraux restent sous leur volume habituel. » — **ou, quand un muscle n'a de place que parce qu'il est prioritaire** (au-dessus de son troisième quartile, sous son maximum ; précisé le 08/10/2026) : « Sur cet exercice, une série de plus aide souvent : environ 20 % de travail en plus. Tes pectoraux sont ta priorité : je te laisse aller jusqu'à ton plus haut volume. » (les muscles primaires de l'exercice, leurs noms au catalogue ; accord au singulier pour un seul muscle au singulier) ; boutons « **Ajouter une série** » / « **Non merci** ».

**Acceptée** : **une ligne de plus**, après les lignes de la routine, **à la charge et à la visée de la ligne** (jamais un test), entourée de la couleur du coach, avec en gris sous l'en-tête « une série de plus, jusqu'à ton prochain progrès » ; **elle revient à chaque séance de l'exercice jusqu'à son prochain progrès** (§12.2 bis), puis disparaît. La routine ne change pas. Son rang est le rang suivant, jamais un rang déjà pris (I8 ; depuis 49-C, un rang validé est figé). **Refusée** : rien ne change.

**Une marche proposée ne revient pas** (précisé le 01/10/2026, #348) : une marche de l'escalier isolé — **changement de schéma ou série de plus** — proposée depuis le dernier progrès de l'exercice, acceptée ou refusée (son pari existe), **n'est plus proposée** : rouvrir une séance au même déclenchement, ou en ouvrir une autre avant le suivant, ne fait pas revenir la carte. Le déclenchement suivant passe à la marche d'après (§14.5). **Un exercice ajouté en cours de séance** dont la série de plus est active reçoit sa ligne de plus, comme à l'ouverture.

**Le niveau validé** (§9.2), tant que la série de plus est active, **se lit sur les N séries de la routine** : la série ajoutée, faite en fatigue, ne le tire pas vers le bas (12, 12, 12 puis 9 → niveau 12, et non 10). Elle compte pour le volume (§14.6), comme toute série de travail.

**Le pari** (`module = 'escalier'`, `marche : serie_de_plus`, colonne `exercise_slug` vide, l'exercice dans le fondement) : écrit à la réponse (`acceptee` / `refusee`) ; accepté, observé sans série : 1 si l'exercice progresse avant son prochain déclenchement, 0 à ce déclenchement ; refusé, jamais observé. **C'est ce pari qui dit, au déclenchement suivant, qu'une série de plus a été proposée** (deuxième marche : le repli).

**Jamais en sèche** (§9.16) ; **jamais en zone force** (§14.5 : le schéma) ; **jamais sans zone** (précisé le 16/10/2026, audit du 16/10, 01 #6 : une consigne de règle de bord, sans zone, recevait la carte, et son acceptation n'ajoutait aucune ligne ; sans zone, la marche est celle d'un exercice sans place — le repli, s'il y en a un, sinon le silence ; I23 le vérifie).

**Référence** : `coach49.py` ; cas `cas_plus49.json`.


### 14.7 ter La place relue à chaque séance — décidé le 27/11/2026 (G7, option 3 de REGLES-V3 ; PR avant D2) (I281)

> **Tant qu'une série de plus vit, le muscle doit encore avoir de la place à CHAQUE séance ; sinon la série de plus s'arrête, une fois, en gris, avec sa raison.**

- **Avant** : la place (§14.6) n'était lue qu'au moment de PROPOSER la carte. Acceptée, la série de plus durait jusqu'au prochain progrès, des semaines parfois, sans que la place soit revérifiée (le volume du muscle, qui monte avec la ligne en plus, la douleur et la zone à ménager n'étaient jamais relus).
- **Maintenant** : `seriesDePlusActives` (`plan.js`) relit la place par la MÊME fonction qu'à la proposition (`placeDeLExercice` → `Moteur.placePourExercice`, aucun seuil nouveau, priorité comprise) et le fait via UNE fonction du moteur, `Moteur.serieDePlusRelue` (sous `GARDEES`), qui rend la raison de l'arrêt : `douleur` (douleur récente, 42 jours), `menagee` (zone à ménager non choisie), `volume` (pas de place, ou pas de base de volume : comme à la proposition). Sinon `null` : la série continue.
- **La fin se dit une fois** (`Moteur.phraseSerieDePlusArretee`, en gris à la place de la ligne « une série de plus, jusqu'à ton prochain progrès », `entete.plus`) : seulement si la dernière séance de l'exercice portait encore la ligne en plus (plus de séries de travail que la routine). Rien n'est mémorisé ; les séances suivantes se taisent. « Ton muscle n'a plus de place cette semaine : la série de plus s'arrête. » · « Tu as eu mal ici récemment : … » · « Cette zone est à ménager : … ».
- **Ce qui ne change pas** : la décision d'accepter reste celle de la personne ; le pari acceptée reste écrit ; au prochain déclenchement l'escalier suit comme avant (le repli). Aucune série n'est retirée d'une séance déjà commencée par la personne : le plan ne rend simplement plus la ligne en plus.
- **I281** (`Plan.verifierPlaceRelue`, recalculé depuis les ENTRÉES) : une série de plus en cours n'existe jamais sans place relue ; une série arrêtée dit la raison recalculée, en gris, sans ligne en plus. Test : `tests/unit/v2-place-relue.test.js`.
- **Préalable de D2** : D2 étend la série de plus à la zone Mix ; sans cette relecture, elle durerait sans que la place soit revérifiée.

### 14.8 La dégressive proposée — décidé le 16/10/2026 (prompt 111)

> **Décision de Claude.ai, 16/10/2026 (Aurélien a délégué : « pas besoin de maquette, sors tes casquettes »), mot pour mot :**

« Le coach peut proposer une dégressive comme une marche de l'escalier, après la série de plus. Conditions, toutes requises : exercice d'isolation (non polyarticulaire, `estPolyarticulaire` faux — la même définition que la salle, `estIsolation` ; *précisé le 16/10/2026, audit du 16/10, 01 #15* : un exercice sans muscle connu au catalogue n'en est pas une, pas de dégressive) ; la routine (ou la saisie) n'a pas déjà de ligne dégressive sur l'exercice ; ni en sèche (phase), ni en zone force (Lourd, Mix), ni en décharge, ni en Entretenir (I13), ni pour un débutant.
Place dans l'escalier : quand ces conditions sont réunies, la marche qui suit la série de plus (qu'elle ait été acceptée ou refusée) est la dégressive ; le repli recule d'une marche. Sans ces conditions, l'escalier est inchangé.
Forme : une seule baisse, sur la dernière série de travail, remplie par la règle du §9.15.3 (−20 à 25 %, sans repos, jusqu'au bout — ou N en réserve, §9.15.3 delta du 02/12/2026 —, arrondie aux charges réelles). Le coach n'en propose qu'**une** : 23/10/2026, décision d'Aurélien — deux baisses au plus, posées par la routine ou l'utilisateur (§9.15.3), jamais proposées par le coach.
À l'écran : la même carte et le même geste que la série de plus (§14.7). Première phrase : « 27 kg × 12 reste ta meilleure charge de travail depuis 8 séances. Une dégressive après ta dernière série ? » ; détail (02/12/2026) : « −20 à 25 %, sans repos, jusqu'au bout. La même croissance en moins de temps (Sødal et al. 2023, des 19-27 ans, à l'échec, sur machine). » Le coach la propose ; acceptée, elle ajoute une ligne dégressive que le §9.15.3 remplit ; elle n'est jamais écrite dans une série. Refusée, l'escalier continue.
Pari : celui de l'escalier, comme la série de plus — module escalier, marche « degressive », affirmation « débloqué avant le prochain déclenchement ». La ligne dégressive elle-même ne porte toujours aucun pari (§9.15.4).
Pourquoi : les méta-analyses ne montrent pas plus de croissance qu'en séries classiques, mais la même en deux à trois fois moins de temps ; c'est une façon de débloquer une charge sans rallonger la séance. »

**La table du §14.5, zones muscle hors sèche, devient** (quand les conditions sont réunies) :

| n | Zones muscle, hors sèche, conditions de la dégressive réunies |
|---|---|
| 1 | la série de plus si la règle de volume laisse de la place (§14.6) ; sinon le repli tout de suite — inchangé |
| 2 | **la dégressive** si une série de plus a été proposée depuis le dernier progrès (acceptée ou refusée) ; sinon le silence (le repli a déjà eu son tour) — inchangé |
| 3 | **le repli** si une dégressive a été proposée depuis le dernier progrès (acceptée ou refusée) ; sinon le silence |
| 4 et plus | le silence |

**Le chiffre de la phrase** est le compteur du déclenchement où tombe la marche : le deuxième déclenchement isolé, donc **8** séances dans le cas courant — plus quand un déclenchement a été répondu par une carte de semaine allégée (n se décale, §14.5) ; la phrase dit toujours le compteur réel.

*Précisions d'implémentation (111, Claude Code — à relire par Claude.ai)* :
- **Le débutant** : « Moins d'un an » d'ancienneté (`profiles.anciennete = 'moins_1_an'`, la règle du générateur, 60-6 ; `Profil.estDebutant`), gelé pour la séance avec la phase (§9.16).
- **Le débutant ne vieillit plus (272, décision d'Aurélien du 08/11/2026)** : `anciennete` monte seule, `Profil.niveauCalcule` (pure) : années = min(années depuis la 1re séance terminée, séances ÷ 50), < 1 an `moins_1_an`, [1, 3[ `1_a_3_ans`, [3, 5[ `3_a_5_ans`, ≥ 5 `plus_5_ans` ; jamais le nombre de séances à l'écran. **Sortie précoce** (si le calcul dit `moins_1_an`) : ≥ 182 j, ≥ 24 séances, aucun record en 42 j sur les grandes barres faites dans ces 42 j (`faits.faitsDuNiveau`) → `profiles.debutant_fin` (posée UNE fois, verrou : le niveau vaut au moins `1_a_3_ans` ensuite).
- **`Profil.changementDeNiveau`** : jamais vers le bas (`null` = rang de `moins_1_an`) ; un choix explicite (`anciennete_choisie_le`, posé par le choix du Profil › Entraînement régulier) de moins de 182 j prime ; jamais pendant une décharge, une semaine de mesure ou « J'ai mal » (une série marquée dans les 42 j) ; écrit `anciennete = niveau calculé` (une seule valeur), évalué une fois par ouverture, séances complètes et profil du serveur lus. Le passé n'est pas recalculé (le débutant est gelé par séance, `consignesSauvees.debutant`).
- **Écrans** : carte « Nouveau niveau » à l'accueil (« Compris », « Voir ce qui change », « Annuler » = l'ancienne valeur + `anciennete_choisie_le`), la même proposition à la fin d'un import (« C'est ça », « J'ai commencé avant »). Avant / Maintenant du débutant, relu au code : montée +10 % au plus (191) / zone et réserve ; série ratée sans réaction (`reactionDExercice`) ; 3 × 5 sans zone sur les barres du gabarit de force (`pourDebutant`) ; dégressive jamais ; records inchangés.
- **La décharge** : la semaine allégée acceptée et la décharge planifiée (§9.22) ; l'escalier isolé y est déjà muet (§14.5).
- **« La routine n'a pas déjà de ligne dégressive »** se lit à l'ouverture et se fige avec la consigne : la ligne qu'ajoute « Ajouter une dégressive » ne fait pas reculer la marche en pleine séance.
- **Comme la série de plus, acceptée, elle dure jusqu'au prochain progrès** : la ligne dégressive revient à chaque séance de l'exercice (et sur l'exercice ajouté en cours de séance) tant que l'exercice n'a pas progressé et que les conditions tiennent (sèche, zone force, décharge, Entretenir ou débutant l'arrêtent) ; elle s'ajoute à l'acceptation et à la création de la séance, jamais au rendu — retirée par la personne, elle ne revient pas dans la séance (§14.3). Lu dans « la même carte et le même geste que la série de plus (§14.7) » et dans le pari « débloqué avant le prochain déclenchement ».
- **Les boutons** : « Ajouter une dégressive » / « Non merci » (le libellé de la série de plus, « Ajouter une série », décrirait mal la ligne).
- **Au poids du corps ou sur une aide** (charge de travail nulle ou négative) : pas de dégressive (§9.17, I30) — le silence, comme le repli.
- **Pari** : `module = 'escalier'`, `fondement.marche = 'degressive'`, `reponse : acceptee | refusee`, `debut` (le début de la séance), `exercise_slug` vide ; observé comme la série de plus (1 au progrès avant le prochain déclenchement, 0 à ce déclenchement ; refusé, jamais observé).

**Delta 20/11/2026 (lot E, A5)** : la réaction au raté (§9.39) lit la même règle : son levier « Dégressive » n'existe que si `degressivePossible` la permet (la condition « la routine en a déjà une » mise à part) ; la 3e branche de `reactionDeSerie` (haltères polyarticulaires, sans filtre de zone ni de phase) est supprimée. **I238**.

**Invariant I48** : une dégressive proposée (sa carte) ou en cours ne l'est que sur une isolation (`estPolyarticulaire` faux), hors sèche, hors zone force, hors semaine allégée ou décharge, hors Entretenir, jamais pour un débutant ; la carte n'apparaît qu'au deuxième déclenchement isolé, après une série de plus proposée, sur un exercice dont la routine n'a pas de ligne dégressive *(au plafond de la salle, l'ordre est celui du §10 bis, que vérifie I47 — 113)*. *(I47 est pris par « Ma salle », #439.)* **I17** reste vrai : la ligne dégressive est posée par le geste de l'utilisateur, jamais par le coach seul.

**Démonstration** (prévisualisation, jamais en production) : `?escalier=degressive` — le premier exercice d'isolation de la séance qui a une consigne chargée cale depuis 8 séances, avec une série de plus « refusée » inventée : la carte de la dégressive ; les réponses restent en mémoire, aucun pari ne s'écrit.


---

# PARTIE D — LE MODÈLE CHARGE / REPS

### 14.9 La 4e marche : alléger au lieu de se taire — décidé le 26/10/2026 (prompt 174)

> **26/10/2026, décision d'Aurélien (174), après délibération avec Gemini.** « Après la série de plus et la dégressive, un exercice bloqué n'entend plus rien » : désormais, là où la marche du §14.5 serait **le silence** (le 3e déclenchement isolé sans dégressive proposée, le repli sauté, le 4e et au-delà), le coach propose **d'alléger**, une fois par blocage (« une marche proposée ne revient pas »). **Aller à l'échec n'est jamais un motif** : la marche ne lit que le compteur et la routine.

| Cas | Proposition (état `MARCHE_ALLEGER`, `alleger`) |
|---|---|
| Zone muscle (haut > 5), 3 séries de travail ou plus à la routine | **une série de moins**, dégressive retirée, même charge, mêmes reps visées |
| Zone muscle, 2 séries ou moins | séries gardées, dégressive retirée, **`voisine(P, −1)`**, au **bas de la zone** |
| Zone force (haut ≤ 5) | séries gardées, dégressive retirée, **l'arrondi au cran de P × 0,95** (au plus bas `voisine(P, −1)`) |
| Poids du corps, aide (palier ≤ 0) | une série de moins si la routine en compte 3 ou plus, sinon le silence |

*Hors de cette marche :* **au plafond de la salle** (§10 bis), l'escalier du plafond reste le sien ; **en sèche**, « je ne te propose rien de plus » (§9.16) ; **dans un exercice sans cran plus léger** (la salle), le silence. La zone force est ici `haut ≤ 5` (Lourd) : Mix (6-8) est une zone muscle pour cette marche, alors que `estZoneForce` la range avec les marches des §14.5 et §14.7.

*Une carte*, comme la série de plus (mêmes mécanismes : le pari d'escalier `marche = 'alleger'`, `reponse`, `n_routine`, `debut`). Titre : « 107 kg × 10 depuis 12 séances » ; détail : « Une série de plus, puis la dégressive, n'ont rien changé. On allège : 2 séries au lieu de 3, sans dégressive, même charge. La fatigue redescend, la charge remontera. » (les deux autres cas, même voix ; le premier membre ne cite que les marches réellement proposées). Boutons : **« Alléger »** / **« Garder N séries »** (en force : « Garder la charge » ; au cran : « Non merci »).
*Acceptée :* active **jusqu'au prochain progrès** (compteur plus bas), à chaque séance de l'exercice : la consigne n'a plus de ligne haute ni de dégressive (la dégressive proposée par §14.8 est retirée avec elle), la ligne dit « une série de moins, sans dégressive, jusqu'à ton prochain progrès » ; les lignes en trop (et la ligne dégressive) partent à l'acceptation et à l'ouverture d'une séance (`lignesARetirer`), **jamais une série déjà validée** ; une ligne ajoutée ensuite par la personne reste (§14.3).
*Refusée :* à chaque séance suivante du même blocage, une ligne sous l'exercice : « 107 kg × 10 depuis 13 séances. Une série de moins reste la sortie. » — au lieu de rien.
*La semaine allégée reste neutre* (§14.4) : rien n'est remis à zéro, la marche atteinte est gardée.
*Les crans* (`voisine(P, −1)`, P × 0,95 arrondi) sont figés avec la consigne (`consigneDExercice`, clé `alleger`, comme le repli), à partir du compteur 12.
**Invariant I66** : la marche « alléger » ne propose jamais plus de séries ni plus de charge que la séance d'avant (la routine, le palier), jamais de ligne haute, jamais pendant une semaine allégée ; « une série de moins » retire vraiment une série (et pas en zone force, ni sous 3 séries) ; la charge allégée est strictement sous le palier, et seulement en zone force ou au cran de la zone muscle à 2 séries.


### 14.10 La marche d'en dessous : l'exercice plus facile — 28/10/2026, décision d'Aurélien (180) (D4, A-F-02, A-F-09, I231)

> *Renuméroté le 19/11/2026 (revue des règles, lot D) : le numéro I70 désigne « une série hors calcul » (§9.2, 185) ; la marche d'en dessous porte I231.*

Au poids du corps, une personne qui ne gagne pas de rep n'avait aucune sortie : le compteur ne comptait pas l'état `etirement_reps` (30 séances sur 30, compteur 0). Il le compte désormais. **À 4 séances sans progrès (PAS_ESCALIER, puis 8, 12…), la carte de la marche d'en dessous** : « Poids du corps × N depuis K séances. », l'exercice du dessous nommé (`Modele.marcheDEnDessous`, la même échelle que §9.17 bis), deux séries de cet exercice insérées avant l'exercice, qui reste. Ni troisième mécanisme ni nouvelle carte : c'est une marche des cartes de l'escalier (I21 : une marche par exercice), décidée dans `planDeSeance` (`marcheDuDessous`), lue par l'écran. Un refus se retient comme les autres paris de l'escalier. **I231** : la marche d'en dessous ne vient qu'à un exercice au poids du corps (palier 0, `etirement_reps`), à un compteur d'au moins 4 (multiple du pas quand elle se déclenche), avec un exercice du dessous que la carte cible, sans mot de réserve ni d'échec.

### 14.11 La fatigue sur plusieurs semaines — 30/10/2026, décision d'Aurélien (189) (I77)

Maquette : `v2-atelier/maquettes/maquette-fatigue-v2.html` (« ok v2 »), lecture de Gemini du 29/10/2026.

**Un second déclencheur de la MÊME carte** (jamais deux cartes) : « baisse générale », évalué à l'ouverture de la séance. Les 3 dernières semaines actives contre les 3 d'avant ; par exercice, la **valeur du milieu** (jamais le maximum) de la meilleure série estimée de chaque séance (1 à 12 reps, Epley, réserve ajoutée quand elle est notée). Compté à partir de 2 séances par fenêtre. Exclus : échauffements, séries `test` et `hors_calcul`, séances allégées, exercices dont la zone a changé, exercices qui ont changé de bloc dans un programme à cycles, exercices marqués « J'ai mal » dans les 6 semaines, toute évaluation dont les 6 semaines contiennent une coupure (§9.9) ou dont les 3 semaines d'avant en contiennent une. Déclenche si au moins **4** exercices baissent de plus de **5 %** ET qu'ils sont au moins **40 %** des suivis. Les deux déclencheurs le même jour : une carte, le texte de la baisse.

**Une fois par épisode** : 4 semaines sans carte de fatigue après n'importe laquelle (acceptée ou refusée, l'un ou l'autre déclencheur, lue dans les paris `module='escalier'`). Aucune pendant une semaine allégée ni pendant la « série de moins ».

**La carte** : jusqu'à 3 noms puis « et N autres exercices », « −6 % en moyenne, à réserve égale ». Le « Pourquoi » : le tableau, les exercices stables, ceux qui ne comptent pas (avec la raison), la phrase de méthode. En sèche, le poids n'est dit qu'avec une pesée par fenêtre, sans excuse. Le réglage ne change rien. « Juste un carnet » : aucune carte, le constat se lit au Parcours.

**La 3e réponse, en sèche** : « Une série de moins jusqu'à la fin de ta sèche ». Séries moins 1 par exercice, jamais sous 2, une priorité jamais touchée ; lue dans la structure vivante de la séance, rien n'est écrit à la routine ; les charges suivent leur cours ; aucune série de plus tant qu'elle dure ; un bandeau à chaque séance avec « Revenir à mes séries ». Elle s'arrête quand la phase quitte la sèche (« Tes séries reviennent à ta routine. »). Elle vit dans `profiles.cartes_semaine.fatigue_seche` (`{ r: 'oui', le, depuis }`) : aucune colonne nouvelle.

**Le pari** : « tes séries reviennent au niveau d'avant dans les 3 semaines » (valeur du milieu de la fenêtre suivante ≥ 98 % de celle d'avant la baisse, sur les exercices cités), observé 1 ou 0 ; refusé, écrit, jamais observé.

**I77** : une série de moins ne descend jamais sous 2, ne touche pas une priorité, n'est jamais accompagnée d'une série de plus ; aucune carte de fatigue dans les 4 semaines d'une autre ; une carte de baisse cite au moins 4 exercices ; la 3e réponse n'existe qu'en sèche.

Code : `moteur.js` (`baisseGenerale`, `baisseAutorisee`, `observationBaisse`, `consigneSerieDeMoins`), `faits.js` (`entreeFatigue`), `plan.js` (`escalierDuPlan`, `verifierFatigue`). Mesure : `tests/unit/v2-fatigue-189-mesure.test.js`.

## 15. Forme et constantes

> **ARCHIVÉ — remplacé par §9.21 (calage série par série).** Aucun `Lmax`, aucun `k` ni `user_exercise_model` n'existe dans `v2/js` : le filet du premier passage est le calage par la réserve ; la conversion reps ↔ charge du code est Epley (3 à 10 reps, §9.51) et la table de réserve (§9.26). Gardé pour l'histoire des mesures, ne pilote rien. *(Revue des règles, lot D, 19/11/2026.)*

Rôle du modèle : **proposer une charge de départ** quand la double progression n'a pas de séance précédente à lire — premier passage, reprise après interruption, changement de matériel. Ce n'est pas le cœur du moteur, c'est son filet.

Forme retenue, Brzycki généralisée : `reps = 1 + (1 − L/Lmax)/k`

| Exercice | Lmax | k | Lecture |
|---|---|---|---|
| Développé couché barre | 130,0 | **0,0385** | perd 1 rep tous les 3,8 % de charge |
| Squat barre | 130,0 | **0,0513** | 1 rep tous les 5,1 % |
| Soulevé de terre barre | 162,5 | **0,0500** | 1 rep tous les 5,0 % |
| Développé militaire barre | 67,5 | 0,0700 | 1 rep tous les 7,0 % |
| Développé couché haltère | 88,0 | 0,0303 | 1 rep tous les 3,0 % |
| Développé militaire haltère | 80,0 | 0,0500 | 1 rep tous les 5,0 % |
| Tirage poitrine poulie | 73,0 | 0,0213 | 1 rep tous les 2,1 % |

**Le couché est le plus raide** : ses reps chutent plus vite quand la charge monte. Cohérent avec le profil bras courts documenté au cadrage. Un `k` unique aurait rendu les trois barres indiscernables.

### 15.1 Comparaison des formes — testé, tranché

Quatre équations ajustées à un paramètre par exercice, évaluées en marche avant sur les 8 dernières séances :

| Formule | Erreur médiane | Sur séries ≥ 10 reps |
|---|---|---|
| **Brzycki généralisée** | **2,00 rep** | **2,67** |
| Epley généralisée | 2,64 | 3,62 |
| Exponentielle à plateau | 3,11 | 4,32 |
| Puissance (Lombardi) | 5,81 | 7,35 |

Changer d'équation ne résout rien : ce qui manque n'est pas la forme de la courbe, c'est la distance à l'échec (§17).

### 15.2 Exclusion du poids de corps non lesté

Les tractions donnent `k = 0,0116`, trois fois plus plat que tout le reste, parce que **la charge ne varie pas**. Sans variation de charge, la relation charge/reps n'est pas identifiable.

> **Les mouvements au poids de corps non lesté sont exclus du modèle.** Ils restent dans le volume, et progressent par la double progression (§9.17 : la consigne des charges, la charge valant le poids du corps).

---

## 16. Le maximum estimé — domaine, forme, statut

### 16.1 Domaine

L'erreur du modèle explose avec le nombre de reps :

| Reps observées | Erreur |
|---|---|
| 3 – 6 | 0,4 à 0,9 rep |
| 8 | 1,4 |
| 10 | 2,0 |
| 12 | 3,0 |

Ça confirme empiriquement la borne du référentiel §2 : **e1RM exploitable ≤ 8 reps**. Au-delà, l'estimation n'est pas affichée. *(Remplacé : le domaine du code est §9.51, 3 à 10 reps pour tous les exercices — 1 à 2 reps = plancher « au moins » ; 11 reps et plus : non affiché.)*

### 16.2 Trois règles d'affichage

> **1. Calculé uniquement sur les séries de 8 reps ou moins.**
> **2. Sorti en fourchette, jamais en nombre sec.**
> **3. Présenté comme une estimation, jamais comme un record.**

Contrôle contre les barres réelles : couché 134,0 estimé vs 140 réel ; squat 141,1 vs 145 ; soulevé 172,5 vs 170. Erreur ~4 %, soit **le niveau du bruit irréductible du 1RM lui-même** (Grgic 2020, CV médian 4,2 %). Il n'y a plus rien à gratter.

> **Révisé le 16/10/2026 (décision d'Aurélien D1, audit du 16/10)** : « La force estimée reste, comme progression (page de l'exercice : « Force estimée ≈ 157 kg, d'après 140 × 5 », sa courbe) ; elle sort des records, des médailles, du fil et de l'XP ; les records sont les vraies barres. »
> Ce qui en suit pour les trois règles :
> - **la règle 3 est tenue** : la force estimée n'est ni un record, ni une médaille, ni une ligne du journal `records`
>   (§9.23), ni un record du fil, du récap de groupe ou du jeu (XP, succès) ;
> - **la règle 2 cède à la forme décidée** : « Force estimée ≈ 157 kg, d'après 140 kg × 5 » — un nombre avec « ≈ », et
>   **la série qui le donne** (la fourchette disait l'incertitude ; la série dit d'où vient le chiffre, et l'utilisateur
>   voit qu'il vient de 5 reps ou de 10). Sur la page de l'exercice seulement, hors de « TES RECORDS » ;
> - **la règle 1 cède à la plage de ECRAN-SAISIE §7 bis.15** (3 à 10 reps, une charge soulevée, jamais au poids du
>   corps), plus récente (06/10/2026) et la seule câblée (`Modele.estimable1RM`) : la page dit la meilleure estimation
>   des séries de travail de 3 à 10 reps, sur le périmètre des records (§9.23 : 12 mois pour un matériel de salle). À
>   10 reps, l'erreur mesurée (§16.1 : 2 reps) reste lisible puisque la série est dite. *Si Aurélien veut revenir à
>   8 reps, c'est `UN_RM_REPS_MAX` (`modele.js`), une constante.*
> Pas de courbe sur la page aujourd'hui (aucune vue de courbe n'y est construite) : une courbe demanderait une maquette.
>
> **15/11/2026 (§9.51 bis)** : un seul chiffre de force — la tête de la courbe est la `force` de la fiche (`Modele.libelleDeForce`), le trajet dit les deux bouts, « Pic ancien » dit son mode.
>
> **15/11/2026 (§9.51)** : une seule éligibilité (`Modele.eligibilite1RM`) ; 1 à 2 reps = un plancher « au moins » (affichage seulement, le coach ne le lit pas) ; l'assisté, le lesté et les élastiques n'ont plus aucun max estimé ; la courbe existe (206) et dit sa fenêtre.

### 16.3 Le défaut de Hevy, à ne pas reproduire

Hevy affiche « Meilleur 1RM : 186,67 kg » au soulevé hex. Ce nombre est calculé par Epley sur une série de **10 reps**, hors du domaine où la formule tient, sur le mouvement où toutes les équations se plantent le plus (LeSuer 1997).

Formulation retenue à la place : *« Ton maximum estimé : 170 à 190 kg. Tu n'as jamais soulevé ça — ta barre la plus lourde reste 150 kg. »*
*(Remplacée le 16/10/2026, D1 : « Force estimée ≈ 157 kg, d'après 140 kg × 5 », sur la page de l'exercice, à côté de ses records en vraies barres.)*

Et quand aucune série de la séance n'est sous 8 reps, l'app affiche **un tiret**. C'est exactement là que Hevy invente 173,33 kg.

### 16.4 Les records sont calculés sur les séries de travail

Même défaut chez Hevy sur les records : à 15 reps le record affiché est 20 kg (la barre à vide) et à 5 reps 100 kg (un échauffement). Trois lignes sur sept étaient de la chauffe. Le « meilleur volume de séance » à 7 220 kg compte 4 séries d'échauffement ; le vrai record en séries de travail est **5 100 kg**.

> **Tout record, toute médiane, toute table de charges se calcule sur les séries de travail uniquement.**

### 16.5 La charge de travail

Nouvelle mesure propre à TrainHub, placée en premier sur la fiche d'exercice : **la médiane des séries de travail**. Ni tirée vers le haut par la série la plus lourde, ni vers le bas par la montée en charge. C'est le seul chiffre qui répond à « je soulève combien à cet exercice ».

---

## 17. Le calage par l'effort

### 17.1 Le diagnostic

Le modèle échoue parce qu'il **devine** la distance à l'échec. Une série de 12 arrêtée à 3 reps en réserve et une série de 12 menée à l'échec s'écrivent identiquement — et ne portent pas la même information. La première n'en porte aucune.

Testé et écarté : changer d'équation (§15.1), raccourcir la fenêtre (§18.2). Ni l'un ni l'autre ne comble le manque.

### 17.2 Règle

> **ARCHIVÉ — remplacé par §9.21.** La « durée à déterminer » du calage n'existe pas : le calage est série par série (§9.21), sans phase d'incitation. Les sections 17.2 bis et 17.3 restent vivantes.

> **À l'ouverture d'un compte, et pendant une durée à déterminer, l'app incite à renseigner l'effort. L'incitation s'étend temporairement aux exercices d'isolation. Elle cesse ensuite.**

| Paramètre | Valeur |
|---|---|
| Portée normale | polyarticulaires |
| Portée pendant le calage | tous exercices |
| Ce qu'on cherche | séries proches de l'échec — 2 reps en réserve ou moins |
| Ce qui ne sert à rien | 3 reps en réserve ou plus |
| Durée | **à mesurer sur données réelles** (§22.1) |

### 17.2 bis La question de réserve — décidée le 12/10/2026 (chantier 78)

> **Le coach demande, une fois par exercice, ce qu'il restait sur la dernière série.** Sans la réserve, un pari tenu
> pile ne dit rien : on s'arrête à la cible. Avec elle, le coach voit ce qu'il y avait au-delà.

**Où** : dans la carte de repos qui suit la **dernière série de travail** d'un exercice qui a un pari ce jour-là :
« Dernière série : 130 kg × 5. Il t'en restait combien ? » et quatre boutons **0 · 1 · 2 · 3 ou +** (les valeurs de
`sets.ressenti` : `reste_0` … `reste_3_plus`). Un tap écrit le ressenti de cette série, par le même chemin que la
feuille d'effort (§17.4) ; rien ne bloque, rien ne s'ouvre ; la question part avec la fin du repos ou la série
suivante. Jamais sur une chauffe, une dégressive, un exercice sans pari, ni quand l'effort est déjà noté.

**Quand** — la décision est celle du plan (`planDeSeance`), figée pour la séance comme la consigne. Pour chaque
exercice qui a un pari, sur ses séances depuis le **lancement** (`LANCEMENT_RESERVE`, une date fixe) :
1. **Silence** : si ses 5 dernières séances depuis le lancement n'ont aucune réserve notée sur leur dernière série de
   travail, la question ne vient que les jours de rappel (4).
2. **Écart** : si ses 6 dernières réponses (de tout temps) donnent une réserve moyenne ≥ 2,5 (le coach est trop
   prudent) ou au moins 3 « 0 » (trop optimiste), la question vient à chaque séance.
3. **Calage** : dans les 42 jours qui suivent sa première séance depuis le lancement, la question vient à chaque
   séance.
4. **Rappel** : sinon, une séance sur trois — quand le rang de la séance du jour parmi ses séances depuis le lancement
   (0 pour la première) est un multiple de 3.

Réserve d'une réponse : `reste_N` → N (`reste_3_plus` → 3) ; un RPE → 10 − RPE, borné de 0 à 3.
**Au plus 4 questions par séance** : parmi les exercices retenus, ceux qui ont le moins de réponses dans les 42
derniers jours, puis dans l'ordre du plan ; la liste garde l'ordre du plan.

**Invariant I45** : une question n'est posée que sur la dernière série de travail d'un exercice qui a un pari ; au
plus quatre par plan ; même entrée, mêmes questions (I12).

**Ce qu'on n'en fait pas encore** : rien ne change dans les consignes ni dans les paris (`predictions` reste immuable).
Les réponses servent d'abord à mesurer (« tes séries visées à 5 en contenaient 6,2 ») ; le rythme de progression
personnel (feuille de route n° 9) les lira quand elles seront assez nombreuses.

**Pourquoi ainsi** : l'estimation de la réserve est fiable de 0 à 2-3 reps, floue au-delà (d'où « 3 ou + ») et
s'affine avec l'habitude ; à chaud, au repos, elle est plus juste qu'après coup. Un calage puis un rappel garde les
réponses sincères (une question à chaque séance, toute l'année, finit ignorée) ; c'est la règle du §17.5 : « l'incitation
existe pendant le calage, jamais en permanence ».

### 17.3 Trois crans, pas dix

> **Boutons : ≤ 7 facile (3 reps ou plus en réserve) / 8-9 dur (1 à 2 reps) / 10 max (plus rien).**

La coupure est à 7 et non à 6 : en RPE de force, 7 signifie trois reps en réserve, 9 une seule.

Justification, référentiel §3 : les gens **ne peuvent physiquement pas** résoudre les gradations fines loin de l'échec. L'exactitude est bonne entre 0 et 2 reps en réserve, mauvaise au-delà de 4, et se dégrade sur les séries longues. Une échelle à 3 crans près de l'échec est plus honnête qu'une échelle à 10 crans dont 6 sont du bruit.

Le chiffre exact reste visible et saisissable en colonne pour ceux qui le connaissent. **Jamais d'effort sur une série de chauffe.**

#### Les demi-points — bandes fermées

Les trois crans ci-dessus sont définis sur des entiers. Une source externe en produit des demi : sur les 93 RPE de l'historique (§21.5), **15 valeurs tombent entre les crans** — huit à 7,5, sept à 9,5. Seize pour cent des données sans case.

> **Bandes retenues : `facile` = RPE < 8 · `dur` = 8 à 9,5 · `max` = 10.**

Répartition obtenue sur les 93 : **19 % facile, 62 % dur, 18 % max.** Aucun cran ne se vide.

**Le 9,5 est le seul arbitrage réel**, parce que le §17.4 fait compter une série `max` avec une rep en moins. Six séance-exercices de l'historique contiennent un 9,5 ; le classer en `max` **fait basculer trois d'entre elles** de « palier tenu » à « palier non tenu », alors que les reps visées étaient faites.

Cas mesuré, squat du 2 février : `125×4 @8,5 · 125×4 @9,5 · 125×4 @9,5`, cible 4 reps. Trois séries de quatre réalisées. Avec la pénalité, l'app en compte **une sur trois** et refuse le palier.

Deux raisons de placer 9,5 dans `dur` :

1. Le cran `max` est défini comme « plus rien en réserve ». À 9,5 il reste quelque chose : la valeur ne remplit pas la définition, l'y forcer serait un abus de langage.
2. L'erreur produite est celle dont ce projet se méfie le plus. Répondre « palier non tenu » à trois séries de quatre à 125 kg appartient à la même famille que l'Insolvency et le mur de rouge : une prudence qui punit quelqu'un qui a fait le travail. Répétée trois séances, elle déclenche la stagnation et fait redescendre l'escalier (§14).

Rien n'est perdu pour autant : la valeur exacte reste stockée à côté du cran. Le cran pilote l'algorithme, la valeur brute permettra de vérifier plus tard — via la table de prédictions — si la pénalité aurait mieux fait.

#### Le ressenti, lu en crans — 19/09/2026

L'écran de saisie propose aussi un **ressenti** en reps restantes, exclusif du RPE : une série porte l'un ou l'autre, jamais les deux. C'est la voie normale de la saisie v2 — sur 28 768 séries, 288 seulement portent un RPE. Il se lit sur les mêmes trois crans :

| Ressenti | Cran |
|---|---|
| reste 3 ou plus (`reste_3_plus`) | `facile` |
| reste 2 (`reste_2`), reste 1 (`reste_1`) | `dur` |
| reste 0 (`reste_0`) | `max` — une rep de moins pour le niveau validé (§9.2, §17.4) |

Même frontière que les bandes du RPE : trois reps en réserve ou plus, c'est un RPE de 7 ou moins ; « reste 0 » ne laisse plus rien, comme un RPE de 10. **Un seul endroit du code traduit une série en cran**, qu'elle porte un RPE ou un ressenti ; tout ce qui a besoin du cran (le niveau validé, la preuve « effort facile » du réglage Franc, §9.8) passe par lui.

### 17.4 Mécanique

Le champ se met en surbrillance **30 secondes après la validation de la série**, pendant le repos — l'utilisateur est lucide et n'est plus sous la barre. Tapable avant s'il veut. Un tap. Aucun blocage si ignoré : l'app **ne suppose rien** et applique la validation normale sur les reps brutes.

~~Une série marquée « max » compte **−1 rep** pour la validation du palier uniquement.~~ **Révisé le 11/10/2026 (68B) : une série « à fond » (RPE 10 ou « reste 0 ») est tenue, mais on ne monte pas sur sa foi.**

- ~~**Ce qui se décide** compte toujours une rep de moins, comme avant~~ — **révisé le 11/10/2026 (74) : une série à
  fond compte ses reps, partout** : le niveau validé, le test, l'échelle, l'observation d'un pari, le bilan. On
  n'enlève pas une rep réellement faite (« un record, c'est une rep à RPE 10 : elle compte »).
- **Après elle, le coach ne monte pas, et ne recule pas à cause d'elle.** Quand la dernière séance d'un exercice a au
  moins une série de travail à fond, sa consigne suivante part du calcul **sur les reps faites**, puis, dans cet ordre :
  1. **Pas de « tout passe »** : si le calcul sur les reps faites donne « tout passe » alors que le **calcul prudent**
     (chaque série à fond compte une rep de moins, la règle de 68B) ne le donne pas, l'état, la ligne et le test sont
     ceux du calcul prudent.
  2. **Pas de test plus lourd** que la charge la plus lourde de cette séance (un test sans charge chiffrée est un cran au-dessus : il compte comme plus lourd) : sinon, l'état et le test sont ceux du
     calcul prudent.
  3. **Pas de rep de plus** : à une charge où une série de cette séance a été faite à fond, la visée (de la ligne
     comme du test) ne dépasse pas le plus grand nombre de reps fait à cette charge dans cette séance.
  4. **Pas de série de test en plus** : si le test est à une charge faite à fond dans cette séance, ses séries ne
     dépassent pas le plus grand de deux nombres — les séries faites à cette charge dans la séance, et celles du
     calcul prudent ; si on le ramène, l'état est celui du calcul prudent.
  Le **niveau** et le **palier** restent ceux des reps faites. Une charge plus légère que celles faites à fond n'est
  pas plafonnée par elles (une série à fond à 100 kg × 3 ne ramène pas la visée de 80 kg × 10).
- *Simulation du 11/10 (v2), sur les 79 séance-exercices notées à fond :* 26 consignes inchangées ; 19 où les reps
  faites changent le niveau ou corrigent un recul sans rien à bloquer ; 34 où une montée est bloquée (rep de plus
  31 fois, test plus lourd 6, « tout passe » 4, série de test en plus 2). **Les reculs injustes de 68B sont
  corrigés** : couché 01/09/2026, test 125 × 3 à RPE 10 → test gardé à 125 × 3 (au lieu de l'étirement à 122,5) ;
  soulevé 10/01/2026, 160 × 3 → test gardé à 160 × 3 (au lieu d'un retest à 145) ; couché 08/09/2026, 122,5 × 6, 5,
  5 à RPE 10 → niveau 5 (au lieu de 4), sans test proposé.
- **Ce qui se dit** ne change pas (68B) : « sans marge », jamais « pas encore » pour des reps faites ; en séance,
  après une série à fond, ni élan ni proposition.
- **24/10/2026, décision d'Aurélien (154, l'effort visé, §9.26)** : une série à fond (« à l'échec », `reste_0`, RPE 10) a
  une **réserve 0**, donc **sous la réserve visée** de toute zone (V ≥ 1) : le coach **ne monte pas** sur sa foi, même au
  haut de la zone — une zone tenue seulement à l'échec n'est pas encore tenue. Les cas « sans marge » de 74 qui posaient un
  test ne le posent plus (`v2-sans-marge-74.test.js`, `v2-j-ai-mal.test.js` : l'écart y est nommé). Et la puce la plus
  haute étant « 3 et + », la montée par la réserve (R ≥ V + 2) ne joue que pour V ≤ 1 : jamais au Lourd ni au Mix en
  Normal, jamais en Prudent — voulu (prudence sur les charges lourdes ; le test du haut de zone continue de jouer).
- **25/10/2026, décision d'Aurélien (169, « jamais bloqué »)** : la garde de 154 ne dure plus qu'**une séance au haut de la zone** : la séance suivante, encore au haut de la zone à la même charge avec R < V (l'échec compris), pose le test, **par-dessus le plafond 2** ci-dessus (un test plus lourd après une série à fond). Exemple réel : couché 08/09/2026, 122,5 × 6, 5, 5 à RPE 10, précédé du 01/09 (122,5 × 5, 5, 5 à RPE 9,5) → test à 125 × 3 (`v2-sans-marge-74.test.js`). Le Prudent vise 2 en Lourd et en Mix.

**23/10/2026 (152) — « À l'échec » est un cran `max`.** Une série `echec` à 1 rep ou plus porte le cran `max` sans que l'utilisateur ait rien noté de plus (`cranDeSerie`, `palier.js`) : mêmes conséquences que `reste_0` / RPE 10 (68B, §17.4) — ses reps comptent, la charge ne monte pas sur sa foi. À 0 rep : pas de cran.

### 17.5 Deux réserves de fond

**Fiabilité.** Le calage sera bon sur les barres, moins bon sur les séries de 15.

**Boucle fermée.** Si l'app pousse durablement vers l'échec pour alimenter son propre modèle, elle observe les conséquences de ses propres consignes — niveau 3 du cadrage, explicitement interdit.

> **L'incitation existe pendant le calage, jamais en permanence.**

### 17.6 Écarté

Une **séance de calage dédiée** (2-3 séries à l'échec à charges espacées) : elle coûte une vraie séance et de la fatigue, et ne peut pas couvrir 60 exercices. L'effort sur séances normales donne la même information à coût nul.

---

## 18. Écriture du modèle en base

> **ARCHIVÉ — remplacé par §9.21.** `v2/js` ne lit pas `user_exercise_model` ; aucune écriture de modèle n'est prévue.

### 18.1 État et décision

`user_exercise_model` contient 60 lignes en `charge_reps_v1` (forme Epley). La table est **append-only** avec un champ `parametres` en JSONB libre : aucune migration nécessaire, il suffit d'écrire de nouvelles lignes que l'app lira en priorité.

Les 57 lignes recalculées ont un **bruit médian de 2,2 reps** :

| Exercice | Bruit |
|---|---|
| Développé couché barre | 1,00 rep |
| Squat barre | 1,50 |
| Soulevé de terre barre | 1,69 |
| Rowing poulie assis | 3,44 |
| Leg curl assis | 3,77 |

Écrire un modèle qui se trompe de 3 reps sur la moitié des exercices violerait le référentiel §2 (aucune décision sous la bande de bruit).

> **Décision : on n'écrit pas maintenant. Le modèle sera écrit après la phase de calage, en `charge_reps_v2_brzycki`.**

### 18.2 Pondération temporelle

Balayage complet en validation hors échantillon : optimum à **21 jours de demi-vie, masse effective minimale 8 séries**, pour 1,80 rep d'erreur médiane. Sous ce plancher, la fenêtre s'élargit automatiquement.

| Pondération | Erreur médiane (13 exercices) |
|---|---|
| Fenêtre sèche 120 j | 2,97 reps |
| Demi-vie 8 semaines | 2,57 |
| Demi-vie 6 semaines | 2,22 |
| Demi-vie 4 semaines | 2,06 |
| **Optimum balayé (21 j / masse 8)** | **1,80** |

Deux exercices se dégradent avec une fenêtre courte (couché haltères, hack squat) : ils sont trop peu fréquents, d'où le plancher.

**Retenu comme paramétrage, à revalider après le calage** (§22.2) : ces chiffres ont été obtenus sans aucune donnée d'effort, sur un modèle qui devine la distance à l'échec.

### 18.3 Ce qui est déjà tranché pour l'écriture

| Point | Décision |
|---|---|
| Nom de version | `charge_reps_v2_brzycki` |
| Bruit | **stocké en base** — il est mesuré, il fait partie du modèle |
| Fourchette | **calculée à l'affichage** — largeur ajustable sans recalcul |
| Migration | aucune — table append-only |

---

# PARTIE E — CE QUE L'APP DIT

## 19. L'ancre lourde permanente

Question posée : faut-il alterner des blocs de force et des blocs d'hypertrophie plutôt que rester dans un seul registre ?

### 19.1 Ce que dit la littérature

Quand on compare des programmes périodisés à des programmes qui ne changent jamais, les écarts sont **petits et inconstants sur la force, à peu près nuls sur l'hypertrophie**. La périodisation en blocs a un intérêt réel — arriver au pic un jour donné — mais c'est un intérêt de compétiteur.

Deux mécanismes restent vrais et suffisent :

- **La force est spécifique à la charge.** Sans lourd, le max ne bouge pas, même si le muscle grossit.
- **L'hypertrophie est indifférente à la zone de reps** entre 5 et 30, tant qu'on va près de l'échec.

### 19.2 Position retenue

> **Pas de bascule en blocs. Une ancre lourde permanente, et une rotation d'exercices.**
>
> *Amendé le 05/10/2026 (chantier 53, §9.22)* : **des blocs, dans la force seulement** — un programme peut faire alterner les barres entre **Lourd (3-5) et Mix (6-8)**, jamais au-delà : l'ancre lourde n'est jamais quittée des semaines entières (la raison 2 ci-dessous tient), et la variation de volume et d'intensité qui aide la force des pratiquants entraînés (§9.10, Moesgaard) est là. Les accessoires ne sont pas périodisés (la périodisation n'aide pas le muscle). Sans programme, rien ne change.

Trois raisons, dans l'ordre :

1. **La cible n'a pas de date de compétition** (cadrage §1). Le principal argument de la périodisation ne s'applique pas.
2. **Alterner ferait perdre du lourd** pendant des semaines pour le récupérer ensuite.
3. **En recomposition, c'est le lourd qui protège la force** quand l'apport baisse. L'abandonner un mois est le pire moment.

Ce qui mérite de tourner, c'est le **choix des exercices** — pour les articulations et pour la lassitude — pas la zone de reps. C'est là que l'intuition des coachs a raison.

> **Amendement 221 (02/11/2026) — le bloc Hypertrophie.** La liste des zones d'un bloc devient une fonction de l'objectif (`Moteur.zonesDeBloc`, lue par l'écran « Ajuster le bloc », « Faire de ce dossier un programme » et I37) : **Lourd, Mix** pour tous ; **Hypertrophie (8-10)** en plus pour **Muscle** et **Les deux** seulement (Force, Forme, Calisthénie : inchangé). **La grosse série gardée** (`blocs.grosse_serie`, case « Garder une grosse série lourde », activée par défaut en Les deux, désactivée en Muscle) : sur le squat et le couché, une première série en **Lourd (3-5), garde 1**, puis des reculs en 8-10 par le mécanisme de la 193-1/193-5 (Spiering et coll. 2021 : la force se maintient avec une série lourde par semaine). **Le soulevé de terre reste en Mix (6-8)** (convention de kinés et de coachs) ; les accessoires suivent leur zone actuelle (aucune ligne posée). **Après un bloc Hypertrophie, la carte propose Lourd** (accumulation → intensification), jamais Hypertrophie par défaut. **Un bloc en cours** passe de Mix à Hypertrophie par « Ajuster le bloc » sans perdre sa semaine ni sa décharge (`Moteur.ajusterBlocEnCours`). **Pourquoi** : « Hypertrophie (8-10) : plus de volume pour le muscle ; ta première série reste lourde pour garder ta force. » **I37** : un bloc porte une zone connue (Lourd, Mix, Hypertrophie) ; la restriction par objectif vaut pour ce qui est **proposé** et pour la **création** ou le changement de zone d'un bloc (« Ajuster le bloc », « Faire de ce dossier un programme », écriture), **pas pour un bloc déjà lancé** : si l'objectif change pendant un bloc Hypertrophie, le bloc va à son terme et la proposition suivante suit le nouvel objectif (une décision ne s'efface jamais en silence). **I114** : une grosse série gardée n'existe que dans un bloc Hypertrophie ; le soulevé y est posé en Mix, jamais en 8-10. *Limite connue : la structure « grosse série + reculs » est portée par `structureDeBloc` et le registre ; son application aux lignes de la routine reste à câbler au plan (suite du 221).*
>
> **Amendement 228 (02/11/2026) — la consigne de la grosse série.** Vu sur le téléphone : la grosse série du couché recevait l'escalier de plusieurs séries (« tes séries restées à 130 kg passeront une à une », une ligne « test » à garde 0) et « Ta zone : Lourd, choisie par toi ». Désormais, quand `structureDeBlocDuJour` dit `grosse`, l'app passe `grosseSerie` à `consigneDExercice` : le moteur ne relit, de chaque séance, que la plus lourde série de travail (`groupesDeLaGrosseSerie` — une série suivie, la double progression sur elle, la garde du réglage) ; le fondement porte `grosseSerie` et le Pourquoi dit « celle de la grosse série de ton bloc Hypertrophie : ta première série reste lourde pour garder ta force ; les suivantes sont des reculs. »

> **Delta du 26/11/2026 (D1, décision du fondateur : « Oui », 26/11 à 12 h) — le bloc suivant lit le but.** *Il retourne §19.2 (raisons 2 et 3 : « l'ancre lourde n'est jamais quittée », « c'est le lourd qui protège la force ») et l'amendement 221 (« Après un bloc Hypertrophie, la carte propose Lourd ») pour Muscle et Forme ; il l'écrit ici plutôt que de le laisser se lire en creux.* Raison : en Muscle, la règle fixe donnait Mix, Lourd, Mix, Lourd (la moitié des semaines de travail des barres à 3-5 reps, rejeu du 26/11 : 9 sur 18 en 24 semaines), alors que la grosse série était désactivée par défaut, donc le bloc Lourd était la seule exposition lourde ; aucune source ouverte ne fait de Lourd la suite d'un but muscle (RP, Helms, SBS). `Moteur.blocSuivant(bloc, phases, objectif)` (`profil.objectif` brut, comme `zoneDuPremierBloc` ; les quatre appelants le passent) : **Muscle** → **Mix (6-8) ⇄ Hypertrophie (8-10)**, jamais Lourd par défaut, et un bloc Lourd en cours va à son terme puis passe à Mix ; **Forme** → Mix ; **Force et Les deux** → inchangé (Mix ou Hypertrophie → Lourd → Mix) ; **sans réponse** (et Calisthénie) → **le coach garde Lourd**, sans deviner le but. **La grosse série reste** : un bloc Hypertrophie PROPOSÉ en Muscle porte `grosse: true`, la case « Garder une grosse série lourde » est cochée par défaut dans « Ajuster le bloc » (squat et couché, Lourd 3-5 garde 1 puis reculs 8-10 : le mécanisme de l'amendement 221, inchangé) ; la personne peut la décocher ; un bloc Hypertrophie que la personne choisit elle-même garde le défaut du 221 (coché en Les deux seulement). **Lourd reste toujours au menu** (`zonesDeBloc`, I37). Une phase (193-2) ne change pas. Rien d'écrit : un bloc déjà créé garde sa zone (I37), le retour est une fonction. **La phrase** (VOIX) : « Le suivant : Mix (6-8) sur tes mouvements à la barre, 4 semaines, décharge la dernière semaine. Les autres exercices gardent leur zone. » (Muscle, Forme), « … Hypertrophie (8-10) … » ; sans réponse, « Le suivant : Lourd (3-5) sur tes mouvements à la barre… » ; « Le suivant, **comme le font les programmes de force** : Lourd (3-5)… » ne s'écrit plus qu'à Force et Les deux. Invariants relus : I37 (zone de bloc connue ; Lourd proposé pour tous), I39 (le schéma se tait en bloc : inchangé), I114 (grosse série seulement en Hypertrophie, soulevé en Mix : inchangé), I23 (aucune série de plus en zone force : l'Hypertrophie n'est pas une zone force). Tests : `tests/unit/v2-blocs-par-but.test.js`.

### 19.3 Conséquence sur le moteur

Le §8 le permet déjà : force et hypertrophie **coexistent** sur un même exercice, chacune avec son palier. Le moteur n'a donc rien à cycler. La marche 5 de l'escalier (§14) propose un changement de format sur **un exercice qui bloque**, jamais sur l'ensemble du programme.

**Ce paragraphe est un principe de conception, pas un algorithme.** La fabrication de programmes est un chantier à part (§20).

---

## 20. Registre de communication

Conforme au cadrage : **descriptif, jamais prescriptif sur l'historique.**

| Situation | Formulation |
|---|---|
| Progrès en reps | « 122,5 kg, ta meilleure séance à cette charge de travail. » |
| Consigne | « 125 kg × 5 » — en jaune, sous le nom (ECRAN-SAISIE §3.1) |
| Consigne à deux charges | « 125 kg × 5 » puis « 130 kg × 4 sur la dernière série » |
| Test gardé | « Ton test à 130 kg, mardi, est au bas de ta zone : on le garde sur la dernière série. » |
| Test réussi dedans | « 130 kg : 3 reps mardi, 4 aujourd'hui, dans ta zone. » + « La prochaine fois : … » |
| Test raté | « 130 kg × 2 : pas encore dans ta zone. » + « La prochaine fois : 125 kg × 5, puis 127,5 kg × 3 sur la dernière série. » |
| Zone étirée | « Ta machine ne permet pas un plus petit cran : ta zone s'étire. On retestera 32 kg quand tu feras 16 reps à 28 kg. » |
| Reprise | « Reprise après une pause : ta charge de travail, sans rep de plus. » — même préfixe pour la reprise d'un cran en dessous (« Reprise après une pause : un cran en dessous, à 122,5 kg. ») ou à la charge de travail (« Reprise après une pause : on reprend à ta charge de travail, sans rep de plus. ») : la suite de la phrase distingue les deux, jamais le mot « longue » — jamais la durée de l'absence |
| Proposition en séance (§9.14) | « 125 kg × 8, 3 de plus que visé : je passe ta série 2 à 130 kg, vise 3 à 5. » — appliquée d'office, **sans question** ; à 5 reps de marge : « … ta série 2 passe à 125 kg, vise 3 à 5. Ou 130 kg, si tu te sens bien ? » (**la seule question du coach**) — en jaune, dans la grille |
| Montée tenue | « 130 kg × 5, dans ta zone : ton test a avancé d'une série. » — sans test prévu : « 125 kg × 9, dans ta zone : tu montes dès aujourd'hui. » — au haut de la zone : « 130 kg × 5 : le haut de ta zone. » **Un fait, jamais un « bravo »** |
| Montée pas encore tenue | « 130 kg × 2 : pas encore. On revient à 125 kg. » — en gris |
| Proposition refusée, Entretenir | rien |
| Seuil dépassé | « 122,5 kg × 6 reste ta meilleure charge de travail depuis 4 séances : c'est plus long que d'habitude pour toi. » + la marche suivante — « plus long que d'habitude » seulement si c'est vrai pour la personne, sinon « 122,5 kg × 6 reste ta meilleure charge de travail depuis 4 séances. » (§12.8, 25/09/2026 ; formulée le 30/09/2026) |
| Frère qui progresse | « Ta barre tient, mais tes haltères sont montés à 92 kg. » |
| Muscle limitant | « Tes triceps et tes épaules montent, tes pecs seuls stagnent. Piste à vérifier, pas un diagnostic. » |
| Ratio extrême | « Ton squat vaut 1,04 fois ton couché. Chez les pratiquants, le squat vaut environ 1,21 fois le couché. » — un rapport et un repère de pratiquants (ECRAN-SAISIE §7 bis.14 ter), jamais un rang parmi d'autres personnes (corrigé le 12/10/2026 : l'ancienne phrase « dans les 2 % de lifters » comparait à des compétiteurs) |
| Marche 5 atteinte | Une question posée à l'utilisateur (avec le choix entre deux charges, les seules du coach) |

**Aucun rouge. Aucun vocabulaire de risque.** Le seuil est présenté comme une comparaison à ses propres habitudes, jamais à une norme extérieure.

Vocabulaire : l'app ne range jamais une personne parmi d'autres (ni rang, ni percentile, ni « sur 100 pratiquants ») ;
une force se compare à soi-même, un équilibre à un rapport de pratiquants (précisé le 12/10/2026).

### 20.1 Hors périmètre de ce document

> *Mise à jour du 04/11/2026 (243) : le générateur de programmes est livré (chantiers 60-4 et 193-2) ; ce qui suit est le texte d'origine, au futur. Les deux contraintes restent vraies.*

La **fabrication de programmes** — variantes lourdes à pause ou à arrêt, rattrapage de points faibles, rotation planifiée — est un chantier distinct. Deux contraintes déjà fixées pour lui :

1. Un programme fabriqué par l'app sort de la **littérature**, jamais de l'historique de l'utilisateur (cadrage §3.1).
2. Chaque programme proposé s'écrit dans `predictions`.

### 20.2 La voix du coach — réécriture du chantier 49 (29/09/2026)

Validée par Aurélien le 29/09/2026 sur le relevé des 82 gabarits (`RELEVE-PHRASES-COACH-2026-09-29`), selon `VOIX-DU-COACH-V1`. **Les règles, qui s'imposent à toute phrase future :**

1. **Un seul format pour les chiffres, charge d'abord, avec « kg »** : `125 kg × 5` ; une série de reps : `125 kg × 4, 4, 4`. **Un seul formateur** (charges, reps, dates), appelé par le moteur et le plan ; aucune phrase ne formate un nombre elle-même.
2. **La date relative** : « aujourd'hui » ; **le nom du jour** (« mardi ») de 1 à 6 jours avant ; au-delà, « le 13 sept. ». **La date de référence est une entrée** (la date de la séance, `avant`), jamais l'horloge : les fonctions restent pures.
3. **« Palier » n'apparaît dans aucune phrase** : « ta charge de travail ». **« Le moteur » n'apparaît dans aucune phrase** : le coach dit « je » quand il agit, « on » pour un plan commun, rien pour un fait.
4. **Phrases courtes, au « tu », un fait puis sa conséquence.** Jamais de « bravo ».
5. **Le coach applique d'office et le dit** (« je passe ta série 2 à 130 kg ») ; **la seule question** est le choix entre deux charges (§9.14, seconde charge). Aucune autre phrase ne se termine par « ? ».
6. **Une seule formulation par fait** (les doublons du relevé fusionnent) ; la reprise courte et la reprise longue plafonnée se distinguent aussi dans l'en-tête.
7. « Ta machine ne permet pas un plus petit cran » remplace « ton cran ne peut pas être plus petit ».
   **« Cran » est un mot du produit** *(28/10/2026, décision d'Aurélien, 181, D2)* : `VOIX-DU-COACH-V1` le rangeait parmi les mots interdits (principe 3) ; `MOTEUR §20.2` règle 7 et ~35 gabarits l'emploient, jusque dans les réglages. Il est adopté (« un cran de moins », « le gros cran », « deux crans d'un coup ») ; la garde de voix ne le refuse nulle part. `VOIX-DU-COACH-V1` est à mettre à jour de la même façon.
   **« Je » partout où le coach décide** *(28/10/2026, D2)* : une phrase où le coach agit ou propose se dit à la première personne (« je passe ta série 2 à 130 kg », « je te propose… »), jamais à la troisième (« le coach propose »). Les textes d'aide des réglages restent neutres (ils décrivent une option, ils ne décident rien).
8. **Supprimées** (plus jamais produites depuis 49-U8, §7.6) : la phrase grise, le paragraphe de la feuille et le verdict du constat « pas de palier ».

**Garde de la voix** : un test balaie toutes les phrases produites sur les fichiers de cas et les plans générés, et échoue sur « palier », « le moteur », un « ? » hors du choix entre deux charges, un « × » sans « kg » devant, ou une date au format absolu à 6 jours ou moins. **Depuis le 28/10/2026 (181, audit B-M4)** elle lit les onze règles écrites (VOIX-V1 principes 3 à 6, CADRAGE §3 et §3.1 bis, ce §20.2) : aussi le compliment (« bravo »), le jargon (« rampe », « bascule », « étirement », « niveau validé »), l'assiduité et la durée d'une absence, l'ordre et le reproche (« il faut », « tu dois »), « vous », le point décimal, la comparaison à une autre personne, « la science dit » ; elle balaie aussi **les cartes** (marche suivante, lest, alléger, dégressive, plafond, leviers, gros cran, bord) et **les figures** ; les motifs et leurs faux positifs sont dans `tests/unit/fixtures/voix-regles-181.json`. Deux décisions : « cran » est admis (règle 7) ; « max » est admis dans les seules figures (« Ton max la dernière fois : 20 s », la tenue la plus longue, 149), 1RM et « maximum » restent interdits partout. Une carte peut se terminer par un « ? » : elle PROPOSE (VOIX-V1 principe 6, « Une série de plus ? »). Les fautes connues que corrige un autre chantier sont des entrées nommées d'un test « en attente », à retirer à sa fusion. Le texte exact de chaque gabarit est figé par les fichiers de cas (`consigne-48b7`, `constat-48b6b`, `reaction-49r1`) ; la table avant/après de la réécriture est `PHRASES-COACH-REECRITURE-V1` (projet).


---

## 20 bis. La cohérence des phrases — décidée le 01/10/2026 (chantier 49)

> **Chaque chiffre que le coach écrit a une origine dans le plan ; et deux phrases du même plan ne disent jamais deux choses différentes.**

**Chaque chiffre cité porte sa nature**, déclarée par le formateur unique qui l'écrit (`modele.js` : `charge`, `chargeFois`, `serie`, `quand` — jamais un chiffre écrit à la main dans une phrase) :

| Nature | Ce qu'elle doit égaler |
|---|---|
| **cible du jour** (« 92 kg × 11 », « je passe ta série 2 à… », « on tient… ») | une ligne couverte du plan de cet exercice (charge et visée) |
| **fait passé** (« mardi : 80 kg × 10, 10, 6 », « ton meilleur », « ta dernière charge tenue ») | une série réelle de l'historique, à sa date, ou le meilleur du compteur |
| **cible suivante** (« la prochaine fois : … ») | la consigne que le plan donnera à la séance suivante, **par la même fonction** (§9.13 bis) |
| **règle** (« ta zone va jusqu'à 8 », « depuis 4 séances », « 60 % des séries ») | la valeur de la règle dans le plan (zone, compteur, constante) |

**Trois vérifications**, sur chaque plan :
1. **Le jaune colle aux chiffres** : l'en-tête et les phrases jaunes ne citent que des cibles du jour qui sont des lignes du plan. *(Précisé le 16/10/2026, prompt 122, le défaut trouvé au 115 : une ligne d'élan figée tient la place de la ligne de la consigne qu'elle remplace — l'en-tête décrit la consigne sur la disposition, où l'élan compte comme une ligne (I6) — : cette ligne de la consigne reste une cible du jour. Sans quoi, la ligne faite à la charge de la consigne supprimée, « Aujourd'hui : 60 kg × 5 » au-dessus d'un élan à 70 et d'un test à 100 était une violation, alors que l'en-tête disait juste.)*
2. **Le gris colle aux chiffres** : chaque chiffre d'une phrase grise a sa nature et égale sa source.
3. **Le jaune et le gris disent la même chose** : pour un même exercice, deux citations de **même nature** et de **même objet** (la cible du jour d'une même ligne, la cible suivante, le meilleur) ont **les mêmes chiffres**, dans un sens comme dans l'autre ; un mot d'ordre (« première », « dernière ») égale le rang de la série citée.

Plus : **aucune phrase ne contient** `null`, `undefined`, `NaN`, ni un nombre sans unité là où une charge est attendue.

**Où elle tourne** : **I26** dans `verifierPlan` (banc, tests, garde de développement : un écart est un marqueur rouge en prévisualisation, rien en production) ; un test qui balaie toutes les phrases de tous les plans des fichiers de cas et du banc, comme la garde de la voix ; le rejeu (`?rejouer=`) l'affiche pour chaque étape.

**Méthode** : la garde arrive **en mode rapport** — elle liste les écarts qu'elle trouve sur le banc et les fichiers de cas, sans corriger les phrases ; chaque écart se tranche ensuite (la phrase, ou la garde), puis la garde devient bloquante.


# PARTIE F — GARDE-FOUS ET TROUS

## 21. Sept erreurs d'analyse, consignées

Toutes ont été commises par l'assistant et rattrapées par l'utilisateur, jamais par la vérification automatique. C'est le fait le plus important de cette liste.

### 21.1 « À charge identique, tu fais entre 5 et 15 reps »

**Faux** — comparaison de séries à trois ans d'écart. Dans une même séance à charge identique, l'écart médian est de **0,0 rep**.
*Leçon :* toute dispersion se mesure à période contrôlée. Sans date, « dispersion » et « progression » sont indiscernables.

### 21.2 « 62 % de comptes ronds = arrêts arbitraires »

**Faux.** La charge est **choisie pour tomber à l'échec au compte visé**. Le compte rond est le résultat d'un calage précis, pas d'un arrêt arbitraire.
*Leçon :* un motif statistique n'est pas une cause. C'est la fouille de données interdite par le cadrage §3.1 — lire un motif et inventer le mécanisme.

### 21.3 « L'écarté machine plafonne à 100 kg »

**Faux** — montées à 107, 113 et 120 kg constatées. Et à 100 kg sur 43 séries, les reps vont de 10 à 15 : **il progressait en reps**.
*Leçon :* faux positif direct, une progression lue comme une stagnation.

### 21.4 « Aucune série de chauffe dans les données »

**Faux.** Répartition réelle : 15 465 normales, **1 027 échauffements**, 153 dégressives, 59 ratées.
*Conséquence :* la phrase de la v1.2 est corrigée ici. **L'app v2 garde le type « échauffement »** (§4), et tous les records se calculent sur les séries de travail (§16.4).

### 21.5 « Aucune donnée de RPE »

**Faux.** **93 séries** portent un RPE : 6,0 ×2 · 7,0 ×8 · 7,5 ×8 · 8,0 ×17 · 8,5 ×22 · 9,0 ×12 · 9,5 ×7 · 10,0 ×17.
*Conséquence :* c'est peu, mais ce n'est pas rien, et c'est concentré près de l'échec — donc exploitable pour amorcer le calage (§17).

*Mise à jour du 05/11/2026 (243, source : relevé de Claude.ai du 05/11 sur la base, 306 séries sur 29 338 ; code : `importhevy.js` ~329 et ~632) : le RPE de Hevy **EST importé** dans `sets.rpe` (306 séries sur 29 338 aujourd'hui, 0 < rpe ≤ 10, contrainte `sets_rpe_ok`). `ressenti` est une autre notion (l'effort en réserve saisi dans l'app) et reste distinct : le complément du 25/08 ci-dessous, « n'ont jamais atteint la base », est périmé pour `rpe`.*

**Complément du 25/08/2026 — ces 93 valeurs n'ont jamais atteint la base.** Vérification faite : la colonne `ressenti` est vide sur les **16 704 séries**. L'export contient bien la colonne `rpe`, l'import ne la transporte pas.

Ce n'est **pas un bug à corriger** : le code v1 est abandonné et l'import CSV est une fonctionnalité v2 qui n'existe pas encore. C'est donc une **exigence de spécification**, à faire figurer dans le prompt de construction de l'import, faute de quoi le trou sera recreusé à neuf :

> **L'import écrit le cran dans `ressenti` selon les bandes du §17.3, et conserve la valeur brute dans une colonne voisine. Aucun effort n'est écrit sur une série de chauffe.**

L'enjeu a grandi depuis : tant que l'écran de saisie n'existe pas, l'import est le **seul canal** par lequel une donnée d'effort peut entrer. Chaque séance notée en attendant est perdue sans lui.

**Ce que l'import ne pourra jamais apporter, quelle que soit la voie.** L'API du fournisseur a été examinée le 25/08 : son objet « série » expose `type`, `weightKg`, `reps`, `distanceMeters`, `durationSeconds`, `rpe` — **aucun horodatage par série**. Les heures n'existent qu'au niveau de la séance, comme dans le CSV. La colonne `validee_a`, qui porte le temps de repos réel, ne se remplira donc **qu'avec l'écran de saisie de l'app**. Aucune intégration externe ne la comblera.

*Noté sans être retenu :* cette API expose aussi des identifiants d'exercices stables (qui rendraient inutile la table `exercise_alias` et ses 217 correspondances par texte) et une synchronisation incrémentale sachant exprimer les modifications et les suppressions. Écarté pour l'instant — l'app est construite pour **remplacer** cette source, investir dans son intégration reviendrait à soigner un pont destiné à disparaître.

### 21.6 Dates mal parsées

`pd.to_datetime(start_time, format='mixed')` produit **12 905 valeurs vides** et une fausse date maximale de novembre 2025.
*Règle :* **toujours utiliser la colonne `dt`.** Vraie date maximale : 22 août 2026, zéro valeur vide.

### 21.7 Séries lues sans tri par rang — la plus grave

Détaillée au §1.2. La règle existait déjà et n'a pas été appliquée.

---

## 22. Ce qui n'est pas tranché, et ce qui a été écarté

Nommer un trou ne coûte rien. Le combler à l'intuition coûte trois versions.

### 22.1 Durée de la phase de calage

> **ARCHIVÉ — remplacé par §9.21** : il n'y a plus de phase de calage à durée mesurée.

Ne se tranche pas sur l'historique : 93 séries avec effort renseigné, c'est trop peu pour dire combien de séances il faut pour stabiliser un modèle.

**Ce qu'il faut mesurer :** sur les premières semaines réelles, à partir de combien de séries proches de l'échec l'erreur du modèle cesse de baisser, exercice par exercice. Le calage s'arrête là.

### 22.2 Où couper exactement le domaine du modèle

> **Remplacé par §9.51 (15/11/2026) : 3 à 10 reps pour tous les exercices, sans famille** ; 11 reps et plus ne sont pas affichés. Les familles 12 / 8 reps et le palier « 50 réserves à 13-15 » ci-dessous ne sont pas câblés (`Modele.eligibilite1RM`).

L'erreur passe de 1,00 rep si on ne garde que les séries ≤ 8 reps à 2,00 si on va jusqu'à 15. Couper à 8 est cohérent avec le référentiel, mais **écarte 36 % des séries d'isolation en poulie**, qui se travaillent rarement sous 8 reps.

**Tranché le 05/11/2026 (245, C3) :** le domaine du modèle est élargi PAR FAMILLE — **12 reps pour l'isolation** (non polyarticulaire, la même notion que `plafondALaSalle`), **8 reps pour le reste** ; **15 seulement quand le carnet comptera 50 réserves notées dans la tranche 13-15** (l'estimation de la réserve se dégrade au-delà de ~12 reps : Halperin et al. 2022, Sports Med 52:377-390, version publiée). *Pas de constante dans le code aujourd'hui* : la recherche (`grep reserve` dans `moteur.js` et `plan.js`) ne trouve aucune borne de reps sur la question « Il t'en restait combien ? » — seul `FATIGUE_REPS_MAX = 12` existe, et c'est une autre notion (la fatigue sur plusieurs semaines, §14.11). C3 est donc une décision de spec : le jour où une borne s'écrit, ce sera UNE constante par famille.

**Le meilleur des questions de saisie (245, D-Q1) :** la question « hausse » et la question du record lisent `Modele.recordsDeLExercice(...).lourde` (le même périmètre que la médaille : douze mois pour un matériel de salle, hors barres comprises), plus `meilleurDeLExercice` sur toute la vie — la médaille et la question disent le même meilleur.

### 22.3 Autres points ouverts

| Point | État |
|---|---|
| Seuils calibrés sur un seul utilisateur | à revérifier sur les autres comptes |
| Seuils 35 / 60 % de la montée en charge (§5.2) | choix produit, à revoir sur données multi-utilisateurs |
| Pesée à jour | dernière le 18/03/2026, tout le reste est un report |
| Exercices en durée et cardio | colonnes différentes à prévoir |
| Progression entre exercices (prise serrée → diamant) | distincte du champ `parent`, non traitée. *Mise à jour du 05/11/2026 (243, source : §9.17 bis, 127 et 175) : traitée pour les mouvements au poids du corps par l'échelle des variantes (§9.17 bis) ; reste ouverte hors de ces échelles* |
| Recalcul des seuils v1.1 sur le fichier reconstruit | paliers et incréments portaient sur un fichier amputé de 12 % |

| Stagnation sous consigne (§12.2 bis, §12.8) | **tranchée le 25/09/2026** : niveau validé, par zone, séances suivies seulement, seuil fixe et mots personnels |
| Réaction série par série (§9.14) | **tranchée le 25/09/2026**, version 1. Ses limites connues, par ordre d'importance : |
| — le ressenti | il ne lit que les reps : 8 reps avec 3 en réserve ou à l'échec ne sont pas la même série. L'app doit collecter le ressenti dès maintenant pour qu'une version 2 s'en serve sur des données réelles |
| — la fatigue normale | il se tait quand ça baisse ; un coach dirait parfois « normal, garde la charge ». À peser : une phrase de plus est une phrase de trop si elle n'apporte rien |
| — une seule montée | pas de deuxième montée dans le bloc : seule la première a été mesurée |
| — le nombre de séries | ajouter ou retirer une série : quatrième sujet du chantier 49, avec l'escalier |
| — l'ordre dans la séance | un exercice après quinze séries sur le même muscle (§12 bis), non mesuré |
| — l'apprentissage | seuil de 3 reps identique pour tous ; à ajuster par exercice sur les paris observés dans `predictions` |
| Escalier (§14) | **tranché le 25/09/2026** : lire le contexte (isolé ou généralisé), alléger si généralisé, stimuler selon la zone si isolé ; réglage selon la vitesse de progression laissé vide ; maquette de la carte et de la semaine allégée à faire |
| Calisthénie : les cinq leviers de progression | non traité, hors chantier 48 |
| Top set suivi de séries allégées (banc M16) | 2 à 5 séances sur 100 ; le moteur y voit un test raté, sans effet — à surveiller |
| Zones, fenêtre de 8 séances, seuils de reprise (3 et 12 semaines) | calés sur cinq profils d'un même entourage et sur la littérature ; à revérifier sur les premières données prescrites |
| Couverture du palier sur le compte B (73,5 %) | pyramides fréquentes : à regarder avant de lui ouvrir le moteur (§7.3) |

### 22.4 Revue externe du 24/08/2026 — ce qui a été retenu et ce qui ne l'a pas été

Document soumis à une relecture indépendante. Quatre objections, deux retenues, une écartée, une reformulée.

| Objection | Verdict |
|---|---|
| **La marche 4 peut proposer une charge aberrante** si le dernier palier validé est ancien | ✅ **Retenue.** Corrigé au §14.2 — trois garde-fous ajoutés |
| **Le poids de corps figé dérive à long terme** | ✅ **Retenue.** Corrigé au §1.3 — signalement à 3 mois |
| **Le pas de la salle est faussé par les salles de passage** (déplacements, hôtel) | ❌ **Écartée.** Le pas exige un écart récurrent **3 fois sur 24 mois** : quelques séances de passage ne l'atteignent pas. Et le garde-fou existe déjà (§10.2) — tout pas non multiple de 0,5 kg bascule sur la médiane. Ne pas rouvrir sans un cas mesuré |
| **Au démarrage, la règle des 8 séances laisse passer des chauffes en séries de travail** | ⚠️ **Mécanisme faux, problème réel.** La chauffe est **taguée**, pas déduite : la règle du §5 ne la voit jamais. Mais la vérification a montré que le tag lui-même est absent 86 % du temps, y compris dans l'historique existant. Traité au §4.1, qui va plus loin que l'objection |

**Trou trouvé pendant cette revue, signalé par aucune des deux relectures :** l'interaction entre les §5 et §6 — la série de montée gonflait le compte de reps de référence et faisait mal classer 4,7 % des descentes finales. Corrigé au §6.5.

### 22.5 Amendement du 25/08/2026 — la rampe

Déclenché par une séance réelle du 24/08 (« Quads tous terrains »), qui contenait deux fois le cas décrit sans qu'il ait de nom.

| Point | Traitement |
|---|---|
| Le mot **« écartée »** laissait croire qu'une série de montée était jetée | ✅ Remplacé partout par « non retenue pour juger le palier ». §5.2, §6.3, §7.3 |
| Le §7.3 assimilait ces séries aux séries de chauffe | ✅ Nuance ajoutée : ce sont des séries de travail entières partout ailleurs |
| Cette série n'avait **pas de nom**, donc le code risquait de la traiter comme une chauffe | ✅ Baptisée **rampe** (§5.4). « Série d'approche » écarté : trop proche d'échauffement |
| **La première série au palier est en fait la deuxième série de travail** — objection d'Aurélien | ✅ Nouvelle règle §5.5, neutralité restreinte à l'état « ne monte pas » |

**Erreur de Claude corrigée en séance.** Interrogé sur la fréquence de la rampe, Claude a répondu avec les chiffres du §5.1 — squat 75 %, presse 87 % — en concluant que la rampe se produisait surtout sur les gros mouvements. **Faux : ce sont deux mesures différentes.** Le §5.1 compte toutes les premières séries plus légères ; la rampe ne compte que celles proches du palier. Vérification faite : la rampe est un geste d'**isolation** (adduction 75 %, abduction 70 %) alors que les gros mouvements montrent surtout de la vraie chauffe (squat : 38 séances en chauffe probable, le record de l'historique). Même racine que les deux erreurs de la veille : raisonner sur un résumé au lieu d'interroger la base.

**Piège évité de justesse.** La règle de neutralité, prise au pied de la lettre, aurait neutralisé 638 séance-exercices sur 3 461 — 18,4 % de l'historique — et rendu l'adduction hanche définitivement incapable de progresser, puisque trois de ses séances sur quatre comportent une rampe. La restriction à l'état « ne monte pas » ramène le coût à **37 séances, soit 1,1 %**.

### 22.6 Amendement du 25/08/2026 — le dégressif

Déclenché par la même séance. La dernière série de l'extension jambes portait un tag que le document n'avait jamais examiné.

| Point | Traitement |
|---|---|
| Le §6 ne connaissait que **deux** mécanismes de descente | ✅ Un troisième ajouté : le **dégressif**, technique d'intensité déclarée |
| La déduction du §6.3 s'appliquait aussi aux séries **déjà étiquetées** | ✅ Le tag prime désormais sur la déduction. §6.3 réécrit |
| Aucun chiffrage de l'erreur | ✅ Mesuré au §6.4 : **29 dégressifs assumés sur 113 classés en fatigue**, un sur quatre |

**Vérification des tags.** Les quatre valeurs de `type_serie` de l'historique sont `travail` (15 465), `echauffement` (1 027), `degressive` (153) et `echec` (59). Les deux derniers décrivent des gestes opposés et parfaitement séparables : le dégressif est à 61,6 % de la charge la plus lourde du jour (147 cas sur 153 sous 85 %), l'échec est à 105 % (aucun sous 85 %). Contrairement au tag de chauffe, **ces deux-là sont fiables** — d'où la décision de les croire plutôt que de les deviner.

**Symétrie avec le §4.1, et leçon de méthode.** Deux amendements construits sur des tags, dans des directions opposées : au §4.1 le tag de chauffe manque 86 % du temps, il faut donc déduire ; au §6 le tag de dégressif est présent et fiable, il faut donc cesser de déduire. La question à se poser devant toute règle d'inférence n'est pas « est-ce que je devine bien », c'est **« est-ce que j'avais besoin de deviner »**.

### 22.7 Amendement du 25/08/2026 — les demi-points d'effort

| Point | Traitement |
|---|---|
| Les crans du §17.3 étaient coupés sur des entiers, la source produit des demis | ✅ Bandes fermées : `facile` < 8 · `dur` 8 à 9,5 · `max` 10. 19 / 62 / 18 % sur les 93 |
| Le 9,5 était le seul arbitrage coûteux (pénalité d'une rep du §17.4) | ✅ Classé `dur`, sur mesure : en `max` il faisait basculer **3 séance-exercices sur 6** en « palier non tenu » alors que les reps étaient faites |
| Les 93 RPE **n'ont jamais atteint la base** — `ressenti` vide sur 16 704 séries | ✅ Inscrit au §21.5 comme exigence de spécification de l'import, pas comme bug |
| L'API du fournisseur comblerait-elle `validee_a` ? | ❌ **Non.** Vérifié : aucun horodatage par série. Cette colonne n'existera qu'avec l'écran de saisie |

**Deux erreurs de Claude dans la même séquence.** Les 93 RPE ont été présentés comme une découverte alors que le §21.5 les documentait déjà avec la distribution exacte. Et la conclusion « tout noter est moins bon que noter ce qui compte » contredisait le §17.2, qui étend délibérément l'incitation aux exercices d'isolation **pendant la phase de calage** — la séance du 24/08 était donc conforme à la spécification, pas déviante. Même racine que les précédentes : parler avant d'avoir relu.

---

### 22.8 Amendement du 19/09/2026 — le moteur parle (chantier 48)

Décisions prises avec Aurélien, mesurées au banc (`banc_moteur48.py`, mesures M1 à M16), confrontées à la littérature et au coaching. État complet : `CHANTIER-48-MOTEUR-2026-09-19.md`.

| Où | Avant | Après |
|---|---|---|
| §5.2, §7.3 | Rampe jugée contre la plus lourde des séries suivantes | Jugée contre le palier provisoire (défaut P1, confirmé sur appareil) |
| §7.5 | L'exploration ne valide rien | Elle sert de test (§9.7) |
| §9.1, §9.1.2 | Fourchette en cloche, montée de toutes les séries, plafond 20 | Cinq zones, test d'un cran sur la dernière série, étirement jusqu'à 30 |
| §9.1.3, §9.1.4 | Garde-fous, transition par dépassement | Retirés : les tests remplacent la transition |
| §9.2 | Règle de validation | Niveau validé défini |
| §9.5 | Douze pistes rejetées sur un critère d'imitation | Rejouées sur le critère BANC §12.4, soldées |
| §9.7 à §9.11 | — | Règle du test, réglages, reprise, phases, écriture dans `predictions` |
| §10.2 | Pas approximatif | Ordre des charges proposées |
| §12.8, §20 | Compteur sur tout l'historique ; « depuis 3 séances » | Séances prescrites seulement ; 4 séances |

Sources ajoutées au §23 : Zhang et al. 2021, méta-analyse en réseau de 2025, ACSM 2009, Williams et al. 2017, Izquierdo et al. 2007, Mujika & Padilla 2000, Mann et al. 2010, Moesgaard et al. 2022.

### 22.9 Amendement du 25/09/2026 — la stagnation sous consigne (chantier 49)

Décisions prises avec Aurélien, mesurées en rejouant la consigne sur les cinq historiques (`mesure_stagnation49.py`), confrontées à la pratique des coachs et à la littérature.

| Où | Avant | Après |
|---|---|---|
| §8.2 | Compteur par exercice et par format | Par exercice et par zone |
| §9.10 | Décharge « reconnue » | Déclarée, jamais déduite ; une consigne non suivie est neutre |
| §12.2 bis | Record de charge ou de reps, meilleure série | Niveau validé ou palier, test qui bat le meilleur test, contre le meilleur depuis la remise à zéro |
| §12.4 | Courbe plate dès 3 séances, seuil arbitré | Décrochage entre 3 et 4, seuil soutenu par la mesure |
| §12.7 | Bosse inexpliquée vers 6 séances | Close : artefact de la mesure charge seule |
| §12.8 | Seuil qui s'adaptera | Seuil fixe, phrase personnelle seulement si vraie ; séances suivies seulement |
| §14, §14.2 | Cinq marches, repli « validé en entier » | Marches 1 et 2 absorbées (à confirmer), ordre rouvert, repli dit avec le niveau validé |

Sources ajoutées au §23 : Rogerson et al. 2024. Pratique de coaching confrontée : protocoles d'échec de GZCLP et du 5×5 (programmes pour débutants).

### 22.10 Amendement du 25/09/2026 — la réaction série par série (chantier 49)

Décisions prises avec Aurélien, mesurées en rejouant la consigne sur les cinq historiques (`mesure_reaction49.py`), confrontées à l'APRE, à la littérature sur le retour d'information et au coaching. Maquette : `maquette-reaction-serie-v1.html`.

| Où | Avant | Après |
|---|---|---|
| §9.14 | La consigne ne bouge plus une fois la séance ouverte | Le coach réagit à chaque série validée : 3 reps de marge, un cran, fourchette programme puis habitude puis préconisation |
| §9.11 | Une consigne par séance et par exercice | Des révisions, chacune un pari ; la révision entre dans l'identifiant, la révision 0 garde l'ancienne formule |
| §20 | — | Les phrases de la réaction : proposer, constater un fait, « pas encore » |
| §22.3 | Réaction à mesurer | Tranchée ; six limites notées |

Sources ajoutées au §23 : Weakley et al. 2020 ; Weakley et al. 2023.

### 22.11 Amendement du 25/09/2026 — l'escalier lit le contexte (chantier 49)

| Où | Avant | Après |
|---|---|---|
| §14 | Cinq marches dans un ordre fixe, pour tout blocage | Contexte d'abord : généralisé → semaine allégée (décharge déclarée) ; isolé → une série de plus (zones muscle) ou un autre schéma (zones force), puis repli |
| §9.10 | Décharge : aucune proposition de charge | Décharge déclarée avec sa consigne : même charge, séries −40 %, 2 reps de moins, rien ne monte |
| §22.3 | Ordre des marches rouvert | Tranché ; vitesse de progression laissée vide |

Mesures : `mesure_escalier49.py`, `mesure_escalier49_contexte.py`, `mesure_escalier49_generalise.py`. Sources ajoutées au §23 : Scarpelli et al. 2022 ; l'étude de 2026 sur +20 % contre +120 % ; Spiering et al. 2021 ; Bell et al. 2023 et 2025.

## 23. Sources

- Plotkin D. et al. (2022). *PeerJ* 10:e14142 — progression en charge vs en reps
- Pelland J.C. et al. (2025). *Sports Medicine*. DOI 10.1007/s40279-025-02344-w — volume, rendements décroissants
- Remmert J. et al. (2025). *SportRxiv* — volume par séance
- Grgic J. et al. (2020). *Sports Medicine – Open* 6:31 — fidélité test-retest du 1RM
- Zourdos M.C., Klemp A., Dolan C. et al. (2016). *J Strength Cond Res* 30(1):267-275 — « Novel resistance training-specific rating of perceived exertion scale measuring repetitions in reserve » (DOI 10.1519/JSC.0000000000001049) — la justesse du ressenti près de l'échec. *(Corrigé le 04/11/2026, 243 : l'ancienne ligne citait *Nutr Hosp* 33(2):437-443, qui est une autre notice, « Efficacy of daily one-repetition maximum training in well-trained powerlifters and weightlifters: a case series » ; l'intitulé a été vérifié par recherche web.)*
- Nuzzo J.L. et al. (2023). *Sports Medicine*. PMID 37792272 — reps/%1RM
- Coleman M. et al. (2024). *PeerJ* 12:e16777 — deload d'une semaine

- Rogerson D. et al. (2024). *Sports Medicine – Open* 10:26. DOI 10.1186/s40798-024-00691-y — pratiques de décharge de 246 athlètes de force et de physique : environ 6 jours toutes les 5 à 6 semaines, surtout planifiées, déclenchées aussi quand la performance cale
- Scarpelli M.C. et al. (2022). *Journal of Strength and Conditioning Research* 36(4):1153-1157 — un volume individualisé (+20 % par rapport à l'habitude) fait plus grossir le muscle de pratiquants entraînés qu'un volume standard. *(28/10/2026, audit C-F8 : l'attribution du couple +20 % / +120 % à cette étude n'est pas confirmée — une source secondaire le rapporte à un préprint de 2026 ; « environ 20 % » est donc une **repère de coach**, et le pourcentage affiché d'une série de plus se calcule sur les séries de la routine (1 sur n).)*
- **Convention de coachs, non sourcée (28/10/2026, audit C-F9)** : « Sous 5 s de tenue, on travaille la marche d'en dessous » (échelles de figures, 149). Le commentaire du code l'annonce « sourcé (Sommer) » ; aucune référence de ce nom n'existe dans le dépôt. C'est une convention de coachs de gymnastique, décidée, pas une étude. *(06/11/2026, 258-1 : le commentaire du code dit désormais « un réglage, aucune source ».)*
- Spiering B.A. et al. (2021). *Journal of Strength and Conditioning Research* 35(5):1449-1458. DOI 10.1519/JSC.0000000000003964 — l'intensité est la variable clé pour maintenir force et muscle quand volume et fréquence baissent
- Bell L. et al. (2023). *Sports Medicine – Open* 9:87. DOI 10.1186/s40798-023-00633-0 — consensus Delphi sur la décharge (aucune fréquence ni durée consensuelle)
- Rogerson D. et al. (2024). *Sports Medicine – Open* 10:26. PMID 38499934, DOI 10.1186/s40798-024-00691-y — enquête transversale de 246 athlètes sur la décharge (5,6 ± 2,3 semaines)
- Pelland J.C. et al. (2026). *Sports Medicine* 56(2):481-505 — méta-régressions volume et fréquence hebdomadaires (version publiée ; « Pelland 2024 » désignait son préprint SportRxiv)
- Bell L. et al. (2025). *Strength and Conditioning Journal*. DOI 10.1519/SSC.0000000000000910 — recommandations pratiques pour la décharge
- *Large increases in resistance training volume do not impair muscle hypertrophy or anabolic-catabolic molecular signaling in trained individuals* (2026), *Journal of Applied Physiology*, DOI 10.1152/japplphysiol.00284.2026 — +120 % d'un coup ne fait pas mieux que +20 %
- Weakley J. et al. (2020). *Journal of Strength and Conditioning Research* 34(11). DOI 10.1519/JSC.0000000000002887 — encouragement verbal, retour verbal et retour visuel améliorent la performance au squat chez des pratiquants entraînés
- Weakley J. et al. (2023). *The Effect of Feedback on Resistance Training Performance and Adaptations: A Systematic Review and Meta-analysis* — le retour d'information améliore l'adaptation, surtout sur 4 à 6 semaines
- LeSuer D.A. et al. (1997) — validité des équations de 1RM sur les trois barres
- van den Tillaar R. (2013) — contribution musculaire à la sortie du point de blocage
- *Journal of Functional Morphology and Kinesiology* (2025). DOI 10.3390/jfmk10030322 — le point de blocage est géométrique
- Elliott, Wilson & Kerr (1989) ; Madsen & McLaughlin (1984) — définition cinématique du blocage
- Sheiko Gold — dissociation entre point de force minimale et point de vitesse minimale
- Steele J. et al. (2017) ; Refalo M.C. et al. (2023) — exactitude de l'effort auto-rapporté
- Androulakis-Korakakis P. et al. (2021). DOI 10.3389/fspor.2021.713655 — dose minimale efficace

- Zhang X. et al. (2021). *Frontiers in Physiology* 12:651112. DOI 10.3389/fphys.2021.651112 — autorégulation contre charges fixes chez des athlètes
- *Autoregulated resistance training for maximal strength enhancement: a systematic review and network meta-analysis* (2025) — APRE en tête des méthodes d'autorégulation
- American College of Sports Medicine (2009). *Progression models in resistance training for healthy adults* — +2 à 10 % quand on dépasse le nombre de reps visé
- Mann J.B. et al. (2010). *Journal of Strength and Conditioning Research* — APRE, charge ajustée sur une série test
- Williams S. et al. (2017). *British Journal of Sports Medicine* — moyennes mobiles pondérées du ratio aigu:chronique de charge. **Ne fonde ni la fenêtre d'habitude de 8 séances (mesurée, banc M12) ni aucune règle du coach** (28/10/2026, audit C-F1).
- Izquierdo M. et al. (2007) — perte de force après 4 semaines d'arrêt chez des entraînés
- Mujika I. & Padilla S. (2000). *Sports Medicine* — désentraînement (Partie II pour la perte qui s’accélère après 4 semaines)
- Moesgaard L. et al. (2022). *Sports Medicine* — périodisation, force et hypertrophie à volume égal

### 9.51 septies La fiche d'une barre lit la table unique : « série lourde » = 5 reps ou moins — décidé le 16/11/2026, fait le 18/11/2026 (PR D ; tour de table « zones de reps » + contradicteur à froid)

**1. Ce qui change.** `faits.barresDuBilan(…).lourdes` (la fiche d'une barre, « …, N séries lourdes ») compte les séries de travail à **5 reps ou moins** (`Modele.estSerieLourde`), plus à 6 ou moins. `REPS_LOURDES_MAX` disparaît de `faits.js` : la liste blanche de la garde `NOTIONS` (`interditAilleurs`) est vide, plus aucune copie d'un seuil de reps hors `modele.js`.

**2. Effet mesuré (lecture seule, 16/11/2026).** Les séries à 6 reps sont 4,2 % de toutes les séries de travail, mais 12 à 36 % des séries à 6 reps ou moins sur les barres selon le compte (échantillons petits hors deux comptes) : le compteur de la fiche baisse d'autant, et la phrase disparaît à 0 (`if (b.lourdes)`, `generateur.js`). Un 4×6 de développé militaire ou de soulevé ne compte plus « lourd » : c'est la zone Lourd du coach (3 à 5 reps), pas une zone à 6.

**3. Ce qui ne bouge pas.** Le libellé reste « séries lourdes » (aucun mot nouveau sans maquette validée) ; le coach ne lit pas ce compteur (aucune décision, aucune carte, aucun invariant `I`) ; `ZONES`, `RANGEMENT`, le bilan à quatre bandes.

**4. Noté, pas fait.** Séparer les barres des accessoires dans le profil (idée évaluée le 16/11 et ANNULÉE par Aurélien : « on ne fait ça que si c'est parfait »).

### 9.52 Le repos conseillé de base — décidé le 20/11/2026 (chantier « repos conseillé », repos5 ; tour de table, contradicteur à froid, décision d'Aurélien) (I256 à I266)

**Ce qui change.** Le minuteur n'avait aucun conseil : un repos valait ce que la routine disait (ou rien). Le coach en donne un par exercice, **dans la molette du minuteur et nulle part ailleurs**. Une seule fonction, `Moteur.reposConseilleDeBase` (sous `GARDEES`, au nom distinct de `reposAConseiller`, qui reste la règle I76 du repos long), lue par le plan (`x.reposConseille = { s, cas, pourquoi, … }`) et par les repos par défaut d'une routine créée ou générée (`Routines.reposParDefaut`). Le coach « lit le mouvement, les reps visées, la marge visée et le nombre de séries, et s'adapte » ; l'âge, le sexe, la place dans la séance et les habitudes n'y entrent pas, exprès (rien de chiffré, rien de sourcé).

**1. Famille propre au repos.** *grand* = polyarticulaire à la barre (`EQUIPEMENTS_DES_GRANDS`, la liste de `estGrandMouvement`, sans le poids du corps) · *poly* = les autres polyarticulaires (poids du corps, lesté ou non, machines lourdes) · *isolation*. `Moteur.familleDeRepos`. Ce n'est pas `estGrandMouvement` (191), qui range les pompes avec le squat pour la compression : deux notions, deux lecteurs (equilibres.js le dit déjà). Un exercice sans muscle au catalogue n'a aucune famille : aucun conseil.

**2. P et la table.** P = reps visées de la 1re ligne de travail + `Plan.gardeDeLigne` (la garde des LIGNES, I232 ; les reps seules sans garde lisible). Table (P ≤ 6 · 7 à 12 · ≥ 13) : grand 3:00 / 2:30 / 2:30 · poly 2:30 / 2:00 / 2:00 · isolation 2:00 / 1:30 / 1:30.

**3. Un seul ajustement, « près de l'échec » : +30 s** si la garde vaut 0, ou si elle vaut 1 avec 5 séries de travail ou plus. Une seule fois, jamais cumulé (garde 0 sur 5 séries : +30 s, pas +60).

**4. Les cas.** Semaine de test : 4:00. Décharge (et semaine allégée) : on lit la ligne allégée (ses reps), sans le terme « près de l'échec », et jamais plus long que la cellule du jour normal. « J'ai peu de temps » : la valeur que le raccourci a posée (`repos_cible_s`) et aucun conseil au-dessus (le raccourci ne touche jamais au repos d'un grand mouvement : celui-là garde sa base) ; la molette dit « Raccourci "peu de temps" : valeur posée », sans « Prendre ». Superset : le plus grand des repos de base des membres, moins 60 s (`DUREE_PAR_DEFAUT.serie`) par autre membre, jamais sous 1:30, **affiché sur le dernier membre**, qui porte le repos du tour (les autres : aucun conseil) ; le temps passé sur l'autre exercice est déjà du repos pour le muscle (233, `reposReel`).

**5. Bornes.** Plancher 2:00 (grand) et 1:30 (les autres, le superset) ; plafond 4:00 ; arrondi au cran de la molette (`Modele.VALEURS_DE_REPOS` / `reposAuCran`, la liste que `Rendu.VALEURS_REPOS` lit). Hors raccourci.

**6. Silence** (`null`). Sans reps visées (une durée), sans famille, en Entretenir (profil ou exercice), en Édition, là où le coach se tait pour l'exercice (« J'ai mal », « Sans coach cette fois »). **Les chauffes automatiques (60 s entre deux chauffes, 120 s après la dernière) ne changent pas.** **L'adaptation en séance (+1 min après une série ratée) est HORS de ce chantier** : Aurélien veut un message du coach, traité à part ; la réaction au raté (§9.39) n'est pas touchée.

**7. Les mots.** Une phrase par exercice, dans la molette : « 3 reps en gardant 1, sur 5 séries : je conseille 3 min 30 entre les séries. » · « 10 reps en gardant 1 : je conseille 2 min 30 entre les séries. » · « 12 reps sans marge : je conseille 2 min entre les séries. » · « 2 exercices dans le tour : je conseille 1 min 30 entre les tours. » · « Entre deux essais lourds, je conseille 4 min. » La durée passe par `Modele.secondes` (`formatDuree` : « 3 min 30 »), **jamais `dureeEnMinutes`**, qui prend des minutes et arrondit (`dureeEnMinutes(3.5)` donne « 4 min », `(2.5)` « 3 min » : essayé). La molette passe par `mmss` (« 3:30 »). **La garde n'est dite que si `gardeDeLigne` égale `reserveAffichee`** (la garde de la visée, parfois un test) ; « sans marge » seulement à garde 0 lisible. **Delta 21/11/2026 (VOIX l. 109 et 154)** : « sans marge » dit ce qui s'est passé, jamais ce qu'on vise ; le conseil est donné AVANT la série, donc une réserve visée de 0 se dit « jusqu'au bout » (comme l'en-tête) et « N en réserve » remplace « en gardant N » : « 3 reps avec 1 en réserve, sur 5 séries : je conseille 3 min 30 entre les séries. » · « 12 reps jusqu'au bout : je conseille 2 min entre les séries. » (I261 relit ces mots et refuse les anciens). Le cas « squat Franc Volume » du test n'existe pas dans l'app (le plancher de barre I241 y donne 1) : le test lit un exercice hors barre. **Aucun chiffre de repos hors de la molette** : `phraseReposLong` (I76) garde le fait sans fourchette (« Sur un gros mouvement, ton repos réel est court ; le conseil est dans le minuteur. » ; elle disait « 2 min 30 à 3 min » quand le conseil d'un grand mouvement va de 2:00 à 4:00).

**8. Les repos par défaut d'une routine** (décision d'Aurélien, 20/11/2026). `Routines.REPOS_PAR_DEFAUT` (180 le premier polyarticulaire, 120 les autres, 90 une isolation) disparaît pour les routines **créées ou générées à l'avenir** : `routineDepuisSeance` (donc « En faire une routine », le programme construit, « Dupliquer » et le social) appelle la même fonction avec P = reps visées de la 1re série de travail + 2 (**la garde Normal, une convention nommée** `GARDE_DE_ROUTINE`). « Premier » (le 1er polyarticulaire de la séance) n'était pas la notion de grand mouvement : presque toutes les routines auraient affiché « Ta routine : 2:00 · Conseillé : 2:30 ». **Les routines existantes ne changent pas** : aucune migration, aucune écriture de masse. Sans reps visées (une durée), aucun repos par défaut. Noté pour plus tard : `RATE_REPOS_DEFAUT_S` (120, le cas A de §9.39 sans réglage) et `DUREE_PAR_DEFAUT.reposSansReglage` (90, l'estimation de durée) sont une 3e et une 4e valeur du même fait.

**9. Conventions (à ne pas lire comme des résultats).** Aucun essai ne compare 2:30 et 3:00. Chaque pas de 30 s, les seuils de P (6 et 12) et de 5 séries, 4:00 en semaine de test, −60 s par membre, la garde Normal des routines (2) et le découpage en trois familles sont des conventions du coach. Le **sens** de chaque terme est sourcé, pas son chiffre.

**10. Invariants** (`verifierPlan`, `verifierReposConseille`, tableau et arithmétique réécrits à part) : **I256** une valeur par exercice (le porteur du tour pour un superset), `null` sans reps / sans famille / en Entretenir / en Édition / sans coach · **I257** monotonie (la table ne raccourcit jamais quand P baisse ; grand ≥ poly ≥ isolation ; « près de l'échec » ne raccourcit jamais ; décharge ≤ jour normal) · **I258** bornes (planchers, plafond, cran de la molette) · **I259** rien n'est écrit ni armé (le conseil ne porte aucun champ d'écriture ; le rendu est pur, `db` identique) · **I260** chauffes intactes (60 s puis 120 s, aucune ligne de chauffe ne porte de conseil) · **I261** garde lue par `gardeDeLigne`, dite seulement si égale à `reserveAffichee` · **I262** `Routines.reposParDefaut` = la base du conseil à P égal (reps visées + 2) · **I263** sous raccourci, jamais au-dessus de la valeur posée · **I264** aucun chiffre de repos hors de la molette (la ligne I76 comprise) · **I265** superset : max des bases − 60 s par autre membre, jamais sous 1:30, sur le dernier membre · **I266** la durée de la phrase est `formatDuree(s)`, jamais `dureeEnMinutes`. I255 reste réservé au « jour sans ».

**11. Sources** (relues à froid le 20/11/2026) : de Salles et al. 2009, *Sports Medicine*, ACSM 2 à 3 min sur les polyarticulaires, 1 à 2 min sur les mono-articulaires — https://www.unm.edu/%7Errobergs/478RestIntervalReview.pdf · Iversen et al. 2021, entraînés ≥ 2 min, plus court pour les petits groupes — https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772 · Singer et al. 2024, rien de mesurable au-delà de 90 s pour l'hypertrophie — https://www.frontiersin.org/articles/10.3389/fspor.2024.1429789/full · De Salles et al. 2009 (tableau I) : sous 14 reps, la perte de 4 reps d'une série à l'autre décide (Ratamess et al. 2007 : 5 séries au couché, à 3 min les séries 4 et 5 perdent ≈ 21 %, sans que ce chiffre fonde la règle) — https://pubmed.ncbi.nlm.nih.gov/17237951/ · Alonso-Aubin et al. 2024, 5 × 4 à 80 % (RPE sur l'échelle OMNI-RES, le groupe libre allonge ses derniers repos) — https://pmc.ncbi.nlm.nih.gov/articles/PMC11503322/ · Zhang et al. 2025, superset proche, SMD −1,08 sur le volume face aux séries classiques (ne chiffre aucun repos) — https://eprints.leedsbeckett.ac.uk/id/eprint/11908 · Halperin et al. 2022, la réserve est sous-estimée de ≈ 0,95 rep (une réserve notée 1 vaut plus souvent 2 que 0 : le chiffre des repos « près de l'échec » reste une convention, qu'aucune source ne fonde) — https://sportrxiv.org/index.php/server/preprint/view/67 · MacroFactor (défauts par type de mouvement : 3:00 bas du corps polyarticulaire, 1:30 isolation du haut du corps) — https://help.macrofactorapp.com/en/articles/303-change-default-rest-timers. Corrections du contradicteur : de Salles écrit 2 à 3 min (non 3 à 5) pour les polyarticulaires ; Alonso-Aubin ne soutient « 5 séries » qu'à garde ≤ 1 ; « au moins 3:00 avec une ligne de test » et « peu de temps −30 s » retirés ; l'adaptation « +1 min » n'est pas le conseil (hors périmètre).

> **Delta du 02/12/2026 — le conseil arme le minuteur quand AUCUN repos n'est réglé (décision 126, Q41 ; I259 amendé, aucun nouvel invariant).** Après une séance vide ou un exercice ajouté à la main (`repos_cible_s` nul ou absent), valider une série de travail arme le minuteur sur le repos conseillé du plan (`x.reposConseille.s`) : séance vide, couché 80 × 5, réglage Franc : 3:00. **Une seule fonction**, `Plan.reposApres` (la même qui donne 60 s / 120 s aux chauffes) ; `Plan.reposEstConseille` dit si la valeur vient du conseil. L'écran lit, ne calcule rien : la barre écrit « cible 3:00 · conseillé », et un toucher sur « Passer » arrête le conseil pour cet exercice jusqu'à la fin de la séance (mémoire de l'écran, `conseilArrete`, jamais écrite). Une cible changée à la main (« −15 », « +15 », la molette) n'est plus « conseillé ». **Inchangé** : un repos RÉGLÉ garde son comportement, y compris `0` (aucun minuteur) ; le calcul du conseil ; les chauffes (60 s puis 120 s, jamais « conseillé ») ; le silence du conseil (`null` : rien ne part) ; « +1 min » (geste de la personne, §9.17 delta 20/11/2026). **I259 amendé** : le conseil ne porte toujours aucun champ d'écriture (ni `repos_cible_s`, ni routine : le rendu reste pur, `db` identique) ; il n'« arme jamais le minuteur » NE VAUT PLUS que pour un repos réglé. **« Désactiver » n'est pas « jamais réglé »** : la molette écrit `repos_cible_s = null` ET `repos_desactive: true` sur l'exercice de la séance (`Seance.definirReposCible`, brouillon de l'appareil, jamais en base ni dans la routine) ; le conseil n'arme alors JAMAIS le minuteur ; régler un repos efface le drapeau. Limite connue : l'arrêt par « Passer » n'est qu'en mémoire d'écran et s'oublie au rechargement. Hors périmètre (décision 132) : un réglage « Lancer le repos tout seul » qui couperait le départ automatique partout. Tests : `tests/unit/v2-repos-conseille-arme.test.js`.

### 9.53 La tête courte d'un exercice et la file des cartes — décidé le 21/11/2026 (chantier « Simplifier », pilote 3+1 ; aucune décision du coach ne change)

`Moteur.grisCourt(consigne, debut)` et `Moteur.grisAllegee(c, true)` écrivent la forme courte de la ligne grise (le verbe avec son chiffre, sans le fait daté ; « Décharge : 2 séries au lieu de 3. » sans la semaine), sous capture comme la forme complète (I26). `plan.entete.court` la porte ; `Plan.tetesDuPlan` calcule la file des cartes de décision (`x.file` : reprise, veille, test, forme, paris, calage, autre, chauffes — 25/11/2026 : le test à gestes entre, la veille passe devant ; la ligne de puissance des 65 ans et plus prend la place du troisième élément, I270) et où partent la phrase du « ≈ » et la raison de la chauffe (`x.tete`, `x.pourquoi.approchee` / `.chauffe`). **I269** la tête courte est un extrait du gris ; **I270** au plus trois éléments, les phrases déplacées sont à la feuille mot pour mot ; **I271** une seule carte à la fois, dans l'ordre. I165 couvre la forme courte de la Décharge (« la tête », jamais « semaine »). Voir ECRAN-SAISIE §7 quinvicies quater (§9.53 ; le §9.52 est le repos conseillé).

> **Delta du 09/12/2026 (décision 183, maquette validée) — APRÈS UNE DÉCHARGE NON LUE, LA TÊTE GARDE LE FAIT DATÉ ; aucune décision du coach, aucun chiffre ne change.** Le coach repart de la dernière séance NON allégée (§9.22, §9.54, I280) ; la forme courte disait « Tu restes à 81,3 kg × 12. » sans date, et la colonne PRÉC. montrait la décharge (« Mardi 1er déc. : 81,3 kg × 10, 10 ») sans la nommer : la cible se lisait comme +2 reps ou comme une baisse sans raison. Désormais, **quand `seancesNonLues` porte une séance de cause `decharge`** (plus récente que celle d'où la consigne repart), `Moteur.grisCourt(consigne, debut, nonLues)` NE retire PAS le fait daté : « **Avant ta décharge, le 24 nov. : 81,3 kg × 12. Tu restes là.** » (le jour par `Modele.quand`, le formateur unique, déclaré sous capture, I26 ; la phrase du verbe est celle du gris, sauf « Tu restes à 81,3 kg × 12 » qui devient « Tu restes là » quand la ligne est déjà dans le fait, sans cause ni chute ni « vers tes N-M »). **Seulement ce cas** : sans décharge non lue, ou avec une autre cause non lue (sans coach, J'ai mal…), la forme courte est celle d'avant ; les formes sans fait daté (« On essaie 92,5 kg. », la Décharge) ne changent pas. Cette forme peut être PLUS LONGUE que le gris (elle écrit « Avant ta décharge, » devant la date) : c'est voulu, la tête dit son fait ; elle n'est coupée par personne (I270-I271). `planDeSeance` calcule `nonLues` AVANT la tête (la même valeur nourrit le « Pourquoi ? »). **I269 amendé** (aucun numéro de plus) : un court qui commence par « Avant ta décharge, » est admis quand le « Pourquoi ? » dit « (décharge) » et que sa date et son fait sont ceux du gris. **PRÉC.** : `Seance.bandeDePrecedent(prec, maintenant, periodes)` écrit « **Mardi 1er déc. (décharge) : 81,3 kg × 10, 10** » quand le jour de la séance tombe dans une période allégée (`periodesAllegees()` de l'app, `Seance.dansUnePeriodeAllegee`, le même prédicat que `sansPeriodesAllegees`) ; l'écran lit `vue.periodesAllegees`, ne calcule rien ; la colonne PRÉC. ligne à ligne n'a pas de date, rien n'y change. Les périodes allégées comprennent la décharge planifiée, la semaine allégée acceptée et la séance ajustée à la forme du jour : leur mot est « décharge », comme la cause `decharge` de §9.54. Tests : `tests/unit/v2-gris-avant-decharge.test.js`.

### 9.54 Le coach dit ce qu'il n'a pas lu — décidé le 27/11/2026 (décision n° 49 du fondateur ; diagnostics « PRÉC. contre la phrase » et « Les deux défauts du banc », défaut 1) (I280)

Quand le coach ne lit pas la dernière séance d'un exercice, il le dit dans « Pourquoi ? » : « Ta séance du 26 janv. (sans coach) n'est pas lue. » Seule l'EXPLICATION s'ajoute : aucune consigne, aucune charge, aucun verdict ne change, et la colonne PRÉC. reste « la dernière fois ».
- **Une fonction** : `Moteur.seancesNonLues` (dans `consigneDExercice`, clé `nonLues` du résultat, absente quand la consigne lit la dernière séance) rend les séances de l'exercice plus récentes que `fondement.date` et avant `avant`, la plus récente d'abord, chacune avec UNE raison : `douleur` (« J'ai mal »), `sans_coach`, `decharge`, `autre_routine` / `autre_zone` (écartée par la zone du plan, `sousHistoireDeZone`), `jour_sans` (le zéro et la séance légère d'un jour sans), `hors_calcul` (toutes ses séries « ne comptent pas »), `sans_serie` (aucune série comptée : une chauffe seule). Elle lit l'histoire COMPLÈTE avant tout filtre de zone ; elle ne décide rien.
- **Une phrase** : `Moteur.pourquoiNonLues`, une phrase par raison, la plus récente d'abord ; « Ta séance du … » (une), « Tes séances du …, du … et du … » (plusieurs, trois dates au plus puis « et d'autres »). Les dates passent par `Modele.jourCourt`, DÉCLARÉES (`non_lue.<rang>`, I26).
- **Câblage** : `planDeSeance` pose `x.nonLues` et `x.pourquoi.nonLues` (et la phrase dans `x.phrases`), seulement quand la consigne appliquée repart de la même séance que celle du calcul ; `rendu.js` pose le paragraphe sous « Ta dernière séance », sans rien écrire.
- **I280** (`Plan.verifierNonLues`) : le gris cite soit la dernière séance de l'exercice (`entrees.precedents[slug]`, la séance de PRÉC.), soit la dernière séance est annoncée comme sautée au « Pourquoi ? » ; chaque séance annoncée est plus récente que celle du gris ; la liste et la phrase vont ensemble ; la phrase date la plus récente. Sans `precedents`, seule la cohérence interne se vérifie.
- **Hors périmètre** : un exercice sans aucune séance lue (silence de « première fois ») ne dit rien ; la règle 1 (séance plus légère) devra poser la cause `plus_legere` dans la même table `CAUSES_NON_LUES`.

### 9.55 Les paris en coulisse — décidé le 27/11/2026 (maquette `paris-en-coulisse`, validée par Aurélien ; aucune décision du coach ne change)

Le compte « le coach en a tenu N sur M » quitte le récap de fin de séance, la story du mois, de la saison et de l'année, et le bloc du mois de Progression : il oriente le ressenti. Il vit en un seul endroit, **Profil › À propos › « À propos de ton coach »**, visible en un geste (la ligne porte « 9 sur 10 »).

- **Un seul compte, depuis le début** : `faits.parisDuCoach(c, paris, aujourdhui)` (`null` sans pari vérifié) passe par `Bilan.compterParis`, donc `Bilan.compteLe` (§9.46 : un pari de Décharge ou de jour sans n'est pas une vérification). La phrase est `Bilan.phraseParis` (ramenée à 10 dès 10 paris), la valeur de la ligne `Bilan.valeurParis`, les deux par `Bilan.compteRamene`. `bilan.coach` (période) est supprimé.
- **La liste** : une ligne par séance et par exercice, la plus récente d'abord, jamais plus de lignes que de paris comptés ; 10 lignes puis « Voir plus anciens ». « Tenu » / « Pas tenu » (ambre, jamais rouge) ; une ligne pas tenue se déplie sur « J'avais prévu 5 reps à 100 kg : tu en as fait 3. » : le coach dit son écart, jamais celui de la personne.
- **Les mots** (`Bilan.PARIS_DU_COACH`) : l'explication du pari, ce que la page ne compte pas (décharge, jour sans), et pour un compte vide « Je n'ai encore vérifié aucun pari. » (jamais « 0 sur 0 »).
- **Inchangé** : `faits.parisRatesALaSuite` les lit toujours (le coach garde la mémoire de ses paris) ; `predictions` immuable, rien n'est écrit ; le bilan de bloc (§9.22) et « Mon premier pari » sous la consigne (211) restent.

> **Delta du 27/11/2026 — « Les sources dites vraies » (revue des chiffres, SYNTHESE §3 ; texte seul, aucune valeur, aucune règle ni décision du coach ne change).** Les sources du registre `SOURCES` et les commentaires disent ce que la source dit. À l'écran : « Pourquoi ? » de la baisse en sèche (Garthe 2011 a mesuré la force sans montrer cette baisse, une méta-analyse de 2022 trouve des gains comparables avec ou sans déficit ; la phrase ne cite pas le rythme de perte de poids, §202 ; la baisse de 2 à 5 % reste une convention de l'app), de la dégressive (Sødal 2023, 5 études dans le calcul), de la réserve (« autant qu'à l'échec », Refalo 2024), du plancher du recul (clé `recul.plancher`, ex-`recul.depart` : « un choix de l'app ; RTS compte 2, 5 ou 7 % de fatigue »), du premier écart du recul (« un choix de l'app », non « la convention des coachs »), de la carte « ordre » (Nunes 2021) ; la phrase du bord lit `BORD_SEANCES_SANS_MONTER` au lieu d'écrire « Trois séances ». Dans le code : plus aucune mention de « Gemini » ; le plafond d'un saut (`PRUDENCE.plafondDeSaut`, 15 %) est dit « convention », l'ACSM 2009 donnant +2 à 10 % ; la borne de 84 jours est dite « convention ». Non repris ici : I71 recopie encore 15 % en dur (`plan.js`), correction de câblage classée à part.

### 9.56 Les défauts sûrs du moteur — corrigés le 28/11/2026 (lot b2 de la déconstruction, SYNTHESE-VAGUE-1 §6 ; aucune décision de coaching ne change)

Huit défauts relevés à la lecture du moteur, chacun rejoué avec les vraies fonctions, chacun avec un test qui échoue sans son correctif (`tests/unit/v2-moteur-defauts-surs.test.js`), un commit par défaut.

- **Le jour sans (§9.42 bis)** : « ta grosse série » et « tes reculs » ne sont plus la même expression. Les reculs = des séries de recul restées à 0 rep (`reculsDuZero`) ; la grosse série = une série non-recul à 0 dans une séance qui a des reculs (`grosseDuZero`). Une séance de reculs seuls ne dit plus « ta grosse série ».
- **Une seule table de crans de repli (§10.2)** : la réaction au raté (`reactionAuRate`, niveaux série et paris) lit `REPLI_MATERIEL` par `pasDeRepliDe` ; sa table propre disparaît (machine 2,5 → 5 kg, kettlebell 2,5 → 4 kg ; barre, Smith, poulie, haltères inchangés). Matériel inconnu : 2,5 kg.
- **La dégressive à la barre (§9.15.3, §10 bis)** : les disques candidats sont `DISQUES_STANDARD` (jusqu'à 0,25 kg) filtrés par le plus petit disque de la salle ; salle inconnue : 1, 0,5 et 0,25 kg supposés absents (`DISQUES_ABSENTS_DEFAUT`), donc inchangé.
- **Le calage (§9.42.4)** : à la barre, le plancher est la barre déclarée (`barreDesChauffes`, 20 kg sans déclaration), plus un 20 kg en dur.
- **Les chauffes refusées (§9.41, 237)** : « 2 refus = silence 4 semaines » ne vaut que pour un refus DATÉ ; un refus sans date ne met jamais en silence (il restait silencieux pour toujours). Une horloge absente laisse le silence en place.
- **Les pluriels** : « Tes épaules … pour les étirer » (§9.31, la phrase du kiné suit l'accord) ; le pari de programme (§9.22) dit « ton exercice progresserait : il a progressé / il n'a pas progressé » pour un seul exercice et « aucun n'a progressé » pour zéro, jamais « tes 1 exercices » ni « 0 a progressé ».
- **`decomposerCharge`** écarte les disques à 0, négatifs ou illisibles (`Math.floor(r / 0)` ne finissait jamais).
- **Le mémo des plafonds et de la charge la plus lourde** (`memoPlafonds`, `memoLourde`) : le test tranche, une séance passée corrigée en place rend la consigne d'une copie neuve. Aucun défaut, aucun correctif.

- **Delta 02/12/2026 (D4, vague 5) — les mémos de `faits.js` suivent une Édition.** Onze mémos (`seancesAvecSeries`, `seancesDuSlug`, `pointsDeLExercice`, `avance`, `recordsDeLaSeance`, `recordsDuSlug`, les séances toutes, `exercicesFaitsParSeance`, `seancesParExercice`, le parcours, les bilans) n'étaient gardés que par « nombre de séances | nombre de séries » : une correction à comptes égaux (une charge 100 → 110 kg, un exercice remplacé) laissait la courbe, les records et les bilans sur l'ancienne valeur ; seul `memoSeancesBilan` était vidé par `oublierDates`. La clé est maintenant `cleDuCorpus(c)` : la RÉFÉRENCE de `c.seances` et de `c.series` (comme celle du catalogue) et leur longueur. L'app ne modifie jamais ces tableaux en place (`Sync.fusionner`, `remplacer`, `ranger` et `filter` en rendent de neufs) : aucun compteur de version à câbler. Sans Édition, la clé ne bouge pas et le mémo sert ; après une synchro, un recalcul. Test : `tests/unit/v2-faits-memos-edition.test.js`.

Rejeu (`v2-atelier/banc/rejeu-fil/banc.js`, 9 617 séances) : 0 consigne changée, car le banc ne branche ni barre ni disques de salle et passe un cran explicite aux réactions. L'écart est donc mesuré par grille, dans le corps de la PR.

### Delta du 02/12/2026 — la file d'envoi classe une erreur d'UNE seule façon (lot D2 de la vague 5 ; aucune décision du coach ne change)

- **`Attente.classerLErreur(e, contexte)`** rend `refus`, `panne` ou `session` et remplace quatre classements (`estDefinitive`, `Social.erreurPassagere`, `Profil.estRefusDefinitif`, `refusDuGroupe`). Le statut HTTP n'arrive pas jusqu'à la file (`throw r.error`) : on classe sur le CODE PostgreSQL / PostgREST. Chaque lecteur garde SA suite : la file marque, le social retire l'entrée et le dit, le profil retire la colonne, le groupe retire l'opération.
- **Refus** : les codes définitifs d'avant, plus `22003` (nombre hors bornes : `reparerBornes` retrouve son effet), `22001`, `22007`, `22008`, `22023`, `P0001`, `PGRST100`. **Panne** : aucun code (réseau), `08…`, `53…`, `57…` (dont `57014`, délai dépassé), `58…`, `40001`, `40P01`, `55P03`, `PGRST0…`, jamais un refus. **Session** : `PGRST300` à `PGRST303`, un statut 401, « JWT » dans le message, et `42501` quand l'appelant sait le jeton expiré (`contexte.sessionPerdue`, `app.js`, `sessionExpiree`) : l'entrée ATTEND la reconnexion (`suite: 'arret'`, aucune marque de refus) ; la connexion relance la vidange.
- **Un code qu'aucune liste ne connaît** reste une panne (réessayée) mais est compté (`inconnus` sur l'entrée, `Attente.estInconnue`) : au 8e (`PLAFOND_INCONNUS`) l'entrée passe « refusée », visible, jamais effacée ; `prochaine` la dépasse, elle ne retient plus les séances suivantes. `details` et `hint` de l'erreur sont gardés dans `bloquee`.
- **Aucun minuteur nouveau** (le chronomètre de repos reste le seul réveil périodique) : on réessaie au geste suivant, au retour du réseau et au retour au premier plan.
- Non fait dans ce lot (notés) : l'attente par horodatage entre deux essais en panne, le retentage des refus de schéma au retour au premier plan, la valeur gardée tant qu'une colonne manque, la sortie de file d'une observation dont la série est effacée.

### Delta du 11/12/2026 — §9.23 : les médailles or, argent, bronze (règle FINALE, décisions d'Aurélien du 11/12/2026)

`Modele.recordsBattus` rend **`{ records }`**. **UNE médaille au plus par exercice et par séance : le niveau le plus haut atteint** (à niveau égal : la charge la plus
lourde, puis les reps, puis la plus tôt). Une seule règle (`recordsBattus`), un seul niveau (`Modele.niveauDesRecords`), lus partout : la séance en cours, le récap, le détail
d'une séance, la fiche, les bilans (mois, saison, année), le jeu (XP), la guilde, le fil, la garde-fou du plan (I51). Le niveau se **dérive des colonnes déjà écrites** du journal
(`type`, `valeur`, `ancien`, `charge`) : aucune colonne, aucune migration.
- **OR** : une charge au-dessus de la charge max de TOUTES les séances d'avant de l'exercice (`charge_max`, tout nombre de reps ; fenêtre de 12 mois pour le matériel de salle) ;
  `cap`, `duree_s`, `distance_m`, `allure`, `denivele_m`, `etages`, `marche` ; au poids du corps (charge vide), plus de reps (`reps_a_charge`, charge 0).
- **ARGENT** : (a) un poids **jamais soulevé** (aucune série d'avant à cette charge exacte) qui bat la **table cumulée des records** (« N reps ou plus », N de 1 à 20, reps
  plafonnées à 20 : `PLAFOND_REPS_MEDAILLE`) sans être l'or — type `charge_a_reps`, dit « Nouveau poids : 100 kg × 5. » ; ou (b) **au moins 3 reps de plus d'un coup** sur un poids déjà fait
  (`GAIN_ARGENT` = 3) — type `reps_a_charge`, dit « +3 reps à 100 kg : 12. ».
- **BRONZE** : 1 ou 2 reps de plus à un poids déjà fait — `reps_a_charge`, dit « Une rep de plus à 100 kg : 9. » / « 2 reps de plus à 100 kg : 10. ». **Le gain** = les reps de la série −
  le meilleur nombre de reps d'avant à CETTE charge OU PLUS LOURDE (100 × 9 après 105 × 9 : rien).
- **La table est la même** : l'argent (a) lit `tableCumulee` + `auMoinsDe`, les fonctions de `recordsDeLExercice().table` (la fiche, le tableau 1, 3, 5, 8, 10 reps n'est plus que
  l'AFFICHAGE : aucune règle de médaille ne lit ces lignes). Une ligne **déduite** de la table (100 × 5 quand 100 × 8 a été fait) ne donne jamais de médaille.
- **Aucune médaille à la première séance de l'exercice** ; aucun autre seuil d'historique. Séries admises : travail, échec, test ; `hors_calcul`, élastique nommé, reps ou charge
  absents : exclus. Au niveau du **niveau dérivé du journal** : `reps_a_charge` = argent si `valeur − ancien ≥ 3`, sinon bronze ; `charge_a_reps` = argent ; les autres types = or.
- **Retiré** : `volume_seance` (plus produit, plus lu à partir de la bascule) et la ligne grise « mieux » (la règle couvre ces cas par le bronze et l'argent). `un_rm_estime` reste hors records.
- **Le passé, sans DELETE — la règle se lit sur TOUT l'historique (12/12/2026, décision d'Aurélien : « on ne modifie jamais les données, on change leur lecture »)** :
  `Modele.recordsBattus` ne connaît plus aucune date (la branche « ancienne règle », `volume_seance` compté et plusieurs médailles par exercice, est SUPPRIMÉE, pas masquée). Le journal (`records`) et `predictions` restent intacts en
  base : jamais d'écriture, jamais de DELETE. Un NOMBRE de médailles se lit par la règle (`faits.recordsDeLaSeance`) : récap, détail d'une séance, fiche, bilans, fil de ses propres séances, et `records_semaine` / `exercices_record` de la guilde
  (`recordsSansDepasser`) ; une médaille d'une AUTRE personne (le fil, `social_records_seance`) reste la lecture de son journal, faute d'historique. La constante `DATE_BASCULE_DU_JEU` (`2026-12-11`, ex-`DATE_BASCULE_RECORDS`) et
  `avantLaBasculeDuJeu` ne servent PLUS QU'AUX POINTS : le jeu garde l'acquis (une ligne du journal d'avant = 20 XP ; ensuite or 30, argent 20, bronze 8), la phrase d'une ligne de journal d'avant (ancien sens des colonnes) et
  `faits.estLueDuJournal` (une ligne `volume_seance` écrite à la date ou après, vieux client PWA, n'est pas lue).
- **Bilans** : « N ors gagnés, M encore en titre au 31/12 » (`faits.orsDeLaPeriode` : les médailles OR de la période ; en titre = l'exercice dont la charge la plus lourde à la fin de la période a été posée dans la période), calculé à l'affichage,
  jamais écrit. **Fiche d'un exercice** : « Ancien or : 165 kg, détrôné par 170 kg le 12 oct. » (`faits.ancienOrDeLExercice`, lu sur la règle de la médaille ; `Modele.phraseDeLAncienOr`).
- **Suite possible (Claude.ai)** : lire la date de bascule côté serveur (`guilde_semaine` ignore `volume_seance` écrit après la date) ; aucune migration n'est faite ici.

### Delta du 12/12/2026 — un seul plafond de saut, +10 % pour tous (§9.1.2, §9.8, I71, I73)

Décision d'Aurélien après revue des règles « gardées » : le plafond d'un saut de plusieurs crans passe de 15 % à **10 % pour tous**. Source : ACSM 2009 (position stand), +2 à 10 % pour une hausse ordinaire ; les 15 % étaient une convention sans source. `PRUDENCE.plafondDeSaut` = 0,10 est la seule valeur ; `plafondDeSautPrudent` est supprimé, ainsi que les phrases « Le saut reste limité » (le plafond est le même pour tous, rien à expliquer de plus). Le débutant garde « un cran à la fois » (décision 142) ; `prudence(o).raison` ne vaut plus que `debutant` ou `null`. I71 et I73 refusent tout plafond au-dessus de 10 %. Effet : à 40 kg, deux crans de 2,5 kg (+12,5 %) ne passent plus (un seul cran) ; à 60 kg, oui (+8,3 %).

### Delta du 12/12/2026 — la phrase « baisse attendue en sèche » est retirée (§9.34, I107)

Décision d'Aurélien après revue : aucune source ne porte « une baisse de 2 à 5 % des charges en sèche » (Garthe 2011 suit la masse maigre ; Murphy et Koehler 2022 trouvent des gains de force comparables avec ou sans déficit). La phrase (« Tes séries baissent un peu » / « … une baisse jusqu'à 5 % est attendue : tu manges moins… »), `baisseAttendue` du plan, `Moteur.baisseAttendue`, `phraseBaisseAttendue`, la source `seche.baisse` et l'invariant I107 sont supprimés, SANS remplacement : sous 5 %, aucune carte et aucune phrase. La carte de baisse (plus de 5 % sur 4 exercices et 40 % des suivis, §14.11) ne change pas ; I108 reste (`Plan.verifierBaisseEnSeche`). Le coach ne baisse toujours jamais le volume d'office en sèche.

### Delta du 13/12/2026 — résidus de « J'ai mal », des zones à ménager et de la fatigue supposée (textes)

Retirés des textes (décisions du 11/12 et du 13/12 d'Aurélien : l'app ne suppose rien sur la santé ni la récupération) : le renvoi « Si ça tire, « J'ai mal » est dans le menu » de la réaction au raté (`rappelMal` n'existe plus), « ce qui ne fait pas mal » (aide de « Changer de position »), « Tu as mal : on ne teste pas ce mouvement » (le repli « On s'arrête là. » reste), « le travailler plus ou le ménager ? » (chat), la mention des marques de douleur et des zones à ménager dans la page de confidentialité, et les deux suppositions de fatigue (« c'est souvent de la fatigue », « la fatigue masque ta force »), réécrites en simple fait. La ligne fixe d'urgence reste. Le code qui lit encore une douleur ou une zone enregistrée est inventorié à part.

### Delta du 12/12/2026 — la charge effective, une seule formule du tonnage au poids du corps

Voir REGLES-DE-COMPTAGE §4 (delta du 12/12/2026). `Modele.chargeEffective(serie, fiche, poidsKg)` rend `{ kg, raison }` ; `Bilan.volumeDetail(series, { fiche, poids })` somme et compte les séries laissées dehors faute de poids (`nonComptees`) ; `faits.recapDeLaSeance` et `detailDeLaSeance` (`non_comptees`), `bilans.js` (`tonnes.nonComptees`) le lisent. Aucun invariant. Test : `tests/unit/v2-charge-effective.test.js`.

### Delta du 13/12/2026 — quatre zones de reps : 3-5 · 6-8 · 9-12 · 13-20 (§9.1.2, §9.7 bis, I79, I114)

Décision d'Aurélien (12/12, relue par la recherche et les tours de table du 11/12) : la table de zones passe de cinq à QUATRE zones, `lourd` 3-5, `mix` 6-8, `hypertrophie` 9-12, `series_longues` 13-20. `RANGEMENT` : jusqu'à 2 reps aucune zone, jusqu'à 5 `lourd`, jusqu'à 8 `mix`, jusqu'à 12 `hypertrophie`, au-delà `series_longues`. Le rangement, la zone et les bandes de description (`COUPURES_DE_REPS`) se confondent : les deux écarts connus d'avant (le 8, et 13-14 sans zone) n'existent plus. Le 8 est du Mix seulement ; le soulevé et le roumain à 8 reps sont donc en Mix (I114 : jamais en Hypertrophie). `ALIAS_DE_ZONE = { volume: 'hypertrophie' }` : une clé `volume` déjà écrite en base se lit `hypertrophie`, sans réécriture de donnée (`zoneParCle`, `lignesDeZoneValides`, `reserveVisee`) ; I79 compare les clés lues. `plancherDuGros` : 7 en Hypertrophie (8 en isolation) ; le seuil du gros cran vaut 7,5 % en Hypertrophie. Pour un objectif qui protège le volume, `reps ≤ bas` reste « sous la zone » (cas D de la réaction au raté) : à 9 reps en 9-12, la réaction est une baisse avec bouton. La décharge n'est pas touchée. Tests migrés par décalage de +2 reps, les écarts nommés par tables d'override.

> **Delta du 13/12/2026 (décision d'Aurélien du 12/12 : « sans objectif » → Hypertrophie, pas Mix) — le premier bloc de « sans réponse ».** `Modele.SPECIALITES.sans_reponse.blocs` : `premier` = **Hypertrophie (8-10)** et `menu` = `complet` (Hypertrophie entre au menu, I37) ; le bloc SUIVANT ne change pas (règle `intensifier`, inchangée : à rejuger, Muscle alterne Mix ⇄ Hypertrophie). Les autres champs de la fiche ne changent pas. Tests : `v2-specialite`, `v2-objectif`, `v2-bloc-hypertrophie`.

### Delta du 13/12/2026 — conventions : le stabilisateur, les plages par muscle

Décisions d'Aurélien après la relecture des conventions (science, coachs, applications ; grand-livre/convention). (1) Le muscle stabilisateur compte POUR RIEN dans le volume (`Semaine.sommeDesSeries`, `POIDS_STABILISATEUR_VOLUME` = 0) ; le ¼ reste à l'affichage des abdominaux (le bonhomme, le relevé par zones) et dans le jeu. `apportsParMuscle` suit (aucun apport de stabilisateur, hors abdominaux). (2) Plages du constructeur par muscle (séries directes, repères Renaissance Periodization) : deltoïde latéral 8-20 (haut 12 → 20), fessiers 6-14 (plancher 4 → 6), ischios 6-14 (haut 16 → 14). Non codé : la rampe de réserve en hypertrophie (Helms recommande une réserve constante : on garde 1) ; le plafond de saut reste 10 %. Les références 66A (`cas-66-relire.json`) sont régénérées : le cas `aurel-seche-avant` porte 5 séries de mollets assis le vendredi pour garder son retrait.

### Delta du 13/12/2026 — conventions : la tendance du poids, l'échauffement, les supersets

Décisions d'Aurélien (13/12, 23 h 11), sources dans `plan-attaque/grand-livre/convention/` (POINT-TENDANCE-POIDS, POINT-ECHAUFFEMENT, POINT-SUPERSETS, CONTRA-3-POINTS). (1) **Tendance du poids** : deux pesées par semaine au moins (`PESEES_PAR_SEMAINE`, `poids.js`) ; c'est un choix de conception de l'app, jamais un conseil de pesée (MacroFactor en recommande trois et fonctionne avec une) ; la ligne « Pas assez de pesées » le dit. (2) **Échauffement** : une série d'échauffement reste hors volume, tonnage et records ; on n'ajoute pas l'option de Hevy qui l'inclut ; le type de série est choisi par la personne ou par le programme, jamais deviné. (3) **Supersets** : une ligne d'information non bloquante quand deux mouvements lourds concurrents (squat, soulevé, militaire debout, rowing penché) sont groupés, qui parle de concentration et de charges, jamais de blessure ; aucun refus. Pas encore codée (l'emplacement de la ligne dans le geste de groupement est à valider) ; l'ajout du soulevé à I313 n'est PAS décidé.


### Delta du 14/12/2026 — la réserve unique (`PRUDENCE.reserve`)

Décision d'Aurélien (14/12), sources dans `plan-attaque/grand-livre/convention/` (PASSE5-COHERENCE-RESERVE, PASSE5-DECHARGE-CHARGE). **UN bloc, `PRUDENCE.reserve`** (moteur.js), lu partout : réserve visée d'une ligne de travail **Lourd 2 · Mix 2 · Hypertrophie 1 · Séries longues 1**, **quel que soit le réglage** (le Prudent n'ajoute plus 1, le Franc ne retire plus 1 : le réglage garde son déclencheur et ses sauts, plus la réserve) ; l'écart de la ligne de test (`ecartTest`, 1) ne vaut qu'en Lourd et en Mix (un test de force) ; il ne s'applique pas en Hypertrophie ni en Séries longues (trouver sa charge) ; plafond 3 (`grilleMax`). Le plancher de 2 des populations protégées (débutant, 65 ans et plus, Forme, reprise longue : `PRUDENCE.reservePlancher`) et les planchers de barre (`plancherDeBarre`) sont inchangés ; pas de rampe de réserve (constante, Helms). La réaction au raté (`reactionAuRate`, cas M, L, X) lit la garde DE LA LIGNE (`gardeLigne`, sinon le plancher de la fiche prudente, sinon 1 en Hypertrophie) et non plus un 1 ou 2 écrit en dur. Phrases : « Sur cette barre, je vise N en réserve. » seulement quand le plancher de la barre relève la table ; la phrase du plancher de population et « même avec Me pousser » sont retirées. **Conséquence assumée** : le Franc n'atteint plus « garde 0 » : la machinerie `aFondSurLaCible`, I232 et I243 (monotonie à garde 0) n'est plus atteignable depuis la table ; elle reste au code, à nettoyer (dette notée). Une série « sans marge » ne tient plus la visée en Hypertrophie : la ligne garde sa charge au lieu de proposer le test. Tests : `tests/unit/v2-reserve-unique.test.js` ; suites `v2-garde-zero-a-fond` et `v2-lot-f-a-fond-garde0` retirées (leur sujet n'existe plus).

### Delta du 14/12/2026 — la décharge planifiée baisse la charge d'une barre principale (§14.4, I165, I166)

Décision d'Aurélien (14/12), recherche `plan-attaque/grand-livre/convention/PASSE5-DECHARGE-CHARGE.md`. **Une barre principale** (`Moteur.plancherDeBarre(cleDePlancherDe(…)) !== null` : squat, couché, militaire, soulevé et roumain à la barre) en **décharge planifiée** (`allegee.decharge === true`) baisse sa **charge de 10 %** (`DECHARGE_BARRE_EN_MOINS`, arrondie vers le bas au cran du matériel, un cran au moins) et **garde les reps de la semaine normale** ; séries à 60 % inchangées. **Accessoires, machines, isolations** : charge gardée, 2 reps de moins (la règle d'avant). **Jamais −10 % ET −2 reps.** La semaine allégée réactive (carte acceptée, `decharge: false`) ne change pas. Le plafond au palier (I166) reste ; une charge inconnue ou le poids du corps ne baisse pas. **Les reculs** suivent la grosse série allégée (le max du jour est celui de la ligne allégée, I82 inchangé) et leur « Pourquoi » ajoute « En décharge, la barre est plus légère : les reculs suivent la grosse série allégée. ». **Convention de coach, pas une preuve** : aucun essai ne compare charge baissée et charge gardée (Delphi : « l'intensité peut baisser ou rester »). Non fait dans cette PR : le bouton « Passer » sur la décharge planifiée et la ligne de diagnostic avant la carte réactive. Test : `tests/unit/v2-decharge-moins-10.test.js`.

### Delta du 14/12/2026 — deux textes de convention corrigés (étirement, échauffement)

Décision d'Aurélien (14/12), sources `plan-attaque/convention/PASSE5-TEXTES-SURS.md`. **Étirement** (`MOBILITE_POURQUOI_AVANT`) : « Tenu une minute ou plus juste avant une série lourde, un étirement peut baisser un peu ta force. Avant la séance : du mouvement. » (Behm 2016 : −4,6 % à 60 s et plus, −1,1 % en dessous ; Warneke et Lohmann 2024 ; le seuil de 60 s est une coupure de classe, pas une frontière nette). **Échauffement** : le « Pourquoi » des chauffes en paliers ajoute « Ces pourcentages sont un repère de coach, pas une règle prouvée. » (Ribeiro 2020 soutient seulement d'inclure environ 80 % ; les paliers sont un choix de l'app). **Tempo** (« Une répétition de 0,5 à 8 s donne le même gain de muscle », Schoenfeld 2015) : pas encore placé, aucun écran n'explique le levier « Tempo lent » (seulement son libellé et « 3 s en descente, jusqu'à ton prochain progrès »).

### Delta du 14/12/2026 — la figure visée (calisthénie), placée dans le programme

Décision d'Aurélien (14/12, carte). `profiles.figure_visee` (text NULL, facultative, posée par « Viser cette figure » dans « Parler au coach » seulement, retirable) est lue par `genererCalisthenie` : la **marche où la personne en est** sur l'échelle visée (`marcheDeLaPersonne`, la marche TENUE, sinon la plus facile libre : jamais le muscle-up complet sans marche tenue dessous) REMPLACE la figure d'habitude (une figure à la fois), **aux mêmes jours** : une séance sur deux, 3 au plus, jamais de suite (donc 2 par semaine avec 4 séances, 48 h au moins entre deux) ; en tête de séance, 3 séries de 3 reps (une marche en secondes garde sa tenue). Elle compte dans le plafond de 3 jours de figure (I101 lit `motif === 'cal_figure'`, une marche en reps comprise). **Muette** pour les 65 ans et plus, « Me ménager » (`menager_prudent`). Les zones à ménager n'existent plus (décision du 11/12) : la figure visée ne les lit pas. Aucun invariant de plus. **Niveau de preuve : tout est K** (convention) : deux programmes lus en entier (gymnasetips, rpgfitness) s'accordent sur la tête de séance fraîche et les 48 h, divergent sur 2 contre 3 par semaine ; Brieux, FitnessFAQs et Overcoming Gravity non lus ; la science n'a rien (`recherche/muscle-up-placement/RESULTAT-2.md`). Test : `tests/unit/v2-figure-visee-programme.test.js`.

**Précision du 14/12/2026 — le départ de la figure visée, sans donnée.** Aucune marche tenue ni faite : le départ est, parmi les marches libres les plus faciles de l'échelle, celle qui se compte en reps sans matériel (échelle du muscle-up : « Tractions explosives », jamais l'élastique, la machine ni une tenue d'abord) ; sans telle marche, l'ordre du catalogue. Une marche tenue gagne toujours. Sources : les deux programmes lus (gymnasetips : étape 1 = tractions hautes explosives ; rpgfitness : niveau 1 = tractions explosives) ; science : rien ; tout K. Test : `tests/unit/v2-figure-visee-programme.test.js`.

### Delta du 14/12/2026 — la réserve supposée des reculs, et la question après la grosse série

Décision d'Aurélien (14/12, « Ok » sur la maquette). **Cas.** Une grosse série faite dont l'effort n'est pas noté faisait partir les reculs de la réserve prescrite (2 en Lourd) : une grosse série en fait menée à 0 donnait des reculs trop lourds (135 × 4 à 0 en réserve : 130 kg proposés au lieu de 122,5). **Mesure** (lecture seule, 3 comptes, 20 cas grosse série puis recul plus léger) : effort noté sur la grosse série dans 6 cas sur 20 (5 à 0 en réserve, 1 à 2) ; sur le premier recul, 1 cas sur 20. Échantillon mince, données produites par TrainHub : elle ne prouve pas 1 contre 2, elle incline vers 1.

**Règle 1 — la réserve supposée.** `Moteur.RESERVE_SUPPOSEE_DES_RECULS` = 1 : grosse série VALIDÉE sans effort noté, `reculsDuPlan` la suppose à 1 en réserve (au plus : la réserve prescrite si elle est plus basse), pour les reculs SEULEMENT. Le risque est asymétrique (un recul trop lourd est manqué ; un trop léger perd peu). Convention [K] : aucune source ne chiffre la valeur ; les coachs (RTS, Barbell Medicine) et la science (Helms 2018) disent de baisser la charge d'après l'effort réel. La population protégée et la reprise longue gardent leur plancher (2). L'e1RM, les records et le reste du coach ne lisent pas cette valeur. Une grosse série non encore faite garde la réserve prescrite (la ligne affichée).

**Règle 2 — la question.** Quand des reculs restent à faire et que l'exercice a un pari, le plan pose « Il t'en restait combien ? » sur la grosse série (motif `recul`, ajouté à `MOTIFS_RESERVE`), dans la barre de repos : un toucher, « Passer » possible. Elle ne revient pas à l'exercice en silence (5 séances de suite sans réponse : `THReserve.enSilence`, la même fonction que la cadence) ; elle compte dans les 4 questions au plus de la séance (I45). La réponse change aussitôt les reculs qui restent (la réserve notée remplace la supposée).

Tests : `tests/unit/v2-recul-reserve-supposee.test.js`.


### Delta du 14/12/2026 — les reculs suivent la mesure d'un recul déjà fait (§9.28, I82)

Constat (séance réelle d'Aurélien, développé couché, 14/12) : grosse série 135 × 4, effort non noté ; deux reculs à 130 kg × 4 sans marge pour une visée de 5 ; le plan proposait toujours 130 × 5. Les 130 kg affichés dès le départ venaient du recul sur le max du jour (193-5) calculé sur la ligne de la grosse série (135 × 4) avec la marge supposée de la visée (2) : max ≈ 161 kg, 5 reps avec 2 en réserve = 81 % = 130 kg. Les reculs sont des lignes `hors` : aucune règle de séance ne les lisait (la règle « 2 séries sous la cible » ne regarde que les séries de travail).

Règle (décision d'Aurélien, 14/12, sur recherche et contradicteur) : le DERNIER recul fait, d'effort noté (réserve connue), dont reps + réserve restent sous ce que la table prévoyait (visée + 2), est une seconde mesure du max du jour (`max = charge ÷ table(reps, réserve)`). Les reculs qui restent partent de ce max : `Moteur.reculSurLeMaxDuJour(… maxMesure, chargePrecedente)` — **jamais de hausse** (la mesure ne compte que si elle est plus basse que le max de la grosse série), **jamais plus de 7,5 % de moins que ce recul** (`RECUL_PAS_MAX_EN_SEANCE`). Une ligne faite garde sa charge et son pari ; l'effort non noté ne recalcule rien. Le plan expose `x.reculs.mesure` `{ charge, reps, marge, max, borne }` ; la phrase (« Recul : 120 kg, d'après ton dernier recul. ») et le Pourquoi (`pourquoiReculMesure`, « ta capacité du moment », jamais « ton max ») citent leurs chiffres (`recul.mesure`, `recul.pasmax`). I82 relit la charge sur la mesure. Cas d'Aurélien : 130 × 4 sans marge dit ≈ 146 kg → 117,5 kg pour 5 reps, ramené à 120 kg par le pas de 7,5 %.

Sources : Helms et al. 2018 (Frontiers in Physiology, charge de la série suivante ≈ 2 % par demi-point d'effort hors fourchette, une rep manquée = 1 point ; en %1RM −4 % par rep manquée dans la séance) ; RTS (Tuchscherer, back-offs au « pourcentage de fatigue » jusqu'au retour du même RPE) et coachs de Barbell Medicine (forum : baisser la charge de la série suivante pour retomber au RPE prescrit) ; Zourdos et Steele 2017 (la prédiction du RIR est imparfaite, d'où une mesure seulement quand l'effort est noté). Aucune source lue ne dit ce que font les applis (rien n'indique un recalcul entre deux séries). Convention : le pas de 7,5 % est un choix (Helms donne ≈ 4 % par rep manquée, deux points d'effort ≈ 8 %). Contradicteur : la phrase dit « capacité du moment » (le max baisse avec la fatigue), la dernière mesure fait foi (pas le minimum de toutes). Non fait : supposer 1 plutôt que 2 de réserve quand la grosse série n'est pas notée (change tous les reculs : à décider à part).
Test : `tests/unit/v2-recul-mesure-en-seance.test.js`.

### Delta du 15/12/2026 — « Où tu en es » : une échelle par figure, le grand écart, le poirier

Maquette validée par Aurélien (15/12). `Modele.ouEnEstPourFigure` rend `echelles` : UNE échelle par figure, la sienne (`propres` ; le grand écart en a DEUX, facial et latéral, `ecart_facial` / `ecart_lateral`, v2_162), ses marches en pastilles (`fait` sous la plus haute marche faite, `derniere` sur elle) et, en tête de la première, le SOCLE : la marche du lien des échelles voisines (`atteint` = marche faite ≥ marche du lien), jamais leur sommet (pas de tractions archées ni à une main dans la carte du muscle-up). Les liens (`lignes`) restent la source des conseils. Le grand écart n'a ni lien ni bouton « Viser » (`sansViser` : le programme ne le construit pas) et porte sa note (aucun délai ; la limite peut venir des os ; K, `recherche/mobilite/R-ECHELLES-DE-MOBILITE-2.md`). Le poirier garde « aucun prérequis lu » : un seul programme lu place des pompes pike avant le mur (`recherche/poirier/R-ECHELLE-POIRIER-1.md`), aucun conseil n'est ajouté. Aucune écriture, aucune puce ; la fonction `demander-coach` reçoit la clé `grand_ecart` par la liste `figures` déjà envoyée (aucun redéploiement). Test : `tests/unit/v2-parler-ou-en-es.test.js`.

## Delta du 15/12/2026 — la carte de la décharge prévue

Décision d'Aurélien (maquette validée le 15/12, https://claude.ai/artifact/R2D5cTSXkrGgjBceD5TuSf). Jusqu'ici la décharge planifiée démarrait sans rien demander (un bandeau). Au début de la semaine de décharge d'un bloc, une carte propose **Décharge** ou **Continuer**.

- **Le défaut suit la personne** (`Moteur.dechargeParDefaut`) : « Continuer » pour l'objectif Muscle avec moins de 3 ans de pratique (Bell 2025 : un niveau faible à modéré n'a pas besoin d'une décharge structurée, Coleman 2024) ; « Décharge » pour tous les autres. Sans réponse, le défaut s'applique.
- **Le choix s'écrit** dans `profiles.cartes_semaine` (clé `decharge_<id du bloc>`, `{ r, le }`), sans colonne de plus ; « Annuler, faire la décharge » réécrit l'autre choix, jusqu'à la fin de la semaine.
- **UNE lecture** : `Moteur.blocsLusPourLaDecharge` rend les blocs avec `decharge: false` quand la semaine reste normale ; le plan, le compteur (`periodesAllegees`) et la bibliothèque la lisent. La carte est `plan.invitationDecharge` (`Moteur.invitationDeDecharge`) ; absente après un choix « Décharge », hors de la semaine, après une semaine allégée de moins de 14 jours.
- **Pas de bouton « Encore une semaine »** (33g retiré) : « Continuer » rend le même service.
- Contenu de la décharge inchangé (barres principales −10 %, moins de séries). Aucun invariant. Test : `tests/unit/v2-decharge-prevue-carte.test.js`.
### Delta du 15/12/2026 — la chauffe seule : « + Chauffe » sans chauffe d'avant (§9.15.5, I247)

Constat (Aurélien, 15/12) : sur un tirage à 79 kg, « + Chauffe » sur un muscle déjà chaud posait 37,5 kg × 6, soit 47 % : personne ne fait ça. Cause : `chargeDeLaChauffeAjoutee` prenait le MILIEU du dernier saut depuis zéro (la moitié de R, arrondie vers le bas).

Règle (décision d'Aurélien, 15/12, sur recherche et contradicteur) : SANS chauffe d'avant (ni faite ni prévue), la ligne ajoutée est une chauffe SEULE : `CHAUFFE_SEULE_PART` = 65 % de R au pas le plus PROCHE, jamais au-dessus de R moins un pas, plafonnée comme avant (`plafondDeLaChauffeAjoutee`) ; ses reps sont celles de la visée, au plus `CHAUFFE_SEULE_REPS` = 6. Avec une chauffe d'avant, le milieu du dernier saut (I247) ne change pas ; le coach ne propose rien de lui-même sur un muscle déjà sollicité (inchangé). Aucun invariant de plus.

Sources : la médiane des chauffes d'UNE seule série des comptes (62 à 67 % de la charge de travail ; descriptif, jamais une règle) ; Wolf/RP : aucune chauffe en plus sur les exercices suivants ; Henselmans : au moins une série avant chaque exercice, au ressenti ; préprint Ennis (sportifs entraînés, premier exercice) : 0, 1 série à 75 % du 10RM ou 2 séries donnent les mêmes reps. Aucune étude sur un exercice suivant : 65 % est une CONVENTION [K]. Le contradicteur a amendé : arrondi au plus proche, jamais au-dessus de R moins un pas, reps de la visée plafonnées à 6.

Test : `tests/unit/v2-chauffe-seule-65.test.js`.

## Delta du 15/12/2026 — la fenêtre de stagnation suit l'ancienneté

Décision d'Aurélien (15/12). Le seuil de l'escalier (I283) était N = max(4, ⌈21 jours ÷ écart habituel⌉). La fenêtre de 21 jours devient une table par ancienneté (`Moteur.FENETRES_DE_STAGNATION`) : **21 jours jusqu'à 3 ans de pratique** (moins d'un an, 1 à 3 ans), **28 jours de 3 à 5 ans**, **42 jours au-delà de 5 ans**. Le progrès ralentit avec l'ancienneté : une absence de progrès se juge sur plus longtemps. CONVENTION de l'app [K] (aucune étude ne fixe ces fenêtres).

- Plancher inchangé (4 séances), le débutant reste à 4, une ancienneté inconnue garde 21 jours (le comportement d'avant). Le réglage ne module toujours pas le seuil.
- L'ancienneté arrive par le même chemin que le débutant : `options.anciennete` (drapeau de module `ancienneteEnCours`), `entrees.anciennete` du plan (`pasDesCompteurs`). Elle ne se gèle pas avec la séance : la garde monotone (« jamais à la baisse au cours d'un épisode ») empêche un changement d'ancienneté de faire reculer un seuil déjà porté.
- Exemple, une séance tous les 3,5 jours : 6 séances (sous 3 ans), 8 (3 à 5 ans), 12 (plus de 5 ans).
- Test : `tests/unit/v2-escalier-21-jours.test.js`.
### Delta du 15/12/2026 — « Ton matériel » : la personne dit comment elle note la charge (§10.1, v2_164, PR C2a)

Constat : la colonne `profiles.reglages_exercices` (C1) n'avait aucun écran. Règle (décision d'Aurélien, maquette « poulie / appoints » v5) : la fiche d'un exercice aux haltères ou à la poulie (charge × reps) porte une ligne « Charge notée : … » et un bouton « Changer » ; la feuille « Ton matériel » pose UNE question (haltères : les deux ensemble ou un seul ; poulie : une pile ou le total des deux câbles). Ce qui est dit l'emporte sur la liste du catalogue, « Revenir au réglage d'origine » l'efface ; les autres clés du réglage sont gardées.

Câblage (une notion, aucune copie) : `Modele.materielDeLExercice` (ce qui se demande, ce qui est lu) ; `Moteur.equipementEffectif(exo, reglage)`, `Modele.grilleDe(exo, programme, reglage)` (par `vue.reglage`), `Faits.salleDeLaScene` (les crans du rack) lisent le réglage par `Profil.reglageDeLExercice`. L'écriture est `app.js` `poserReglageExercice` (par la file du profil) : la consigne de CET exercice se recalcule seule (dégel inscrit à la garde, comme la zone et le mode) ; aucune série n'est réécrite.

Pas encore : la question posée avant la première série, le pas de la pile et les appoints (PR C2b), la relecture ×2 / ÷2 de l'historique.

Test : `tests/unit/v2-materiel-exercice.test.js`.

## Delta du 15/12/2026 — « J'ai mal » : les dernières lectures de `sets.douleur` s'arrêtent

« J'ai mal » est retiré du produit (11/12 et 12/12). Les lectures qui restaient sont coupées à la racine : `Moteur.seanceDouloureuse` n'existe plus et le contrat ne pose plus `se.douleur` ; une série qui porte encore `sets.douleur` (donnée d'avant, jamais effacée) ne fait donc plus ni carte de reprise, ni phrase du kiné, ni série de plus arrêtée « parce qu'il a eu mal ». Elle reste une séance NEUTRE, comme « Sans coach cette fois » (`sansCoach`) : elle ne vote pas pour la charge, et le « Pourquoi ? » la nomme « (sans coach) », plus « (J'ai mal) ». `Equilibres` ne lit plus la douleur (ni exclusion d'un candidat, ni cause « J'ai mal marqué sur N séances »), `niveauBloque` (app) non plus. La ligne fixe d'urgence et « Sans coach cette fois » ne changent pas. Le code mort qui reste (cartes, phrases, invariants I33 / I111 / I113 sur la douleur) est supprimé dans la PR suivante.

Tests : `v2-j-ai-mal`, `v2-sans-coach-par-exercice`, `v2-coach-dit-pas-lu`, `v2-une-seule-garde`, `v2-equilibres`, `v2-fiche-rapide-232` (les clés `douleurs` et `reprise` ne se comparent plus à l'ancien moteur).
## Delta du 15/12/2026 — les chauffes du calage

Décision d'Aurélien (maquette « Fin du calage : proposer les chauffes », validée le 15/12). **Convention [K]** : aucune source ne prouve ce seuil ; la perte de vitesse des études se mesure DANS une série à repos contrôlé, pas entre séries enchaînées, et la réserve déclarée se sous-estime loin de l'échec (Steele 2017).

- UNE fonction, `Moteur.chauffesDuCalage({ cible, series })`, lue par `calageDuPlan` (`plan.js`) à la FIN du calage (toutes les lignes validées) : la 1re série de travail dont les reps tombent de 2 ou plus sous la cible (`CHAUFFES_DU_CALAGE_ECART`) marque le début du travail réel et reste du travail ; les séries d'avant à moins de 85 % de sa charge (`CHAUFFES_DU_CALAGE_PART`) sont PROPOSÉES en chauffe, à partir de 2 séries d'avant (`CHAUFFES_DU_CALAGE_AVANT_MIN`).
- Le plan pose `x.calage.chauffesProposees = { iRatee, indices, charge }` (indices dans `exo.series`) seulement s'il y a quelque chose à proposer : cible tenue partout, une seule série, moins de 2 séries avant, plateau d'une rep, zéro rep (sa réaction Z1/Z2 existe) → rien.
- Le plan ne reclasse rien. La réponse (« Oui, chauffes » / « Non, tout du travail » / toucher « ma 1re série de travail ») passe par `Seance.changerType`, annulable ; le type d'une série reste modifiable après coup (menu « ⋯ »). Une série reclassée sort du volume et de la stagnation.
- Tests : `tests/unit/v2-chauffes-du-calage.test.js` (le cas 40·50·60·70×8·75×6 sur cible 10 : 40 et 50 proposées, 60 reste du travail). L'écran (carte, gestes) est la PR suivante.
- L'écran : la proposition est une carte de la famille `calage` de la file (`x.file`, I271 relue avec elle) : « La série 1 et 2 étaient des chauffes ? », « Oui, en chauffe » (retype par `Seance.changerType`, sans « Annuler » : le type reste modifiable par le menu « ⋯ ») et « Non, tout du travail » (geste `chauffes_calage_refus`, la proposition ne revient pas). Tests : `tests/unit/v2-chauffes-du-calage-plan.test.js`. Non fait, à la demande : le geste « toucher ma 1re série de travail » de la maquette.

## Delta du 15/12/2026 — la zone d'un exercice remplacé

Un exercice mis à la place d'une ligne de routine en séance reçoit sa zone de `Moteur.zoneDuRemplacant` (une seule fonction), posée dans `zone_plan` : (1) sa correction explicite gagne, rien n'est posé ; (2) une isolation ou un mouvement au poids du corps garde sa zone propre ; (3) un frère (même `mouvement` au catalogue) reprend la zone de la ligne remplacée, PLAFONNÉE à Mix (6-8) quand il n'est pas à la barre [K : aucune source ne donne le 3-5 sur machine ; NSCA PTQ 13.2 et BarBend placent l'essentiel du travail de force en 5-8] ; (4) sinon la déduction de l'historique, comme avant. Cas d'origine : hack squat à la place du squat barre (Lourd) proposé en 9-12. Non traité : l'unilatéral (le catalogue n'a pas de champ pour le dire) ; l'écart de plus d'une zone avec l'historique (objection du contradicteur, sans source). Test : `tests/unit/v2-zone-du-remplacant.test.js`.

### Complément du 16/12/2026 — les reps visées du remplaçant

`Seance.remplacerExercice(…, zonePlan, repsVisees)` pose `reps_visees` (le BAS de la zone du remplaçant : `zone_plan` posé par le moteur, sinon la correction de la personne) sur toutes ses lignes hors chauffe ; jamais celles de l'ancien exercice (3-5 reps sur un hack serait faux). Sans zone connue (déduction de l'historique), rien n'est posé : comme avant. Cause : les lignes recréées ne gardaient que `type_serie`, donc un recul sans reps visées (case vide) et un calage à 10 reps. Test : `tests/unit/v2-zone-du-remplacant.test.js`.

Suite (même jour) : des reculs SANS visée (remplaçant dont la zone n'est pas connue, déduite de l'historique) lisent, dans `reculsDuPlan`, les reps de la grosse série affichée (`ligneGrosse.vise`, convention 193-1) : la case n'est plus vide. Une visée posée sur les lignes reste lue en premier. Test : `tests/unit/v2-recul-sans-visee-remplacant.test.js`.

## Delta du 16/12/2026 — « J'ai mal » : la carte de reprise et ses lecteurs sont supprimés

Suite du delta du 15/12 (PR 1). Le code mort de la carte de reprise après une douleur est retiré : `Moteur.reprisePour`, `carteReprise`, `carteRepriseTextes`, `TEXTES_DOULEUR`, `douleurRepetee` et ses phrases, `douleurRecente`, `consignePlusLegere`, `repliDeLaRepriseLongue`, `zonePlusDeReps` ; les clés `reprise` et `douleurs` de la consigne ; côté plan `x.carteReprise`, `x.douleur`, les entrées `douleurs`, `nbDouleurs`, `freresDeReprise` et `seance.reprises` ; côté écran `repondreReprise` et la carte ; `Seance.choisirReprise` ; `faits.douleursParExercice` et `faits.seancesAvecDouleurParExercice`. La file des cartes (I271) perd sa famille « reprise » : l'ordre est veille · test · forme · paris · calage · autre · chauffes. I33 (douleur) et I34 / I35 / I113 sont retirés ; `verifierDouleur` devient `verifierSansCoach` (I202). La série de plus ne s'arrête plus « parce qu'il a eu mal » et un essai de la semaine de mesure ne s'arrête plus sur `mal`. Une ancienne série `sets.douleur` reste neutre (lue comme « sans coach »). Reste pour une PR 3 : le chemin des notes de séance (`notes-ia.js`, `Seance.marquerDouleur` / `retirerDouleur` / `occurrenceDouloureuse`), éteint par `NOTES_IA_OUVERTE`.

## Delta du 16/12/2026 — « J'ai mal » : le chemin des notes de séance est supprimé

- `notes-ia.js` n'a plus que trois genres (`effort`, `type_serie`, `reglage`) : `douleurProposable`, `partieDuCorps`, `douleurAu`, la place gardée à la douleur et `candidates(...).douleurs` disparaissent ; `retenir(reponse, finie, envoyer, etat)`. Une note de santé reste filtrée sur le téléphone (`estSante`) et ne part jamais ; rien n'en est tiré.
- `Seance.occurrenceDouloureuse`, `marquerDouleur` et `retirerDouleur` n'existent plus ; `occurrenceSansCoach` est la marque `sans_coach` seule. L'envoi écrit toujours `douleur: false` (comportement inchangé, aucune donnée touchée).
- `Moteur.serieDePlusRelue` ne connaît plus la raison `menagee` (les zones à ménager sont retirées depuis le 11/12) : seule la place de volume arrête une série de plus.
### Complément du 16/12/2026 — l'unilatéral plafonne le remplaçant à Mix

`exercises.unilateral` (boolean, défaut faux, 98 exercices vrais ; migration Claude.ai, liste relue à la main) est lue par `tousLesExercices` (faux si la colonne manque : cache d'avant, faux serveur) et passée par l'app à `Moteur.zoneDuRemplacant` (`o.unilateral`) : un frère unilatéral reprend la zone de la ligne remplacée plafonnée à Mix (6-8), même à la barre [K, comme la machine : aucune source ne donne le 3-5 sur un membre seul]. Test : `tests/unit/v2-zone-du-remplacant.test.js`.

## Delta du 16/12/2026 — le coach IA ne reçoit que de l'entraînement (liste blanche)

Décision d'Aurélien : seul ce qui parle d'entraînement part à l'IA ; tout le reste reçoit une phrase fixe, sur le téléphone et dans la fonction, sans IA.
- `sujetSensible` (assistant.js, copie prouvée identique dans `controle.js`) range dans l'ordre : `detresse` (idées noires, envie d'en finir, automutilation : la phrase avec le 3114, le 15 et le 112, aucun autre numéro), `qualifie` (troubles alimentaires : « Je ne suis pas qualifié pour répondre à ça… »), `sante` (la ligne d'urgence), `alimentation` (« Je ne parle pas d'alimentation. », perte de poids et sèche comprises), `corps` (puce Priorités) ; puis la liste blanche (`MOTS_ENTRAINEMENT`, un nom d'exercice) : sans mot d'entraînement, `hors_sujet`, la même phrase que `qualifie`.
- `refusLocal` / `REFUS` : lus par « Parler au coach » (`Parler.trier`, le hors sujet garde la puce « Ouvrir mon Profil »), par « Demander au coach » (app, avant tout envoi) et par la fonction `demander-coach` (avant le quota et le modèle). `estSante` couvre aussi `detresse` et `qualifie` (une note, une question de « Pourquoi » n'en part jamais).
- Motifs repris du rejeu de 211 phrases (recherche P04-CONTRA-2) : `tests/unit/fixtures/coach-p04-phrases.json`. Aucun numéro de ligne d'écoute pour les troubles alimentaires (le site de la FFAB en affiche deux, contradictoires). Redéploiement de `demander-coach` : sur le go d'Aurélien. Test : `tests/unit/v2-coach-liste-blanche.test.js`.
**Delta du 16/12/2026 — les mots du calage, après les tours de table (décision d'Aurélien : retirer la ligne « dernière charge du frère »).** Aucune charge ni aucun repère chiffré n'est affiché pour un exercice jamais fait : un chiffre ancre, même avec un avertissement, et le calage (deux chauffes montantes, puis l'ajustement série par série) fait déjà le travail. Seuls deux textes changent : la consigne dit « combien il t'en restait » (le lexique de « Il t'en restait combien ? ») et le second bouton de la question « Ta charge habituelle ? » dit « Je ne sais pas ». Les anciennes formulations citées plus haut dans cette spec sont celles d'avant. Tests : `v2-calage-ligne-un`, banc `tete-3plus1`.

## Delta du 16/12/2026 (soir) — le coach IA : la phase et les mots de salle (P05, contradicteur 2)

Mesuré sur 48 phrases de salle (recherche/metier-coach/modules/P05-CONTRA-2.md) : 13 recevaient à tort une phrase fixe. Corrigé dans `assistant.js` et `controle.js` (copies identiques) : « grossir » et « prendre du poids » ne sont plus des motifs d'alimentation seuls ; ils passent par la liste à DOUBLE SENS `MOTIFS_PHASE_DOUBLE`, gardée seulement quand la phrase n'a ni mot d'entraînement, ni nom d'exercice, ni partie du corps (« je veux grossir mes bras » reste une demande de priorité). `MOTIFS_PHASE_NETTE` (recompo, bulk, surplus, maintien calorique, maintenance, « perdre du gras et prendre du muscle »…) reçoit la phrase d'alimentation même avec un mot de la liste blanche. La liste blanche gagne maintien, prises (large, serrée, neutre, supination…), équerre, L-sit, isométrique, statique, tenue. Une question d'entraînement qui nomme la phase (« je suis en prise de masse, combien de séries ») part toujours au modèle. Test : `tests/unit/v2-coach-liste-blanche.test.js`.

## Delta du 16/12/2026 (nuit) — la presse à cuisses, premier exercice de jambes du débutant en Forme

Décision d'Aurélien (« Oui aux 3 », 16/12/2026). `forme_jambes` (`generateur.js`) reçoit `presse_a_cuisses` EN DERNIER : l'échelle du débutant (machines et poulies d'abord, `ECHELLE_DU_MATERIEL`) la choisit en premier ; les autres niveaux gardent le goblet en tête (l'ordre de la liste ne change pas ; la presse peut servir de jambes aux séances suivantes quand les autres choix sont déjà pris). Aucun invariant, aucune règle nouvelle. Test : `tests/unit/v2-forme-jambes-presse.test.js`.

## Delta du 16/12/2026 (soir) — la « zone à ménager » quitte le plan et le moteur

Décision d'Aurélien du 11/12 (la zone à ménager n'existe plus) : plus rien dans l'app ne remplissait `zonesMenagees` ni `menagerProfil`, mais le plan et le moteur les lisaient encore. Retirés : l'option `menagee` (gros cran, dégressive, carte vers Lourd, chauffes de raison « zone »), la zone de plan « suspendue » (I79 pour elle, `etiquetteZone`, `pourquoiPlan`), l'invariant I75 (`verifierZoneMenagee`), I96 (étirement sur une zone à ménager, phrase « demande l'avis d'un kiné », `MOBILITE_CHARGE`), la condition « zone » d'I125 et d'I141, le mot « À ménager » du lexique, `ZONE_SANS_LOURD`. La carte vers Lourd se ferme pour la personne protégée et « Me ménager » seulement ; un gros cran est testé une fois à 65 ans et plus ou en « Me ménager ». La table du générateur (`CHARGE_ZONE`, `zonesQueChargeLExercice`) et I304 restent : une seconde PR les retire. Aucun numéro d'invariant n'est réutilisé. Tests : `v2-sans-lourd-282`, `v2-gros-cran-un-essai`, `v2-degressive-barre`, `v2-mobilite`, `v2-chauffes-proposees-237`.

## Delta du 16/12/2026 (soir) — le « pourquoi » de la puissance cite la charge de l'ACSM

L'ACSM 2026 écrit pour la puissance « des charges modérées (30 à 70 % du 1RM), le plus vite possible en montée » (page « Resistance Training Guidelines Update 2026 »). Le texte disait « une charge légère » : il dit maintenant « une charge modérée (30 à 70 % de ton max), montée vite, descendue en contrôlant ». Aucune décision du coach ne change (le choix de l'exercice de puissance et sa phrase courte sont inchangés). Test : `tests/unit/v2-phrases-justes.test.js`.

## Delta du 16/12/2026 (nuit) — la « garde 0 » est retirée du code (nettoyage, aucun changement à l'écran)

Depuis la réserve unique du 14/12/2026 (`PRUDENCE.reserve`, 1 ou 2 partout, plancher compris), la garde des lignes (`x.gardeDeLigne`) ne vaut jamais 0 : relevé sur toutes les combinaisons de zone, de rôle, de réglage, de population protégée, de reprise longue et de barre (1, 2 ou `null`). Tout ce qui ne servait qu'à garde 0 est supprimé : `Moteur.aFondSurLaCible`, les bornes « à fond » (`appliquerBornesAFond`, `aFondASaLigne`), la parole cédée (`message.cede`), la phrase `garde0` de « effort suggéré », le paramètre `gardeAffichee` (la réaction au raté, la porte, `rateSousLaZone`), `rateGardeDeLaReaction`, `Plan.verifierMonotonieAFond` et les contrôles « à garde 0 » de I232. I232 et I243 sont retirés (REGISTRE). La règle de la suite « à fond » à garde 1 ou plus (une série à fond, la suivante vise une rep de moins, `a_fond_suite`) est inchangée. Tests : `v2-une-seule-garde`, `v2-capacite-tenue` ; les mutations `g0-*`, `b1-*` et `b2-*` de `mutations-lot-f.json` sont retirées avec le code qu'elles visaient.

## Delta du 16/12/2026 (nuit) — le calage du débutant continue aux séances suivantes (Q21)

Décision d'Aurélien (« Ok », 16/12/2026, après diagnostic). Cause : après la 1re séance, un débutant à 15 kg × 10 avec « 3 ou plus » en réserve recevait « 15 kg, vise 11 reps », puis 12, 13… jusqu'au haut + 6 : le test d'un cran était écarté par C6 (un cran de 17 % n'est pas tenable à 2,7 % par rep, MOTEUR §9.7 delta du 13/12/2026), et le signal de réserve (`effortVise`, « test ») n'avait plus d'effet. Règle : pour TOUT débutant (`prudence.unCran`), un signal de réserve « test » (réserve ≥ visée + 2, plafond de la grille « 3 ou + », I242) propose le test d'un cran MÊME quand C6 l'écarterait ; le test garde son plancher, son issue (retest d'un cran, étirement, carte des leviers) et son plafond de saut. « 2 » ou moins, pas de réponse, ou hors débutant : les reps d'abord, comme avant. UNE ligne dans `consigneDExercice` (variable `calageContinu`), aucun invariant ni numéro de plus. Le calage de la 1re séance ne change pas. Test : `tests/unit/v2-calage-continu-debutant.test.js`. La règle Q22 (débutant Force, un cran par séance réussie avec au moins 2 reps gardées) est une autre porte, non codée ici.
## Delta du 16/12/2026 (nuit) — la carte des leviers explique le tempo lent

Quand la carte des leviers (au plafond de la salle ou au gros cran) propose « Tempo lent : 3 s en descente », elle porte maintenant une ligne de détail : « Environ 3 s en descente. Une rep rapide ou lente donne le même gain de muscle : la lenteur sert à varier, pas à gagner plus. » (`Moteur.detailDuTempo`, posée par `planDeSeance` sur `carte.detail`, rédigée hors capture comme les leviers). Source : Schoenfeld sur la durée des répétitions, certitude moyenne (plan-attaque/convention/PASSE5-TEXTES-SURS.md, (c)) ; aucune promesse de gain. Décision d'Aurélien, 16/12/2026. Test : `v2-plafond-propose`.

## Delta du 17/12/2026 — le débutant en Force monte d'un cran à chaque séance réussie (Q22)

Décision d'Aurélien (16/12/2026, Q22 : B, contre la reco C d'un cran par semaine ; Rippetoe, Morgan / Helms) : en objectif Force, un débutant qui a fait toutes ses séries au haut de la zone et gardé AU MOINS 2 reps de réserve sur la dernière passe à la charge du cran suivant, sans le test d'une série. La fiche de spécialité porte le choix (`debutantParSeance`, Force seule) ; `Moteur.prudenceDeMontee({ debutant, objectif })` rend `parSeance` ; `Profil.prudenceDuProfil` lui donne l'objectif. Un seul cran (décision 142), sous le plafond de 10 %. Sans réserve notée, ou à « 1 » : le test habituel. Un échec à la charge montée : la même charge est répétée (le reste de la montée ne change pas). **Non codé** : le passage à un cran par semaine après ~3 mois (garde-fou proposé dans T02-DESACCORDS-TOUR-1.md, convention [K], écarté par Aurélien le 17/12) ; le recul de 5 % après deux échecs de suite est codé (voir le delta suivant). Test : `tests/unit/v2-debutant-force-par-seance.test.js`.
## Delta du 17/12/2026 — les décisions 107 et 168 (épaule et coude à ménager) sont caduques

La zone à ménager n'existe plus depuis le 11/12/2026 (décision d'Aurélien, PR Z) : aucun écran, aucun champ du profil, aucune lecture du moteur. Les décisions 107 (SEC-08, dips pour l'épaule, tractions et tirage vertical pour le coude) et 168 (le coude ménagé lit tous les dips) n'ont donc plus d'objet ; leurs deux puces de CLAUDE.md sont retirées. Aucun comportement ne change : le générateur n'est plus appelé avec une zone à ménager, et `p.menager_prudent` (« Me ménager », champ à part, I291) est une autre notion qui reste. Reste du code mort à retirer dans une PR à part : `CHARGE_ZONE`, `zonesDeLigne`, `zonesQueChargeLExercice`, `estMenagee` de `generateur.js`, le contrôle I304 de `construction.js` et leurs tests.

## Delta du 17/12/2026 — le recul après deux échecs de suite (Q22, suite)

Décision d'Aurélien (17/12/2026, carte « 5 %, au cran ») : un débutant en Force (`prudence.parSeance`) qui a manqué les reps du haut de la zone DEUX séances de suite à la MÊME charge recule d'environ 5 % (`RECUL_APRES_DEUX_ECHECS`, convention [K] ; Starting Strength : « training stall », 2e échec de suite ; aucune étude), arrondi au cran de sa salle le plus proche, d'au moins un cran ; la ligne repart aux reps du haut et la montée d'un cran par séance reprend. Un seul échec : la même charge. 20 kg : un cran ; 60 kg : un cran ; 120 kg : deux crans (115 kg). Le passage à un cran par semaine après ~3 mois n'est PAS codé (aucune source). Fait de la consigne : `fondement.reculApresDeuxEchecs { depuis, vers }` ; aucune phrase écrite. Test : `tests/unit/v2-debutant-force-recul.test.js`.
## Delta du 17/12/2026 — la série de plus en Mix (décisions 47, 56, 68 et 69)

Décisions adoptées les 26-27/11 (« toute zone 6-8 en Muscle », « tout exercice en Mix avec une charge »), restées sans code ; le code lisait encore « Mix = zone force, pas de série de plus ». **Désormais** : la série de plus (la carte, l'acceptation, la ligne en plus, I23) vaut aussi en Mix (6-8) pour l'objectif **Muscle seulement** (champ de fiche `serieDePlusEnMix`, UNE fonction `Moteur.sansSerieDePlus(zone, objectif)`). Lourd (3-5) n'en reçoit jamais ; Mix pour Force, Les deux, Forme, Calisthénie et un objectif inconnu reste comme avant (le « Passer à 3-5 reps » est leur marche, plus de séries aide peu la force). Mêmes gardes que partout : de la place sur le muscle (§14.6), jamais en sèche, en décharge ni pour un exercice sans charge, l'exercice en sourdine se tait. **Pour une personne en Muscle, la carte « Passer à 3-5 reps » n'est donc plus sa marche en Mix** : la série de plus vient à la place. La dégressive ne change pas (`estZoneForce`). Les bancs et tests de la carte vers Lourd (I282, I291) jouent désormais en objectif « Les deux » ; le lien « série de plus » reste couvert par `tests/unit/v2-serie-de-plus.test.js`. Aucun invariant nouveau ; I273 à I279 restent réservés au mauvais jour. Source : aucune ne fonde cette règle (convention maison, essai de 2019 sans différence entre 9, 18 et 27 séries).
## Delta du 17/12/2026 — chaque règle dit d'où elle vient (revue du 12/12, aucun comportement ne change)

Étiquettes posées à la suite de la revue de `audit-sortie/tout-revoir/nuit/` (statuts : **lue** = source lue et tenue ; **non rouverte** = source connue, pas relue ; **convention maison** = aucune source, un choix du produit). Un texte public ne cite une étude que s'il l'a lue.

| Décision | Étiquette | À retenir |
|---|---|---|
| 12 — pas de bilan de forme avant la séance | non rouverte | règle défendable ; la raison « à fond tout le temps » n'est pas appuyée (Refalo 2023 : pas d'avantage à l'échec) : elle ne s'écrit nulle part |
| 47 — zone 6-8 en Muscle | convention maison | aucune source ne fixe le 6-8 (un essai de 2019, n = 49, ne voit pas de différence entre 9, 18 et 27 séries) ; une seule table de zones, `ZONES` |
| 52 — « Passer à 3-5 » | non rouverte | c'est un défaut du coach, jamais une interdiction ; « jamais » veut dire « jamais proposé par défaut » (novice : 8-12 RM, ACSM 2009) |
| 57 et 93 — roumain et jambes tendues (plancher de réserve 1, pas 2) | convention maison | UNE seule règle ; aucune source (Refalo 2023 non rouverte, direction cohérente) |
| 68 et 69 — série de plus à toute ligne avec charge en Mix / 6-8 | convention maison | UNE seule règle ; proposée, jamais imposée ; aucune source ne la fonde |
| 103 — « Me ménager » | non rouverte | le saut à 10 % vient de l'ACSM 2009 et vaut pour tous ; le reste est une convention de prudence |
| 124 — « Me ménager » : réserve 2, ligne de test à 1 | convention maison | aucune source ; le texte public ne cite aucun chiffre |
| 134 — décharge : 60 % des séries | lue | l'arrêt complet fait perdre de la force (PubMed 38274324) ; le 60 % n'a pas d'appui propre : c'est un défaut, et la décharge prévue est un choix de la personne (carte du 15/12) |
| 141 — e1RM borné à 10 reps | non rouverte | Reynolds 2006 (meilleur à 5 reps ou moins) ; le « 4 % par rep » ne s'écrit dans aucun texte public |

## Delta du 17/12/2026 — une seule règle de barre en semaine allégée (T02 Q9 A)

Décision d'Aurélien du 16/12 (« une seule règle pour les barres »), confirmée le 17/12 après recherche. Jusqu'ici, la baisse de 10 % de la charge d'une barre principale ne valait que pour la décharge PLANIFIÉE ; la semaine allégée proposée par l'app (réactive) gardait la charge et retirait 2 reps (60 à 78 % de travail en moins sur un 3 × 5 ou un 3 × 3 lourd). **Désormais** : `Moteur.consigneAllegee` baisse la barre principale de 10 % (au cran, un cran au moins) dans les deux cas, reps de la semaine normale ; les autres exercices gardent leur charge et perdent 2 reps, jamais les deux. Le Pourquoi des reculs dit « Cette semaine, la barre est plus légère » dans les deux cas. Le −10 % est une convention maison : le consensus Delphi (Bell 2023) ne donne aucun pourcentage (baisse du volume : accord universel ; l'intensité peut rester ou baisser). Test : `tests/unit/v2-decharge-moins-10.test.js`. Le bouton « Décharger cette semaine » (Q8 A) suit, avec sa maquette.
## Delta du 17/12/2026 — le cran par séance du débutant Force n'a pas de plafond de 10 % (Q22, correction)

Le cran par séance (#991) n'était accepté que sous le plafond de saut de 10 %. Sur une barre à vide (20 kg) le plus petit pas, 2,5 kg, est +12,5 % : le débutant Force restait sans montée et les reps grimpaient (C6). Un cran n'est pas un saut : la condition est retirée (le plafond de 10 % garde les sauts de plus d'un cran, et la décision 142 « un cran à la fois » reste). Débutant Muscle inchangé : reps d'abord. Test : `tests/unit/v2-debutant-force-par-seance.test.js`.
## Delta du 17/12/2026 — le tronc commun du débutant à 3 séances (Q19)

Décision d'Aurélien (17/12, carte « Oui, ce tronc commun ») : le débutant refait les mêmes mouvements d'une séance à l'autre. À 3 séances (`GABARITS_DEBUTANT[3]`, `generateur.js`), quatre gros mouvements reviennent sur la MÊME machine : presse (A et C), développé couché (A et C), rowing (A et B), tirage vertical (B et C) ; le goblet prend la 2ᵉ place de jambes de C. Mécanisme : un 4ᵉ élément de la place (clé de tronc) ; la première place choisie fixe l'exercice, les suivantes le reprennent s'il est faisable et pas déjà dans la séance, sinon un choix ordinaire (jamais une séance vide). Ce n'est PAS une barre liée (`id`/`lie`, 193-2). Ni règle ni invariant nouveaux. 2, 4, 5 et 6 séances : inchangés, tableaux à valider avant d'y écrire un tronc (une première tentative d'exécution à la volée a déséquilibré la construction par cibles : I301). Test : `tests/unit/v2-debutant-tronc-commun.test.js`.

## Delta du 17/12/2026 — le tronc commun à 3 séances suit l'historique (Q19, racine)

Constat d'Aurélien (17/12) : à 3 séances la presse remplaçait le squat en A, et un débutant qui avait déjà squatté ne le retrouvait plus (contre 60-1 : un exercice déjà fait n'est jamais écarté). Racine : une place du gabarit était un exercice par défaut (la presse), pas un mouvement. Correction : la place « jambes » du tronc commun prend un motif `jambes_tronc` (presse d'abord, puis hack, belt, squat à la barre, bulgare), comme toute place du gabarit ; sans historique la presse, avec historique l'exercice fait passe en tête (clé de tri existante), en A et en C (même clé de tronc). Aucun mécanisme nouveau, `cousinsDe` n'est pas utilisé (les familles ne servent qu'à « Remplacer »). Test : `tests/unit/v2-debutant-tronc-commun.test.js`.

## Delta du 17/12/2026 — « Décharger cette semaine » (T02 Q8 A)

Décision d'Aurélien (17/12/2026, « Oui si ok avec la recherche », maquette validée le jour même) : la personne peut décider d'une décharge **en cours de route**, sans que le coach l'ait proposée et sans qu'on lui demande pourquoi.

- **Une seule semaine allégée.** Le geste n'ajoute aucune règle : il écrit le MÊME pari accepté de la marche `semaine_allegee` que la carte du coach (7 jours, `DUREE_ALLEGEE_JOURS`, du jour du geste à J+6), d'origine `manuelle` (`SOURCE_MANUELLE`), sans séance ni exercice déclencheur (`Moteur.fondementDeDechargeAMain`). Le plan, le compteur, les bilans et le bandeau le lisent par `periodeAllegee` : 60 % des séries, barres principales à −10 %, les autres exercices gardent leur charge et perdent 2 reps, aucune charge ne monte, jamais de série de référence prise dans cette semaine (I59, I60 inchangés). Aucun invariant de plus.
- **Où.** Accueil Séances : un lien discret « Décharger cette semaine » (jamais une carte) ; il ouvre une feuille qui dit ce que la semaine change (`Moteur.phraseDechargeAMain`, chiffres de la règle) avec « Garder ma semaine » et « Décharger cette semaine ». Posée, une ligne (`Moteur.bandeauAllegee`, la même phrase que dans la séance) et « Annuler ». Aucun geste pendant une séance ouverte, en « Juste un carnet », ni pendant une période allégée du coach ou une décharge planifiée (`Moteur.dechargeAMain` rend `null`).
- **Annuler sans effacer.** `predictions` ne se réécrit pas : « Annuler » écrit un pari d'annulation qui nomme le pari annulé (`fondement.annule`, `Moteur.fondementDAnnulation`) ; `Moteur.cartesDesParis`, par où passent tous les lecteurs, retire la période annulée. Une nouvelle décision le même jour compte (identifiants distincts).
- **Pas de pari jugé.** Sans compteur déclencheur, `observationSemaineAllegee` rend `null` : la décharge décidée à la main ne se juge jamais et n'entre dans aucun compte de paris tenus. Comme la carte du coach, elle compte pour la mémoire des 4 semaines (`fatigueAutorisee`) : le coach ne propose pas de baisse juste après.
- **Pas de cumul inversé.** Une décharge décidée peut tomber dans les 14 jours qui précèdent une décharge planifiée : celle-ci saute alors (`dechargePlanifiee`, règle existante). La personne décide ; le coach s'adapte.
- Tests : `tests/unit/v2-decharge-a-main.test.js`, `tests/unit/v2-decharge-a-main-rendu.test.js`.
## Delta du 17/12/2026 — « Passer en cycles » selon le niveau (Q13, B)

Un débutant ne reçoit pas la carte « Passer en cycles » (§9.22) : son programme est un 3 × 5 sans zone, il n'y a pas de bloc à enchaîner. `Generateur.carteCycles` reçoit `debutant` (`Profil.estDebutant`) et reste fausse tant qu'il est vrai. Quand le niveau le quitte, la même carte apparaît : les 21 jours et les 6 séances sont presque toujours déjà acquis, aucun mécanisme de plus. L'écran « Voir ce qui change » (`Profil.lignesDeCeQuiChange(de, vers, objectif)`) dit la même chose : la ligne « Programme » (« Une carte te propose de passer en cycles ») n'existe que pour les spécialités à cycles (`programme.cycles` de la fiche), jamais écrite pour un objectif précis. Test : `tests/unit/v2-carte-cycles.test.js`, `v2-niveau-entrainement.test.js`.

## Delta du 17/12/2026 — la marche de plus du débutant (carte « Changer un accessoire » ouverte au débutant)

*Décision d'Aurélien (13/12 et 17/12)* : la machine sert à capter le geste, puis le débutant passe aux haltères au bout d'un certain temps, qu'il stagne ou non. *Recherche (17/12)* : Schwanbeck 2020 (36 novices, 10 semaines) : machines seules, haltères seuls, ou machines puis haltères à 5 semaines donnent les mêmes gains ; Haugen 2023 (méta-analyse, 13 études) : muscle égal, force propre à chaque matériel ; aucune source lue ne donne un délai ni une charge de passage (les 8 semaines sont un réglage de l'app, dit comme tel). *Contradicteur* : la carte n'a pas de bénéfice démontré (gardée, car elle est facultative et réversible) ; installer des haltères lourds seul, couché, est le risque.

*Règle* : la MÊME carte du §9.22 ter, sans seconde règle. Pour un débutant, `Generateur.variationsDuBloc` (1) n'exige ni bloc ni 1re semaine : l'unité est une fenêtre de 28 jours (`Generateur.fenetreDuDebutant`, `VARIATION_DEBUTANT_JOURS`) sous laquelle la réponse se range comme sous un identifiant de bloc ; « Plus tard » ramène la carte à la fenêtre suivante ; (2) ne lit pas les « 6 semaines sans record » : 8 semaines de suite suffisent ; (3) ne propose qu'une MARCHE DE PLUS (`marcheDePlus` : poly-articulaire hors échelle de figures, variante au rang suivant de `ECHELLE_DU_MATERIEL`, jamais une poussée du pectoral aux haltères) ; (4) pose l'étiquette « UNE MARCHE DE PLUS », « Essayer » / « Plus tard », « La charge sera à retrouver » (le calage s'ouvre, aucune promesse). I146 amendé : plus d'interdit pour le débutant, mais I146 mord sur une variante qui n'est pas une marche de plus. **Pas fait** : le tirage vertical (ajouter les tractions assistées, un AJOUT), le silence après plusieurs « Plus tard ». Test : `tests/unit/v2-variation-bloc.test.js`.

## Delta du 17/12/2026 — le mauvais jour : le raté de peu (décision d'Aurélien, I273)

*Énoncé* : une séance où la charge de la consigne reçue est tenue, dans la zone mais à moins d'une rep de la visée (152,5 kg × 3 pour 152,5 kg × 4), puis finie plus léger (145 kg × 4, 4), ne déplace pas la charge de travail. Avant : son palier lu seul valait 145 kg, la séance suivante partait de 145 kg × 5 et remontait cran par cran (trois crans perdus pour une rep). Source du chiffre : l'e1RM de 152,5 × 3 est environ 3 % sous celui de 152,5 × 4, soit moins que l'écart d'un même test refait à quelques jours (4,2 % médian, Grgic et coll. 2020, test-retest du 1RM ; limite dite : ce n'est pas une séance de travail) ; les pratiques publiques sont partagées (StrongLifts, 5/3/1, GZCLP gardent la charge, Boostcamp la baisse dès un raté). Convention [K] : une rep (`RATE_DE_PEU_REPS`).

*Règle* (`Moteur.consignePour`, relecture `marquerLesRatesDePeu`, UNE fonction, aucun second calcul) : la séance candidate a un palier sous sa plus lourde série (toutes celles qui votent : palier, travail, exploration) ; la consigne qu'elle a REÇUE est rejouée sur l'histoire déjà relue ; si cette consigne est une progression ou un test ordinaires (`progression`, `test_propose`), que la zone est connue, qu'aucune série n'est au-dessus de la charge reçue ni sous le bas de la zone, et que la série à la charge reçue est à moins de `RATE_DE_PEU_REPS` de la visée, la séance compte pour ce qu'elle a TENU : son palier devient la charge reçue (les séries à cette charge deviennent celles du palier). Elle reste une séance entière de l'historique (volume, records, e1RM, rythme) ; seul son palier se relit. La consigne suivante porte `fondement.rateDePeu` (charge, reps, visée, date) ; le « Pourquoi ? » dit : « Le 16 déc., 152,5 kg × 3, sous ta visée, avec des séries plus légères. Une seule séance comme celle-là ne change pas ta charge de travail : je garde 152,5 kg. »

*Hors règle (rien ne change)* : débutant, population protégée, « Me ménager » / réglage Prudent ; reprise, jour sans, décharge, nouvelle zone, règle de bord ; un vrai raté (une série sous le bas de la zone) compte tout de suite ; une séance entièrement plus légère sans rien rater (ton choix) ; un zéro rep (I255, inchangé). **Une deuxième séance pareille à la même charge, juste après, CONFIRME la baisse** : elle n'est pas relue. Le compteur de stagnation ne compte ni ne juge une séance relue (un pari manqué d'une rep ne fait pas monter la stagnation). *Dette notée* : `faits.parisRatesALaSuite` (les « paris ratés à la suite », qui ouvrent la carte « un cran dessous ») lit encore le pari manqué de cette séance comme un raté ; avec un seul raté de peu il reste sous son seuil de 2, mais un second raté ordinaire juste après l'ouvre une séance plus tôt. À câbler (une liste de séances neutres que l'app alimente) si la mesure sur les vrais historiques le justifie. Aucune mesure sur les vrais historiques n'est faite ici : le rejeu est celui du 26/11/2026 (cas A), voir `tests/unit/v2-rate-de-peu.test.js`. **Invariant I273** : vérifié par le rejeu, sans fonction de plan.

*Portée de la relecture (coût)* : une séance relue ne change que la consigne de la SUIVANTE. `marquerLesRatesDePeu` ne remonte donc que de `RATES_DE_PEU_RELUS` (3) séances qui votent, la dernière et de quoi décider si la précédente la confirme ; le compteur, qui juge chaque séance passée, relit chacune au passage de SA consigne reçue, celle qu'il rejoue déjà (`relireUnRate`, la même fonction), sans second rejeu ; il ne relit donc que les séances qu'il juge. Les rejeux d'une consigne reçue lisent une liste déjà relue (`ratesFaits`). Une condition nécessaire, lue sans rejeu, écarte d'abord les séances dont la série la plus lourde n'ouvre pas la séance. Mesuré : la première version rejouait la consigne sur tout l'historique à chaque calcul (n² par exercice) et bloquait le banc de vitesse (627 séances) ; il repasse (`tests/banc/vitesse.js`). La relecture n'ayant plus d'effet sur les séances anciennes, l'habitude de reps d'un exercice ne bouge plus à cause d'un raté ancien.
### Complément du 17/12/2026 — le tirage vertical et le silence (décision déléguée par Aurélien : « tranche toi-même »)

- *Le tirage vertical* : du tirage à la poitrine (poulie ou machine), la marche de plus est la PREMIÈRE marche de l'échelle des tractions (`echelle_rang` 1 : la traction assistée, machine d'abord, sinon l'élastique), pas la traction. Même geste, le poids du corps en plus, une aide qui se règle ; les marches suivantes de l'échelle restent à `Generateur` (échelle de figures, déjà décidée). Une seule fonction, `marcheDePlus` : le matériel d'un cran au-dessus, OU la première marche d'une échelle quand l'exercice n'en est pas une (même `mouvement`) ; une marche plus haute d'une échelle n'est jamais « un cran de matériel ». Le texte de la carte dit « Tu règles l'aide, puis tu la baisses peu à peu » quand la marche est une assistance. Convention [K] : aucune étude ne compare les chemins ; les guides (Built With Science, Hevy, StrengthLog) donnent poulie → assisté → négatives → traction.
- *Le silence* : trois « Plus tard » sur le même exercice (`Generateur.VARIATION_REFUS_SILENCE`, le seuil de la mobilité) et la carte ne revient plus pour lui ; un « Essayer » n'est pas un refus ; les autres exercices restent proposés.

## Delta du 18/12/2026 — « C'est mon maximum » resserre les chauffes du programme du coach (Q40, M13 §7)

*Décision d'Aurélien (T02 Q40, 16/12)* : « 45 minutes, c'est mon maximum » ; les échauffements que l'app pose d'office comptent dans ce temps. *Avant* : un programme du coach posait 1 à 4 chauffes sur presque chaque exercice ; la déclaration n'était lue que par le raccourci du programme (les séries), jamais par les chauffes, et une séance annoncée 45 min durait 55 à 80 min.

*Règle* (UNE fonction, `Moteur.propositionDeChauffes`, branche `tempsMax` ; lecture unique de la déclaration : `Moteur.disaitSonMaximumDeTemps(profil.temps_reponse)`, passée par `entrees.tempsReponse`) : pour un exercice dont le coach choisit les chauffes (raison `programme`) seulement — la personne qui a posé ses lignes ne change pas — et déclarée « C'est mon maximum » :

| Situation | Chauffes d'office |
|---|---|
| 1er exercice du muscle, ≤ 8 reps visées | la montée complète (barre vide comprise), comme avant |
| 1er exercice du muscle, ≥ 9 reps visées | UNE marche (la 1re de la règle « peu de temps », sous 70 %) |
| plus loin dans la séance, ≤ 8 reps | la règle « peu de temps » (2 marches dès 100 kg à la barre, une seule ailleurs, jamais la barre vide) |
| plus loin, ≥ 9 reps | rien |
| poids du corps ou lest hors du 1er exercice du muscle | rien |

« + Chauffe » reste : la demande lit la même table que la proposition quand il y en a une (I185) et garde la montée complète là où la proposition se tait. Le « Pourquoi » dit « Ton temps est compté : une seule / deux chauffes. » (jamais « tu as peu de temps » : la personne a dit un maximum, pas un manque). Seuils : 8 / 9 reps = frontière de `COUPURES_DE_REPS` ; l'ensemble est une CONVENTION [K] (Iversen 2021 ne soutient pas le seuil 8, le plus large côté performance ; Enes 2025 : à ~10 reps en machine l'échauffement spécifique ne change pas la séance). Aucun invariant de plus. Test : `tests/unit/v2-chauffes-une-montee.test.js` (« Q40 »).

*Pas encore fait* : la durée affichée de l'aperçu ne compte toujours pas les chauffes posées (les lignes du gabarit sont écrites à 0 chauffe), et la phrase « tu avais dit 45 » en cas de dépassement. PR à part.

# ÉCRAN DE SAISIE — V1

> **Les ajouts depuis le 24/12/2026 sont dans [`deltas/`](deltas/)**, un fichier par sujet : `grep -l ECRAN-SAISIE-V1.md v2-atelier/specs/deltas/*.md`.

Spec de l'écran de séance de TrainHub v2. Consigne les décisions des sessions
des 7 et 8 septembre 2026. En cas de contradiction, `CADRAGE-V2.md` prime.

Statut : conception validée sur maquette, **implémentée** dans `v2/` et tenue à jour chantier par chantier ; les
sections disent ce que le code fait et quand (précisé le 22/10/2026, audit du 16/10, E19).

---

## 1. Architecture d'entrée

Bibliothèque de routines enregistrables, **plus** possibilité d'une séance vide
où l'on note exercice par exercice. On entre par où on veut.

**1.1** — Une routine stocke les exercices, l'ordre, le nombre de séries et les
reps visées. **Elle ne stocke pas les charges.** Une charge écrite dans une
routine est périmée dès qu'on progresse, et c'est précisément ce que le moteur
sait calculer.

**1.2** — Le différenciateur face à Hevy n'est pas la routine, c'est la gestion
de l'écart : remplacer, ajouter, sauter, réordonner en un geste, pas un menu
imbriqué.

**Mesure fondatrice** — prédire la séance entière échoue (1 à 42 % de séances
déjà vues à l'identique selon le profil), prédire l'exercice suivant marche
(41 à 67 % du premier coup). L'architecture suit cette asymétrie.

---

## 2. Le bloc comme unité

**2.1** — L'unité de l'écran est le **bloc**, pas l'exercice. Un exercice normal
est un bloc d'un seul. Un superset est un bloc de 2 à 6. Même objet, même carte,
même code. Pas de « mode superset », pas de conversion.

**2.2** — `groupe_superset` existe déjà en base. Rien à migrer.

**Mesure** — le superset n'est pas une pratique générale, c'est celle d'un seul compte
(près de la moitié de ses séries, contre moins de 1 % sur un autre). Taille des blocs sur ce compte :
2 exos 53,7 %, 3 exos 24,2 %, 4 exos 12,2 %, 5 exos 7,5 %, 6 exos 1,3 %. Chez les
autres, 90 à 96 % à deux exercices. **Le layout gère N exercices, pas des paires.**

### Affichage par tours

**2.3** — **Dans un superset**, les séries s'affichent entrelacées : A1, B1, C1,
A2, B2, C2. Le nom de l'exercice n'apparaît qu'une fois, dans une légende A/B/C en
tête de bloc — ce qui règle le problème de largeur sur téléphone.

> ⚠️ **Précisé le 11/09/2026 : l'entrelacement et les lettres ne valent QUE pour
> les supersets.** Un bloc d'un seul exercice numérote ses séries `1, 2, 3`, sans
> lettre — il n'y a rien à alterner. La première maquette avait étendu les lettres
> à tous les blocs ; c'était faux et illisible.

**2.4** — Les étiquettes A1/B1/C1 **ne sont jamais stockées**. Elles se
recalculent à l'affichage. La base ne contient que « cette série appartient à cet
exercice, qui appartient à ce bloc, à cette position ». Même mécanisme que la
dégressive et le rest-pause (lecture seule depuis le 21/11/2026 : le menu ne propose plus le geste, MOTEUR §9.33).

Conséquence : tous les cas de figure tombent d'eux-mêmes — séries inégales entre
exercices, tours incomplets, chauffe avant l'enchaînement. Il n'y a pas de grille
à remplir.

**2.5** — L'échauffement porte la lettre de son exercice et se place juste avant
la première série de travail de cet exercice. La chauffe de C se pose entre B1 et
C1. Les échauffements ne sont **jamais** surlignés.

> ⚠️ **Précisé le 13/09/2026 après essai sur device.** « Jamais surlignés » porte sur
> **l'éclairage du tour**, pas sur la validation. **Un échauffement validé passe au vert
> comme une série normale** : une chauffe faite doit se voir comme faite. La règle a été
> appliquée trop largement au chantier 27, sur les blocs simples comme sur les supersets.

> ⚠️ **CORRIGÉ le 13/09/2026 — dans un superset, les chauffes s'entrelacent aussi.**
>
> « Juste avant la première série de travail de son exercice » a été écrit en pensant à un
> exercice isolé, où cela veut dire « en tête ». Dans un superset, cette règle disperse les
> chauffes et produit, constaté sur device :
>
> ```
> A  A  A1  B  B  B1  C  C1  D1        ← ce que ça donne : faux
> ```
>
> Elle fait quitter une machine puis y revenir — exactement ce qu'un superset cherche à éviter.
>
> **Les chauffes forment leurs propres tours, comme le travail :**
>
> ```
> A  B  C  D          ← tour de chauffe 1, les quatre exercices
> A  B                ← tour de chauffe 2, ceux qui ont deux chauffes
> A1 B1 C1 D1         ← tour de travail 1
> A2 B2 C2 D2         ← tour de travail 2
> ```
>
> C'est le geste réel : un premier passage léger sur toutes les machines, puis un second plus
> lourd sur celles qui en ont besoin.
>
> Même mécanique que les tours de travail à séries inégales — un tour de chauffe ne contient
> que les exercices qui ont une chauffe à ce rang. Rien de nouveau à implémenter.
>
> **Les chauffes n'entrent pas dans le compteur de tours.** Le « 2/3 » compte les tours de
> travail : faire ses quatre chauffes ne met pas à « 1/3 ».
>
> **Hors superset, rien ne change** : la règle d'origine donne déjà le bon résultat.

**2.6** — L'éclairage porte sur le tour entier, pas sur une ligne isolée. Dans un
enchaînement, on ne valide pas A1 avant d'attaquer B1.

**2.7** — Le tour avance automatiquement quand toutes les séries de travail du
tour sont validées, dans n'importe quel ordre. Un tour incomplet (C n'a que deux
séries) n'attend pas un C3 inexistant. **Dévalider ne fait pas reculer le tour** —
asymétrie assumée.

**2.8** — Un tap sur le nom d'un exercice donne son historique et ses stats. C'est
ce qui compense le regroupement par exercice perdu à l'affichage.

---

## 3. Charge suggérée

**3.1** — **La charge suggérée n'est pas une colonne.** La consigne du moteur
s'écrit une seule fois, dans l'en-tête du bloc, **sous le nom de l'exercice**, en
jaune — la seule voix du moteur (§7 bis.4). Une consigne à deux charges tient sur
**deux lignes jaunes** : le palier (« 125 kg, vise 5 »), puis le test sur la
dernière série (« puis 130 kg en dernière série, vise 4 »). Une phrase grise
dessous dit d'où vient le test. À côté du nom : l'étiquette de zone (§3.8).
Tranché le 19/09/2026 avec la maquette v2 (`maquette-moteur-parle-v2.html`).

**3.2** — Les séries de rampe et d'échauffement ne reçoivent aucune suggestion.
Elles dépendent du jour, de la fatigue, du matériel disponible. Elles ne se
prédisent pas, et le §7.3 du moteur dit déjà qu'elles ne votent pas pour le
palier. Les suggérer serait inventer. *(Précisé le 22/10/2026, audit du 16/10, E19 : cela vaut pour les **charges
suggérées** sur une série d'échauffement que la personne a écrite. Depuis le chantier 49, le coach **propose** des
chauffes quand aucune n'est prévue, et les rampes ont leur règle : MOTEUR §9.15.1 et §9.15.2 ; une chauffe ajoutée par
l'utilisateur : §9.15.5. Depuis le 15/11/2026, leur charge de référence est la première charge saisie de la première ligne de travail, sinon la consigne : §9.15, §9.41 bis.)*

**Exception, la série test — 19/09/2026.** Quand le moteur propose ou garde un
test (MOTEUR §9.7), la dernière série reçoit la consigne du test dans le fantôme.
Le test fait partie de la consigne ; les chauffes, la rampe et les dégressives
gardent la dernière séance (§7 septendecies.3).

**La réaction série par série — 25/09/2026 (MOTEUR §9.14).** Maquette validée : `maquette-reaction-serie-v1.html`, variante A. **La proposition parle dans la grille**, sur une ligne jaune juste au-dessus de la série qu'elle concerne — l'œil est sur la ligne qu'on va remplir. La ligne proposée reçoit un filet jaune à gauche et son fantôme de charge en jaune : la charge basse. **Les reps n'y sont pas un fantôme validable** (tranché le 25/09/2026) : le champ montre la fourchette (« 3-5 ») comme indication, et la validation demande les reps tapées. Sinon, valider sans rien taper enregistrerait le bas de la zone : la montée « tiendrait » toujours, et le pari serait jugé exact d'office — ce qui fausserait la seule mesure qui dit si le coach vise juste. Un geste de plus, sur quelques séries par mois. La fourchette de reps et la seconde charge se lisent dans la phrase, pas dans les champs. Après une montée tenue, le fait s'écrit à la même place, en blanc ; un retour au palier, en gris. L'en-tête garde la consigne du jour, puis devient le constat en fin de bloc (48b-6b), qui dit la montée s'il y en a eu une. Refuser, c'est simplement saisir une charge inférieure à la charge proposée (MOTEUR §9.14) : la phrase disparaît et le coach se tait jusqu'à la fin du bloc. Rien en Entretenir.

**3.3** — Un exercice sans palier établi **le dit** (« pas assez de séances ») au
lieu d'afficher un chiffre inventé. Sans alarme.

**3.4** — La colonne « précédent » reste ligne par ligne. Elle est factuelle, et
c'est elle qui porte l'information de rampe : si la dernière fois c'était
100, 110, 120, 120, ça s'affiche en face de chaque ligne. Le moteur n'a rien à
prédire, l'historique le montre.

**Bénéfice de mise en page** — supprimer la colonne suggérée libère 54 px de
largeur, redistribués sur les champs kg et reps. Décisif à 380 px.

### 3 ter — Les quatre mesures, et pourquoi la grille ne peut pas être unique

⚠️ **Défaut trouvé le 11/09/2026, après vérification sur device.** Toute la grille avait été
dessinée pour `charge × reps`. **Le catalogue définit quatre mesures**, et 15 % de l'historique
n'entre pas dans la première.

| `exercises.mesure` | Exercices | Séries de travail | Ce qu'une série enregistre |
|---|---|---|---|
| `charge_reps` | 173 | 22 056 | charge et répétitions |
| `reps` | 45 | **2 300** | répétitions seules — pompes, tractions, dips |
| `temps` | 12 | **1 275** | une durée — planche, gainage |
| `distance_temps` | 7 | 501 | durée et distance — rando, course, natation, tapis |

**4 076 séries de travail ne s'enregistrent pas en charge × reps.** Une planche à
« 0 kg × 45 » est absurde, et c'est ce que la grille unique produisait.

**Les données sont propres** : chaque mesure ne remplit que ses colonnes. Les pompes n'ont
jamais de charge, le tapis roulant jamais de répétitions. Rien à nettoyer, seulement à
afficher.

#### 3 ter.1 Quatre gabarits, tous vérifiés à 360 px

| Mesure | Colonnes | Place restante |
|---|---|---|
| `charge_reps` | № · préc. · **kg** · reps · effort · ✓ | 79 px pour les kg |
| `reps` | № · préc. · **reps** · effort · ✓ | 128 px |
| `temps` | № · préc. · **durée** · ✓ | **173 px** — pas d'effort |
| `distance_temps` | № · préc. · **durée** · **distance** · ✓ | 82 px chacune |

Chaque gabarit est plus confortable que le précédent : une colonne de moins à chaque fois.

**Le type de mesure est rappelé sous le nom de l'exercice**, en petit. Sans ça, une ligne à
deux colonnes au milieu de lignes à trois désoriente.

*Précisé le 16/10/2026 (audit du 16/10, prompt 119)* — **un fil : une fonction d'affichage par mesure**
(`THModele.affichageDeMesure`, `formatMesure` : `charge_reps`, `reps`, `temps`, `distance_temps`, et `charge_distance`,
`charge_temps` que les colonnes d'une série peuvent porter). Hors de la grille, tout écran la lit : la colonne du
détail de séance et de l'historique d'un exercice dit « Durée », « Distance · durée » (dans l'ordre de la prose, précisé le 22/10/2026), « Reps » ou « Charge » selon la
mesure du bloc (« Mesure » pour un superset de mesures différentes) — jamais « Charge » au-dessus d'une durée (E8) ;
l'aperçu « En faire une routine » écrit une durée en durée (« 20 s », jamais « 0 min », E10) ; la médaille écrit
« 3,2 km » et « 1 min 30 », comme le journal (E9) ; « rep » s'accorde une fois (`repsTexte`). *23/10/2026, décision d'Aurélien (153)* : la médaille nomme aussi, dans l'ordre de la phrase, « Record d'allure sur 1 km ou plus : 7:00 /km. », « Record de D+ : 920 m. », « Record d'étages : 72. » et « Première fois : Muscle-Up. » (gris « Une habileté. » ou « Avant : Tractions, depuis le 5 févr. ») — MOTEUR §9.23. *Décidé le 21/10/2026 (audit 130 #10)* : une charge de 0 kg s'écrit « poids du corps × 12 » partout (journal, détail, médaille, récap), jamais « 0 kg × 12 ».

#### 3 ter.2 L'effort suit la mesure — RIR ou RPE

> **La colonne d'effort n'existe que là où il y a des répétitions** — `charge_reps` et
> `reps`. Sur `temps` et `distance_temps`, **aucune colonne, aucune question**.

**Pourquoi, et c'est une décision, pas un oubli.** La piste d'un RPE sur les exercices
chronométrés a été explorée et **écartée** : elle produisait deux notations différentes dans
la même colonne, sur deux lignes voisines de la même séance — `−1` sur un développé, `9` sur
une planche. Illisible.

Et transposer la question ne marchait pas davantage : sur un gainage on s'arrête souvent parce
qu'on a décidé de s'arrêter, pas parce qu'on ne tient plus. La proximité de l'échec y a moins
de sens qu'ailleurs.

> **On ne demande pas une donnée qu'on ne sait pas formuler correctement.** À rouvrir si
> l'usage montre que ça manque — avec une vraie question, pas une transposition.

**L'affichage suit ce que l'utilisateur saisit.** RPE saisi → RPE affiché. Ressenti saisi →
ressenti affiché. Si les deux coexistent, chacun dans sa forme. Aucune traduction, aucune
règle de plus : **on montre ce qui est stocké.**

**Conséquence sur le moteur :** il ne recevra jamais d'effort sur `temps` et
`distance_temps`. Sans gêne — la double progression sur une durée regarde les secondes, pas
la proximité de l'échec.

#### 3 ter.2 bis La saisie d'une durée — par décalage

**Le problème, mesuré sur les vraies séries :** l'unité utile varie d'un facteur mille selon
l'exercice.

| Exercice | Durées réelles |
|---|---|
| L-Sit Hold | 5 à 10 s |
| Planche | 10 s à 2 min |
| Escaliers | 30 s à 8 min |
| Pilates | 15 min à 1 h |
| **Escalade** | **1 h 30 à 2 h** |
| Randonnée | jusqu'à **6 h 35** |

Un champ unique en secondes ferait taper `7200` pour deux heures d'escalade et `10` pour un
L-sit. Un choix d'unité ferait basculer à chaque exercice.

> **Saisie par décalage, comme un pavé de chronométrage.** Les chiffres entrent par la droite
> et poussent les autres vers la gauche. `5` puis `0` → `00:50`. `2·0·0·0·0` → `02:00:00`.

**Aucune règle à deviner, aucune conversion, aucun choix d'unité.** Le même geste vaut pour
dix secondes et pour six heures, et rien ne peut se tromper d'échelle.

**Les heures ne s'affichent que si elles existent** : `00:50` pour une planche, `02:00:00`
pour une escalade. Cinq caractères inutiles sur un gainage de dix secondes, c'est cinq de
trop.

**La distance garde un champ simple avec son unité.** Elle n'a qu'une base de dix et une
seule unité utile : taper `8,76` en kilomètres est aussi rapide que `8760` en mètres, et plus
lisible. Le décalage n'apporte rien là où il n'y a pas trois groupes et une base de soixante.

Affichage : mètres sous 1 000, kilomètres au-delà — déjà en place depuis le chantier 12.

> ⚠️ **Anomalie relevée, non traitée :** le tapis roulant porte une distance maximale de
> **650 000 m**, soit 650 km. Saisie erronée, probablement des kilomètres tapés en mètres.
> À vérifier, sans urgence.
>
> Relevé au chantier 25 : **la distance n'a aucune borne** — ni pavé, ni compteur de chiffres,
> ni contrainte en base ; seul le négatif est rejeté. C'est par ce chemin qu'une valeur
> aberrante entre, et un plafond de durée seul ne le ferme pas.
>
> *Mis à jour le 05/11/2026 (243, décision d'Aurélien au tour de table) :* la distance a une borne, **`MAX_DISTANCE_M` = 300 000 m
> (300 km)**, posée à côté de `MAX_DUREE_S` dans `modele.js` et appliquée par la même table (`BORNES_DES_COLONNES`), donc par la
> saisie (`modifierSerie`) et par la réparation de la file (`bornerLigne`). Elle était de 400 km depuis le 21/10 (131). Au-dessous
> de la borne, une distance douteuse n'est pas l'affaire de cette borne : la saisie vérifiée (185) ne pose aujourd'hui **aucune**
> question sur une distance ou une durée (`faits.vraisemblanceDeLaSerie` ne lit que reps, charge, type) ; aucune seconde règle n'est écrite.

#### 3 ter.2 ter Tranché à l'implémentation — chantier 25

**Une seule borne, et c'est la valeur : 9:59:59.** Au-delà, le chiffre n'entre pas.
*Précisé le 16/10/2026 (audit du 16/10, E18)* : la même borne vaut pour la réparation d'une file bloquée
(`THSeance.bornerLigne`), qui bornait à 24 h — une seule constante, `THModele.MAX_DUREE_S`.

> **Le pavé ne doit jamais produire une durée qu'il ne sait pas reprendre.** Les groupes bruts
> accepteraient 99 minutes et 99 secondes : « 99999 » vaudrait 10 h 40 min 39 s, dont la forme
> canonique fait **six** chiffres. En rouvrant la série, le champ afficherait la bonne heure et
> refuserait ensuite tout nouveau chiffre. Invisible en CI, visible sur device à la réédition.

Un compteur de chiffres serait **redondant** — au-dessus de cinq chiffres, le premier groupe
vaut au moins dix heures, donc la borne de valeur a déjà refusé. Le banc de mutation l'a
prouvé : le remplacer par 99 ne faisait tomber aucun test. Un garde-fou qu'aucune mutation ne
tue est un garde-fou mort (leçon de `palier.js`).

**L'affichage est toujours une horloge valide**, à chaque frappe. Le tampon garde les chiffres
tapés ; la valeur vaut exactement ce qu'ils disent (`HH×3600 + MM×60 + SS`, sans troncature) ;
et l'écran la rend en horloge, donc minutes et secondes y sont sous 60 par construction.
Taper `6` puis `3` affiche `01:03` — 63 secondes, dites en horloge.

**Le tampon est un ÉTAT, il ne se déduit pas de la valeur.** « 6350 » et « 10350 » valent la
même durée mais ne se poursuivent pas pareil : `6·3·5·0·0` donne 6 h 35, alors que repartir de
la forme canonique donnerait 1 h 03 min 50. Le tampon vit donc dans le champ tant qu'on tape,
et se recompose depuis la valeur au rendu suivant — sans perte, la valeur étant exacte.

**La colonne « précédent » passe aussi en horloge.** Dire « 45 s » à trois millimètres d'un
champ qui dit « 00:45 » serait deux écritures du même chiffre sur la même ligne. La grille de
saisie est une horloge ; le journal — cartes, détail, résumés — reste en prose et garde
`formatDuree`. Les deux ne se rencontrent jamais.

**Il n'y a plus qu'une unité de durée.** Le `duree_min` du chantier 24 et son facteur 60 ont
disparu avec la règle « l'unité suit la mesure » qu'ils servaient.

#### 3 ter.3 Ce que ça change ailleurs

**La page d'exercice.** La table par nombre de répétitions n'a aucun sens pour une durée. Sur
`temps`, c'est une table **par nombre de séries** : la plus longue en une série, en deux, en
trois — la fatigue accumulée y joue le rôle des répétitions.

**Le moteur.** `distance_temps` est **hors périmètre** (`CADRAGE-V2` §2 ter) : l'app les
affiche, le moteur ne les lit pas — aucune suggestion. Sur `reps` et `temps`, la double
progression garde tout son sens : on ajoute des répétitions ou des secondes.

> ✅ **Vérifié au chantier 24, avant d'écrire l'affichage : ce n'est PAS un troisième
> défaut.** `palier.analyser` rend une **absence propre** sur les trois mesures sans charge —
> `palier: null`, `reps: null`, `meilleure: null`, `erreur: 'aucune-serie-de-travail'`, zéro
> série retenue. Pas un zéro traité comme une valeur, pas un plantage.
>
> La raison est dans le code et elle est délibérée : `utilisable()` écarte toute série sans
> charge **ni** reps, et le commentaire le dit déjà — « les exercices mesurés en durée ou en
> distance n'ont donc aucun palier, et c'est correct, ils n'en ont pas ».
>
> **Une nuance à retenir :** le code d'erreur est le MÊME que celui d'une séance qui n'aurait
> contenu que des échauffements. Le moteur ne distingue pas « cet exercice n'a pas de palier
> par nature » de « cette séance n'en avait pas ce jour-là ». L'affichage ne déduit donc jamais
> la mesure d'un code d'erreur : il la lit dans `exercises.mesure`.

#### 3 ter.4 Deux points ouverts venus du catalogue

**L'assistance compte à l'envers** — le poids soulage au lieu de charger. Elle casse le seuil
des 75 % du §4.1 du moteur, **signalé au chantier 17 et non corrigé**. 128 séries, 10
exercices.

**Le tonnage suspendu** : le catalogue dit qu'un exercice suspendu compte 100 % du poids de
corps daté. Or tractions, dips barres et muscle-up sont en `reps` — **sans charge saisie, mais
avec un tonnage réel**.

*Tranché le 22/10/2026 (audit du 16/10, E11) : **le tonnage du récap et des chiffres partagés reste « charge saisie ×
reps »**, sans le poids du corps. Le récap de groupe et la guilde sont partagés : le poids s'y recalculerait, alors que
l'app promet qu'il ne quitte jamais le téléphone (SOCIAL §1, « Jamais »). Hevy ne compte, lui aussi, que la charge
ajoutée. Le tonnage n'est pas un indicateur de progression. Rien ne change dans le code.*

**Une séance de gainage seul est classée « sortie »** *(trouvé au chantier 24 ; **tranché le 21/10/2026**, audit 130 #11, décision d'Aurélien : **une sortie, et le cardio du jeu, ce sont seulement les exercices de nature `cardio` du catalogue** — course, vélo, randonnée, sports, corde à sauter… ; les étirements et la mobilité, le gainage et les figures tenues restent des séances ordinaires, avec leurs exercices. Sans `nature` connue, l'ancienne règle s'applique. *Précisé le 22/10/2026 (133)* : la sortie se lit au jeu (minutes de cardio), au résumé d'une séance et dans « les autres activités » des faits ; **le générateur et les habitudes ne la lisent pas** — ils lisent `Semaine.porteDuVolume`, ce qui ne change rien pour eux (un étirement n'y est ni une isolation ni une série de musculation). Une séance d'étirements seuls se résume par ses exercices et sa durée, jamais « 0 série ».)*.
*Mise à jour du 04/11/2026 (243) : réglé au chantier 133. La sortie est la **nature `cardio`** du catalogue
(`estExerciceSortie`, `v2/js/modele.js`) ; l'ancienne règle (`charge = 'aucune'` **et** `mesure ∈ {temps, distance_temps}`)
ne s'applique plus que sans `nature` connue. Une séance de planches seules n'est donc plus une sortie. Pilates et
Escalade suivent leur `nature` dans le catalogue.*

**Une durée de zéro seconde disparaît de l'affichage** *(trouvé au chantier 25, non corrigé)*.
`formatMesure` et `resumerSeance` testent `if (serie.duree_s)` — un test de vérité, pas de
nullité. Une série à 0 s existe en base et devient muette au détail. Même famille que « 0 comme
null », à traiter d'un coup pour les quatre mesures.
*Corrigé le 05/11/2026 (243, `aValeur`) pour la durée ; la distance, le D+ et les étages gardent un test de vérité, sans effet puisque la base refuse 0.*

#### 3 ter.5 Les champs en plus, exercice par exercice — décidé le 21/10/2026 (prompt 131)

> **Au cas par cas, jamais un champ pour tout** (Aurélien, 21/10/2026). Un exercice reçoit un champ en plus seulement
> quand ce champ dit quelque chose de lui. Le catalogue le porte : `exercises.champs_series` (v2_101), une liste de
> colonnes de `sets` en plus de celles de la mesure. La mesure ne change pas : une Randonnée reste `distance_temps`.
> Maquette : `maquette-mesures-cardio-v1.html`.

| Exercice | Mesure | Champs en plus |
|---|---|---|
| Randonnée, Trail, Ski de Randonnée, VTT, Cyclisme | `distance_temps` | **D+** (`sets.denivele_m`, mètres) |
| Escaliers | `temps` | **étages** (`sets.etages`) |
| Vélo d'Appartement, Spinning, Rameur | `distance_temps` (passés de `temps` par v2_101) | — |
| Course à pied, Marche, Marche Nordique, Ski de Fond, Roller | `distance_temps` | — (avec du relief, on note Trail ou Randonnée) |

Aussi par v2_101 : Squat Sauté Lesté (Haltère) et Squat Cosaque (Kettlebell) en `charge_reps` / `absolue` ; Woodchop
(Médecine-Ball) en `absolue`. **Notés pour plus tard** : l'inclinaison du tapis, Pincé de Disques en charge × durée,
un record de D+ ou d'étages.
*Mise à jour du 05/11/2026 (243, source : chantier 153, `modele.js` ~2545 et ~2706) : le record de D+ et d'étages est fait au 153 — « Record de D+ : 920 m. », « Record d'étages : 72. » ; il ne reste « pour plus tard » que l'inclinaison du tapis et Pincé de Disques.*

**La saisie** (écrans 1 à 3) :
- **le D+** se tape sur sa propre ligne, sous la série (« Dénivelé + (facultatif) », en mètres) : une troisième
  colonne ne tient pas à 360 px à côté d'une durée en horloge ;
- **les étages** prennent la colonne de la distance : Escaliers = durée · étages ; les étages tels que la machine les
  affiche, jamais convertis en mètres ;
- **jamais obligatoires** ; jamais recopiés d'une séance à l'autre (pas de chiffre gris) ;
- **les bornes** (décidées le 21/10/2026) : la distance au plus 300 km (400 km jusqu’au 05/11/2026, 243), le D+ au plus 10 000 m, les étages au plus
  2 000 ; **jamais 0** — une durée, une distance, un D+ ou des étages à 0 ne se valident pas (un 0 s'affichait « — »,
  audit 130).

**Le chiffre gris en cardio** (décidé le 21/10/2026, audit 130 n°3). Sur `temps` et `distance_temps`, le chiffre gris
de la séance d'avant n'est validé que si **toutes** les cases de la série sont vides : « ✓ sans rien taper » = comme
la dernière fois. Dès qu'une case est tapée, une case vide reste vide (« durée ou distance ») — on n'écrit jamais la
distance de la randonnée d'avant sur celle du jour.

**L'affichage** : distance, puis durée, puis D+ ou étages (« 13,2 km · 3 h 25 · D+ 920 m », « 20 min · 72
étages »), par le formateur unique (§3 ter). Une valeur absente ne s'affiche jamais, ni à zéro. Les records ne
changent pas (la plus longue durée, la plus longue distance).
*Mise à jour du 05/11/2026 (243, source : 153) : « les records ne changent pas » est périmé pour le D+ et les étages, qui ont leur médaille depuis le 153 (voir ci-dessus). Une durée de 0 s est une valeur et s'écrit « 0 s » (243, `aValeur`).*

**Ce qui manque à tes séances** (écran 5). Une carte à l'accueil de Saisie, hors séance ouverte, tant qu'il reste
quelque chose à compléter :
- **ce qu'elle liste** : seulement ce qui est devenu possible à noter — les séries de travail des exercices qui ont
  un champ en plus dont la case est vide, et les séries de Vélo d'Appartement, Spinning et Rameur sans distance ; par
  exercice et par champ, de la plus récente à la plus ancienne (2 visibles, « Voir les N autres ») ;
- **« Enregistrer »** écrit ce qui est tapé, comme une correction de séance passée (la même file, les mêmes bornes) ;
- **« Je ne sais plus »** ferme un groupe (exercice et champ) pour de bon : `profiles.completer_refus` (v2_101,
  « slug:colonne ») ;
- **« Plus tard »** replie la carte jusqu'à la prochaine ouverture de l'app (en mémoire, rien en base) ;
- **en « Juste un carnet » aussi** : la carte ne parle pas du coach, elle complète le carnet ;
- la liste est un fait de `faits.js` (registre NOTIONS) ; la carte le lit.

**En fin de séance** (écran 6). La feuille « Terminer » (§7 septies.4) montre, une fois, la case d'**une donnée
facultative restée vide** sur une série validée de la séance : le D+, les étages, ou la distance quand la durée est
remplie. Une donnée obligatoire bloque déjà la série et n'arrive jamais ici. Laissée vide, elle rejoint la carte de
l'accueil ; rien d'autre ne la redemande.

**Le social** : le détail d'une séance d'ami et le direct du groupe montrent le D+ et les étages (`social_detail_seance`
et `groupe_direct` les rendent depuis v2_101), par le même formateur.

#### 3 ter.6 La colonne « Élastique » — décidée le 17/10/2026, précisée le 21/10/2026 (chantier B3, prompt 132)

Sur un exercice noté par son nom (MOTEUR §10 ter), la colonne de la charge devient **« ÉLASTIQUE »** : une case qui
ouvre la liste qui va avec l'exercice (grands élastiques ou mini-bandes), avec leur pastille et la coche sur le choisi
(maquette `maquette-elastiques-v2.html`, écran 3). En résistance, le gabarit `reps` reçoit cette colonne devant les
reps ; sur une aide, elle remplace « AIDE (KG) ».
- **La case est obligatoire** (§3 bis.3 bis) : une série notée par nom sans élastique passe au rouge, sauf si le coach
  en propose un (fantôme), qui est alors validé.
- **La colonne « préc. »** : « Noir × 12 ».
- **Un élastique retiré ou renommé** (écran 4) : la série d'avant garde son nom en « préc. » ; la case est vide
  (« choisir ») ; la consigne dit « Ton élastique Gris n'est plus dans Ma salle : je note sans proposer. ».
- **Le formateur unique** écrit « Noir × 12 » partout : journal, détail, page d'exercice, récap, fil, détail d'une
  séance d'ami (les RPC rendent `elastique` depuis v2_101), direct du groupe.
- **L'éditeur de routine** n'a pas de colonne d'élastique (comme il n'a pas de charge de départ).
- **L'import Hevy** ne change pas : il écrit l'aide en kg ; elle se rattache par le kg exact.

**Delta du 21/12/2026 — ajouter un élastique depuis la séance.** La feuille de choix finit par « **+ Ajouter un
élastique** » (tant que la liste a moins de dix noms). Elle ouvre la feuille d'ajout du §7 septies ter, « par son
poids » quand toute la liste est déclarée avec son kg, puis **revient à la liste** pour choisir (au premier usage,
liste vide, elle se ferme comme avant). **Le rang** : un nouvel élastique dont le kg est connu, dans une liste où tous
le sont, prend sa place du plus fort au plus léger (ici comme dans Ma salle) ; sinon il va en fin de liste et se range
à la main dans Ma salle.

### 3 bis — La grille de saisie, arrêtée le 11/09/2026

> ⚠️ **Ce qui suit décrit le gabarit `charge_reps`.** Les trois autres mesures ont leur propre
> grille — voir le §3 ter, qui prime.

**Six colonnes, vérifiées à 360 px** (et non 380, la largeur réelle de l'appareil) :

```
30px   62px        1fr          44px    40px     40px
 №    PRÉCÉDENT     KG          REPS   EFFORT     ✓
```

Colonnes fixes 216 px + gouttières 25 + marges 24 = 265. **Il reste 79 px pour les kilos**,
le pire cas étant `122,5`. Ça ne tient que parce que la suggestion n'est **pas** une colonne
(§3.1) — les 54 px libérés sont ceux-là.

**3 bis.1 — Le numéro porte le type de la série.** Un appui ouvre un menu court : travail,
échauffement, dégressive, à l'échec, supprimer. Le numéro change d'apparence —
`C`, `D`, `✕`. Les quatre valeurs de `sets.type_serie` sont couvertes **sans un champ de
plus**. Dans un superset, la chauffe de A s'appelle `Ac` et se place avant `A1` (§2.5).

**23/10/2026, décision d'Aurélien (152) — « À l'échec ».** Le quatrième choix du menu se lit « À l'échec », avec « Tes reps comptent, sans marge. À 0 rep : une tentative manquée. » (avant : « Tentative manquée »). L'étiquette de la ligne (séance, détail, historique) suit les reps : **« à l'échec »** (ambre, comme « à fond ») à 1 rep ou plus — la série est du travail, elle prend son numéro — **« manquée »** à 0 rep (badge `✕`). Le ressenti « 0 — à l'échec » reste. Aucun calcul à l'écran : le mot sort de `Modele.motDEchec`.

**3 bis.2 — La colonne EFFORT accepte deux formes.** Un RPE chiffré, ou un ressenti en
répétitions restantes affiché `−1`, `−2`, `−0`. **L'affichage suit ce qui a été saisi**, sans
traduction.
⚠️ **Elle n'existe que sur `charge_reps` et `reps`** — voir §3 ter.2.

> **Pourquoi pas le RPE seul :** le compte de référence l'a saisi sur **environ 1 % de ses séries en trois ans**.
> Une colonne permanente pour une case presque toujours vide gaspille un dixième de la
> largeur. « Il m'en restait une » se répond sans apprentissage, un 8,5 s'apprend.

`sets.rpe` et `sets.ressenti` sont **deux colonnes distinctes en base**, toutes deux prévues.
`sets_ressenti_ok` attend exactement `reste_3_plus`, `reste_2`, `reste_1`, `reste_0`.

La feuille pose la question en langage courant par défaut, avec une **bascule vers le RPE**
qui se retient. Le RPE est une **grille de huit boutons, jamais un curseur** : viser 8,5 sur
un curseur à 360 px avec les mains moites est perdu d'avance.

**3 bis.3 — Les valeurs fantômes.** Les champs non saisis affichent en gris ce que la routine
ou le moteur propose. On valide sans rien taper quand c'est juste.

**3 bis.3 bis — Pas de série chargée sans charge** (décision d'Aurélien, 15/10/2026, prompt 100).
« Au ✓ d'une série de travail : si une charge est tapée, elle est validée ; sinon, si le coach en propose une (fantôme), c'est elle qui est validée, comme aujourd'hui ; sinon (ni tapée ni proposée, par exemple « le cran au-dessus » sans chiffre), la série ne se valide pas : la case du poids s'entoure de rouge avec un léger tremblement, et le clavier s'ouvre sur elle. Les exercices sans charge (poids du corps non lesté, durée, distance) ne sont pas concernés. »

Précisions d'implémentation (prompt 100) : la règle vaut pour **tout type de série** (chauffe,
dégressive comprises) d'un exercice à charge ordinaire — une charge leur est attendue. Le lest
et l'aide en sont exemptés (vide = sans lest, sans aide), comme un exercice de mesure inconnue.
Le tremblement ne joue pas sous `prefers-reduced-motion: reduce` ; le rouge, si. La charge se
vérifie avant les reps de la ligne proposée. Il n'existe pas de « valider toutes ».

**Étendue à toutes les cases** (décision d'Aurélien, 15/10/2026, prompt 105) :
« Au ✓, toute case obligatoire de la série (charge, reps, durée, distance, selon la mesure de l'exercice) qui est vide et sans chiffre gris du coach devient rouge avec un léger tremblement, le clavier s'ouvre sur la première d'entre elles, et rien n'est validé. Si le coach propose un chiffre gris, c'est lui qui est validé, comme aujourd'hui. »

Précisions d'implémentation (prompt 105) : **une seule règle** pour toutes les cases
(`THSeance.casesManquantes`, qui remplace `chargeManquante`) ; les cases obligatoires sont
celles du gabarit de la mesure (`charge_reps` : charge et reps · `reps` : reps · `temps` :
durée · `distance_temps` : **la durée ou la distance** — décidé le 17/10/2026, codé au prompt 131 : une série de cardio se valide avec l'une des deux ; les deux vides, les deux passent au rouge ; les champs en plus du §3 ter.5, D+ et étages, ne sont jamais obligatoires). Toutes les cases manquantes passent au rouge
ensemble (`Rendu.demanderCases`) ; le clavier s'ouvre sur la première dans l'ordre de la
ligne — la charge avant les reps, la durée avant la distance. Une case perd son rouge à la
première frappe. Le lest et l'aide vides restent « sans lest / sans aide » (les reps, elles,
restent dues). Une mesure inconnue n'empêche rien *(tranché le 22/10/2026, audit du 16/10, E16 : un exercice absent
du catalogue local garde la grille ouverte, sans case obligatoire, et **sa mesure ne se déduit pas** des colonnes
déjà remplies — « un nom inconnu n'est jamais deviné », sa mesure non plus ; le chemin est étroit depuis le catalogue
complet du 125)*. Les reps de la ligne proposée et de la
ligne d'élan gardent le §3.2 (§9.14) : la fourchette du coach est dans la case, le curseur
s'y pose sans rouge.

**3 bis.4 — Le retour haptique.** Une vibration à la validation confirme « même avec les mains
moites ». **L'optimisation la moins chère qui soit : aucun pixel.**
⚠️ **Spécifié mais absent** — vérifié sur device le 11/09, aucune vibration à la validation.
**Diagnostic du chantier 23 :** l'appel était bien fait, mais sur **18 ms** — une durée où un
moteur à masse excentrée a seulement fini de démarrer. Porté à **35 ms** à la validation et
**120 ms** à l'échéance du repos, qui doit se sentir à travers une poche. L'API elle-même est
présente et appelée, vérifié au banc en navigateur réel.

**3 bis.7 — La ligne validée passe en vert.** La coche seule est trop discrète à bout de bras,
entre deux séries. **Toute la ligne** change de fond : on voit d'un coup d'œil où l'on en est,
sans lire.

**3 bis.8 — Le chronomètre de repos.** À l'échéance, **un son court et unique, accompagné
d'une vibration unique**. Pas de décompte qui presse, pas d'alarme au dépassement, rien qui se
répète — le §7 ter.3 tient : il informe, il ne commande pas.

**Deux commandes** : **−15 s / +15 s**, parce qu'une cible mal réglée est le cas courant, et
une **sourdine** qui se retient d'une séance à l'autre.

Arbitré au chantier 23 : le réglage vaut pour **le repos en cours**, jamais pour la routine —
corriger la routine depuis la salle serait une décision prise en trois secondes et gardée pour
toujours. Une cible à **zéro ne sonne jamais** : zéro veut dire « pas de cible », pas « tout de
suite ». Repousser la cible au-delà du temps écoulé **réarme** l'échéance — c'est une échéance
nouvelle, posée à la main, pas une répétition. Et la **sourdine coupe le son, pas la
vibration** : on met son téléphone en silencieux dans une salle, on ne renonce pas pour autant
à savoir que le repos est fini.

Le son est **synthétisé** (880 Hz, 200 ms, Web Audio) : pas de fichier binaire au dépôt, pas de
CDN, rien à précacher.

> ⚠️ **Et la barre de repos ne doit RIEN recouvrir — corrigé au chantier 25, voir §3 bis.9.**

**3 bis.5 — Glissement latéral pour supprimer une série.** Geste horizontal sur une ligne,
comme partout ailleurs. Il n'entre pas en conflit avec le défilement vertical.
⚠️ À tester tôt sur device : c'est la famille de geste qui a coûté trois chantiers.

> **Sur une série faite, le glissement se rattrape — audit du 16/10/2026 (E2), décision
> d'Aurélien du 16/10 (D10) : « toast Annuler au glissement ».** La ligne quitte l'écran et un
> toast « Série supprimée · Annuler » reste 5 s, au-dessus de la barre de repos (la réserve du bas
> le compte, §3 bis.9). **La suppression réelle attend la fin du délai** — ou le premier geste qui
> enregistre la séance : en base, une série supprimée emporte son observation et ses records
> (déclencheurs), et la remettre ensuite l'écrirait deux fois sans rendre ses records. « Annuler »
> remet donc la série entière, rien n'ayant quitté l'appareil : charge, reps, type, rang, effort,
> son pari observé, son record. Une série non faite part tout de suite, comme avant. « Supprimer »
> au menu du numéro (deux gestes, déjà délibérés) n'est pas changé.

**3 bis.6 — Pas d'indicateur de position.** Les cases cochées disent déjà où l'on en est.

**3 bis.9 — Rien d'interactif ne reste sous une barre fixe.** Constaté sur device au chantier
24 : la barre de repos recouvrait « + Série » et « Ajouter un exercice ». On ne pouvait plus
rien ajouter pendant un repos — c'est-à-dire pendant les deux minutes où l'on a justement le
temps de le faire.

> **Le chronomètre informe, il ne commande pas (§7 ter.3). Masquer une commande, c'est
> commander.**

Deux hauteurs étaient écrites en dur et toutes deux fausses : la réserve du bas valait 88 px
alors que la barre d'onglets fait **69 px plus l'encoche**, et la barre de repos se posait à
`bottom: 56px`, donc **par-dessus** les 13 px hauts des onglets qu'elle masquait (z-index 50
contre 10). Elle emportait aussi, entièrement, le seul message d'erreur de la séance.

**Les deux hauteurs sont MESURÉES** et exposées en `--h-onglets` et `--h-repos`. Une hauteur
mesurée suit tout : l'encoche, le repli des commandes à 360 px, une barre qu'on rendrait plus
haute demain. C'est la première mesure DOM de la v2 — assumée, pour ne pas remplacer une
constante fausse par une autre.

> ⚠️ **Le banc ne voit que la moitié du défaut** : `env(safe-area-inset-bottom)` vaut zéro
> dans un Chromium de bureau. La part qui dépend de l'encoche ne se constate que sur appareil,
> en PWA installée. Même schéma qu'au chantier 18 (`CLAUDE.md` §4 bis).

**3.5** — **La destination s'affiche, jamais le délai.** L'en-tête de bloc peut
annoncer la prochaine étape — « La prochaine fois : 130 kg sur deux séries,
vise 4 » — parce que ce chiffre est de l'arithmétique : charge testée ou charge
courante + cran (§9.7 et §10 du moteur), reps tirées de la zone et du test
(§9.1.2 et §9.7).

> **Interdit : « possible dans 3 séances ».** Un délai est une prédiction, et la
> prédiction a échoué douze fois au banc d'essai. Mesuré sur les cinq profils, un
> épisode sans nouveau record dure **5 séances en médiane mais 23 au neuvième
> décile** chez le profil assidu : l'incertitude est plus grande que la valeur
> annoncée. Un « 3 séances » démenti transforme une pause normale en promesse
> trahie, et contredit le principe « la cible est une intention, pas un
> engagement ».

*Exception, à l'essai (16/10/2026) : un objectif posé par la personne porte une date, pariée et vérifiée — MOTEUR §9.25.*

**3.6** — La proximité se dit en **travail restant**, pas en temps : « il te
manque une rep à 122,5 ». Vrai, vérifiable, et impossible à démentir par la
séance suivante.

**3.7** — **Préféré au précédent : le chemin parcouru plutôt que le chemin
restant.** « 122,5 kg : 4 reps il y a un mois, 6 aujourd'hui. » C'est la règle
centrale du cadrage appliquée à l'écran — descriptif oui, prescriptif jamais sur
l'historique. Et c'est ce qui rend un plateau lisible **sans jamais employer le
mot stagnation** : la personne voit qu'elle avance, ou qu'elle n'avance plus,
sans qu'un verdict soit prononcé.

**Mesures** — la charge bouge d'une série à l'autre bien plus souvent que prévu
(identique seulement 35,8 % du temps sur le compte B, 35,9 % sur le compte E). Et les
montées ne sont pas toutes de la rampe : sur le compte A et compte B, ~45 % des
montées arrivent après la 3ᵉ série, ce qui exclut l'échauffement non tagué. Les
deux mécanismes coexistent, en proportions différentes selon la personne.

**3.8** — **L'étiquette de zone — 19/09/2026.** À côté du nom de l'exercice, une
étiquette dit la zone de travail : « Lourd 3-5 », « Volume 10-12 »… (MOTEUR
§9.1.2). **Jamais jaune.** Deux états : un contour quand la zone est déduite des
séances, un fond plein avec un point quand c'est le choix de l'utilisateur.

- **Toucher l'étiquette** ouvre le menu des cinq zones, sans saisie libre. La
  zone déduite y porte sa raison (« D'après tes 8 dernières séances : 4 reps
  d'habitude »). Quand une zone est choisie, un bouton rend la main à la
  déduction.
- Le choix vaut **pour l'exercice, dans toutes les routines** ; il s'écrit dans
  `zones_exercice`. La consigne se recalcule aussitôt.
- L'étiquette est aussi visible sur la page d'exercice (§7 quater). L'éditeur de
  routine n'en parle pas.
- En Entretenir (« Juste un carnet » au profil, ou l'exercice), ni étiquette ni consigne, ni dégressive ni chauffes
  du coach ; au profil, ni bandeau de décharge, ni semaine allégée, ni badge ni carte de fin de bloc (MOTEUR I13,
  précisé le 07/10/2026).

**Précisé le 20/09/2026 (48b-6a).** Jusqu'à la correction (48b-7), l'étiquette s'affiche **sans réagir au toucher** : un geste qui ne fait rien serait une promesse. Elle ne paraît que si la consigne porte une zone — ni en silence du moteur, ni sous 3 reps d'habitude ; pendant un étirement, c'est la zone figée. Seul l'état « déduite », au contour, existe avant 48b-7.

**48b-7 — 20/09/2026.** L'étiquette **se touche**, dans la séance comme sur la page d'exercice, et ouvre le menu de la maquette : les cinq zones, celle en vigueur cochée ; la zone déduite et sa raison (« D'après tes 8 dernières séances : 10 reps d'habitude ») ; « Revenir à celle d'après tes séances » quand une zone est choisie ; « Fermer ». Une zone choisie passe l'étiquette au fond plein avec un point, et tient **jusqu'à ce qu'on la change**. Elle s'écrit d'abord sur l'appareil, puis part par la file d'attente : chaque choix **ajoute** une ligne à `zones_exercice` (identifiant créé sur l'appareil, pour qu'un renvoi ne la double pas ; date du choix) ; la plus récente fait foi, et une zone vide ramène à la déduction. La consigne, le fantôme et l'en-tête se recalculent aussitôt.

**3.9** — **Après la dernière série, le constat.** L'en-tête passe du jaune au
constat, et annonce la prochaine étape (§3.5) :

| Issue | L'en-tête dit |
|---|---|
| Test réussi dedans | « 130 kg : 3 reps le 15 sept., 4 aujourd'hui, dans ta zone. » + « La prochaine fois : 130 kg sur deux séries, vise 4, et 125 kg sur la première, vise 5. » |
| Test raté | « 130 × 2 : pas encore dans ta zone. » + « La prochaine fois : 125 kg, vise 5, puis 127,5 kg sur la dernière, vise 3. On reteste d'un seul cran. » |
| Test raté, cran impossible à réduire | « 32 × 8 : pas encore dans ta zone. » + « Ton cran ne peut pas être plus petit : ta zone s'étire. La prochaine fois : 28 kg, vise 13. On retestera 32 quand tu feras 16 à 28. » |

Aucun rouge, aucun « échec » : « pas encore ».

**Le constat, tel qu'il se construit — 20/09/2026 (48b-6b).** Il paraît **dès que toutes les séries de travail du bloc sont validées** — en superset, celles de tous ses exercices, chacun gardant son constat —, se défait si l'on en ajoute ou en dévalide une (la consigne revient), et **se recalcule à chaque changement d'une série validée** (corrigé le 20/09/2026 après la vérification sur appareil). Il se lit entre deux consignes : celle affichée pendant la séance, qui décrit la fois d'avant, et celle calculée juste après, dont la dernière séance est celle du jour — aucune règle du moteur n'est recalculée pour lui. Deux lignes, jamais en jaune (maquette, tableau « Le constat, état par état ») :

- **le verdict du jour** : le test entré dans la zone (« 130 kg : 3 reps le 15 sept., 4 aujourd'hui, dans ta zone. », ou « 127,5 kg : 3 aujourd'hui, au bas de ta zone. » la première fois à cette charge) ; pas encore (« 130 × 2 : pas encore dans ta zone. ») ; une rep gagnée (« 125 kg : 3, 3, 3 le 8 sept., puis 4, 4, 4 aujourd'hui. », seulement si le total de reps monte — en Franc, sur la meilleure série) ; rien de gagné (« Aujourd'hui : 125 kg × 4, 4, 4. », sans jugement depuis le 29/12/2026) ; la charge de test qui gagne des séries (« 4-4 à 130 : ta nouvelle charge tient sur 2 séries, dans ta zone. » — « au bas », « au haut de ta zone » ; en dessous : « 2-2 à 130 : sur 2 séries, pas encore dans ta zone. ») ou toutes (« 4-4-4 à 130 : ta nouvelle charge tient sur toutes tes séries. ») ; une reprise (« Reprise faite : 5-5-5 à 125. ») ; une première fois (« Premier repère : 8-8-8 à 40. ») ; une charge sous le palier (« Aujourd'hui : 8-8-8 à 115. ») ; aucune charge répétée (« Pas de palier aujourd'hui : rien de répété sur deux séries. », sans suite) ;
- **la suite** : « La prochaine fois : » et les lignes jaunes de la consigne d'après ; « Il te manque une rep pour tester 127,5. » quand des reps restent à gagner avant le test (Normal : jusqu'au niveau validé ; Franc : sur la meilleure série ; Prudent : la phrase générale) **et seulement si le moteur, rejouant la condition, propose bien le test — sinon rien (PR 5a, MOTEUR §9.48)** ; « La prochaine fois : une rep de plus, 65 kg × 9. » (ou « … tu restes à 157,5 kg × 4, la dernière sans marge. ») quand rien n'a été gagné — le verbe de la consigne suivante ; « Même cible » est supprimé (PR 5a) ; **quand la fois suivante peut tomber dans une décharge planifiée, une semaine de mesure acceptée ou un bloc qui change la zone, la suite devient la date seule — « Ta décharge commence le 16 nov., prévue par ton programme. », « Ta semaine de mesure commence le 23 nov. », « Ton bloc commence le 23 nov. » — et la phrase d'effort sa tête factuelle (PR 5b-1, MOTEUR §9.50, I169 ; l'écran lit `constat.suite` et `effortVise.phrase`, il ne calcule rien) ;** « … On reteste d'un seul cran. » ; et, pour l'étirement, « Ton cran ne peut pas être plus petit : ta zone s'étire. La prochaine fois : … On retestera 32 quand tu feras 16 à 28. »

Une convention, sans source propre (corrigé le 24/12/2026) : la méta-analyse de Weakley et collègues (2023) citée ici porte sur un retour donné PENDANT la série, après chaque rep (la vitesse de la barre, surtout) ; elle ne dit rien d'un constat lu après le bloc.

**Précisé le 20/09/2026 (48b-6b-2).** Quand la charge de test couvre plus de séries qu'à la séance d'avant, c'est l'étape de l'échelle qui réussit, pas un recul : au squat du compte A, 125 × 5 puis 130 × 4 et 130 × 4 donnaient « Pas encore : 4-4 à 130 », le nouveau palier étant comparé à l'ancien. Le verdict dit désormais que la nouvelle charge tient, et sur combien de séries.

**3.10** — **La feuille « Pourquoi ».** Toucher la consigne ouvre le calcul : la
dernière séance ligne par ligne, avec le rôle de chaque série (chauffe, au palier,
test) ; la zone et l'habitude qui l'a rangée ; le palier et son niveau validé ; le
sort du test ; la conclusion ; le réglage de rythme, avec renvoi au Profil ; et
« Tu veux faire autre chose ? Tape-le, ta saisie fait foi. »

> **Amendement 230 (02/11/2026, décision d'Aurélien).** Toucher la consigne (lignes jaunes, phrase grise) n'ouvre plus rien : seul le lien « Pourquoi ? », au bout de la phrase grise (ou seul quand il n'y a pas de phrase), ouvre la feuille. Un geste en salle sur l'exercice ouvrait la feuille par erreur.

**Précisé le 20/09/2026 (48b-6a).** La feuille a **sept lignes**, et la maquette donne le paragraphe de chaque état (tableau « La feuille « Pourquoi », état par état ») : la dernière séance, chauffes regroupées, chaque série avec son rôle (« au palier », « test, au bas de ta zone », « rampe, ne compte pas », « restée à 125 », « dégressive, ne compte pas », « série arrêtée, ne compte pas ») ; la zone et l'habitude — pendant un étirement, la zone figée et la date de son test ; le palier, son niveau validé et les reps de ses séries au palier ; le paragraphe de l'état ; « Donc » et les lignes jaunes ; le réglage, avec son renvoi au Profil ; « ta saisie fait foi ». « Touche l'étiquette pour la changer » attend 48b-7. En silence, la feuille dit seulement la dernière séance et pourquoi le moteur se tait. **Jamais de durée ni d'assiduité** : la date de la dernière séance suffit. Toucher la consigne — les lignes jaunes comme la phrase grise — ouvre la feuille ; c'est la feuille qui monte du bas, déjà utilisée ailleurs dans l'app.

**Précisé le 27/09/2026 (plan unique, C5).** La feuille **lit le plan de séance** (MOTEUR §9.13 bis) : « Donc » et ses lignes décrivent **les lignes de la séance en cours**, une par une — rôle, charge, visée, et pour une ligne du coach sa raison (« proposée après 125 kg × 8 ») ou pour une ligne revenue à la charge de travail la sienne (« on revient à 125 kg après 130 kg × 2 ») —, jamais le `n` de la consigne brute ; une ligne figée est décrite telle qu'elle a été validée. La dernière séance, la zone, le palier, l'état et le réglage restent ceux de la **consigne figée** de la séance. Les nouvelles lignes suivent `VOIX-DU-COACH-V1` (charge d'abord : « 130 kg × 4 ») ; les autres paragraphes gardent leur formulation jusqu'au chantier « réécrire les phrases ». **Invariant** : la feuille décrit exactement les lignes de la grille (même nombre, mêmes charges, mêmes visées, même ordre) — l'extension de I6 à la feuille.

**48b-7.** « Touche l'étiquette pour la changer » termine désormais la ligne de zone, dans tous ses états. Quand la zone est choisie : « Ta zone : Hypertrophie, de 8 à 10 reps, choisie par toi. D'après tes 8 dernières séances, ce serait Volume : tu fais 10 reps d'habitude. Touche l'étiquette pour la changer. » La phrase « ce serait » se tait quand la zone déduite est la même que la choisie, ou quand il n'y en a pas.

**3.10 ter — « Demander au coach » : l'assistant IA dans la feuille « Pourquoi » — 24/10/2026, décision d'Aurélien (160).**
Maquette : `maquette-demander-au-coach-v1.html` (elle fait foi pour les textes). **Seulement depuis la feuille « Pourquoi »**
(pas de chat libre ailleurs). L'IA **explique** la consigne du plan, elle ne la change jamais (CADRAGE §3.1 ter).
- **Le bouton** « Demander au coach » est en bas de la feuille, rien ne change au-dessus ; dessous : « 10 questions par jour »,
  puis « · il en reste N » (le nombre rendu par la fonction, gardé en mémoire pour le jour). **Sans réseau** : le bouton est
  éteint et la ligne dit « Demande le réseau ».
- **L'accord**, la première fois seulement : ce qui part (la question et la consigne de l'exercice, chez Anthropic, aux États-Unis),
  ce qui ne part pas (nom, pseudo, date ; une douleur), « La réponse explique la consigne ; elle ne la change jamais », et
  « Tes questions sont gardées 30 jours chez TrainBase, sans lien avec ton compte, pour améliorer les réponses. » « J'ai compris, continuer » écrit
  `profiles.assistant_accord_a` (par le chemin du profil) ; « Pas maintenant » ne fait rien.
- **La conversation** : trois questions toutes prêtes selon l'état de la ligne (un test, une garde, une reprise, `salle_max`…),
  ou la sienne (500 caractères) ; une réponse de trois phrases au plus, avec la mention « Rédigé par une IA à partir de la
  consigne du coach. ». Elle vit **en mémoire seulement** : rien en cache, rien en base côté app.
- **Le contexte** vient du plan et des faits (jamais calculé par l'écran) : la consigne de la ligne, la phrase du coach, la zone
  et ses bornes, l'état et son fondement, **les crans du matériel** (les charges de la salle autour du palier ; sinon les
  charges déjà faites), les trois dernières séances de l'exercice (« charge × reps », sans date), le réglage. **Jamais** : nom,
  pseudo, identifiant, date, poids du corps, notes libres.
- **Les garde-fous, sans IA.** Une **douleur ou une blessure** est reconnue **dans le téléphone** (la même liste que la fonction,
  prouvée identique par un test) et ne part pas : la bulle « Je ne réponds pas sur une douleur. Dis-le au coach avec « J'ai
  mal » : il adapte ta séance. » et le bouton « J'ai mal ». **Au bout des dix questions du jour**, rien ne part : « Tu as posé
  tes 10 questions d'aujourd'hui. Le compteur repart demain. » Un **nombre absent du contexte** dans la réponse : elle n'est pas
  montrée (« Je n'ai pas de réponse sûre : regarde la feuille Pourquoi. »), contrôle fait côté serveur.
- **Les questions et réponses** sont gardées 30 jours **sans lien avec le compte** (table `assistant_questions`, aucune colonne
  d'utilisateur) pour relire la qualité ; la purge est faite par la fonction.

**3.10 quater — « Demander au coach » : cinq correctifs de la relecture — 24/10/2026, décision d'Aurélien (166).**
- **Les chiffres sont gardés.** `sansDate` ne retire que de vraies dates : « le 13 sept. », « le 3 octobre 2026 », « 24/10 », ISO,
  noms de jours, « hier », « il y a N jours ». Le mois est nommé, jamais deviné : « séries de 5 reps », « pause de 3 min »,
  « charge de 12 kg », « marge de 2 reps » arrivent entiers au modèle.
- **Une douleur ne part jamais**, sous plus de formes : « mon genou tire », « ça pince dans l'épaule », « une gêne au coude »,
  « ça me lance », « ça coince », « ça me fait souffrir », « élancement »… Le motif exige **une partie du corps ou « ça »** :
  « tirage », « tirer la barre », « tire-bouchon », « je m'y prends mal » ne sont pas des douleurs. La liste est copiée dans la
  fonction (ce dossier n'est pas servi) ; un test prouve les listes de santé et de dates identiques.
- **Une question de santé ne s'écrit nulle part** : la fonction répond la phrase de renvoi sans aucune écriture (ni question, ni
  contexte, ni ligne) ; l'accord n'a pas à changer. Les autres questions gardées restent gardées 30 jours.
- **La fonction se garde seule** : le corps est borné (16 Ko) avant d'être lu ; la question et le contexte passent par le même
  filtre de dates que l'app, quel que soit le format ; une date qui reste fait un 400.
- **Pas de boucle d'accord** : si l'accord est posé en local mais pas encore en base (écriture en attente, 403 `accord`), la
  conversation reste et dit « Ton accord part dès que le réseau revient. » ; l'accord reste dans la file, rien n'est perdu.

**3.10 quinquies — « Parler au coach » : le chat qui ouvre la bonne feuille — 11/12/2026, décisions d'Aurélien (PR 1, maquette `maquette-parler-au-coach-v2`).**
Un écran plein écran, sans route, ouvert par le bouton « Parler au coach » sous « Le coach te dit » (Saisie, connecté seulement). **Aucune
duplication : que du câblage.** Le code : `v2/js/parler.js` (`THParler`, pur), `Assistant.comprendre` (le même envoi que « Pourquoi »), le mode
`comprendre` de la fonction `demander-coach` (`controle.js` : `sujetSensible`, `verifierListes`, `schemaComprendre`, `verifierComprehension`).
- **Le fil.** La personne écrit (500 caractères). 1) **Tri LOCAL** (`Parler.trier`, `sujetSensible` : la MÊME liste que « Pourquoi », copiée dans
  `assistant.js`, prouvée identique) : `sante` → « Je ne parle pas de santé avec l’IA : ça reste sur ton téléphone. Douleur forte, gonflement,
  engourdissement : vois un médecin ou un kiné. » + puce « Zones à ménager » ; `alimentation` → « Je ne parle pas d’alimentation. » (aucune puce,
  jamais de changement de phase depuis le chat) ; `corps` (une partie du corps sans mot de séance ni symptôme) → « Tu veux le travailler plus ou le
  ménager ? » + puces « Priorités » / « Zones à ménager ». Ces trois réponses ne quittent jamais le téléphone. 2) Sinon la phrase part à la fonction
  (mode `comprendre`, accord `profiles.coach_parler_accord_a`, quota 20 par jour, le même compteur que « Pourquoi »). 3) Le modèle rend UNE
  intention et UNE clé par un outil FORCÉ dont les `enum` sortent des listes envoyées ; la fonction puis l'app revérifient (`Parler.valider`).
  4) « J'ai compris : … » (lien « Ce n'est pas ça » : le fil retire la carte, rien d'autre) et UNE puce ambre qui ouvre la feuille EXISTANTE, pré-remplie.
- **Les intentions** (enum fermé) : `priorites` (clé ∈ exercices et muscles prioritaires), `duree` (clé ∈ `Profil.DUREES`), `seances` (jours 2 à 6,
  feuille « Séances par semaine »), `objectif` (clé ∈ `OBJECTIFS`), `materiel` (clé ∈ `MATERIELS`), `raides` (clé ∈ `ZONES_RAIDES`), `programme`
  (jours facultatifs : `ouvrirQuestionnaire({ refaire: true, jours })`), `ecarter` (clé ∈ exercices faits : la ligne « Écarter » des exercices écartés),
  `objectif_charge` (clé ∈ exercices faits, la feuille d'objectif ; la charge s'y tape, elle ne passe pas par l'IA depuis le 23/12/2026), `competence` (« Pas encore : je sais le
  noter, pas encore le construire. », aucune puce), `hors_liste` (« Je ne sais pas encore faire ça. » + puce vers le Profil ; une panne se dit
  autrement depuis le 23/12/2026 : deltas/2026-12-23-parler-panne-dite.md). Une clé hors de la liste de SON intention, un `jours` hors 2 à 6, un nombre de séances absent de la phrase (`nombresDe`) : `hors_liste`.
- **`pourquoi`** (11/12/2026, décision d'Aurélien, aucune duplication) : « pourquoi 82,5 kg au squat ? ». Clé ∈ exercices faits (la liste déjà construite
  pour `ecarter` et `objectif_charge`, `LISTES_DE_L_INTENTION.pourquoi = ['exercices_faits']`, copie prouvée identique). Le chat NE lance pas de séance et ne
  renvoie pas vers la séance : il AFFICHE ce que la feuille « Pourquoi » répondrait. **Source** : hors séance il n'y a pas de plan (`planDuSlug` exige une
  séance), donc la MÊME consigne que la page d'exercice, `consigneDeLExercice(slug)`, rédigée par `Moteur.pourquoiConsigne(consigne, Profil.rythmeDe(profil),
  null, { sansDonc: true })` (app.js `pourquoiHorsSeance`, inscrite à `AUTORISATIONS.pourquoiConsigne` : « Parler au coach : le Pourquoi hors séance »). La
  carte (`genre: 'pourquoi'`, `Rendu.rendreParler`) pose l'en-tête FIXE « Voilà ce que je te proposerais si tu t’entraînais maintenant. » puis les paragraphes
  par `rendreFeuillePourquoi` (dernière séance, zone, palier, état, réglage, fin) : aucune phrase composée à l'écran, aucune par l'IA. **Sans historique**
  (consigne absente ou coach muet, `etat === 'silence'`) : « Pas encore d’historique sur cet exercice. », sans carte. Le nombre dit (82,5) n'est ni
  transmis, ni lu, ni écrit. Aucune puce d'écriture, aucun « J'ai compris » ; une clé hors liste ou un exercice non fait : `Parler.repliSansIA()`.
- **Le pré-rempli est un BROUILLON.** Chaque feuille accepte un argument facultatif `pre` (aucun comportement changé sans lui) ; rien ne s'écrit avant
  « Valider » (« Écarter », « Poser l'objectif » pour les deux feuilles qui n'ont pas de « Valider ») ; la feuille dit, en phrase fixe, « Pré-rempli d’après ta phrase. ».
  Après l'écriture, on reste dans le chat (« C’est noté dans ton Profil. »).
- **Interdit.** L'IA n'écrit rien, ne calcule rien, ne choisit jamais hors liste, ne lit jamais la santé ni l'alimentation, ne change jamais la phase.
  Rien n'est gardé en base dans ce mode (ni phrase, ni intention ; le compte des `hors_liste` est noté pour plus tard). La conversation vit en mémoire
  et part avec le compte (`oublierLaMemoireDuCompte`). Sans réseau : le champ est éteint, « Demande le réseau ». Quota : le même compteur et le même texte que « Demander au coach » (delta du 23/12/2026, les défauts de la relecture).
- **L'accord**, la première fois : « Tes phrases partent chez un service d’IA (Anthropic) pour être comprises, sans ton nom ni ton compte. Rien n’est gardé.
  Je ne lis jamais ce qui touche à ta santé. » ; « J’ai compris, continuer » écrit `coach_parler_accord_a` par `poserProfil` (colonne FACULTATIVE tant que la
  migration n'est pas passée) ; « Pas maintenant » ne fait rien.
- **La liste sensible, élargie** (`sujetSensible`) : santé (opération, ligaments croisés, grossesse, maladies, médicaments, soignants, malade, fièvre, covid…),
  alimentation (kcal, calories, régime, jeûne, maigrir, manger, repas, protéines, compléments…), corps. « Pourquoi » reste aussi prudent ou plus
  (`estSante` = santé ou corps). Tests : `tests/unit/v2-parler-controle.test.js`, `tests/unit/v2-parler.test.js`, banc `saisie-avis` (`[PAC]`).

**3.11** — **La reprise.** Après une coupure (MOTEUR §9.9), l'en-tête dit « On
reprend à ton dernier palier, sans rep de plus » ou « On reprend un cran sous ton
dernier palier, 125 kg ». **Jamais la durée de l'absence** (CADRAGE §3.1 bis) : la
date de la dernière séance reste lisible dans la feuille « Pourquoi ».

**3.12** — **Le dictionnaire.** Les phrases du moteur sont arrêtées dans la maquette
`maquette-moteur-parle-v2.html`, qui remplace la v1 et reprend celles de ses phrases
qui tiennent toujours. Toute nouvelle phrase s'y ajoute avant d'entrer dans le code.

**3.12 bis (251, 05/11/2026) — la porte du cran.** Sous la série de travail qui ferme la porte, sur sa propre rangée (même classe `rate-reaction` et `role="status"` que la réaction, plus `rate-porte`) : la phrase du plan et UN bouton de 44 px, « Tenter 110 kg quand même » puis « Annuler ». L'écran lit `x.porteDuCran`, ne décide rien ; la ligne de test redescend ou revient selon le plan.

**Précisé le 19/09/2026 (48b-5b-1).** Le tableau « L'en-tête, état par état » de la maquette donne, pour chaque état que rend `consignePour`, ce que l'en-tête affiche en jaune et sa phrase grise, avec leurs variantes. Trois règles de rédaction : **une seule phrase grise** par en-tête ; **la ligne jaune qui porte le plus de séries vient d'abord** (« 130 kg sur les 2 dernières séries, vise 4 », puis « et 125 kg sur celle d'avant, vise 5 »), sauf quand une seule série porte la nouvelle charge (« 125 kg, vise 5 », puis « puis 130 kg en dernière série, vise 4 ») ; « On le retestera au haut de ta zone » **ne se dit que si le test raté valait un seul cran**. Les phrases se fabriquent à partir **du plan de séance** (MOTEUR §9.13 bis) : **l'en-tête décrit exactement les lignes de la grille** — leur nombre, leurs charges, leurs visées, dans l'ordre —, jamais le `n` de la consigne brute ; jamais en recalculant une règle du moteur (précisé le 26/09/2026 : la veille, l'en-tête décrivait quatre séries quand la grille en montrait trois).

**L'objectif du jour — décidé le 11/10/2026 (68A).** Quand l'en-tête a la forme habituelle avec **des lignes à la charge de travail puis des tests**, il se dit en deux phrases : « Aujourd'hui : 79 kg × 12. Si ça passe, 81,3 kg × 11, à la série que tu veux. » (deux tests : « Si ça passe, 81,3 kg × 11 sur 2 séries, celles que tu veux. »). *Pas de « une fois » (audit du 11/10) : l'élan garde la suite à la charge du test dès qu'il passe, la grille montrerait 81,3 plusieurs fois.*. La visée du test s'écrit **exactement comme la grille l'affiche** sur la ligne de test. Rien ne change au calcul : une série plus lourde que la charge de travail compte déjà comme exploration quelle que soit la série (MOTEUR §8), et l'élan (MOTEUR §9.14 bis) garde la suite à cette charge. Les autres formes (sans test, tests seuls, reprise, formes inhabituelles) gardent leurs phrases ; les segments, et donc I6, ne changent pas. La phrase grise ne change pas. Les phrases de MOTEUR §9.14 bis entrent dans le dictionnaire (`maquette-moteur-parle-v2.html`).

**Jamais de position absolue — décidé le 19/09/2026 (48b-5b-3).** Une rampe ou une chauffe peut précéder les séries que couvre la consigne : « la première », « ta 2ᵉ série » désigneraient la mauvaise ligne (au squat, « et 125 kg sur la première » tombait sur la rampe à 120). Les phrases parlent **depuis la fin** (« les 2 dernières séries », « celle d'avant », « les 3 d'avant ») ou **par la charge** (« la série restée à 125 », « ta série à 150 × 8 »).

---

## 4. Profil de travail déclaré

Origine : au jour zéro, un nouvel utilisateur n'a aucune donnée à lire.

**4.1** — Le **format d'une séance-exercice** continue de se déduire des reps
médianes (§8 du moteur). Inchangé.

**4.2** — Le **profil de travail** (force, hypertrophie, etc.) est **déclaré par
l'utilisateur à l'inscription**, au moment de la collecte des autres infos. La
question s'accompagne d'une ou deux lignes expliquant ce que ça implique en
charges, reps et séries — le vocabulaire seul trierait les gens selon ce qu'ils
ont lu, pas selon ce qu'ils font.

**4.3** — Il vit sur le **profil utilisateur**, jamais sur la séance. Règle
générale : ne jamais écrire une déclaration ni une déduction dans l'étage observé.

**4.4** — L'observation le remplace **exercice par exercice**, au seuil habituel
de 8 séances. En dessous, la déclaration sert d'amorce. Au-dessus, elle est
ignorée pour cet exercice.

**Précisé le 19/09/2026 (MOTEUR §8.5.2 et §9.1.1), pour la zone de reps : l'amorce est une porte.** Sous 8 séances, la déclaration autorise ou interdit une zone ; la zone elle-même se déduit de l'habitude dès la première séance avec un palier. Seul un exercice jamais fait n'a que la déclaration.

**4.5** — L'utilisateur peut changer son profil à tout moment. **Un changement
déclaré reprend la main sur l'observation antérieure à sa date.** La déclaration
porte une date ; le moteur ne lit plus que les séances postérieures pour juger du
format. L'ancien historique reste entier pour les paliers et les charges — aucune
donnée perdue — mais il ne vote plus sur « où cette personne veut travailler ».

Principe : le profil de départ est une amorce que l'observation remplace ; un
changement de profil est une **intention explicite**, et une intention datée bat
une observation antérieure à sa date.

**4.6** — Le profil ouvre ou ferme une porte, il ne module pas la suggestion. Il
interdit ou autorise au moteur de proposer une zone de reps sur un exercice sans
historique. Il ne prescrit pas un format.

*Précédent* — la fenêtre muette du référentiel appliquait déjà cette distinction
sous un autre nom : elle ne s'applique qu'aux exercices où la personne fait au
moins une série à 3 reps ou moins dans tout son historique.

---

## 5. Déviation

**5.1 — Décision d'architecture.** Le moteur **ne raisonne que sur l'historique
de l'exercice** et ignore ce qui a été sauté. Si l'on remplace le squat par la
presse à cuisses, la presse propose son propre palier, sans rien savoir du squat
sauté.

Trois raisons, par ordre de solidité :

- modéliser l'effet du squat sauté demanderait de mesurer un ordre d'exercices,
  or le `rang` importé n'est pas une chronologie — **la donnée n'existe pas** ;
- même si elle existait, l'effet est une fatigue résiduelle, que le référentiel
  classe en indécidable. On inventerait un coefficient ;
- la colonne « précédent » montre déjà ce qui s'est passé. Si l'on est plus frais,
  on met plus, et la suite s'adapte. **Le moteur n'a pas besoin de le prévoir, il
  a besoin de ne pas le contredire.**

Conséquence : la déviation est de **l'édition de liste**, pas du calcul. Le moteur
ne sait même pas qu'il y a eu déviation.

**5.2** — Les cinq gestes se réduisent :
- **Sauter** n'existe pas. Un exercice sans série validée n'est pas dans la séance
  enregistrée. Rien à construire.
- **Ajouter** est le bouton qui remplit une séance vide, réutilisé en cours de route.
- **Remplacer** est un ajouter suivi d'un sauter, en gardant la position. Un
  raccourci, pas une mécanique. Les chauffes que le coach avait posées se recalculent
  pour le remplaçant (`deltas/2026-12-23-chauffes-du-remplacant.md`).
- **Réordonner** est le seul à avoir une conséquence réelle : il change les tours.
- **Transformer une série** (dégressive, rest-pause) relève des modificateurs, pas
  de cet écran.

### 5 bis — Le menu de bloc est accessible EN SÉANCE

Corrigé le 11/09/2026. Le §5.3 faisait du mode Modifier le passage obligé pour tout geste de
déviation.

> **Remplacer un exercice arrive en pleine séance, quand la machine est prise.** Basculer en
> mode édition puis revenir, c'est trois gestes pour un.

Le **menu trois points du bloc** porte donc les gestes des §5.5 et §5.6 — remplacer, ajouter
après, déplacer, grouper en superset, supprimer le bloc — **sans quitter la saisie**. Plus
« voir la progression », qui réalise le §2.8.

**Le mode Modifier reste** pour ce qu'il fait mieux : le **réordonnancement multiple**, et la
vue d'ensemble repliée qui manque pendant qu'on s'entraîne.

### Mode édition

**5.3** — Un bouton **Modifier** replie tous les blocs sur leur légende A/B/C. Les
séries disparaissent, une ligne d'avancement remplace le palier.

> ⚠️ **Corrigé au §5 bis :** le mode Modifier n'est **plus le passage obligé**. Les
> gestes de déviation sont accessibles depuis le menu trois points du bloc, en
> pleine séance. Le mode Modifier sert au réordonnancement multiple et à la vue
> d'ensemble.

Raison : deux poignées de glissement simultanées à 380 px, l'une déplaçant six
lignes et l'autre une seule, se confondent au pouce. En repliant, la cible mesure
une ligne dans les deux cas.

Bénéfice secondaire, décisif : une séance repliée en cinq lignes est la vue
d'ensemble qui manque pendant qu'on s'entraîne. Un seul écran fait deux jobs.

**5.4** — Un tap sur une carte repliée l'ouvre et donne accès aux poignées et aux
menus de ses exercices. Le menu du bloc agit sur le bloc ; l'exercice se manipule
au niveau de l'exercice.

**5.5 — Menu du bloc** (trois points en haut à droite) : Grouper en superset,
Déplacer, Supprimer le bloc.

**5.6 — Menu d'un exercice** (dans un bloc ouvert) : Sortir du superset,
Remplacer, Supprimer. « Sortir » est masqué — pas grisé — sur un bloc d'un seul.

**5.7 — Grouper** est une opération sur une **paire**. Le menu passe en mode
sélection : les autres blocs s'allument et deviennent tapables, on tape celui à
joindre. Un tap de plus, aucune ambiguïté, et ça marche à n'importe quelle
distance dans la liste.

**5.7 bis — Le repos se prend en fin de tour** (11/12/2026, décision d'Aurélien). Grouper en séance retire le repos
des premiers exercices du nouveau superset : seul le **dernier** en garde un, le **plus long** des repos réglés du
groupe (rien n'est raccourci ; aucun réglé : rien n'est inventé, le conseil du plan vit déjà sur le dernier membre).
Les premiers passent à « jamais réglé » (pas « désactivé ») et n'arment donc aucun minuteur. Chacun garde son repos
d'avant dans le brouillon de la séance (`repos_avant_groupe`, jamais écrit) : **dégrouper le lui rend** (à deux, aux
deux). La séance seulement : la routine ne change qu'à la question de fin, sur « Oui », avec le groupement. Une routine
déjà en superset n'est pas touchée : un repos de tête réglé exprès (séries appariées des programmes de force) reste
respecté. Code : `Seance.grouperBlocs` / `degrouperExercice` ; tests : `tests/unit/v2-deviation.test.js`.

**5.8 — Dégrouper** agit sur **un exercice**, jamais sur le bloc entier. Sortir un
exercice le place dans son propre bloc, **juste après le bloc d'origine**. Il ne
remonte pas en fin de séance.

**5.9** — Un superset tombé à un seul exercice cesse d'être un superset. Rien de
spécial à faire : c'est un bloc d'un seul, il perd son trait. Ça règle au passage
l'anomalie des 13 blocs à un exercice repérée dans les données importées.

**5.10** — À la fusion, les exercices du second bloc prennent la suite de
l'alphabet du premier. Au dégroupage, chacun redevient A. Rien n'est stocké, tout
se recalcule (cf. 2.4).

**5.11** — Le menu et le geste font **exactement les mêmes choses**. Seule
exception légitime : **Supprimer**, qui n'a pas d'équivalent gestuel — un geste
destructeur ne doit pas être accessible au glissement.

**Non mesurable** — les routines Hevy n'ont jamais été importées, on n'a que les
séances faites. Tout ce chapitre est tranché au jugement, pas à la donnée.

---

## 6. Routine après une séance déviée

**6.1** — Après l'enregistrement d'une séance, on demande si l'on met à jour la
routine ou si on la garde telle quelle.

**6.2** — On ne demande **que si la séance a réellement dévié** : exercice
remplacé, ajouté, sauté, ordre changé, groupement modifié. Une séance conforme
n'ouvre aucune question. Sinon la question devient un bruit qu'on tape sans lire.

**6.3** — On ne propose de reporter que les **écarts de structure, jamais les
charges** (cf. 1.1). Et pas le nombre de séries fait ce jour-là : une séance
écourtée par manque de temps amputerait la routine pour toujours.

**6.4 — Delta du 16/11/2026 (MOTEUR §9.27 quater) : l'habitude, pas la séance.** La question de fin de séance
reste une séance à la fois et son interrupteur reste faux par défaut. Quand le MÊME geste se répète — un
exercice de la routine retiré à la main 3 fois sur les 4 dernières séances terminées de la routine, ou remplacé
par le même exercice 3 fois sur 4 —, c'est le coach qui le dit, dans « Ta semaine » (une carte « Le coach te
dit »), et propose de l'écrire dans la routine sur un geste, annulable. « J'ai peu de temps » et « Machine
prise » n'en font jamais partie (6.3 : une séance écourtée n'ampute pas la routine). Les séries d'un exercice
retiré peuvent être reportées sur un exercice du même muscle de la routine, jamais au-delà de 6 séries, à la même
charge (des copies de sa dernière série de travail) : ce n'est jamais une charge reportée.

---

## 7. Chronologie — `rang` et `validee_a`

**Problème posé** : `rang` voulait dire deux choses. Ordre d'affichage pour les
28 103 séries importées (Hevy a aplati les tours : les séries sont groupées par
exercice, seulement 18 à 37 % d'alternance réelle), vraie chronologie pour les
séances saisies dans l'app.

**7.1 — Résolu sans migration de structure.** `validee_a` est **NULL sur les
28 103 séries importées**, et se remplit **au moment où la série est validée** pour
toute séance saisie dans l'app. Les deux colonnes pour les deux sens existent déjà.

> ⚠️ **Corrigé le 10/09/2026.** Cette section disait que `validee_a` « vaut `now()`
> par défaut ». C'était vrai de la structure, et c'était un piège : la migration
> **`v2_039` a retiré le `DEFAULT now()`** précisément pour rendre impossible le
> défaut décrit au §7.4 ci-dessous. Avec un défaut, une ligne pré-créée au démarrage
> d'une séance recevait l'horodatage de la création. La base garantit désormais ce que
> seule une discipline de code garantissait. Référence : `SCHEMA-REEL.md`.

- **`rang`** = ordre d'affichage.
- **`validee_a`** = chronologie.

**7.2** — Pas de colonne `tour`. Un numéro de tour stocké serait une étiquette
déduite écrite en base — exactement ce qu'on s'interdit (cf. 2.4). `validee_a` est
un **fait** : l'heure à laquelle la coche a été tapée. Le tour s'en recalcule.

**7.3** — Pas de discrimination par `source` non plus : `validee_a is null` dit à
lui seul si la chronologie existe. Une série importée n'a pas de tours, on
l'affiche dans l'ordre de `rang`.

**7.4 — Contrainte d'implémentation, facile à rater.** `validee_a` doit se
remplir **à la validation, pas à l'insertion**. Si l'app pré-crée les lignes vides
d'une routine au démarrage de la séance, toutes porteront l'heure de démarrage et
la chronologie sera fausse. Passe tous les tests, ne se voit que sur device réel.

**7.5** — Dévalider puis revalider **réécrit** `validee_a`. Sinon la série garde
sa place d'origine dans les tours alors qu'elle a été refaite plus tard.

---

## 7 bis. Navigation par onglets et direction artistique — cadré le 10/09/2026

Deux chantiers d'interface distincts, souvent confondus. Ils ne se traitent ni au même
moment ni de la même façon.

### 7 bis.1 Les onglets sont structurels — à faire tôt

L'app n'a aujourd'hui qu'une surface. Dès qu'il y en aura trois ou quatre, une barre de
navigation devient nécessaire — et **elle conditionne la mise en page de tous les écrans**.
Posée après coup, elle oblige à reprendre chacun d'eux : hauteur utile réduite, zone
d'action en bas déjà occupée, marges à revoir.

> **La barre d'onglets se pose avant l'écran de saisie, pas après.**

Le routeur d'URL (chantiers 8 à 10) la rend simple à poser : chaque onglet est une vue
existante, avec son URL.

Découpage proposé, à valider : **Séances · Saisie · Statistiques · Profil**.

L'**entrée par exercice** — voir §7 bis.3 — trouve sa place dans Statistiques, ou comme
onglet à part entière si elle se révèle centrale à l'usage.

### 7 bis.2 La direction artistique — fondations d'abord, finition après

Elle compte : c'est une app ouverte trois à cinq fois par semaine. Mais elle se travaille
**sur des écrans qui existent**. La faire maintenant, puis ajouter la saisie et les
statistiques, reviendrait à la refaire deux fois.

**Exception — ce qui est coûteux à changer plus tard se décide maintenant :**

| À poser avec les onglets | À garder pour la fin |
|---|---|
| palette de couleurs | illustrations |
| échelle typographique | animations et transitions |
| échelle d'espacements | micro-interactions |
| rayons, épaisseurs, élévations | finition écran par écran |

Ces fondations se posent **en une fois**, avant les écrans, parce que chaque écran les
consomme. Le reste se pose **après**, parce qu'il les suppose.

**Contrainte connue : 360 px de large.** Les maquettes ont été faites à 380. C'est le point
de rupture des noms longs du catalogue (237 entrées, ambiguïtés réelles) — en cas de
conflit, noms sur deux lignes plutôt que troncature.

### 7 bis.3 Retrouver une séance ancienne — le calendrier n'est pas la réponse

Constaté à l'usage : l'historique fait **167 semaines**. Reculer semaine par semaine est
infaisable, et une vue mensuelle en grille ne fait que diviser le problème par quatre — 36
appuis pour remonter trois ans.

> **Le besoin n'est pas de se déplacer dans le temps, mais de retrouver quelque chose.**
> Personne ne cherche « la semaine du 12 août 2024 ». On cherche « mon meilleur couché »,
> « à quoi ressemblait mon bloc de force », « quand j'ai arrêté le soulevé ».

Trois réponses, par ordre de valeur :

1. **L'entrée par exercice.** Choisir un exercice, voir toutes ses séances de la plus
   récente à la plus ancienne, avec les charges. Trois ans en un défilement. **C'est aussi
   la maille du moteur** — palier, format, progression, stagnation raisonnent tous par
   couple (exercice, format). Cette vue prépare directement le terrain du coaching.
2. **La recherche par titre.** Les séances en ont — « Pecs - Dos », « Alpes du
   Liechtenstein ». Un mot suffit à retrouver le bon endroit, quelle que soit l'ancienneté.
3. **Le saut direct** à un mois et une année, pour le cas rare où la date est connue.

**La vue mensuelle garde un sens, mais pas celui-là : elle montre le rythme, pas le
chemin.** Un point par jour travaillé, lisible d'un coup d'œil.

> ⚠️ Si elle est faite, elle ne dit **rien** des trous : pas de couleur d'alerte, pas de
> série de jours rouges, pas de compteur de régularité. `CADRAGE-V2.md` §3.1 bis — le
> système ne commente jamais l'assiduité. Un point, ou rien.

### 7 bis.4 Jetons de design — « la forge », validés le 06/10/2026

Remplace les jetons du 11/09/2026 (graphite et jaune). Direction artistique choisie par Aurélien le 06/10/2026 (piste A
« la forge », `maquette-da-forge-v1.html`), appliquée **en habillage seul** (#372) : aucune donnée retirée, aucun texte
changé, même visibilité — garanti par le banc du texte visible (`tests/banc/texte-visible.js`), que toute passe
d'habillage future doit passer. **Les valeurs ci-dessous font foi** ; les noms des variables restent ceux du code (la
table « ancien nom → valeur » est dans la PR #372).

| Rôle | Valeur | Usage |
|---|---|---|
| fond | `#0f1114` | fond d'écran, anthracite, pas noir |
| surface | `#181b20` | cartes posées sur le fond |
| surface 2 | `#21252c` | cases, champs, étiquettes |
| trait | `#2c3139` | séparations |
| texte / gris / 3ᵉ niveau | `#eceef2` / `#9aa1ac` / `#888e98` | **trois niveaux, pas plus** ; chacun ≥ 4,5:1 sur la surface |
| **ambre** | `#f2b84b` (sombre `#b97a14`, texte dessus `#1a1305`) | **la voix du coach** et l'action principale — voir la règle |
| **or** | `#ffd46b` (fond `#2e2410`, trait `#6b5420`) | **les records et les médailles**, rien d'autre |
| rareté 1 à 4 | `#8b929c` · `#4f9be8` · `#a26ee8` · `#f2c14b` | le jeu seulement (badges), plus tard |
| `--reussi` / `--manque` | `#5FA97A` / `#CD7167` | **sens uniquement**, jamais décoratif ; `--manque` sert aux actions destructives (« Abandonner et tout effacer »), **jamais à juger une performance** (« pas encore », jamais de rouge sur un chiffre) |

**25/10/2026, décision d'Aurélien (170, refonte graphique lot 1, direction « Vivant »)** : les valeurs du tableau ci-dessus sont remplacées, mêmes rôles — fond `#0A0C10` · surface `#171C25` · surface 2 `#222A37` · trait `#2B3442` · texte `#F2F4F7` / `#A9B3C1` / `#8C97A6` · ambre `#FFB938` (sombre `#C2790F`, texte dessus `#1A1200`) · `--reussi` `#4ADE80` · `--manque` `#FF7B72` · `--chauffe` `#6F9ADB` ; jetons nouveaux `--donnees` `#6AA8FF`, `--record` `#B79CFF`, `--reflet` (filet haut des cartes). La source des valeurs est `v2/styles.css` ; `tests/unit/v2-contrastes.test.js` tient les 4,5:1.

Thème clair : aucun aujourd'hui ; s'il vient, ses valeurs sont celles de `PROMPT-CC-56-1` (mêmes rôles).

**Espacements** : échelle de 4 — 4, 8, 12, 16, 24, 32.
**Rayons** : cartes 14 px, cases 8 px, boutons 10 px, étiquettes de zone 6 px.
**Type** : **Barlow Condensed** (600, 700, 800) pour les chiffres, les titres d'écran, les noms d'exercice et les
boutons principaux (capitales, espacement 0,04 à 0,06 em) ; **Barlow** (400 à 700) pour tout le texte courant, dont la
voix du coach. **Hébergées dans `v2/fonts/`** (woff2, licence SIL OFL jointe) et **mises en cache par le service
worker** : aucun CDN, l'app marche hors ligne. `font-display: swap`, repli système. Chiffres toujours en
`font-variant-numeric: tabular-nums`. Une police condensée paraît plus petite à taille égale : un chiffre de la grille
de séance fait au moins 2 px de plus qu'avant (kilos et reps 17 px).

> **Règle de l'ambre — la plus importante.** L'ambre est **la voix du coach** : l'onglet actif, la suggestion du coach,
> l'étiquette de zone, et **l'action principale d'un écran** (un seul bouton plein visible à la fois ; « Ajouter » des chauffes est un texte, sans fond, depuis le 26/12/2026 ; quand une action se
> répète, comme « Démarrer » sur chaque routine, l'ambre passe sur le texte, pas sur le fond). **L'or est réservé aux
> records.** Si l'ambre est partout, plus rien ne ressort le jour où le coach dit « 122,5 kg, vise 6 ».

**Formes réservées** : l'**hexagone** au jeu (niveau, badges) ; le **disque or** à la médaille de record ; le
**losange** à la puce de la voix du coach, quand une ligne du coach en porte une (aucune aujourd'hui).

**Ce qui est proscrit** : cartes arrondies identiques partout avec la même ombre · dégradés **hors de la médaille et
des boutons principaux** · animations à l'apparition de chaque élément · flèches dans les boutons · une couleur sans
rôle. Les capitales espacées sont réservées aux boutons principaux, aux titres de section, aux libellés de champ et aux en-têtes de colonnes (« TITRE », « SUPERSET », « PRÉC. »), et à la barre d'onglets.

### 7 bis.5 Résumé de séance — la carte dit ce qu'on a fait

La carte affichait « 6 exercices, 19 séries » : un comptage, pas un contenu.

> **Chaque carte de séance affiche les trois premiers exercices, dans l'ordre de la séance,
> avec leur MEILLEURE SÉRIE.** (« et N autres exercices » est retiré le 26/12/2026 : le compte est sur la ligne du dessus.)

> ⚠️ **Corrigé le 11/09/2026 après vérification sur device.** Cette section disait « leur
> palier et le meilleur compte de reps atteint à ce palier ». **C'était une mauvaise
> traduction de la demande** — Aurélien parlait de la meilleure série depuis le début.
>
> Deux cas mesurés en base qui l'ont révélé :
>
> | Séance | Séries de travail | Palier affiché | Attendu |
> |---|---|---|---|
> | Hack Squat, 24/08 | 122,6×10 · 122,6×10 · 122,6×10 · **127,6×10** | 122,6 × 10 | **127,6 × 10** |
> | Développé Couché Haltère, 29/08 | 84×10 · 84×10 · 84×10 · **88×8** | 84 × 10 | **88 × 8** |
>
> Le palier était **juste** dans les deux cas : c'est la charge tenue sur la majorité des
> séries, et c'est la grandeur du moteur. **Elle ne change pas.** Mais ce n'est pas ce qu'on
> veut lire dans un journal : une dernière série plus lourde à reps pleines est une
> performance, pas une exploration.

**Définition retenue de « meilleure série » :** la **charge la plus lourde tenue sur au moins
la moitié des reps de la série la plus longue**.

Elle retient 127,6 × 10 et 88 × 8. Elle écarte une exploration à 140 × 1 quand les séries de
travail sont à 10 reps. Elle ne dépend d'aucune formule et se calcule sur les seules séries de
travail retenues par le §7 du moteur.

> **Le palier et la meilleure série sont deux grandeurs distinctes, et les deux sont vraies.**
> Le palier sert au moteur — il décide de la suite. La meilleure série sert au journal — elle
> dit ce qui a été fait. Ne pas en faire une seule.

> ⚠️ **Un paragraphe de l'ancienne définition subsistait ici — retiré le 11/09/2026.** Il
> disait « meilleure série = palier × meilleures reps au palier », ce que les deux alinéas
> ci-dessus corrigent précisément. Laissé en place, il aurait fait revenir le défaut à la
> prochaine lecture.
>
> **Retiré de nouveau le 12/09, puis aux chantiers 23, 24 et 25 — CINQ fois, et rétabli
> chaque fois depuis le dépôt** (`CADRAGE-V2.md` §2 sexies). Le paragraphe est plus tenace que
> la correction. `v2/js/palier.js` (`meilleureSerie`) implémente la définition ci-dessus depuis
> le chantier 18 — la charge la plus lourde tenue sur au moins la moitié des reps de la série
> la plus longue.

**Trois, pas plus** : les séances font 8,1 exercices en moyenne. **L'ordre porte
l'intention** — le mouvement principal vient en premier. Le premier exercice est en texte
clair, les deux suivants en gris : un seul pivot par carte.

Charges **alignées à droite en chiffres tabulaires**, pour que les colonnes se superposent
d'une séance à l'autre.

**Point de rupture connu à 360 px** : les noms longs du catalogue (« Curl Poignets Paumes
vers le Haut Assis ») se tronquent. Acceptable en l'état. L'alternative — un nom court par
exercice — coûte une colonne en base et 237 saisies ; à n'envisager que si l'usage le
réclame.

### 7 bis.6 Pas de barres de progression pour le volume

Le bilan par muscle est un **relevé pointillé**, pas une série de barres.

> Une barre suggère une jauge à remplir, donc un objectif. **Il n'y en a pas.** Quelqu'un
> qui voit sa barre de mollets à 20 % conclut qu'il devrait la remplir — c'est exactement ce
> que `REGLE-VOLUME-V2.md` interdit de laisser croire : rien ne peut être signalé sur une
> semaine isolée.

Le relevé dit la même chose sans suggérer de seuil.

### 7 bis.7 Réserve — tout ceci est jugé sur écran de bureau

**Aucune de ces décisions n'a été vue à bout de bras dans une salle mal éclairée.** La
lisibilité du gris sur graphite, la taille des chiffres, la troncature des noms : tout se
tranche là-bas.

C'est la même règle que pour les tests (`CADRAGE-V2.md` §2 quater) : l'écran de
développement est plus clément que l'appareil réel. Ces fondations sont **assez solides pour
être implémentées et corrigées ensuite** — ce qui est l'état attendu de fondations visuelles,
faites pour être ajustées quand les écrans arrivent.

### 7 bis.9 Répartition Séances / Progression — arbitré le 11/09/2026

L'onglet Séances faisait **deux métiers** : un journal (qu'ai-je fait) et une analyse
(comment se répartit mon volume). Le relevé par muscle occupait ~250 px avant la première
séance ; sur une semaine à six séances, une seule était visible sans défiler.

> **Séances répond à « qu'est-ce que j'ai fait ». Progression répond à « comment ça se
> répartit ».** Ces deux questions ne se posent pas au même moment : l'une en salle ou le
> soir, l'autre le dimanche.

**Dans Séances — une ligne de rappel, deux lignes de haut.** Les six zones en trois colonnes
sur deux rangs, avec un chevron qui mène à Progression **sur la même semaine**. ~40 px au
lieu de ~250. Quatre séances visibles au lieu d'une.

Pas de ligne de rappel quand la semaine est vide : rien à rappeler.

> **Delta du 13/12/2026 — « Ta semaine » (passe visuelle, maquette validée par Aurélien) : la ligne de rappel devient une carte résumé.**
> `Rendu.rendreResumeSemaine` remplace `rendreRappel` : la silhouette des muscles de la semaine (de face, le dessin de `THSilhouettes`,
> décoratif) et quatre chiffres — séries de travail, volume (`Modele.tonnesTexte`), durée, records (le violet des records, seulement s'il y en
> a) —, puis « Le plus travaillé : » les trois premières zones de `faits.semaineDe(…).zones`. Un toucher ouvre le volume par muscle, comme le
> rappel. La carte ne se dessine pas sur une semaine sans séance. Sous la date, la barre de Séances dit le nombre de séances comme un FAIT
> (« 5 séances » : jamais une absence, un jour vide ni un bandeau de présence) ; la barre du volume garde ses séries de travail.
> Chaque carte de séance ajoute sa durée et ses records à la ligne « N exercices · N séries de travail » (« · 62 min · 5 records », records en
> violet). Le fait est `faits.resumeDeLaSemaine(c, seances)` : la SOMME des `detailDeLaSeance` (une séance en cours n'y est pas), jamais un
> second calcul de volume, de durée ou de médaille. Test : `tests/unit/v2-ta-semaine.test.js`.

**Dans Progression — le relevé complet**, avec toute la hauteur disponible.

**La barre de semaine est identique dans les deux onglets**, calendrier compris. Passer de
l'un à l'autre conserve la semaine affichée.

### 7 bis.10 Le relevé par muscle — zones, dépliage, fenêtre

**Six zones, pas dix-huit muscles.** Mesuré sur 52 semaines : le premier muscle pèse 11 % du
volume, les six premiers 52 %, les douze premiers 86 %. **Il n'y a pas de longue traîne** —
masquer la moitié basse cacherait 48 % du volume, pas du bruit. On regroupe, on ne tronque
pas : la somme des six zones vaut exactement celle des dix-huit muscles.

| Zone | Muscles |
|---|---|
| Jambes | quadriceps, ischio-jambiers, fessiers, mollets, adducteurs, abducteurs |
| Dos | grand dorsal, haut du dos, trapèzes, bas du dos |
| Bras | biceps, triceps, avant-bras |
| Épaules | deltoïdes antérieur, latéral, postérieur |
| Poitrine | pectoraux |
| Tronc | abdominaux |

**Trois niveaux, un seul cran d'indentation.** La zone déplie ses muscles **en place**,
légèrement en retrait — une zone ouverte à la fois. Le troisième niveau **n'est pas
imbriqué** : toucher un muscle ouvre une **fenêtre**.

Trois niveaux d'indentation dans une carte écrasent les noms à 360 px et font sauter la mise
en page. C'est l'erreur des trois premières tentatives.

**La fenêtre** répond à « d'où vient ce 11,5 » : chaque exercice porte son apport, le jour, et
le nombre de séries réelles. C'est là que se lit l'écart entre 5 séries et 2,5 points — un
muscle secondaire compte pour un demi-point, un stabilisateur pour un quart (la ligne le dit : « muscle secondaire »,
« muscle stabilisateur »). La note l'explique **une fois, en bas**, pas à chaque ligne, et ne nomme que les classes
présentes : « Un muscle secondaire compte pour un demi-point par série. », « Un muscle stabilisateur compte pour un
quart de point par série. », ou les deux : « Un muscle secondaire compte pour un demi-point par série, un
stabilisateur pour un quart. » Un muscle principal compté ½ (le troisième d'un composé, REGLE-VOLUME §1 bis) porte « compté à moitié »,
et la note ajoute : « Un exercice compte entier pour deux muscles au plus, et à moitié pour les autres. » Fermeture au bouton, au voile, et au **bouton retour d'Android**.

### 7 bis.11 Navigation entre semaines

**Flèches conservées**, plus le **balayage horizontal**, plus la **date ouvrable**.

**Le calendrier sélectionne des lignes, pas des jours.** On choisit une semaine : toucher
n'importe quel jour du 24 au 30 sélectionne la ligne entière. Seule façon d'éviter le « j'ai
touché mercredi, pourquoi toute la semaine ».

**Un point par séance** — deux séances le même jour, deux points. Le rythme du mois se lit
d'un coup d'œil. Les jours du mois voisin restent visibles mais éteints, **avec leurs
points** : une semaine à cheval se choisit quand même.

« Cette semaine » est dans **la barre de semaine**, où il apparaît dès qu'on quitte la
semaine courante et disparaît quand on y revient. Il est **aussi** dans le pied du calendrier.

> ⚠️ **Corrigé le 11/09/2026 et implémenté.** Cette section a dit qu'il vivait au pied du
> calendrier **seul** — mauvaise décision : dès qu'on recule de deux ou trois semaines on veut
> revenir, et ouvrir le calendrier pour ça est un détour.

> ⚠️ **Aucune couleur d'alerte, aucun compteur de régularité, rien sur les jours vides.**
> `CADRAGE-V2.md` §3.1 bis — le système ne commente jamais l'assiduité. Un point, ou rien.

⚠️ **Point technique fragile :** le balayage horizontal doit cohabiter avec le défilement
vertical. Même famille de geste que le glissement des blocs, qui a coûté un chantier entier.
**À tester sur device tôt, pas à la fin.**

### 7 bis.12 Piste écartée — la silhouette anatomique *(reprise au chantier 218 : voir ci-dessous)*

> **Note du 04/11/2026 (243).** Reprise et livrée au chantier 218 : le bonhomme des muscles (`v2/js/silhouettes.js`, tracés MIT ©
> ELABBASSI Hicham, en haut de « Volume par muscle », CLAUDE.md §4 ter). La condition posée ci-dessous (« un vrai dessin », une
> bibliothèque) a été remplie ; le texte reste pour la trace du rejet de l'essai à main levée.

Une silhouette face/dos teintée selon le volume a été essayée et **rejetée**. L'idée est
bonne dans son principe — dix-huit chiffres deviennent une image, et c'est la langue du
domaine. L'exécution ne l'est pas : une anatomie crédible ne se fabrique pas à coups de
formes géométriques en SVG.

**À ne rouvrir qu'avec un vrai dessin** — bibliothèque d'icônes anatomiques ou illustration
commandée. Pas à main levée.

### 7 bis.13 Piste écartée — le flux continu

Supprimer la navigation par semaine au profit d'un défilement continu avec en-têtes collants
a été proposé et **rejeté**. La navigation par semaine avec flèches et calendrier est
conservée.

### 7 bis.14 Progression — un sommaire, pas des sous-onglets

Une barre de sous-onglets coûte un rang permanent, et suppose des sections de même nature.
Faux ici : le volume et le poids se lisent d'un coup d'œil, **l'entrée par exercice est un
parcours**.

> **Progression est une page de sommaire.** Des blocs empilés, chacun donnant sa réponse en
> deux lignes, chacun s'ouvrant sur une vue complète.

Blocs prévus : **Volume par muscle** (fait) · **Poids de corps** (114 pesées en base depuis
janvier 2023, rien ne les affiche) · **Par exercice**.

L'écran est utile **sans rien toucher**, et chaque bloc arrive quand il est prêt.

**Deux blocs en tête — ajoutés le 06/10/2026 (chantier 55, MOTEUR §9.23).** **Le mois écoulé** (« Septembre — 22 séances · 33 records · 27 paris tenus sur 30 »), qui s'ouvre sur **le bilan du mois** ; il porte le mois écoulé jusqu'à la fin du mois suivant, et **tous les mois restent consultables** depuis ce bilan (chez Hevy, un bilan disparaît le mois d'après). **Les records** (« Le dernier : couché 130 kg × 4, le 22 sept. »), qui s'ouvre sur les records du mois, chacun menant à sa séance. Les blocs existants ne bougent pas. Le bilan reprend celui de Hevy (chiffres du mois, graphique mois par mois en gris avec le mois courant en couleur du coach, calendrier des jours faits, séries par muscle comparées au mois d'avant, exercices les plus faits — **chacun ouvre sa page d'exercice**, par la même porte que partout ailleurs (§7 quater ; précisé le 06/10/2026) — et y ajoute les paris du coach.


**La barre de semaine n'appartient pas au sommaire** : le volume est hebdomadaire, le poids
et les records ne le sont pas. Elle vit dans la vue Volume.


### 7 bis.14 ter « Ton parcours » — décidé le 11/10/2026 (chantier 75)

> **Delta du 30/10/2026 (188-1) — l'ordre des sections.** La page garde sa phrase en tête, puis s'ouvre sur « Ta semaine et tes équilibres » (MOTEUR §9.27, maquette `maquette-semaine-equilibres-v6.html`), puis le reste dans l'ordre d'origine : Tes grands mouvements · Par muscle · 6 derniers mois · Tes équilibres (les barres sur 12 mois, datées : delta du 14/11/2026) · Ton levier · Ta phase · Tous tes exercices. Le rendu reste pur : la section lit, n'écrit rien.

> **Le bilan de toute ta progression, pas du mois.** Un bloc du sommaire de Progression, juste après « Le mois
> écoulé » : sa phrase en deux lignes, et il s'ouvre sur la page « Ton parcours ». Il se recalcule à chaque
> ouverture, sur tout le corpus ; il n'écrit rien.

**Pourquoi** : un pratiquant assidu sans coach n'a personne pour lui dire où il en est. Hevy et Strong montrent des
courbes par exercice ; **aucun ne sépare « tu recules » de « tu fais moins cet exercice »**, aucun ne dit ce qui a pris
le relais, aucun ne juge un groupe de muscles. Le calcul est une règle fixe, testée sur les séances du compte A : une IA
rendrait un verdict différent d'un jour à l'autre sur les mêmes données (décidé le 11/10 ; l'assistant pourra le lire,
jamais le décider).

**Les deux périodes** : J = aujourd'hui (jour de Paris). **Récente (R)** : du jour J−182 au jour J inclus.
**Précédente (P)** : du jour J−365 au jour J−183 inclus. Une séance hors des deux ne compte pas pour les verdicts.
Seules les séries de travail comptent (`Modele.estTravail`) ; une « cellule » est une série de travail avec une charge
positive et de 1 à 15 reps.

**Le verdict d'un exercice** — un exercice du catalogue, hors habileté, dont le premier muscle principal a une zone
(`THSemaine.zoneDuMuscle`), et qui a au moins une cellule dans P ou R. nP, nR = ses séances (au moins une série de
travail, avec ou sans charge) dans chaque période. Dans l'ordre, le premier qui s'applique :
1. **« moins pratiqué »** : nP ≥ 5 et 2 × nR < nP. Il ne vote pas. **Son relais** : les exercices de même premier muscle
   principal, frère (`freresDe`) ou de la même famille (`cousinsDe`), avec nR ≥ 5 et nR > nP ; les deux premiers par
   nR décroissant puis par slug. La ligne : « moins pratiqué » et, s'il y en a, « → » leurs noms.
2. **« nouveau »** : nR ≥ 5 et nP < 5. Il ne vote pas.
3. **« peu »** : nP < 5 ou nR < 5. Il ne vote pas, et ne paraît que dans « Tous tes exercices ».
4. **À reps égales**, si P et R ont au moins **deux nombres de reps en commun** : pour chaque nombre de reps commun, la
   charge la plus lourde de R contre celle de P ; hausse si R > P × 1,025, baisse si R < P × 0,975. Avec h hausses,
   b baisses sur n reps communs : ↑ si h − b ≥ 2, ou si b = 0 et 2h ≥ n (h ≥ 1) ; ↓ à l'inverse ; sinon ↗ si h > b,
   ↘ si b > h, ▬ si h = b.
5. **Courbe personnelle**, sinon, si les cellules de P et R à 12 reps ou moins ont au moins trois nombres de reps
   différents, et au moins une dans chaque période : ln(charge) + ln(1 + k × reps) = niveau de la période, k appris sur
   ses propres cellules (k de 0,005 à 0,080 par pas de 0,001 ; le niveau d'une période est le plus haut de ses
   cellules ; on garde le k de plus petite somme des carrés des écarts, le plus petit à égalité ; un k au bord, 0,005
   ou 0,080, ne s'apprend pas : on prend 1/30). Écart = e^(niveau R − niveau P) − 1 : ↑ au-delà de +5 %, ↗ au-delà de
   +2,5 %, ↓ en deçà de −5 %, ↘ en deçà de −2,5 %, ▬ sinon. **Elle n'est jamais affichée** comme un chiffre : la ligne
   dit « sur ta courbe » et le sens.
6. **« pas comparable »** sinon : « tu as changé de fourchette ».

**Le verdict d'un groupe** (les six zones de `THSemaine.ZONES`) : les exercices qui votent (↑ ↗ ▬ ↘ ↓, valant 2, 1, 0,
−1, −2) ; **le squat, le couché, le soulevé et le militaire à la barre comptent double**. Moins de deux votants : pas de
verdict — « pas assez de séances comparables », ou « pas encore suivi en charge » si la zone n'a aucun exercice en
charge. Sinon la moyenne pondérée, en fraction exacte : ↑ dès 1, ↗ dès 1/4, ▬ au-dessus de −1/4, ↘ au-dessus de −1,
↓ sinon. Le libellé du groupe vient de `ZONES` (« Poitrine », pas « Pectoraux ») ; au toucher, ses exercices.

**Le levier** : parmi les priorités du profil (`Profil.prioritesDe`), dans leur ordre, le groupe à verdict de plus
petite moyenne ; à égalité, la première priorité. Sans priorité : tous les groupes à verdict, dans l'ordre de `ZONES`.
Aucun groupe à verdict : pas de levier. La phrase ne dit pas « retard » quand le groupe progresse : « ce qui avance le
plus lentement ».

**Tes équilibres** — trois rapports, sur les douze mois (P et R), à la barre, de 1 à 10 reps : pour chaque nombre de
reps commun aux deux mouvements, la charge la plus lourde de l'un sur celle de l'autre ; il en faut au moins trois ; le
rapport retenu est **la médiane** (moyenne des deux du milieu en nombre pair), affiché au centième, arrondi au plus
proche (la moitié vers le haut).

| Rapport | Repère hommes | Repère femmes |
|---|---|---|
| squat / couché | 1,21 | 1,52 |
| militaire / couché | 0,57 | 0,63 |
| soulevé / squat | 1,25 | 1,25 |

**Source** : standards StrengthLog, tirés des carnets d'entraînement de leurs utilisateurs (couché 17 296 hommes et
7 112 femmes, squat 15 314 et 6 760, soulevé 15 107 et 6 570, militaire 14 081 et 5 711) ; le repère est la moyenne des
rapports des niveaux intermédiaire et avancé de leurs standards d'ensemble (hommes : 120/100 et 147/120 ; 57/100 et
68/120 ; 150/120 et 184/147 · femmes : 70/47 et 90/58 ; 30/47 et 36/58 ; 89/70 et 110/90). **Le repère suit le sexe du
profil** (`profiles.sexe`) ; « non précisé » : les rapports s'affichent sans repère, sans lecture, et la phrase n'en
parle pas.

Lecture : « en dessous » sous 95 % du repère, « au-dessus » au-delà de 105 %, « proche » sinon. En dessous :
« environ +N kg » = repère × la plus lourde du second mouvement (1 à 10 reps, douze mois) − la plus lourde du premier,
arrondi au kilo. **Ce sont des pratiquants, pas des compétiteurs** : les compétiteurs mettent le squat à 1,5 fois le
couché (OpenPowerlifting), ce qui n'est pas notre cible (CADRAGE). On ne reprend **que des rapports**, jamais une force
absolue, et aucune comparaison à une personne. Pas de rouge, pas d'« alerte » ; au toucher, « pourquoi possible » :
morphologie, mouvement travaillé plus tôt et plus souvent, priorités passées.

**Les courbes des grands mouvements** : pour chacun des quatre, tout l'historique jusqu'à J, mois par mois, la charge la
plus lourde à 5 reps ou plus (de 5 à 15) ; une ligne dorée pour « ton meilleur » (le plus haut atteint jusque-là), un
point par mois ; sous la courbe, trois cellules **mois / valeur** (le premier mois, « ton meilleur », le dernier mois ;
voir le delta du 14/11/2026 ci-dessous) ; en titre, le verdict de l'exercice. **Aucun e1RM, aucun score, aucune comparaison à
d'autres, rien sur l'assiduité.**

**La phrase** (le bloc du sommaire et le haut de la page) : sur les groupes à verdict, m en tout, k en ↑ ou ↗ —
« Tes 6 derniers mois : les {k en lettres} groupes que tu suis progressent. » si k = m (« le groupe que tu suis
progresse. » si m = 1) ; « {k} groupes sur {m} progressent. » sinon (« un groupe sur {m} progresse. » si k = 1 ; « pas
encore de groupe en hausse. » si k = 0) ; puis, s'il y a un levier et au moins deux groupes à verdict,
« {Groupe} : ce qui avance le plus lentement. » (**14/11/2026 : seulement si le levier avance, ↑ ou ↗ ; sinon « {Groupe} : le moins bien des groupes. »**) ; puis, si un rapport est en dessous, celui qui en est le plus loin
(rapport / repère le plus petit ; à égalité, l'ordre du tableau) : « Ton {second} tire devant ton {premier}. »
(squat, couché, soulevé, militaire).

**L'ordre de la page** : la phrase · les courbes · par muscle (les six groupes, puis au toucher les lignes de chaque
exercice : verdict, méthode, et les charges à reps égales « 79 → 107 kg à 8 reps », ou « lu sur ta courbe charge-reps », ou « moins
pratiqué · relais : … ») · tes équilibres · ton levier · ta phase (la phase du profil, et les pesées : « pas assez de pesées »
sous quatre pesées dans les huit dernières semaines) · tous tes exercices (replié ; chacun ouvre sa page d'exercice
par la porte habituelle, §7 quater).

> **Delta du 14/11/2026 (mots PR 6, « les périodes disent vrai ») — Ton parcours dit ce qu'il compare.** MAQUETTE-PR6, validée par
> Aurélien (« Ok avec tes recos »). Le verdict ne change pas (R = J−182…J, P = J−365…J−183 : les 183 jours de `THPeriode.JOURS_DE['6m']`,
> les bornes de `THPeriode.fenetres(183, J)`, prouvé par le test G1) ; ce qui change, ce sont les MOTS, tous écrits d'une période
> que l'écran sait nommer.
> - **Dates visibles sous la phrase** (jamais au toucher) : « 6 derniers mois : du 12 avr. au 11 oct. » et « 6 mois d'avant : du 11 oct.
>   2025 au 11 avr. 2026 » (`Modele.libelleDePeriode`, J = `parcours.aujourdhui`). Phrase vide : « Pas assez de séances comparables sur les
>   6 derniers mois. », sans date ni verbe de progression.
> - **Le pied d'une courbe = trois cellules mois / valeur** (`courbe.reperes = { debut, meilleur, dernier }`, chacun `{ mois, kg }`,
>   champ additif : `debut / meilleur / maintenant` restent ceux de `parcours75.py`) : « mars 2024 · 60 kg », « sept. 2026 · 130 kg · ton
>   meilleur », « oct. 2026 (en cours) · 125 kg ». « Ton meilleur » = le PREMIER mois qui a atteint le maximum (A12), seulement avec au
>   moins deux mois distincts ; deux repères sur un même mois = une cellule ; « (en cours) » = le mois qui contient J, jamais lu dans un
>   verdict. Plus de « au début », « en ce moment », « × 5+ » : la plage est dite une fois (« Meilleure charge, 5 à 15 reps, mois par mois »).
> - **Verdicts en phrases** : « ↗ progresse légèrement », « ↘ recule légèrement », « ↑ progresse · le plus lentement » ; le levier qui ne
>   progresse pas : « ▬ stable · le moins bien des groupes » / « ↓ recule · le moins bien des groupes » (la même phrase en tête de page
>   et sous « Ton levier »). États : « aucune séance avant » (nP = 0), « moins de 5 séances avant » (nP de 1 à 4), « moins de 5 séances sur
>   une période », « pas les mêmes reps qu'avant » ; « moins pratiqué · relais : X » (plus de « → »), « Nom · compte double » (plus de « ×2 »),
>   « Reps différentes d'avant : lu sur ta courbe charge-reps. » (plus de « sur ta courbe »). Le détail à reps égales porte « kg ».
> - **« Aucun exercice suivi » n'est vrai que s'il n'y en a aucun** : un groupe dont tous les exercices sont « moins de 5 séances sur une période »
>   les nomme (trois au plus, puis « et N autres »). « Tes équilibres » : « sur 12 mois (du 11 oct. 2025 au 11 oct. 2026) ».
> - **Doctrine (VOIX principe 5)** : aucun « depuis N mois », aucune phrase sur une pause ; une date seule (« depuis le 17 août »).
> Lexique fermé : MAQUETTE-PR6 §3.2 ; `tests/unit/v2-periodes-garde-pr6.test.js` le balaie sur le texte rendu.
> - **Courbe, équilibres, séances qui reviennent, colonnes (commit 6)** : le sous-titre d'une courbe dit ses dates (« max estimé · +11 kg
> du 20 mai au 28 oct. ») et l'écart est la DIFFÉRENCE DES DEUX CHIFFRES AFFICHÉS ; la courbe « 3 mois » compte 90 jours civils
> (`THPeriode.fenetres`), pas 3 mois calendaires. Les phrases d'équilibres (Q1 à Q6) nomment leurs semaines (« sur tes 4 dernières semaines
> d'entraînement (du 5 au 28 oct.). ») ; la fenêtre de la personne s'écrit par `Faits.datesDeLaFenetre` (les 84 jours qui finissent à sa
> dernière séance). Les colonnes « Il y a 6 mois / 1 an » des records sont des DATES (`THPeriode.moisAvant`, fin de journée locale),
> étiquetées de leur date dans le tableau.

**Écarté, avec la raison** : l'e1RM comme verdict (il dit « squat stable » quand la barre a pris 10 kg à 5 reps : il
mélange les fourchettes) ; un exercice fait 3 ou 4 fois (verdicts fragiles, mesuré : rowing prise large −8 % sur 3
séances) ; dix-huit muscles d'emblée (la moitié n'aurait pas assez de séries) ; les normes de machines (aucune source
fiable) ; une IA pour le verdict.

### 7 bis.15 La vue d'un exercice

Cinq vues de courbe, sélecteur en pastilles, trois périodes (3 mois · 1 an · tout).

| Vue | Forme | Note |
|---|---|---|
| **Charge de travail** | courbe | **par défaut** — la grandeur du moteur, aucun calcul |
| Meilleure série | courbe | répond à « je progresse » quand la charge ne bouge pas |
| Reps totales | courbe | utile en hypertrophie |
| Tonnage | **barres** | quantité produite, pas niveau atteint |
| Force estimée (le 1RM d'Epley ; « 1RM estimé » jusqu'au 16/10/2026) | courbe **pointillée** hors plage | voir ci-dessous ; une progression, jamais un record (D1, 16/10/2026) |

> **Le 1RM estimé n'est pas la vue par défaut, et c'est un choix mesuré.** Il n'est fiable
> qu'entre **3 et 10 reps à effort constant** ; la médiane du compte A est à 10-12 reps et
> **57 exercices sont travaillés dans plusieurs formats** — ce que la littérature désigne
> comme la première cause d'estimation fausse. Le banc l'avait déjà écarté comme prédicteur
> (§9.5 du moteur). Il reste offert, avec sa réserve affichée.

**En tête de la vue, les records — ajoutés le 06/10/2026 (chantier 55, MOTEUR §9.23)** : la charge la plus lourde, avec sa date ; puis **le tableau des records** à 1, 3, 5, 8 et 10 reps, aujourd'hui, il y a 6 mois et il y a 1 an ; puis **le rapport au poids** si une pesée a moins de 14 jours. Le « record de charge avec sa date » des repères ci-dessous et ces records viennent de **la même fonction** (MOTEUR §9.23).


**La force estimée, hors des records — décision d'Aurélien du 16/10/2026 (D1, audit du 16/10)** : « La force estimée reste, comme progression (page de l'exercice : « Force estimée ≈ 157 kg, d'après 140 × 5 », sa courbe) ; elle sort des records, des médailles, du fil et de l'XP ; les records sont les vraies barres. » Sous « TES RECORDS », à part : « Force estimée ≈ 157 kg, d'après 140 kg × 5 » — la meilleure estimation (Epley) des séries de travail de 3 à 10 reps, sur le périmètre des records (12 mois pour un matériel de salle), et la série qui la donne. Jamais au poids du corps. La courbe pointillée ci-dessus n'est pas construite : la page n'a aucune vue de courbe aujourd'hui ; l'ajouter demande une maquette (MOTEUR §16.2, révisé le 16/10/2026).

**Delta du 15/11/2026 — « Un seul max » (MOTEUR §9.51, maquette `maquette-un-seul-max-v1.html`).** *La fiche* : la ligne « Force estimée » dit « ≈ 145 kg, d'après 124 kg × 5 » (3 à 10 reps, Epley, inchangé) ou « au moins 150 kg, d'après 150 kg × 1 » (1 à 2 reps : la charge nue, une borne basse) ; à égalité, le libellé d'avant est gardé ; un max mesuré actif (« Max mesuré ») prime comme avant ; aucune ligne pour un exercice lesté, assisté, aux élastiques ou au poids du corps. *La courbe de l'exercice* (206) : même éligibilité que la fiche ; la ligne « Barre : tout l'historique. » ou « Machine : 12 derniers mois. » sous le titre ; pour un matériel de salle, un point d'avant les 12 mois est un anneau creux (hors du trait, du dernier chiffre et de l'écart) ; si le plus haut de ces points dépasse le dernier point plein, l'écart signé cède sa place à « Pic ancien 233 kg, le 18 sept. 2025, hors fenêtre. » ; un max mesuré est un losange distinct, jamais un point Epley ; la tête dit « au moins 150 kg » quand le dernier point plein est un plancher ; la note de pied dit « Séries de 1 à 10 reps ; à 1 ou 2 reps, la charge elle-même. ». Aucune courbe, et aucune ligne dans « Tes exercices » de Progression, pour un exercice sans max estimé.

**Delta du 15/11/2026 — « Un seul chiffre de force » (MOTEUR §9.51 bis).** *La tête de la courbe* est la `force` de la fiche (même objet, même libellé, toute période) : « ≈ 93 kg », « au moins 150 kg » ou « 150 kg » (max mesuré), puis « force estimée · d'après 73,5 kg × 8, le 12 juil. » ; elle se masque sans point plein dans la vue. *Le trajet* (« 87 → 92 kg, du 18 mai au 18 oct. ») remplace l'écart signé : il n'existe que si ses deux bouts sont des projections, et jamais pour une séance unique. « Pic ancien » dit son mode et se compare au chiffre affiché. Le mot est « force estimée » (jamais « Dernière séance », pris par la fiche) ; la légende de Progression dit « Force estimée par séance ». Reps et temps : inchangés.

**Trois repères sous la courbe**, tous vérifiables sans formule : dernière séance · record de
charge avec sa date · meilleure série au palier courant.

**Mises en garde dans l'interface, pas dans une documentation.** Le tonnage rappelle qu'il se
compare à lui-même et jamais d'un exercice à l'autre (§9 de la règle de volume). L'estimation
dit sa plage de validité.

> **Aucune vue ne porte de ligne d'objectif, de zone colorée « bien / insuffisant », ni de
> projection. Une courbe décrit, elle ne juge pas.**

*Exception, à l'essai (16/10/2026) : la carte « Ton objectif », en tête de la vue (hors des courbes), dit la date d'un objectif posé par la personne — MOTEUR §9.25.*

*23/10/2026, décision d'Aurélien (151) : la dégressive à deux baisses. Une seconde ligne dégressive est remplie par le coach (rangée « D2 », « 2ᵉ baisse ») : « Deuxième baisse : 17,5 kg, sans repos, jusqu'à l'échec. Vise 4 à 6. » ; ou, vide avec ses deux gestes (« En faire une série normale », « La retirer ») : « 3 reps à la première baisse : on s'arrête là. », « À la barre lourde, une seule baisse. », « Deux baisses au plus : une troisième fatigue sans rien ajouter. » MOTEUR §9.15.3.*

*23/10/2026, décision d'Aurélien (150) : la carte dit « Le pari du coach : fin avril. » (gris : « Posé le 16 oct. On verra s'il tombe juste. »), figé ; et dessous, séparée d'un trait fin, « Au rythme d'aujourd'hui : fin février. » (ou « toujours fin avril », « plus d'un an », « pas encore de date »), recalculée à chaque ouverture par le même calcul — rien n'est écrit. Pas de ligne en « Juste un carnet », une fois atteint, ni sans pari. MOTEUR §9.25.*

### 7 bis.16 Records de série — et la correction d'un défaut de Hevy

Le meilleur poids **pour chaque nombre de répétitions**. Factuel, sans formule, et répond à
« je vise 8 reps, mon record c'est quoi ».

> **Table cumulée — « au moins n reps » — jamais brute.**

Hevy affiche la table brute, donc trouée. Sur le soulevé hex du compte A : 7 reps → 150 kg,
mais 6 reps → 120 et 5 reps → 100. **Elle paraît cassée** — or qui a fait 150 × 7 a
forcément pu faire 150 × 5. Vérifié sur son couché : la table brute donne 42,5 kg à 14 reps
alors qu'il a fait 80 × 15.

**La ligne de la cible courante est mise en avant** : on voit immédiatement si on est sur le
point de battre quelque chose.

**Cas à traiter :** une série à **0 répétition** existe (140 kg au couché). Ce n'est pas une
anomalie, c'est une **tentative manquée**. Le modèle prévoit déjà `type_serie = 'echec'`
(126 séries en base). Une tentative ne compte pas comme record, et l'affichage doit la
montrer comme telle — « 140 kg, tentative » — jamais une ligne muette à zéro.
→ L'écran de saisie devra permettre de marquer un échec. Point ouvert.

### 7 bis.17 Le radar de répartition

Les six zones sur un hexagone, **période courante contre période précédente**. Donne le sens
de la variation sans rien affirmer. Sous le radar, quatre cartes de contexte : séances,
séries, et les deux zones principales.

**Hevy utilise exactement les six mêmes zones** — confirmation indépendante du regroupement
du §7 bis.10.

> ⚠️ **Différence maintenue avec Hevy : pas de flèches vertes ou rouges sur les variations.**
> Mesuré : août 14 séances contre 19 en juillet. **L'app ne connaît pas la raison.**
> `CADRAGE-V2.md` §3.1 bis — deux périodes se comparent, elles ne se jugent pas.

**Contre-exemple à ne pas copier :** le graphe « séries par muscle » de Hevy superpose
**dix-huit courbes colorées** sur un écran de téléphone, illisible sans une liste de cases à
cocher. C'est précisément pourquoi on regroupe en six zones **avant** de tracer.

### 7 bis.18 Le démarrage ne doit rien attendre du réseau

Consigné après le diagnostic du chantier 18, complété par celui des chantiers 19-20.

**Symptôme mesuré sur device** : hors réseau, l'app affichait un écran noir, ou un écran de
connexion infranchissable. **Une heure sans réseau suffit — c'est-à-dire une séance en salle.**

**Cause :** le service worker servait bien la coquille. C'est le **démarrage qui attendait
`getSession()`**, lequel part en rafraîchissement réseau dès que le jeton est périmé. Hors
réseau, deux issues, les deux reproduites : la requête **pend** → écran noir ; elle **échoue**
→ écran de connexion.

> **Une sonde synchrone sur le jeton stocké décide seule de ce qu'on affiche.** Le SDK répond
> après et ne bloque rien. C'est la garde que le v1 avait et que la v2 avait perdue.

**Suite — le cache d'abord a ensuite cassé l'app EN LIGNE.** Passer la coquille en
cache-d'abord tenait quand le réseau *pend*, mais Cloudflare Pages canonicalise `/index.html`
en **308 vers `/`** : la réponse mise en cache porte `redirected: true`, et **une réponse
redirigée ne peut pas satisfaire une navigation** — `ERR_FAILED`, réseau présent.

Corrigé au chantier 20 : garde `utilisable()` avec le test sur `redirected`, réseau en porte
de sortie, réempaquetage à l'entrée du cache, et trappe `/__sw-off`.

> ⚠️ **La réponse empoisonnée est 200, `ok`, `basic`. Seul `redirected` la distingue** — un
> test sur le statut passe à côté. Et **aucun `await` sans issue dans le gestionnaire
> `fetch`** : un service worker qui pend est le seul cas irrécupérable.

**14/10/2026 (88)** — Une nouvelle version s'annonce par un bandeau, jamais par un rechargement imposé ; pendant une séance en cours, le bandeau attend.

### 7 bis.8 Ordre recommandé — mis à jour le 11/09/2026

> ⚠️ **Avant d'envoyer ce document à Claude Code : comparer avec la version du dépôt**
> (`CADRAGE-V2.md` §2 sexies). Trois corrections datées du 11/09 ont déjà été perdues une fois
> par une régénération locale, dont deux qui décrivaient du code en production.

**Fait** — ancre d'historique · onglets et fondations visuelles · vue hebdomadaire et
calendrier · Progression (sommaire, volume, poids, radar) · palier en JS · bibliothèque de
routines.

**Reste, dans cet ordre :**

| # | Chantier | Note |
|---|---|---|
| 1 | **Séance en cours** | le plus risqué : l'écriture hors ligne s'y pose entière |
| 2 | **Blocs et supersets à l'écran** | entrelacement, tours, légende A/B/C |
| 3 | **Déviation** | menu de bloc en séance, puis mode Modifier et glissement |
| 4 | **Page d'exercice** (§7 quater) | atteinte depuis la séance et depuis Progression |
| 5 | **Le moteur qui parle** | cible, suggestion, stagnation |
| 6 | Direction artistique complète | après que les écrans existent |

> **Le chantier 1 est le plus risqué du projet.** Une séance se fait en salle, souvent sans
> réseau, et **perdre une séance en cours serait le pire défaut possible**.
>
> Ce qui le rend faisable : `sessions.id` et `sets.id` sont des **`uuid`**. L'app peut donc
> les fabriquer elle-même, ce qui fait de la synchronisation une **réécriture idempotente** —
> la même série envoyée deux fois écrase la même ligne. Pas de conflit à résoudre, pas
> d'identité provisoire à réconcilier.
>
> Et la base verrouille déjà le piège principal : `sets_validee_si_saisie` **interdit
> d'insérer une série non validée** quand `source = 'app'`. Pré-créer les lignes vides d'une
> routine est mécaniquement impossible.

---

## 7 ter. Le temps de repos — chronomètre automatique

Décision du 11/09/2026, après vérification de ce que font les autres outils : **le temps de
repos figure dans toutes les structures de routine**, sans exception — nom et ordre de
l'exercice, séries, reps, **et intervalle de repos**.

Et ce n'est pas une donnée théorique : **Un compte l'a saisie pendant trois ans dans Hevy.**
Elle est perdue à l'import, l'export CSV ne la porte pas.

### 7 ter.1 Pourquoi on ne le déduit pas

L'écart entre deux validations contient le repos **plus le temps d'exécution**. Une série de 5
au squat et une de 20 aux mollets n'ont pas la même durée. Et les supersets brouillent le
calcul sur **48,7 %** des séries de travail du compte A.

> **Le chronomètre part à la VALIDATION d'une série** et mesure jusqu'à la validation
> suivante. ~~Le temps d'exécution n'entre pas dans la valeur : elle est juste **par
> construction**.~~ *Faux, corrigé le 22/10/2026 (audit du 16/10, E19) : l'écart entre deux validations contient le
> temps d'exécution de la série suivante. La valeur enregistrée (`repos_s`) n'est donc pas un repos ; elle ne s'affiche
> plus (MODIFICATEURS §4, décision D8 du 16/10).*

### 7 ter.2 Deux valeurs distinctes

| Où | Colonne | Sens |
|---|---|---|
| Routine | `repos_cible_s` | le repos **prescrit** pour cet exercice — 5 à 1800 s, NULL = non prescrit |
| Série | `repos_s` | le repos **réel** avant cette série — 0 à 3600 s |

Migration **`v2_040`**, appliquée et vérifiée.

`sets.repos_s` est **NULL sur les 28 103 séries importées** — ne construire aucune règle qui
le suppose renseigné, même raisonnement que pour `validee_a`.

### 7 ter.3 Le comportement à l'écran

Le chronomètre **démarre seul** à la validation d'une série et s'affiche pendant le repos.
C'est ce que font toutes les apps sérieuses, et c'est ce qui rend la mesure fiable sans rien
demander.

La valeur enregistrée est **corrigeable à la main** — pour les cas où on s'est interrompu, où
on a discuté, où on a attendu une machine.

> **Le chronomètre informe, il ne commande pas.** Pas d'alarme si le repos dépasse la cible,
> pas de blocage de la série suivante, aucun décompte qui presse. Un modificateur sert à se
> taire au bon moment.

### 7 ter.4 Point ouvert — les alternatives d'exercice

Toutes les structures de routine consultées prévoient un **remplacement** quand la machine est
prise. La matière existe à moitié : `exercises.famille` groupe les mouvements équivalents, et
le §13 du moteur s'en sert déjà comme niveau de repli.

Chantier à part, pas un champ de plus sur la routine.

---

## 7 quinquies. Une séance `en_cours` n'est pas une séance — constaté le 11/09/2026

Vérifié sur device : pendant qu'une séance est en cours, elle apparaît **partout comme une
séance terminée**.

| Endroit | Constat |
|---|---|
| Liste de l'onglet Séances | elle s'affiche, cochée comme validée |
| Carte de séance | elle porte son résumé d'exercices et son compte de séries |
| Totaux de la semaine | ses séries y sont comptées |
| Relevé par muscle | ses séries y sont comptées |
| Onglet Saisie | elle est bien signalée « en cours » — seul endroit correct |

L'écriture est juste : `statut = 'en_cours'` est bien posé, et l'abandon supprime la séance.
**C'est la lecture qui ignore le statut.**

> **Toute lecture de `sessions` doit filtrer sur `statut = 'terminee'`**, sauf la reprise de
> séance, qui est le seul endroit à vouloir l'inverse.

**Pourquoi ce n'est pas cosmétique.** Une séance en cours comptée dans les totaux fausse le
relevé par muscle, donc la règle de volume, donc — quand il parlera — le moteur. Et elle le
fait **pendant** qu'on s'entraîne, c'est-à-dire au moment où l'on regarde ces chiffres.

C'est précisément ce que le statut explicite devait empêcher (`SCHEMA-REEL.md`, piège n° 2) :
la valeur est écrite, personne ne s'en sert.

### 7 quinquies.1 Corrigé au chantier 23 — et où le filtre se pose exactement

> ⚠️ **« Toute lecture » veut dire la LECTURE, pas le TRANSPORT.** La distinction n'est pas
> une nuance : appliquée à la requête, la règle casse la synchronisation.

`toutesLesSeances()` ne sert pas qu'à l'affichage. C'est elle qui répond à « quelles séances
**existent** ? », et c'est à cette liste que `purgerSeriesOrphelines` se fie pour effacer les
séries d'une séance supprimée, sous l'autorité du compte `compterSeances`.

Filtrée sur `terminee` au serveur, elle répondait à une autre question. Deux conséquences, les
deux mesurées au banc :

| Ce qu'on filtre | Ce qui casse |
|---|---|
| la requête **et** le compte | les séries montées de la séance en cours sont purgées du cache alors que le serveur les compte encore → curseur bloqué, « N séries manquantes », 15 Mo retéléchargés **à chaque synchronisation, pendant la séance** |
| la requête **seule** | la liste devient plus courte que le compte → `verifierCompletude` la déclare incomplète → **la purge s'éteint** et les séries d'une séance supprimée restent en cache indéfiniment |

> **Le filtre vit donc à UN seul endroit : `rangerSeances()` (app.js)**, là où la liste du
> serveur devient le corpus qu'on lit — et, une ligne avant l'écriture du cache, ce qu'on
> persiste. C'est un goulot : les trois seuls chemins qui modifient `local.seances` y passent,
> et les sept lectures qui en dérivent (semaine, sommaire, période, relevé par muscle,
> calendrier, détail, colonne « précédent ») sont filtrées par construction. Filtrer à chaque
> point de lecture aurait demandé d'y penser au huitième — c'est ainsi que le défaut est né.

L'ordre compte aussi : **la purge passe avant le rangement.** Elle répond à « cette séance
existe-t-elle encore ? », pas à « est-elle terminée ? ».

Seule exception, inchangée : `seancesEnCours()`, qui interroge `statut = 'en_cours'` pour la
reprise.

---

## 7 septies. Notes, repos en séance, et fin de séance — arrêté le 12/09/2026

### 7 septies.1 La note d'exercice existe déjà — elle se duplique

**Vérifié en base, et c'est ce qui tranche le modèle.** Sur **196 couples séance-exercice**
portant une note, **185 ont exactement la même note sur toutes leurs séries**, et 188 l'ont
sur toutes sans exception.

> **La note de Hevy est une note d'exercice, dupliquée sur chaque série à l'export.** Elle est
> déjà en base, simplement stockée de façon redondante.

**Aucune table intermédiaire n'est nécessaire.** Une note posée sous le nom d'un exercice
s'écrit **sur toutes les séries de cet exercice dans cette séance** — cohérent avec les 185
couples importés.

**Les notes de série restent possibles** : 11 couples (5 %) portent des notes réellement
différentes d'une série à l'autre. Le cas existe, il ne se supprime pas.

**La note suit l'exercice quand on le réutilise** : réutiliser une routine ou copier une
séance recopie la note. `routine_exercises.note` existe déjà et n'a jamais servi.

**Emplacement** : sous le nom de l'exercice, au voisinage du repos cible.

### 7 septies.2 Le repos se modifie en séance

Le repos cible d'un exercice se change **pendant la séance**, d'un appui sur la valeur affichée
sous le nom.

> **La question « met-on à jour la routine ? » se pose à la fin**, comme pour les écarts de
> structure (§6) — pas au moment du geste.

Le repos reste par ailleurs modifiable **dans la routine elle-même**.

### 7 septies.3 Le chronomètre s'arrête à l'échéance

> **Il s'arrête**, y compris après un raccourcissement par le −15 s. Il ne continue pas à
> compter au-delà.

**La vibration d'échéance est un défaut à corriger** : vérifiée sur device **écran allumé**,
elle ne se déclenche pas. Ce n'est donc pas la limite Chrome sur écran éteint.

### 7 septies.4 L'écran de fin de séance

Il n'existe pas. Quatre champs, tous déjà en base :

| Champ | État |
|---|---|
| `sessions.titre` | renseigné à l'import |
| `sessions.note` | **421 séances sur 1 222** |
| `sessions.salle` | **vide sur les 1 222** — colonne créée par `v2_036`, jamais renseignée |
| partenaire de séance | **n'existe pas** |

**Le partenaire, en version simple d'abord.** Un nom saisi sur la séance, rien de plus.

> Ça rend lisible une variance aujourd'hui inexplicable : le banc d'essai notait qu'une séance
> peut être écourtée parce qu'on s'entraîne avec quelqu'un.

**La version partagée — une séance vivant sur deux comptes — est un autre sujet** : à qui elle
appartient, dans quel historique elle compte, qui possède les séries. C'est du social, et
`SOCIAL-ET-DEFIS-NOTES` exige de le traiter **en dernier**, après la règle d'accès.

C'est aussi ici que se pose la question du §6 : une déviation de structure ou de repos
met-elle à jour la routine ?

> **« Abandonner et tout effacer » demande d'abord — audit du 16/10/2026 (E1), décision
> d'Aurélien du 16/10.** Dès qu'au moins une série est faite (`partEnBase`), le tap ouvre la
> confirmation de « Supprimer cette séance ? » (§7 octies.1) : « Abandonner la séance ? », son
> titre, « N séries seront effacées avec elle. Rien ne la remet en place. » (les lignes, chauffes
> comprises, chantier 39), « Abandonner et tout effacer » en rouge ; « Annuler » revient à la
> feuille de fin. Sans série faite, rien n'est perdu : l'abandon reste immédiat.

> **« Terminer » dit ce qu'il laisse — audit du 16/10/2026 (E4), décision d'Aurélien du 16/10
> (D10) : « une phrase avant que Terminer jette des séries remplies non validées ».** Une série
> remplie (charge, reps, durée ou distance tapées) mais pas validée n'entre pas dans la séance
> enregistrée (§5.2) ; « Terminer » le dit d'abord, dans la même feuille (le modèle de « Supprimer
> cette séance ? ») : « 2 séries remplies ne sont pas validées : elles ne seront pas gardées. »,
> **Terminer quand même** (rouge : il jette ce qui a été tapé) / **Voir les séries** (« Les valider » jusqu'au 23/12/2026 ; ferme la feuille
> et amène la première de ces lignes en vue ; la valider reste le geste de l'utilisateur). Une
> intention de routine ou un chiffre gris du coach n'est pas une valeur tapée. Sans série remplie,
> rien ne change.

> **Une séance sans série validée ne se termine pas : elle s'abandonne — décidé le 22/10/2026 (audit du 16/10,
> E12).** Il n'y a rien à enregistrer ; Strong et Hevy demandent eux aussi de jeter une séance vide. « Vide » se lit
> par la règle de l'abandon : rien à effacer (`compterAEffacer` : aucune ligne, aucune chauffe validée). La feuille de
> fin dit alors « Aucune série validée : rien à enregistrer. », sans titre, salle, note, question de routine ni case
> facultative, et propose **Abandonner** (le geste principal, immédiat : rien n'est perdu) et **Continuer la séance**
> (ferme la feuille). Avec des séries remplies mais pas validées, elle le dit d'abord (« 2 séries remplies ne sont pas
> validées. ») et propose **Voir les séries** (« Les valider » jusqu'au 23/12/2026 ; le geste du §7 septies.4 E4) ou **Abandonner** (rouge : il jette ce qui a
> été tapé). L'Édition d'une séance terminée ne change pas.

> **Une séance trop longue : l'app le dit et demande — 23/10/2026, décision d'Aurélien (prompt 147).** À « Terminer »
> (et à l'enregistrement d'une fin choisie au-delà de 5 h en Édition), si la séance compte au moins un exercice **fait**
> qui n'est pas une sortie (`estExerciceSortie`) **et** qu'elle dure plus de **5 h** (début → l'instant de « Terminer »),
> **ou** que sa dernière série validée date de plus d'**1 h** (seuils stricts, « Terminer » seulement), la feuille dit un
> fait : « Ta séance dure 6 h 12. » puis, si elle apporte quelque chose, « Ta dernière série date de 12 h 40. ». Deux
> choix : **« Terminer à 12 h 40 »** (principal ; la fin = la `validee_a` de la dernière série) et **« Garder 6 h 12 »**
> (la fin = l'instant de « Terminer », comme avant) ; **« Revenir à la séance »** (ou fermer la feuille) n'écrit rien.
> Séance longue dont la dernière série est récente : « Garder » seul, pas de « Terminer à ». Une séance faite
> uniquement de sorties (randonnée, trail, vélo, ski…) : **jamais** d'alerte, sa durée est réelle. La séance vide (137)
> garde sa feuille. En Édition, la même feuille avec « Garder » et « Revenir » (l'Édition fixe déjà `validee_a`) :
> la décision est `Seance.alerteDeDuree(…, 'edition')` ; aucun écran de l'Édition ne change encore la fin, elle n'est
> donc pas câblée. Décision pure (`seance.js`), l'écran ne calcule rien.

> **Une donnée facultative restée vide — décidé le 21/10/2026 (prompt 131).** La feuille montre une fois la case d'un
> D+, d'étages ou d'une distance (durée remplie) restés vides sur une série validée de la séance (§3 ter.5, écran 6).


### 7 septies.4 bis Le récap de fin de séance — décidé le 11/10/2026 (chantier 71)

> **Delta du 25/11/2026 — décision d'Aurélien (lot 3, changement 1) : la décision 71 est ROUVERTE.** « La feuille déclare, le
> récap constate » ne tient plus : l'écran de fin porte désormais le récap COURT (quatre chiffres, records, ce que le coach avait
> visé) AVANT « Terminer », et « Terminer » enregistre en un seul geste puis revient à la semaine avec le toast « Séance
> enregistrée · Voir le récap ». Le récap complet (le jeu, « Partager », « Dans tes notes ») s'ouvre depuis ce toast, tel
> quel. Voir §7 quinvicies sexies. Ce qui suit est l'état du 11/10/2026, gardé pour l'histoire.

> **La feuille « Terminer » déclare, le récap constate.** La feuille garde le compte des séries, le titre, la salle,
> la note, la question de la routine (§6) et ses deux boutons. Les records et le jeu en sortent : ils passent au
> récap, qui s'ouvre **juste après « Terminer »**, une fois, en plein écran. Il ne s'ouvre pas pour une séance
> abandonnée, ni à l'Édition d'une séance passée.

**Pourquoi** : une convention de produit (corrigé le 24/12/2026, relecture des sources en texte intégral). Weakley et coll.
(*Sports Med* 2023, méta-analyse de 20 études) était cité ici à tort : presque tout le retour étudié est donné pendant la série,
après chaque rep (vitesse de barre) ; son gain disparaît quand on retire le retour, aucune étude n'y teste un résumé de fin de
séance, et la régularité n'y est pas mesurée. Le récap ne s'appuie donc sur aucune étude lue.
Hevy montre records, volume, répartition par muscle et une comparaison ; RP et JuggernautAI posent des questions
qui règlent la séance suivante. **Aucun ne montre si ses prévisions étaient justes** : c'est le cœur du récap.

**Ce qu'il montre, dans cet ordre** — que des faits, aucun « bravo », rien sur l'assiduité :
1. **L'en-tête** : le titre ; le jour et les heures (« samedi 10 oct. · 14 h 27 → 15 h 30 »).
2. **Quatre chiffres** : la durée (de `debut` à `fin`) · les séries de travail (`Seance.compter().travail`, la même
   règle que le bandeau et la feuille) · le volume en tonnes (`THBilan.volumeKg`, la fonction du bilan du mois :
   séries de travail, charges positives) · les exercices faits (au moins une série de travail).
   *Précisé le 16/10/2026 (audit du 16/10, F9)* : la tuile compte les exercices de **musculation** — au moins une série
   de travail d'un exercice qui porte du volume (`THSemaine.exercicesDeMusculation`, la règle de
   `compteSeriesTravail`) : le tapis n'y entre pas, comme il n'entre pas dans les séries de travail. Le journal
   (Progression, profil, carte de séance) garde `THModele.exercicesFaits`, cardio compris. Une définition par usage,
   chacune au registre NOTIONS.
   *Précisé le 16/10/2026 (audit du 16/10, E12)* : **le cardio et les sorties se disent** — un groupe « Cardio » après
   les séries par muscle, une ligne par exercice dont les séries de travail ne sont pas de la musculation, dans sa
   mesure (« Tapis roulant · 20 min · 3,2 km ») ; et la feuille « Terminer » d'une séance sans série de musculation
   dit « 1 série enregistrée · 20 min · 3,2 km » au lieu de « 0 série de travail enregistrée »
   (`Seance.compter().horsMusculation`).
3. **La comparaison** (demandée par Aurélien, cinquante-sept objets pour qu'elle change d'une séance à l'autre) :
   « 10,1 t soulevées : à peu près un tricératops. » — le volume de la tuile, comparé à un objet de la table
   ci-dessous. **Le choix** : les objets dont la masse est à ±20 % du volume (écart des logarithmes ≤ ln 1,2), dans
   l'ordre (masse, libellé) ; parmi eux, celui d'indice `FNV-1a 32 bits(identifiant de la séance) mod leur nombre` —
   **le même pour une même séance, à chaque affichage**, différent d'une séance à l'autre. Aucun à ±20 % : le plus
   proche. Sous 1 t : pas de ligne. Au-delà de 200 t : « plus qu’un Boeing 747 à vide ». De 1 à 200 t, il y a
   toujours au moins un objet à ±20 %. Référence : `comparaison71.py`.
   Les masses sont des **ordres de grandeur courants** (« à peu près ») : une masse à vide pour un véhicule, un
   adulte pour un animal, une estimation récente pour un dinosaure, le maximum légal français pour un camion chargé.

   | Objet (tel qu'écrit) | Masse retenue |
   |---|---|
   | un cheval de trait | 1,0 t |
   | un grand crocodile marin | 1,0 t |
   | un grand requin blanc | 1,1 t |
   | un rhinocéros noir | 1,1 t |
   | un taureau charolais | 1,1 t |
   | une Renault Clio | 1,1 t |
   | un morse | 1,2 t |
   | une Mini | 1,2 t |
   | une girafe | 1,2 t |
   | une Peugeot 3008 | 1,4 t |
   | un hippopotame | 1,5 t |
   | une Tesla Model 3 | 1,8 t |
   | un hélicoptère Écureuil plein | 2,2 t |
   | un pick-up | 2,2 t |
   | un rhinocéros blanc | 2,3 t |
   | un Range Rover | 2,5 t |
   | une Tesla Model X | 2,5 t |
   | un éléphant de forêt | 2,7 t |
   | un camping-car | 3,5 t |
   | un éléphant de mer | 3,5 t |
   | une camionnette chargée | 3,5 t |
   | un éléphant d’Asie | 4,0 t |
   | un stégosaure | 5,0 t |
   | un orque | 5,5 t |
   | un ankylosaure | 6,0 t |
   | un mammouth laineux | 6,0 t |
   | un éléphant d’Afrique | 6,0 t |
   | un Mirage 2000 à vide | 7,5 t |
   | un T. rex | 8,0 t |
   | un tricératops | 9,0 t |
   | un Rafale à vide | 10,0 t |
   | le bourdon Emmanuel de Notre-Dame | 13,0 t |
   | un ATR 72 à vide | 13,0 t |
   | la cloche de Big Ben | 13,7 t |
   | un cachalot femelle | 15,0 t |
   | un char AMX-13 | 15,0 t |
   | un diplodocus | 15,0 t |
   | un requin-baleine | 15,0 t |
   | la Savoyarde du Sacré-Cœur | 19,0 t |
   | un camion chargé | 19,0 t |
   | un camion à trois essieux chargé | 26,0 t |
   | un VBCI | 29,0 t |
   | une baleine grise | 30,0 t |
   | une baleine à bosse | 30,0 t |
   | le cuivre de la statue de la Liberté | 31,0 t |
   | une toupie à béton chargée | 32,0 t |
   | un Boeing 737 à vide | 41,0 t |
   | un Airbus A320 à vide | 42,0 t |
   | un semi-remorque chargé | 44,0 t |
   | un cachalot mâle | 45,0 t |
   | un char Leclerc | 57,0 t |
   | une locomotive diesel | 70,0 t |
   | une navette spatiale à vide | 78,0 t |
   | un Concorde à vide | 79,0 t |
   | une baleine bleue | 100,0 t |
   | un Airbus A330 à vide | 120,0 t |
   | un Boeing 747 à vide | 170,0 t |

4. **Les séries par muscle** : `THSemaine.volumeParMuscle` sur les séries de la séance — **la fonction du bloc
   Volume** (deux muscles principaux au plus comptent la série entière, les autres la moitié ; un stabilisateur, rien) ;
   les cinq premiers, puis « N autres » avec leur somme. Barres grises, jamais de couleur de jugement.
5. **Les records du jour** (or) : `recordsDuJour`, une ligne par série médaillée, la phrase de la médaille
   (MOTEUR §9.23) et l'ancien record avec sa date. Sans record, pas de bloc.
6. **Ce que le coach avait visé** (ambre) : la phrase des paris **de la séance**, avec les chiffres tels quels
   (« Sur 16 paris vérifiés, le coach en a tenu 14. » — pas ramenés à 10 comme le bilan du mois : une séance en
   compte rarement plus de 30, et « sur 10 » contredirait le compte) ; puis une ligne par exercice qui a au moins un
   pari vérifié : ce qui a été fait (« 90 kg × 10, 10, 10 ») et, si un pari n'est pas tenu, ce qui était visé
   (« 9, 9, 8, 7 · visé 9 »). Tenu = observé ≥ prédit (§9.22). Sans pari vérifié, pas de bloc.
   *Retiré le 29/11/2026 (« Les paris en coulisse », MOTEUR §9.55)* : le récap ne dit plus aucun pari (ni cette phrase, ni les lignes, ni « Mon premier pari ») ; le compte et la liste vivent à Profil › À propos › À propos de ton coach.
7. **Le jeu** : le bloc de JEU-V1 §9.4, tel quel.
8. **La note de séance**, si elle est écrite.
9. **« Fermer »** (retour à la liste des séances) et **« Voir la séance »** (son détail).

**Écarté, avec la raison** :
- **« La prochaine fois : 130 × 4 »** — le coach ne lit jamais l'avenir (MOTEUR §9.12) : la consigne de la
  prochaine séance dépend de ce qui arrivera d'ici là ;
- **« +2 t par rapport à la dernière fois »** — le volume dépend de la routine, du jour, de la phase ; une flèche
  vers le bas se lirait comme un recul ;
- **la note de séance de 1 à 10** (« session RPE », Foster ; validée en musculation) — aucune règle du coach ne la lit
  encore ; elle viendra avec le chantier qui la lira ;
- **les jours d'affilée, « ta 600ᵉ séance »** — le moteur ne commente jamais l'assiduité ;
- **l'image à partager** — avec le social.

**Le rendu ne modifie rien** : le récap lit la séance terminée et le corpus ; il n'écrit rien (les records sont
partis à « Terminer », par la file, §9.23).

---

### 7 septies.4 ter « Dans tes notes » — le récap range une note (250, L9, 05/11/2026)

> **Après « Terminer », le récap peut proposer de ranger ce que la personne a écrit.** Un bloc « Dans tes notes » sous les
> records, une seule lecture par séance, jamais pour une séance importée, une activité (`sansRecap`) ou une Édition. Maquette v4.

**Quand.** L'interrupteur `NOTES_IA_OUVERTE` est allumé ET la colonne `profiles.notes_ia_accord_a` existe. Sans accord, une
seule fois (`notes_ia_question_a`), l'écran A « Je peux lire tes notes ? » : *Oui, vas-y* / *Non merci* (le texte de la maquette v4, mot pour mot ; « En savoir plus » dit aussi « Anthropic les efface sous 30 jours (jusqu'à 2 ans si un contrôle de sécurité les signale) »). « Non merci » ne revient jamais.

**Quoi.** Quatre genres : effort (« Squat, dernière série, 1 en réserve. »), type de série (échec, dégressive), réglage (« ta note de la presse. »), douleur (locale). Chaque ligne : *Ta note dit « <extrait> » → je propose : <phrase>.* avec ✓ (« Accepter : 1 en réserve ») et ✕ (« Refuser ») de 44 px. Après ✓ : la phrase d'après (« 1 en réserve noté. ») et *Annuler*.

**L'ordre et le plafond.** Effort, type de série, réglage, puis la douleur en dernier ; 3 au plus ; la place de la douleur est réservée avant le plafond.

**Les chemins.** Effort, type de série, douleur : `enregistrerCorrection` (le chemin de `enregistrerManque` : reprise de la séance, geste pur, `Seance.noterGeste`, correction). Réglage : le chemin de la note d'exercice (242). Douleur : `Seance.marquerDouleur` ; son inverse `Seance.retirerDouleur` (une occurrence qui n'était pas marquée).

**Règles N1 à N12** (prouvées par `tests/unit/v2-notes-ia*.test.js` et la section `notes-ia` du banc ; ce ne sont pas des invariants de plan : L9 n'est pas une décision du coach).
N1 sans accord, ou accord retiré : aucun appel, aucun bloc, aucune lecture locale des notes. · N2 une note attrapée par `estSante` ou la santé incidente ne quitte jamais le téléphone (et la fonction la retire si elle arrivait). · N3 le corps envoyé ne contient ni id, ni slug, ni date, ni `@pseudo`, ni lien ; 500 signes au plus par note. · N4 aucune proposition ne s'applique sans ✓ ; fermer le récap ou ignorer n'écrit rien. · N5 une proposition ne remplit qu'un champ vide (effort nul, série `travail`, pas de marque, note différente). · N6 chaque ✓ passe par `enregistrerCorrection` (effort, type, douleur) ou la note d'exercice (réglage), jamais un `poser*` direct depuis `notes-ia.js`. · N7 l'extrait affiché est une sous-chaîne de la note locale (les mots exacts de la personne). · N8 ordre fixe, 3 au plus, la douleur garde sa place et vient en dernier. · N9 panne, 401/403/429/503, délai, JSON invalide : le récap d'aujourd'hui, sans ligne ni message. · N10 une seule lecture par séance, jamais pour une séance importée, une activité ou une Édition. · N11 « Annuler » défait le seul champ de son geste. · N12 les gestes `note_prise`, `note_refusee`, `note_annulee` (`sessions.gestes`, `{geste, slug, genre}`) ne portent jamais de texte.

## 7 sexies. La file d'attente ne perd rien en silence — corrigé au chantier 25

Défaut trouvé au banc d'écran en tapant une durée **chiffre par chiffre**. Chaque frappe pose
une intention d'écriture et déclenche une vidange ; l'une d'elles part sur le réseau pendant
qu'une autre se pose. La suite, en quatre temps :

1. la vidange prend une **copie** de l'entrée (trois séries) et part ;
2. pendant l'aller-retour, un geste pose la **même clé** avec une intention plus récente
   (quatre séries) — la compression remplace le contenu de l'entrée ;
3. la requête revient, **réussie** ;
4. `retirer(clé)` jetait l'entrée **entière**, donc la quatrième série avec.

> **La série n'était pas perdue sur l'appareil — le brouillon la gardait — mais elle ne montait
> plus JAMAIS, et l'état de synchronisation affichait « À jour ».** Une perte silencieuse,
> c'est-à-dire exactement ce que la file existe pour empêcher.

**Le défaut est antérieur au chantier 25** : chaque caractère d'un champ pose déjà une
intention, donc « 122,5 » ouvrait la fenêtre cinq fois depuis le chantier 22.

> ⚠️ **Pourquoi aucun banc ne l'avait vu : il saisissait par `fill()`**, qui pose la valeur
> d'un bloc et n'émet qu'UN événement. **Personne ne tape comme ça.** Un humain émet un
> événement par caractère. Le banc tape maintenant pour de vrai.

**La garde :** chaque pose incrémente une `version` sur l'entrée, et on ne retire que si
l'entrée est restée **celle qu'on a envoyée**. Sinon elle reste en file, et le tour suivant
l'envoie.

### 7 sexies.1 Ce qui ne bloque jamais une séance — 26-28/09/2026 (#324, #329)

> **Une séance, ses séries, ses paris et leurs observations finissent toujours en base, sans attendre « Terminer ».** Tant qu'ils n'y sont pas, ils n'existent que sur l'appareil — et un appareil qui perd ses données locales les perd avec eux.

- **Le refus « une seule séance en cours »** (`23505` sur `sessions_une_seule_en_cours`) **n'est pas définitif** : la file referme les autres séances en cours de l'utilisateur (la règle non destructive du chantier 36), puis renvoie aussitôt la séance, et ses séries et ses paris derrière elle. Les autres `23505` restent définitifs. Au démarrage, les entrées déjà bloquées sur ce refus sont débloquées.
- **Au démarrage, la séance en cours en base est vérifiée avant la synchronisation complète**, et « Démarrer » attend cette vérification : une séance ouverte ailleurs est reprise avant qu'une autre puisse être lancée.
- **Un pari et son observation sont deux entrées distinctes** : l'observation part **après** la création de son pari ; reposée, elle passe en fin de file, derrière les séries qu'elle désigne.
- **Un envoi qui ne touche aucune ligne n'est pas un succès** : il est retenté. **Pour une observation, il ne bloque jamais la file** (précisé le 30/09/2026, #336) : elle passe « en attente », les entrées suivantes partent, et elle repart après chaque envoi réussi. **Une observation orpheline** (son pari n'existe pas) **est abandonnée** quand sa séance n'a plus aucune autre entrée dans la file : un pari ne s'écrit jamais après coup, son observation n'a plus d'objet.
- **Un refus parce que la série observée n'est pas (ou plus) en base** (`23503`) **n'est pas définitif** : l'observation attend sa série, sans arrêter la file.
- **La copie locale ne tient une observation pour posée qu'une fois la base d'accord.**
- **Le filet : à « Terminer »**, chaque observation portant sur une série encore validée est renvoyée (l'envoi est idempotent).
- **Revenir sur l'app ne relit jamais rien du disque** (décidé le 30/09/2026, #337) : au retour au premier plan, le même compte met à jour sa session, synchronise, envoie la file, et redessine seulement si aucun écran d'édition n'est ouvert — **ni la séance, ni la file, ni les paris, ni le brouillon ne sont relus**. Seule la première entrée, ou l'entrée d'un autre compte, charge tout depuis le disque. *(Le 29/09 : chaque déverrouillage relisait la file et la séance ; un pari ou une série validés pendant la lecture disparaissaient.)* **Hors périmètre, noté** : chaque retour au premier plan relance encore une synchronisation qui peut ramener tout l'historique (coût en données et en batterie) — une synchronisation incrémentale est un chantier à part.

*(Le 26/09 : après deux 409, une séance entière est restée onze minutes sur l'appareil, partie seulement à « Terminer ». Le 27/09 : l'observation d'une série est partie avant la création de son pari — zéro ligne touchée, comptée comme faite —, puis un nouvel essai a été refusé parce que la série venait d'être dévalidée, et jeté ; revalidée, la série n'a jamais été observée.)*

### 7 sexies.2 Ce qui ne reste jamais dans la file — audit du 16/10/2026 (chantier 117)

- **Une séance abandonnée ou supprimée emporte tout ce qui dépend d'elle** : ses séries, ses paris, son journal des records, les observations de ses paris et celles qui désignent une de ses séries. Sa suppression ne voyage que si elle était déjà montée. *(Audit du 16/10, 06 #2 : abandonnée hors ligne, une séance laissait son pari dans la file ; la base le refusait — sa séance n'existe pas — et « 1 envoi refusé » ne partait plus jamais.)*
- **Un pari, ou le journal d'une séance, refusé parce que sa séance n'existe plus** (`23503` sur la clé vers `sessions`, alors que la file n'a plus rien à monter pour elle) **sort de la file**, avec l'observation de ce pari : un pari ne s'écrit jamais après coup. Une autre clé (l'exercice, la série) reste un refus ; une série n'est jamais jetée sur ce motif (c'est une saisie, pas une déduction) ; un lot du remplissage du journal non plus (il porte plusieurs séances).
- **Une colonne, une table ou une fonction que la base n'a pas encore** (une PR fusionnée avant sa migration : `PGRST204`, `42703`, `PGRST205`, `42P01`, `PGRST202`, `42883`) **est un refus, pas une coupure** : l'entrée est marquée « refusée », elle se voit, et elle ne retient que ce qui dépend d'elle — son identifiant (la séance et ses séries), puis, de proche en proche, les entrées dont `depend` la désigne (ses paris, et l'observation de chaque pari, qui partage l'identifiant du pari). **Jamais une autre séance, ni une entrée qui ne dépend pas d'elle** (un objectif, un choix de zone, un geste social refusé ne retient aucune séance, et inversement). Ce qui dépend d'elle reste derrière elle, dans l'ordre de pose. L'attente d'une observation (`23503` ou `TH000`, §7 sexies.1) est une autre règle : elle ne concerne que l'observation elle-même. *(Audit du 16/10, 06 #4 : ces codes passaient pour temporaires, la vidange s'arrêtait sur eux et toutes les entrées suivantes, séances comprises, restaient sur le téléphone jusqu'à la migration.)*
- **Ces refus-là sont retentés à chaque ouverture de l'app** : la migration lancée, l'entrée monte sans un geste. Les autres refus (contrainte, RLS, clé étrangère) ne le sont pas : ils échoueraient à l'identique.
- **Un refus n'arrête plus la vidange** : l'entrée marquée est dépassée, les suivantes partent dans la même vidange. Seule une erreur qui se réessaie (le réseau, un serveur indisponible) l'arrête.
- **Une entrée d'une table que la file ne sait pas écrire est refusée** (`TH001`), jamais comptée comme envoyée : elle reste, elle se voit, et elle est retentée à l'ouverture (une version de l'app qui connaît la table l'enverra). *(Audit du 16/10, 06 #17 : elle « réussissait » sans rien écrire et sortait de la file.)*
- **La file appartient à son compte, et elle lui est rendue.** Quand un autre compte entre sur l'appareil (la session du précédent a expiré, sans « Quitter »), le cache est vidé **sauf la file du compte qui part**, gardée à part sous son identifiant, dans la même transaction ; quand ce compte revient, sa file lui est rendue et part. **Seul « Quitter » explicite vide une file** — y compris celles gardées pour un autre compte, que sa fenêtre compte (« 1 séance pas encore envoyée… »). *(Audit du 16/10, 06 #6 : un autre compte qui se connectait effaçait sans un mot les séances pas encore montées du précédent.)*
- **Ce qui attend hors de la file appartient aussi à son compte** (16/10/2026, chantier 118, suite de 117) : la réponse de profil pas encore envoyée (avec la ligne de profil en cache qu'elle complète) et les messages du groupe écrits hors ligne sont gardés de même sous l'identifiant du compte qui part, dans la même transaction, et rendus quand il revient. Rien n'est gardé quand rien n'attend. **« Quitter » les compte** — les messages du groupe en attente comme ce qui est gardé pour un autre compte — avec les autres changements (« Des changements pas encore envoyés. ») ; réseau présent, les messages partent d'abord, avec la file et le profil.
- **La base de l'appareil ne fait jamais attendre l'app.** Une page restée ouverte avec une version plus ancienne de la base locale (un autre onglet) bloquait l'ouverture de la nouvelle, sans fin, et l'app ne posait aucun écran. Désormais chaque page ferme sa connexion dès qu'une autre en demande une version plus haute ; et une ouverture toujours bloquée au bout de 3 s est abandonnée : l'app démarre sur le réseau, sans la base de l'appareil pour cette ouverture, et le dit (« Données de l'appareil indisponibles : ferme l'autre onglet de l'app »). *(Audit du 16/10, 06 #7 — vérifié en navigateur réel : avant, la seconde ouverture restait bloquée ; après, elle passe.)*
- **Une série effacée sur un autre appareil quitte aussi ce cache** (synchronisation). L'incrémental des séries (`created_at`, `modifie_a`) ne voit pas une suppression ; le compte la voit : hors de ce qui attend dans la file, le cache est le serveur plus ce qui a été effacé ailleurs, donc un **surplus** (séries en cache des séances que le serveur rend, hors file, moins le compte du serveur, relu après la liste) est le nombre de séries effacées ailleurs. Sans surplus, rien n'est relu. Avec un surplus, l'app relit les seuls identifiants des séries (`id`, `session_id`) **par lots de 50 séances, des plus récentes aux plus anciennes**, et s'arrête dès qu'il est résorbé : une série d'une séance du lot, absente du serveur **et** dont la séance n'attend rien dans la file, quitte le cache (et ses lignes du journal des records avec elle). **Une série locale pas encore envoyée n'est jamais retirée.** Tant qu'une séance attend dans la file, le compte du serveur porte ses séries déjà montées et le surplus se sous-estime — jamais l'inverse : le reste se rapproche à la synchronisation qui suit son envoi. Une série montée d'ici pendant la lecture suspend le rapprochement jusqu'à la synchronisation suivante. Coût : ~100 Ko par lot, ~2,6 Mo au pire pour tout l'historique, une fois, après une suppression ailleurs — jamais les 15 Mo d'une passe complète. *(Audit du 16/10, 06 #1 : une série retirée par une correction sur le téléphone B restait à vie dans le cache du téléphone A ; un cache plus grand que le serveur passait pour complet.)*
- **Les séries se lisent AVANT la liste des séances** (delta du 21/11/2026, diagnostic « 32 séries manquantes »). `synchroniser` lit d'abord les deux comptes (un plancher), puis les séries (`seriesDepuis`), puis la liste des séances (`toutesLesSeances`). `sets.session_id` est une clé étrangère NOT NULL vers `sessions` (SCHEMA-REEL) : une série lue a sa séance en base, donc dans la liste lue ENSUITE. Dans l'ordre inverse, une séance créée et montée entre les deux lectures (un autre appareil, une synchronisation gelée en arrière-plan, une première passe longue) n'était pas dans la liste ; `purgerSeriesOrphelines` jetait ses séries alors que le curseur les avait dépassées ; `attendu` restait périmé, `doitReprendre` désarmé, et le cache restait amputé, curseur au maximum. Le seul cas où une série lue a sa séance absente de la liste est une séance SUPPRIMÉE entre les deux lectures : le compte des séances, lu en premier, dépasse alors la liste, la liste est « incertaine » et la purge s'abstient ; la synchronisation suivante, à comptes cohérents, purge à bon droit. **`VERSION_SYNC` passe à 6** : une passe complète, une fois, pour les appareils déjà touchés. *Non couvert (PR à part) :* le rapprochement d'un DÉFICIT du magasin (le filet symétrique du surplus de 117), et la pagination par `id` (uuid aléatoires) qui peut sauter une série insérée pendant une passe complète. Gardes : `tests/unit/v2-sync-rapprochement.test.js` (ordre de `app.js`, comportement), `tests/unit/v2-sync.test.js` (5 → 6, une seule passe), banc `synchro-ordre`.
- **Une série sautée par la pagination revient au cache — le filet du déficit** (delta du 21/11/2026, symétrique du surplus de 117 ; `Sync.deficitDeSeries`, `Sync.seriesAbsentes`, `Donnees.seriesParIds`, `completerSeriesDuServeur`). `paginerParCle` pagine par `id` (uuid aléatoires) AVEC le filtre incrémental : une série insérée pendant la pagination avec un `id` inférieur à la page en cours est sautée, alors que le curseur avance au maximum ; une ligne insérée en SQL avec un `created_at` ancien ne repasse jamais non plus. Le détecteur est le compte : le **déficit** est le compte du serveur moins les séries du cache des séances que le serveur rend, **protégées comprises** (une série locale pas encore envoyée gonfle le cache : le déficit se sous-estime, jamais l'inverse). Joué après le rapprochement du surplus, seulement quand la liste est complète, et seulement si le compte lu AVANT la liste ET le compte relu APRÈS le voient. L'app relit alors les seuls `id, session_id` des séances, par lots de 50, des plus récentes aux plus anciennes, jusqu'à ce que les absentes couvrent le déficit, puis télécharge **les seules séries absentes**, par identifiant (paquets de 100). Une série d'une séance qui attend dans la file n'est jamais rendue au cache. **Le curseur n'est jamais remis à zéro** (un déficit durable d'une autre cause coûterait 15 Mo à chaque synchronisation) ; une lecture qui échoue n'emporte pas la synchronisation. **Le filet ne joue pas tant qu'une séance attend dans la file, SUPPRESSIONS COMPRISES** (`Attente.uneSeanceAttend`, contradicteur de #743) : une séance supprimée ici dont la suppression n'est pas partie existe encore sur le serveur et reviendrait avec ses séries ; et le déficit dû à une séance en file (une correction en échec) relirait tout l'historique à chaque synchronisation. Il reprend à la synchronisation qui suit la vidange. **Dette prouvée (S3 du contradicteur) : un surplus et un déficit de même taille s'annulent** — une série effacée ailleurs (restée dans le cache) et une série sautée (absente du cache, sous le curseur) donnent un compte égal au cache : ni le rapprochement du surplus (117) ni le filet ne jouent, la première reste, la seconde manque ; non corrigé ici (`tests/unit/v2-sync-filet.test.js`, dernier bloc). Quand la série sautée est masquée par une série montée de l'autre côté de la page, le compte lu au départ ne voit pas encore le trou : la synchronisation suivante le répare. Gardes : `tests/unit/v2-sync-filet.test.js` (scénarios 1 et 4 du contradicteur de #742, le compte de prod — 32 séries absentes avant le curseur —, garde de texte d'`app.js`), banc `synchro-filet`.

---

## 7 quater. La page d'exercice — une seule, atteinte de partout

> **ÉTAT AU CHANTIER 40 (16/09/2026) — livrée, avec trois manques nommés.**
>
> Sont en place : la page unique et ses trois portes d'entrée (nom d'exercice en séance, nom
> d'exercice au détail, ligne de Progression), le bandeau de séance et « Reprendre », les deux
> sous-onglets et leurs URL, la fiche des records, la table par nombre de répétitions avec ses
> lignes déduites, et l'historique par jour.
>
> **Ne sont PAS en place, et ce n'est pas un oubli :**
>
> 1. **La courbe et ses cinq vues** (Charge · Meilleure série · Reps totales · Tonnage · 1RM
>    estimé), avec son sélecteur de période. Ce sont **cinq grandeurs neuves**, dont une —
>    « 1RM estimé » — qui est du moteur, et le moteur est hors périmètre (`CADRAGE-V2` §2 ter).
>    Le chantier 40 ne demandait que quatre lectures, toutes existantes.
> 2. **La table par nombre de SÉRIES sur `temps`** (« la plus longue en une série, en deux, en
>    trois »). La phrase se lit de deux façons — le plus long maintien cumulé sur N séries, ou
>    le plus long N-ième maintien — et on n'invente pas une spec. Sur `temps`, la page montre
>    la meilleure série et pas de table.
> 3. **La colonne d'effort dans l'historique** (RPE ou reps restantes, par série). L'historique
>    **réutilise `rendreBloc`**, le rendu du détail de séance, comme le chantier 40 le
>    demandait ; ce rendu n'a pas de colonne d'effort. L'y ajouter changerait aussi le détail
>    de séance — un autre chantier, pas celui-ci.

Décision du 11/09/2026. Le §2.8 dit qu'un tap sur le nom d'un exercice donne son historique.
Cette page est maintenant définie.

> **Une seule page d'exercice, atteinte depuis la séance, depuis Progression, depuis une carte
> de séance.** Une implémentation, un comportement, et le bouton retour ramène d'où l'on vient
> — le routeur le fait déjà.

### 7 quater.1 Le bandeau de séance

Quand on y arrive **depuis une séance en cours**, un bandeau la garde visible en haut :
« Pecs – Dos · en cours » et un bouton **Continuer la séance** (20/11/2026 ; avant : « Reprendre »). On consulte sans avoir l'impression
d'avoir quitté.

### 7 quater.2 Deux sous-onglets, pas quatre

| Onglet | État |
|---|---|
| **Résumé** | courbe et ses cinq vues · records · table par nombre de répétitions |
| **Historique** | les 20 dernières séances, puis « voir plus » |
| **Comment faire** | *Ajouté le 17/10/2026 (prompt 125)* : la matière existe depuis `v2_097` (lancée sous le nom v2_092) — chaque exercice du catalogue a sa description en étapes (§7 quater.5). Toujours aucune image : aucune n'est licenciée |
| ~~Classement~~ | c'est le social, explicitement en dernier (`CADRAGE-V2` §2 quinquies) |

> **Ajouter un onglet plus tard ne coûte rien ; un onglet vide coûte la confiance.**

### 7 quater.5 Comment faire — décidé le 17/10/2026 (prompt 125)

Le troisième sous-onglet, après Résumé et Historique, comme le « How to » de Hevy. Maquette validée :
`maquette-comment-faire-v1.html`.

- **Ce qu'il montre** : une fiche (Matériel ; « Travaille » : les muscles principaux ; « Aussi » : les muscles
  secondaires — les libellés existants, `Profil.libelleEquipement` et `Semaine.libelleMuscle`), puis **les étapes
  numérotées**. Une ligne absente ne s'affiche pas : une mobilité, sans muscle, n'a que son matériel. Les muscles
  stabilisateurs restent hors de l'écran.
- **Le texte vient de la base, mot pour mot** (`exercises.description`, une étape par ligne, 3 à 6 lignes — contrainte
  `exercises_description_ok`) ; l'app ne fait que **numéroter**. Aucune phrase de cet onglet n'est écrite par l'app.
- **Pas d'onglet vide** : un exercice sans description (un exercice personnel) garde ses deux onglets.
- **L'onglet ouvert** : Résumé, comme avant. **Une exception** : un exercice **sans aucune séance** s'ouvre sur
  « Comment faire », s'il a une description — son Résumé n'aurait rien à montrer.
- **Son adresse** : `/exercice/<slug>/comment`, comme `/exercice/<slug>/historique`. Une adresse « comment » sur un
  exercice sans description ouvre le Résumé.
- **Hors de portée** : la page d'exercice d'un ami (`/a/<pseudo>/exercice/<slug>`) ne change pas.

**Le catalogue lu par l'app** (même prompt). `Donnees.tousLesExercices` lit aussi `nature`, `description` et `actif`.
**Un exercice désactivé (`actif = false`) n'entre pas dans le catalogue de l'appareil** : il n'est donc proposé nulle
part (recherche, « Remplacer », frères, générateur). C'est sûr tant qu'**on ne désactive jamais un exercice déjà
utilisé** : toute migration qui désactive un exercice vérifie d'abord qu'aucune série, routine, zone, mode, record,
pari, objectif ni alias ne le cite (cinq doublons désactivés au 17/10/2026, zéro référence). `nature` est lue pour le
chantier du coach au poids du corps et en durée ; aucun écran ne la lit encore.

### 7 quater.6 Ton échelle — décidée le 21/10/2026 (chantier B, prompt 127)

Demandé par une pratiquante de street : « voir où j'en suis et quel est le prochain palier ». Maquette validée :
`maquette-echelle-page-v1.html`. La carte ne calcule rien : elle montre l'échelle du catalogue (MOTEUR §9.17 bis),
les faits et la marche suivante.

- **Où** : sur la page de chaque exercice qui a une échelle, onglet Résumé, **en tête**. Un exercice sans échelle : rien
  ne change.
- **Les marches** : du plus difficile (en haut) au plus facile (en bas), avec leur rang ; plusieurs exercices d'un rang
  sur une ligne, séparés par « · » ; une habileté porte la mention « habileté ». La marche de la page est soulignée ;
  **chaque marche se touche et ouvre sa page**.
- **Ta marche** : le plus haut rang où tu as au moins une série de travail (les faits de `faits.js`), en ambre, mention
  « ta marche ». Aucune : pas de « ta marche », ni de suivante, ni de phrase.
- **Ton meilleur** sur chaque exercice fait : le meilleur que l'app affiche déjà pour lui (reps, lest × reps, aide ×
  reps), par le formateur unique, avec sa date (« mardi » sur 7 jours, sinon le mois).
- **La suivante** : la marche suivante de ta marche (l'exercice de ta marche fait le plus récemment, si le rang en a
  plusieurs), mention « la suivante ». **Sa phrase** reprend la condition de la carte, sans calcul nouveau :
  - le lest : « La suivante : Tractions Lestées. Je te la propose quand tu tiens 8 reps sur toutes tes séries, deux
    séances de suite. Ton meilleur : 7 reps. » (le seuil : le haut de la zone et 8 reps) ;
  - une marche qui s'ajoute : « La suivante : Pompes Négatives. Je te la propose quand tu tiens 15 reps sur toutes
    tes séries, deux séances de suite. Elle s'ajoute : tu gardes Pompes à Genoux. » (le seuil : le haut de la zone et
    8 reps ; zone inconnue : « le haut de ta zone, et au moins 8 reps, ») ;
  - une habileté : « La suivante : Tractions Archer. Une habileté : je ne te la propose pas, c'est toi qui choisis
    quand l'essayer. Tu peux l'ajouter à une séance comme n'importe quel exercice. »
- **En « Juste un carnet »** (ou l'exercice en Entretenir) : les marches et les meilleurs, **sans phrase**.
- Jamais de date prédite, de comparaison à une autre personne, ni de « bravo ».
- *Ajouté le 23/10/2026 (145)* : la semaine écoulée des exercices d'échelle se lit aussi en tête de Saisie (§7 quater.7).

### 7 quater.7 Tes échelles cette semaine — décidée le 23/10/2026 (prompt 145)

Demandé par une pratiquante de street (21/10) : « un bilan simple de la semaine comparé à la précédente, avec une
suggestion ». Décidé le 23/10 : **pas de bilan de semaine pour la muscu** (une semaine contre l'autre est surtout du bruit
et pousse à lire de l'assiduité) ; pour les exercices **à marches**, la semaine a du sens. Une carte, **seulement pour les
échelles**, qui ne calcule rien de neuf : elle lit « Ton échelle » (§7 quater.6). Maquette validée le 23/10/2026 :
`v2-atelier/maquettes/maquette-semaine-echelles-v1.html`.

- **Où, quand** : en tête de Saisie, au-dessus des cartes. Elle dit la semaine **écoulée** (lundi → dimanche qui précède celle
  d'aujourd'hui, heure locale), tous les jours de la semaine. **Seulement** s'il y a au moins une série de travail d'un
  exercice d'échelle cette semaine-là ; jamais pour les barres ; sinon, pas de carte. Jamais pendant une séance.
- **Par échelle travaillée** (celle travaillée le plus récemment d'abord) : son nom et « ta marche : <exercice> »
  (`Modele.vueEchelle`) ; la meilleure série de travail de la semaine sur cet exercice et, en gris, celle de la semaine d'avant
  (absente si rien), par le formateur unique ; **« nouvelle »** quand la première série de travail de la vie sur un rang plus
  haut que tout ce qui précédait la semaine a été faite (« Première fois : … · avant : <ancienne marche>, … ») ; **la suivante**
  (`Moteur.phraseDeLaSuivante`, option `court` : la même condition, sans « Je te la propose » ni « Ton meilleur ») ;
  **deux ronds** (`Moteur.rondsDeLaSuivante`, la plus ancienne des deux dernières séances d'abord), pleins pour chaque séance qui
  a tenu la condition de la carte « marche suivante » ; **quand la condition n'est pas tenue**, les reps des séries de la
  semaine sur l'exercice de départ (« Cette semaine : 9, 9, 9, 6. ») ; au-dessus d'une habileté, la phrase « habileté », sans
  ronds.
- **Le toucher** : la carte ouvre « Ton échelle » de l'exercice de ta marche (avec plusieurs échelles : celle de la première).
- **Jamais** : le nombre de séances, les heures, une date prévue, une flèche, du rouge, une comparaison à quelqu'un. En « Juste
  un carnet » (ou l'exercice en Entretenir) : les marches et les séries, **sans** phrase ni ronds ni reps de la condition.
- **Câblage** : le fait `faits.echellesDeLaSemaine` ; la vue `Modele.vueEchellesDeLaSemaine` ; l'app (`vueCarteEchelles`) ;
  `Rendu.rendreCarteEchelles` ne calcule rien.

### 7 quater.3 La table par nombre de répétitions

**Même périmètre que le record** (MOTEUR §9.23) : pour une machine, une poulie, des haltères ou la Smith, la table se
lit sur les 12 derniers mois, avec la même fonction que la médaille, et l'affiche (« sur 12 mois ») ; à la barre et au
poids du corps, depuis toujours. Une page ne montre jamais deux périmètres pour un même record (précisé le 06/10/2026,
#371). Les séances plus anciennes restent dans l'historique.

**C'est elle qui dit le niveau réel** — « mon record c'est 140 » ne veut rien dire sans le
nombre de répétitions.

> ⚠️ **Ne vaut que pour `charge_reps` et `reps`.** Sur `temps`, la table est **par nombre de
> séries** — la plus longue en une série, en deux, en trois. Sur `distance_temps`, il n'y a
> pas de table : ces exercices sont hors du périmètre du moteur (§3 ter.3).
>
> *Précisé le 16/10/2026 (audit du 16/10, E5)* : sur `temps` et `distance_temps`, **aucune section « PAR NOMBRE DE
> RÉPÉTITIONS »** (pas même un titre au-dessus de « pas de table ») ; la meilleure série porte le libellé de sa mesure
> (« Plus longue durée » ; « Record de reps » au poids du corps ; « Record de charge » sur `charge_reps` —
> `THModele.affichageDeMesure`), et la phrase dit « Cet exercice se mesure en durée : le coach ne le suit pas. » —
> ni « palier », ni « hors du moteur ».

> **Affichage brut, lignes déduites grisées.** On voit ce qu'on a réellement fait, et ce qu'on
> pourrait revendiquer, visuellement distingué.

Une ligne est **déduite** quand un meilleur résultat existe à plus de répétitions : qui a fait
80 × 15 a forcément pu faire 80 × 14. Grisée, en italique, marquée « déduit ».

Mesuré sur le développé couché du compte A : **une seule ligne déduite sur quinze**, celle des
14 reps. Le brut y donnerait 42,5 kg de février 2024 alors qu'il a fait 80 × 15 en juillet
2025.

**La date de chaque record est affichée, et elle change la lecture** : le record à 8 reps
(110 kg) date de novembre 2025, celui à 6 reps d'hier. Sans la date, on ne sait pas lequel est
à jour.

La ligne de la **cible courante** est mise en avant.

### 7 quater.4 L'historique

Les **20 dernières séances**, puis « voir plus ». Chacune avec **toutes ses séries** : chauffe
en retrait, tentative marquée `✕`, effort en RPE **ou** en répétitions restantes selon ce qui
a été saisi.

Plus ~~le **repos moyen**,~~ la **note de séance** s'il y en a une, et le **titre de la séance**,
qui mène au détail complet pour qui veut le contexte des autres exercices.

> **Le repos moyen n'est jamais affiché — audit du 16/10/2026 (E3), décision d'Aurélien du
> 16/10 (D8) : « le repos moyen ne s'affiche plus tant qu'il n'est pas un vrai repos ».** Ce
> paragraphe contredisait MODIFICATEURS-SERIE §4 (« enregistré, jamais affiché ») ; §4 gagne.
> `repos_s` reste enregistré, inchangé.

**Un record atteint ce jour-là est signalé** — c'est ce qui donne envie de défiler.

---

## 7 septies bis. L'effort visé — « réserve N » — décidé le 24/10/2026 (chantier 154)

- **Pendant une semaine allégée ou une décharge** (24/10/2026, décision d'Aurélien, chantier 165) : ni « réserve N » dans l'en-tête, ni « Il t'en restait combien ? » sous la dernière série. Une réserve notée là ne compte jamais. La feuille « Pourquoi » dit « Décharge, semaine k sur N » (décharge planifiée) ou « Semaine allégée » (carte acceptée).

Maquette : `maquette-effort-vise-v1.html` (elle fait foi pour les textes). Détail de la règle : MOTEUR §9.26.

- **Où les puces et l'étiquette vivent (25/10/2026, décision d'Aurélien — 169)** : seulement là où la règle peut jouer (MOTEUR §9.26, `effortViseEligible`, la même fonction que le moteur) : **pas au poids du corps (palier 0), pas avec une aide (palier < 0)** — ni « réserve N » ni « Il t'en restait combien ? ». Sous le bas de la zone, les puces restent (la série peut changer) et la phrase se tait. Sur un exercice dont la dernière ligne du coach est un test, l'étiquette dit la visée du test (V − 1). La garde dit sa sortie : « …On garde 30 kg : encore une fois au haut de ta zone et je teste plus lourd. »
- **L'en-tête de l'exercice** : la première ligne de la consigne est suivie de l'étiquette « réserve N » (grise, au contour ; jamais jaune : le jaune est la voix du moteur). Une fois par exercice, **jamais sur chaque ligne**. Rien en « Juste un carnet », en Édition, sans consigne, sur une durée, une distance, une dégressive.
- **Le geste** : sous la **dernière série de travail validée**, quand toutes les lignes de travail de l'exercice sont validées, les puces « Il t'en restait combien ? » **0 · 1 · 2 · 3 et +** et « Passer ». Elles écrivent le ressenti de cette série (comme la feuille de l'effort). « Passer » ne se retient que pour la séance en cours et n'écrit rien. Une série qui a déjà un ressenti ou un RPE : pas de puces. L'écran ne décide rien : il lit `x.effortVise` du plan.
- **La phrase** : après la réponse, sous la série, en gris, la phrase du coach quand la règle a parlé (MOTEUR §9.26) ; sinon rien. La question de réserve de la carte de repos (§17.2 bis) reste ce qu'elle est : elle écrit le même ressenti, sur la même série.

## 7 octies. Gestes sur une séance — manquants, constaté le 13/09/2026

**Aucun des quatre gestes que toute application de suivi propose n'existe.**

| Geste | État | Note |
|---|---|---|
| **Supprimer** | absent | **le plus urgent** — deux séances ont dû être supprimées en base le 13/09 parce que l'app ne sait pas le faire |
| **Modifier** | absent | corriger une séance passée |
| **Refaire** | absent | voir ci-dessous |
| **Partager** | absent | social, donc en dernier |

> **« Refaire » ne copie pas dans l'historique : il démarre une nouvelle séance** avec la même
> structure. C'est une **troisième entrée vers la saisie**, à côté de la routine et de la
> séance vide (§1).
>
> Le mot « copier » induit en erreur — il laisse croire qu'une séance est dupliquée dans le
> journal. **« Refaire cette séance »** dit ce que ça fait.

Conséquence utile : comme c'est un **démarrage**, il reprend la structure et **les notes**,
jamais les charges. Même règle qu'une routine — le moteur décide des charges (§1, §7 septies.1).

### 7 octies bis. La barre de la séance en cours — décidé le 08/10/2026

> **Pendant la séance, le temps et « Terminer » restent sous les yeux.** Le bandeau du haut de la séance (titre,
> durée, séries de travail, « Terminer ») était dans le flux de la page : il disparaissait dès qu'on descendait, et
> ses minutes ne se rafraîchissaient qu'à la prochaine mise en page. Il devient une **barre collée en haut** de
> l'écran de séance (`position: sticky`, jamais `fixed` : elle reste dans le flux et ne couvre rien).

- **Contenu, rien d'autre** : le titre ; la **durée écoulée**, qui **avance seule** (rafraîchie à la minute, sans
  second minuteur concurrent de celui du repos) ; le **nombre de séries de travail** (`compte.travail`, jamais les chauffes : chantier 39, C1) ;
  « Terminer ». Au-delà d'une heure : « 1 h 12 ». Le chronomètre de repos reste en bas, inchangé.
- **« Terminer » ne change pas de comportement** : un tap ouvre la feuille de confirmation existante. Ni appui long,
  ni confirmation retirée. En correction d'une séance passée, la barre dit « Modification » et n'a pas de durée.
- **Rien d'interactif sous la barre** (la règle du chantier 24, mesurée à l'écran) : un champ qui prend le focus, un
  exercice déplacé, « + Série » ou « Ajouter un exercice » ne passent jamais sous elle (`scroll-margin-top`
  mesuré sur la barre, comme les barres du bas).
- **Aucune information n'est retirée de l'écran** : tout le texte visible de la séance avant la barre l'est après.
  Le mode sélection (« Grouper avec… ») et le mode « Modifier » gardent leur remplacement du bandeau (§5.3, §5.7) :
  la barre ne contient jamais « Terminer » pendant qu'on choisit avec qui grouper.
- Les autres onglets gardent leur signalement de séance en cours (§7 nonies) : cette barre n'y est pas.

---

## 7 nonies. Le bandeau de séance en cours — décidé, câblé (chantier 45)

> 🔧 **Mise à jour du 04/11/2026 (243).** Le bandeau est câblé : `Rendu.rendreBandeauReprise` est appelé par `app.js` pour la
> séance en cours et pour le brouillon de routine. Le texte ci-dessous est l'état du 17/09 (« emplacement toujours non
> tranché » y est périmé) ; le code fait foi.
>
> 🔧 **Mise à jour du 17/09/2026 (chantier 45).** Le composant existe :
> `Rendu.rendreBandeauReprise`, écrit pour le brouillon de routine (§7 octodecies.3) et
> **conçu pour servir aux deux**. Ce qui varie est donné par l'appelant — le quoi, le sujet,
> l'ancienneté, le libellé de la seconde action. Il reste à la séance : décider l'emplacement
> (ci-dessous, toujours non tranché), calculer le sujet et l'ancienneté depuis `seance.debut`,
> câbler « Reprendre » et « Terminer », et poser la pastille sur l'onglet S’entraîner.

> **Mise à jour du 23/12/2026** (`deltas/2026-12-23-fiche-de-routine.md`) : la séance a son adresse, `/en-cours`. L'onglet Programme ne la rouvre plus : il montre les
> routines, en lecture, avec une ligne « Reprendre › » en tête.

Une séance en cours survit à tout (chantier 22) et se reprend au lancement. Mais **c'est
l'utilisateur qui va la chercher** dans l'onglet S’entraîner.

> **Un bandeau la signale : titre, durée écoulée, séries validées. Deux actions — reprendre,
> ou terminer.**

**Pourquoi un bandeau plutôt qu'une ouverture forcée sur la séance :** ouvrir de force suppose
qu'on sait ce que veut l'utilisateur. Un bandeau montre et laisse choisir.

Et il **règle le problème du seuil sans en fixer un** : une séance ouverte depuis trois jours
affiche « depuis 3 jours », ce qui se lit tout seul comme un oubli.

**Emplacement — non tranché.** En tête de l'onglet Séances (on peut le rater en ouvrant
Progression), ou au-dessus de la barre d'onglets sur tous les écrans (toujours visible, mais
un rang permanent tant qu'une séance est ouverte). Le second existe déjà dans la maquette de
la page d'exercice et ne gênait pas.

Une **pastille sur l'onglet S’entraîner** l'accompagne dans les deux cas.

---

## 7 quaterdecies. L'éditeur de routine — reps et repos sur la carte

Constaté sur device le 15/09/2026, après le chantier 41. **Livré au chantier 42 (16/09/2026).**

> **« C'est moins intuitif qu'avant de faire une routine. »**

### 7 quaterdecies.1 Les reps visées se saisissent sur la carte

Aujourd'hui il faut **ouvrir la feuille des paramètres** pour remplir un champ qu'on remplit
toujours. C'est un geste de trop sur le geste le plus fréquent de l'écran.

> **Le champ des reps visées vit sur la carte, à côté des séries.** La feuille garde ce qui est
> occasionnel.

Borne inchangée : `routine_exos_reps_bornees` — NULL, ou entre 1 et 100.

> **CE QUE LA CARTE AFFICHE EST CE QUE LA BASE RECEVRA** — la leçon de la mutation M7 du
> chantier 41, généralisée aux trois réglages.
>
> `series` est **NOT NULL** : une valeur hors bornes s'affiche **ramenée dans la plage**
> (21 → 20), parce que `serieBornee` n'a pas d'autre issue. `reps_visees` et `repos_cible_s`
> sont **NULLABLES** : une valeur hors bornes s'affiche **vide**, parce que c'est `null` que
> `normaliserExercice` écrirait. Afficher le plafond montrerait un nombre que personne n'a
> saisi et que la base ne verra jamais.

### 7 quaterdecies.2 Le repos se saisit en mm:ss, pas en secondes

> 🗄️ **DÉPASSÉ PAR LE §7 sexdecies (chantier 44).** Le repos se choisit
> maintenant à la **molette**, aux deux écrans. Ce qui suit reste vrai du **pavé de
> décalage** — il n'a pas disparu, il a changé d'objet : il sert désormais aux **durées
> d'exercice** (planche, rando, gainage), où la valeur est arbitraire. La borne basse décrite
> plus bas ne se refuse plus à l'enregistrement pour le repos : elle n'est simplement pas dans
> la liste.

**C'est une régression de notre fait**, et l'exemple type de la doctrine du câblage
(`CADRAGE-V2` §2 undecies) :

> **Le pavé de décalage existe depuis le chantier 25** (§3 ter.2 bis). `1` `3` `0` → `1:30`.
> L'éditeur de routine ne l'appelle pas et demande des **secondes brutes**.

Personne ne pense « 90 secondes », tout le monde pense « une minute trente ». La règle existe,
elle n'a simplement pas été branchée.

Borne inchangée : `routine_exos_repos_borne`, 5 à 1800 s.

> **LA BORNE S'APPLIQUE À DEUX ENDROITS, ET CE N'EST PAS UNE DUPLICATION.**
>
> Le **haut** se refuse à la frappe : `poserChiffreDuree` reçoit 1 800 s comme plafond, donc le
> chiffre qui ferait dépasser 30:00 n'entre pas. On n'a jamais besoin de passer par 40:00 pour
> écrire 30:00.
>
> Le **bas** ne le peut pas : pour taper `0:45` il faut passer par `0:04`, qui est sous le
> minimum. Un pavé qui refuse ses états de passage est un pavé où l'on ne peut rien taper. Le
> minimum est donc affaire de `valider()`, à l'enregistrement — et son message parle en mm:ss.

Les heures ne s'affichent jamais ici : `formatChrono` n'écrit le groupe des heures qu'au-delà
de l'heure, et la borne haute est à 30 minutes.

### 7 quaterdecies.3 Écarté — la fourchette de reps

Piste proposée puis abandonnée le 15/09 : saisir « 8 à 12 » plutôt qu'un nombre.

> **Une fourchette est une prescription, et la cible de reps appartient au moteur.** Deux
> sources pour la même décision — si la routine dit 8-12 et que le moteur calcule autre chose,
> aucune règle ne dit lequel gagne.

C'est la doctrine du câblage appliquée à une fonctionnalité plutôt qu'à du code. Et ça
demanderait une migration : `reps_visees` est un entier simple.

**Ne pas reproposer.** Si le besoin revient, il se traitera avec le moteur (chantier 1), pas
dans l'éditeur.

---

## 7 vicies. Réorganiser — un mode, un glissement à la poignée

Arrêté le 17/09/2026 après essai d'une maquette interactive (`maquette-reorganiser.html`).
**Livré au chantier 46 (18/09/2026).**

### 7 vicies.1 Le mode, pas le geste

**Deux entrées** : le menu ⋮, ou un **appui long** sur un bloc. Les deux ouvrent le même mode.

> **Dans ce mode, TOUS les blocs deviennent déplaçables** — pas seulement celui par lequel on
> est entré. On en bouge plusieurs, puis **on enregistre**. Annulable tant qu'on n'a pas validé.

**Réorganiser est rarement un geste isolé** : quand on touche à l'ordre, on bouge plusieurs
choses.

> **C'est le mode Modifier du §5.3, étendu** — il replie déjà les blocs et sert au
> réordonnancement multiple. **Pas un second mode.**

**Trois surfaces** : la séance · l'éditeur de routine · **la bibliothèque** (les routines
elles-mêmes). **Monter / descendre disparaissent**, remplacés par ce mode.

### 7 vicies.2 Le geste — glissement à la poignée

Deux variantes éprouvées au pouce sur maquette :

| | |
|---|---|
| **A — glisser par la poignée** | ✅ **retenu.** Un seul geste continu, on voit le bloc bouger |
| B — taper puis choisir sa place | deux appuis quelle que soit la distance, aucun glissement. Écarté : moins direct |

### 7 vicies.3 Ce qui le rend risqué

> ⚠️ **Le glissement vertical a coûté trois chantiers** sur le bouton retour, et le §5.3 mesure
> qu'à 360 px deux poignées se confondent au pouce.

**La poignée isole le geste** — on ne peut glisser que par elle, donc pas de conflit avec le
défilement. **À vérifier explicitement, sur une liste plus longue que l'écran.**

**Un superset se déplace d'un tenant** (chantier 28).

⚠️ `routines_user_rang_uniq` est un index **unique non différable** : un réordonnancement
passe par des positions en collision. Même piège que `routine_exos_rang_uniq`.

### 7 vicies.4 Migration `v2_043` — appliquée le 17/09/2026

`routines.rang`, avec `routines_user_rang_uniq` sur les non-archivées. **Initialisé sur
l'ordre alphabétique actuel** pour que rien ne bouge au premier rendu.

La bibliothèque n'avait aucun ordre — tri par nom ou par date.

### 7 vicies.5 Ce que l'implémentation a précisé — 18/09/2026

**L'index, relevé en base :**

```
CREATE UNIQUE INDEX routines_user_rang_uniq
  ON routines (user_id, rang) WHERE archivee_a IS NULL
```

`rang` est **NULLABLE et sans valeur par défaut**, borné par `routines_rang_positif`
(`rang IS NULL OR rang >= 0`). Trois conséquences, et chacune est une règle :

- **Sans rang, on passe derrière.** Une routine rangée à la main l'a été exprès ; elle ne se
  fait pas doubler par une inconnue. Le nom ne départage plus que les ex æquo.
- **Une routine neuve prend le rang suivant.** Sans ça, `rang` serait écrit par le
  réordonnancement et par personne d'autre : la bibliothèque trierait une moitié par rang et
  l'autre par nom, ce qui n'est pas un ordre.
- **Les archivées ne se rangent pas.** L'index est PARTIEL : elles sont dehors, deux d'entre
  elles peuvent partager un rang, et leur en écrire un pourrait heurter une active.

**Le rang tampon change d'espace de noms, et c'est la seule vraie difficulté.**
`routine_exos_rang_uniq` porte sur `(routine_id, rang)` : le tampon n'a besoin d'être libre que
dans UNE routine. Ici l'index porte sur `(user_id, rang)` : il doit être libre dans **toutes**
les routines de l'utilisateur. `ordonnerDeplacements` (chantier 28) se réutilise tel quel —
c'est une fonction pure — **à condition que `maxRang` soit calculé sur l'ensemble complet**,
archivées comprises. Réordonner une page d'une liste paginée casserait cette garantie.

**Les flèches ↑/↓ du bloc replié RESTENT.** Ce sont « Monter » et « Descendre » du **menu**
qui fusionnent en « Réorganiser… ». Les flèches sont le chemin accessible au clavier et le
filet quand le glissement rate — c'est la doctrine du glissement latéral, et elle vaut deux
fois ici.

**Deux sorties, et chacune dit ce qu'elle fait.** « Terminé » (bandeau) et « Enregistrer »
(pied) gardent ; « Annuler » jette. Un bouton qui porte le mot « Terminé » et jetterait des
déplacements serait un piège à perte de données.

**Le mode ne traverse pas les écrans.** Il portait déjà un défaut plus ancien — il ne se
refermait JAMAIS, pas même en terminant une séance. Maintenant qu'il porte un ordre **non
enregistré**, le laisser ouvert emporterait des déplacements en attente sur un écran qui ne
sait pas les écrire.

**L'éditeur déplace désormais des BLOCS, plus des voisins.** `echanger(i, i±1)` échangeait deux
exercices : sur un superset, ça en sortait une branche. La séance déplace le bloc entier depuis
le chantier 28 — les deux écrans disaient donc deux choses différentes du même geste, et c'est
l'éditeur qui avait tort. Couper un superset reste possible par « Dégrouper » : **un geste qui
le dit**, au lieu d'un effet de bord du déplacement.

**Le pied s'EMPILE sur la barre de repos, il ne la recouvre pas.** Les deux étaient posés au
même `bottom` et le code jurait qu'ils ne coexistaient jamais — « on ne range pas pendant un
repos ». C'est faux : valider une série arme le chronomètre, et remettre de l'ordre juste après
est le geste le plus ordinaire du monde. Le pied se pose donc à
`calc(--h-onglets + --h-repos)`, et la réserve du bas vaut leur **somme** — la leçon du
§7 sexies : ce qui est `position: fixed` n'ajoute aucune course de défilement, donc ce qu'il
couvre est perdu si la réserve ne le compte pas. *(Trouvé par l'état des lieux du 18/09, pas
par le raisonnement.)*

> ⚠️ **Ce que le banc ne peut pas dire.** Il pilote le geste à la SOURIS (`page.mouse`), dans un
> contexte sans `hasTouch` : `touch-action` n'y est **jamais exercé**. Le banc prouve qu'un
> glissement hors poignée ne déplace rien, et que la liste déborde vraiment de l'écran
> (765 px pour 760). Que le doigt défile au lieu de déplacer, **seul l'appareil le dira**.

---

## 7 octodecies. Le brouillon de routine — persisté, et le tap rebranché

Arrêté le 17/09/2026 après essai du chantier 44.

### 7 octodecies.1 Le constat

Dans l'éditeur de routine, **taper le nom d'un exercice ne fait rien**. Désactivé volontairement
au chantier 43, avec cet argument :

> *« En séance, le tap ouvre la page de l'exercice et la séance survit — elle est persistée. Le
> brouillon d'une routine ne l'est pas : le tap coûterait une routine en cours d'édition, sans
> un mot. »*

**Le raisonnement est juste, la conclusion non.** Il traite la conséquence comme une fatalité.

> **La réponse est de persister le brouillon, pas de retirer le geste.**

Et c'est précisément là qu'on en a besoin : **consulter l'historique d'un exercice pendant
qu'on construit une routine** est le moment où l'on décide combien de séries y mettre.

### 7 octodecies.2 Le brouillon vit sur l'appareil

Aujourd'hui l'éditeur travaille **en mémoire**. Quitter l'écran perd tout ce qui n'est pas
enregistré.

> **Le brouillon s'écrit sur l'appareil à chaque modification**, comme la séance en cours
> depuis le chantier 22.

Partir voir une page d'exercice, tuer l'app, revenir : le brouillon attend.

**L'enregistrement reste explicite.** Le brouillon protège du départ accidentel ; la routine
n'existe que quand l'utilisateur le dit.

> ⚠️ **Local, jamais en base.** Une routine en cours d'édition n'a rien à faire sur le serveur,
> et `routines_nom_court` ou les bornes de `routine_sets` refuseraient un état transitoire — un
> nom vide le temps de le taper, un exercice sans ligne le temps d'en ajouter une.

### 7 octodecies.3 Un brouillon abandonné se signale

**Il ne disparaît pas et ne s'enregistre pas tout seul.** Au retour dans la bibliothèque, un
bandeau : *« Routine en cours d'édition — reprendre ou abandonner ? »*, avec l'ancienneté.

> **C'est le bandeau du §7 nonies, celui de la séance en cours.** Deux endroits, le même
> mécanisme, donc **le même composant**.

Et il règle le problème du seuil sans qu'on en fixe un : un brouillon de trois jours affiche
« depuis 3 jours », ce qui se lit tout seul comme un oubli.

### 7 octodecies.4 Le tap rebranché

Une fois le brouillon persisté, partir de l'écran est sans danger. **Rien ne justifie plus de
garder le geste inerte.**

Même destination qu'en séance : la page d'exercice (§7 quater), avec retour là où l'on était.

### 7 octodecies.5 Ce que l'implémentation a précisé — 17/09/2026

**Un brouillon par routine** (corrigé le 24/12/2026, `deltas/2026-12-24-rien-d-ecrit-ne-disparait.md` ; il n'y avait
qu'une case, et modifier ou supprimer X effaçait en silence le brouillon de Y). Il ne se déverse que dans sa propre
routine : ouvrir la routine X pendant qu'un brouillon de Y attend ne le montre pas, et ne l'efface pas non plus — le
brouillon ne s'écrit **qu'à la modification**, jamais à l'ouverture.

**« Abandonner » demande confirmation.** Un brouillon de trois jours ne s'efface pas au premier
tap d'un bandeau — c'est le pire endroit pour un geste irréversible (§6.2).

**Le nom compte comme une modification.** Il vit dans le DOM et non dans le brouillon jusqu'à
l'enregistrement : sans branchement propre, taper un nom puis quitter le perdrait — et c'est le
tout premier geste d'une routine neuve.

---

## 7 novodecies. Le chronomètre s'arme sur un repos désactivé — DÉFAUT

Constaté sur device le 17/09/2026, après le chantier 44.

```
repos désactivé (NULL)  →  valider une série  →  le chronomètre PART
```

**Il compte sans but.** Un repos à `NULL` ne doit rien armer — c'est écrit au §7 sexdecies.3,
et les tests du chantier 44 le vérifiaient.

> **Donc soit le test ne mord pas, soit le branchement en séance ne lit pas la bonne valeur.**
> À diagnostiquer avant de corriger.

Piste : la distinction `NULL` / zéro. Le chantier 44 a noté que « désactiver est un **geste**,
pas une valeur » — la même confusion pourrait vivre en aval.

### 7 novodecies.1 La cause, mesurée — 17/09/2026

**Ni l'une ni l'autre des deux hypothèses, et la piste était fausse.**

| Question | Mesure | Réponse |
|---|---|---|
| Le test mordait-il ? | `chrono.cible` forcée à 1 s dans `app.js` → **1 916 tests verts** | **Non.** Aucun test n'observait l'armement. |
| Le branchement lisait-il la bonne valeur ? | Le banc affichait « cible — », donc `null` | **Oui.** Il la lisait — et armait quand même. |

**L'armement n'était conditionné par rien.** `demarrerChrono(null)` posait un objet non nul,
donc la barre s'affichait ; et comme `reposFige(null, s)` est faux pour tout `s`, l'intervalle
d'une seconde ne s'arrêtait jamais.

Le test du chantier 44 s'appelait *« un repos désactivé vaut NULL en séance, et n'arme aucune
cible »* et ne vérifiait que le **stockage**. Son nom promettait ce que son corps ne faisait
pas.

> **La décision d'armement vit désormais dans une fonction PURE** (`Seance.cibleArmable`), et
> non dans une condition au point d'appel : c'est la seule forme qu'une mutation peut tuer.

**Et la campagne l'a confirmé par l'autre bout.** Remplacer, au point d'appel, `cibleArmable(cible)`
par `cible` brute donne un mutant qui **survit** — et c'est correct : sur le domaine que ce point
d'appel peut réellement recevoir, les deux fonctions sont la même. `repos_cible_s` est normalisé
en amont (`null` quand il est absent, dans `creer`, `ajouterExercice` et la relecture du cache) et
borné par `definirReposCible` à `null` ou 5-1800. **Zéro, le négatif et le non-numérique n'y
arrivent jamais** — c'est exactement pourquoi la décision se teste là où elle est *énoncée*, et
pas là où elle est *câblée*.

**Et valider arrête toujours le repos précédent.** Sans cible, on ne laisse pas courir celui
d'avant : commencer une série met fin au repos, qu'il y ait quelque chose à compter ensuite ou
non.

### 7 novodecies.2 Ce que ça change pour un exercice sans repos prescrit

`NULL` veut dire « désactivé » **et** « jamais prescrit » — une seule valeur pour les deux. La
barre de repos ne s'ouvre donc plus du tout sur un exercice sans repos, et ses commandes
(−15 / +15) ne servent plus à en poser un depuis rien.

> **Ce n'est pas une capacité perdue** : la molette, sous le nom de l'exercice, pose un repos en
> deux taps (§7 sexdecies). Les commandes de la barre gardent leur objet — ajuster une cible
> mal réglée pendant qu'elle court, ce qui est le cas courant.

---

## 7 sexdecies. Choisir un repos — une molette, pas un pavé

Arrêté le 15/09/2026 après essai sur device.

### 7 sexdecies.1 Une duplication trouvée

**Deux systèmes disaient la même chose** : le pavé de décalage dans l'éditeur de routine, et
une liste de choix en séance. Le §2 undecies l'interdit.

> **La molette pour le repos. Le pavé de décalage pour les durées d'exercice.**
>
> Un temps de repos prend un **petit nombre de valeurs sensées**. Une durée d'exercice —
> planche, rando, gainage — est arbitraire. Chacun là où il a du sens.

**Le même composant aux deux endroits** : éditeur de routine et séance. C'est la même question,
donc le même écran.

### 7 sexdecies.2 La progression — 36 valeurs

> **Delta du 12/12/2026 (câblage du repos, D5)** : la liste passe à **46 valeurs** : 5 s en 5 s jusqu'à 2:00, 15 s en 15 s jusqu'à 5:00, puis **30 s en 30 s jusqu'à 10:00**. Un repos de 8:00 (importé ou réglé avant) se centre sur 8:00 et n'est plus ramené à 5:00 ; au-delà de 10:00, la molette se centre sur 10:00. Le repos CONSEILLÉ ne change pas (plafond 4:00).

| Plage | Pas | Valeurs |
|---|---|---|
| 5 s → 2:00 | **5 s** | 24 |
| 2:15 → 5:00 | **15 s** | 12 |

**Resserré où la précision compte** — 90 et 120 secondes ne sont pas la même chose. **Large
au-delà**, où le quart de minute suffit.

### 7 sexdecies.3 Trois sorties

**Valider** pose la valeur centrée · **Annuler** ne touche à rien · **Désactiver** écrit
`NULL`.

> ⚠️ **Désactivé vaut `NULL`, jamais zéro** — `routine_exos_repos_borne` commence à 5 s. Un
> repos désactivé n'arme aucun chronomètre.

### 7 sexdecies.4 Deux points à surveiller

**La molette est glissante**, et le glissement vertical a déjà coûté trois chantiers
(§7 terdecies bis). Elle vit dans une **feuille par-dessus l'écran** : rien ne défile derrière.
C'est ce qui la rend sûre — ne pas la poser en ligne dans la liste.

**Au-delà de 5:00** : la base accepte jusqu'à 30 minutes. Rare. Une dernière entrée pourrait
ouvrir le pavé pour ces cas — **non tranché**, à rouvrir si le besoin se présente.

### 7 sexdecies.5 Ce que l'implémentation a précisé — 16/09/2026

**La borne est dans la liste, plus dans un refus.** Le pavé laissait taper 0:04 et le refusait à
l'enregistrement, avec un message ; la molette ne propose pas 0:04. Il n'y a plus rien à
refuser, et le message de borne du §7 quaterdecies.2 n'a plus d'objet pour le repos.

**Une valeur stockée hors liste se centre sur la plus proche** — 3:20, tapé au pavé avant ce
chantier, ouvre la molette sur 3:15. C'est la leçon de la mutation M7 (chantier 41) appliquée
ici : **la valeur affichée est celle qui sera écrite**. Rien ne se garde en douce.

**Sans repos programmé, la molette se pose sur 1:30.** Il faut bien se poser quelque part, et
c'est le repos le plus courant. Le défaut est **visible**, et rien n'est écrit tant que
« Valider » n'a pas été touché.

---

## 7 sexdecies bis. Le repos conseillé dans la molette — décidé le 20/11/2026 (chantier « repos conseillé », MOTEUR §9.52)

La feuille « Temps de repos » (§7 sexdecies) montre le repos conseillé du coach, **dans la feuille et nulle part ailleurs** : rien sous les séries, rien dans « Pourquoi », rien dans la question de fin.

- **Aucun repos réglé** : la molette **se pose sur le conseil** (au lieu de 1:30), le cran porte la marque « conseillé » (ambre), et, en tête de la feuille, une ligne « **Conseillé : 2:30** » (« **Entre les tours : conseillé 1:30** » pour un superset, sur son dernier membre) puis la phrase du coach. Rien n'est écrit tant que « Valider » n'a pas été touché.
- **Un repos réglé** : la molette **reste sur le réglage**. La ligne dit « Conseillé : 2:30 » et, à droite, « Ta routine : 2:00 » ; le bouton « **Prendre 2:30** » pose `repos_cible_s` pour la séance et ferme en un seul geste, avec la mention « Pour cette séance ». Si le réglage égale déjà le conseil, il n'y a pas de bouton.
- **Sous « J'ai peu de temps »** : « Raccourci "peu de temps" : valeur posée », la molette sur la valeur du raccourci, ni conseil ni « Prendre ».
- **Le conseil n'ARME le minuteur que sans repos réglé** (delta 02/12/2026, décision 126 : barre « conseillé », « Passer » l'arrête pour l'exercice ; MOTEUR §9.52) ; il ne touche ni `repos_cible_s` (hors « Prendre »), ni la routine. Les chauffes automatiques (60 s, puis 120 s) ne changent pas.
- **La question de fin de séance** peut proposer d'écrire dans la routine un repos pris (`ecartsRoutine` : « 2:00 → 2:30 »), c'est un geste de la personne, demandé une seconde fois ; **elle ne dit jamais « conseillé »**. « La routine n'est jamais touchée » se lit « jamais sans ta réponse à la question de fin ».
- **Silence** : une durée (planche, tapis), un exercice sans muscle au catalogue, Entretenir, l'Édition d'une séance passée : la molette est celle d'avant, sans ligne ambre.
- Le rendu est pur : l'écran lit `x.reposConseille` (le plan), il ne calcule rien. Les mots : « 3:30 » dans la molette (`mmss`), « 3 min 30 » dans la phrase (`formatDuree`), jamais `dureeEnMinutes`.
- L'adaptation en séance (+1 min après une série ratée) n'est pas dans cette feuille : un autre chantier.

Maquette : `maquette-repos-finale.html` (repos5, 20/11/2026). Tailles de texte sur l'échelle (12 · 13 · 15) ; trois usages de l'ambre de plus, justifiés au plafond de `v2-ambre.test.js`.

---

## 7 septendecies. Deux ajustements du 15/09/2026

### 7 septendecies.1 La carte de routine ne mentionne plus les chauffes

Le chantier 43 affichait « 21 séries + 5 de chauffe ». **Le détail est inutile dans un
résumé** : il se voit en ouvrant la routine.

> **« 7 exercices · 21 séries »** — les séries de travail, comme partout (§C1).

`apercu().nbChauffes` est parti avec son seul lecteur, plutôt que de rester un calcul que
personne ne lit — c'est la leçon de C1 (chantier 39), dans l'autre sens.

### 7 septendecies.2 L'éditeur montre ce qu'on soulève réellement

Aujourd'hui l'éditeur n'affiche **aucune charge** — ni programmée, ni réelle. Alors que la
séance propose ce qui a été fait la dernière fois.

> **En gris sur chaque ligne : la charge réellement soulevée**, celle de la dernière séance,
> même type et même rang (règle du chantier 38).

Ce n'est pas une valeur à arbitrer, c'est une **information de contexte**. La routine dit la
structure, et montre où l'on en est.

> ⚠️ **La charge seulement.** Les reps, elles, SONT la prescription : un gris dessous rendrait
> « champ vide » et « 8 reps programmées » indiscernables. C'est la raison qui tenait le
> chantier 43, et elle vaut toujours pour cette colonne-là.
>
> ⚠️ **Et c'est `Seance.precedent` qui la lit**, la même fonction qu'en séance, alignée par
> `correspondant`. Une seconde lecture d'historique aurait divergé de la première.

### 7 septendecies.3 Où se place `charge_cible_kg` — tranché

Question laissée ouverte au chantier 43 : la charge programmée descend-elle dans le fantôme ?

> **Oui, et en dernier. Le fantôme est une cascade, pas un arbitrage :**
>
> 1. ce qui vient d'être tapé dans la séance (`derniereSaisie`) ;
> 2. la dernière séance sur cet exercice, même type et même rang (chantier 38) ;
> 3. **`charge_cible_kg`**, faute de mieux.

Elle ne s'affiche donc que sur un **exercice jamais fait**, ou repris après des mois. Aucune
concurrence avec la colonne `précédent`, qui montre le passé et non une proposition.

**Tranché le 19/09/2026 (décision ⑤ de la maquette v1, étendue par la v2) : la consigne du moteur prend le rang 2.**

> 1. ce qui vient d'être tapé dans la séance (`derniereSaisie`) — par type, et seulement s'il dévie de ce que la ligne proposait (§7 unvicies) ;
> 2. **la consigne du moteur**, sur les lignes du palier et sur la ligne du test seulement ;
> 3. la dernière séance sur cet exercice, même type et même rang (chantier 38) — donc les chauffes, la rampe et les dégressives ;
> 4. `charge_cible_kg`, faute de mieux.

Pas de rang 2 bis : la consigne passe devant la dernière séance sur les lignes qu'elle couvre, et nulle part ailleurs.

**La durée et la distance d'un cardio — précisé le 06/10/2026 (relevé 54-0).** Elles suivent les reps : **la routine d'abord** (`duree_cible_s`, `distance_cible_m`), puis la dernière séance. « Les reps, c'est la routine » (Aurélien, 05/10) : la durée d'un cardio est de même nature. Comme les reps visées, elles sont **lues, jamais écrites** dans la série.

> ⚠️ **Elle est LUE, jamais écrite.** La ligne de séance la porte pour que le fantôme y accède ;
> `sets` n'a pas cette colonne et `COLONNES_SET` ne la laisse pas partir. Une intention n'est
> pas une observation.

**Précisé le 19/09/2026 (48b-5b-2).** « La ligne la porte » s'entend de la ligne **affichée**, pas de la série : la proposition vit dans **un plan par exercice**, calculé à l'ouverture de la séance et passé au fantôme. Elle ne devient jamais une propriété d'une série — ni en mémoire, ni sur l'appareil, ni dans la file d'attente. La consigne couvre **toutes les séries de travail de l'exercice dans la séance en cours, telles qu'elles sont à chaque instant** (MOTEUR §9.13, révisé le 26/09/2026) : une série validée garde sa ligne ; parmi les séries non validées, les `k` dernières reçoivent celle du test, les autres la ligne du palier. Les chauffes et les dégressives gardent la dernière séance. **En Édition** (une séance passée rouverte pour être corrigée), un exercice ajouté arrive avec une seule ligne : corriger le passé, c'est noter ce qui a été fait, pas recevoir une proposition (tranché le 26/09/2026, #322). Sans consigne (Entretenir, mesure sans charge, silence du moteur), la cascade est celle d'avant le moteur.

**Le plan se recalcule — 25/09/2026 (MOTEUR §9.14).** Le plan par exercice n'est plus figé à l'ouverture : il se recalcule à chaque série **validée** de cet exercice, par la fonction de réaction, et le rang 2 de la cascade lit le plan courant. Il reste une proposition portée par la ligne affichée, jamais une propriété d'une série. Au rang 1, une charge saisie sur la ligne proposée **inférieure à la charge proposée** est un refus, et se propage comme aujourd'hui ; égale ou supérieure, c'est une acceptation, et la réaction fixe la suite. Corriger une série validée — au clavier comme par la coche — redessine le bloc et refait la réaction.

**Les reps n'ont pas la même cascade que la charge — écrit le 20/09/2026 (48b-5b-3)**, règle du chantier 43 jusque-là seulement dans un commentaire du code :

| Rang | Charge | Reps |
|---|---|---|
| 1 | ce qui vient d'être tapé (s'il dévie) | ce qui vient d'être tapé (s'il dévie) |
| 2 | le plan du moteur | le plan du moteur |
| 3 | la dernière séance, même type, même rang | **les reps visées de la routine** |
| 4 | la charge cible de la routine | la dernière séance, même type, même rang |

Pourquoi : une routine se lit comme un programme de coach — elle fixe les reps (« 3 × 8 »), et la charge suit ce que le pratiquant a réellement fait. Quand le moteur parle, il passe devant les deux ; quand il se tait (Entretenir, silence), c'est la routine qui parle. Constaté à l'usage le 20/09 : en Entretenir, une routine de couché à 5 · 5 · 4 reps donnait le même fantôme que la consigne du moteur — mêmes chiffres, autre source.

---

## 7 unvicies. Le niveau 1 de la cascade — par type, et seulement s'il dévie

Constaté sur device le 17/09/2026, après le chantier 45. **Corrigé au chantier 46.**

```
valider une CHAUFFE à 20 kg
   → 20 kg se propage en fantôme sur TOUTES les séries suivantes,
     séries de travail comprises, qui étaient déjà pré-remplies
```

### 7 unvicies.1 Troisième occurrence de la même règle manquante

`derniereSaisie` — le **niveau 1** de la cascade du §7 septendecies.3 — remontait la dernière
valeur saisie **quel que soit son type**.

> **C'est exactement ce que le chantier 38 a corrigé pour le niveau 2. Le niveau 1 ne l'a
> jamais reçu.**

Le fantôme (38), la colonne « précédent » (39), et maintenant `derniereSaisie` (46) : trois fois
la même règle, appliquée à un endroit sur deux. C'est le §2 undecies du CADRAGE, dans sa forme
la plus coûteuse — non pas du code dupliqué, mais une **règle** dupliquée, dont une copie
dérive.

> **`derniereSaisie` s'applique par type.** Ce qui est tapé sur une chauffe propage aux
> chauffes. Ce qui est tapé sur une série de travail propage aux séries de travail.

Les niveaux 1 et 2 partagent désormais `correspondant`, la même fonction d'alignement — c'est
ce qui garantit qu'ils ne divergeront plus.

### 7 unvicies.2 Et une seconde règle, mesurée

**54 % des séance-exercices du compte A portent une charge qui varie entre les séries**
(2 021 sur 3 730) — typiquement `122,5 · 122,5 · 125`.

Valider la première série écrasait donc la mémoire par rang **plus d'une fois sur deux** : la
3ᵉ ligne proposait 122,5 au lieu de 125, et l'utilisateur qui « valide sans rien taper quand
c'est juste » (§3 bis.3) perdait sa montée.

> **`derniereSaisie` ne prime que lorsqu'elle DIFFÈRE de ce que la séance précédente portait au
> même rang.** Retaper ce qui était déjà proposé n'est pas une déviation : il n'y a rien à
> propager.

**Précisé le 19/09/2026 (chantier 48) : « dévier » se juge contre ce que la ligne proposait.**
Avant le moteur, la ligne proposait la séance précédente, d'où la formulation ci-dessus. Avec
la consigne au rang 2 de la cascade (§7 septendecies.3), la référence devient **le fantôme de
la ligne** : la consigne là où elle s'affiche, la séance précédente ailleurs. Sinon, valider
exactement la consigne — 125 kg alors que la dernière séance était à 122,5 — passerait pour
une déviation, et propagerait 125 jusque sur la ligne du test (127,5), qu'elle effacerait. Le
principe ne change pas : retaper ce qui était proposé n'est pas une déviation.

**Sans séance précédente, tout dévie** — il n'y a rien à quoi être égal. Le premier jour sur un
exercice, la propagation est donc pleine : c'est le seul fait dont on dispose.

> ⚠️ **Écarté : décaler toute la rampe de l'écart constaté** (130 → 130 → 132,5). Reporter un
> écart sur des séries qu'on n'a pas faites est une **prescription**, donc le territoire du
> moteur. Ici tout reste factuel : 130 tapé propage 130, à plat.

### 7 unvicies.3 Les deux règles se masquent l'une l'autre

Établi en rejouant chaque défaut séparément, au chantier 46.

Une chauffe tapée **à la valeur proposée** ne propage rien **même sans le filtre par type** : la
règle de déviation l'arrête déjà. Le premier jet des tests s'est fait prendre — son test vedette
passait avec le défaut remis en place.

> **Chaque règle se teste là où l'autre est neutre :** le filtre par type sur une chauffe qui
> **dévie** (25 au lieu de 20) · la règle de déviation sur une série de travail **conforme** au
> rang. Cinq tests tombent pour chaque défaut, et les deux ensembles sont **disjoints**.

C'est la quatrième fois que le piège de la configuration non discriminante revient sur ce
sujet (§2 quater) — après « autant de chauffes des deux côtés » (38), « charges constantes »
(38 bis) et « une seule série » (43).

---

## 7 quindecies. L'éditeur de routine EST l'écran de séance

> ⚠️ **Section écrite par Claude Code au chantier 43, d'après l'énoncé du chantier et la
> maquette `93deb7e1`.** Si la formulation d'Aurélien diffère, c'est la sienne qui fait foi —
> celle-ci en est la transcription fidèle, pas un deuxième avis.

### 7 quindecies.1 La règle

> **L'éditeur de routine est l'écran de séance, moins deux colonnes : `précédent` et la coche.
> Rien d'autre ne change.**

Même bloc, même note sous le nom, même bouton de repos, même badge de chauffe, même
entrelacement en superset, même menu ⋮, même « + Série ».

Conséquence de code, et elle n'est pas négociable : **l'éditeur APPELLE le rendu de la séance,
il n'en écrit pas un second.** `Rendu.rendreBlocsSeance`, avec `vue.programme = true`. S'il
existe une seconde `construireBlocs`, un second rendu de ligne, un second pavé de
chronométrage ou un second badge de chauffe, le chantier est raté — c'est le §2 undecies du
CADRAGE appliqué à un écran entier.

Ce que ça **supprime** :

| Parti | Pourquoi |
|---|---|
| Le champ « nombre de séries » | On n'écrit plus « 3 », on ajoute trois lignes — comme en séance. |
| La feuille des paramètres | Tout se tape sur la ligne. C'est la réponse à « c'est moins intuitif qu'avant ». |
| L'entrée de menu « Modifier les paramètres » | Elle n'ouvrirait plus qu'un réglage qui a déjà son bouton sous le nom. |

Ce que ça **permet**, et qu'on ne pouvait pas : une charge cible par série · des reps
différentes par série (5, 5, puis 3) · **des échauffements programmés** (20, 60, 100), qui
n'existaient tout simplement pas dans une routine.

### 7 quindecies.2 Les trois colonnes qui tombent

`PRÉC.` dit ce qui a été fait la fois d'avant ; la coche dit ce qui vient d'être fait. Deux
observations — et **une routine n'observe rien**. `EFFORT` tombe avec elles, pour la même
raison et parce que `routine_sets` n'a pas de colonne où le mettre.

**Le fantôme tombe aussi.** En séance il propose la valeur de la fois d'avant, en gris, pour
qu'on valide sans rien taper (§3 bis.3). Dans l'éditeur, ce qu'on tape EST la prescription :
une valeur grise s'y lirait comme une valeur déjà programmée, et « champ vide » ne se
distinguerait plus de « 125 kg ».

> 🗄️ **Rouvert et nuancé au chantier 44** (§7 septendecies.2) : la **charge** revient en gris —
> celle qu'on a réellement soulevée, pas une prescription. Les **reps**, elles, restent sans
> gris, exactement pour la raison ci-dessus. La règle ne s'est pas inversée, elle s'est
> précisée : elle ne valait que pour la colonne qui porte la prescription.

Les 142 px libérés vont aux champs qu'on remplit : sur `charge_reps`, la case des kg passe de
79 à ~160 px.

**Et le menu ⋮ reste unique par exercice.** Les cinq gestes de l'éditeur portent tous sur un
EXERCICE. Sur un bloc d'un seul, bloc et exercice sont le même objet : le menu du bloc suffit.
Sur un superset, il n'y a **pas** de menu de bloc — sinon la branche A en aurait deux, et le
bloc aucun. C'est le pendant exact de la règle de la séance, qui ne donne un menu d'exercice
QUE dans un bloc à plusieurs : les deux se complètent sans jamais se recouvrir.

**Le tour ne s'affiche pas non plus.** Un superset annonce sa structure — « Superset · 2
tours » — jamais « tour 0/2 », qui annoncerait un retard sur un entraînement qui n'a pas
commencé.

> ⚠️ **Et le nom de l'exercice n'est pas tapable — écart assumé.** En séance, un tap ouvre la
> page de l'exercice (§2.8) et la séance survit : elle est persistée. Le brouillon d'une
> routine ne l'est pas — quitter l'éditeur et revenir le refabrique depuis la routine chargée,
> donc le tap coûterait une routine en cours d'édition, sans un mot. Le nom reste du texte tant
> que le brouillon n'est pas tenu au travers d'une navigation. C'est un chantier, pas une ligne.

### 7 quindecies.3 La charge cible — ce qu'elle est, et ce qu'elle n'est pas

`routine_sets.charge_cible_kg` existe, et l'éditeur la saisit. **Depuis le 05/10/2026 (chantier 52), c'est une CHARGE DE DÉPART** : elle ne sert que **la première fois** que la personne fait l'exercice (aucune série de cet exercice dans son historique) ; ensuite, **le coach décide seul** (« uniquement le coach, les reps c'est la routine — on ne fige pas vraiment les poids », Aurélien). L'éditeur l'appelle « **Charge de départ** », avec « Le coach part d'ici la première fois, puis décide d'après tes séances. » ; pour un exercice déjà fait, il n'affiche plus de champ mais « Charge : le coach décide d'après tes séances (dernière fois : {fait}). » — **rien n'est ignoré sans être dit**. Dans la cascade du pré-remplissage, elle ne descend que sur un exercice jamais fait (plus « faute de séance au même rang »). Les charges déjà en base restent, sans effet sur un exercice déjà fait. L'invariant « la routine ne porte aucune charge » se
précise, il ne se relâche pas : ce qui reste interdit, c'est une charge **observée**
(`charge_kg`, un poids, un RM) — une valeur périmée dès qu'on progresse.

> 🗄️ **TRANCHÉ AU CHANTIER 44** (§7 septendecies.3) : elle descend, et **en dernier**. Le
> fantôme est une cascade à trois niveaux — ce qu'on vient de taper, la dernière séance, puis
> la charge cible faute de mieux. Ce n'était donc pas un arbitrage entre deux voix, et la
> concurrence redoutée n'existe pas : elle ne s'affiche que sur un exercice jamais fait.

### 7 quindecies.4 Les deux détails repris de Hevy

> 🗄️ **La FEUILLE décrite ici a été remplacée au chantier 44** (§7 sexdecies) : le pavé de
> décalage a cédé la place à la molette, la même qu'en séance. **La règle, elle, n'a pas
> bougé** — et elle s'est confirmée.

**Le repos se désactive**, exercice par exercice. À **NULL, jamais à zéro** :
`routine_exos_repos_borne` refuse 0, et « 0:00 de repos » voudrait dire « enchaîne sans
souffler » — une prescription. NULL dit « je n'en programme pas », ce qui est l'absence de
prescription.

> ⚠️ **Désactiver est un GESTE, pas une valeur.** « Je n'en veux pas » et « j'efface pour
> retaper » rendent le même `null` au pavé. Seul le geste les sépare, donc c'est le geste qu'on
> transmet — sans quoi vider le pavé pour corriger referme la feuille au premier effacement.
> *(Défaut trouvé au banc, pas en test, le 16/09.)*

**La note de routine et la note de séance sont deux choses.** Celle de la routine
(`routine_exercises.note`) revient à chaque réutilisation — c'est un rappel de technique. Celle
de la séance reste sur la séance. L'éditeur n'édite que la première.

### 7 quindecies.5 La carte de la bibliothèque

« 3 séries × 8 reps » n'a plus de sens : les lignes d'un exercice ne sont plus identiques. La
carte annonce donc **le volume de travail, et les chauffes à part** :

> **6 exercices · 21 séries + 5 de chauffe**

**« + », pas « dont ».** Le nombre annoncé est celui des séries de TRAVAIL
(`THSemaine.compteSeriesPrevues`, règle du volume comprise, série « à l'échec » comprise) ; les chauffes n'y sont pas, et
« 26 séries dont 5 de chauffe » serait faux. Les additionner mélangerait deux comptes qui ne se
filtrent pas pareil. Sans chauffe, la mention disparaît — on n'écrit pas « + 0 ».

> 🗄️ **La mention est partie au chantier 44** (§7 septendecies.1). L'ambiguïté de compte était
> réelle et la levée était juste ; **le détail reste inutile dans un résumé**. La carte dit
> « 7 exercices · 21 séries », et rien de plus.

Une dégressive ne compte pas comme une série de travail : elle prolonge la précédente, elle
n'en ouvre pas une nouvelle. C'est déjà la règle du badge (`nbTravail`), et la carte ne s'en
invente pas une seconde.

### 7 quindecies.6 Écarté

**La fourchette de reps** (« 6 à 8 »), pour la raison du §7 quaterdecies.3 — c'est une
prescription, et la cible de reps appartient au moteur. **Le glissement tactile**, pour celle du
§7 terdecies bis — il a son propre chantier. **L'échauffement calculé**, les dossiers, le
profil, la gamification : hors périmètre.

---

## 7 terdecies bis. Le glissement tactile — son propre chantier

Demandé le 15/09 : **« il faut pouvoir gérer les déplacements au doigt, pas qu'ici, mais en
général »**. Légitime — monter et descendre par boutons est plus lent qu'un glissement.

> **À traiter seul, jamais glissé dans un lot.**
>
> C'est la famille de geste qui a coûté **trois chantiers** sur le bouton retour. Et le §5.3 le
> mesure : à 360 px, deux poignées de glissement — l'une déplaçant six lignes, l'autre une
> seule — **se confondent au pouce**. Le glissement latéral de suppression est déjà en place et
> entre en conflit potentiel avec le défilement vertical.

Périmètre le jour venu : l'éditeur de routine **et** le mode Modifier de la séance — les deux
replient leurs blocs et posent le même problème.

---

## 7 undecies. Distinguer les chauffes et séparer les tours — arrêté le 13/09/2026

Constaté sur device : dans un superset, `Ac` et `A1` se ressemblent trop. **La chauffe doit se
lire en une demi-seconde, sans être déchiffrée.**

### 7 undecies.1 Le badge de chauffe

> **Même forme carrée que les séries de travail**, distingué par la **teinte** : bordure et
> texte bleus, fond légèrement plus clair.

La colonne garde son rythme — aucune ligne ne dépasse, ce qui compte sur une colonne qu'on
parcourt verticalement.

**Dans un superset**, le badge porte **la lettre de son exercice** : `A`, `B`, `C`, `D`. On
sait de quel exercice il s'agit sans perdre la distinction de type. **Hors superset**, un `W`.

C'est le motif de LiftTrack, qui marque ses chauffes d'un badge distinct là où les séries de
travail portent leur numéro.

Teintes retenues : `#5B8AC4` sur fond `#1B2129`, bordure `#3A4A5E`.

### 7 undecies.2 Les tours se séparent par un espace, pas par un libellé

**Piste explorée puis écartée :** nommer chaque section — « Échauffement », « Tour 1 »,
« Tour 2 ».

> **Un libellé de tour répète ce que le numéro dit déjà.** `A1`, `B1`, `C1` disent tous
> « tour 1 ». Et il coûtait **cinq rangs** sur un bloc à deux tours de chauffe et trois de
> travail.

La chauffe était un cas différent — le libellé y apportait ce que le numéro ne portait pas.
C'est pourquoi elle garde son badge et les tours non.

> **Retenu : un espace d'environ 11 px et un filet plus clair entre les tours.** Aucun texte
> ajouté. Le blanc sépare aussi bien qu'un mot.

**Ne vaut que pour les supersets.** Dans un exercice seul, les lignes ne s'entrelacent pas :
rien à séparer.

Variante écartée : un compteur seul (`1 / 3`) aligné à droite, sans mot. Il gardait
l'information de progression mais coûtait un rang par tour — et la progression se lit aux
lignes restantes.

### 7 undecies.3 Le compteur de tours — ~~défaut ouvert~~ **résolu le 13/09**

Constaté sur device : le compteur affichait **`1/x` avant toute validation**, et semblait
**passer à `2/x` quand on validait une chauffe**.

> ✅ **Diagnostiqué avant correction, et les deux lectures étaient vraies à moitié.**
>
> Une chauffe **n'a jamais** fait avancer le compteur : elle ne porte pas de tour
> (`tour: null`), donc `toursComplets` l'ignore. Vérifié par balayage exhaustif — **22 272
> configurations** de 0 à 2 chauffes et 0 à 3 séries de travail par exercice, sur des
> supersets de 2 à 4 : aucune ne fait avancer le compteur en validant une chauffe.
>
> Le défaut était **unique et ailleurs** : l'affichage montrait le tour **EN COURS**
> (`tourAtteint + 1`), pas les tours **FAITS**. D'où `1/3` avant d'avoir rien fait — et `2/3`
> une fois le premier tour bouclé, ce qui, enchaîné à une chauffe validée, se lisait comme
> « la chauffe l'a fait avancer ».
>
> **Le compteur affiche désormais les tours faits : `0/3` avant de commencer.**

### 7 undecies.4 Écarté — le défilement automatique

Hevy fait descendre l'écran sur l'exercice suivant du superset après chaque validation.
**Écarté** : un écran qui bouge seul désoriente plus qu'il n'aide.

---

## Delta du 23/12/2026 — une routine ne se perd pas en route (relecture complète, PR 2)

- **Tout ou rien** (GEN-1, DON-7) : un enregistrement coupé ne laisse jamais un exercice sans ses séries. L'éditeur, le report de fin de séance, les cartes du coach, « Annuler » et la file d'attente passent par UNE fonction, `Routines.ecrire`.
- **Deux appareils** (GEN-2, APP3-2) : ce qui a changé ailleurs depuis l'ouverture est fondu avec le geste, exercice par exercice puis champ par champ (`Routines.fusionner`). Le même champ changé des deux côtés : le dernier geste l'emporte. Un exercice retiré ailleurs ne revient que si ce geste-ci l'a changé.
- **Une création rejouée ne fait pas deux routines** (GEN-3) : l'identifiant est donné par l'app avant le premier essai et gardé d'un essai à l'autre, pour l'éditeur, une routine posée dans un dossier et un programme entier.
- **« Annuler »** (APP1-4) ne remet l'ancienne version que si la routine est encore celle que le geste a laissée : `Routines.signatureDesExercices` compare tout ce qui s'écrit (reps, charge, repos, note, zone, superset). Sinon l'app le dit et ne touche à rien.
- **La file d'attente** garde le point de départ du premier geste : plusieurs gestes hors ligne sur la même routine partent en une écriture.

## 7 duodecies. Bibliothèque de routines — suppression, menu, dossiers

Arrêté le 13/09/2026. **Livré au chantier 41 (16/09/2026), sauf .3.**

### 7 duodecies.1 On supprime, on n'archive plus

**Archiver est aujourd'hui irréversible depuis l'app.** Une routine archivée par erreur ne se
récupère que par une écriture en base — c'est arrivé le 13/09.

> **Décision : la suppression remplace l'archivage.** Un geste franc, avec confirmation. Pas
> de corbeille, pas de désarchivage.

**Le schéma protège déjà les données**, vérifié :

| Contrainte | Effet |
|---|---|
| `sessions_routine_fk` | `ON DELETE SET NULL` — **les séances restent intactes**, elles perdent la référence |
| `routine_exercises_routine_id_fkey` | `ON DELETE CASCADE` — les exercices de la routine partent avec elle |

**Ne pas parler de « lien » à l'utilisateur** : une séance passée n'est pas liée à sa routine,
elle en est issue. Supprimer la routine ne touche à rien de ce qui a été fait.

`routines.archivee_a` reste en base — aucune migration, la colonne cesse simplement d'être
écrite.

> **CE QUE L'APP EN FAIT À LA LECTURE — tranché au chantier 41.**
>
> **`archivee_a` ne cache plus rien.** Les routines qui la portent encore reviennent dans la
> bibliothèque, où elles peuvent enfin être supprimées : c'est la seule façon de refermer
> l'incident du 13/09 sans migration. Le sens de la colonne était devenu « disparue », pas
> « rangée ».
>
> **Mais `nomEnConflit` continue de l'honorer**, et ce n'est pas la même règle écrite deux
> fois : `routines_user_nom_actif_uniq` est un index **partiel** (`WHERE archivee_a IS NULL`).
> Une archivée ne réserve réellement pas son nom, et refuser localement ce que la base accepte
> bloquerait un enregistrement pour rien. Deux questions différentes, une seule colonne.

### 7 duodecies.2 Les gestes passent par le menu de la carte

**Constaté sur device.** L'éditeur affiche un bouton « grouper avec le suivant » à même la
carte : un bouton permanent pour un geste occasionnel.

> **Même grammaire que la séance** : tous les gestes de bloc vivent derrière le menu trois
> points. Deux endroits qui font la même chose doivent se piloter pareil, sinon il faut
> l'apprendre deux fois.

Le menu porte : **grouper avec le suivant · dégrouper · monter · descendre · supprimer**.

> **Livré au chantier 41.** Les quatre boutons permanents — monter, descendre, retirer, et le
> lien entre chaque paire — ont disparu. Ce qui n'a pas de sens sur une carte donnée est
> **grisé**, pas absent : les entrées ne bougent pas d'une carte à l'autre.
>
> ⚠️ **Le chantier 43 en a retiré une sixième.** « Modifier les paramètres » ouvrait une
> feuille de trois champs ; séries et reps se tapent maintenant sur la LIGNE, et le repos a
> son propre bouton sous le nom — le même qu'en séance. L'entrée aurait été un second chemin,
> plus long, vers le même réglage. Et la « carte » elle-même a disparu : l'éditeur rend les
> blocs de la séance (§7 quindecies).

### 7 duodecies.3 Les dossiers — une étiquette, pas une structure

Une bibliothèque plate devient illisible dès qu'un programme complet y entre : six à huit
routines qui vont ensemble, mélangées au reste.

> **Retenu pour maintenant : un simple dossier — « Programme force », « Prise de masse ».**
> Un champ sur la routine, rien de plus. Ça résout le rangement sans rien fermer.

**Écarté pour plus tard, explicitement :** un programme qui porte un **ordre et des cycles** —
« semaine 1 : lundi, mercredi, vendredi », avec une progression d'un bloc à l'autre.

> Ce n'est pas un dossier, c'est une structure — et **elle touche au moteur** : un programme
> qui progresse suppose que quelque chose décide de la progression d'un cycle au suivant.
> **À rouvrir quand le moteur parlera**, pas avant. Voir `CADRAGE-V2.md` §2 quinquies,
> chantier 5 « construction de programmes ».

> ✅ **LIVRÉ au chantier 52 (05/10/2026), sans attendre les cycles** : l'import arrive, et avec lui les « six à huit routines qui vont ensemble ». `routines.dossier` (texte facultatif, 1 à 40 caractères, sans espace au bord ; migration `v2_057`). **Une étiquette, sans ordre ni cycle** (ceux-là restent l'étape 3). Le dossier se choisit dans l'éditeur ; la bibliothèque regroupe les routines par dossier, repliables, « Sans dossier » en dernier ; l'ordre dans un dossier est l'ordre global (`rang`), « Ranger » ne change pas ; le nom reste unique par personne, pas par dossier.

---

## 7 quindecies.4 « En faire une routine » et « Dupliquer » — décidés le 05/10/2026 (chantier 52)

**En faire une routine.** Dans le menu ⋯ du détail de **n'importe quelle séance** (importée ou saisie dans l'app) : « **En faire une routine** » → « Une nouvelle routine » ou « Mettre à jour une routine ». **Nouvelle** : un aperçu (nom, dossier, et pour chaque exercice ses séries, ses reps et son repos avec son origine), puis « Créer la routine ». **Mettre à jour** : la routine choisie, et **le chemin de la question de fin de séance** (§6.3 : les mêmes écarts, le même aperçu des ajouts, retraits et changements de séries, la même écriture) — pas un second mécanisme ; les repos et les notes de la routine restent les siens. **Ce qui est repris** : la **structure** — exercices dans l'ordre (une occurrence = un bloc ; dans un superset, les séries d'un même exercice forment un seul bloc), supersets, séries par type (un « échec » devient une série de travail), reps des séries comme **repères** (`reps_visees`), durée et distance du cardio. **Jamais de charge.** **Le repos** (absent de l'export Hevy) : celui de l'exercice dans la routine de la personne la plus récemment modifiée qui le contient, sinon un **défaut** — 180 s pour le premier gros mouvement (le premier polyarticulaire : au moins 3 muscles principaux, secondaires et stabilisateurs), 120 s pour les autres polyarticulaires, 90 s pour une isolation, rien pour un exercice sans muscle — et l'aperçu dit son origine (« par défaut » ou le nom de la routine) ; dans un superset, seul le dernier exercice porte le repos. **Ces repos sont des valeurs par défaut**, pas une règle du coach. **Le nom** : le titre de la séance, rendu unique par personne (« (2) », « (3) »…).

**Dupliquer.** Dans l'en-tête de l'éditeur, à côté de « Ranger » et « Supprimer » (pas sur la carte de la bibliothèque, qui n'a volontairement pas de menu) : une copie complète (exercices, séries, repos, notes, charges de départ, dossier), nommée « … (copie) », puis « (copie 2) »… ; le rang suivant de la bibliothèque. C'est le geste pour faire la semaine 2 à partir de la semaine 1, ou une version lourde et légère d'un même jour.

**Référence** : `organiser52.py` ; cas `cas_organiser52.json`.

## 7 quindecies.7 « Retrouver mes séances qui reviennent » — décidé le 08/10/2026 (chantier 60-3)

> **Le coach retrouve dans tes séances celles qui reviennent, et t'en propose les routines. Rien n'est écrit avant ton
> geste, et tout se modifie ensuite.** La règle : QUESTIONNAIRE-COACH-V2 §5.

**Où.** Deux entrées, **une seule feuille** : l'écran 8a du questionnaire (« Garder ce que je fais », sans routine) ; et
dans la bibliothèque de Routines, une ligne **« Retrouver mes séances qui reviennent »** (pour tout le monde, à côté de
« Nouvelle routine »).

**La feuille.** « Tes séances qui reviennent, sur tes 12 dernières semaines. » Puis une carte par routine trouvée :
une case (cochée, ou décochée si elle est ancienne), le nom, « 12 fois · dernière fois mardi » (date par le formateur
`quand`), la liste de ses exercices avec séries × reps (« Squat 4 × 5 · Presse 3 × 12… ») ; une routine ancienne
porte en gris « Pas faite depuis le 9 mai. ». En voix du coach, sous la liste : « Tu pourras tout changer ensuite :
exercices, séries, repos. » Boutons : « **En faire mes routines (3)** » (le nombre de cases cochées ; inactif à zéro)
et « Pas maintenant ». **Rien trouvé** : « Je ne trouve pas encore de séances qui reviennent assez souvent. Tu peux
créer tes routines toi-même. » et « Nouvelle routine ».

**Ce qui s'écrit.** Chaque routine cochée est créée **par le même chemin que « Créer la routine »** de « En faire une
routine » (§7 quindecies.4 : même structure, mêmes repos et leur origine, noms rendus uniques, jamais de charge), dans
un **dossier « Mon programme »** (« Mon programme (2) » s'il existe déjà), dans l'ordre de la feuille. La bibliothèque
s'ouvre ensuite sur ce dossier — d'où « Faire de ce dossier un programme » est à un geste. Une routine se modifie
ensuite dans l'éditeur, comme toutes (dont « Remplacer », §7 quindecies.8) ; on ne crée **pas** de second éditeur dans
la feuille.

## 7 quindecies.8 « Remplacer » dans l'éditeur de routine — décidé le 08/10/2026 (chantier 60-3)

Dans le menu ⋯ d'un exercice de l'éditeur : « **Remplacer** ». La feuille est celle de « Machine prise » en séance
(MOTEUR §9.19) **sans « Plus tard »** : les frères, avec leur dernier chiffre, dans le même ordre et le même rangement
par matériel (une seule fonction), puis « **Chercher dans le catalogue** » (le sélecteur d'exercices de l'éditeur).
Choisir remplace l'exercice **à sa place** : même rang, même groupe de superset (§7 decies reste vrai), mêmes séries
(types, reps visées, durée, distance), même repos, même note ; **la charge de départ est retirée** (elle valait pour
l'ancien exercice, MOTEUR §9.21). Rien n'est écrit avant « Enregistrer », comme tout geste de l'éditeur.

## 7 quindecies.9 « Je n'en veux pas » et les exercices écartés — décidé le 08/10/2026 (chantier 60-4)

> **Refuser un exercice, c'est le dire une fois : le coach le remplace par un exercice du même mouvement, et ne te le
> propose plus. Tu peux toujours le reprendre.**

**Où.** Dans l'aperçu du programme construit (QUESTIONNAIRE-COACH-V2 §5 bis) et dans le menu ⋯ d'un exercice de
l'éditeur de routine, à côté de « Remplacer ». **Pas en séance** : là, un refus est souvent passager (machine prise,
mal ce jour-là), et « Machine prise » ou « J'ai mal » y répondent.

**Ce qu'il fait.** Dans l'aperçu, le remplaçant est celui du générateur pour la place (le suivant du même motif,
sinon le voisin, en évitant ce qui est déjà dans la séance). Dans l'éditeur, pour n'importe quelle routine (une routine
ne garde pas le motif de sa place), c'est **le premier frère** de la feuille de « Remplacer » qui n'est ni écarté ni
déjà dans la routine (la même fonction, le même ordre) ; aucun : la feuille de « Remplacer » s'ouvre. Le remplacement suit les règles de « Remplacer » (§7
quindecies.8 : même place, mêmes séries, charge de départ retirée). Une phrase le confirme en
voix du coach : « {ancien} est remplacé par {nouveau}. Une fois ta routine enregistrée, je ne te le proposerai plus. » (aperçu : « Une fois
ton programme créé, … »). **L'écarté s'écrit avec l'enregistrement** (corrigé le 23/12/2026,
[delta](deltas/2026-12-23-materiel-connu-et-refus.md)) : « Enregistrer » ou « Créer » ; abandonner n'écarte rien.

**Un exercice écarté** n'est plus proposé par le générateur ni par « Je n'en veux pas ». Il n'est **jamais caché** :
dans le catalogue, les frères et « Remplacer », il passe **en fin de liste**, avec la mention « écarté » (la règle du
matériel, « range, ne cache jamais »). Il se reprend dans Profil (« Exercices écartés », « Reprendre »). Une routine qui
le contient déjà le garde : écarter ne touche à rien d'existant.


**Les places liées (193-2).** Dans l'aperçu d'un programme de Force ou Les deux, une barre passe deux fois dans la semaine, à deux zones : ses deux lignes sont **liées**. « Je n'en veux pas » et « Remplacer » les changent **ensemble** (le même remplaçant, chacune garde sa zone, ses séries et ses reculs recalculés si le remplaçant charge une zone à ménager) : la fréquence ne casse pas. C'est l'exception assumée à « seule la place touchée change » ; un remplaçant déjà présent dans une des séances concernées est refusé (« {exercice} est déjà dans cette séance. »). Une séance vidée par ce geste sort du programme. L'aperçu montre la zone sous la ligne (« zone Lourd (3-5) ») et « 1 × 4 · 2 reculs × 8 » à droite.

## 7 quindecies.10 Chercher un exercice par matériel et par muscle — décidé le 11/10/2026 (chantier 67B)

> **Sous le champ de recherche, deux filtres : le matériel et le muscle principal, combinables entre eux et avec le
> nom** (comme Hevy). Le catalogue sert partout (ajouter en séance, l'éditeur de routine, « Remplacer », l'aperçu du
> programme) : les filtres aussi. Maquette : `maquette-catalogue-filtres-v2.html`.

- **Deux boutons** : « Tout le matériel » et « Tous les muscles ». Chacun ouvre une feuille, **un seul choix à la
  fois** ; la première puce remet à zéro. Un filtre actif affiche son choix et un « ✕ » qui le retire d'un geste
  (cible ≥ 44 px).
- **Le matériel** : `exercises.equipement`, valeur exacte. Libellés, **une seule table** à côté de la liste des
  équipements du profil : aucun « Sans matériel », barre « Barre », haltere « Haltère », machine « Machine »,
  machine_smith « Machine Smith », poulie « Poulie », elastique « Élastique », kettlebell « Kettlebell », disque
  « Disque ». Seuls les équipements présents au catalogue sont proposés.
- **Le muscle** : un des **muscles principaux** (`muscles_primaires`) — jamais les secondaires ni les stabilisateurs
  (le squat ne sort pas dans « Fessiers » par un secondaire ; Hevy filtre aussi au principal). Libellés : ceux de
  l'app (`THSemaine.libelleMuscle`). Seuls les muscles présents au catalogue sont proposés. Un exercice sans muscle
  (le cardio) ne sort qu'avec « Tous les muscles ».
- **La combinaison** : nom ET matériel ET muscle. L'ordre est celui de la recherche (§7 quindecies.11, depuis le
  21/10/2026 : commence par, musculation d'abord, nom avant nom alternatif, déjà fait, contexte, matériel du profil qui
  range sans cacher, puis les écartés à la fin, §7 quindecies.9) ; la limite de la liste s'applique **après** les
  filtres. Un filtre actif affiche le nombre d'exercices trouvés (« 2 exercices »).
- **Chaque résultat** dit son matériel et son premier muscle principal : « Machine · Grand dorsal » (sans muscle : le
  matériel seul).
- **La mémoire** : les filtres se remettent à zéro à chaque ouverture du catalogue (une recherche est un geste court ;
  un filtre oublié cacherait des exercices la fois suivante).

## 7 quindecies.11 La recherche d'exercice — décidée le 17/10/2026, précisée le 21/10/2026 (chantier 126)

> **Une seule recherche** (`Routines.chercher`), pour tous les écrans qui ouvrent le catalogue : ajouter en séance,
> la séance libre, l'éditeur de routine, « Chercher dans le catalogue » depuis « Remplacer » (séance, éditeur, aperçu
> du programme) et « Rattacher » de l'import Hevy. Le champ, les deux filtres (§7 quindecies.10) et la sous-ligne
> « Matériel · Muscle » ne changent pas : **seuls l'ordre des résultats, et ce qu'on voit avant de taper, dépendent du
> contexte.** Maquette : `maquette-recherche-v1.html`. Référence : `recherche126.py` ; cas : `cas-126.json`.

**Le texte.** La requête et chaque texte cherché sont repliés de la même façon : minuscules, sans accents, et tout ce
qui n'est ni lettre ni chiffre (tiret, apostrophe, parenthèse, point, barre) devient un espace — « Développé
Couché - (Haltère) » et « developpe couche haltere » sont le même texte.

**Ce qui est cherché.** Le nom de l'exercice **et ses noms alternatifs** (`exercise_alias` : les noms anglais, les
abréviations comme « DC », les anciens noms d'avant v2_098). Les noms alternatifs vivent dans le cache local avec le
catalogue : la recherche marche **hors ligne**. Les rattachements personnels (`alias_exercice`) ne sont pas cherchés
(noté pour plus tard).
*Mise à jour du 05/11/2026 (243, source : `app.js` ~18375, 126) : la liste « Mes exercices » appelle la même `Routines.chercher` avec `alias: local.alias` — elle cherche donc aussi les noms alternatifs du catalogue, comme le sélecteur ; aucune recherche ne lit `alias_exercice`.*

**Ce qui est trouvé.** Un exercice est trouvé si **tous les mots tapés**, dans n'importe quel ordre, se trouvent dans
**un même texte** (le nom, ou un seul de ses noms alternatifs). Un mot tapé se trouve s'il est **le début d'un mot** du
texte (« halt » trouve « haltère », « lat » ne trouve pas « plateau »). **À 5 lettres et plus, une faute est
tolérée** : une lettre en trop, en moins, changée, ou deux voisines inversées, **la première lettre juste** — comparé au
début du mot de même longueur, d'une lettre de plus ou de moins (« squart » trouve « squat », « crunsh » trouve
« crunch », « couhce » trouve « couché » ; « bench » ne trouve pas « penché »). En dessous de 5 lettres, aucune faute.

**L'ordre, une fois la recherche tapée** — du premier critère au dernier :
1. **Le nom ou un nom alternatif commence par le premier mot tapé** (sans faute) ; les autres après.
2. **La musculation d'abord** : la force, puis le street, la mobilité, les étirements et le cardio de salle, puis **ce
   qui ne se fait pas à la salle** (`exercises.hors_salle`, v2_098 : natation, course dehors, randonnée, vélo, ski,
   sports collectifs, escalade…). **Un exercice déjà fait est toujours au premier rang de ce critère** : on ne
   rétrograde jamais ce que la personne fait.
3. **Le nom avant le nom alternatif** : à rang égal, celui dont le NOM commence par le mot tapé passe devant celui qui
   n'y entre que par un nom alternatif (« tirage » : Tirage Poitrine avant Rowing Assis, dont un nom alternatif est
   « Tirage horizontal »).
4. **Déjà fait**, le plus fait d'abord (le nombre de séances, toute l'histoire).
5. **Va avec le contexte** (ci-dessous) : 0 si l'exercice y va le plus, puis 1, puis 2.
6. **Ton matériel** (Ma salle) : la règle du matériel ne change pas (chantier 60-1, `Profil.estHorsMateriel`) — elle
   range sans cacher, et un exercice déjà fait n'est jamais rétrogradé. **Nouveau** : un exercice hors du matériel
   déclaré, jamais fait, porte la mention **« Pas dans Ma salle »** (la maquette l'a validée ; elle n'existait pas).
7. **Ton matériel habituel** (Carnet, 11/12/2026, décision d'Aurélien) : à égalité, l'exercice dont le matériel
   (`equipement`, « aucun » sans matériel) compte le plus de séances, tous exercices confondus, passe d'abord.
8. **Le nom le plus court** (11/12/2026) : la version de base avant ses variantes (« Élévation Latérale (Haltère) »
   avant « Élévation Latérale Appui Poitrine (Haltère) » ; le relevé du carnet la trouvait 8e sur 14).
9. L'ordre alphabétique du nom replié.
**Les écartés** passent après tout le reste, avec leur mention (§7 quindecies.9) ; **l'exercice remplacé** n'apparaît
jamais (ni dans les suggestions ni dans la recherche). La limite de la liste (30) s'applique après l'ordre et les
filtres.

**Le contexte**, selon d'où le catalogue s'ouvre :

| Ouvert depuis | « Va avec le contexte » (critère 5) | Le champ vide montre |
|---|---|---|
| Ajouter, en séance partie d'une routine | 1 : un muscle principal en commun avec les exercices de la séance | **« Souvent avec cette séance »** : les exercices faits dans les séances passées de cette routine (`sessions.routine_id`) et absents de la séance du jour, le plus fréquent d'abord (au plus 5) ; puis **« Pour les mêmes muscles »** (au plus 5) |
| Ajouter, séance libre (sans routine) | 1 : un muscle principal en commun avec la séance, s'il y a déjà des exercices | **« Récents »** : les 5 derniers exercices faits, le plus récent d'abord ; puis **« Les plus faits »** sur les 3 derniers mois (au plus 5, sans les récents) |
| Éditeur de routine (ajouter) | 1 : un muscle principal en commun avec la routine | **« Pour les mêmes muscles »** (au plus 5), si la routine a déjà des exercices |
| « Chercher dans le catalogue » depuis « Remplacer » (séance, éditeur, aperçu du programme) | 0 : un frère (même `mouvement`) ; 1 : un muscle principal en commun | **« Le même mouvement »** : les frères, dans l'ordre de la feuille « Remplacer » (`Seance.freresProposes`, au plus 5) ; puis **« Les mêmes muscles »** (autre mouvement, au plus 5) |
| « Rattacher » (import Hevy) | — | **« Les plus proches »** (ci-dessous), puis « Ou tape le nom de l'exercice. » |

- **« Pour les mêmes muscles » / « Les mêmes muscles »** : de la force seulement, un muscle principal en commun ; ni
  déjà dans la séance ou la routine, ni déjà proposé plus haut, ni écarté, ni hors salle (sauf déjà fait) ; rangés
  déjà fait d'abord (le plus fait), puis le matériel, puis l'alphabet.
- **Dans toutes les suggestions** : jamais un écarté (« je ne te le proposerai plus »), jamais un hors salle jamais
  fait, jamais l'exercice remplacé. Une section vide ne s'affiche pas.
- Sous les suggestions : **« Tape pour chercher dans les N exercices. »** (N : les exercices actifs du catalogue
  local) ; depuis « Remplacer » : « Tape pour chercher dans tout le catalogue. ».
- **Un filtre actif, champ vide** : pas de sections ; la liste filtrée, dans l'ordre ci-dessus (sans le critère 1).
- **Dans l'éditeur de routine**, un exercice déjà dans la routine reste trouvable, avec la mention **« Déjà dans la
  routine »** (on peut le vouloir deux fois).

**« Les plus proches » (Rattacher, import Hevy).** Le champ s'ouvre **vide** (il n'est plus pré-rempli avec le nom
Hevy). Pour chaque exercice, on compte les **mots de 3 lettres et plus en commun** entre le nom Hevy et le meilleur de
ses textes (le nom, ou un seul nom alternatif) ; il en faut au moins 2 (1 si le nom Hevy n'a qu'un mot). Rangés : le
plus de mots en commun ; à égalité, le texte le plus proche (mots en commun sur mots en tout, des deux côtés) ; puis le
déjà fait ; puis l'alphabet ; **au plus 5**. Quand c'est un nom alternatif qui rapproche, la sous-ligne le dit, tel
quel : « comme « Lat Pulldown » ». **Rien n'est jamais rattaché tout seul** : c'est la personne qui choisit (un nom
inconnu n'est jamais deviné).

## 7 quindecies.13 Choisir l'exercice, puis la variante et le matériel — décidé le 11/12/2026

> **La demande d'Aurélien** (11/12/2026) : partout où l'on choisit un exercice, on voit l'EXERCICE ; la variante et le
> matériel viennent au toucher. Maquette (deux tours de contradicteur, un troisième sans objection) :
> `choix-exercice/maquette-choix-exercice-v2.html` du projet. Recherche : NN/g « Products with multiple variants »
> (une fiche par produit, les variantes dedans, dire qu'elles existent), Baymard (« combine variations into one list
> item » ; montrer la variante que la recherche nomme), NN/g « flat vs deep » (des raccourcis vers le bas). Hevy,
> Strong, StrongLifts et MacroFactor gardent une liste à plat : c'est l'écart voulu.

**Le regroupement** (`Modele.regroupementDe`, `membresDuRegroupement`, `membresRanges` ; AFFICHAGE seulement : le
coach, l'historique, les records et les frères ne le lisent jamais) :
- la **tête** du nom (sans le matériel entre parenthèses, `Modele.teteDuNom`) ;
- puis le plus court début de la tête, mot par mot, qui est lui-même la tête d'un exercice du catalogue ET partage son
  mouvement (`mouvementDe`) ou son échelle (`echelleDe`) : « Développé Couché Spoto » → « Développé Couché » ; « Chest
  Press » reste à part (aucun début commun). Sans mouvement ni échelle, l'exercice garde sa tête ;
- les **exceptions relues** (`REGROUPEMENTS_RELUS`, 57 slugs, dans le code et pas en base) priment : les dips réunis,
  la planche de calisthénie, le rowing inversé à part, les gainages… Chaque exception doit toucher un slug du catalogue
  ET changer le résultat (`tests/unit/v2-regroupements.test.js`, sur l'instantané du catalogue du 11/12/2026 :
  855 exercices → 331 lignes, 119 regroupements pour 643 exercices).

**La recherche** (`Routines.chercherParRegroupement`, sur `Routines.chercher` sans changer son ordre) : une ligne par
regroupement, à la place de son premier exercice trouvé ; le nom exact de la requête d'abord, puis le nom qui commence
par elle. La ligne dit « N exercices · matériels » (le même chiffre que la fiche) (« N sur T » sous un filtre), et porte en puces les variantes déjà
faites (3 au plus, la plus faite d'abord) : l'habitué garde UN toucher. Un regroupement de 3 résultats ou moins, ou
quand la requête porte un mot hors de son nom (« spoto », « haltère »), se déplie : ses lignes s'affichent comme avant.

**La fiche** (`Routines.ficheDuRegroupement`) : « ‹ Retour », le nom, « Tes variantes » (puces), puis les variantes
par tête (« Les variantes » ou « Le matériel »), les 4 premières et « Toutes les variantes (k de plus) ». Quand plus de
la moitié des membres sont les marches d'une échelle, la fiche les range de la plus facile à la plus dure (« Marche i
sur N »). Ajouter, écarter, les mentions : inchangés, au toucher d'une ligne.

**« Remplacer »** (§7 quindecies.11, suggestions) : une section **« Le même exercice »** vient d'abord : le
regroupement du remplacé, la même tête avec un autre matériel en tête (Développé Couché (Barre) → (Haltère)), puis les
autres variantes, 5 au plus ; ni déjà là, ni écarté, ni hors salle jamais fait. Les frères qui y sont ne se répètent
pas dans « Le même mouvement » ; « Les mêmes muscles » ne les reprend pas. Référence : `recherche126.py`, cas n° 5 de
`cas-126.json` mis à jour.

**Hors périmètre, noté** : les doublons du catalogue (Pompes Pike / en Pic, hyperextension) ; un alias commun Hip
Thrust / Pont Fessier ; les « Nouveaux exercices » restent une liste à plat.

## 7 decies. Un groupe de superset a toujours au moins deux exercices

> **Règle invariante, posée le 13/09/2026.**
>
> Un `groupe_superset` portant un seul exercice est un état **invalide**. Il ne décrit aucune
> alternance. Il ne doit être **ni créable, ni atteignable par aucun chemin**.

À faire respecter partout : groupement en séance, groupement dans l'éditeur de routine,
dégroupement, suppression d'un exercice d'un bloc, remplacement.

Le dégroupement **dissout le bloc à deux**. Sortir A d'un superset `A + B` laisserait B seul
dans son groupe — état interdit. Les deux redeviennent des blocs simples.

Le §5.6 dit « dégrouper agit sur un exercice, jamais sur le bloc » : cela vaut **à partir de
trois** exercices. À deux, sortir l'un dissout l'autre par nécessité.

Ce n'est pas théorique. **13 blocs dans cet état ont été trouvés en base** et nettoyés par
`v2_041` — 49 séries, 12 séances, 3 comptes. La règle existe pour ne pas les recréer.

> **Résolu le 13/09 (chantier 29)** : l'éditeur de routine permettait de grouper mais pas de
> dégrouper. Le lien entre deux cartes est une bascule — il se pose et se retire —, et la
> liste lue depuis la base est **normalisée à l'ouverture** : un groupe à un seul exercice
> hérité d'une routine ancienne ne peut plus être réenregistré tel quel.

---

---

## 7 duovicies. Ce que l'état des lieux du 18/09 a trouvé — chantier 47

Trois défauts, tous du même genre : **une règle déjà écrite, appliquée à un endroit sur
deux**. Aucune règle nouvelle n'a été écrite pour les corriger.

### 7 duovicies.1 « Modifier » effaçait les séries qu'on n'avait pas encore reçues

> **Le plus grave du lot, et il perdait des données en silence.**

La chaîne, vérifiée de bout en bout :

```
cache : la séance est là, ses séries ne le sont pas
  carte   → « séries pas encore reçues », menu ⋯ REFUSÉ
  détail  → « Aucune série sur cette séance. », trois gestes OFFERTS
  Modifier → rouvre une séance VIDE
  Enregistrer → remplacerSeries(id, [])
             → donnees.js lit ce qui existe EN BASE et supprime
                tout ce qui n'est pas dans la liste
             → les N séries de la séance partent. 201, « À jour » à l'écran.
```

**Deux règles répondaient à la même question, et c'est la plus permissive qui gardait
l'écriture :**

| Surface | Règle consultée | Verdict sur « 0 série en cache » |
|---|---|---|
| la carte | `THModele.resumerSeance` → `incomplet` (ch. 40) | **incomplète** — menu refusé |
| la garde de la réouverture | `THSeance.provenanceIncomplete` (ch. 34) | **complète** — laisse passer |

`provenanceIncomplete` n'a pas tort : elle parle de la **provenance de séries qui
existent**, et elle rend donc faux sur une liste vide. La question à poser était plus
large, et personne ne la posait.

> **Une seule porte, désormais : `THSeance.seriesIncompletes(series)`.** Elle répond à
> « ai-je vraiment les séries de cette séance ? », et elle couvre les **deux** manques —
> aucune série en cache, ou des séries sans provenance. La carte, le détail et la garde
> la franchissent tous les trois.

**Ce n'est pas un état d'une fraction de seconde.** `synchroniser` écrit les SÉANCES au
cache avant les SÉRIES : une app fermée entre les deux, ou un commit refusé, laisse
l'écart **sur disque**, et le démarrage suivant le relit tel quel. C'est aussi, et
surtout, l'état de tout compte neuf pendant sa première synchronisation — donc celui du
premier utilisateur qu'on ouvrira (`CADRAGE-V2` §2 nonies).

**Le détail ne ment plus sur la raison non plus.** « Aucune série sur cette séance »
présentait un *manque* comme un *fait*, sur l'écran d'où partait le geste qui efface.
Il dit maintenant que les séries finissent d'arriver.

**Ce qu'on assume** : une séance terminée sans aucune série validée — 0 cas sur 1 235 en
base — se verrait refuser « Modifier » pour toujours. Refuser à tort un geste correctif
coûte un tap ; l'accepter à tort coûte les séries de la séance.

### 7 duovicies.1 bis Deux appareils sur la même séance effaçaient les séries l'un de l'autre — décidé le 12/10/2026 (chantier 83)

> **Même famille que le §7 duovicies.1 : « supprimer tout ce qui n'est pas dans ma liste » efface ce que l'appareil
> n'a jamais vu.** Prouvé au banc le 12/10 (82) : B reprend la séance de A ; A valide une 3ᵉ série ; le geste suivant
> de B envoie sa liste, et la 3ᵉ série de A disparaît de la base, avec son record et l'observation de son pari. La
> base garde la version du dernier qui envoie ; chaque geste de l'un efface l'autre.

**La règle** : l'envoi des séries d'une séance (`remplacerSeries`) ne supprime en base **que les séries que cet
appareil connaît** et qui ne sont plus dans sa liste. **Connues** = les séries que l'appareil a lui-même envoyées pour
cette séance, plus celles qu'il a chargées depuis la base (reprise d'une séance, ouverture d'une séance pour la
modifier). Une série jamais vue par l'appareil n'est jamais supprimée par lui. L'upsert ne change pas.

Les cas d'un seul appareil ne changent pas : dévalider, retirer une série du milieu, « Modifier » une séance
terminée suppriment comme avant, parce que ces séries sont connues.

**Hors de cette règle** (chantier 84) : la fermeture et la reprise silencieuses d'une séance vivante d'un autre
appareil, et deux appareils qui écrivent le même rang. *Le rang en conflit reste une **limite assumée** (tranché le
22/10/2026, audit du 16/10, E17) : le cas est rare (une personne, une séance ouverte sur deux appareils) ; une
correction coûterait une resynchronisation lourde. L'écran dit déjà « 1 envoi refusé ».*

### 7 duovicies.1 ter Une séance vivante d'un autre appareil — décidé le 12/10/2026 (chantier 84)

> **Le moteur propose, l'utilisateur décide : une séance ne se ferme ni ne se reprend en silence quand quelqu'un s'en
> sert encore.** Prouvé au banc le 12/10 (82) : B qui commence une séance fermait celle de A sans rien dire ; A qui
> rechargeait son app fermait celle de B ; B qui ouvrait l'app reprenait celle de A.

**Vivante** : la séance `en_cours` d'un autre appareil dont la dernière série validée (`validee_a`), ou à défaut le
début, date de **moins de 45 minutes**. Au-delà, elle est **abandonnée** (plantage, téléphone éteint) et se traite comme
avant : refermée ou reprise sans question. Pourquoi 45 : sur les vraies séances, 99 % des repos entre deux séries
validées durent moins de 21 minutes, le plus long 31.

| Moment | Séance de l'autre appareil vivante | Abandonnée |
|---|---|---|
| J'ouvre l'app, pas de séance ici | Feuille : « Une séance est en cours sur un autre appareil » · « {titre} · dernière série à {heure}. » · **La continuer ici** / Pas maintenant. « Pas maintenant » : rien ne bouge ; la question revient à la prochaine ouverture tant qu'elle est vivante | reprise, comme avant |
| Je commence une séance | Feuille : même titre · « {titre} · dernière série à {heure}. Une seule séance à la fois : la terminer pour commencer celle-ci ? » · **La terminer et commencer** / Annuler | refermée, comme avant |
| J'ouvre l'app avec une séance ici | **rien** : la séance vivante de l'autre n'est jamais refermée | refermée, comme avant |

Sans séance vivante : aucune question. « dernière série » devient « commencée à {heure} » quand elle n'a aucune série.

**Limite assumée — la séance commencée hors ligne** : sans réseau, l'app ne peut pas savoir ; le conflit n'apparaît
qu'à l'envoi, qui referme l'autre séance comme avant. Rare, et sans perte depuis le chantier 83 : seul le statut change,
et « Terminer » sur l'autre appareil le répare. Noté pour plus tard : une file qui attend une décision.

### 7 duovicies.2 « −15 » sous la borne fabriquait une cible que rien ne fige

> ⚠️ **Remplacé par §7 tervicies** (barré le 22/10/2026, audit du 16/10, E19). « `−15` refuse de descendre » ne vaut
> plus : `ajusterCible` est une arithmétique bornée dans `[0, REPOS_MAX]` (`seance.js`), un repos en cours peut arriver
> à zéro, et c'est `cibleArmable` qui décide de l'armement, jamais de l'extinction. Le texte ci-dessous reste comme
> trace.

Le §7 novodecies a fermé la porte de l'**armement**. Celle de l'**ajustement** est restée
ouverte :

```
cible 60 s, quatre fois −15 → ajusterCible borne à 0
  reposFige(0, s) rend faux pour TOUTE seconde  (et c'est juste : sans cible, rien ne fige)
  rendreChrono rappelle alors assurerMinuteur() à chaque passage
  → le chronomètre compte jusqu'à la fin de la séance, sans jamais se figer
```

Zéro n'est ni « armé » ni « désactivé » : c'est un **troisième état**, et il n'a pas de
sens. `cibleArmable` — la fonction pure écrite au chantier 45 précisément pour cette
décision — n'avait qu'**un seul appelant**, `demarrerChrono`. Elle gouverne maintenant
l'ajustement aussi.

> **Tranché : `−15` sous la borne REFUSE de descendre. Il ne désactive pas.**
>
> Désactiver est un geste **explicite** (§7 sexdecies.3 : le bouton « Désactiver » de la
> molette, qui écrit `null`). Un réglage par pas de 15 s ne doit pas se transformer en
> suppression parce qu'on a appuyé une fois de trop — et quelqu'un qui voulait 15 s ne
> voulait pas « plus de repos du tout ». C'est aussi ce que le §7 novodecies.2 dit déjà de
> ces deux boutons : ils servent à *ajuster une cible mal réglée pendant qu'elle court*.

⚠️ **Et le banc ASSERTAIT l'état défectueux.** `« −15 ne descend JAMAIS sous zéro »`
exigeait l'affichage « cible — », c'est-à-dire exactement ce que le §7 novodecies
interdit. Le banc ne constatait pas le défaut : il le **verrouillait**, et il l'a fait
vivre deux chantiers. L'assertion est retournée.

### 7 duovicies.3 Deux surfaces promettaient un moteur qui n'existe pas

`index.html` annonçait « le moteur recalcule la cible séance après séance » quand
`seance.js` écrit en toutes lettres « Rien n'est prédit ici ; le moteur parlera au
chantier 5 ». L'état vide de la bibliothèque disait « les charges, c'est le moteur qui
les **décide** ».

**Le moteur viendra ; les phrases attendront.** Corriger l'une des deux aurait été la
maladie que ce chantier soigne par ailleurs.

> **Reste au présent, et non corrigé :** la note « POURQUOI » du profil — « Le moteur
> propose des charges en mode Progresser » — est une **copie de spec validée**
> (`ECRAN-PROFIL-V1` §2.3) qui définit le sens d'un réglage. Elle se retouche avec sa
> spec, pas dans un chantier de défauts.
>
> *À revoir avec la voix (04/11/2026, 243) : le profil affiche aujourd'hui « Je propose des charges » (`profil.js`) ; la note
> citée ici date d'avant. La règle de voix (MOTEUR §20.2 : « le moteur » n'apparaît dans aucune phrase) reste à confronter à ce
> texte avec sa spec `ECRAN-PROFIL-V1` §2.3. Signalé seulement : aucun texte affiché n'a été changé.*

### 7 duovicies.4 « ← Séances » empilait au lieu de remonter

Le bouton appelait `afficherSemaine()`, qui **empile** une entrée au lieu de retirer
celle qu'on quitte. Conséquence mesurée : depuis le détail, il fallait **trois** retours
d'Android pour sortir de l'app, et l'un d'eux **rouvrait le détail** qu'on venait de
quitter. Celui de la page d'exercice avait été corrigé au chantier 40 pour cette raison
exacte ; les deux faisaient depuis le même geste de deux façons.

> **Une seule porte : `remonter(repli)`.** `history.back()` quand il reste une de nos
> entrées à retirer, le repli sinon.

**Le repli n'est pas du zèle.** Au fond de notre pile, `history.back()` est **absorbé**
par `THSortie` (l'ancre) : sans repli, le bouton serait **mort** après un rechargement
direct sur `/seance/<uuid>` ou `/exercice/<slug>`. Ce trou existait sur le bouton de la
page d'exercice depuis le chantier 40 — le banc ne l'avait jamais vu parce qu'il empile
toujours une entrée avant de cliquer.

⚠️ **Et il a fallu corriger ce qui rendait le retour faux.** `modifierSeance` et
`enregistrerEdition` étaient les **deux seules** navigations vers l'onglet S’entraîner à
empiler ; les cinq autres remplacent déjà. Un aller-retour « Modifier → Enregistrer »
laissait donc deux entrées de plus, et `history.back()` remontait alors sur `/saisie` —
le bouton mentait sur sa destination. Les deux remplacent désormais, comme leurs
voisines : **rouvrir un écran pour le corriger n'est pas un cran de plus dans le
parcours, c'est le même endroit dans un autre mode.**

> **Famille non traitée, signalée** : `btn-retour-routine`, `btn-retour-volume`,
> `btn-retour-poids` et `btn-retour-mes-exos` empilent tous de la même façon. Chaque
> aller-retour Progression ↔ Poids ajoute deux entrées. Même défaut, même correction
> (`remonter`) — hors du périmètre demandé.

## 7 tervicies. Le repos prescrit et le repos en cours — deux objets, 18/09/2026

> *Numérotée `tervicies` et non `unvicies` comme le portait le delta : `7 unvicies` était déjà
> pris par « Le niveau 1 de la cascade ». Les renvois du code disent `§7 tervicies`.*

Précision après essai du chantier 47, qui avait appliqué la bonne règle au mauvais objet.

| | Ce que c'est | Ce que `−15` y fait |
|---|---|---|
| **le repos PRESCRIT** | `routine_exercises.repos_cible_s`, une **consigne** | rien. Il ne se règle qu'à la molette (§7 sexdecies), et le **désactiver est un geste explicite** |
| **le repos EN COURS** | le décompte qui tourne après une validation | **il le raccourcit. À zéro, la barre disparaît.** |

> **C'est ce que fait n'importe quel minuteur.** Quatre appuis sur `−15` pendant un repos de
> 60 s veulent dire « arrête-toi maintenant », pas « refuse-moi ».

**Et le §7 novodecies le disait déjà** : ces boutons servent à *« ajuster une cible pendant
qu'elle court »*. Une cible qui court peut arriver à son terme.

### Ce que ça ne remet pas en cause

**Le défaut du chantier 45 reste corrigé** : un repos **jamais prescrit** (`NULL`) n'arme aucun
chronomètre.

> `cibleArmable` décide de l'**armement**, jamais de l'**extinction**. Un repos arrivé à son
> terme n'est pas un repos qui n'a jamais existé.

⚠️ **Le banc verrouillait le défaut deux chantiers durant** : son assertion exigeait
« cible — » après quatre `−15`, l'état même que le §7 novodecies interdit. Il ne le constatait
pas, il le **défendait**. Troisième occurrence du motif — voir aussi le test du chantier 44 qui
promettait dans son nom ce que son corps ne faisait pas.

### 7 tervicies.1 Ce que le code fait, au chantier 49

`ajusterCible` redevient de l'**arithmétique bornée** — elle rend une valeur dans `[0, REPOS_MAX]`
et ne dit rien de ce que zéro signifie. Le sens est ailleurs, dans un prédicat qui lui est
**délibérément séparé** de `cibleArmable` :

| prédicat | question | appelé par |
|---|---|---|
| `cibleArmable(cible)` | « ce repos doit-il **commencer** ? » | `demarrerChrono` |
| `reposEcoule(cible)` | « ce repos est-il **fini** ? » | `ajusterRepos` |

Les deux posent aujourd'hui le même test sur le nombre, et restent deux fonctions exprès : le
jour où l'armement exigerait un plancher — cinq secondes, disons — une extinction qui en
dériverait déclarerait **fini** un repos de trois secondes encore en train de courir.

À zéro, `ajusterRepos` éteint par la **même porte que « Passer »** (`eteindreChrono`) : objet,
minuteur et barre s'en vont ensemble. Le repos PRESCRIT de la routine, lui, n'a pas bougé — le
réglage en séance ne s'écrit nulle part (§7 septies.2).

### 7 tervicies.2 Le bouton qui NOMME sa destination y va — 18/09/2026

Même chantier, second défaut, même famille : **une surface qui annonce autre chose que ce
qu'elle fait.**

Le §7 duovicies avait retiré l'empilement de « Modifier » et « Enregistrer », et laissé
`← Séances` sur `history.back()`. Or `history.back()` rend **l'entrée précédente**, qui n'est la
liste des séances que si l'on vient d'y passer. Un libellé est une promesse écrite ; elle ne
peut pas dépendre du chemin parcouru.

> **La règle, désormais :** un « ← » qui **nomme** sa destination y **navigue**, en remplaçant ;
> un « ← » qui n'en nomme **aucune** remonte l'historique.

| bouton | libellé | comportement |
|---|---|---|
| `btn-retour` (détail) | « ← Séances » — **nomme** | navigue vers la liste, `remplacer: true` |
| `btn-retour-exercice` | « ← Retour » — ne nomme rien | `remonter` (la page s'atteint depuis trois écrans) |

Le grief du §7 duovicies contre la navigation explicite portait sur l'**empilement** (« l'un des
retours ROUVRAIT le détail »), pas sur l'explicite : en remplaçant, le détail quitté disparaît
de l'historique au lieu d'y dormir. **Coût assumé** : l'entrée remplacée reste comptée dans
`pile`, donc un retour d'Android depuis la liste ne fait rien de visible avant que le suivant
n'atteigne l'ancre — un appui invisible, contre une promesse tenue.

⚠️ **Le défaut signalé sur device ne s'est PAS reproduit au banc** sur le dépôt d'après le
chantier 47 : chemin complet sur une page neuve, `← Séances` ramène bien à la liste, et **aucun
bouton libellé « Saisie » n'existe** dans `v2/` (le mot y est un `<h1>`, en haut à gauche de
l'écran Saisie — c'est ce qu'on voit une fois arrivé là). L'explication la plus probable est une
**coquille antérieure au 47**, où `history.back()` atterrissait précisément sur `/saisie`. La
correction ci-dessus ne dépend d'aucune de ces deux lectures : elle rend la destination
**indépendante de l'historique**.
*Mise à jour du 05/11/2026 (243, source : `app.js` ~18799-18800) : câblé — `btn-retour` appelle `afficherSemaine(null, true)` (destination nommée, en remplaçant), `btn-retour-exercice` appelle `remonter(afficherSemaine)`. Reste **à confirmer au téléphone**, sur un appareil, que « ← Séances » ramène à la liste par tous les chemins.*

⚠️ **Et une mesure du chantier 47 était vide** : le banc de séance réutilise une seule page, dont
`history.length` sature à **50** (plafond de Chrome). L'assertion « la profondeur n'a pas
augmenté » y était vraie par saturation, pas par correction. Toute mesure de profondeur exige
désormais une **page neuve** — c'est la configuration discriminante du §2 quater pour
l'historique.


## 7 quatervicies. Le chronomètre, revu le 18/09/2026 — chantier 50

Deux constats d'Aurélien sur appareil, le même jour, sur le même objet.

### 7 quatervicies.1 Un compte à rebours, pas un chronomètre

Le grand nombre de la barre était le temps **écoulé** : il montait de `0:00` vers la cible,
écrite en petit à côté. Il **descend** désormais de la cible vers `0:00`.

```
AVANT — il monte                            APRÈS — il descend
┌─────────────────────────────────┐      ┌─────────────────────────────────┐
│ 0:47  −15  cible 3:00  +15  Son ⏭ │      │ 2:13  −15  cible 3:00  +15  Son ⏭ │
│ ███████░░░░░░░░░░░░░░░░░░░░░░░░░ │      │ ███████████████████████░░░░░░░░░ │
└─────────────────────────────────┘      └─────────────────────────────────┘
  la piste se REMPLIT                        la piste se VIDE
```

**Pourquoi.** Entre deux séries, personne ne se demande depuis combien de temps il souffle —
il se demande **combien il lui reste**. Le montant faisait faire la soustraction de tête, avec
un des deux nombres écrit en petit.

**Et ça rend le §7 tervicies lisible** : « −15 » fait maintenant **descendre** le grand nombre,
et la barre s'en va quand il atteint zéro. Avant, le même appui faisait *monter* le nombre vers
une cible qui, elle, descendait — deux mouvements opposés pour un seul geste.

**La piste suit.** Elle part pleine et se vide. Un remplissage sous un nombre qui descend
raconte deux histoires sur le même écran.

#### Ce qui ne change pas

| | |
|---|---|
| **la mesure** | `repos_s` se calcule toujours à la validation suivante, depuis l'écart entre deux `validee_a`. Il porte le repos RÉEL. **On change ce qu'on montre, jamais ce qu'on observe.** |
| **l'étiquette « cible 3:00 »** | elle reste, et elle en gagne : le grand nombre ne dit plus *quelle* est la cible une fois lancé. C'est elle que `−15`/`+15` règlent. |
| **l'arrêt à l'échéance** (§7 septies.3) | même règle, direction inversée : « figé sur la cible » devient « arrêté à `0:00` ». |

> ⚠️ **Jamais de négatif.** Un « −0:38 » qui grossit est un reproche, et le chronomètre
> informe — il ne commande pas (§7 ter.3). Il s'arrête à zéro et y reste.

#### Deux prédicats, séparés — comme au §7 tervicies.1

`reposFige` décide de l'**arrêt du minuteur** ; `secondesRestantes` décide de l'**affichage**.
Ils s'accordent tant que la cible est positive, et un test épingle cet accord seconde par
seconde — un écart donnerait soit un `0:00` qui continue de battre, soit un décompte arrêté sur
un nombre non nul.

Sans cible, il ne reste rien à décompter : **zéro**, jamais le temps écoulé. Le cas ne s'arme
plus depuis le chantier 45, mais la fonction reste **totale**.

⚠️ **Le piège de mesure, troisième occurrence.** L'assertion du banc sur le dépassement lisait
`/0:15/` sur `#repos` **entier** — or l'étiquette à côté dit toujours « cible 0:15 » : elle
serait passée quoi qu'affiche le grand nombre. Même famille que le « cible — » du
§7 novodecies : **mesurer le texte autour plutôt que la valeur.** Les assertions lisent
désormais `#repos .repos-g`.

### 7 quatervicies.2 La molette retarge le décompte en cours

Constaté sur appareil : **régler le repos d'un exercice pendant qu'on se repose ne changeait
rien à la barre.** Le chronomètre avait copié sa cible à l'armement, et plus personne ne la
relisait — `repos_cible_s` n'était lu que par `demarrerChrono`, à la validation **suivante**.

> **Le §7 tervicies n'est pas contredit, il est ORIENTÉ.** Il sépare deux objets pour
> empêcher un « −15 » de désactiver une **consigne** ; il ne dit pas qu'un geste doit
> rester sans effet. Le fil ne va donc que dans un sens.

| geste | repos **prescrit** | repos **en cours** |
|---|---|---|
| `−15` / `+15` sur la barre | **intact** | raccourci / rallongé |
| molette sous l'exercice | écrit | **suit — s'il est à lui** |

Désactiver le repos pendant qu'il court, c'est dire « pas de repos ici » : la barre s'en va,
exactement comme le `−15` arrivé à zéro.

#### La garde, qui est la moitié risquée

Le chronomètre retient désormais **qui l'a armé**. Sans ça, régler le repos de l'exercice B
retargerait le décompte lancé par A — pire que le trou qu'on bouche.

L'identité est le **couple (indice, slug)**, et pas l'un des deux : la séance n'a **aucun
identifiant par exercice**, l'indice bouge à la réorganisation, et le slug ne distingue pas
deux fois le même exercice. Les deux ensemble échouent **fermé** : dès qu'ils divergent —
après un « Ranger », par exemple — on ne retarge **rien** plutôt que de retarger au hasard.

#### Une seule règle, `appliquerCible`

Deux gestes changent la cible d'un repos qui court ; ils en tirent les **mêmes** conséquences
(extinction à zéro, réarmement de la sonnerie si la cible repasse devant l'écoulé, relance ou
arrêt du minuteur). Deux copies de ces quatre lignes, c'est la garantie qu'un chantier futur en
corrigera une sur deux.

⚠️ **On relit la valeur POSÉE, jamais celle demandée.** `definirReposCible` refuse ce qui sort
de `[5, 1800]` et rend la séance **inchangée** : retarger sur la valeur demandée ferait bouger
la barre pendant que la consigne, elle, n'aurait pas bougé — les deux se remettraient à dire
deux choses différentes, ce qui est exactement le défaut qu'on répare.


## 7 quinvicies. Le repos fini — une règle, un endroit, 18/09/2026 (chantier 51)

Constaté sur appareil après la PR #290 :

```
−15 −15 −15 jusqu'à zéro   →  la barre DISPARAÎT        ✅
le décompte y arrive seul  →  la barre RESTE, figée     ❌
```

**Deux chemins arrivent au même état, un seul l'éteignait.** L'extinction était branchée sur le
**geste** d'ajustement (`ajusterRepos`), pas sur l'**état** « le décompte est à zéro ». Même
maladie que le fantôme au 39, le volume au 40, `derniereSaisie` au 46 et `cibleArmable` au 47 :
une règle appliquée à un endroit sur deux (`CADRAGE-V2` §2 undecies).

> **LE DÉCOMPTE À ZÉRO ÉTEINT LA BARRE, QUELLE QUE SOIT LA FAÇON D'Y ARRIVER.**
> Un `−15` n'est qu'un moyen d'y arriver plus vite. Ce n'est pas un second comportement.

Ça **simplifie** : il n'y a pas deux cas à coder, il y en a un, lu au bon endroit.

### 7 quinvicies.1 Où vit la décision

| | avant | après |
|---|---|---|
| **la règle** | `appliquerCible`, atteinte par un geste | `rendreChrono`, atteint à chaque seconde |
| **le prédicat** | `reposEcoule(cible)` — voyait le chemin du geste · `reposFige(cible, s)` — voyait le chemin du temps | **`reposTermine(cible, secondes)`**, qui est `secondesRestantes(…) === 0` |

`rendreChrono` est le seul endroit qui voie l'état à chaque seconde ; c'est donc le seul qui
puisse conclure pour tout le monde. `appliquerCible` pose la cible et redessine, et n'en sait
plus rien.

**L'ordre compte** : le repos qui se termine **s'annonce**, puis la barre s'en va. Éteindre
d'abord avalerait le bip du dernier passage — celui, justement, qui dit que c'est fini. Une
cible tombée à zéro par un `−15` ne sonne pas : quelqu'un qui coupe son repos n'a pas besoin
qu'on le lui annonce.

### 7 quinvicies.2 Ce qui disparaît avec l'état figé

Il n'y a plus de troisième état. **Une barre affichée est une barre qui compte ; une barre qui
ne compte plus n'est plus affichée.** En conséquence :

- la classe `.repos-g.fige` et son drapeau `vue.fige` sont **supprimés** — ils marquaient un
  chronomètre arrêté sur sa cible, état qui n'existe plus ;
- `assurerMinuteur()` est inconditionnel ; l'arrêt ne vit plus que dans `eteindreChrono` ;
- **`0:00` n'est jamais dessiné** : la dernière image est `0:01`.

### Ce que ça ne remet pas en cause

Un repos **jamais prescrit** (`NULL`) n'arme aucun chronomètre — chantier 45, et la distinction
du §7 unvicies : `cibleArmable` décide de l'**armement**, jamais de l'extinction. **Un repos
arrivé à son terme n'est pas un repos qui n'a jamais existé.**

Et la mesure ne bouge pas : `repos_s` se calcule toujours à la validation suivante, depuis
l'écart entre deux `validee_a`. **La barre s'en va, l'observation continue.**

### 7 quinvicies.3 La configuration discriminante

⚠️ **Les deux chemins dans le MÊME test.** Sur le chemin du `−15` seul, « éteint sur l'état »
et « éteint sur le geste » donnent exactement le même écran — c'est précisément ce qui a
laissé passer le défaut, et ce qu'un test par chemin ne montrerait toujours pas. Appariés :
une seule règle les passe tous les deux, une règle branchée sur le geste fait tomber le
premier, aucune règle les fait tomber tous les deux.

⚠️ **Et on mesure l'EXISTENCE de la barre, pas son contenu.** Lire `#repos` entier ne prouve
rien : l'étiquette « cible 0:15 » y reste affichée quoi qu'il arrive — piège trouvé au
chantier 49, et devenu franchement trompeur ici puisqu'il n'y a plus de grand nombre à lire.


## 7 septies ter. La charge approchée et « Ajoute tes élastiques » — décidé le 24/10/2026 (prompt 163)

**24/10/2026, décision d'Aurélien.** (1) Une charge que le coach propose sans l'avoir jamais vue sur cet exercice s'écrit « **≈ 35 kg** » (le « ≈ » suivi d'une espace insécable) dans l'en-tête, la consigne et le constat ; sous la ligne, une phrase dit le pas du matériel. La case de charge est **préremplie** de ce chiffre et reste modifiable ; dès qu'une charge est notée, elle est connue et le « ≈ » disparaît. Jamais de « un cran au-dessus » sans chiffre pour un exercice en kg (MOTEUR §10.4). (2) Dans la colonne « Élastique » d'une ligne sans élastique déclaré : « **Ajoute tes élastiques** » ouvre une feuille pour choisir par son nom (Noir, Violet, Rouge, Bleu, Vert, Jaune) ou par son poids ; la feuille écrit la liste du Profil (« Ma salle ») puis se ferme.

## 8. Reste ouvert

> *04/11/2026 (243) : ce qui est barré est fait (le numéro du chantier ou le nom de la fonction dit où) ; le reste n'a pas
> été re-vérifié et garde son statut d'origine.*

- ~~**Écran de fin de séance** : titre, note, photo, salle.~~ *Fait : §7 septies.4 et 4 bis (récap, chantier 71) — SAUF la photo : jamais faite, retirée du périmètre (16/12/2026, constaté dans `rendu.js`).*
- ~~**Ajouter une quatrième série** en cours de séance — non prévu par la maquette.~~ *Fait : le bouton « + Série » par branche
  (`boutonsAjoutSerie`, `rendu.js`).*
- **Réchauffement tardif** (au tour 3 après une longue pause) : aucune place
  prévue. Jugé acceptable, se saisit comme une série normale.
- **Fin de bloc** : quand le dernier tour est validé, plus rien n'est éclairé. Il
  faut que le bloc suivant s'allume.
- **Glissement tactile sur Android Chrome** en PWA — le geste le plus fragile de
  l'écran, en conflit avec le défilement vertical. Une liste repliée tient sans
  défiler jusqu'à 8-9 blocs ; les séances du compte de référence font de l'ordre de 8 exercices. Pile à la
  limite.
- **Menu qui sort de l'écran** en bas de liste (il se pose sous les trois points).
- **Largeur réelle** de l'écran du téléphone de référence — maquettes faites à 380 px, l'appareil
  est peut-être à 360. Noms longs = point de rupture. En cas de problème : noms sur
  deux lignes plutôt que troncature (237 entrées au catalogue, ambiguïtés réelles).

---

## 9. Migration de la session précédente à reporter

> *04/11/2026 (243) : périmé. `v2_036_sessions_salle` est consignée dans `SCHEMA-REEL.md`, qui fait foi ; la section reste pour la
> trace.*

`v2_036_sessions_salle` — appliquée et vérifiée, **pas encore consignée dans
`SCHEMA-V2_2.md`**. Ajoute à `sessions` : `salle` text (contraintes 1-60
caractères, non vide) et `salle_norme` text généré, qui replie en plus les traits
d'union et apostrophes en espaces par rapport au patron `elastique_norme` — pour
que « Basic-Fit » et « Basic Fit » donnent la même pastille.

**Prochain numéro libre : il ne se recopie pas** (`v2_037` le jour où cette section a été écrite ; `SCHEMA-REEL.md` et `list_migrations` font foi, précisé le 07/10/2026). La numérotation a déraillé historiquement
(deux `v2_025`, deux `v2_026`) — toujours `list_migrations` avant de nommer.

---

## 10. Doctrines dégagées

- **Une étiquette qui se déduit ne se stocke jamais** (dégressive, rest-pause,
  A1/B1/C1, tour).
- **Ce que la donnée importée ne sait pas, la saisie en direct peut le savoir** —
  ne pas transposer une limite d'import en limite de produit.
- **Un chiffre qui traîne dans les notes doit être remesuré avant d'être utilisé**
  (les supersets étaient notés à 38 %, mesure réelle 48,7 %).
- **Le moteur n'a pas besoin de prévoir, il a besoin de ne pas contredire.**
- **Une intention datée bat une observation antérieure à sa date.**
- **La destination se calcule, le délai se prédit** — on affiche le prochain palier, jamais le nombre de séances pour l'atteindre


### 7 quater.8 Les figures en secondes — décidé le 23/10/2026 (prompt 149)

Une figure s'affiche en secondes : la première ligne porte l'étiquette « max » (fantôme : le max de la dernière fois), la
suivante « après ton max », les tenues suivantes visent 50/60/70 % du max du jour. Messages au-dessus de la ligne : « Ton max
la dernière fois : 20 s. Essaie de faire mieux, proprement. », puis « 22 s : 2 s de plus que la dernière fois. Tes tenues : 13 s. ».
Carte : « 22 s tenues, deux séances de suite. » (Franc : « … aujourd'hui. »). « Ton échelle » et « Tes échelles » lisent le seuil en secondes.
L'écran lit le plan ; il ne calcule rien. Voir MOTEUR §9.17 ter.

### 7 duodecies.3 bis Renommer le dossier, et l'app qui relit les routines — décidé le 24/10/2026 (prompt 155)
24/10/2026, décision d'Aurélien (maquette « renommer-dossier v1 », trois questions : oui).
**Le menu du dossier.** La tête de chaque dossier (pas « Sans dossier ») porte un « ⋯ » qui ouvre une feuille à une entrée,
« Renommer le dossier ». La feuille : le nom prérempli ; « Tes N routines et ton cycle en cours suivent le nouveau nom. » (sans
cycle : « Tes N routines suivent le nouveau nom. ») ; « Renommer » / « Annuler ». Mêmes règles qu'un nom de dossier (1 à 40
caractères, `dossierValide`). Un nom déjà pris — par une routine (archivée comprise) ou un cycle — est REFUSÉ, jamais fusionné :
« Un dossier s'appelle déjà « … ». », bouton éteint. La casse suit la règle des dossiers : « sèche » et « Sèche » sont deux
dossiers. Fonction pure : `Routines.planRenommageDossier(routines, blocs, ancien, nouveau, maintenant)`.
**L'exécution.** Toutes les routines du dossier, archivées comprises (`majRoutine`, en direct), PUIS tous ses cycles, en cours et
passés (`poserBloc`, `modifie_a` à jour, par la file), puis `programme_construit_dossier` s'il vaut l'ancien nom, l'état « replié »,
puis `chargerRoutines` et le rendu. Les routines d'abord : hors ligne la première écriture échoue et rien n'a bougé ; une
écriture qui échoue en route rend les précédentes. Les paris (`predictions.fondement.dossier`) ne changent pas (immuables).
**L'app relit les routines.** À la ré-entrée (retour au premier plan, `reentrer`), au plus une fois par minute, JAMAIS pendant
une séance ni quand l'éditeur d'une routine, une duplication ou un renommage est ouvert ; l'affichage ne change que si la
signature (ids, noms, dossiers, `modifiee_a`, archivage) a changé ; un échec réseau garde l'affichage.
**24/10/2026 (prompt 164) — une réponse lente n'écrase pas une écriture plus récente.** `chargerRoutines` (et le vidage d'un
changement de compte) incrémente un compteur de génération des routines ; la relecture le lit AVANT sa requête et jette sa
réponse s'il a bougé (renommer un dossier pendant que la 4G répond ne ramène plus l'ancien nom). Fréquence, gardes et signature
inchangées. **Et la signature voit le contenu** (164, D2) : `modifiee_a` n'est écrite que pour un nom ou un dossier, jamais pour un exercice
ou une série ; la signature compare donc aussi le rang, les jours, la note, les exercices et leurs séries (choix : le client
n'attend aucun écrivain, ni trigger, ni autre appareil pour tenir un `modifiee_a` à jour).
**Les feuilles « Renommer » et « Dupliquer » se remettent à zéro à toute fermeture** (164, D3 : retour d'Android, fond, « Annuler »),
sinon `renommage` / `duplication` bloquaient la relecture jusqu'au rechargement. Fermée pendant l'écriture (D11), la feuille laisse
`renommage` en place jusqu'à la fin de l'écriture, qui le remet à zéro sans redessiner ni lever d'exception. « Éditeur ouvert » se lit sur la vue, pas sur `brouillon` (qui n'est remis à zéro qu'au changement de compte : après un premier éditeur
ouvert, la relecture ne jouait plus jusqu'au rechargement) ; la saisie non enregistrée vit dans `brouillonLocal` et n'est jamais touchée.
Cache 292.

### 7 quater.9 L'ordre de l'écran Saisie — « rien d'autre que les routines, sauf s'il y a quelque chose à dire » — décidé le 25/10/2026 (prompt 171)

**25/10/2026, décision d'Aurélien** (maquette `maquette-saisie-avis-v1`, « tout est ok ») : « s'il n'y a rien à dire, n'affichons rien
d'autre que les routines ». Aucun texte de carte, aucune règle d'apparition, aucune donnée ne changent : **seule la place change**. L'ordre, de haut en bas :
1. **A · À faire** (cartes ouvertes, liseré ambre à gauche, chacune seulement quand elle a lieu d'être) : la fin de cycle ou de bloc
   (`#carte-fin-saisie` ; la carte `carteFinDeBloc`, lue sur `programmeDuDossier` ; **220 (02/11/2026) : elle n'est plus dans `#liste-routines`** — une notion, un seul endroit ; le banc vérifie qu'une seule carte est à l'écran), la semaine qui déraille (`#carte-semaine`), la routine pas finie d'enregistrer (`#bandeau-reprise`).
2. **B · « Le coach te dit (n) »** (`#avis-coach`) : une ligne repliée qui regroupe `#carte-echelles`, `#carte-manque`, `#carte-cycles`,
   `#bandeau-phase` (chacune garde sa règle, son texte et ses gestes). La ligne montre les titres courts (« Échelles · Ce qui manque ·
   Cycles · Phase », seulement ceux présents) et le nombre ; un toucher l'ouvre, un autre la referme ; elle ne s'ouvre jamais d'elle-même.
   **Un point ambre** tant qu'un avis n'a pas été vu : l'ouvrir les marque vus — une préférence de CET appareil (`localStorage`
   `th-v2-avis-vus`, try/catch, aucune écriture en base). Un avis vu redevient neuf quand son texte change (une autre semaine
   d'échelles). Un avis lu reste dans la ligne tant que sa règle le montre ; il en sort quand elle ne le montre plus. **Sans avis, la ligne n'existe pas.**
3. **Les routines** (`#liste-routines`), comme avant.
4. **C · En bas, discret** : `#bandeau-questionnaire` et `#bandeau-installer`, en une ligne de texte, seulement quand ils s'affichent.
Le bloc « Groupe » (`#groupe-accueil-saisie`, doublon de l'accueil) ne s'affiche plus dans Saisie ; il reste sur l'accueil (`#groupe-accueil`).
**Invariant d'écran (banc `saisie-avis`)** : sans carte A, sans avis, sans questionnaire ni installation, le premier élément visible sous
l'en-tête est la liste des routines. Cache 300.

## Refonte « Vivant » — la séance en cours (173, 25/10/2026, décision d'Aurélien)
Aucune donnée, aucune règle, aucun texte retiré : la forme change. (1) **La consigne du jour en héros** : « Aujourd'hui : 105 kg × 5. » devient, sous l'étiquette « AUJOURD'HUI » (CSS), la charge en Barlow Condensed 40 px `--accent`, « kg × » 24 px `--texte-2`, les reps 40 px `--texte` ; « réserve N » à droite, contour ambre. Le texte reste dans le DOM mot pour mot (`aria-label` = la phrase complète). Les autres formes (« 130 kg × 4 sur les 2 dernières séries », « Le cran au-dessus », temps, distance, élastique, « ≈ » de la 163, décharge) gardent leur phrase, en Condensed 22 px (`.consigne-grande`). (2) « Si ça passe… » : bulle `--panneau-2`, la charge × reps en gras ambre. (3) Une série validée s'allume : fond vert ~11 %, numéro et case ✓ pleins `--reussi`, le mot « fait » dans la colonne effort si elle est vide (animation de la coche 200 ms, coupée par `prefers-reduced-motion`). (4) La réaction du coach : texte `--texte`, liseré ambre de 3 px à gauche. (5) Le chrono de repos : chiffres ambre, barre ambre de 4 px. Cache 302.

## Refonte « Vivant » — la Progression (§7 bis.14, 173, 25/10/2026, décision d'Aurélien)
Mêmes données, mêmes textes : (1) un chiffre héros par carte qui en a un (le mois : « 13 t » 38 px puis « 14 » 26 px en Condensed ; le poids de corps 42 px, sa variation en `--donnees`) ; (2) les liserés dorés retirés (les cartes ressortent par leur surface) ; (3) le volume par muscle en barres horizontales `--donnees` (largeur proportionnelle au plus grand, le nombre à droite) ; (4) le dernier record : étoile et pastille « RECORD » `--record`, la charge × reps en gras ; (5) les courbes lisent les jetons (`--donnees` pour la série principale, `--record` pour la ligne du meilleur atteint) — il n'y a pas de Chart.js dans l'app : ce sont des SVG, colorés par classes CSS ; (6) « Peser » sur la carte du poids de corps (la même feuille que la ligne « Poids » du Profil) et « Tous mes exercices » sous les trois derniers exercices de « Par exercice » (la même destination que la porte du Profil, qui reste).

## Refonte « Vivant » — l'accueil, « Prochaine séance » (173, 25/10/2026, décision d'Aurélien : « l'app plus directe »)
En tête de Mes séances (`#prochaine-seance`) : la première routine qui reste à faire dans le tour (`Routines.routineSuivante` : l'ordre de la bibliothèque, dans le dossier de la dernière routine faite ; *changé le 30/12/2026, voir `deltas/2026-12-30-prochaine-seance-le-tour.md`*). Sans séance faite d'une routine encore présente (ou archivée), pas de carte *(changé le 23/12/2026 : la première routine d'un programme, voir le delta de ce jour)*. La carte : « PROCHAINE SÉANCE », le nom, « n exercices · n séries · durée estimée » (comme la carte de routine de Saisie), [Démarrer] — le MÊME démarrage que Saisie (`demarrerRoutineParId`, carte « peu de temps » comprise) — et « Autre routine › » vers Saisie. Pendant une séance en cours, [Reprendre] rouvre la séance. L'historique de la semaine reste dessous, inchangé ; les cartes suivent le lot 1 (chiffres en Condensed).

**Delta du 21/11/2026 — pendant une séance en cours, la carte décrit CETTE séance.** Défaut constaté en prod : une séance « Haut B » en cours, la carte disait « PROCHAINE SÉANCE · Bas A · … » avec « Continuer la séance », qui rouvrait Haut B. Désormais, séance en cours : étiquette « SÉANCE EN COURS », nom = le titre de la séance, méta « N exercices · F/T séries » (T = `Routines.apercu` sur les exercices de la séance, F = `Seance.compter(…).travail`, la règle unique `compteSeriesTravail`), bouton « Continuer la séance » ; « Autre routine › » est masqué (lancer une autre routine depuis là n'a pas de sens) ; plus de durée estimée. L'app ne calcule plus `routineSuivante` pendant une séance. Hors séance, rien ne change. Aucune décision du coach. Tests : `tests/unit/v2-vivant-accueil.test.js`, banc `accueil-en-cours`.

**Delta du 27/11/2026 — la carte lit « la séance d'aujourd'hui », et porte « J'ai peu de temps ».** (1) La routine montrée est celle du planning décalé quand la personne a choisi « {Routine} aujourd'hui · la suite se décale » (MOTEUR §9.24, delta du 27/11), sinon la routine qui suit la dernière faite (ci-dessus). (2) Le pied de la carte : « Démarrer » (pleine largeur restante) et, à droite, une colonne de deux liens discrets, « J'ai peu de temps » au-dessus de « Autre routine › » ; « J'ai peu de temps » ouvre la même feuille que sur la rangée de Saisie, aux mêmes conditions (MOTEUR §9.18, delta du 27/11), absent en décharge et pendant une séance en cours. À 360 px, la colonne fait au plus ~115 px ; le nom, le résumé et « Démarrer » restent les trois éléments de la tête (3 + 1).

## La question de vraisemblance — la saisie vérifiée (185, 29/10/2026, décision d'Aurélien)

Une saisie n'est pas forcément vraie : un doigt qui glisse (152 pour 125), des haltères pris pour la paire, un 100 pour 10 reps. Quand on valide une série dont la charge ou les reps sortent de ce que l'exercice a toujours été, **une ligne apparaît SOUS la série, AVANT qu'elle soit écrite** : la question et ses boutons. **Jamais une fenêtre, jamais un blocage** : « Oui » écrit ce qui a été tapé ; les boutons font au moins 44 px ; le champ concerné est cerclé (`doute`). La règle est `faits.vraisemblanceDeLaSerie` (aucun seuil dans l'écran) ; l'écran pose la question et exécute le bouton touché.

**Seuils** (en dessous de 3 séances faites de l'exercice, seulement l'absurde : une charge de plus de trois fois la plus lourde, ou sous le tiers de la consigne ou de la série d'avant, depuis le 23/12/2026 ; et les reps au-delà de 2,5 fois la cible) — **hausse** : au-delà de +15 % ET +10 kg du meilleur travail (4 kg sur la paire aux haltères) ; **haltères** : *retiré le 05/11/2026 (245)* — la charge aux haltères EST la paire, la question « par haltère, ou les deux ensemble ? » n'existe plus (un poids d'UN haltère après des paires se rattrape par la baisse) ; **baisse** : sous −35 % ET −10 kg de l'habitude (**aux haltères : −4 kg, la même constante que la hausse** — la paire ; borne stricte : 20 → 10 et 16 → 8 posent la question, 12 → 10 (−17 %) et 8 → 4 (exactement 4 kg) non — 05/11/2026, « 20 saisi 10 ») ; **reps** : au-delà de 2,5 fois la cible, ou sous la moitié ; **0 rep** : « Tu as raté la série ? » ; **reps négatives ou décimales** : refusées sur place, sans question, rien d'écrit.

**Les cinq cas** : (1) hausse — « Oui, 152 » / « Corriger » ; (2) haltères — « 22 par haltère » / « 44 par haltère » ; (3) 0 rep — « Oui, manquée » / « J'ai eu mal » (ouvre le geste « J'ai mal » existant) ; (4) reps impossibles — « 10 » / « Oui, 100 » ; (5) **le record confirmé** : quand une hausse confirmée dépasse le meilleur de plus de **20 %**, la question du record vient AVANT le journal des records (immuable) : « Oui, c'est un record » / « Non, ne compte pas » (écrit `sets.hors_calcul = true`). *(Écart connu avec la maquette : 152 sur 125 fait +21,6 %, sous le 20 % lu comme « plus de 20 % de plus » ; la règle du code fait foi.)* Une question de record laissée sans réponse vaut « Oui » à « Terminer » et se perd au rechargement.

**L'apprentissage** : deux « Oui » au même genre de question, sur le même exercice, et on ne le demande plus. Il est gardé **sur l'appareil** (meta IndexedDB `reponsesSaisie`, `{ 'slug|genre': n }`) : une table en base demande une migration, que Claude.ai écrit.

**La série « hors calcul »** reste au journal et au détail (mention « hors calcul »), mais ni les records, ni le palier, ni le niveau, ni les crans voisins, ni les paris, ni le jeu ne la voient (MOTEUR §9.2, I70).

> **Delta du 31/10/2026 (193-1) — la série de recul.** Le type « Série de recul » est dans la feuille du type d'une série (« Plus légère que ta grosse série, avec un repos normal. Ta charge se décide sur la grosse série. »), à l'écran de séance comme dans l'éditeur de routine : « + Série » reprend le type de la dernière série, donc trois reculs se programment en trois taps. La ligne porte la mention « recul » (comme « à l'échec »), son fantôme est la charge du plan (gris, jamais écrite avant la validation), et une phrase de coach au-dessus du premier recul : « Recul : 135 kg, 10 % sous ta grosse série. ». La feuille « Pourquoi » ajoute un paragraphe sur l'écart ; le constat ajoute « Tes reculs tiennent 6-6-6. ». L'aperçu d'une routine compte « 1 × 4 · 3 reculs ». Une semaine allégée retire les reculs non validés ; « J'ai peu de temps » en retire un par exercice avant toute grosse série, jamais le dernier. MOTEUR §9.28.
>
> **Delta du 31/10/2026 (193-5) — les reculs à plus de reps.** Quand les reculs visent plus de reps que la grosse série (« 1 × 4 puis 2 × 8 »), la phrase sous le premier recul dit « Recul : 112,5 kg, 74 % de ton max aujourd’hui. » à la place de l'écart, et le « Pourquoi » donne le max du jour, la marge et le pourcentage. Les reculs suivent la grosse série dès qu'elle est validée. MOTEUR §9.28.

## 7 quindecies.12 La zone de la routine — l'éditeur et l'étiquette — décidé le 31/10/2026 (chantier 193-3)

*(Maquette `v2-atelier/maquettes/maquette-ondulation-v1.html`, validée le 31/10 à 01 h 05 ; MOTEUR §9.29.)*

**L'éditeur de routine** (écran 1). Sous le nom de chaque exercice, à côté du repos : « zone : Automatique » (ou « zone : Mix · 6 à 8 »). Le toucher ouvre « Automatique » (« Le coach lit ta zone dans tes séances, comme aujourd'hui », le défaut) et les cinq zones, avec leurs bornes ; la zone choisie dit « Ce jour-là, cet exercice a son propre palier, séparé de tes autres jours. » Le choix va dans le brouillon et ne part qu'à « Enregistrer » (`routine_exercises.zone`, NULL = Automatique). Le même exercice deux fois dans la routine : la feuille dit que le coach prend la zone de la première ligne.

**En séance** (écrans 2 et 4). L'étiquette d'un exercice dont la zone vient de la routine dit « Mix · ta routine » ; le « Pourquoi » ouvre sur « Ta routine fixe cet exercice en Mix. Je ne lis que tes séances en Mix… ». Toucher l'étiquette ouvre DEUX choix, jamais la feuille des cinq zones : « Changer la zone de cette routine » (« Elle change pour les prochaines fois, dans la routine ») et « Juste pour aujourd'hui » (« Ta routine ne change pas » ; l'étiquette devient « Mix · aujourd'hui »). Aucune correction d'exercice (`zones_exercice`) ne s'écrit d'ici. Un exercice sans zone de routine garde la feuille des cinq zones.

**Première fois dans une zone** (écran 3) : « Première fois en Mix : je pars de ton squat Lourd. » — le report de zone du §9.10, une seule fois ; ensuite, l'historique de la zone.

**La page d'exercice** dit les zones que les routines lui fixent : « Ta routine « Jeudi » fixe cet exercice en Mix. »


## La séance en salle — décidé le 01/11/2026 (chantier 204, maquette `maquette-seance-en-salle-v1`)

But : saisir une série d'un pouce, la tête ailleurs, sans chercher. Rien de ce que dit le coach n'est retiré (grand chiffre, phrase datée, « Pourquoi »).

- **La barre d'onglets est cachée pendant une séance en cours** (pas en correction d'une séance passée). « ⌄ » (en haut à gauche) réduit la séance : les onglets reviennent, la séance reste en cours (point sur Programme, carte « Prochaine séance » → « Reprendre » ; Programme se consulte, `deltas/2026-12-23-fiche-de-routine.md`). Le minuteur de repos prend la place libérée ; ses boutons ±15 s font 48 px. La réserve du bas (`--h-onglets`) vaut 0 tant que la séance est à l'écran.
- **Cibles au pouce** : « Terminer » fait 48 px ; un seul est plein à la fois, celui du bas tant qu'il reste une série, celui du haut quand tout est coché (26/12/2026) ; « ⌄ », « ⋯ » de la séance, « ⋯ » de l'exercice et le nom de l'exercice font 44 px de zone de toucher.
- **Le « ⋯ » de la séance** porte « Modifier » (le mode réorganiser ; « Terminé » reprend la place du « ⋯ » tant qu'il est ouvert) et « S'entraîner ensemble » (tant qu'aucun groupe n'est ouvert, connecté, hors correction).
- **Un exercice seul** : son « ⋯ » est sur la ligne du nom ; plus de « CHARGE × REPS » (sauf si l'en-tête se tait, mesures mélangées d'un superset) ; plus de rangée « repos · + Note ». Le repos est « ⏱ 3:00 » en tête de la colonne ✓, réglable au toucher (« ⏱ — » s'il n'y en a pas). Un superset garde un repos par branche.
- **La note** de l'exercice se pose depuis son « ⋯ » (« Ajouter une note » / « Modifier la note ») ; une note posée s'affiche sous le nom (un toucher la rouvre).
- **« Pourquoi ? »** : lien discret au bout de la phrase datée (le texte du coach reste mot pour mot ; la ligne entière ouvre la feuille).
- **La chauffe** reste repliée AU-DESSUS des séries.
- L'éditeur de routine ne change pas (il garde sa rangée repos / zone / note).

## 7 quinvicies bis. Le superset à la Hevy, déplacer un exercice, le chrono de tenue — décidé le 04/11/2026 (chantier 233)

> **Delta.** Ce qui suit amende §2.3 (l'entrelacement), §7 decies (un groupe garde au moins deux exercices — inchangé) et §7 vicies
> (le mode Réorganiser — inchangé). Les maquettes ont été validées avec Aurélien le 04/11.

### 1. Le superset en séance : des cartes à la suite, jamais entrelacées

- **En séance (et seulement là)**, les exercices d'un même `groupe_superset` ne s'entrelacent plus (A1 B1 A2 B2 est parti). Le bloc reste
  UN bloc (menu ⋯ du bloc, tours comptés, sélection pour grouper) mais s'affiche en **une carte par exercice** (`.carte-ss`), à la suite,
  reliées par **une barre de la teinte** (`--teinte`, le bleu — jamais l'ambre, qui est la voix du coach) et l'étiquette « Superset · tour n/N ».
- Chaque carte garde **sa légende** (nom, zone, consigne, « Pourquoi », repos, ⋯), **son en-tête de colonnes**, **ses séries** et **son « + Série »** ;
  les étiquettes restent A1, A2, A3 puis B1, B2, B3 (la lettre = l'exercice, le chiffre = le rang de la série de travail).
- **La validation se fait dans n'importe quel ordre.** Rien ne l'impose : le tour (`Modele.toursComplets`) se lit sur `tour`, pas sur l'ordre
  d'affichage ; il est complet quand la n-ième série de travail de chaque exercice est validée, l'éclairage suit le tour comme avant.
- **Un seul fil** : `Modele.blocsDeSeance(seance, exercices)` range par exercice (option interne `parExercice`) ; l'**éditeur de routine**
  passe `{ entrelacer: true }` (une routine prescrit l'enchaînement) ; le **détail** d'une séance relue (`construireBlocs`) ne change pas
  (il lit la chronologie quand elle existe). Les marques de tour (`debutTour`) n'existent plus en séance. Le plan du coach ne lit jamais
  l'ordre d'affichage : la ligne « série suivante » d'un exercice est celle de son rang dans SA liste.

### 2. Déplacer un exercice

- **Révisé le 18/11/2026 (friction n° 14 du relevé d'ergonomie) — plus de glissement d'un exercice EN SÉANCE.** La poignée ⠿ glissait
  l'exercice dès le toucher et l'appui long sur le nom aussi : l'un et l'autre partaient sans faire exprès. Réordonner se fait
  uniquement par **« Réorganiser… »** du menu ⋯ (ou l'appui long de la page, 500 ms, qui ouvre le même mode) : le mode range les BLOCS
  en glissant par leur poignée et enregistre à la fin (§7 vicies).
- **Dans un superset**, « Réorganiser… » ne range que des blocs : « Monter » / « Descendre » restent dans le menu ⋯ **d'un exercice de
  superset** (l'exercice entier, grisé au bord, 44 px), seul chemin pour changer l'ordre à l'intérieur. Ils ont quitté le menu du bloc.
  À retirer le jour où le mode Réorganiser couvrira l'intérieur d'un superset.
- **Le coach suit l'exercice, pas la position** : rien ne touche à une série ; le plan est recalculé sur la séance dans son nouvel ordre
  (les paris et observations sont portés par l'exercice et la série, pas par un indice d'affichage).

### 3. Le chrono de tenue

- Sur une série **non validée** d'un exercice de mesure `temps` **hors cardio/sport** (planche, gainage, isométrie, étirement tenu — `nature`
  ≠ `cardio`), une ligne sous la rangée : « ▶ Chrono · visée 0:45 » (la visée = le gris de la ligne, `duree_cible_s` de la routine ou la
  dernière fois ; absente, pas de « visée »).
- ▶ démarre un chrono qui compte (grand chiffre, horloge `Date.now()`, jamais le nombre de tics). **À la durée visée** : la cloche de fin de
  repos (`sonnerCloche`, 235 — la sourdine la coupe) et la vibration d'échéance ; le chrono **continue** tant qu'on tient (le chiffre passe à
  la teinte). **Stop** écrit la durée dans la série (comme si elle était tapée) — **la série n'est pas validée d'office** ; **Annuler** n'écrit
  rien. Un seul chrono de tenue à la fois ; valider la série à la main l'éteint sans rien écrire. Aucun `await` sans issue, aucune promesse
  en arrière-plan : l'écran reste allumé.

## 7 quinvicies ter. Le superset par tours — décidé le 06/11/2026 (chantier 261, maquette `maquette-superset-entrelace-v4.html`)

> **Delta.** Remplace §1 du « 7 quinvicies bis » (la carte par exercice) ; ses §2 (déplacer un exercice seul) et §3 (chrono de tenue) restent.
> Tours de table : `TOURS-SUPERSET-V4-2026-11-06.md`. Le **mode programme** (éditeur de routine), l'exercice hors superset, les données et
> les invariants du plan ne changent pas : l'ordre d'affichage n'est pas une décision du coach (`v2/js/tours.js`, pur).

- **Un bloc par tour.** En séance, un superset s'affiche en blocs : « TOUR n » sur un rail à gauche ; dans un tour, A puis B (puis C : « Superset à 3 »).
  Chaque ligne dit son exercice par une **forme colorée** (rond bleu A, carré rose B — pas le violet des records —, triangle gris clair C) et le **nom
  court** (`Modele.nomParle`, deux lignes au plus) ; la lettre du badge double la forme (la couleur seule ne porte jamais le sens). Colonnes PRÉC. / KG / REPS
  alignées sous un seul en-tête (il se tait si les mesures sont mélangées).
- **La légende en tête** : une ligne par exercice — forme, nom complet, chiffre du jour (un toucher ouvre « Pourquoi ? »), « ⋯ ». L'exercice dont toutes les
  séries de travail sont faites dit « N séries faites ». Le reste de l'ancienne légende (zone, phrase grise, pari, note, repos de la branche) est dans
  « Zones, repos et notes › ».
- **Aucune mise en avant** de la série qui arrive (ni cadre, ni couleur, ni taille) ; **aucun rail vert** sur un tour fini ; une ligne est verte quand SA série est faite.
- **Rien ne bouge sous le pouce.** Le tour d'une série est le rang de son paquet dans SON exercice : si A3 est faite avant B2, B2 reste vide dans le tour 2.
  Les séries faites ne sont jamais réordonnées. Une dégressive reste sous sa série, dans son tour, avant l'autre exercice ; elle n'ouvre pas de tour.
- **CHAUFFE** : un bloc avant le tour 1 (jamais un « tour 0 »), seulement les chauffes qui existent. **SEUL** : deux séries au moins d'un même exercice faites
  d'affilée en tête de la chronologie (`validee_a`), avant que l'autre exercice soit touché ; « Fait seul, à la suite. » (aucune cause devinée) ; les tours
  reprennent ensuite à 1 avec ce qui reste. Une seule série faite d'abord n'est pas un bloc SEUL.
- **Séries inégales** : le dernier tour dit « Couché seul : Pull-over a 3 séries. » (les noms courts, sans article : le genre n'est pas connu).
- **« + Série · <exercice> »** : la série prend la première place libre de son exercice (le rang suivant, à côté de la série de l'autre exercice, s'il y en a).
- **Correction** : un toucher sur la case, comme avant ; la ligne ne bouge pas (`validee_a` ne change pas).
- **Déplacer un exercice d'un superset** : plus de carte à saisir ; ni poignée ni appui long dans un superset — « Monter / Descendre » du « ⋯ ».

---

### Les chauffes proposées par le coach — 237 (MOTEUR §9.41)

Sous l'exercice, une ligne repliée « Chauffe · N séries › » ; ouverte, elle dit les charges (« 60 kg × 5 »), le Pourquoi en détail, « Ajouter » et « Non merci ». Quand la personne a ajouté ses chauffes deux séances de suite, elles sont posées d'elles-mêmes à l'ouverture de la séance et une ligne dit « Chauffe ajoutée, comme d'habitude. » avec un seul geste, « Annuler » (44 px) ; « Annuler » retire les chauffes non faites. 237-bis : au 2ᵉ « Non merci » (ou « Annuler » ci-dessus), une ligne du même composant dit une fois « D'accord, je ne te les propose plus sur <exercice> pendant 4 semaines. » avec « Annuler » (44 px), qui retire ce refus ; elle part dès qu'une série de l'exercice est faite. L'écran ne calcule rien : il lit `x.proposition`, `x.chauffesPosees` (ex-`x.chauffesAuto`) et `x.silenceChauffes` du plan.

**15/11/2026 — « + Chauffe » depuis la charge tapée (MOTEUR §9.41 bis, I184 à I193).** La référence des chauffes est la **première charge saisie de la première ligne de travail** ; le plan et l'historique ne servent que de repli. Quand elle existe, qu'aucune ligne de chauffe n'est posée et que rien n'est validé, **« + Chauffe » pose toute la montée d'un coup** (barre, 100 kg tapés : 50 × 8 · 80 × 3), par le même geste qu'« Ajouter » : lignes typées échauffement, reps visées, charge vide, la charge s'affiche en gris (le fantôme du plan). Sinon, comme avant : une ligne de plus (§9.15.7), ou une ligne vide sans référence. La demande ne passe pas par « Non merci » (ni silence ni compteur). **« Annuler »** s'affiche sous l'exercice pour **les trois sources** — ajout automatique, « Ajouter », « + Chauffe » — dans la ligne du plan (« Chauffe ajoutée, comme d'habitude. » / « Montée posée sur ta 1re série : 100 kg. »), en bouton **secondaire** (contour, jamais le bouton plein ambre : ce n'est pas l'action principale). La carte non répondue et les lignes posées se recalent à chaque nouvelle charge tapée (au redessin, jamais à chaque frappe : aucun clignotement) ; une chauffe faite reste figée (§9.15.7). Une occurrence que le coach ne suit pas n'a jamais de carte ; la demande y calcule. En Entretenir, rien ne change : une ligne vide.

---

### La note de la dernière fois — 242 (décidé le 04/11/2026, maquette `maquette-note-derniere-fois-v1`)

**La note de l'exercice, sous son nom** (entre le nom et les séries ; jamais en mode programme). Un fait de `faits.js` (`noteDeLaDerniereFois`, `noteDeLExercice`), aucune décision du coach, aucun lecteur du plan : la dernière note écrite sur l'exercice (sur une série, ou la note d'exercice que l'app projette sur chaque série) lors de la **dernière séance terminée où il a été fait**, Hevy compris ; plusieurs notes dans la séance, la dernière par rang. **Exclue** : une note identique (espaces normalisés) à la consigne de la routine de cet exercice (`routine_exercises.note`). Une dernière séance sans note ne remonte pas plus loin.

- **Écran A** — la note affichée. Si `profiles.notes_exercices[slug].texte` existe : « Ta note pour cet exercice » + le texte, sans date. Sinon : « Ta note du 28 oct. » (l'année si ce n'est pas l'année courante) + le texte entre « », sauf si `notes_exercices[slug].masquee` désigne la série qui porte cette note. Deux gestes : « Modifier » et « Ne plus afficher ».
- **Écran B** — l'édition : un champ, « Garder » (écrit `{ texte, a }`) et « Annuler » (rien n'est écrit). Une note modifiée vide est retirée.
- **Écran C** — « Ne plus afficher » écrit `{ masquee: <id de la série>, a }` ; toast « Note retirée de cet exercice. · Annuler » (5 s), qui remet l'entrée d'avant.
- Écriture par la file (`poserProfil`), jamais ailleurs. Les séries passées gardent leur note d'origine. Les mots de la personne ne sont jamais réécrits.

**Pas de case « unilatéral »** (décision du 05/11/2026) : un exercice fait d'un côté est sa variante du catalogue (« … Un Bras », « Fente bulgare »), avec son propre max, ses records et ses paris — jamais une case sur la série.


**Aux haltères — 05/11/2026 (245).** Sous les en-têtes de la grille d'un exercice à haltères (`equipement = haltere`), une ligne d'aide de 12 px, en couleur secondaire : « kg, les deux haltères ». Rien sur une barre.

## 7 quinvicies quater. La tête d'un exercice : trois éléments et une carte — décidé le 21/11/2026 (chantier « Simplifier », pilote 3+1, maquette `maquette-3plus1.html`)

> Aucune décision du coach ne change : l'écran et les textes du moteur seulement. `planDeSeance` reste l'unique décideur ; l'écran lit. (MOTEUR §9.53.) Corrections après le contradicteur : la veille ne compte que pour la barre de `veilleActivite.slug` ; la phrase du « ≈ » ne part à la feuille que si la puce « Si ça passe » la porte ; la forme courte de la Décharge ne remplace jamais le repli ; la cible de « Pourquoi ? » se sonde en 11 × 11, à 380 et 360 px.

- **La règle 3+1.** L'en-tête d'un exercice porte au plus **trois éléments** (la consigne — le chiffre et la puce « Si ça passe » ; UNE ligne grise — le verbe avec son chiffre, la clause de la Décharge ou le titre du calage, avec « Pourquoi ? » au bout de la ligne ; un troisième seulement s'il annonce une décision) et **une seule carte de décision à la fois**, dans l'ordre : reprise après douleur, réaction au raté, question du calage, veille d'une activité, chauffes proposées. Les autres attendent (`x.file`, calculé par `Plan.tetesDuPlan`, relu par I271). Ce qui annonce une décision déjà prise ne compte pas : le silence des chauffes et « Annuler » (I130), les chauffes posées (I190), « Cible faite » / « Pas encore » (I163), « La prochaine fois » (I164, I167, I169), le bandeau de la Décharge, le plafond après un zéro.
- **« Mardi : 90 kg × 8, 8, 8. » quitte la tête** : la colonne PRÉC. et la feuille « Pourquoi ? » le disent déjà. La ligne grise est la **forme courte** du verbe (`Moteur.grisCourt`), écrite par le moteur : « Une rep de plus : 92 kg × 11. » ; jamais coupée par `rendu.js`. La cause « sans marge » garde le gris complet.
- **« Pourquoi cette chauffe ? » rejoint le « Pourquoi ? » de l'exercice** (section « La chauffe » de la feuille) ; le point ambre de « Pourquoi ? » reste allumé tant que cette section n'a pas été lue (I270 : la raison est à la feuille mot pour mot, ou reste où elle était quand il n'y a pas de feuille).
- **Au calage**, la phrase des deux chauffes n'apparaît qu'après « Je ne sais pas ».
- **En Décharge**, chaque exercice dit « Décharge : 2 séries au lieu de 3. » ; la semaine n'est dite que par le bandeau. La forme courte est écrite par le moteur (`Moteur.grisAllegee(c, true)`, `textesFixesDeLaDecharge`) pour que I165 vérifie ce qui est affiché.
- **La phrase « ≈ 92,5 kg : vise la barre au-dessus… »** va à la feuille ouverte en touchant la puce « Si ça passe » ; le « ≈ » reste dans la puce (I61). La cible de « Pourquoi ? » mesure 44 px de haut.
- **Invariants** (vérifiés par `Plan.verifierTete`, jamais par une décision) : I269 la tête courte est un extrait du gris (même verbe, même chiffre, arithmétique à part) ; I270 la tête compte au plus trois éléments, la phrase du « ≈ » et la raison de la chauffe sont à la feuille mot pour mot (ou restent dans la tête, la carte, quand il n'y a pas de feuille) ; I271 une seule carte, dans l'ordre, recalculée depuis les entrées. Banc : `tests/banc/tete-3plus1.js` (six états, hauteur gagnée mesurée) ; tests : `tests/unit/v2-simplifier-3plus1.test.js`, `v2-file-test.test.js`, `v2-gardes-3plus1.test.js`.
- **Delta du 25/11/2026 — la semaine de test entre dans la file** (affichage seulement, aucune décision du coach ne change). La carte de la semaine de mesure (`x.semaineDeTest`, `carteDeTest`), **quand elle porte des gestes** (« Ajouter l'essai suivant », « Plutôt viser mon max », « Arrêter le test », « Pas aujourd'hui », « Annuler les lignes » ; `Plan.carteDeTestAGestes`), est la famille `test` de `x.file`. Ordre arrêté : **reprise, veille, test, puis le reste de l'ordre d'avant** (forme du jour, « un cran dessous », calage, autres questions, chauffes). La veille d'une activité dure passe avant le test : si la personne allège aujourd'hui, la question du test vient après. Les variantes `pasDEssai`, `pasDeTest`, `accessoire`, et une barre finie ou arrêtée, sont du texte ou un constat : hors file. **Aujourd'hui la cohabitation n'existe pas** : `blocageVeille` fait taire la veille tout jour d'une semaine de mesure, donc le test est la seule carte ; l'ordre est une garde défensive (test unitaire sur plan synthétique). Banc : état (f).
- **Delta du 25/11/2026 — deux trous de garde fermés** : (1) I270 compte la **ligne de puissance** des 65 ans et plus (`plan.puissance`, MOTEUR §9.36) : quand elle est sur l'exercice, elle **prend la place du troisième élément** ; le compteur de stagnation (ou le « Pendant ce temps ») n'est pas caché, il est dit au « Pourquoi ? » avec ses mots (`pourquoi.compteur`, `pourquoi.frere`), et I270 le relit mot pour mot (`x.tete.puissance`). Mesuré le 25/11/2026 : 24 plans de 65+ (compteur 0, 2, 4, 6 ; niveau 4 à 6), dont les 12 à compteur 4 ou 6 faisaient 4 éléments ; tous à 3 au plus ensuite. Le compteur n'annonce aucune décision imminente (la carte de la marche, le repli, le silence et l'allègement le taisent déjà ; I163, I164 et I169 lisent le constat, pas lui). (2) I271 dit son exemption : **la marche essayée** (« C'est fait … », « Annuler ») est une décision déjà prise, comme les chauffes posées ; elle n'est jamais une carte de la file, et la carte de la marche n'y reste pas en attente.
- **Delta du 09/12/2026 (décision 183) — après une décharge non lue, la tête garde le fait daté, et PRÉC. nomme la décharge** (aucune décision du coach ne change ; MOTEUR §9.53 delta). Ligne grise : « Avant ta décharge, le 24 nov. : 81,3 kg × 12. Tu restes là. » (au lieu de « Tu restes à 81,3 kg × 12. ») quand une décharge plus récente n'est pas lue ; sinon la forme courte d'avant. Bande de PRÉC. : « Mardi 1er déc. (décharge) : 81,3 kg × 10, 10 » quand la séance tombe dans une période allégée. L'écran lit (`entete.court`, `vue.periodesAllegees`) et ne coupe ni ne compose rien (I270-I271). Tests : `tests/unit/v2-gris-avant-decharge.test.js`.

## 7 quinvicies quinquies. La touche « OK » de la case des reps — décidé le 25/11/2026 (maquette `maquette-lot1.html`, point 3 seul ; le reste de la maquette est refusé)

> **Delta du 25/11/2026 — décision d'Aurélien :** de toute la maquette du lot 1, il ne garde QUE ce point. Refusés : la barre « − / + », « Suivant », « Ensuite », l'écran allumé.

- **Avant** : aucun gestionnaire d'Entrée sur les cases de la grille (constaté dans `rendu.js`, `app.js`, `seance.js`) : la touche d'action du clavier ne faisait rien.
- **Maintenant** : sur la case des **reps** d'une série en séance, la touche d'action dit « OK » (`enterkeyhint="done"`) et Entrée ferme le clavier (`blur`), **rien d'autre** : la série n'est pas validée (ni repos, ni coach, ni vibration), la ligne reste modifiable. **La coche ✓ reste le seul geste qui valide.** La case de charge et l'éditeur de routine ne changent pas.
- **Vérifié par** `tests/unit/v2-saisie-ok-ferme.test.js` et la section `ok-ferme` du banc de séance.

**Delta 26/11/2026 — la carte du calage sans case : la réponse se tape dans la ligne 1 (lot 5 de l'ergonomie, n° 6 ; MOTEUR §9.42 delta du 26/11/2026).** Quand la ligne 1 est une série de travail (`x.calage.saisieEnLigne`, dit par le plan ; `ligne.reponseCalage` marque la ligne), la carte « Ta charge habituelle ? » ne porte plus ni case, ni « kg », ni « Partir de là » : seulement la question, « Pour N reps environ » et « Je ne sais pas : on la trouve ensemble » (inchangés d'un mot). La case de charge de la ligne 1, cernée d'ambre (`.reponse-calage`, trait plein de 2 px, la voix du coach), sert de réponse ; le geste reste UNIQUE : la ✓ de la ligne 1, qui produit exactement ce que produisait « Partir de là » (MOTEUR, même plan : `habituelle` = la charge validée, mêmes mots, sans « deux séries de chauffe »). Quand la ligne 1 est une chauffe (la routine en porte déjà), la ✓ validerait une approche : la carte garde son champ et « Partir de là » tels quels. « Je ne sais pas » n'est pas touché. La règle « 3 + 1 » (I269 à I271) tient : la carte reste LA carte de décision de l'exercice, la tête n'a pas d'élément de plus. Mesuré à 380 px (banc `tete-3plus1.js`, états c et f) : la carte perd la rangée de saisie. Vérifié par `Plan.verifierPlan` (I74 étendu : une seule ligne, de travail, non validée, jamais avec une proposition), `tests/unit/v2-calage-ligne-un.test.js` et le banc `tete-3plus1.js` (état f : taper 14 dans la ligne 1, ✓).

## 7 quinvicies sexies. Finir en un seul écran — décidé le 25/11/2026 (lot 3, maquette `maquette-lot3.html`, changements 1, 2, 3, 5 et 6 ; le 4, « Données locales », est ANNULÉ)

> **Delta du 25/11/2026 — décision d'Aurélien (20 h 05).** Aucune décision du coach ne change : l'écran lit `faits.recapDeLaSeance`, `planDeSeance` reste l'unique décideur. **Rouvre la décision 71 du 11/10/2026** (§7 septies.4 bis, « la feuille déclare, le récap constate »).

- **1. Un seul écran de fin.** L'écran de fin (la feuille « Terminer la séance », qui défile) montre dans l'ordre : le compte, les quatre chiffres, les records (une médaille par ligne, sa phrase), ce que le coach avait visé (la phrase et les paris RATÉS, « · visé N »), « Détail » replié, la ligne « Titre, salle, note » et « Modifier », la question de routine (§6.2, seulement s'il y a un écart), les cartes de fin de marche, « Terminer » (collé au bas de l'écran), « Abandonner et tout effacer » (à part, confirmé, 115). « Terminer » enregistre en un seul geste, retourne à la semaine et montre le toast « Séance enregistrée · Voir le récap » (30 s, il disparaît en quittant la semaine). Le récap complet — le jeu, « Partager », « Dans tes notes » (250) — s'ouvre depuis ce toast, il lit la séance écrite ; il vit en mémoire seulement (jamais rouvert après l'abandon, l'Édition, un rechargement). Le récap du groupe (91) suit « Terminer » comme il suivait « Fermer ». **Invariants** : le journal des records s'écrit à « Terminer » par la file (58-2) et nulle part ailleurs ; une séance vide s'abandonne (137, sa feuille ne change pas) ; les portes avant l'écriture restent (séries remplies non validées 115, séance trop longue 147) ; le rendu n'écrit rien (`faits.recapDeLaSeance` lit une séance en cours comme une séance finie ; `parisDeConsigneConnus(enCours)` y ajoute la séance courante).
- **2. Un récap court.** Visible : l'en-tête, les quatre chiffres, le cardio, les records, « Point de départ » ou ce que le coach avait visé (la phrase et les paris ratés). Sous « Détail » (replié, dans le DOM, un toucher le rend mot pour mot) : la comparaison, les séries par muscle, les paris tenus, le jeu, la note. Un bloc sans matière n'apparaît pas ; pas de « Détail » s'il n'y a rien dessous. Moins de 800 caractères visibles sur l'exemple. Le texte de « Partager » ne change pas. Un seul dessin (`recapCorps`, `rendu.js`) pour l'écran de fin et le récap.
- **3. Titre, salle et note sur une ligne.** « Haut du corps A · Salle du centre » et « Modifier » (qui ouvre les trois champs, leurs limites inchangées, `SALLE_MAX` 60). **La salle proposée** est celle de la dernière séance TERMINÉE qui en a déclaré une (`faits.derniereSalleDeclaree`), **écrite en clair sur la ligne, jamais cachée** ; elle ne s'écrit qu'à « Terminer » (`Seance.avecSalleDeFin`, appelée par `terminerSeance`) ; la vider dans « Modifier » la fait disparaître, fermer l'écran sans terminer n'écrit rien. La salle reste une déclaration : rien n'est déduit du réseau ni d'une position (§7 septies.4).
- **5. « Terminer » en bas de la liste des exercices**, sous « Ajouter un exercice » : la MÊME action que le bouton du haut (`terminerOuEnregistrer`, une fonction), jamais recouvert par la barre de repos (la réserve du bas, `--h-repos`, le compte).
- **6. « Rafraîchir » quitte l'en-tête de Séances.** Il n'y a pas de « ⋯ » sur cet écran : le geste « tirer vers le bas » le remplace (`#vue-liste`, en haut de page, un retour visible « Mise à jour… » pendant la lecture), et appelle la même fonction (`rafraichir`) que l'ancien bouton. L'état de synchronisation dit toujours vrai : `Attente.deciderEtat` prime, rien n'y change.
- **Vérifié par** `tests/unit/v2-lot3-salle-ligne.test.js`, `v2-lot3-recap-court.test.js`, `v2-lot3-fin-un-ecran.test.js` et les sections `7-septies`, `recap`, `jeu` du banc de séance.

> **Delta du 25/11/2026 — lot 2, n° 2 (maquette `maquette-lot2.html`) : la barre de séance dit « 7 sur 12 séries ».** Aucune décision du coach ne change. La barre (`rendreBandeauSeance`) écrit « 34 min · 7 sur 12 séries » : les séries de TRAVAIL faites (`Seance.compter().travail`) sur les séries de travail que la séance contient, faites ou non (`Seance.compter().prevues`, la même règle que le fait : chauffes et sorties de musculation exclues). « + Série » et un exercice ajouté le font monter, une suppression le fait baisser. Le texte vient d'UN formateur, `Modele.avancementDeSeance(faites, prevues)` (pluriel par `Modele.pluriel` : « 1 sur 1 série ») ; sans série prévue, la barre garde « N séries de travail ». La durée avance seule (`data-suite` porte la fin) ; la correction garde « Modification · N séries de travail ». Remplace « N séries de travail » du §7 de la barre. Vérifié par `tests/unit/v2-lot2-avancement.test.js` et les contrôles `[C]` et `[barre]` du banc de séance.

> **Delta du 02/12/2026 — déc. 127 : l'onglet « Saisie » s'appelle « S'entraîner ».** Un mot seulement : le libellé de l'onglet et le titre de l'écran (`<h1>`). Mesuré à 360 px (colonne utile de 68 px, Barlow Condensed 600, 12 px, majuscules) : « Entraînement » fait 72 px et ne tient pas même à 100 % ; « S'entraîner » fait 61 px et tient. Les identifiants `onglet-saisie` et `vue-saisie`, la route `/saisie` et le nom de cette spec restent. Vérifié par `tests/unit/v2-mots-decides.test.js`.

---

## Delta du 02/12/2026 — « Utiliser ici » : une fenêtre en lecture (déc. 116 et 135)

- **Le verrou d'écriture** (`trainhub-v2-ecrivain`, Web Locks) désigne l'unique fenêtre qui écrit. Une fenêtre dont le verrou est pris ou rendu passe en lecture **au même instant** (`Cache.surPerteDuVerrou`) : toute écriture est refusée (`LECTEUR`). Sans cela, `steal` recréerait deux écrivains.
- **La carte** remplace le bandeau « bloqué » (`PHRASE_AUTRE_FENETRE` retirée) pour ce cas : posée sous l'en-tête de la liste, elle ne bloque pas la lecture. Mots : « Ouvert dans une autre fenêtre » ; « Ici, tu peux lire, pas modifier. » ; « Ta séance en cours est dans l'autre fenêtre. » (séance en cours seulement) ; bouton ambre « Utiliser ici », 48 px. Sans `navigator.locks` : pas de bouton. Le cas 117 (`estBloquee`) garde son bandeau.
- **La prise de main** (`Cache.prendreLaMain`) : message `BroadcastChannel` ; l'autre fenêtre enregistre sa séance puis rend le verrou ; après 2 s au plus, `steal` ; puis la page se recharge. Pendant ce temps : « Un instant… », inerte. L'autre fenêtre montre la même carte.
- **Un geste d'écriture tenté en lecture** ne fait rien en silence : la carte vibre une fois (`aria-live="polite"`), le bouton prend le focus.

---

## Delta du 03/12/2026 — ECR-08 (L11, Q79) : les cibles au pouce, mesurées à 360 px

- **La règle** : un geste de saisie ou de repos se touche sur **44 px au moins** ; une ligne qui ouvre une fiche (exercice, muscle) sur **48 px** (Android : 48 dp). La ligne visible grandit ; aucune zone invisible ne déborde sur la voisine (Q79).
- **Le constat** (sondé, colonne de 360 px, `tests/banc/cibles-44-48.js`) : presque tout tenait déjà. Valider une série 44 × 44, les cases kg et reps 44 de haut, « ⋯ » de la séance et de l'exercice 44 × 44, « Pourquoi ? » 86 × 44, « + Série » 220 × 44, le nom de l'exercice 44 de haut, « −15 », « +15 » et « Son » 48 × 48, « Passer » du repos 62 × 44, « Démarrer » 80 × 78, la ligne d'un exercice (Profil › Tous mes exercices) 50. **Deux défauts seulement** : les boutons de la question de réserve du repos (0 · 1 · 2 · 3 ou + · Passer) à 40 px de haut, et la ligne d'un muscle de « Volume par muscle » à 30 px.
- **Le correctif**, en CSS seul (`v2/styles.css`) : `.repos-q-b button` 40 → 44 px ; `.muscle-ligne` `padding: 15px 0; min-height: 48px` (30 → 48 px). Aucune largeur ne change, rien ne passe à la ligne, rien ne déborde à 360 px ; la tête d'un exercice reste à « 3 + 1 ». Aucune logique, aucune décision du coach.
- **La mesure** : la zone n'est pas lue sur le rectangle de l'élément mais SONDÉE (`elementFromPoint` au pas de 2 px autour de l'élément) : un pseudo-élément invisible compte, un voisin qui recouvre rogne. Les cases kg et reps se lisent par leur cadre (`.ch-serie`, `.rp-serie`) : le champ est rogné d'un pixel de chaque côté (260-a). Le banc échoue sous 44 px (gestes) ou 48 px (lignes), et si la page déborde. Il joue dans `tout.js`.
- **Hors périmètre, noté** : « Passer » du repos touche le bord droit de l'écran à 360 px (préexistant) ; les flèches de rangement des élastiques (Q82, retiré) ; les lignes de lecture (`g-exo-ligne`, résumés) ne changent pas, comme la décision le dit.

## Delta du 18/12/2026 — la phrase des premiers gains (T02 Q1, décision d'Aurélien du 17/12)

Sur l'écran « Terminer » (au récap jusqu'au 26/12/2026, deltas/2026-12-26-recap-souvenir.md) de la PREMIÈRE séance d'un débutant (`faits.recapDeLaSeance(...).premiere`, aucune autre séance dans le compte ; `Profil.estDebutant`), une phrase, une seule fois : « Au début, tes gains de force viennent en grande partie du système nerveux : tu apprends le geste. » (`Profil.phraseDesPremiersGains`). Un fait et sa suite, aucune promesse ni mot sur le miroir ou la masse (Škarabot 2021 [probable] ; recherche/metier-coach/modules/M07-premier-contact.md §6). « Une fois » se lit dans les faits : aucune colonne. Jamais sur un partage. Test : `tests/unit/v2-premiers-gains.test.js`.

## Delta du 19/12/2026 — « Séance vide » sur l'accueil quand rien n'est à suivre (revue de l'app, P1-4)

Quand les routines sont LUES (`etatRoutines.code === 'ok'`), qu'aucune séance n'est en cours et qu'aucune routine ne suit (`laSeanceDAujourdhui` nul), la carte de l'accueil n'est plus cachée : « Démarrer une séance », « Séance vide » (le même démarrage que S'entraîner, `demarrerSeance(null)`) et « Choisir une routine › ». Pendant la lecture des routines, toujours pas de carte (pas de flash). Aucune règle du coach.
## Delta du 19/12/2026 — revue de l'app : les records de la fiche d'exercice et les équilibres en kilos

Décisions d'Aurélien (19/12, maquettes validées : fiche des records, « Tes équilibres en kilos »).

- **Fiche d'exercice › Résumé** : le bloc « Dernière fois » (dernière séance, séries de travail) passe avant « Tes records » ; la ligne « Record » de la fiche ne se dit plus quand « Charge la plus lourde » dit déjà la même série (charge et reps) ; les colonnes « Il y a 6 mois » et « Il y a 1 an » se déplient (« Comparer à il y a 6 mois et 1 an »), fermées par défaut. Le calcul des records et des médailles ne change pas. « Par nombre de répétitions » reste (jauges, reps déduites) : sa fusion avec le tableau des records n'est pas faite.
- **Progression › Ton parcours › Tes équilibres** : le rapport se dit en kilos, avec les forces ESTIMÉES de la personne (`Parcours.rapports[].kg` = règle de la fiche, `Modele.eligibilite1RM` : 1-2 reps la charge elle-même, 3 à 10 Epley) et ce que font, à la même force sur l'autre barre, les pratiquants du repère (repère × force du dénominateur) : « Force estimée : ton couché à 153 kg, ton squat à 158 kg. Avec un couché à 153 kg, les pratiquants font environ 185 kg au squat (repère de pratiquants, une moyenne, pas une cible). » Un fait, aucune phrase ne dit quoi augmenter. Sans kilos ou sans repère (sexe non précisé), la phrase d'avant. Les repères de population (ratios, jamais une force absolue) ne sont PAS une comparaison à une autre personne (CADRAGE).
## Delta du 19/12/2026 — « Abandonner la séance » dans le ⋯ de la séance (revue de l'app, P1-3)

Le ⋯ de la séance porte « Abandonner la séance » (rouge, groupe à part), à côté de Modifier : même geste que « Abandonner et tout effacer » de la feuille de fin (`abandonnerSeance`, confirmation avec le compte de ce qui part dès qu'une série est faite, immédiat sinon). « Annuler » de la confirmation revient au menu (`feuille.depuis = 'menu-seance'`). Hevy le met en bas de séance ; ici le ⋯ est la porte des gestes rares (décision 204).
## Delta du 19/12/2026 — le bouton de la feuille de fin (revue de l'app, P1-2)

Le bouton principal de la feuille « Terminer la séance » s'appelle « Enregistrer la séance » (`rendreFeuilleFin`, pied `fin-pied`) : « Terminer » ne se dit plus que deux fois (bandeau et bas de la séance). Le récap court avant le bouton et le récap complet après restent (lot 3, 25/11/2026) : le premier est l'aperçu avant d'écrire, le second l'écran de fin et de partage. Aucune règle du coach ne change.

## Delta du 19/12/2026 — revue de l'app : textes et ergonomie (paquet de 5, validé par Aurélien)

- **Détail d'une séance** : « Supprimer » ne se tient plus à côté de « Refaire » et « Modifier » ; il est dans le ⋯ (`vue.surMenu`, la feuille de la liste : `ouvrirMenuSeance`, mêmes gestes, Supprimer à part et en rouge). « Modifier » et « En faire une routine » restent visibles (gestes fréquents).
- **Éditeur de routine** : « Supprimer » quitte l'en-tête (collé à « Retour ») pour le bas de la page, après « Enregistrer ».
- **Éditeur de routine, sous chaque exercice** : la phrase « je décide d'après tes séances » est dite une fois (la note sous l'éditeur) ; sous un exercice, seulement « Charge de départ : je pars d'ici la première fois. » (jamais fait) ou « Dernière fois : … » (déjà fait, rien si aucune valeur).
- **Winter Arc** : « Abandonner » devient « Arrêter » (Voix : pas de reproche).
- **Ton parcours** : le titre « Ton levier » devient « Ce qui avance le plus doucement » quand le groupe avance, « Le moins bien des groupes » sinon.
- **Guilde** : le sous-onglet « Progression » garde son nom (décision d'Aurélien).

### Delta du 20/12/2026 (fin) — une seule carte « À faire », la semaine sur une ligne (navigation PR 3)

Aucune décision du coach ne change, aucun invariant.

- **Une seule carte « À faire » à la fois** : UNE liste, `cartesAFaire` (app.js), dans l'ordre où Programme posait déjà ses cartes (bilan de la semaine de mesure, fins de bloc et accessoires par dossier, semaine qui déraille, routine pas finie d'enregistrer) : aucun second classement. Programme montre la première (`cartesAFaireVisibles`) ; « N autres à faire › » (`#a-faire-autres`) ouvre les autres, « Replier » les range ; quitter Programme referme. Le point de l'onglet et la ligne « N choses à faire dans Programme » de S'entraîner lisent le NOMBRE de la même liste (`aFaireDeProgramme`). Les lignes « Fait : … » (annulation) et les choix déjà faits de la semaine restent lisibles. Test : `tests/unit/v2-allegements-entrainer-programme.test.js`.
- **La semaine sur une ligne chacune** : `Rendu.rendreJours` rend, par séance, « nom · date courte · durée · records en pastille », puis en sous-texte la ligne « N exercices · N séries de travail » (le nombre de la carte résumé) et DEUX exercices au plus (`APERCU_MAX` = 2, « et N autres exercices »). L'en-tête de jour disparaît (la date est sur la ligne) ; une sortie garde sa carte évidée ; le toucher ouvre le détail, le « ⋯ » reste à côté. Tests : `v2-ta-semaine`, `v2-lisibilite-tours`.

## Delta du 23/12/2026 — « Un imprévu » dans le « ⋯ » de la séance

- Le « ⋯ » de la séance gagne « Un imprévu » (sous « S'entraîner ensemble », avant « Abandonner la séance »), seulement s'il reste des séries à faire. La feuille propose « La machine est prise » (la feuille « Machine prise » de l'exercice qui attend) et « Je manque de temps » (« Il te reste combien de temps ? » : un champ en minutes, puis la carte de « J'ai peu de temps » sur ce qui reste à faire).
- Une feuille « Squat à la barre : avant ta première série » s'ouvre une fois à la création de la séance quand la personne n'a jamais fait ce geste à la barre ; un seul bouton, « Compris ». Détail et sources : MOTEUR, delta du 23/12/2026.

**Delta du 23/12/2026 — « Parler au coach » : le poids, le corps et l'image de soi ne partent jamais (décision du chef de projet, sur le constat d'Aurélien).**

Aucune décision du coach ne change, aucun invariant. `Assistant.sujetSensible` rend `'gabarit'` pour ce que la personne dit de son poids, de son corps ou de l'image qu'elle en a (se décrire, le poids pris, « mon poids », le surpoids, l'image du corps) ; « poids du corps », « poids de travail », « gros dos », « développé trop lourd » n'en sont pas. Même liste dans `controle.js` (la fonction refuse aussi). « Pourquoi » et la fonction répondent `REFUS.gabarit`. Une liste de mots interdits ne suffit pas (contradicteur : 58 remarques sur 127 passaient) : dans « Parler au coach », `Parler.epurer(phrase, index)` RECOMPOSE ce qui part avec un vocabulaire FERMÉ (mots d'entraînement d'`assistant.js`, libellés du Profil et des figures, noms du catalogue, `MOTS_DE_DEMANDE`) ; un mot inconnu reste sur le téléphone, une faute d'une lettre rend le mot du vocabulaire, les mots du poids et du corps n'y sont jamais (`JAMAIS`, sauf « au poids du corps »). Quand la personne a parlé de son gabarit, la carte dit « J'ai gardé ta demande d'entraînement. Le reste, ça reste sur ton téléphone. » Échec fermé : rien ne part si la phrase est sensible autrement ou s'il ne reste aucun mot d'entraînement. AUCUN POIDS NE PART : `Parler.nombresQuiPartent` ne laisse sortir qu'une durée de séance et un entier de 1 à 7 (nombres en lettres compris, `Modele.nombresEnChiffres`) ; un autre nombre disparaît, ou devient « charge » si la phrase cite un exercice ; la charge d'un objectif se tape dans la feuille, l'IA n'en rend aucune. Limite connue : « Demander au coach » (question libre du « Pourquoi ») garde la seule liste de motifs. Aucune réponse sur le poids ni l'alimentation. Test : `tests/unit/v2-parler-gabarit.test.js`.

### Delta du 23/12/2026 — « Parler au coach » : les défauts de la relecture

Aucune décision du coach ne change, aucun invariant.

- **La réponse ne ramène plus l'écran du chat** (APP3-3) : elle rejoint toujours le fil, l'écran ne se dessine que si le chat est encore affiché.
- **Ce qui part** (IA-2) : la phrase épurée et, des exercices faits, SEULEMENT ceux qu'elle cite (`exercicesCites` : la recherche du catalogue, noms alternatifs communs
  compris ; un mot de matériel ne cite rien). L'historique entier ne part plus. L'accord devient : « Tes phrases partent chez un service d’IA (Anthropic) pour être comprises,
  avec les exercices que tu cites, sans ton nom ni ton compte. Rien n’est gardé dans TrainBase, Anthropic les efface sous 30 jours. Je ne lis jamais ce qui touche à ta santé. »
  La page Confidentialité nomme les deux fonctions, ce qui part et la durée.
- **Le réseau** (REN1-8, IA-6) : le champ s'éteint et se rallume avec le réseau ; sans réseau, la phrase reste dans le champ. Un réseau qui se tait est abandonné après 30 s
  (`Assistant.DELAI_MS`, plus que les 20 s du modèle), pour « Demander » comme pour « Parler ».
- **Un compteur, un plafond, un texte** (IA-7) : la base n'a qu'un compteur par jour ; `MAX_PAR_JOUR` = 20 pour les trois usages (`controle.js`, copie du téléphone testée).
  « 20 messages au coach par jour », « Tu as envoyé tes 20 messages au coach pour aujourd’hui. Le compteur repart demain. » Le total possible en un jour ne change pas (20).
- **Une garde d'accès** (IA-3) : `accesOuvert` (`tier` premium) est lue par `demander-coach` et `lire-notes`, et par l'écran (`notesIAPossibles`).

Tests : `v2-parler`, `v2-assistant-controle`, `v2-acces-ia`, `v2-cablage-parite`, banc `[PAC]` et `[DC160]`.

## Delta du 23/12/2026 — ne jamais perdre une séance

Relecture du code avant les testeurs. La file du téléphone est la promesse d'envoi ; ni la mémoire vidée, ni une lecture du serveur ne la remplacent.

- **Terminée ou abandonnée hors ligne, elle ne revient pas « en cours »** : tant que sa fin ou sa suppression attend dans la file, la base qui la dit encore ouverte n'est pas crue (à l'ouverture, et avant de commencer une autre séance). Une réponse du serveur partie avant la fin de la séance ne la rouvre pas non plus. File illisible : on ne reprend rien, on ne referme rien.
- **Une séance vraiment ouverte se reprend avec ses séries en attente**, pas seulement avec celles que la base connaît.
- **La session qui se termine pendant un envoi** ne touche plus à la file ni au brouillon du disque : ils attendent le retour du compte.
- **Stockage plein à « Terminer » ou « Abandonner »** : le brouillon reste tant que la file n'est pas écrite sur le disque, et aucun autre brouillon ne le remplace ; le message « Sauvegarde impossible sur cet appareil » est celui d'avant.
- **Une lecture ancienne n'écrase jamais un geste plus récent.** Une séance terminée, corrigée ou supprimée pendant une synchronisation (ou partie de la file pendant qu'elle lisait) garde la version de l'appareil ; la synchronisation suivante prend celle du serveur (`seancesTouchees`, `Sync.remplacer`, `Sync.seriesARecevoir`).
- **« Démarrer » touché deux fois** ne crée qu'une séance, et une séance ouverte pendant l'attente n'est pas remplacée (`unSeulDepart`).
- **« Modifier » une séance passée : rien ne part avant « Enregistrer ».** Le menu ⋯ offre « Annuler les modifications » (la séance reste telle qu'avant) à la place d'« Abandonner la séance », qui la supprimait. Une séance passée se supprime depuis son détail.
- **Une correction qui attend sa réponse** (« 125 kg ? ») reste retenue ; « Terminer » et « Enregistrer » montrent la question au lieu de partir avec l'ancienne valeur.
- **Une seconde fenêtre en lecture seule n'envoie rien** (sa copie de la file est vieille) et ne lit pas le disque d'un autre compte.
- **Une séance ne se commence ni ne se modifie dans une fenêtre en lecture** (elle disparaîtrait avec la fenêtre) : « Démarrer » et « Modifier » ouvrent la feuille « Ouvert dans une autre fenêtre · Ici, tu peux lire, pas modifier. », « Utiliser ici » / « Pas maintenant » ; un geste refusé hors de l'accueil, où la carte ne se voit pas, ouvre la même (`demanderLaMain`). Test : `tests/unit/v2-bandeau-lecteur.test.js`.
- **Des séries refusées par la base ne retiennent plus la fin de leur séance** ; refusées parce que la séance manquait, elles repartent quand elle est montée.
- Limite connue : deux appareils. Un second téléphone peut encore reprendre une séance que le premier a terminée hors ligne, tant que le premier n'a pas retrouvé le réseau.



**« Annuler » un essai de marche** : l'exercice de départ se retrouve par les identifiants de ses séries faites, jamais par sa place
(« Ajouter après » et « Plus tard » glissent un bloc entre les deux). Il reprend ses lignes vides là où il est, la marche s'en va ;
s'il a été supprimé entre-temps, ses séries faites ne reviennent pas. Test : `v2-marche-annuler-place.test.js`.

### Delta du 23/12/2026 — revue des écrans : les règles de style communes

Aucune décision du coach ne change, aucun invariant, aucun écran redessiné. Garde : `tests/unit/v2-revue-styles.test.js`.

- **Une action principale reste un bouton partout** : `.principal` posé dans une feuille de menu garde l'ambre, le centre et les capitales (`.feuille-menu button:where(:not(.principal))` ne vise que les lignes de menu). Il n'y a plus de variante `accent-menu`, `btn-primaire` ou `btn-secondaire`. Sa hauteur est un **minimum** (44 px) : une phrase longue passe à la ligne dedans.
- **Tout bouton créé par le code porte une classe connue de `styles.css`** : sans elle, le téléphone montre son bouton blanc par défaut.
- **La recherche d'exercice est ancrée en haut** : le champ ne bouge pas quand la liste change de longueur.
- **« Fermer » reste collé en bas d'une longue feuille.** Une page (`.voile-page`, dont « Terminer la séance ») a déjà sa barre collée : « Fermer » y reste à sa place.
- **La zone du geste d'accueil (§3 bis.9)** : les barres fixes du bas (repos, réorganiser, message, nouvelle version) suivent UNE règle ; chacune dit ce qui est sous elle (`--sous-moi`) et prend la part de la zone que rien d'autre ne couvre (`--bas-libre`). Sur appareil seulement : la valeur est nulle dans un navigateur de bureau.
- **Le retrait se dit par la couleur** (`--texte-3`, 4,5:1 au moins), jamais par une transparence posée sur du texte à lire.
- **« Zone de travail » d'un exercice dont la zone vient de la routine** : deux gestes, sans rond, sur une seule colonne.

## Delta du 23/12/2026 — revue des écrans, lot 7 : l'accueil et les petits mots

Aucune décision du coach ne change ici (la décharge et les haltères : MOTEUR, deltas du même jour).

- **La routine à suivre, le premier jour** (F10 ; remplace « Sans séance faite, pas de carte » du 25/10/2026) : sans séance faite d'une routine encore là, `Routines.routineSuivante` rend la PREMIÈRE routine du dossier d'un **programme** : celui que le coach a construit (`profiles.programme_construit_dossier`), sinon celui d'un bloc en cours. Un programme a un ordre voulu, donc un début. Sans programme, des routines faites à la main n'ont pas d'ordre voulu : la carte « Démarrer une séance / Séance vide » du 19/12 reste. Dès qu'une séance est faite, rien ne change. L'accueil se repeint quand la ligne de profil arrive (`accueilSuitLeProfil`) : sur un compte neuf ou un nouvel appareil, il est peint avant elle, et la carte restait sur « Démarrer une séance ».
- **« AUJOURD'HUI » ou « PROCHAINE SÉANCE »** (M28) : quand une séance a commencé aujourd'hui (`Deraille.seanceFaiteLe`, la même lecture que le planning décalé), la carte montre la suite et le dit avec le mot de Programme, « PROCHAINE SÉANCE ». Elle ne dit pas quel jour : l'app ne connaît pas les jours de la personne.
- **Le compte de séries pendant une décharge** (M29) : la carte de l'accueil et celle d'une routine ôtent les séries que la décharge retire (`Moteur.seriesEnMoins`, lu sur la même structure allégée que la durée). « 20 séries · Décharge : environ 31 min » devient « 13 séries · … ».
- **« Voir la série » / « Voir les séries »** (L22) remplace « La valider » / « Les valider » (feuille de fin, séance vide, question avant de terminer) : le bouton amène la ligne en vue, il ne valide rien. Le geste ne change pas. Un seul libellé, `Rendu.libelleVoirRemplies`.
- **La question d'effort de la barre de repos** (L24) : « Passer » devient « Sans réponse ». La barre a déjà « Passer », juste au-dessus, pour le repos. Rien d'autre ne change (rien n'est écrit, plus de question pour cette série).
- **Les noms dits par un lecteur d'écran** (L24) : « Charge, série 2 », « Répétitions, série A1 », « Valider la série 2 » / « Dévalider la série 2 ». Le mot du champ vient de `Modele.motDeChamp` (« Aide » et « Lest » comme l'en-tête), la série de l'étiquette affichée.
- **Accords et durées** (L23 à L28) : un compteur s'accorde (`Modele.pluriel` : « 1 série », « 1 exercice », « 0 déjà fait ») ; la courbe d'un exercice tenu écrit ses durées par `Modele.formatDuree` (« 1 min 7 », plus « 67 s ») ; un record garde la casse du catalogue (`Modele.nomParle`) ; la carte « Tes échelles » dit « Cette semaine-là » (elle montre la semaine passée) et ne répète plus le nom quand la marche porte celui de l'échelle ; au récap, « Pèse-toi pour les compter » a son bouton « Me peser », et le récap se relit après la pesée ; « Tes exercices » vide dit « Se remplit après ta première séance. ».
- **Tests** : `v2-vivant-accueil`, `v2-textes-accordes`, `v2-137-feuille-fin-vide`, `v2-259-une-question-d-effort`, `v2-carnet-ecrans`.

## Delta du 23/12/2026 — l'ouverture et l'accueil ne sautent plus

- **Première ouverture** : les scripts d'`index.html` portent tous `defer`. La politique de sécurité dans la page coupe le chargement en avance de Chromium, qui les demandait un par un. La politique ne bouge pas. Garde : `v2-scripts-defer.test.js`.
- **L'état de synchronisation** (`#etat-sync`) tient sur la ligne du titre : il paraît et s'efface sans déplacer « Démarrer ». Pendant une lecture du serveur il dit « Synchronisation… » (`etatDeLecture`), jamais « Données locales » ni « Tire la liste vers le bas » ; déjà « À jour », une lecture de fond reste muette.

---

## Delta du 23/12/2026 — le repos sur l'écran verrouillé

Décision d'Aurélien (23/12). Dans l'app Android, le repos en cours s'affiche sur l'écran verrouillé avec son compte à rebours, « Ensuite : <exercice> » et trois boutons (−15 s, +15 s, Passer) ; à la fin, « Repos terminé » sonne et vibre, écran éteint compris.

- **Le repos reste celui de la page** : même durée, même pas, mêmes gestes. « Passer » sur la notification fait exactement « Passer » de la barre (`passerLeRepos`), le conseil arrêté compris.
- **Une seule sonnerie** : page visible, la page sonne et la notification s'est retirée 2 s avant ; page cachée ou figée, Android sonne et la page se tait. La sourdine coupe le son des deux, jamais la vibration.
- **La charge de la série suivante n'est pas affichée** : elle peut changer pendant le repos (l'effort noté), et une notification figée dirait un chiffre faux.
- **L'autorisation** se demande une fois, au premier repos, dans le geste qui valide la série. Un refus ne se redemande pas ; le minuteur de la page reste.
- **La veille profonde d'Android ne retarde pas la fin** : le processeur reste éveillé le temps du repos seulement (essai sur émulateur du 23/12 : une alarme seule n'y sonnait pas).
- Navigateur, iPhone, ancienne version de l'app : rien ne change.

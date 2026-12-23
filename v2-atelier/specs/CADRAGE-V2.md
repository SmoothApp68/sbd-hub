# Cadrage TrainHub v2 — décisions fondatrices

> **Les ajouts depuis le 24/12/2026 sont dans [`deltas/`](deltas/)**, un fichier par sujet : `grep -l CADRAGE-V2.md v2-atelier/specs/deltas/*.md`.

**Date :** 23 août 2026
**Statut :** validé par Aurélien en session vocale.
**Portée :** ce document prime sur les autres en cas de contradiction. Il fixe *pour qui* on construit et *ce que le système a le droit d'affirmer*. Les autres documents fixent *les bornes chiffrées*.

---

## 1. La cible

**Le pratiquant assidu de musculation, sans coach.** Quelqu'un qui s'entraîne régulièrement, qui charge une barre, qui progresse, et qui n'a personne pour lire ses données.

**Pas le compétiteur de powerlifting.** Il a déjà un coach. Ce n'est pas un marché à prendre.

Conséquence directe : toute donnée de référence issue de compétiteurs est suspecte par défaut. Elle n'est utilisable que si la grandeur mesurée est indépendante du niveau.

### Ce que ça invalide et ce que ça garde

| Objet | Statut | Raison |
|---|---|---|
| **Ratios** (S/B, S/D) | ✅ **Gardé** | Un rapport entre deux mouvements dépend de la morphologie et du pattern d'entraînement, presque pas du niveau. Transférable à un non-compétiteur. |
| **Force absolue, totaux, DOTS** | ❌ **Rétrogradé** | Population inadaptée. Vérifié : aucune tranche « douce » n'existe dans OpenPowerlifting (premières compétitions = seulement −5 % vs pics de carrière). Démoralisant et hors sujet. |
| **Bornes de progression** (§1 référentiel) | ✅ Gardé | Issues d'études longitudinales sur pratiquants, pas de classements de compétition. |
| **Bornes d'instrument** (e1RM, RIR, reps/%1RM) | ✅ Gardé | Ce sont des propriétés de la mesure, pas de la population. |

### Post-mortem de la dérive

Le chantier OpenPowerlifting a été mené sur des compétiteurs parce que la donnée était disponible et propre — pas parce qu'elle correspondait à la cible. Le rapport signalait lui-même le biais de population sans en tirer la conclusion.

C'est **exactement** le mécanisme du chantier Coach v329→v343 : calibrer sur une population, appliquer à une autre. Le fait que ça se soit reproduit une fois le diagnostic posé montre que la vigilance ne suffit pas — d'où ce document.

**Règle :** avant toute table de référence, nommer la population qui l'a produite et vérifier qu'elle ressemble à la cible.

---

## 2. Périmètre : musculation uniquement, et pourquoi

Question posée : élargir au bien-être, aux cours collectifs, au pilates, voire à la randonnée / course / escalade ?

**Décision : non pour l'instant, et pas pour une raison de priorité.**

Le moteur de l'app apprend de **séries chargées et répétées**. Le pilates et les cours collectifs n'ont ni charge, ni série, ni progression comparable — l'algo n'aurait littéralement rien à manger. Le résultat ne serait pas une app plus large, mais une app dont la moitié est muette.

Randonnée, course et escalade sont différents : il y a bien charge et progression, mais ce sont d'autres modèles physiologiques, exigeant un référentiel scientifique entièrement distinct.

**Positif :** la musculation classique est un public énorme, qui mesure des charges, qui progresse, et qui est mal servi. Le moteur fonctionne déjà pour lui.

---

## 2 quater. Un test ne prouve rien si l'environnement rend les cas équivalents

Doctrine dégagée le 10/09/2026, après **trois occurrences du même piège en deux jours**.

| Occurrence | Ce que le banc rendait indistinguable |
|---|---|
| Fuseau horaire | Runner en UTC : `getDay()` valait `getUTCDay()`. Le test qui protégeait le rangement par jour passait sans rien prouver |
| Pile d'historique profonde | Sur navigateur de bureau, il reste toujours des entrées sous celles de l'app : « ancre posée » et « ancre absente » donnaient le même résultat |
| Réinstallation de l'ancre | Même cause : sur pile profonde, la deuxième absorption réussit que l'ancre soit réinstallée ou non |
| **Plafond de `history.length`** *(18/09/2026, ch. 49)* | Chrome PLAFONNE l'historique à **50 entrées**. Le banc de séance réutilise une seule page, qui sature bien avant la fin : « l'édition a empilé une entrée » et « elle n'en a empilé aucune » y donnent le même 50. L'assertion de profondeur du chantier 47 était vraie **par saturation** — elle n'a jamais rien prouvé. **Configuration discriminante : une page NEUVE**, où la profondeur repart à deux ou trois |

Dans tous ces cas, les tests étaient nombreux et verts — et les trois premiers étaient même
**vérifiés par mutation du code**.
La mutation tombait bien. Le défaut n'était ni dans la rigueur ni dans la couverture.

> **Le banc était plus permissif que l'appareil réel, et rendait deux comportements
> équivalents.** Un test ne vaut que par la configuration dans laquelle il s'exécute.

**Ce qu'il faut exiger, en plus de la mutation :**

1. Identifier **la configuration où les deux comportements diffèrent** — pile vide, fuseau
   décalé, réseau coupé, écran étroit — et y faire tourner le test.
2. Vérifier l'**asymétrie** : une mutation doit faire tomber le test dans la configuration
   discriminante **et le laisser passer** dans la configuration permissive. Si les deux
   tombent, ou si aucun ne tombe, le banc n'est pas au point.

Ceci ne remplace pas la règle existante — **la vérification sur device réel reste
irremplaçable**. Elle la précise : quand un test et l'appareil se contredisent, c'est presque
toujours que le test tourne dans un environnement plus clément.

---

## 2 sexies. Les specs ne s'envoient plus, elles se lisent — arrêté le 12/09/2026

Les specs vivent dans `v2-atelier/specs/` (`v2/specs/` jusqu'au 07/10/2026, 59-1). **Un prompt Claude Code n'en joint plus le corps** : il
donne le **delta daté** de la section qui change, et Claude Code va lire le reste dans le
dépôt.

> Le §7 bis.5 de `ECRAN-SAISIE-V1.md` a été **perdu cinq fois** par des envois en bloc.
> Rejouer une spec entière à chaque prompt, c'est réintroduire la version qu'on avait
> corrigée entre-temps.

Conséquences, dans les deux sens :

- **Le prompt** ne porte que ce qui est nouveau, daté, et dit où l'insérer.
- **Claude Code** commence par lire la spec dans `v2-atelier/specs/`, y intègre le delta, et
  **signale tout écart** entre ce que le prompt suppose et ce que le dépôt contient. Une
  section citée qui n'existe pas est un écart à rapporter, pas un détail à contourner.

---

## 2 septies. L'effort de vérification se calibre sur le risque — arrêté le 12/09/2026

Le §2 quater dit **comment** prouver : la configuration discriminante, et la mutation qui
tombe d'un côté et passe de l'autre. Il ne dit pas **combien**.

> **Le risque d'un chantier se mesure à ce qu'il touche.** Un chantier qui écrit en base —
> nouvelle colonne envoyée, nouvelle table écrite, file d'attente modifiée — mérite une
> reconnaissance longue et une revue adversariale. Un chantier d'affichage n'en a pas besoin.

**Et la campagne de mutations porte sur les lignes que le commit touche**, pas sur toute la
suite. Les autres ont déjà été prouvées à leur chantier ; les remuter à chaque fois coûte des
heures et n'apprend rien.

**Corollaire de forme : on ne rapporte qu'une fois tous les travaux terminés.** Au chantier
25, deux passages de revue tournaient encore quand la PR a été annoncée livrée — et ils ont
trouvé cinq défauts de plus, dont une garde qui ne couvrait qu'une branche sur deux de
`poser`. Une PR annoncée pendant qu'une vérification tourne est une PR annoncée trop tôt.

---

## 2 decies. Le positionnement, révisé le 15/09/2026

**Ce qui a changé sous nos pieds.** Le cadrage disait « on concurrence sur le coaching
algorithmique, que personne ne sort correctement ». **Ce n'est plus vrai.**

- **Hevy Trainer**, lancé le 18/02/2026 : programmation adaptative algorithmique incluse dans
  Hevy Pro (~36 €/an). Génère un programme, ajuste les charges sur la performance, signale la
  stagnation, montre la répartition du volume par groupe musculaire.
- **Epilog**, carnet français lancé le **13/09/2026** (FIT-MASS FORMATIONS, Lyon) : tempo,
  supersets, chauffe, dégressive, échec, notes sous l'exercice, réorganisation en un geste,
  volume par muscle au choix (séries dures / tonnage), 1RM estimé, circuit training
  HIIT/AMRAP, 800 exercices animés, mesures et photos. **24,99 €/an** en tarif fondateur,
  39,99 € ensuite. **Une seule note à date** — c'est un lancement, pas un acteur installé.

> **La liste de fonctions d'Epilog est, ligne pour ligne, ce que les chantiers 21 à 35 ont
> construit.** Le carnet n'est plus un différenciateur.

**Le paysage :**

| | Journal | Coach |
|---|---|---|
| International | Hevy, Strong, StrengthLog | Hevy Trainer, Arvo, FitnessAI, Dr Muscle |
| **Français** | **Epilog** | **personne** |

**La case vide est la nôtre**, et elle est vide parce que faire un coach honnête est beaucoup
plus dur qu'un journal.

### Les trois atouts réels

**1. Le moteur qui s'explique.** L'IA de Hevy est algorithmique : on ne peut pas lui demander
pourquoi, contester, ou faire expliquer une substitution. Le corpus de specs de TrainHub est
entièrement fait de « pourquoi ».

**2. La calibration sur le pratiquant assidu.** Les critiques du secteur pointent toutes que
la calibration se dégrade après quelques semaines et que les recommandations ne correspondent
pas au niveau réel. **C'est exactement la méta-règle du praticien assidu** — et personne
d'autre n'en fait une contrainte de conception.

**3. L'historique complet.** Le gratuit d'Epilog est limité à **21 jours d'historique**.
Toute la valeur de TrainHub est dans les trois ans de données.

### Ce qu'ils ont et que TrainHub n'a pas

Tempo · mesures corporelles et photos · synchronisation santé · animations d'exercices · app
iOS native. Le circuit training HIIT/AMRAP aussi, mais il est **hors cible**.

> **Ne pas courir après Epilog sur le carnet — le niveau y est déjà.** Le chantier 1, « le
> moteur parle », est ce qui met dans une case où personne n'est. **Tout ce qui le retarde
> retarde la seule vraie différence.**

---

## 2 nonies. Ouvrir l'app à d'autres — plan arrêté le 15/09/2026

Le cadrage disait « personne n'utilise l'app pendant les travaux ». **Cette phase se termine.**

### Pourquoi ouvrir

**Tous les défauts sérieux de la semaine ont été trouvés sur device, pas par les tests** — six
séries perdues, la suppression qui se défaisait, le déplacement bloqué. Aucun banc ne les
avait vus. D'autres utilisateurs réels trouveront en deux semaines ce qui prendrait deux mois.

Et ça débloque le chantier **fatigue / repos**, qui attend des séances avec un vrai
`validee_a` — c'est-à-dire saisies dans l'app, pas importées.

> ⚠️ **C'est une porte à sens unique.** Dès qu'un tiers saisit une séance, on ne peut plus
> casser librement : les migrations demandent des précautions, et le droit de tout reprendre
> disparaît. C'est le prix, il est réel.

### Ce qui doit être fini AVANT

| | Pourquoi |
|---|---|
| **Chantier 36** — D5, D6, D7 | Trois chemins vers une file **définitivement bloquée**. L'utilisateur perd sa séance et tout ce qui suit, sans comprendre pourquoi |
| **D9** — charge de chauffe écrite comme travail | Chez soi c'est réparable ; chez un tiers, personne ne s'en aperçoit et la donnée fausse nourrit le palier |
| **Une sauvegarde** | ⚠️ **Le point le plus important.** L'export Hevy du projet est un filet pour les séances **importées** uniquement — il a servi le 15/09 à restaurer la séance du 21/08. **Il ne couvrira jamais une séance saisie dans l'app.** Sans export ou sauvegarde, une erreur devient définitive |

### L'ordre d'ouverture

**1. Un premier compte Android, seul.** Sur Android comme le compte de référence — la variable iPhone est éliminée du
premier tour. Compte vérifié le 15/09 : authentification en place, e-mail confirmé, séances et séries importées.

> ⚠️ **Ce compte a 0 routine.** Son premier écran sera donc la **création de routine** — celui
> qui a le plus de points ouverts (menu trois points, dossiers, suppression vs archivage).
> À traiter avant, ou à accompagner.

**2. Puis un second compte** (Android également).

**3. Deux comptes ensuite — iPhone.** ⚠️ **Tester l'installation PWA sur iOS soi-même
avant d'envoyer le lien** : l'installation diffère et le service worker ne se comporte pas
pareil.

### Ce qu'il faut leur dire

> **« C'est un carnet, pas encore un coach. »**
>
> S'ils attendent le coaching et trouvent un journal, ils compareront à Hevy et l'app perdra.
> S'ils attendent un carnet français rapide, ils l'ont déjà.

**Les politiques d'accès ont été vérifiées le 15/09** : strictement propriétaires sur toutes
les tables (`user_id = auth.uid()`), catalogue d'exercices partagé quand `proprietaire IS
NULL`. Chacun ne voit que ses données. **Jamais éprouvé à deux utilisateurs simultanés** en v2.

---

## 2 octies. L'audit du 14/09/2026 est la liste à dépiler

Un audit exhaustif en lecture seule a confronté le dépôt aux specs pendant la nuit du 13 au 14
septembre : 8 specs, 19 fichiers, 25 suites, 3 bancs, 4 bancs Python, la base en agrégat.

> **`AUDIT-2026-09-14.md` est le document de référence des défauts connus.** Chaque entrée
> porte son état. **Un défaut corrigé se barre, il ne disparaît pas** — sa trace explique
> pourquoi le code est comme il est.

**Ce que l'audit a établi et qui vaut plus que la liste :**

- **un fil rouge** — le code écrivait plus de colonnes qu'il n'en relisait, et les faux
  serveurs ignoraient la liste `select`, ce qui rendait toute cette famille **structurellement
  invisible aux bancs**. Refermé au chantier 34 ;
- **une régression du chantier 33** dénoncée par son propre auteur, dans le même rapport ;
- **deux affirmations d'agents vérifiées fausses** et écartées plutôt que reprises.

> **Le §2 sexies protège contre une correction annulée qui revient. Le risque symétrique est
> une spec qui n'est pas rebasculée quand le code avance** — l'audit a trouvé quatre sections
> dans cet état, corrigées le 14/09.

**Deux limites à garder en tête** : rien n'a été vérifié sur appareil, et les CSV Hevy ne sont
pas au dépôt — la parité JS/Python du palier est établie sur des cas **synthétiques**.

---

## 2 undecies. Câbler, jamais dupliquer — doctrine posée le 15/09/2026

> **Le principal, pour un correctif comme pour une fonctionnalité : ne pas créer du neuf à
> chaque fois, mais câbler ce qui existe et trouver les liens logiques — pour ne dupliquer ni
> une information, ni une règle.**

**Ce n'est pas une préférence de style. C'est la cause commune de tous les défauts sérieux de
la semaine du 9 au 15 septembre.**

| Défaut | La règle écrite deux fois |
|---|---|
| D2, D3 (ch. 34) | une liste de colonnes **écrites**, une autre **lues** — `user_id`, `ressenti`, `repos_s` effacés à la première correction |
| C1 (ch. 39) | `Seance.compter().travail` écrit au ch. 22, **lu par personne** — trois chiffres pour une même séance sur cinq écrans |
| ch. 38 → 39 | le fantôme corrigé, **la colonne à côté non** — les deux se contredisaient à l'écran |
| C2 (15/09) | « porte du volume » appliqué à la barre, **pas à la carte** — 25 contre 23 sur la même séance |
| repos (ch. 44) | **deux systèmes de saisie** pour la même question — un pavé dans l'éditeur, une grille en séance. Trouvé sur device, pas en relecture |
| D9 (ch. 38) | l'alignement par indice, présent à **deux** endroits de rendu |

**Et à l'inverse, ce qui a tenu est ce qui n'existait qu'une fois :**

- **`construireBlocs`** — l'écran de saisie appelle la fonction qui rend déjà le détail
  (ch. 27). *« Écrire un second entrelaceur, c'était garantir qu'ils divergent un jour ; là,
  ils ne peuvent pas. »*
- **L'éditeur de routine EST l'écran de séance** (ch. 43) — l'application la plus littérale de
  cette doctrine à ce jour : un écran entier câblé sur un autre, `rendreBlocsSeance` avec un
  drapeau `programme`. Pas de seconde `construireBlocs`, pas de second rendu de ligne, pas de
  second pavé de chronométrage, pas de second badge de chauffe. Une routine se lit donc
  exactement comme la séance qu'elle produira — et le jour où deux rendus se contrediraient
  serait celui où l'on découvre que la routine ne dit pas ce qu'elle fait.
- **`CIBLES`** (ch. 43) — une SEULE table pour les deux traversées d'une même ligne, la base
  vers l'écran (`enSaisie`) et l'écran vers la base (`normaliserSerie`), bornes comprises. Les
  écrire séparément, c'était garantir qu'un jour l'une gagne une colonne que l'autre n'a pas —
  et qu'une valeur saisie disparaisse à l'enregistrement sans que rien ne le signale.
- **La molette de repos** (ch. 44) — un seul composant pour l'éditeur ET la séance. C'est la
  doctrine appliquée en SUPPRIMANT, pas en ajoutant : il y avait un pavé de décalage d'un côté
  et une grille de huit valeurs de l'autre, pour la même question. Ce qui diffère entre les
  deux écrans est une PHRASE, pas un rendu.
- **`Seance.precedent` dans l'éditeur** (ch. 44) — la charge réellement soulevée s'y affiche en
  gris, lue par la fonction de la séance et alignée par `correspondant`. Une seconde lecture
  d'historique aurait divergé de la première ; c'est littéralement le défaut du chantier 38 →
  39, qu'on s'est épargné cette fois.
- **Le brouillon de routine sur `Cache.ecrireBrouillon`** (ch. 45) — la séance en cours y vit
  depuis le chantier 22 sous la clé `'seance'` ; la routine en cours d'édition prend la clé
  `'routine'`, et c'est tout. Même problème, résolu une fois.
- **`rendreBandeauReprise`** (ch. 45) — un seul bandeau pour la séance en cours (§7 nonies) et
  le brouillon de routine (§7 octodecies.3). Écrit pour les deux **avant** que le second
  n'existe : c'est la duplication évitée avant d'avoir été écrite, plutôt qu'après.
- **`brancherReorganisation` et `ordonnerDeplacements`** (ch. 46) — UN glissement pour trois
  surfaces (séance, éditeur, bibliothèque), et le plan de rangs du chantier 28 réutilisé tel
  quel pour un SECOND index non différable. Le mode Modifier du §5.3 s'étend au lieu d'un
  second mode. Trois glissements auraient divergé le jour où l'un se corrige — et le
  glissement est précisément l'endroit où une divergence ne se voit qu'au pouce.
- **`derniereSaisie` et `correspondant`** (ch. 46) — les deux niveaux de la cascade du fantôme
  partagent enfin la même règle d'alignement. Le §2 undecies dans sa forme la plus coûteuse :
  non pas du code dupliqué, mais une **règle** appliquée à un endroit sur deux, dont une copie
  dérive. Trois chantiers pour la poser partout (38, 39, 46).
- **`Routines.chercher` dans « Tous mes exercices »** (ch. 46 §2) — la recherche du
  catalogue replie déjà les accents des deux côtés et exige tous les mots ; en réécrire une
  pour la liste du profil, c'étaient deux recherches à tenir d'accord. Ce qui diffère est la
  LIMITE et le TRI, passés en paramètres, pas un second filtre.
- **Trois feuilles pour quinze champs de profil** (ch. 46 §2) — un choix dans une liste
  fermée, une saisie libre, une semaine. Une feuille par champ aurait été quinze fois la
  même chose. L'écran lui-même est déclaré dans une TABLE : ajouter un champ est une ligne,
  pas une ligne dans le rendu plus une dans le routeur plus une dans le HTML.
- **L'onboarding EST le profil** (ch. 46 §2) — « même écran, même code ». Le v1 avait un
  ordonnanceur d'entrée de plusieurs centaines de lignes pour tenir un tunnel de première
  visite ; ici il n'y a pas de tunnel, il y a une **règle de routage** de quatre lignes et un
  bandeau qui porte sa propre sortie. Et l'écran d'entrée est UN écran à deux modes, pas deux
  formulaires à tenir d'accord.
- **`THSeance.seriesIncompletes`** (ch. 47) — « ai-je vraiment les séries de cette séance ? »
  posée UNE fois, franchie par trois surfaces : la carte, le détail, et la garde de la
  réouverture. Elles répondaient avant par deux règles différentes — `incomplet` (ch. 40, sur
  le compte) et `provenanceIncomplete` (ch. 34, sur la provenance) — et c'est la plus
  permissive qui gardait l'ÉCRITURE. Le §2 undecies dans sa forme la plus chère : il ne
  coûtait pas de la duplication, il coûtait des séries effacées.
- **`Seance.cibleArmable` gouverne l'ajustement, plus seulement l'armement** (ch. 47) — la
  même décision, aux deux endroits où une cible de repos se fabrique. Une fonction pure
  écrite exprès pour une décision, et consultée à un seul de ses deux sites, est une règle à
  un endroit sur deux : la forme exacte que ce paragraphe décrit.
- **`remonter(repli)`** (ch. 47) — un seul comportement de retour pour les boutons « ← », au
  lieu d'un qui empile et d'un qui remonte. Et `sortie.etat()` existait déjà sans aucun
  appelant : la question « reste-t-il une de nos entrées ? » était répondue, jamais posée.
- **La liste lue dérivée de la liste écrite** par construction (ch. 34), plus
  `verifierColonnes()` qui lève au démarrage si l'écart réapparaît.
- **Les deux entonnoirs de bornes** (ch. 36) — `nombreOuNul`/`entierOuNul` et `borne`,
  plutôt qu'un registre qui recopierait les CHECK de la base et dériverait le jour où une
  contrainte bouge. *(`seriesValides` en faisait partie ; elle est partie avec sa colonne au
  ch. 43 — un entonnoir que plus rien ne traverse est un entonnoir mort, leçon de `palier.js`
  au ch. 17.)*

### Les trois questions à se poser avant d'écrire

1. **Cette règle existe-t-elle déjà quelque part ?** Si oui, l'appeler — jamais la réécrire.
2. **Si je la corrige ici, y a-t-il un second endroit qui dit la même chose ?** C'est la
   question que les chantiers 38 et 39 ont ratée, deux fois de suite.
3. **Puis-je faire dériver plutôt que recopier ?** Une liste construite depuis une autre ne
   peut pas diverger ; deux listes maintenues à la main divergeront.

> **Corollaire, déjà appliqué** : une garde qui double une garde qui fait déjà le travail ne
> protège de rien et laisse croire l'inverse. Retirée à chaque fois qu'une mutation l'a
> désignée (ch. 27, 28, 30, 34, 36).

---

## 2 duodecies. Commiter AVANT toute campagne de mutations — 17/09/2026

> **Une campagne de mutations restaure par `git checkout -- v2/`. Lancée sur du travail non
> commité, elle efface tout `v2/`.**

Ce n'est pas une bonne pratique, c'est une **règle**. Le chantier 43 l'avait appliquée ; le
chantier 44 l'a oubliée et y a perdu 30 à 40 minutes — tout le code du chantier effacé, à
rejouer.

L'ordre est donc : `node -c` · tests verts · bancs verts · **commit** · campagne de mutations ·
ce qu'elle trouve · second commit.

**Et le verdict d'un mutant se lit avec méfiance.** Un banc qui ne démarre pas — port occupé par
un passage précédent — « tue » tous les mutants sans rien mesurer. La campagne doit distinguer
« l'assertion est tombée » de « rien n'a tourné ».

> 🔧 **Et la faute symétrique existe aussi — mesurée le 17/09/2026.** La campagne du chantier 45
> a rendu **deux verdicts « SURVIVANTE » faux** (M15 et M23), dans le lot lancé juste après un
> redémarrage du conteneur. Les deux mutants ont été **tués** à la re-mesure, deux fois : une
> fois à la main, une fois par le harnais lui-même.
>
> Un faux « tuée » fait croire qu'un test existe. Un faux « survivante » fait chercher un trou
> qui n'est pas là — ou pire, fait écrire un test pour rien.
>
> **La règle qui en sort : le harnais journalise le code de retour ET la taille de la sortie du
> banc, et toute « survivante » est re-mesurée avant d'être rapportée.** Une sortie vide n'est
> pas un verdict ; 408 lignes et un code 0, si.

---

## 2 terdecies. Le réglage du moteur — tranché le 19/09/2026

*Section écrite au projet le 15/09 sous le numéro 2 duodecies, que le dépôt avait entre-temps donné à « Commiter AVANT toute campagne de mutations » : renumérotée à son entrée dans le dépôt, le 19/09/2026.*

Posée le 15/09/2026, **tranchée le 19/09/2026** au chantier 48 (MOTEUR §9.8, ECRAN-PROFIL §2.3) :

- **l'intention** (Progresser · Juste un carnet — « Entretenir » jusqu'au 07/10/2026) décide si le coach parle : en « Juste un carnet », il se tait entièrement (MOTEUR I13, précisé le 07/10/2026) ;
- **le rythme**, en Progresser, a trois crans — *prudent · normal · franc*, défaut normal — et agit sur trois choses : quand la charge monte, de combien, et ce que devient un test réussi. Jamais sur le vocabulaire.
- **Delta du 01/12/2026 (décision 103 d'Aurélien) — « Me ménager » protège aussi.** Le rythme garde ces trois effets et rien d'autre ; **en plus**, le réglage « Me ménager » (`prudent`) porte des **gardes de sécurité seulement**, par un champ à part (`menager`, MOTEUR §9.8 delta du 01/12/2026, I291), **jamais** par `populationProtegee` : la réserve affichée n'est jamais sous 2 (exception de la déc. 124 : la ligne de test à 1) ; un saut de plusieurs crans va au plus à +10 %, première séance comprise ; jamais « Passer à 3-5 reps » ; aucune dégressive proposée par le coach. « Me pousser » n'assouplit aucune garde de profil. La phrase « plus lent, pas plus sûr » ne vaut plus pour « Me ménager » ; elle reste un fait pour qui conçoit le moteur, jamais un argument à l'écran.

Les mots d'Aurélien : Entretenir, « pour ceux qui s'en fichent et ne veulent pas de coach » ; Prudent, « pour ceux qui sont un peu frileux » ; Franc, « le plus fort ; je le prendrais, perso, pour aller plus vite dans ma progression ». La suite de cette section garde la réflexion qui y a mené.

> **« Quelqu'un qui ne veut pas évoluer et qui fait du bien-être va cocher musculation en
> arrivant et va se trouver face à quoi ? »**

### Ce que le moteur sait faire varier

Sa règle centrale est la **double progression** : la fourchette de reps atteinte sur toutes
les séries fait monter la charge. Ce qui se règle, c'est donc **le pas** — combien de séances
de confirmation avant une montée, et de combien.

> « Agressif » contre « doucement » n'est **pas une question de ton**. C'est un nombre de
> séances et un incrément.

### Deux besoins distincts, à ne pas confondre

**Un réglage de rythme** — proposition : trois crans, *prudent · normal · franc*. Il agit sur
le nombre de séances de confirmation, jamais sur le vocabulaire.

**Un mode entretien**, séparé. Quelqu'un qui ne cherche pas à progresser rend la double
progression sans objet : **le moteur doit se taire sur la charge** et ne garder que le repos,
la structure et le suivi. *Précisé le 07/10/2026 (#382)* : il se tait sur tout le reste aussi — ni phrase, ni
dégressive, ni chauffes, ni décharge : c'est « Juste un carnet ». Ce n'est pas un cran de plus sur la même échelle — c'est le moteur
qui s'éteint sur sa fonction principale.

### Discipline ≠ intention

**Musculation, powerbuilding, powerlifting, calisthénie sont des disciplines** — le moteur
sait leur parler, c'est de la surcharge progressive. `coef_pdc` couvre déjà la calisthénie.

**Yoga et pilates n'en sont pas** : ni charge, ni palier, ni progression à décrire. Traités
comme des sorties (§2 ter). Des historiques réels en contiennent.

**« Bien-être » n'est pas une discipline, c'est une intention.** D'où deux champs : *ce que tu
fais*, et *pourquoi*.

*Révisé le 07/10/2026 (chantier 60)* : la discipline n'est plus un champ de l'écran, rien ne la lisait. *Ce que tu
fais* se lit dans tes séances ; *pourquoi*, c'est l'intention (Progresser · Juste un carnet) et l'**objectif** du
questionnaire (force, muscle, les deux, forme ; QUESTIONNAIRE-COACH-V2).

### Comment on en change — tranché le 15/09

**Un réglage explicite dans le profil, et rien d'autre pour l'instant.**

Écartés, avec leur raison :

- **une question en fin de séance** (mécanisme du §6) — elle suppose que le moteur sache déjà
  quoi faire de l'intention ; une question sans conséquence use la confiance ;
- **détecter l'intention depuis les données** — trois séances écourtées peuvent être une
  blessure, un déménagement ou une semaine chargée. Le projet s'interdit de déduire un état
  mental de séances ratées (règle centrale : descriptif, jamais prescriptif).

À rouvrir **avec une mesure**, si l'usage montre que personne ne retourne dans le réglage.

---

## 2 quaterdecies. Le contrat vient de l'appelant — 18/09/2026

*Section écrite au projet le 18/09 sous le numéro 2 terdecies : renumérotée à son entrée dans le dépôt, le 19/09/2026.*

**Constaté sur le RPC `pseudo_libre`.** Claude Code avait écrit le client et deux tests qui
fixaient la signature ; j'ai créé la fonction en base avec un nom de paramètre **inventé**.

```
le client envoie   { nom: … }        (donnees.js:464)
la fonction attend ( p_pseudo text ) ← nom inventé
      →  PGRST202 permanent, 404 à chaque appel
```

> **PostgREST résout une RPC par le NOM de l'argument, jamais par position.**

**Et l'échec est invisible** : l'app restait dans son état « on ne sait pas », bouton allumé,
sans rien signaler. C'est le pire genre — un disjoncteur qui se tait.

### La règle

> **Quand le dépôt appelle la base, le contrat vient du dépôt.** Le nom d'un paramètre de RPC,
> comme une liste de colonnes, est déjà écrit quelque part — **le demander avant d'écrire**,
> jamais le deviner.

C'est le §2 undecies appliqué à la frontière entre le dépôt et la base : deux endroits
décrivaient la même signature, et celui qui l'inventait n'était pas celui qui l'appelait.

**Postgres ne permet pas de couvrir plusieurs noms** : deux fonctions de même nom et même type
sont refusées. Il n'y a donc pas de rattrapage possible — il faut le bon nom du premier coup.

---

## 2 ter. Périmètre du moteur ≠ périmètre de l'affichage

Le §2 exclut du périmètre la randonnée, le pilates, l'escalade et la course. Cette exclusion
porte sur ce que le **moteur** lit, pas sur ce que l'**app** montre.

> **La v2 les affiche, le moteur ne les lit pas.**

Une séance de rando reste une séance de la personne : la masquer serait mentir sur son
historique. Mais elle n'entre ni dans le volume par muscle, ni dans le palier, ni dans le
compteur de stagnation — elle n'a pas de charge et fausserait tous les compteurs.

Mesuré au 10/09/2026 : **64 séances sur 1 221** relèvent de ce cas, détectées par
`exercises.charge = 'aucune'` et `mesure ∈ {temps, distance_temps}`. Une séance mixte
(« Rando avec un ami + Pull ») reste une séance de musculation à part entière.

---

## 2 bis. Règle permanente des prompts Claude Code

> **Le code v1 est une archive, jamais une base.** `app.js` et ses 31 000 lignes ne sont ni
> réparés, ni étendus, ni pris pour modèle. Tout se réécrit en v2.

**Tout prompt Claude Code doit le dire explicitement.** Le risque est concret et il s'est
déjà matérialisé : un prompt qui demande de chercher un motif dans le dépôt (`grep`) fera
remonter du code v1 — code mort, surfaces non câblées, gestionnaires à moitié écrits.
Claude Code peut alors légitimement croire qu'il doit **réparer** l'existant au lieu
d'écrire du neuf.

Formule à inclure dans chaque prompt, au voisinage de toute instruction de recherche :

> Le code v1 (`app.js`) est abandonné et ne sert que d'archive. Ce chantier s'écrit en v2.
> Le grep sert à **constater** l'existant, jamais à le réparer. Si tu trouves un
> gestionnaire v1 qui traite ce sujet, signale-le et ignore-le.

**Emplacement durable :** cette règle a vocation à vivre dans le `CLAUDE.md` du dépôt, pour
ne pas dépendre de sa répétition dans chaque prompt. Tant qu'elle n'y est pas, elle est
répétée dans chaque prompt sans exception.

---

## 2 quinquies. Ordre des chantiers de coaching — arbitré le 11/09/2026

> **HISTORIQUE (04/11/2026, 243).** Ce tableau est l'ordre arbitré le 11/09 ; le moteur, la saisie, la construction de programmes, la gamification et le social sont livrés depuis. L'ordre vivant des chantiers n'est pas ici : il est dans `claude/ETAT-DU-PROJET` (côté projet Claude.ai). Les lignes « Fatigue et temps de repos » (livrée, chantier 189, MOTEUR §14.11) et « fermés sans règle » restent à lire comme l'état du 11/09.

Cet ordre remplace celui du §6, dépassé par l'avancement.

| # | Chantier | Pourquoi là |
|---|---|---|
| 1 | **Le moteur parle** — palier, cible, suggestion à l'écran | Tout le reste en dépend. L'app décrit aujourd'hui, elle ne conseille rien |
| 2 | **Écran de saisie** | La saisie produit les données prescrites, sans lesquelles le §9.1.4 du moteur ne peut pas être vérifié |
| 3 | **Entrée par exercice** (Progression) | Même maille que le moteur ; résout aussi « retrouver une séance ancienne » |
| 4 | **Ordre des exercices dans la séance** (§12 bis du moteur) | Raffinement de ce que le moteur lit. Sans valeur avant que le moteur parle |
| 5 | **Construction de programmes** | Suppose 1 à 4. L'ordre des exercices en est la première question |
| 6 | **Gamification** | Spec prête, mais demande une migration de tables |
| 7 | **Social et défis** | Son propre document l'exige en dernier |
| — | **Fatigue et temps de repos** | Bloqué : `validee_a` est NULL sur tout l'historique importé. S'ouvre avec les premières séances saisies |
| — | **Nutrition et TDEE** | Reporté explicitement par Aurélien |

**Fermés sans règle** : fréquence (§11.7 de la règle de volume) · état de démarrage
(§3.1 bis) · sélection et rotation d'exercices (§13.4 du moteur).

> **Le fil conducteur :** l'app sait aujourd'hui **montrer**. Le chantier 1 la fait
> **conseiller**. Les chantiers 4 et 5 la feraient **construire**. On ne saute pas d'étape :
> construire un programme sans savoir lire une séance produirait des recommandations sans
> fondement — exactement ce que la v1 faisait.

---

## 3. Ce que le système a le droit d'affirmer

### 3.1 Descriptif oui, prescriptif jamais (sur les données historiques)

Question posée : peut-on tirer des 1 221 séances la logique d'entraînement idéale — « tel utilisateur a le mieux progressé en 5 séances/semaine avec tel split » ?

**Techniquement possible. Scientifiquement indéfendable.** Deux raisons :

- **Facteurs confondus.** Un seul individu, une seule vie. Passer de 4 à 6 séances s'accompagne d'un changement d'alimentation, de sommeil, de programme, et d'une année d'expérience en plus. Impossible d'attribuer l'effet.
- **Fouille de données.** Sur trois ans, il existe des dizaines de découpages possibles. Certains sembleront brillants par pur hasard. Chercher « ce qui a marché » garantit de trouver quelque chose, y compris quand il n'y a rien.

**Ce qui est autorisé :**
1. **Descriptif assumé** — ce qui a été fait, quand, combien, et comment les barres ont bougé pendant ces périodes. Aucune causalité affirmée. Déjà précieux, jamais vu par l'utilisateur.
2. **Confrontation à la littérature** — la science ne valide pas le résultat, elle indique quel mécanisme est plausible. Exemple : Pelland 2025 montre que, **pour la masse** (hypertrophie), la fréquence n'a pas d'effet propre à volume égalisé (pour la force, un petit effet subsiste : Pelland et al., Sports Med 2026;56(2):481-505, REGLE-VOLUME §11.7, delta du 20/11/2026). Donc si 6 séances semblent battre 4, l'explication probable est *plus de volume total*, pas un nombre magique.
3. **Convergence entre profils** — un même schéma chez plusieurs profils, avec des vies et des corps différents, commence à ressembler à un signal.

**Interdit :** « fais 5 séances parce que ça a marché pour toi ». C'est un mensonge à l'air scientifique — le pire type.

### 3.1 bis Le moteur ne commente jamais l'assiduité — ajout du 10/09/2026

> **AMENDÉ le 12/12/2026 (décision d'Aurélien, 15 h 38, appliquée le 16/12/2026).** Le système peut dire un FAIT d'assiduité (« 3 séances cette semaine »). Il ne commente toujours pas : jamais un reproche, jamais le compte des absences ni la durée d'une absence, jamais une comparaison entre personnes. Un fait n'est écrit que s'il y a quelque chose à dire (jamais « 0 séance » ni un vide), et une pause ne produit aucun texte. Une semaine « tenue » = au moins une séance faite (une seule définition, jamais « séances prévues »). Le texte d'origine ci-dessous reste l'historique de la règle ; là où il dit « rien du tout », lire « aucun commentaire ».

Le §3.1 interdit d'affirmer une causalité sur l'entraînement. **L'assiduité est un cas plus strict encore : le système n'en dit rien du tout.**

**Ce qui a produit cette règle.** En examinant les douze premières semaines des cinq profils, un motif frappant est apparu : un compte avait démarré à plus de 5 séances par semaine active, puis était retombé sous 3. Conclusion tirée trop vite — « un démarrage intense ne dure pas, il ne faut pas le récompenser ». **La vraie cause était extérieure à l'entraînement, dans la vie de la personne.** Elle n'est pas dans la base et n'y sera jamais.

C'est exactement l'argument du §2.1 du banc d'essai, transposé : un moteur qui interprète une baisse d'assiduité mesure la vie de la personne, pas son entraînement. Mais la portée est plus large que pour la charge, car sur l'assiduité les causes extérieures **dominent** — travail, transport, santé, famille — et l'app n'en voit aucune.

> **Ce motif est précisément celui qu'un modèle apprendrait comme « surestimation initiale ». Il aurait tort, et il aurait tort silencieusement.**

**Conséquence sur le démarrage.** Ce que les données montrent sans interprétation : ce qui distingue un début difficile n'est pas l'intensité mais **la part de semaines où l'on vient**. Quand ils viennent, deux autres comptes font environ 3 séances par semaine au début comme ensuite. Le volume par séance ne change pas.

| Profil | Semaines actives sur les 12 premières | Séances / semaine active — début | après |
|---|---|---|---|
| compte B | presque toutes | ~5 | ~3 |
| compte E | la plupart | ~3 | ~2 |
| compte D | environ la moitié | ~3 | ~3 |
| compte C | un tiers | ~3 | ~3 |
| compte A | **très peu** | ~2-3 | **~4** |

Et le contre-exemple décisif est le compte A : **très peu de semaines actives sur ses 12 premières**, et le profil le plus assidu des cinq trois ans plus tard. Rien dans les données ne distingue, au moment où ça se joue, un démarrage lent d'un abandon.

**La forme retenue : une condition de silence, pas un module.**

L'« état de démarrage » n'est pas un module qui parle, ni un état affiché. C'est la formulation commune des seuils d'historique que chaque module possède déjà — 8 séances pour l'état d'un exercice, 12 semaines pour un muscle. Tant qu'un module n'a pas de quoi calculer, il se tait, et le dit factuellement quand on l'interroge (« pas assez de séances », §3.3 de l'écran de saisie).

Pendant cette période, l'utilisateur a le journal de bord : ses séances, ses charges précédentes, sa progression. Le coaching s'allume de lui-même quand il y a de quoi.

**Portée : permanente, pas seulement au démarrage.** Le moteur ne commente pas davantage une baisse d'assiduité chez un compte de trois ans. Commenter l'assiduité, c'est quitter la musculation pour la motivation — un autre métier, celui des notifications culpabilisantes.

**Leçon de méthode, à garder.** Cinq profils suffisent à calibrer un seuil technique. Ils ne suffisent pas à interpréter un comportement. Sur les charges, la donnée peut corriger une hypothèse ; sur les vies, non.

> **Delta du 20/11/2026 (décision du fondateur) — une exception unique, nommée.** *« Le coach ne juge, n'explique et ne compte jamais la personne ; il peut dire, une fois et sans reproche, l'écart entre les jours du programme et la semaine tenue, pour adapter le programme. »* Cette exception est **la carte « Jours » de « Ta semaine »** (MOTEUR §9.27 bis), et elle seule. Ce qui reste interdit pour toujours : une cause devinée, une durée d'absence, un compteur ou une série de séances, « manqué », « sauté », « oublié », une motivation, une notification, un bilan, une comparaison à autrui. Le **programme** est le sujet de la phrase (« Ton programme a 4 jours. La plupart de tes 8 dernières semaines d'entraînement en ont eu 3. ») ; le chiffre affiché est celui qui décide (la médiane, sans le mot) ; jamais « tu » sujet d'un écart, jamais une cause. La proposition adapte le programme dans les deux sens, jamais « viens plus ». **La carte ne vient pas contre le nombre déclaré** (`seances_par_semaine`) : elle compare au programme (les jours posés sur ses routines, ou le nombre de séances d'un programme du coach) ; **un compte dont les routines n'ont pas de jours posés et qui n'a pas de programme du coach n'a pas la carte.** Elle ne vient qu'après **3 semaines finies de suite** sous le programme (au moins 1 jour chacune) sur au moins 6 semaines d'habitude ; **une semaine à zéro remet le compte à zéro** (la carte est repoussée de 3 semaines : jamais pendant un creux de vie, le cas compte B ci-dessus). Mesure du 20/11/2026 (4 comptes, 96 semaines) : 35 % des semaines sous la médiane remontent dès la suivante, 33 % encore après deux semaines : le délai réduit le nombre d'alertes, pas leur taux. La garde de lexique I211 vaut pour **toutes** les cartes de « Ta semaine ». Harkin 2016 (l'auto-surveillance) ne justifie pas la carte : il mesure le journal tenu par la personne, pas une remarque de l'app ; la carte se défend par l'autre argument, un programme faux se corrige (comme le font RP et Juggernaut, sans commentaire moral).

### 3.1 ter L'IA explique une décision du moteur, elle n'en prend jamais — 24/10/2026, décision d'Aurélien (160)

« Demander au coach » (la feuille « Pourquoi », ECRAN-SAISIE §3.10 ter) fait rédiger par un modèle trois phrases sur la consigne **que le plan a déjà décidée**. L'IA ne calcule rien, ne change aucune consigne, ne propose aucun programme, ne prédit pas, ne compare pas, ne parle ni d'assiduité ni de durée d'absence. Chaque nombre de sa réponse doit être dans le contexte (contrôlé côté serveur) : sinon la réponse n'est pas montrée. Aucune IA dans un calcul ou un verdict (doctrine du projet) : celle-ci habille un fait, elle ne le produit pas.

### 3.1 quater L'IA lit une note et propose de la ranger ; elle ne décide rien — 05/11/2026, décision d'Aurélien (250, L9)

« Lire mes notes » (le récap de fin de séance, ECRAN-SAISIE §7 septies.4 ter) fait lire à un modèle les notes que la personne a écrites sur sa séance terminée. Dix lignes de principe :

1. L'IA **lit**, elle n'écrit rien et ne décide rien : elle rend des **codes** dans un schéma fermé, avec un extrait de la note.
2. Quatre genres seulement : **effort**, **type de série** (échec, dégressive), **réglage**, **douleur**. Aucune variante d'exercice (hors du lot, décision du 05/11).
3. La **douleur** est repérée sur le téléphone ; elle ne part jamais. Elle a sa place gardée dans le plafond (3 propositions, dont au plus 2 de l'IA) et vient en dernier.
4. Seules les notes qui passent le filtre du téléphone partent : un mot d'entraînement, ni santé, ni santé incidente, ni tiers, ni injection, ni lien, ni date, 500 signes au plus.
5. Le code **vérifie** chaque code (serveur : C1 à C9, `lire-notes/controle-notes.js` ; téléphone : `THNotesIA.retenir`) ; une proposition qui échoue à un contrôle disparaît sans bruit.
6. **Rien ne s'applique sans un toucher** (✓) ; chaque ✓ passe par un chemin existant (`enregistrerCorrection`, la note d'exercice) ; « Annuler » défait le seul champ de son geste.
7. Les phrases sont **fixes** (VOIX « Les notes (250) ») ; la citation est toujours les mots exacts de la personne.
8. **Rien n'est gardé** chez TrainHub ; Anthropic efface sous 30 jours (jusqu'à 2 ans si un contrôle de sécurité les signale) et ne s'en sert pas pour entraîner ses modèles. La ZDR n'est pas demandée.
9. **Un accord explicite** (Profil › Mon coach › Lire mes notes, retirable à tout moment) ; sans accord, aucune lecture, même locale, aucun bloc.
10. **Mise en service par un interrupteur** (`THConfig.NOTES_IA_OUVERTE`, éteint par défaut) : allumé par une PR d'une ligne seulement après que les 60 cas ont été joués contre la fonction déployée (`v2-atelier/banc/notes-ia/`).

### 3.2 Le vrai gisement : les seuils de détection

Plutôt que chercher le programme idéal, utiliser les 1 221 séances pour répondre à : **combien de séances faut-il avant de pouvoir affirmer qu'un utilisateur progresse réellement, plutôt que de bouger dans le bruit ?**

C'est mesurable sur les données réelles, et c'est précisément ce dont l'algo a besoin pour cesser de crier au loup.

---

## 4. Les trois niveaux d'apprentissage

Trois choses ressemblent à « le système s'auto-alimente » et n'ont rien à voir. Les distinguer est structurant.

### Niveau 1 — apprendre l'individu ✅ à faire, sans réserve

Le système apprend **les paramètres de l'utilisateur**, pas les lois de l'entraînement :
- combien de reps il sort réellement à 70 % **par exercice** (la littérature donne 6 à 28 selon les individus — référentiel §4)
- sa vitesse de progression réelle
- son volume habituel
- son niveau de bruit

C'est de la **mesure**, pas de l'inférence. Incassable.

**Effet immédiat :** une alerte de volume ne se compare plus à une norme imaginaire mais au volume réel des 3 derniers mois de la personne. C'est la solution structurelle au « mur de rouge » — et elle rend la question du seuil universel caduque.

### Niveau 2 — apprendre la population ✅ à faire, avec réserve énoncée

Recalibrer les seuils sur les 5 utilisateurs réels plutôt que sur un pratiquant fantôme. Réserve honnête : 5 personnes aux profils proches, donc les seuils colleront à ces 5. **Coller à 5 vrais utilisateurs reste infiniment mieux que coller à personne.**

### Niveau 3 — apprendre « ce qui marche » ⚠️ piège, ne pas faire

Dès que l'app prescrit, elle n'observe plus des données neutres : elle observe **les conséquences de ses propres consignes**. Si elle prescrit 5 séries, que l'utilisateur en fait 5 et progresse, elle conclut que 5 séries marchent — sans jamais avoir observé 3 ni 8, puisqu'elle a cessé de les proposer.

Le système ne s'optimise pas, **il se confirme**. Boucle de rétroaction fermée.

En sortir exigerait de faire varier délibérément, en aveugle, sur un même utilisateur. Faisable en théorie ; à 5 utilisateurs, sans intérêt.

---

## 5. La table de prédictions — décision structurante

**L'idée :** au lieu d'apprendre quel entraînement est le meilleur, le système apprend **à quel point il a raison**.

**Mécanique :** chaque fois qu'un module produit une estimation — charge prescrite, reps attendues, progression prévue, e1RM — il l'écrit avec sa date, son module d'origine et sa version. Plus tard, on compare à ce qui s'est réellement produit.

**Résultat après quelques mois :** un taux d'erreur mesuré, **module par module**. « L'estimation de charge est juste à ±3 kg au couché, ±12 kg au squat. » On sait quel bloc de coaching raconte n'importe quoi — parce que c'est mesuré, pas parce qu'on l'a senti sur l'écran.

**Pourquoi c'est décisif :** c'est exactement ce qui a manqué au chantier Coach. Les 4035 kcal, le mur de rouge, les ratios « Critique » — personne ne savait qu'ils étaient faux jusqu'à la vérification sur device. Avec cette table, l'app le sait avant l'utilisateur.

**Coût :** quasi nul, une table.

**Contrainte :** doit être prévue **dès le schéma**. Ce que le système pourra apprendre plus tard se décide maintenant.

---

## 6. Conséquence sur l'ordre des chantiers

Le schéma v2 n'est pas de la plomberie : **il fixe le plafond de ce que le système pourra jamais apprendre**. Une table de séries normalisée rend calculable la table de charges individuelle du §4 ; une table de prédictions rend mesurable la justesse de l'algo. Aucune des deux ne se rattrape après coup sans migration.

**Ordre retenu :**

1. **Schéma v2** (tables de séries + table de prédictions) — priorité
2. **Bornes nutrition / TDEE** — dernier trou du référentiel, recherche pure
3. **Banc d'essai Python** — après clôture du référentiel

---

## 6 bis. Une période se compte en jours civils — 14/11/2026 (mots PR 6, R-FUSEAU)

Une période (fenêtre glissante, mois, semaine) se compte en **jours civils locaux** (`THPeriode`, `Moteur.jourCivil`), jamais en millisecondes ni par `setMonth` : « 3 mois » = 90 jours, « 6 mois » = 183, « 1 an » = 366 ; « il y a 6 mois » est une DATE (`moisAvant`, jour plafonné à la fin du mois). Le fuseau est celui de l'appareil ; la guilde et le SQL restent en Paris / UTC (écrit, rien à coder). Un écran ne nomme une période que par `Modele.libelleDePeriode` (lexique fermé : VOIX principe 2).

## 7. Note de forme

Les visuels sont demandés et pertinents : l'essentiel de ce qui est manipulé (distributions, positions relatives, seuils) se comprend en une seconde sur un graphique et mal en texte. **Illustrer par défaut** dès qu'il s'agit d'une distribution ou d'un flux.

Vocabulaire : « percentile » n'est pas compris tel quel. Formulation à privilégier — *« sur 100 pratiquants alignés du plus faible au plus fort, tu es le Nᵉ »*.

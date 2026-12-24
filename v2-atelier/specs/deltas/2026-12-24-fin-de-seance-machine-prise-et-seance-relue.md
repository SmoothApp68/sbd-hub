# La fin de séance : « Machine prise » et la séance relue de la base

Complète : ECRAN-SAISIE-V1.md (§6.1 à §6.4, la question de fin ; §7 duovicies.1 ter, la séance d'un autre appareil), MOTEUR-PROGRESSION-V2.md (§9.19,
« Machine prise »), `deltas/2026-12-23-temps-restant-juste.md` (ses deux restes), `deltas/2026-12-23-fiche-de-routine.md`,
`deltas/2026-12-23-reprise-des-figures.md`.

**Décision** (24/12/2026, diagnostic `recherche/coach-en-seance-facettes/DIAG-MACHINE-PRISE-ET-SEANCE-REPRISE-23-12.md`, causes et corrections validées par le
coordinateur sous la délégation d'Aurélien du 23/12). La question de fin de séance (« Cette séance s'écarte de ta routine », « Reporter sur la routine »)
ne propose que ce que la personne a voulu changer. Deux cas la faisaient proposer autre chose.

## 1. Une séance relue de la base ne propose rien sur la routine

**Le fait.** La base ne garde d'une séance en cours que ses séries VALIDÉES, ses gestes, son prévu en nombre de séries et sa routine. Les exercices
pas encore faits, les séries à faire, les repos, le lien de chaque exercice avec sa ligne de routine, la routine du départ et la coupe de « J'ai peu
de temps » (`raccourcie`) ne vivent que dans le brouillon du téléphone. Une séance relue de la base (un autre appareil, « Utiliser ici », un brouillon
perdu) ne sait donc plus ce qui était prévu ce jour-là.

**Ce que cela donnait.** À la fin, tout exercice pas encore fait au moment de la relecture se lisait « retiré », et le repos de chaque exercice
« effacé » ; « Reporter sur la routine » aurait vidé la routine. La coupe de « J'ai peu de temps » n'en était qu'un morceau : avec ou sans elle, la
question était la même.

**La règle.** UN fait, `relue_de_la_base`, posé par `Seance.reprendre` seulement, gardé avec la séance sur le téléphone, jamais envoyé (`ligneSession` ne
le porte pas). UN prédicat, `Seance.relueDeLaBase`. Ses lecteurs comparent la séance à sa routine et se taisent :

- `Seance.ecartsRoutine` rend « aucun écart » : la fin de séance ne pose pas la question, rien n'est reporté ;
- la fiche de la routine ouverte pendant la séance (`ouvrirFicheRoutine`) montre la routine telle qu'elle est, sans « Retiré aujourd'hui » ni
  « 2 séries au lieu de 3 ».

Ce que la personne change après la relecture ne rouvre pas la question : la séance ne sait toujours pas d'où elle partait.

**Les autres lecteurs d'une telle séance, relus, non changés :**

| Lecteur | Ce qu'il fait | Pourquoi rien ne change |
|---|---|---|
| Le plan de la séance | Un exercice relu n'a plus sa ligne de routine : il se lit « hors routine » (zone de la ligne, chauffes du coach, « La routine change » : absents). | Il ne promet rien de faux ; ce qui écrit la routine demande une ligne et ne fait rien sans elle. |
| Le repos | Aucun repos réglé : le repos conseillé arme le minuteur, et le dit (« conseillé », décision 126). | C'est la règle d'une ligne sans repos. |
| Le temps restant, « Un imprévu » | Rien ne reste à faire : rien à couper. | Vrai pour ce que l'écran montre. |
| « Tu sautes souvent… », la séance écourtée (`equilibres.js`) | Lisent la base : un exercice pas fait, moins de séries que prévu. Une séance relue puis terminée tôt compte comme une autre. | Le fait n'est pas en base ; ce sont des comptes sur plusieurs séances (deux fois au moins et le quart des occasions pour un exercice sauté, la moitié des séances pour la carte du temps). Voir la question ouverte. |

**Question de produit ouverte, non codée.** Une séance reprise sur un autre appareil devrait-elle retrouver ce qui restait à faire ? Une partie se
reconstruit sans rien ajouter à la base (la routine, le prévu en séries, les gestes) ; le plan exact du jour (charges proposées, repos réglés, coupe)
demanderait une colonne. Recommandation : reconstruire ce qui restait à faire depuis la routine et le prévu, et le dire (« Repris depuis ta routine »),
sans colonne. Tant que ce n'est pas tranché, la séance relue se tait sur la routine, et les deux comptes d'`equilibres.js` ne changent pas.

## 2. « Machine prise » ne vaut que pour ce jour-là

**Le fait.** « La machine est prise » offre « Plus tard », un frère, un exercice de la même famille, ou le catalogue. Le geste se note
(`machine_prise`, avec `vers` quand un autre exercice prend la place). La routine n'a pas changé d'avis : la machine était occupée.

**Ce que cela donnait.** La fin de séance proposait « retiré A, ajouté B » après un dépanneur, et « L'ordre des exercices a changé » après « Plus
tard ». Pire : « Reporter sur la routine », touché pour une autre raison (un repos changé), emportait le dépannage. Et le catalogue ouvert depuis la
feuille « Machine prise » notait un `remplacement`, qui compte pour la carte « Tu remplaces souvent… » (MOTEUR §9.27 quater).

**La règle.** UNE lecture, `placesTenuesPourLeJour` (dans `seance.js`), lue par `Seance.exercicesPourLaRoutine`, la seule entrée de la question de fin :

1. **Le dépanneur tient la place de sa ligne.** Il se compare comme l'exercice de la routine : ni « retiré », ni « ajouté ». La ligne reste telle
   quelle dans ce qui serait écrit : son exercice, ses séries, son repos et sa note (le repos réglé sur le dépanneur est un réglage du jour).
2. **Ce qui descend d'un dépannage reste un dépannage.** Un dépanneur remplacé à son tour (« Remplacer », une autre machine prise) ne se propose pas.
3. **Un vrai « Remplacer » continue de proposer.** Et le dépanneur d'un vrai remplaçant vaut pour ce remplaçant : après « Remplacer A par B » puis
   « Machine prise » sur B, la question dit « A retiré, B ajouté ».
4. **L'exercice de la routine resté dans la séance tient sa ligne** (des séries faites avant la machine prise) : le dépanneur n'est pas « ajouté ».
5. **« Plus tard » ne change pas l'ordre de la routine.** L'exercice repoussé (et son superset : le bloc entier se déplace) reprend son rang de
   routine dans ce qui serait écrit (`aLeurPlaceDeRoutine`). « Réorganiser » reste un choix : il se propose.
6. **Le catalogue ouvert depuis « Machine prise » note `machine_prise`** (`demanderRemplacement(iExo, 'machine_prise')`, l'intention du catalogue
   porte le geste), sans rang (X08 : le rang ne vaut que pour une liste montrée).
7. **Un retour ferme la suite** (corrigé le 24/12/2026, relecture de nuit, NEC-1). La machine se libère, la personne revient à l'exercice d'où
   la suite de gestes était partie (par « Machine prise », par « Remplacer », après un ou plusieurs dépannages) : il tient sa propre place, comme
   si rien ne s'était passé, avec le repos et la note de sa ligne. Un geste qui repart de lui ensuite repart de zéro. De même, revenir au
   remplaçant choisi par un vrai « Remplacer » garde ce choix (« A retiré, B ajouté »). La première écriture lisait le retour comme « A tient la
   place de A » et écartait A de la liste : la fin disait « A, retiré » pour un exercice fait en entier, et « Reporter sur la routine » l'effaçait.
8. **La garde de principe.** Sur une même ligne, un exercice de la routine présent dans la séance n'est jamais dit « retiré », et reste dans ce que
   « Reporter sur la routine » écrirait ; un « ajouté » correspond toujours à un vrai « Remplacer ». Le test joue toutes les suites de trois gestes.
9. **Une ligne ne se tient qu'une fois** (corrigé le 24/12/2026, relecture de nuit, après NEC-1). Des gestes peuvent partir de deux lignes : la
   machine de A est prise (X à sa place), puis celle de B, et A, libéré entre-temps, dépanne B. « A est dans la séance » ne dit donc pas « A est à sa
   place » : X tient toujours la place de A, A celle de B, et la routine reste A, B. Une ligne est tenue par son propre exercice s'il est dans la
   séance à sa place, sinon par le premier qui la tient pour ce jour-là, jamais par deux (`exercicesPourLaRoutine`) ; un exercice ajouté pour la
   semaine qui déraille ne tient la ligne de personne. La première écriture écartait X dès que A était dans la séance : la fin disait « A, retiré ».
   La garde, par place cette fois, joue toutes les suites de trois gestes partis de n'importe quelle ligne (plus de 1 500) : que des « Machine
   prise », la fin n'a rien à dire et rien d'autre que la routine ne s'écrirait ; une ligne n'est dite « retirée » que si un vrai « Remplacer » a
   porté sur SA place ; aucun exercice ne s'écrirait deux fois. Un vrai « Remplacer » de B par un exercice de la routine reste ce que la personne a
   demandé : « B, retiré », même si B dépanne ensuite une autre ligne ce jour-là (la fin propose, la personne décide).
10. **Une place est le fait d'un exercice arrivé par un geste, tant qu'il est dans la séance** (corrigé le 24/12/2026, relecture, R58-2 puis R74-1).
    La machine est prise (X à la place de A), la personne revient à A, puis AJOUTE X plus bas dans la séance : X est alors un exercice qu'elle a
    ajouté, et la fin le dit (« X, ajouté »). La table gardait « X tient la place de A » après que X avait quitté la séance ; ajouté ensuite, il
    était pris pour le dépanneur et écarté de la comparaison : la fin se taisait. Pareil quand X est quitté sans retour (une autre machine prise,
    un « Remplacer ») : le second tient la place, X ajouté ensuite est un ajout.
    Mais « quitté » ne veut pas dire « parti » : un exercice quitté avec des séries FAITES reste dans la séance (`remplacerExercice` le garde avec
    ses séries). Il garde sa place, c'est toujours le dépannage de ce jour-là : une série faite à X, puis la machine se libère (ou X est pris à son
    tour), la fin n'a rien à dire. La première correction effaçait la place à tout départ, et disait alors « X, ajouté ».
    Les gestes ne disent pas si l'exercice quitté est resté ; la séance le dit. La place se lit donc sur l'EXERCICE, pas sur son nom : seul un
    exercice arrivé par un geste en tient une (`arriveParUnGeste` : `remplacerExercice` pose toujours `place_de`, « Ajouter » jamais), et un
    exercice resté l'est depuis le dernier geste qui l'a fait arriver. Le même nom deux fois (l'un resté d'un dépannage, l'autre ajouté) : l'ajout
    se dit.
    Et le miroir : la machine se libère pendant que X est encore dans la séance, et la personne « Ajoute » A au lieu de passer par « Machine
    prise » : c'est le même retour, A tient sa ligne, qui garde son repos et sa note (l'exercice ajouté n'en porte pas : la fin proposait d'effacer
    le repos de la routine). Après un vrai « Remplacer » de A, A ajouté reste un exercice ajouté.
    Limite connue : une séance commencée avant le 23/12/2026 au soir et encore ouverte ne porte pas `place_de` ; son dépanneur se lit « ajouté » et
    la fin propose, comme avant le 24/12 (rien ne s'écrit sans la personne).
    Les gardes jouent toutes les suites de trois « Machine prise » et toutes les suites de deux gestes suivies d'un « Ajouter », avec ou sans série
    faite avant chaque geste.

**La même règle pour la reprise d'une figure** (`deltas/2026-12-23-reprise-des-figures.md`) : la marche d'en dessous qui tient la place d'une figure
laisse elle aussi la ligne telle quelle. Avant, une figure dont la ligne portait une note faisait proposer « note effacée » le jour de sa reprise ; et
la marche remplacée à son tour par la personne reste du jour.

La fiche de la routine, elle, continue de dire le fait du jour (« Aujourd'hui : B à la place ») : c'est une lecture, rien ne s'écrit.

Aucun invariant de plus, aucune colonne, aucun geste nouveau. Tests : `tests/unit/v2-fin-de-seance-du-jour.test.js` ; à l'écran : section
`7-G-unvicies` du banc de séance (l'aller-retour, deux dépannages de suite et le dépanneur ajouté ensuite compris) ; mutations : `tests/banc/mutations-fin-de-seance-du-jour.json`.

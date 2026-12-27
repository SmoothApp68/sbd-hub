# La reprise dès quatre semaines : une table de doses et une marche par séance (23/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md §9.9 · REGISTRE-INVARIANTS.md

Proposition du fil « Trouver ce qui rend un coach indispensable en séance », validée par le coordinateur (délégation d'Aurélien du 23/12 : rien ne contredit l'existant, des coachs sont derrière, la maquette est à lui montrer). Recherche, contradicteurs et rejeu : `recherche/coach-en-seance-facettes/reprise/` (dossier du projet). Ce que la recherche dit : la force mesurée baisse d'environ 9 % à 5 semaines d'arrêt (García-Pallarés 2010, 7 kayakistes d'élite) et d'environ 12 % à 8 semaines (Häkkinen, Komi et Tesch 1981, 14 hommes habitués à la musculation), deux textes lus en entier ; les coachs lus repartent 10 à 20 % plus léger ; **aucune étude ne compare des façons de reprendre**. Les seuils, la taille de la baisse et le rythme de la remontée sont donc des CONVENTIONS, dites comme telles à l'écran.

## 1. Ce qui change

Avant : « On repart en douceur ? » ne se posait qu'après plus d'un an (Q64) ; entre 12 semaines et un an, la reprise repartait un cran dessous, 10 % au plus, puis regagnait sa charge par la progression ordinaire (quatre séances ou plus par cran). Maintenant la carte se pose après plus de quatre semaines sans séance de musculation, et « Oui » ouvre une reprise à la dose.

**La table** (`Moteur.DOSES_DE_REPRISE`, la seule source ; la dernière ligne dont l'absence dépasse le seuil s'applique) :

| Arrêt de la personne (ou absence de l'exercice, voir dessous) | Part de la charge d'avant | Pour qui | Remontée |
|---|---|---|---|
| plus de 28 jours | 90 % | qui a dit « Oui » | une marche par séance |
| plus de 42 jours | 80 % | qui a dit « Oui » | une marche par séance |
| plus de 365 jours | 80 % | tous (décision du 14/12) | la progression ordinaire, ou un cran par séance sur « Oui » (Q64, inchangé) |

- **Les lignes « sur Oui » se lisent sur l'arrêt de la PERSONNE** (corrigé le 23/12 au soir, avant la fusion). Un rejeu de vies entières a montré qu'un arrêt de 38 jours donnait la dose de six semaines à 20 exercices sur 26 : faits une fois par semaine, ils étaient absents depuis 39 à 45 jours, sans que la personne ait perdu davantage. La règle :
  - l'arrêt auquel le « Oui » répond se déduit des séances (`Moteur.arretDuOui(debuts, jour du « Oui »)` : la coupure que la carte voyait ce jour-là, `coupureDuRetour`, et la première séance d'après) ; le profil le donne à la prudence (`prudence.douces = [{ depuis, arret: { avant, retour } }]` depuis le 24/12/2026, un « Oui » par coupure, `deltas/2026-12-24-reprise-une-reponse-par-coupure.md` ; `Profil.prudenceDuProfil(profil, jour, debuts)`), rien n'est stocké ;
  - un exercice est concerné si son absence COUVRE cet arrêt et s'il revient dans les `JOURS_DU_RETOUR` (28) jours autour du « Oui » (`retourDeLExercice`) : un trou de l'exercice pendant que l'entraînement continuait n'est pas une reprise ; un exercice tout neuf n'a rien à reprendre ;
  - s'il **se pratiquait encore** quand la personne s'est arrêtée (son dernier passage date d'au plus `FACTEUR_COUPURE` = 3 fois son écart habituel avant l'arrêt, la borne de la coupure d'un exercice ; sans rythme connu, seulement s'il était dans la dernière séance), la dose se lit sur la durée de l'ARRÊT (`arretPourLExercice`) ; s'il était déjà laissé de côté (arrêt de 5 semaines, exercice plus fait depuis 4 mois), sur son absence entière ;
  - la ligne pour tous (plus d'un an) se lit toujours sur l'absence de l'exercice ;
  - sans arrêt connu (une prudence figée avant ce correctif, un appelant qui ne connaît pas les séances de la personne), l'absence de l'exercice : la lecture la plus prudente.
- **Sans « Oui »** (« Non, comme d'habitude », ou pas de réponse ; depuis le 27/12, la question se pose avant la séance, delta 2026-12-27-reprise-avant-la-seance) : rien ne change. La reprise courte et la reprise longue (un cran dessous, 10 % au plus, `repliDeReprise`) restent telles quelles, et l'exercice retrouvé après un an garde ses 80 %.
- **L'arrondi** : le cran du matériel le plus PROCHE de la part, un cran au moins sous la charge d'avant (`auCranLePlusProche`). Le cran du dessous donnait −25 à −50 % sur les petites charges (rejeu : 22 kg aux haltères devenait 16). Vaut aussi pour l'exercice retrouvé.
- **Le lest** : la part se lit sur la charge réelle (corps + lest, delta du 23/12, point 6). **Ni aide, ni élastique, ni poids du corps seul** : aucune dose.

## 2. La reprise en marches (`episodeEnMarches`)

De quatre semaines à un an, après le retour à la dose, la charge remonte d'UNE marche de la table par séance (80 %, 90 %, la charge d'avant), sans rep de plus.

- **Les séances de l'épisode ne votent pas pour la charge de travail** : elles sont marquées `{ neutre, reprise }` à l'intérieur de `consignePour` (jamais `decharge`, que le retour de semaine allégée lit). La charge d'avant reste la référence : remonter vers elle n'est pas un saut, donc ni le plafond de +10 % ni un invariant n'a de cas à part. Le compteur de stagnation rejoue par la même fonction.
- **L'épisode se déduit des séances**, rien n'est stocké : la consigne reçue par la séance de retour est rejouée (la charge d'avant, la dose et la visée viennent d'elle).
- **Une séance de l'épisode** : à la charge d'avant ou au-dessus, elle ferme et vote ; des reps sous la visée, elle ferme et vote (la charge tenue devient la charge de travail, la progression ordinaire reprend) ; reps faites et réserve notée à `RESERVE_PLANCHER` (2) ou moins, « ça force » : la marche se garde une séance, une seconde de suite ferme (`SEANCES_DU_RALENTISSEMENT`) ; reps faites sans note ou avec plus de marge : la marche suivante.
- **Niveau d'avant sous la zone** (60 kg × 4 en zone 6-8 ; corrigé le 23/12 au soir, deux fois) : la décision du 16/11 (une reprise vise le bas de la zone) tient sous une dose. La visée est le bas de la zone, et la charge ne dépasse jamais celle que l'estimation du 16/11 ramène au bas de la zone (`referenceAuBasDeZone`, la même estimation que la reprise longue sans « Oui », jamais plus lourde que la charge de travail) : l'épisode en marches remonte jusqu'à elle. **Une seule baisse** : la part de la table ne se prend ni sur cette estimation (elle garde déjà 2 reps et s'arrondit au cran du dessous : les deux marges se multipliaient, 25 kg × 7 revenait à 15 kg × 9 après cinq semaines), ni sur la charge d'avant (à plus de reps, la marge de la dose disparaît : c'est le « min » que la décision du 16/11 a écarté). Elle se prend sur la charge qui donnait le bas de la zone **au même effort qu'avant** (`estimationAuBasDeZone().memeEffort` : la réserve de la source, pas la réserve cible), la même part de force que pour un exercice dans sa zone, arrondie une fois au cran le plus proche, un cran au moins sous la charge de travail. Exemples : 60 kg × 4 en 6-8 : 56,7 kg au même effort, retour à 50 kg × 6, puis 52,5 kg × 6 (l'estimation), puis la progression ordinaire. Gros crans (pile de 5 kg, 25 kg × 7 en 9-12) : la part tombe sur l'estimation elle-même, 20 kg × 9 ; le retour est alors déjà au bas de la zone, il n'y a pas de marche, la progression ordinaire prend la suite (« La progression repart à la séance suivante. »). « Oui » ne repart jamais plus lourd que sans réponse. La marque le dit (`retrouve.bas`, `retour.bas` : la source de l'estimation). Là où l'estimation ne se fait pas (1 ou 2 reps, plus de 10, lest), la dose reste une part de la charge de travail, comme avant. Le cran le plus proche se lit en redescendant depuis la charge de travail (`auCranLePlusProche`) : vers le haut, une machine ne connaît que les charges déjà notées et sautait un cran. À savoir : après une telle reprise, la charge de travail est celle du bas de la zone (comme après une reprise longue du 16/11), plus celle d'avant ; la carte de l'accueil ne promet donc aucune charge d'arrivée (« Chaque exercice dit jusqu'où. »), le « Pourquoi » de l'exercice la dit.
- **États et marques** : `reprise_longue` avec `fondement.retrouve = { depuis, part, remontee, faite?, lue?, reserve? }` tant que la charge est sous celle d'avant (réserve affichée 2 au moins, `enRepriseLongue`) ; la dernière marche est une `reprise_courte` à la charge d'avant avec `fondement.retour = { faite, lue }`. Le fondement reste celui de la séance à la charge de travail.

## 3. Les mots

Aucune phrase ne dit un pourcentage, une durée ni l'existence de l'absence (CADRAGE §3.1 bis) : avec un lest ou un arrondi, le pourcentage dit serait faux.

- Le retour : « Reprise après une pause : je pars plus léger, 90 kg × 8, sans rep de plus. Si tes reps passent, la charge remonte à la séance suivante, jusqu'à ta charge d'avant, 100 kg. »
- Une marche : « Reprise : tes reps sont passées à 80 kg, la charge remonte, 90 kg × 8, sans rep de plus. Ta charge d'avant : 100 kg. »
- La marche gardée : « Reprise : il t'en restait 2 à 80 kg, je garde 80 kg × 8. Ta charge d'avant : 100 kg. »
- La charge d'avant : « Reprise : tes reps sont passées à 90 kg, tu reprends ta charge d'avant, 100 kg × 8, sans rep de plus. La progression repart à la séance suivante. »
- Niveau d'avant sous la zone : « Reprise après une pause : je pars plus léger, 47,5 kg × 6, au bas de ta zone. Si tes reps passent, la charge remonte à la séance suivante, jusqu'à 52,5 kg. » puis « Reprise : tes reps sont passées à 47,5 kg, la charge remonte, 52,5 kg × 6, au bas de ta zone. La progression repart à la séance suivante. » Jamais « sans rep de plus » ni « ta charge d'avant » : la visée monte et la charge n'est pas celle d'avant.
- L'exercice retrouvé (plus d'un an) : « Exercice retrouvé : je pars plus léger, 80 kg × 8. » (le « 80 % de ta charge de travail » d'avant est retiré).
- Sous chacune, « D'où ça vient » : l'étude, les coachs, et la convention (`SOURCES['reprise.dose']`).

## 4. La carte de l'accueil

- **Quand** : la coupure (`coupureDuRetour`), pas de réponse pour cette coupure (`Profil.repriseAProposer`), et **une charge que le coach dosera** (depuis le 24/12/2026 : `chargesADoser`, la consigne de chaque exercice à charge avec un « Oui » supposé, `deltas/2026-12-24-reprise-une-reponse-par-coupure.md` ; une personne qui ne fait que du poids du corps, ou qui a déjà refait ses charges, ne reçoit pas une carte qui ne lui changerait rien).
- **Les mots** viennent du moteur (`Moteur.invitationDeReprise(coupure)`), l'app n'en écrit aucun. La suite dite est celle de la table pour CETTE coupure : « Quand tes reps passent, la charge remonte à la séance suivante. Chaque exercice dit jusqu'où. » (marches ; la carte ne promet plus « jusqu'à ta charge d'avant » : sous la zone le but est la charge du bas de la zone, et c'est le « Pourquoi » de l'exercice qui le dit, là où il se calcule) ou « Elle remonte quand il te reste 2 reps ou plus sur ta dernière série, jusqu'à ce que ça ralentisse. » (plus d'un an). La carte ne promet que ce que le moteur fait.
- **La reco** : « Conseillé pour toi : Oui » (`THReco`, choix `reprise`), la même pour tous les profils (aucune source ne chiffre la baisse par niveau ni par âge), avec sa raison et « D'où ça vient ». La raison dit ce que « Oui » change pour CETTE coupure (`ctx.remontee`) : de quatre semaines à un an, partir plus léger (la force mesurée baisse un peu, les coachs lus repartent plus léger, la taille de la baisse est un repère) ; après plus d'un an, où les deux réponses partent plus léger (décision du 14/12), remonter à chaque séance tant qu'il reste de la marge, ce que fait un des coachs lus. La carte ne concerne que les exercices avec une charge : elle ne conseille rien pour une figure (aucune source ne tranche entre quatre semaines et trois mois).
- **L'ordre des cartes de l'accueil** : le fait qu'on vient de noter, puis la reprise (elle décide des charges de la séance qui vient), puis la piste du blocage, puis les équilibres. Un test le tient.
- **À l'ouverture de l'app** (corrigé le 23/12 au soir, vu en lançant l'app sur un historique inventé arrêté depuis cinq semaines) : la carte attend deux faits, les séances lues en entier et le profil du serveur lu. À l'entrée les séances arrivent d'abord ; `chargerProfil` repeint donc l'accueil (`accueilSuitLeProfil`) APRÈS avoir noté que le profil est lu (`niveauSuitLeProfil`). Repeinte avant, la carte ne se posait pas tant qu'un autre geste ne redessinait pas l'accueil. Un test joue `chargerProfil`.

## 5. Les invariants

- **I15 réécrit.** Une reprise marquée `fondement.retrouve` : sa part est une ligne de la table (`partsDeReprise`), `depuis` est la charge de travail, la ligne est sous elle. Sans marque : le repli de 10 % au plus, inchangé.
- **I15, au bas de la zone** (`retrouve.bas`) : `depuis` n'est jamais au-dessus de la charge de travail, la source est la charge de travail et le niveau de la consigne, la visée est le bas de la zone, la ligne ne dépasse pas `depuis` (elle peut la valoir, gros crans) et reste sous la charge de travail. I204 n'a plus de cas à part.
- **I167 amendé.** « La suite lit aujourd'hui » lit la séance que la consigne de la suite a LUE (`Plan.seanceLueParLaConsigne` : `retrouve.lue`, `retour.lue`, sinon `fondement.date`), la même lecture que I280. Avant, la garde sonnait à chaque séance d'une reprise en marches (ses séances ne votent pas, `fondement.date` reste celle d'avant la pause).
- **I280 amendé.** Une reprise en marches dit elle-même la séance qu'elle a lue (`retrouve.lue`, `retour.lue`) : aucune autre annonce de « séance non lue » n'est due pour elle.
- **I166 amendé.** Une reprise qui n'a pas fini de remonter garde, en décharge, sa charge (plafonnée à la dernière charge tenue) et ses reps : seules les séries baissent (section 6).
- Aucun numéro de plus.

## 6. La reprise et la semaine allégée : une seule baisse à la fois

Une coupure de quatre semaines et plus retombe souvent sur une semaine de décharge du bloc (le calendrier du bloc ne s'arrête pas). Deux règles, vérifiées sur le moteur avant et après :

- **La reprise est LA baisse de la semaine** (`repriseDejaPlusLegere`, lue par `consigneAllegee`). Une consigne de reprise déjà sous la charge de travail (la dose de la table, le repli d'une longue coupure) ou la reprise en douceur qui dure (plus d'un an, `fondement.repriseDouce`) ne reçoit de la décharge que ses séries en moins : ni les 10 % d'une barre, ni les 2 reps des autres. Avant : 100 kg d'avant la coupure, 90 kg à la reprise, 80 kg en décharge. Après : 90 kg × 8, 2 séries au lieu de 3. La dernière marche (la charge d'avant, `reprise_courte`) n'est pas une baisse : la décharge s'y applique entière. Le « Pourquoi » ajoute, quand aucune cible ne baisse : « Ta charge est déjà plus légère pour ta reprise : je ne la baisse pas une deuxième fois. »
- **Une séance de retour qui ne vote pas ne referme pas la reprise.** Une séance faite en décharge (ou « Sans coach cette fois ») ne sert jamais de référence (165) : la consigne suivante repart d'avant elle. La séance de retour est donc la première qui VOTE (`premiereQuiVote`, dans `retourDeLExercice`), et l'absence se lit avant les séances neutres qui ferment la liste (`absenceAvantLesNeutres`, dans `absenceDe`). Avant : après 8 semaines, 80 kg × 8 sur 2 séries en décharge, puis 100 kg d'un coup à la séance suivante (et après plus d'un an : 80, puis 100, 102,5…). Après : la dose à chaque séance de la décharge, puis la dose encore à la première séance normale, puis les marches (80, 90, 100) ou le cran par séance.
- Une décharge au milieu des marches : la marche se garde (les séances de décharge ne votent pas), sans baisse de plus, et la remontée reprend après.

Tests : `tests/unit/v2-reprise-et-decharge.test.js` (la consigne, le plan et son sabotage, sept suites de séances).

## 7. Ce qui n'est pas dans ce lot

- **En séance** (la question après la première série, la marche montée tout de suite) : fil « Coacher en temps réel », après cette fusion. La carte ne les promet donc pas encore.
- **Moins de séries après douze semaines** : fait, `deltas/2026-12-23-reprise-moins-de-series.md`.
- **Les figures** (le choix « Garder ma figure » ou la marche d'en dessous, deux boutons de même poids) : le lot suivant. Une figure garde aujourd'hui sa ligne « max », qui se règle sur la tenue du jour.
- Limite connue : la carte dit la remontée de la coupure de la PERSONNE ; un exercice absent depuis plus longtemps qu'elle (plus d'un an) suit sa propre ligne de la table, et son « Pourquoi » le dit.
- Limite connue (vue sur les vies simulées, 23/12) : **à la plus petite charge du matériel, la dose ne retire rien** (la barre vide à 20 kg : aucun cran dessous). L'exercice revient à la même charge, sans rep de plus. C'est le cas « barre trop lourde : un autre exercice », décidé pour le débutant seulement ; rien n'est décidé pour une reprise.
- Limite connue : une séance d'avant dont la dernière série était un essai plus lourd (20 kg × 18, puis 30 kg × 5) donne une charge de travail haute ; la dose en part, comme toute consigne.

Tests : `tests/unit/v2-reprise-en-douceur.test.js`, `tests/unit/v2-exercice-retrouve.test.js`, `tests/unit/v2-reprise-arret-de-la-personne.test.js`, `tests/unit/v2-reprise-et-decharge.test.js`.

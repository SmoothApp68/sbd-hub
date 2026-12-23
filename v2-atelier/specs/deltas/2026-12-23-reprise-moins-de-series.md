# La reprise : moins de séries à la séance où l'exercice revient

Complète : MOTEUR-PROGRESSION-V2.md (§9.9, §14.4), REGISTRE-INVARIANTS.md (I19), `deltas/2026-12-23-reprise-des-quatre-semaines.md` (§7).

**Décision** (23/12/2026, recommandation `recherche/coach-en-seance-facettes/reprise/RECO-REPRISE-FINALE.md`, validée par le coordinateur sous la délégation d'Aurélien du
23/12) : après plus de douze semaines, sur « Oui » à « On repart en douceur ? », la séance où un exercice revient compte moins de séries, en plus de la charge plus légère.
Les coachs lus repartent avec moins de volume après une longue coupure ; la part retenue est une **convention [K]**, celle de la semaine allégée, aucune étude ne la chiffre.

## 1. La règle

- **Une colonne de la table, pas un second seuil** : `Moteur.DOSES_DE_REPRISE` porte `moinsDeSeries` sur ses deux dernières lignes (plus de `SEUIL_REPRISE_LONGUE`, 84 jours,
  sur « Oui » ; plus d'un an). `doseDeReprise` la rend avec la dose. Les charges ne changent pas : la ligne « plus de 84 jours » garde la part de la ligne d'avant.
- **Sur « Oui » seulement**, y compris après plus d'un an (la baisse de charge d'un an vaut pour tous, celle des séries reste un choix).
- **Par exercice, une seule séance** : la première où il revient (`retourDeLExercice().ouvre`), lue comme la dose (l'arrêt de la personne pour un exercice qui se
  pratiquait encore, sinon l'absence de l'exercice). Le fait se dit sur la consigne : `fondement.retourEnSeries` (`Moteur.moinsDeSeriesAuRetour`, posé par `consignePour`).
- **La part est celle de la semaine allégée** (`Moteur.seriesAllegees`, `PART_ALLEGEE`), sur la même base (séries de travail de la routine, reculs compris) :

  | Séries de la routine | 1 | 2 | 3 | 4 | 5 | 6 |
  |---|---|---|---|---|---|---|
  | Séries gardées | 1 | 1 | 2 | 2 | 3 | 4 |

  Jamais moins d'une. `Moteur.consigneDuRetourEnSeries` pose `n`, `couvre` et `retourSeries: { series, routine }` ; aucune ligne haute ce jour-là.
- **Une seule réduction à la fois** : en semaine allégée ou sous « alléger », la consigne a déjà son compte de séries, la fonction ne la touche pas (jamais 60 % de 60 %) ;
  la série de plus et la série de moins de la sèche ne s'ajoutent pas ce jour-là.
- **Hors routine** (base inconnue) ou quand rien ne partirait (une série) : la consigne ne change pas.
- Tous les profils, toutes les mesures (au poids du corps aussi : c'est le volume de la séance qui baisse).

## 2. Les lignes

La mécanique de la semaine allégée, sans la refaire : `Plan.lignesARetirer` retire les lignes de travail hors couverture et les reculs en trop, jamais une série faite ;
`appliquerAllegee` les retire à la CRÉATION de la séance, jamais au rendu (« + Série » reste libre ensuite). Ses lignes portent `reprise: true`.
Trois corrections de la mécanique commune, trouvées en la relisant :
- « Alléger » accepté en séance ne retire plus que sur SON exercice (`appliquerAllegee(iExo)`) : il rejouait la coupe sur toute la séance et emportait une ligne rajoutée
  à la main ailleurs.
- Un remplaçant hérite de la routine de l'exercice remplacé le jour de la reprise aussi (`heriterRoutine`) : sinon ses lignes, déjà réduites, le seraient deux fois.
- Les lignes partent par UNE fonction de l'app (`retirerLesLignesDuCoach`).

## 3. Ce que la personne lit

- La carte de l'accueil, après plus de douze semaines : « Ta première séance compte aussi moins de séries. » (`MOTS_DE_LA_REPRISE.series`, posée par `invitationDeReprise`
  quand `coupureDuRetour().moinsDeSeries`). Ni durée, ni pourcentage, ni absence.
- Le « Pourquoi » : « Ta routine compte 4 séries pour cet exercice ; pour ta reprise, cette séance en garde 2. » (`Moteur.pourquoiSeries`, branche `reprise`).
- Le widget lit la même coupe (`Plan.lignesARetirer`).

## 4. Qui d'autre lit cette séance

- **« Le temps de tes séances »** (`Equilibres.ecourteeOuNon`) : une séance sous 75 % des séries prévues y comptait comme écourtée ; après une longue coupure la fenêtre ne
  contient que les séances du retour, et la carte « régler mes séances plus court » serait sortie à tort. Le coach note son geste avec la séance
  (`sessions.gestes`, `reprise_series`, `{ slug }`, écrit quand les lignes partent) et cette lecture écarte la séance, comme une période allégée. Aucune colonne.
- **La question de fin** (`Seance.ecartsRoutine`) ne compare pas le nombre de séries : rien. « Mettre à jour une routine » depuis une séance passée montre l'écart avant
  d'écrire, comme pour une semaine allégée.
- **« La routine apprend de tes gestes »** ne lit que des exercices absents : rien.
- **Volume par muscle, bilans, jeu, « Sur ses traces »** : des faits, sans seuil ni jugement ; une séance plus courte y pèse ce qu'elle a fait.
- **Records** : la règle des médailles ne connaît pas la reprise ; des reps de plus à un poids plus léger restent un fait vrai.

## 5. L'invariant

**I19 amendé** (aucun numéro de plus, `Plan.verifierRetourEnSeries`) : une consigne qui porte `retourSeries` porte le fait (`fondement.retourEnSeries`) et le « Oui » ; aucune
autre règle de séries sur la même consigne ; son compte est `seriesAllegees(base)`, strictement sous la base, une au moins ; ni ligne haute ni ligne de test ; après la coupe,
le nombre de séries posé est le nombre annoncé. Une consigne marquée qui garde toutes ses séries alors que la base permettait d'en retirer est une erreur.

## 6. Limites connues

- **La durée dite sur l'accueil** lit la routine écrite : elle dit la durée entière ce jour-là (fil « Apprendre le métier de coach »).
- **« J'ai peu de temps » le jour du retour** : la carte compte sur la routine entière ; la reprise retire ensuite ses lignes. La séance est plus courte que la carte ne le
  dit, jamais plus longue.
- **Les figures** (le choix « Garder ma figure » ou la marche d'en dessous) : le lot suivant.

Tests : `tests/unit/v2-reprise-moins-de-series.test.js`, `tests/unit/v2-equilibres-188-2.test.js`, `tests/unit/v2-reprise-en-douceur.test.js`, `tests/unit/v2-allegee-ajout-et-place.test.js`.

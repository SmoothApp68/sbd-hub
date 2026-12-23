# Bilans — v1 (« Ton année », la saison et le mois)

> **Les ajouts depuis le 24/12/2026 sont dans [`deltas/`](deltas/)**, un fichier par sujet : `grep -l BILANS-V1.md v2-atelier/specs/deltas/*.md`.

**Statut** : décisions d'Aurélien du 12 et du 14/10/2026, écrites ici mot pour mot (prompt 95). Maquette figée le
12/10/2026 : [`maquette-ton-annee-v11.html`](../maquettes/maquette-ton-annee-v11.html) — le contrat visuel. Les données
qu'elle montre sont celles du compte de référence en 2026 : elles servent d'exemple, pas de fixture.

## 1. Les décisions (12 et 14/10/2026)

- Un seul moteur de bilan, avec la période en paramètre (année, saison, mois) : mêmes règles, même partage, seule la fenêtre change. CE PROMPT CODE L'ANNÉE SEULEMENT. Le moteur accepte une période, mais les versions saison et mois attendent leur maquette (Claude.ai) : pas d'écran pour elles, et le bilan du mois actuel ne bouge pas.
- Les 12 écrans de l'année : tonnes de l'année + équivalence (éléphants de 6 t) ; mois par mois (le plus lourd) ; reps et séries ; profil force / mix / muscle (part des séries par zone de reps : force ≤ 5, mix 6-8, muscle ≥ 9 — *remplacé le 16/11/2026 par QUATRE bandes (≤ 5 · 6 à 8 · 9 à 12 · 13+), MOTEUR §9.51 sexies et §9.51 quinquies ; la table unique `Modele.COUPURES_DE_REPS` fait foi*) ; muscle de l'année avec les deux suivants (en séries) ; exercice de l'année avec les deux suivants (séances, reps) ; séance la plus lourde (tonnage, date, titre) ; barres de l'année (squat, couché, soulevé, militaire à la barre) 2025 → 2026, avec dans un encadré à part « Rapporté à ton poids de corps ce jour-là » (%), et le total des trois grandes avec l'écart à 2025 ; ce qui a le plus avancé (noms complets des exercices ; haltères en poids total des deux) ; le coach (paris tenus sur paris faits) ; écran du jeu branché sur la fonction du jeu (rien en base) ; plaque finale à partager, sans le coach.
- Comparaison 2026 contre 2025. Année incomplète (moins de 12 mois de données) : début contre fin de la période. Moins de 2 mois de données : les faits seulement, aucune comparaison.
- « Ce qui a le plus avancé » suit la règle « moins pratiqué » de Ton parcours (réutilise-la). Les records = nouvelles charges maximales seulement.
- % du poids de corps : poids du jour estimé entre les deux pesées qui encadrent la performance (au plus 60 j de chaque côté) ; sinon la pesée la plus proche à 45 j au plus, avec « ≈ » ; sinon pas de %.
- Jamais : l'assiduité, le nombre de séances, la santé, une comparaison à une autre personne. *(En partie remplacé le 15/10/2026 : voir ci-dessous.)*
- Partage en image de chaque écran (sur l'appareil, sans serveur).
- Annonce : un seul message dans l'app à l'ouverture, le 1er janvier (une fois par personne et par année, mémorisé sur l'appareil ET dans le profil si une colonne adaptée existe déjà ; sinon sur l'appareil seulement, et dis-le). Le bilan reste accessible depuis Progression toute l'année suivante.
- Écartés : « Ton moment », la devinette.

### Décision du 15/10/2026 (prompt 97) — les heures et les jours à la salle

« Les bilans montrent le nombre d'heures et de jours à la salle de la période, comme un fait, jamais comparés à une autre période (aucun écart, aucune flèche) : une période moins assidue ne se lit jamais comme un échec. Un écran à eux, juste après les tonnes, avec une équivalence (« ≈ 11 jours entiers sous la barre »). Les jours = jours distincts avec une séance terminée (heure de Paris) ; les heures = somme des durées des séances terminées qui ont une fin, une séance de plus de 5 h n'étant pas comptée dans les heures. Le nombre de séances lui-même n'est toujours pas affiché. »

Repère réel : le compte de référence en 2026 au 15/10, de l'ordre de 180 jours et 260 heures.

*Complétée le 16/10/2026 (audit du 16/10, prompt 119)* : **seules les séances de musculation comptent**, en heures
comme en jours. Une séance de musculation porte au moins une série de travail d'un exercice qui porte du volume
(au moins un muscle principal au catalogue, la règle de `compteSeriesTravail` ; un exercice inconnu du catalogue
compte) — `THSemaine.estSeanceDeMusculation`. Une randonnée, un vélo, une natation ou un tapis seul ne comptent ni en
heures ni en jours ; une séance de gainage en est une ; une séance mixte (« Rando avec un ami + Pull », CADRAGE §2 ter)
compte en entier ; une séance sans aucune série en cache ne compte pas (on ne dit pas ce qu'on ne sait pas). Le repère
ci-dessus contient des sorties : il baisse.

### Décisions du 14-15/10/2026 (prompt 98) — la saison et le mois

Maquette validée par Aurélien le 15/10/2026 : [`maquette-saison-mois-v1.html`](../maquettes/maquette-saison-mois-v1.html),
à laquelle le prompt 98 ajoute l'écran « À la salle » juste après les tonnes (décision du 15/10).

- Un seul moteur pour l'année, la saison et le mois : mêmes règles, même partage ; seule la fenêtre change.
- Saison et mois : ~6 écrans (+ « À la salle ») : tonnes et équivalence, à la salle, semaine par semaine (la plus lourde), exercice ou muscle phare avec les deux suivants, records (nouvelles charges max), ce qui a le plus avancé, le coach (paris tenus), la plaque à partager. Comparaison à la saison ou au mois précédent (tonnes seulement, comme l'année ; jamais les heures ni les jours). Moins de 3 semaines de données dans la période : les faits seulement, sans comparaison.
- Saisons météorologiques : hiver déc.→févr., printemps mars→mai, été juin→août, automne sept.→nov. Hiver = « Winter Arc » pour tout le monde. Les autres suivent la phase du profil au début de la saison : prise de masse → Spring Bulk / Summer Bulk / Bulk Season ; sèche → Summer Prep / Summer Shred / Fall Cut ; maintien ou recomposition (et sans phase) → Spring Arc / Summer Arc / Fall Arc. Vérifie le nom réel des phases dans le code.
- La story du mois REMPLACE le bilan du mois actuel de Progression : elle en reprend tout le contenu (les records du mois, les paris du coach — le détail des paris au toucher). Rien ne doit se perdre : liste ce que l'ancien bilan montrait et où chaque élément se retrouve.
- Annonce : un seul message dans l'app à l'ouverture, le premier jour de la saison suivante (1er déc., 1er mars, 1er juin, 1er sept.) ou le 1er du mois (mémorisé sur l'appareil, comme l'année). La saison et le mois passés restent accessibles depuis Progression.
- Jamais : le nombre de séances, une comparaison des heures ou des jours, la santé, une comparaison à une autre personne. Pas de partage du coach sur la plaque.
- Accès de développement : `?bilan=2026-10` (mois) et `?bilan=2026-automne` (saison), hors production, comme `?bilan=2026`.

Les noms réels des phases (vérifiés dans `v2/js/profil.js`, contrainte `profiles_phase_valeurs`) : `prise_de_masse`,
`seche`, `maintien` ; vide = `maintien`.

### Décision du 16/10/2026 (prompt 104) — l'annonce mémorisée dans le profil

« L'annonce d'un bilan est mémorisée dans le profil ; elle ne revient pas sur un autre appareil. »

- Colonne `profiles.bilans_annonces` (`text[] NOT NULL DEFAULT '{}'`, au plus 200 — migration `v2_086`) : la liste des
  périodes déjà annoncées, par leur clé (`'2026'`, `'2026-ete'`, `'2026-09'`). Elle remplace « sur l'appareil seulement »
  dans les décisions ci-dessus (l'année et la saison et le mois).
- Une période est annoncée si elle n'est **ni** dans la colonne **ni** dans la mémoire de l'appareil. À l'affichage de
  l'annonce, elle s'ajoute aux deux : au profil par son chemin d'écriture (la liste blanche `CHAMPS_ECRITS`, l'envoi
  rejoué au retour du réseau), à l'appareil pour le hors-ligne. Les périodes notées vues avec elle (le même jour, un
  seul message) s'y ajoutent aussi. La liste ne garde que les 200 dernières périodes.
- L'annonce attend la lecture du profil (au plus 5 s) : décider sur le seul cache la reposerait sur un appareil neuf.
- Un profil jamais lu (appareil neuf, hors réseau) ne se crée pas d'une annonce : l'appareil retient seul.
- **La colonne est facultative** pour l'app (`COLONNES_FACULTATIVES`, `v2/js/donnees.js`) : tant que `v2_086` n'est pas
  lancée, la base la refuse (`42703` à la lecture, `PGRST204` à l'écriture) ; elle quitte alors la lecture et
  l'écriture pour la session, et le profil se lit et s'écrit sans elle — le défaut de #418 (une colonne nommée avant
  sa migration : plus de profil) ne se reproduit pas. L'appareil retient seul en attendant.

### Décisions du 16/10/2026 (audit du 16/10, prompt 119) — les mesures en durée et en distance

Aurélien, 16/10/2026 : « Pour l'exercice du mois, le tapis ne devrait pas apparaître » ; « Pour les exercices
calculés en temps, il ne faut pas mettre les reps ».

- **L'exercice du mois, de la saison, de l'année** (et les deux suivants) : seulement les exercices mesurés en reps
  (`mesure` ∈ {`charge_reps`, `reps`}, `THModele.seMesureEnReps`), avec au moins une rep dans la période — jamais le
  tapis, une randonnée ou une planche. **Classés par le chiffre affiché** : la saison et le mois montrent les reps, ils
  se classent par les reps (puis les séances) ; l'année montre les séances puis les reps, elle se classe ainsi.
- « rep » s'accorde par une seule fonction (`THModele.repsTexte`) : « 0 rep », « 1 rep », « 2 reps ».
- **À la salle** : seulement les séances de musculation (décision du 15/10 complétée, ci-dessus).
- **Une période de seules sorties est vide** : `vide`, et les semaines ou les mois de données de la comparaison, se
  lisent sur les séries de musculation (`THSemaine.estSerieDeMusculation`) — un mois de randonnées n'a pas de story
  (« 0 t soulevées ») et ne s'annonce pas ; trois semaines de sorties n'ouvrent pas de comparaison.
- **Le bloc du mois écoulé** (Progression) : sans tonnes, il dit ses séries de travail (« 24 séries de travail », un
  mois au poids du corps), et « Aucune série de travail » (un fait, vrai d'un mois fini comme d'un mois en cours) seulement quand il n'en a aucune.

## 2. Où cela vit (implémentation des prompts 95, 97 et 98)

| Quoi | Où |
|---|---|
| Le moteur, pur, la période en paramètre | `v2/js/bilans.js` — `bilanDeLaPeriode`, `periodeDeLAnnee`, `periodeDuMois` (prête, sans écran), `comparaisonDe` |
| Le poids du jour d'une perf (246) | `v2/js/poids.js` — `Poids.poidsAutourDe(pesees, jour)` (ex-`poidsDuJour`, même code, même contrat `{ poids, approx }`) : **la SEULE interpolation**, pour le bilan (un bilan regarde en arrière) ; le TONNAGE d'une séance lit la pesée la plus proche (`Poids.poidsDeLaSeance`, `deltas/2026-12-23-pesee-la-plus-proche.md`), tout autre lecteur `Poids.poidsALaDate` |
| L'entrée, le bilan mémorisé, les faits du jeu bornés | `v2/js/faits.js` — `entreeDuBilan`, `bilanDePeriode`, `faitsDuJeuDeLaPeriode` |
| Les heures et les jours à la salle (97), pour toute période | `v2/js/faits.js` — `tempsALaSalle`, passé dans l'entrée (`salle`) ; le moteur le rend (`bilan.salle`) |
| L'écran (mots, défilement, pause, `ajuste()`, partage en image, annonce) | `v2/js/annee.js` |
| Le bloc de Progression, l'annonce, l'accès de développement | `v2/js/app.js` (« 95 — TON ANNÉE ») |
| La saison et le mois (98) : les périodes, les saisons, leur nom, la comparaison à 3 semaines, semaine par semaine, les nouvelles charges max | `v2/js/bilans.js` — `periodeDeLaSaison`, `periodeDuMois`, `saisonDuJour`, `nomDeSaison`, `comparaisonDe`, `bilan.semaines`, `bilan.records`, `bilan.tonnes.avant/ecart` |
| La phase au début de la saison | `v2/js/profil.js` — `phaseAuJour` |
| Les écrans de la saison et du mois | `v2/js/annee.js` — `ecransDePeriode`, `titreDe` (le même lecteur que l'année) |
| La story du mois à la place de l'ancien bilan, le bloc de la saison, les annonces, `?bilan=AAAA-MM` et `?bilan=AAAA-saison` | `v2/js/app.js` (« 98 — LA SAISON ET LE MOIS » : `ouvrirBilan`, `rendreMois`, `saisonDuSommaire`, `annoncerUnBilan`) |
| Les bilans annoncés (104) : la liste, ses 200 dernières, la colonne facultative | `v2/js/profil.js` — `bilansAnnonces`, `ajouterBilansAnnonces`, `CHAMPS_ECRITS` ; `v2/js/donnees.js` — `COLONNES_FACULTATIVES` ; `v2/js/app.js` — `annonceDejaVue`, `noterAnnonces`, `apresSynchroAnnee` |

Ce qui est réutilisé, jamais recopié : `Modele.estTravail`, `Bilan.volumeKg`, `Semaine.compteSeriesTravail`,
`Semaine.volumeParMuscle`, `Bilan.compterParis`, `Bilan.comparaison`, et de « Ton parcours » la règle « moins
pratiqué » (`Parcours.pratique`) et la comparaison à reps égales (`Parcours.aRepsEgales`), extraites du parcours sans
en changer le calcul. faits.js n'avait pas de notion de « zone de reps » force / mix / muscle (ses zones sont des
zones de MUSCLES ; celles du moteur, `lourd` 3-5 / `mix` 6-8 / …, rangent autrement le 8) : le profil de reps lit la table unique `Modele.bandeDeReps`
(MOTEUR §9.51 sexies) : quatre bandes, aucune borne dans `bilans.js`.

## 3. Les choix tranchés en route (prompt 95), à valider

1. **« Mois de données »** : les mois civils qui ont au moins une série de travail, de la première séance à la fin de
   la période. 12 ou plus, et l'année d'avant a des séries : contre elle. Sinon, avec au moins 2 mois de données dans
   l'année : « début contre fin » — la moitié des jours entre la première et la dernière série de l'année
   (« en début d'année »). Sinon : aucune comparaison.
2. **Ce qui a le plus avancé** : un exercice se compare s'il n'est ni « moins pratiqué », ni « nouveau », ni « peu »
   (5 séances de chaque côté) et a au moins deux nombres de reps en commun (la règle 4 du parcours). Il progresse sur
   ↑ ou ↗. Le plus avancé : le plus grand rapport charge d'après / charge d'avant à un même nombre de reps. La plaque
   dit « exercices qui progressent : k / n » sur ces comparés. Haltère (`equipement = 'haltere'`) : × 2 à l'affichage.
3. **La barre la plus lourde** : la charge la plus lourde d'une série de travail d'au moins 1 rep (celle de la table
   des records, `recordsDeLExercice(...).lourde`, vérifié par un test) ; « la plus lourde de ta vie » si elle dépasse
   tout ce qui précède l'année (et qu'il y a un avant).
4. **Le tonnage** ne double pas les haltères (comme le bilan du mois, `Bilan.volumeKg`) ; seul « ce qui a le plus
   avancé » les montre en total des deux.
5. **Le profil** (révisé le 16/11/2026, MOTEUR §9.51 sexies) : quatre bandes (5 reps ou moins · 6 à 8 · 9 à 12 · 13 et plus). Titre :
   « Surtout {mot}, {fourchette}. » (la bande la plus fournie, seule en tête), ou « À égalité : … » quand deux bandes ou plus sont ex æquo.
   Jamais « plutôt », jamais « léger ».
6. **L'écran du jeu** : le niveau à la fin de l'année (`Jeu.etatDuJeu` sur le corpus borné), le niveau du début et
   les succès gagnés dans l'année ; aucun nombre de semaines (assiduité). Jeu éteint : pas d'écran.
7. **L'ouverture** (« 2026 — Ton année sous la barre. », la phrase suit le but : `deltas/2026-12-23-phrase-du-but-dans-le-bilan.md`) précède les douze écrans, comme dans la maquette.
8. **Le coach** : paris vérifiés de l'année ; « depuis le … » quand le premier est venu en cours d'année ; aucun pari
   vérifié : pas d'écran.
9. **L'annonce** : en janvier, à la première ouverture, une fois par personne et par année — **sur l'appareil
   seulement** (`localStorage`) : aucune colonne de `profiles` ne s'y prête. À partir de l'année 2026 (la première).
   *(Remplacé le 16/10/2026, prompt 104 : mémorisée dans le profil et sur l'appareil — voir §1.)*
10. **Le bloc de Progression** : « Ton année {N−1} » toute l'année N (N−1 ≥ 2026) ; hors production, celui de l'année
    en cours quand l'écoulée n'en a pas.
11. **L'accès de développement** : `?bilan=AAAA`, là où la garde du coach est active (localhost, aperçus
    `*.pages.dev`, ou `?garde=1`) — comme `?rejouer=`.
12. **Le partage** : l'écran redessiné sur un canevas (1080 × 1920, Archivo), la feuille de partage de l'appareil
    (`navigator.share` avec un fichier), sinon un téléchargement. Aucun serveur.
13. **« Voir le détail par muscle »** ouvre « Ton parcours ».

## 4. Les choix tranchés en route (prompt 97), à valider

1. **Séance terminée** : toute séance qui n'est pas `en_cours` (la règle de `entreeDuBilan`). Son jour : le jour civil
   de son début, à l'heure de l'appareil (Paris).
2. **Les heures** : seule une séance avec une fin postérieure à son début compte ; exactement 5 h compte, au-delà non
   (son jour compte quand même). Le chiffre est arrondi à l'heure.
3. **L'équivalence** : « ≈ N jours entiers sous la barre » (la fin suit le but, comme l'ouverture) (jours de 24 h, arrondis) dès 36 h ; en dessous, pas
   d'équivalence. Aucune séance avec une fin : l'écran montre les jours seuls.
4. **L'écran** (`salle`) : « À la salle », le chiffre des heures, « sur N jours. » puis l'équivalence. Il ne figure
   pas sur la plaque finale (elle garde ses six cases).
5. **La période** : du premier jour de la période à aujourd'hui (ou à sa fin) ; le même calcul sert l'année, la saison
   et le mois.

## 5. Les choix tranchés en route (prompt 98), à valider

1. **Les écrans.** Saison : tonnes (avec le nom de la saison en titre et la plage des mois) · à la salle · semaine par
   semaine · l'exercice de la saison (ses reps) et les deux suivants · nouvelles charges max · ce qui a le plus avancé ·
   le coach · la plaque. Mois : tonnes · à la salle · semaine par semaine · le muscle du mois et les deux suivants ·
   l'exercice du mois et les deux suivants · les records du mois · ce qui a le plus avancé · le coach · la plaque. Le
   mois porte les deux phares (muscle ET exercice) parce que l'ancien bilan montrait les deux. Pas d'écran
   d'ouverture (la maquette commence par les tonnes). Un écran sans donnée ne paraît pas.
2. **La comparaison** : contre la saison ou le mois d'avant, si la période a au moins 3 semaines de données (semaines du
   lundi avec au moins une série de travail) ET la période d'avant au moins une série ; sinon aucune. Jamais « début
   contre fin » pour une saison ou un mois. Elle ne s'affiche que sur les tonnes (« +38 t sur l'été », « −1 t sur
   septembre », « Comme en septembre. ») ; « ce qui a le plus avancé » compare aussi à la période d'avant (c'est sa
   nature), il ne paraît qu'avec une comparaison. Les barres de l'année (« 2025 → 2026 ») ne sont pas un écran de la
   saison ni du mois.
3. **Le nom de la saison** suit la phase au début de la saison : le profil ne garde que la phase en cours et son début
   (`phase_depuis`). Une phase commencée après le début de la saison : la phase d'avant n'est écrite nulle part, on dit
   le défaut (« Arc »). L'hiver 2026 s'appelle « Winter Arc 2026 » (décembre 2026 → février 2027).
4. **Les records** : la saison dit ses nouvelles charges max (la charge la plus lourde de la période, série de travail
   d'au moins 1 rep, au-dessus de tout ce qui précède ; sans avant, pas de record ; haltères « 2 × »). Le mois dit
   TOUS ses records (`faits.recordsDuMois`, ceux de l'ancien bilan et de la maquette : « 2 × 50 kg × 6 »), les trois
   premiers puis « Et N autres », et « Tous les records du mois » ouvre la liste (chaque record mène à sa séance).
5. **Le coach** : « N / M paris tenus » ; « Le détail des paris » déplie au toucher les paris vérifiés, les tenus et la
   phrase de l'ancien bilan (`Bilan.phraseParis`) — l'écran ne défile plus tant que le détail est ouvert.
   *Précisé le 16/10/2026 (audit du 16/10, 04 #7, #14)* : la phrase dit les chiffres de l'écran, tels quels (« Sur 41
   paris vérifiés, le coach en a tenu 38. », jamais « Sur 10… » sous « 41 · 38 ») ; les paris du mois ont un seul fil,
   ceux de la période — le bloc de Progression les lit aussi.
   *Retiré le 29/11/2026 (« Les paris en coulisse », MOTEUR §9.55)* : l'écran « Le coach » (chiffre, jauge, « Le détail des paris ») n'existe plus dans le mois, la saison ni l'année ; le bloc de Progression n'en dit plus rien. Un seul compte, depuis le début : Profil › À propos › À propos de ton coach.
6. **La semaine** : du lundi au dimanche ; seules les séances de la période comptent (la première et la dernière
   semaine peuvent être partielles). « La plus lourde : semaine du 12 oct., 52 t. » (**14/11/2026, mots PR 6** : une semaine à cheval sur deux périodes ne compte que les jours de la période et se dit par eux seuls — « La plus lourde : du 28 au 30 sept., 19,8 t » —, jamais « semaine du … » ni « comptés »)
7. **L'annonce** : du 1er au 7 du mois (le seul premier jour manquerait qui n'ouvre pas l'app ce jour-là), une fois par
   personne et par période, sur l'appareil (`localStorage`) — *dans le profil aussi depuis le 16/10/2026 (104, §1)*. Le même jour, un seul message : l'année (en janvier),
   sinon la saison (1er déc., mars, juin, sept.), sinon le mois ; les autres sont notés vus et restent dans
   Progression. Une période vide n'est pas annoncée.
8. **Progression** : le bloc du mois écoulé garde son titre (« Septembre ») et dit ses tonnes, ses records et ses paris
   — plus son nombre de séances ; il ouvre la story. Le bloc de la saison (« Summer Arc 2026 ») : la saison écoulée,
   toute la saison suivante ; hors production, la saison en cours si l'écoulée est vide. `/progression/mois/AAAA-MM`
   ouvre la story du mois par-dessus Progression (tous les mois restent ouvrables par l'adresse) ; la fermer rend
   `/progression`.
9. **L'exercice phare** ouvre sa page (« Voir l'exercice », et chaque nom des deux suivants) ; le retour rend la story
   du même mois.
10. **La plaque** : le titre (« Fall Arc 2026 », « Octobre 2026 »), le nom, les tonnes, les records (nombre et noms
    courts, sans doublon), le plus gros progrès, l'exercice de la saison ou le muscle du mois. Jamais le coach.
    « Partager ma saison » / « Partager mon mois ». L'image partagée porte le titre de la période.

### Ce que l'ancien bilan du mois montrait, et où c'est maintenant

| L'ancien bilan du mois | La story du mois |
|---|---|
| Le nombre de séances | **Retiré** — décision du 14/10 : « Jamais : le nombre de séances » |
| Les séries de travail du mois | Écran « Ton muscle du mois » : « Sur N séries de travail en septembre. » (« ce mois-ci » seulement si le mois contient aujourd'hui — mots PR 6) |
| Le volume soulevé | Écran des tonnes (et l'équivalence) |
| Le nombre de records | Écran « Tes records d'… » et la plaque |
| Le temps d'entraînement | Écran « À la salle » (heures et jours, jamais comparés) |
| Les séries, mois par mois (trois mois) | Remplacé par « Semaine par semaine » (en tonnes) — **une comparaison de séries entre mois disparaît** (tonnes seulement) |
| Le calendrier des jours faits | Remplacé par le nombre de jours de « À la salle » — le calendrier lui-même disparaît |
| Les records (trois, puis « et N autres », puis tous) | Écran « Tes records d'… » : les trois, « Et N autres », « Tous les records du mois » (la même liste, chacun mène à sa séance) |
| Les séries par muscle, à côté du mois d'avant | Le muscle du mois et les deux suivants, en séries — **le chiffre du mois d'avant disparaît** (tonnes seulement), et les muscles au-delà du troisième (la page « Ton parcours » les détaille, « Voir le détail par muscle ») |
| Les exercices les plus faits (cinq, chacun ouvre sa page) | L'exercice du mois et les deux suivants (en reps), chacun ouvre sa page — trois au lieu de cinq |
| Les paris du coach : vérifiés, tenus, la phrase | Écran « Le coach » : « N / M », et au toucher les vérifiés, les tenus et la phrase |
| ‹ › mois précédent, mois suivant | L'adresse `/progression/mois/AAAA-MM` ouvre n'importe quel mois ; Progression porte le mois écoulé ; la liste des records garde ‹ › |


### Delta du 14/11/2026 (mots PR 6, « les périodes disent vrai ») — une story nomme sa période

MAQUETTE-PR6 (validée par Aurélien). « Ton année » s'ouvre l'année suivante durant, la saison la saison d'après, le mois le mois d'après : un
mot déictique est donc FAUX tant qu'on ne sait pas si la période contient aujourd'hui. **`Modele.libelleDePeriode`** (le seul endroit qui écrit
« ce mois-ci », « cette semaine », « cet été », « cette année ») répond par `THPeriode.contient(période, J)` ; `vue.aujourdhui` porte J.
- Mois : « en septembre » (« en septembre 2025 » si l'année n'est pas celle de J), « ce mois-ci » seulement s'il contient J. Saison : « en été » /
  « cet été » ; l'hiver à cheval sur deux années se lit pareil. Année : « en 2025 » / « cette année ». Les vides : « Aucune série de travail en
  septembre. », « … en été. », « … en 2025. » ; les succès : « N succès gagnés en 2025 ».
- L'écart de tonnes se dit contre quoi : « +31 t par rapport à août » (`versus.par` ; plus de « +31 t sur août »).
- Records d'un mois navigué : « Aucun record en septembre. » ; la vue Volume vide : « Aucune séance cette semaine. » seulement si la semaine affichée contient
  aujourd'hui, sinon « Aucune séance du 6 au 12 juil. » (`Modele.phraseDeSemaineVide`, les trois endroits : relevé par zones, journal par jours, bloc du sommaire).
- Exception écrite : le bloc « Septembre » du sommaire (le mois écoulé, toujours celui d'avant J) garde le nom nu.
- Hors périmètre, noté : le classement « la plus lourde » n'écarte pas la semaine tronquée (question de règle) ; le jour civil est celui de l'appareil
  (R-FUSEAU : une séance passée change de mois si l'appareil change de fuseau ; le serveur de la guilde coupe en Paris, le reste en UTC).

### Delta du 11/12/2026 — les médailles par niveau (MOTEUR §9.23)

Le bilan du mois (« Tes records d'… », « Tous les records du mois ») dit le **total** de médailles puis **les trois niveaux en une rangée** (or, argent, bronze) ; un toucher ouvre
la liste du niveau (exercice, date, chacun mène à sa séance), le **bronze est replié**. Une seule source : `faits.recordsDuMois` → `faits.medaillesParNiveau` (rien n'est recompté
dans `annee.js` ni `rendu.js`). La carte de la story dit « N médailles : a or, b argent, c bronze » et ses trois lignes prennent l'or d'abord, une par exercice. Le récap de fin de séance range ses
médailles par niveau, un disque or/argent/bronze devant chacune. Le bilan de la saison (« Nouvelles charges max ») ne change pas.

> **Delta du 23/12/2026 (revue des écrans).** Une pastille dit son état : ouverte (fond plein, contour clair), fermée, ou **éteinte à zéro** (`disabled`, `aria-expanded=false`) : un niveau sans
> médaille ne s'ouvre pas, puisqu'il n'a rien à montrer.

### Delta du 11/12/2026 (règle finale) — les ors de la période

La saison et l'année disent « **N ors gagnés, M encore en titre au 31 décembre.** » (un écran « Tes ors ») : N = les médailles OR des séances de la période, M = les exercices dont la
charge la plus lourde à la fin de la période a été posée dans la période. Une seule source : `faits.orsDeLaPeriode` (`annee.js` ne recompte rien) ; calculé à l'affichage, jamais écrit ;
la période en cours dit son dernier jour compté. Le mois garde la rangée or / argent / bronze. L'ancien or détrôné se dit sur la fiche de l'exercice (« Ancien or : 165 kg, détrôné par 170 kg le 12 oct. »).

### Delta du 11/12/2026 (« Ton année » en 3D, BILANS-V2 §8 et §9) — la séquence servie

« Ton année » s'ouvre en **séquence 3D** (`vue.trois_d`, période de type année seulement ; mois et saison gardent le lecteur 2D) : ouverture « 2026 » (3,2 s), tonnes, muscle, avance, médailles, charge, plaque.
- **Où ça vit.** `annee.js` (`ecrans3D`, `sequence3D`) assemble, pour chaque écran, `ecran.donnees` : TOUT est fait avant (faits, `Modele`), aucun chiffre ne se calcule dans un écran. Un écran sans assez de donnée n'apparaît pas ; moins de 3 écrans de contenu : la plaque seule. Hors WebGL, ou si `bilan3d.js` ne charge pas en 8 s : le lecteur 2D d'avant (repli, jamais retiré).
- **Documents.** `bilan3d.js` (`THBilan3D`) construit chaque écran par `iframe.srcdoc` (même origine, CSP héritée : scripts et feuilles EXTERNES, aucun `style=` ni script en ligne). Scripts `bilan-<écran>.js`, socle `bilan-socle.js`, kit `bilan-rendu.js`, feuilles `/bilan/<écran>.css`, objets `/bilan/<objet>.glb` (chargés à la demande, `fetch` en GET). Protocole postMessage : l'hôte envoie `donnees`, `jouer`, `arret`, `pause`, `reprendre` ; l'écran répond `pret`, `t`, `fin`, `photo`. Trois documents vivants au plus (`liberer`).
- **Service worker non touché** : aucun ajout à `SHELL`. Conséquence : hors ligne à la toute première ouverture, la séquence 3D n'est pas là et le lecteur 2D prend le relais ; elle se met en cache à la demande (`servirRessource`). three r160 vit à côté de r128 (que `mouvement.js` garde).
- **CSP** : `img-src … blob:` et `connect-src … blob:` (le GLTFLoader décode ses textures par `fetch(blob:)`). Poids ajouté : 8 GLB 7,1 Mo, three r160 ~656 Ko, GLTFLoader ~96 Ko, tous à la demande.
- **Médailles** : AUCUN second calcul. `faits.medaillesDeLAnnee` ne fait que CHOISIR les trois du premier plan (une par niveau, le plus gros écart, un exercice une seule fois) parmi les entrées de `faits.medaillesParNiveau` ; les ors viennent de `faits.orsDeLaPeriode`. Légende : « or · la charge la plus lourde que tu aies faite sur l'exercice / argent · un poids jamais soulevé, ou 3 reps de plus d'un coup / bronze · 1 ou 2 reps de plus à un poids déjà fait ». Voix : un fait, jamais un « bravo ».
- **Matériel sans scène** (Smith, kettlebell, assisté ; haltères hors rack à pas régulier) : l'écran se lit sans scène, le texte seul.
- **Photo par écran (§9)** : `Annee.partager(e, an, cle, fond)` compose 1080 × 1920 : fond = dernier plan 3D de l'écran (`photo`, recadrage « cover »), texte dessiné dans le canvas ; fichier `trainhub-annee-2026-<écran>.png`. Sans fond (pas de WebGL) : l'image 2D d'avant.
- **Non vérifié** : le rendu sur vrai GPU et téléphone (essais en SwiftShader seulement) ; les scènes de tonnes autres que l'avion (piste) ne sont pas celles de la maquette validée ; l'orientation des 7 autres GLB ; le texte de la photo recouvre le haut de la scène du muscle.
- Tests : `tests/unit/v2-bilan-annee-3d.test.js`, `v2-bilan-annee-medailles.test.js`, `v2-publication.test.js`.
- Mutations (à la main, fichier restauré, témoin vert) : ordre argent · or · bronze retiré (`annee.js`), contrôle du pas régulier des haltères retiré (`annee.js`), exclusion de l'exercice de `charge` retirée (`faits.js`) : trois mutations tuées par `v2-bilan-annee-3d` et `v2-bilan-annee-medailles`.

## Delta du 23/12/2026 — le cardio dans les bilans (T03 Q56 B)

`Bilans.bilanDeLaPeriode(...).cardio` : les minutes de cardio de la période (séries de travail d'un exercice de nature `cardio`, `Semaine.secondesDeCardio`, la même définition que « Ta semaine » de Forme), `null` sans cardio. Un fait, sans comparaison ni objectif. Affiché dans la plaque du mois (case « Cardio ») et, dans l'année, à la fin de l'écran des muscles (« Et 20 h 40 de cardio. », une ligne « Cardio » dans le lecteur 2D). La plaque gravée en 3D ne change pas (grille fixe de cinq lignes). Limite : un mois fait seulement de cardio reste un bilan vide.

### Delta du 23/12/2026 — le vrai chiffre, à l'écran et au partage (relecture BIL-1 à BIL-12)

- **La fin d'une scène.** À la dernière image, le chiffre est celui du bilan, dans toutes les variantes (barre, machine, haltères, lest, poids du corps).
  La durée d'une scène est la fin de ses gestes plus une tenue ; beaucoup de gestes resserrent la cadence, jamais la vérité du chiffre. Une charge que les
  disques de la salle ne composent pas montre la barre la plus proche et écrit la vraie charge. Une scène en panne laisse son texte final.
- **Le fait de tête** (`bilan.tete`) : les reps enchaînées pour qui fait plus de reps sans charge que chargées, le tonnage sinon ; un tonnage qui s'écrirait
  « 0 t » laisse la place aux reps ; sans rien, aucun fait. Le mois, l'année 2D, l'année 3D et leurs plaques lisent ce champ. Les séries au poids du corps
  non comptées faute de poids connu se disent sous le tonnage, comme un fait.
- **La référence** se dit « Avant 2026 : 120 kg » (tout l'historique), « En 2025 : … » seulement pour une machine dont la fenêtre de 12 mois cache mieux.
- **Les médailles** : la légende ne dit que les niveaux gagnés ; l'or sans charge se dit « ton meilleur résultat sur l'exercice » et compte dans « encore en
  titre » ; « 0 encore en titre » ne se dit jamais.
- **Le partage.** Une feuille de partage ne s'ouvre que dans un toucher : la vidéo, enregistrée pendant plusieurs secondes, attend le toucher suivant
  (« Vidéo prête : envoyer »). Une annulation n'est qu'un `AbortError` ; un autre refus garde le fichier, et un second refus le télécharge. Fermer ou changer
  d'écran pendant l'enregistrement l'abandonne.
- **Les mesures du corps** : quand la hauteur manque (14 mesures à 320 px), la valeur et l'écart tiennent sur une ligne, sans le mois ; jamais deux étiquettes
  l'une sur l'autre.

## Delta du 23/12/2026 (2) — toucher, plaque du mois, annonce, mots de la charge

Revue des écrans du 23/12/2026 (F17, F18, M55, M56).

- **Un bouton agit sur « click »** (F18), dans les deux lecteurs. Agir au relâchement du doigt retirait le bilan avant le clic, qui pressait la page
  dessous. Dans le lecteur 2D, passer d'un écran à l'autre suit la même règle ; `pointerdown` et `pointerup` ne servent qu'à la pause.
- **La plaque du mois tient dans l'écran** (F17) : ses deux boutons sont toujours visibles. Le bonhomme rétrécit d'abord, puis les marges ; sans la
  place de le dessiner il s'efface (« Voir le détail par muscle » le montre) ; sur un écran très court, la carte défile, jamais les boutons.
  `tenir` (`annee.js`) mesure le contenu : une case de plus (le cardio) compte comme un écran plus court.
- **L'annonce se pose au-dessus des onglets** (M55), par `--h-onglets` et `--h-repos`, jamais une hauteur écrite à la main.
- **La charge la plus lourde est celle d'UN exercice** (M56) : l'exercice est le titre, « ta charge la plus lourde » (ou « ton meilleur enchaînement »)
  est dessous. Une fonction, `motsDeLaCharge` (`annee.js`), pour l'écran du mois, l'écran 2D et 3D de l'année et les plaques. « Charge la plus lourde »
  et « Barre la plus lourde », sans exercice en titre, n'existent plus : une presse plus lourde pouvait être écrite juste dessous.

Test : `node tests/banc/bilan-annee.js` (toucher réel, six tailles d'écran).

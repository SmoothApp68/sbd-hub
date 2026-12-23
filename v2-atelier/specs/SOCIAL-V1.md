# SOCIAL-V1 — le social, étage 1 : abonnements, fil, profil avec calendrier

> **Les ajouts depuis le 24/12/2026 sont dans [`deltas/`](deltas/)**, un fichier par sujet : `grep -l SOCIAL-V1.md v2-atelier/specs/deltas/*.md`.

> Décisions d'Aurélien du 12/10/2026 (prompt 87), complétées le 13/10/2026 (visibilité des séances, niveau publié,
> jeu éteint). Texte de Claude.ai, repris tel quel. Maquette : `v2-atelier/maquettes/maquette-social-etage1-v2.html`.
> Base : migration `v2_078_social_abonnements` (écrite par Claude.ai, lancée par Aurélien).

## 1. Les trois cercles

Abonnements façon Instagram, trois cercles :

| Cercle | Voit |
|---|---|
| Inconnu | pseudo, blason, niveau du jeu |
| Abonné accepté (un sens) | fil : titre, date, records (médailles), tonnage ; réagir ; calendrier du profil (jours, résumé au toucher) |
| Mutuel | + détail des séances (exercices, séries, charges) ; bouton « Inviter dans un groupe » (grisé sinon, avec « Abonnez-vous l'un à l'autre pour l'inviter » — l'invitation elle-même est l'étage 3, le bouton seulement ici, inactif même en mutuel avec « Bientôt ») — **retiré le 16/10/2026 (audit du 16/10, 05 #10)** : l'étage 3 est livré ailleurs (le groupe se lance depuis la séance, §7.1 ; la guilde invite depuis ses Membres, §6.2), le bouton restait figé à « Bientôt » et disait sur mon propre profil de m'abonner à moi-même |
| Jamais | poids de corps, santé, notes, RPE, ressenti, douleur |

**La bio — décidée par Aurélien le 22/10/2026** (audit du 16/10, 03 #15 ; maquette `maquette-bio-profil-social-v1.html`).
Elle se lit sur le profil social, **sous l'état** (« Abonné », « Compte privé », « C'est toi »), avant les boutons, en
entier (280 caractères au plus, retours à la ligne gardés, sans « voir plus »), en blanc : ce sont les mots de la
personne. **La voient** : la personne elle-même, ses abonnés acceptés (mutuels compris) et les membres d'une même guilde.
**Ne la voient pas** : l'inconnu, même si le compte est public, et une demande en attente. Un blocage cache déjà tout le
profil. Une bio vide ne laisse ni trou ni texte de remplacement. **La base décide** : `social_profil` rend `bio`, nulle
hors de ces cercles (v2_105). `profiles.visibility_bio`, réglage du v1 jamais montré par le v2, **n'est pas lue** — un
réglage invisible qui cache ou montre la bio contredirait « une décision de l'utilisateur ne s'efface jamais en
silence ». La feuille Bio du Profil dit : « Tes abonnés et les membres de ta guilde la voient sur ton profil. »

## 2. Les règles

- Compte privé par défaut (chaque abonnement s'approuve ; public = acceptation d'office).
- Bloquer et retirer un abonné en silence ; bloquer efface tout lien, sauf la guilde, où l'autre devient « un membre » (§6.5).
- Le nombre de réactions n'est visible que par l'auteur.
- Fil : séances terminées des 30 derniers jours, liste chronologique, puis « Tu es à jour » ; jamais une séance en
  cours ; jamais une séance `visibilite = 'private'`.
- Pas de commentaires, pas de notification push (un badge sur l'onglet pour les demandes).
- Un seul onglet « Jeu & amis » : le fil est un sous-onglet à côté du jeu, pas un onglet de plus.
- Coach et bilans ne lisent jamais rien du social.
- **Des comparaisons choisies — décision d'Aurélien du 16/10/2026 (D6, audit du 16/10)** : « guilde et mutuels sont des
  comparaisons choisies ». La guilde (sa Progression, son défi, « La guilde cette semaine ») et les mutuels (« Entre
  amis », « Se comparer ») sont la **seule exception** à la règle de fond « aucune comparaison à une autre personne » :
  on y entre par un geste — **entrer dans une guilde**, **devenir mutuel** (s'abonner l'un à l'autre). Hors de ces deux
  cercles, rien ne compare une personne à une autre ; le coach et les bilans, jamais (CADRAGE, BILANS-V1).

## 3. La base (v2_078)

Tables `abonnements`, `blocages`, `reactions_seance`, colonne `profiles.compte_prive`. Les autres ne lisent que par
les fonctions RPC : `social_profil(pseudo)`, `social_rechercher(debut)`, `social_fil()`,
`social_records_seance(session)`, `social_calendrier(user, de, a)` (≤ 62 jours), `social_detail_seance(session)`
(mutuels), `social_mes_reactions(session)`, `social_liens()` (mes demandes reçues et envoyées, abonnés, abonnements,
bloqués, avec pseudo et niveau).

Écritures directes par le client : insert/delete `abonnements`, update statut → `accepte` (le suivi seulement),
insert/delete `blocages`, insert/delete `reactions_seance`, update `profiles.compte_prive`.

**La garde « aucune donnée interdite » (audit du 16/10/2026, 05 #18)** : hors production (la garde de développement du
coach : `localhost`, les aperçus `*.pages.dev`, `?garde=1`), chaque lecture d'un autre compte — les fonctions
`social_*`, `guilde_*`, `groupe_*` (`Donnees.inspecterLectures`) — passe `Social.champsInterditsDans` ; un poids de
corps, une note, un RPE, un ressenti ou une douleur rendus sont une violation S1 de la garde (console, marqueur, banc).
En production, rien ne change : la règle est d'abord en base.

Le tonnage des fonctions est celui de `Bilan.volumeKg` (`faits.js`) : séries de travail, charge > 0, reps > 0,
arrondi au centième. Les médailles affichées se choisissent par la règle de `faits.js` sur les lignes rendues par
`social_records_seance` (une médaille par série médaillée, `set_id`).

## 4. Décisions du 13/10/2026

- **Visibilité des séances** : le défaut de `sessions.visibilite` passe à `mutuels`, et toutes les séances `private`
  existantes passent à `mutuels` (le v2 n'avait jamais écrit cette colonne : le défaut `private` n'était le choix de
  personne). La confidentialité se règle au niveau du compte (`compte_prive`). `private` voudra dire « séance
  masquée », un choix explicite à venir (noté pour plus tard). `public` vaut `mutuels` pour l'instant. Le v2 n'écrit
  toujours pas `visibilite`.
- **Niveau publié** : colonnes `profiles.jeu_niveau` (integer) et `jeu_titre` (text), publiées par l'app depuis
  `etatDuJeu` (fin de séance et ouverture de l'onglet Jeu, par le chemin du profil, seulement si elles changent).
  `social_profil` et `social_rechercher` rendent `niveau` (et `titre`), nuls si `jeu_actif = false`. Sans titre,
  l'écran n'affiche que le niveau.
- **Blason** : le gabarit de la maquette, d'une couleur dérivée du pseudo (le jeu v2 n'a pas de blason).
- **Jeu éteint** : l'onglet reste, réduit au fil et aux amis ; il s'appelle « Amis » quand le jeu est éteint,
  « Jeu & amis » sinon. Le social est volontaire et indépendant du jeu, il reste accessible sans adresse cachée.
- **Pas de « Classements »** à l'étage 1 : ce sera l'étage 2.
- **Lien d'invitation** : `/a/<pseudo>` ouvre le profil (une route de l'app).

## 5. Étage 2 — décisions du 14/10/2026 (prompt 89)

> Décisions d'Aurélien du 14/10/2026. Maquette : `v2-atelier/maquettes/maquette-social-etage2-guilde-v2.html`,
> écrans 1 à 3 (le 4, la guilde, est le prompt suivant). Base : migration **proposée**
> `v2-atelier/migrations-proposees/v2_079_social_etage2.sql` (relue et lancée par Claude.ai).

- **Mutuels seulement** (`social_mutuel`). Jamais de vainqueur, de couronne ni de rouge. Le coach et les bilans n'en
  lisent rien.
- **Profil d'un mutuel**, de haut en bas : blason et niveau ; son mois en deux chiffres (séances, tonnage) ; son
  calendrier (étage 1, 87) ; « Ses exercices », les plus faits sur 6 mois, avec la meilleure charge et le nombre de
  séances, chacun ouvrant sa page ; en bas, un bouton discret « Se comparer sur la période ».
- **Page d'exercice d'un ami** : meilleure charge, meilleure série (charge × reps), courbe de la meilleure charge par
  mois sur 6 mois. « Se comparer » superpose ta courbe (pointillés or) et montre côte à côte la meilleure charge, la
  meilleure série et les séances sur 6 mois.
- **« Se comparer sur la période »** (ce mois / 3 mois / l'année) : séances, tonnage, séries, reps, puis les
  exercices en commun avec la meilleure charge de chacun. Pour les exercices à la barre, tri et ordre « à poids de
  corps égal », sans afficher le chiffre DOTS.
- **« Entre amis »**, en bas de TA page d'exercice, pour les exercices à la barre seulement : tes mutuels et toi,
  triés à poids de corps égal (DOTS par sexe), avec les vrais kilos de la meilleure charge **sur 12 mois** (audit du
  16/10/2026). Un « i » donne (validé le 16/10/2026, mot pour mot) : « On compare la force rapportée au poids de corps
  (formule DOTS), arrondi à 10 kg près : un nettement plus léger qui soulève autant passe devant. Tes amis ne voient
  jamais ton poids et ne peuvent pas le retrouver. Sans pesée, tu n'apparais pas. » Affiché à partir de 2 personnes
  avec un score et des kilos (toi compris) ; sans sexe au profil ou sans pesée : absent de cette liste.
- **Le poids de corps ne sort JAMAIS du téléphone** : le score DOTS se calcule sur l'appareil (meilleure charge des
  faits, dernière pesée datée) et seul le score est publié, avec la charge, par exercice. La fonction DOTS vit dans
  un seul module (registre NOTIONS : `social.js`, `scoreDots`).
  - **Audit du 16/10/2026 (prompt 114)** — décision d'Aurélien : « la promesse doit être vraie » ; « aucun mutuel ne
    peut déduire le poids de corps à mieux que ±5 kg à partir de ce que l'app ou la base lui rend ». Score exact +
    charge redonnaient le poids au centième (`polynôme(poids) = charge × 500 ÷ score`), et la charge se lit aussi dans
    les séances. Donc : le score se calcule sur le **poids flouté** (`social.js`, `poidsFloute`, registre NOTIONS) —
    la pesée **plus un décalage secret** tiré une fois sur l'appareil (−5 à +5 kg, `localStorage`, jamais publié),
    **arrondie à la dizaine** ; **seul le score part, sans la charge** (v2_091). Le décalage secret, plutôt qu'un
    arrondi fixe : un mutuel qui voit le score changer d'une pesée à l'autre saurait sinon que la pesée vient de
    passer 95 kg ; avec le décalage, la borne franchie est quelque part dans une dizaine qu'il ignore. Un score
    seulement arrondi ne tient pas : ses arrondis, recoupés sur plusieurs exercices, resserrent le poids. Sans
    stockage sur l'appareil pour garder le décalage : on n'apparaît pas. Prix : à moins de 10 kg d'écart de poids,
    l'ordre « à poids de corps égal » est approché (égalité possible, ou l'inverse).
  - **Option B, décidée le 16/10/2026 (Claude.ai, par délégation d'Aurélien ; la mise en page ne change pas)** : les
    kilos des autres viennent de leurs séances visibles, que le mutuel voit déjà — `social_meilleures_charges(slug)`
    (v2_091 : mutuels avec un score publié, séances terminées non privées, 12 mois) ; les miens, de l'appareil. **Le
    score se calcule sur la même meilleure charge sur 12 mois** (`social.js`, `bornesDouzeMois`), ce qui règle aussi
    l'écart #14 de l'audit social (une charge d'une autre époque à côté d'une pesée d'aujourd'hui). Avant v2_091 (la
    fonction manque), la carte ne s'affiche pas.

### 5.1 Ce que le code en a fait (89)

- **Une série comptée** : `travail`, charge > 0, reps > 0 — la règle de `Bilan.volumeKg`. Mes séries viennent de
  `faits.seriesComptees`, celles d'un ami des fonctions de la base ; les deux passent par les mêmes fonctions de
  `social.js` (`resumeExercice`, `periodeDesLignes` / `periodeDeLaBase`, `comparaisonPeriode`).
- **« 6 mois »** : le mois en cours et les 5 d'avant (la courbe a 6 points, un par mois).
- **Meilleure série** : le plus gros produit charge × reps ; à égalité, la plus lourde.
- **Séances d'une période** : les séances qui ont au moins une série comptée. Périodes : du 1er du mois, d'il y a
  3 mois (jour suivant), du 1er janvier — à aujourd'hui.
- **« Tri et ordre à poids de corps égal » dans « Se comparer »** (interprétation, à valider) : les exercices à la
  barre en commun viennent d'abord ; dans chacun, les deux personnes sont rangées par leur score publié (12 mois
  depuis le 16/10/2026, `scores_force`), celui qui est devant à poids de corps égal en premier ; sans les deux scores, toi d'abord. Le
  score n'est jamais affiché.
- **« À la barre »** : `exercises.equipement = 'barre'` (mesure charge × reps).
- **DOTS** : coefficients IPF par sexe, poids borné 40–210 kg (homme), 40–150 kg (femme), au centième.
- **Publication des scores** (`scores_force`, écrite par son propriétaire seul) : à l'ouverture du fil, de « Entre
  amis » et de « Se comparer », et à la fin d'une séance — seulement ce qui a changé depuis l'ouverture de l'app.
  Sans sexe précisé ou sans pesée : mes scores sont retirés quand on sait qu'il y en a.
- **Routes** : `/a/<pseudo>/exercice/<slug>` et `/a/<pseudo>/comparer` ; le retour d'une sous-page ramène au profil.

### 5.2 La base (v2_079, proposée)

Table `scores_force` (`user_id`, `exercise_slug`, `score`, `charge_kg`, `maj_le` — aucune colonne de poids), une
politique `FOR ALL` propriétaire. Fonctions (SECURITY DEFINER, `search_path` figé, `authenticated` seulement,
mutuels seulement) : `social_exercices_ami(user)`, `social_series_exercice(user, slug)`,
`social_periode(user, de, a)` (≤ 366 jours ; une ligne par exercice et une ligne de total, `exercise_slug` nul),
`social_scores_force(slug)` (les miens et ceux de mes mutuels). Aucune politique ajoutée sur sessions, sets, records.

**v2_091 (audit du 16/10/2026, proposée)** : les lignes de `scores_force` calculées sur la pesée exacte sont effacées
(l'app les republie, floutées) ; `charge_kg` n'est plus exigée et ne peut plus rien contenir
(`scores_force_sans_charge CHECK (charge_kg IS NULL)`) ; `social_scores_force` garde sa signature et rend `charge_kg`
nulle pour tout autre que moi ; `social_meilleures_charges(slug)` (SECURITY DEFINER, `search_path` figé,
`authenticated` seulement) rend `(user_id, charge_max)` pour mes mutuels qui ont un score publié sur l'exercice —
séances terminées non privées, séries comptées, 12 mois — jamais ma ligne. Aucune politique touchée. Avant v2_091 (charge exigée, 23502), l'app ne la donne pas :
elle retire ses scores.

## 6. Guilde — décisions du 14/10/2026 (prompt 90)

> Décisions d'Aurélien du 14/10/2026, reportées mot pour mot. Maquette : `v2-atelier/maquettes/maquette-social-etage2-guilde-v2.html`,
> écran 4. Base : migration **proposée** `v2-atelier/migrations-proposees/v2_080_guilde.sql` (relue et lancée par Claude.ai,
> après v2_079).

- Mes amis = la liste des mutuels ; la guilde est permanente ; le groupe de séance (éphémère) est un AUTRE chantier : ne le fais pas.
- Jusqu'à 30 membres. Tout membre invite, mais seulement un de ses abonnés mutuels. Une guilde par personne.
- Pas de chef affiché. Le créateur administre : nom, blason, retirer un membre, choisir le défi, transmettre l'administration. S'il part, l'administration passe au membre le plus ancien ; une guilde sans membre disparaît. Chacun part quand il veut, sans que les autres soient prévenus.
- Nom : 3 à 24 caractères, unique (comparaison sans casse ni accents, sans unaccent : translate(lower(btrim(…)), …)). Blason : un des gabarits du jeu/social, couleur au choix ; aucune image envoyée.
- Rangs choisis par chacun, sans aucun pouvoir, plusieurs membres peuvent avoir le même, modifiables à tout moment : Squatteur · Bencheur · Terreur · Pousseur · Tireur · Chargeur · Gymbro · Motiveur · Novice (par défaut). Affichage d'un membre : « theo · Squatteur · <titre du jeu> ». Les rangs ne se gagnent jamais (seuls les titres du jeu se gagnent).
- Onglets de la guilde : Semaine (défi + « La guilde cette semaine » : séances, records, tonnage), Fil (séances des membres, mêmes règles et mêmes fonctions que le fil de 87), Progression (classement du mois : part des exercices avec au moins un record sans dépasser la charge proposée par le coach ; un exercice compte s'il a au moins 2 séances dans le mois ; remise à zéro le 1er ; score seul, pas de vainqueur ni de rouge), Membres.
- Défi : un à la fois, coopératif, choisi chaque lundi par l'administrateur parmi des défis sûrs : (1) chacun fait ses séances prévues ; (2) des records battus sans dépasser la charge proposée ; (3) variété : N exercices différents à tous. Sans choix, le défi (1) part seul. Jamais sur la charge ou le tonnage. Une jauge commune. *(16/10/2026, D3 : sans choix, c'est désormais le défi des séries de travail qui part — §6.4.)*
- Jeu éteint : on reste membre avec son rang, sans XP.
- Pas de messagerie dans la guilde ; réactions seulement. Pas de direct.
- Le coach et les bilans ne lisent rien de la guilde.

- **Décision d'Aurélien du 14/10/2026 (après la PR #421)** : le défi de la semaine est FIGÉ une fois la semaine lancée.
  Seule exception : l'administrateur peut encore le changer tant qu'aucun membre n'a terminé de séance cette semaine-là.
  **Précision du 14/10/2026 (v2_083, prompt 92)** : seule compte une séance terminée APRÈS la création de la guilde
  (`coalesce(fin, debut) > guildes.cree_le`). Une guilde créée en cours de semaine, après des séances de ses membres, garde
  donc son défi modifiable jusqu'à la prochaine séance terminée. Figé, l'écran le dit à l'administrateur : « Défi figé : la
  semaine a commencé. Tu en choisiras un lundi. »

### 6.1 Décisions de Claude.ai du 14/10/2026 (jugement technique délégué par Aurélien)

- **1a. Record SANS proposition** (séance importée, ou série sans pari) : il COMPTE. Un record AVEC proposition ne compte que
  s'il est à la charge proposée ou en dessous. Pourquoi : la règle de sûreté sert à ne jamais pousser à dépasser une
  consigne ; sans consigne, il n'y a rien à dépasser. Exclure les membres sans coach viderait le social, car presque tous
  les amis importent depuis Hevy aujourd'hui. Même règle pour le classement Progression et pour le défi (2).
- **1b. Proposition sans chiffre** (« le cran au-dessus ») : règle « suivie » de MOTEUR §12, toute charge au-dessus du palier
  compte.
- **1c. Révisions** : le pari relié à la série par `set_observe`.
- **1d. Types de record qui comptent** : `charge_a_reps`, `reps_a_charge`, `charge_max`, `cap`, `volume_seance`, `duree_s`, `distance_m`, et — 153, 23/10/2026, `v2_109` — `allure`, `marche`, `denivele_m`, `etages`. (`TYPES_DE_LA_GUILDE`, `faits.js` ; `guilde_semaine` les compte.)
  Exclu : `un_rm_estime` (une estimation, pas un fait). **22/10/2026 : le volume de la séance reste un record, partout, la guilde
  comprise** (décision d'Aurélien, revient sur 05 #2 et sur l'exclusion du 14/10) ; la série qui porte sa médaille
  suit la règle « sans dépasser la charge proposée » comme les autres. Une série « à fond »
  compte (c'est un fait). **16/10/2026 (D1, audit du 16/10)** : la force estimée n'est plus un record nulle part
  (MOTEUR §9.23) — plus aucune ligne `un_rm_estime` ne s'écrit, et celles d'avant sont ignorées aussi par le fil
  (`faits.medaillesDuSocial`) et le récap du groupe (`groupe_recap_de`, v2_093) : une série que seule l'estimation
  médaillait ne compte plus « 1 record » (audit 05 #2).
- **2. Séances prévues** (défi 1) : `profiles.seances_par_semaine`. S'il est vide (3 profils sur 8 aujourd'hui), la médiane hebdomadaire de l'historique, avec la même fonction que faits.js:618 (`habitudes`), sans la
  recopier. Chaque membre est plafonné à ses séances prévues. Calcul sur l'appareil, puis publication du score déjà
  calculé, comme `scores_force`.

### 6.2 Ce que le code en a fait (90)

- **Le record qui compte** : `faits.recordsSansDepasser` — une ligne du journal des sept types (volume_seance compris, 22/10/2026), comptée **une fois par
  série** (une médaille par série, comme le fil). Sa série sans pari de consigne relié (`set_observe`, module ≠
  `escalier`) compte ; avec, le pari de la plus haute `fondement.revision` ; compte si la charge faite ≤ la charge
  proposée (au centième) ; `fondement.charge` nul (le cran sans chiffre) ou série sans charge : compte.
- **Mes nombres** : `faits.scoresDeGuilde` → `guilde_scores` (`semaine`, `seances`, `prevues`, `records_semaine`, `mois`,
  `exercices`, `exercices_record`), publiés à l'ouverture de la guilde et à la fin d'une séance quand on me sait membre,
  seulement s'ils ont changé. **16/10/2026 (audit du 16/10, 05 #5)** : « quand on me sait membre » ne dépend plus de
  l'écran Guilde ouvert — à la fin d'une séance et au démarrage (s'ils sont périmés : une semaine, un mois, des séances
  que la dernière publication ne connaissait pas), ils sont **posés dans la file** (`Social.GESTES.SCORES_GUILDE`, une
  seule clé, le dernier calcul gagne, gardés sur le téléphone hors ligne) ; la vidange lit `guilde_moi` et ne les écrit
  que si je suis membre. Une publication de fond : ni « en attente du réseau », ni phrase de refus. À l'ouverture de la
  guilde, ils partent toujours en direct (la jauge lue juste après les contient). Séances de la semaine : celles qui portent une série de travail, du lundi au dimanche (heure
  locale). **16/10/2026 (audit du 16/10, suite du 119)** : une série de **musculation** (`Semaine.estSerieDeMusculation`) —
  une randonnée ou un tapis seul ne font ni une séance de la semaine ni un exercice de la Progression. Séances prévues : le profil (1 à 14), sinon `habitudes(c).seances_par_semaine`, sinon 0.
- **La jauge** : (1) Σ min(séances, prévues) sur Σ prévues (« 11 séances sur 17 prévues, à vous quatre ») ; (2) Σ records
  publiés sur N ; (3) exercices différents de la semaine, à tous, sur N — calculés par la base (une union ne s'additionne
  pas d'une personne à l'autre). N au choix : 2, 3, 5, 8, 10 (records) ; 5, 8, 10, 12, 15 (variété). Le défi est modifiable
  par l'administrateur **tant qu'aucun membre n'a terminé de séance** dans la semaine en cours (heure de Paris, toute
  séance terminée) ; ensuite il est figé : l'écran retire le choix (`defi_modifiable` de `guilde_semaine`,
  `Social.defiModifiable`) et la base refuse (`guilde_semaine_lancee`, exception `guilde_defi_fige`). Choisir le
  premier défi après une séance terminée est aussi refusé : le défi (1) court alors seul.
- **« La guilde cette semaine »** (fait brut de la base) : séances terminées non privées des membres avec une série de travail,
  leurs **records comptés comme la jauge du défi** (`records_semaine` : sans dépasser la charge proposée, la règle de
  §6.1), et le tonnage de `Bilan.volumeKg`. *Décidé le 22/10/2026 (audit du 16/10, 05 #15) : la carte comptait toutes
  les séries médaillées (`medailles`) sous le mot « records », pendant que la jauge disait « 1 record sur 3 » ; deux
  chiffres pour le même fait se contredisent. Un seul chiffre, un seul mot : « records ».*
- **Progression** : ordre par part décroissante, puis par nombre d'exercices ; « 5 sur 6 » ; sans exercice compté, « — »
  en bas. Numéros de ligne comme la maquette ; ni couronne, ni rouge, ni vainqueur.
- **Blason** : le seul gabarit du social (`bouclier`), huit couleurs. Plus de gabarits : noté pour plus tard.
- **Membres** : « toi · Terreur », « theo · Squatteur · Athlète » ; le titre seulement s'il est publié (nul jeu éteint).
  L'administrateur voit « Transmettre » et « Retirer » (deux touches), et « Modifier le nom et le blason ». « Quitter la
  guilde » demande « Oui, quitter ». Personne n'est prévenu d'un départ.
- **Inviter** : `Social.invitables` — mes abonnés mutuels (je le suis, il me suit) qui ne sont pas membres. Les invitations
  reçues s'affichent quand je n'ai pas de guilde (« Rejoindre » / « Refuser », en silence).
- **Fil** : `guilde_fil` rend les colonnes de `social_fil` (les autres membres, terminées, non privées, 30 jours) ; même
  rendu (`Rendu.rendreFil`), mêmes médailles (`faits.medaillesDuSocial` sur `guilde_records_seance`). On réagit à la
  séance d'un membre même sans le suivre (politique `reactions_guilde`). *(16/10/2026, D5 : un compte privé ne s'y voit
  que de ses abonnés ; « Voir la séance » seulement pour qui je suis — §6.5.)*
- **Route** : `/jeu/guilde`, un sous-onglet « Guilde » à côté de « Fil ».

### 6.3 La base (v2_080, proposée)

Tables `guildes` (nom unique par `nom_cle` = `translate(lower(btrim(nom)), …)`), `guilde_membres` (**clé primaire =
la personne** : une guilde par personne), `guilde_invitations`, `guilde_defis` (contrainte `guilde_defis_type` : `seances`,
`records`, `variete`), `guilde_scores` (aucune colonne de poids). Déclencheurs : 30 membres au plus (ligne de la guilde
verrouillée) ; seul le rang change ; au départ, la guilde sans membre disparaît et l'administration passe au plus ancien
(`entre_le`, puis `user_id`) — aussi quand un compte est supprimé ; l'administrateur est toujours un membre ; une invitation
vient d'un membre et vise un de ses **mutuels** (`social_mutuel`). Aucune écriture ni lecture directe sur guildes, membres,
invitations, défis : des fonctions SECURITY DEFINER (`guilde_choisir_defi` refuse dès que la semaine est lancée) (`search_path` figé, `authenticated` seulement). Une politique ajoutée,
`reactions_guilde` (insertion), via `guilde_peut_reagir` ; aucune sur sessions, sets, records.

### 6.4 Le défi par défaut — décision du 16/10/2026 (D3, audit du 16/10 ; prompt 120)

> Délégué par Aurélien, tranché par Claude.ai : « le défi de guilde par défaut devient les séries de travail de la guilde dans la semaine, objectif = sa moyenne des 4 dernières semaines » (au lieu de « séances sur prévues », qui mesure
> l'assiduité — CADRAGE §3.1 bis, audit 06 #9).

- **Le défi** : un quatrième défi sûr, `series`, sans nombre, **premier de la liste** — celui qui part sans choix. Les
  trois autres restent au choix de l'administrateur.
- **Les séries de travail** : la règle de comptage de 119 (`Semaine.estSerieDeMusculation` : une série de travail d'un
  exercice qui porte du volume — ni le tapis, ni la randonnée), calculée sur l'appareil (`faits.scoresDeGuilde`) et
  publiée comme les autres nombres : `series_semaine` (mes séries de la semaine, lundi → dimanche, heure locale) et
  `series_moyenne` (ma moyenne sur les 4 semaines pleines d'avant, au centième).
- **L'objectif** : la somme des moyennes des membres (`guilde_semaine.series_cible`, arrondie). **Sans 4 semaines
  d'historique** : la moyenne de ce qui existe — les semaines depuis celle de ma première série de musculation (une
  semaine sans séance après elle compte 0 ; une semaine d'avant mon premier pas n'en est pas une) ; sans aucune semaine
  d'avant, 0. La guilde ne part pas de sa propre création : elle additionne l'historique de ses membres (une guilde
  créée hier a un objectif dès lundi). Sans historique chez personne, pas d'objectif inventé : l'écran dit le compte
  seul (« 12 séries de travail, à vous deux »), la jauge vide.
- **Une semaine allégée sort du défi** (23/12/2026, « logique d'ensemble » n° 4) : décharge planifiée, « Décharger cette
  semaine », semaine allégée acceptée (`periodesAllegees`, la lecture du moteur, aucune seconde définition). Semaine en cours :
  0 série et 0 d'objectif publiés ; semaine d'avant : hors de la moyenne. Allégée = au moins 4 jours sur 7 couverts. Sinon la
  guilde pousse un membre à sauter sa décharge.
- **L'écran** : « 42 séries de travail, votre moyenne » ; « 37 séries de travail sur 42, à vous quatre ». Jamais un
  nombre de séances.
- **Les défis en cours ne changent pas** (figés, décision du 14/10/2026) : à la migration, une guilde dont la semaine
  est lancée et qui courait le défaut sans l'avoir choisi garde « séances » pour cette semaine (une ligne écrite).
- **La base** : v2_093 (proposée) — type `series` (`guilde_defis_type`, sans nombre), colonnes `series_semaine`
  (0 à 2 000) et `series_moyenne` (0 à 2 000, au centième) de `guilde_scores`, défaut à 0 ; `guilde_semaine` rend le
  défaut `series`, `series_faites` et `series_cible`. Avant v2_093, l'app publie sans les deux colonnes (`PGRST204`,
  retirées pour la session) et affiche le défaut que la base dit (« séances »).
- **Limite connue (audit 05 #5)** : comme les séances et les records, un membre ne compte que s'il a ouvert l'app cette
  semaine. *(16/10/2026, prompt 121 : il n'a plus besoin d'ouvrir l'écran Guilde — ses nombres partent par la file, à
  la fin d'une séance et au démarrage — §6.2.)*
- **Delta du 02/12/2026 (décision 112, minimisation RGPD)** : `seances` et `prevues` (mon assiduité) ne partent en base
  que si le défi de la semaine est « Chacun fait ses séances prévues ». Avec tout autre défi (ou un défi inconnu), l'app
  publie `0` et `0` : la base les veut `NOT NULL` sans défaut (v2_080), donc ni `null` ni l'absence. `Social.scoresPourLeDefi`
  copie la ligne ; le défi se lit (`guilde_semaine`) à l'envoi, et un changement de défi republie. Le défi reste au choix
  de l'administrateur (D3 inchangée). Aucune colonne retirée : l'app part AVANT toute migration (sinon `PGRST204`).
  Hors de cette décision, notés pour plus tard : `jeu_niveau` publié aux mutuels et le calendrier d'un ami montrent aussi
  l'assiduité.

### 6.5 Le compte privé et le blocage dans la guilde — audit du 16/10/2026 (D5, 05 #6, #7, #11 ; prompt 121)

> Décision d'Aurélien du 16/10/2026 (D5), mot pour mot : « on ne voit pas si privé (privé compte que pour les inconnus,
> pas amis, donc guilde ne voit pas le détail) ». Base : migration **proposée**
> `v2-atelier/migrations-proposees/v2_094_guilde_prive_bloque.sql` (relue et lancée par Claude.ai, après v2_093).

- **Le compte privé** : rejoindre une guilde ouvrait toutes les séances d'un compte privé (titres, dates, tonnages,
  médailles) aux membres qu'il n'a jamais approuvés. Désormais, au fil de la guilde, une séance se voit seulement si son
  auteur a un compte **public**, ou si je suis son **abonné accepté** — ce que mon propre fil me montre déjà de lui ; une
  demande en attente n'ouvre rien (`guilde_fil`, `guilde_records_seance`, `guilde_voit_seances`). Un compte public reste
  visible comme avant. Les **chiffres de la guilde** ne changent pas : la jauge du défi, « La guilde cette semaine » et
  la Progression comptent chacun — ce sont des nombres de la guilde, pas le détail d'une séance.
  *(Interprétation, à confirmer : « amis » = mes abonnements acceptés — le cercle « abonné » de §1, qui voit déjà le fil
  de la personne ; le cercle « inconnu » ne voit rien. Les mutuels seuls seraient plus strict que le fil de 87.)*
- **« Voir la séance »** (05 #11) : au fil de la guilde, seulement pour une séance dont je suis l'auteur abonné
  (`Social.suisAbonne`, mes liens) ; sinon pas de bouton — son profil dirait « Abonne-toi pour voir ses séances. ».
- **Le blocage** (05 #6 ; « bloquer efface tout lien », §2) : entre deux personnes qui se bloquent (dans un sens ou dans
  l'autre), chacune voit l'autre comme **« un membre »** dans Membres (ni pseudo, ni rang, ni titre, ni lien vers son
  profil ; l'administrateur garde « Retirer » et « Transmettre »), plus dans la **Progression**, plus au **fil** (déjà le
  cas, `guilde_commune`). Un tiers **ne peut pas inviter** dans ma guilde quelqu'un que j'ai bloqué ou qui m'a bloqué
  (refus `guilde_bloque`), et une invitation d'avant le blocage est tue et refusée à l'entrée. Deux personnes déjà dans la
  même guilde y restent (la guilde est permanente ; SOCIAL-V1 n'a pas pour elle la règle de départ du groupe, §7.1).
  À l'écran, bloquer met à jour Membres, Progression et fil aussitôt (`Social.guildeAvecGestes`).
- **Avant v2_094**, l'app marche telle qu'avant : la base rend encore tout ; l'écran l'affiche.

## 7. Groupe — décisions du 14/10/2026 (prompt 91)

> Décisions d'Aurélien du 14/10/2026, reportées mot pour mot. Maquettes : `v2-atelier/maquettes/maquette-social-groupe-v1.html`
> (4 écrans) et `v2-atelier/maquettes/maquette-groupe-direct-interactive.html` (la carte en direct). Base : migration
> **proposée** `v2-atelier/migrations-proposees/v2_082_groupe.sql` (relue et lancée par Claude.ai, après v2_080 et v2_081).

- Mes amis = liste ; guilde = permanente ; groupe = éphémère, le temps d'une séance (comme dans Dofus), à distance ET à la salle.
- Lancé depuis sa séance en cours ; on invite des abonnés mutuels. 2 à 6 personnes. Un groupe à la fois par personne. Rejoindre est possible tant que le groupe vit.
- Rejoindre : « Suivre la séance de X » (la liste d'exercices de X copiée au moment où l'on rejoint ; les charges restent celles de SON coach ; si X ajoute un exercice ensuite, une ligne propose « theo a ajouté Leg Curl · Ajouter ? ») / une de mes routines / séance vide / « Pas maintenant ». Chacun garde SA séance : aucune donnée de séance mélangée. La routine décide de la structure, le moteur décide de la charge.
- Le direct (la dernière série validée de chacun : exercice, charge × reps, il y a N min) est réservé aux membres du groupe : ni abonnés ni guilde. Rafraîchi environ toutes les 20 s par une lecture (pas de temps réel). Le direct est une décoration, jamais une dépendance : hors réseau, la séance continue normalement ; le groupe se met à jour au retour du réseau, les messages partent alors.
- Messages : rapides tout faits (« On y va ? », « Je commence », « Dernière série ! »), émojis, et texte libre ≤ 140 caractères ; membres seulement ; effacés à l'extinction du groupe ; une ligne discrète en haut de la séance, jamais un overlay ; bouton « Muet » ; le blocage s'applique (deux personnes qui se bloquent ne peuvent être dans le même groupe).
- Fin : chacun voit d'abord le récap de SA séance, puis, quand toutes les séances du groupe sont terminées, le récap du « combat » : tout ce qui a été fait ensemble, score collectif (tonnage, séries, records — les records du journal des records, même règle que partout ; XP cumulée si le jeu est allumé), la part de chacun en faits, SANS classement ni vainqueur. Le récap compte TOUT ce que chacun a fait dans sa séance, même avant d'avoir rejoint (décision d'Aurélien). Le groupe s'éteint à la fermeture du récap de groupe. Un membre sans série validée depuis 45 min compte comme terminé (règle de la séance vivante : réutilise-la, ne la recopie pas).
- La séance garde la trace « Faite en groupe avec theo, clara » et le récap du groupe reste lisible depuis le détail de la séance (il faut donc garder un récap figé, pas les messages).
- Le coach et les bilans ne lisent rien du groupe ; le plan de séance n'est jamais modifié par le groupe.

### 7.1 Ce que le code en a fait (91)

- **Le groupe naît à la première invitation**, depuis la séance en cours (« S'entraîner ensemble », en haut de la séance) ;
  l'écran d'invitation liste mes abonnés mutuels (`Social.invitablesDuGroupe`), « Inviter » / « Annuler ».
- **Les invitations** (pas de notification push) s'affichent en haut de Séances et de Saisie, et en haut de la séance en
  cours ; « Pas maintenant » ne retire rien : l'invitation reste tant que le groupe vit (interprétation).
- **Rejoindre avec une séance déjà en cours** : un seul choix, « Avec ma séance en cours », plus « Pas maintenant »
  (interprétation : on ne commence pas une seconde séance).
- **« Suivre la séance de X »** : une séance vide, puis chaque exercice de la liste de X posé par le geste du catalogue
  (séries de départ de MON habitude, semaine allégée, série de plus) ; la copie est gardée dans le brouillon de la séance
  (`seance.groupe.suivi`, comme `raccourcie`), jamais en base. Un exercice que X ajoute ensuite est proposé UNE fois
  (« Ajouter » / « Non »).
- **Le direct** : les 20 dernières séries validées des AUTRES membres (chauffes et dégressives comprises, chacune ÉTIQUETÉE « Chauffe », « Dégressive », « à l'échec » (1 rep et +) ou « manquée » (0 rep) — 152, 23/10/2026 : les mots de la ligne de série, lus par les reps ; avant : « Tentative manquée » — 144, décision du 23/10/2026 ; le récap de fin ne compte que le travail), dans leur séance du groupe ;
  la carte montre une pastille par membre (point vert : une série validée il y a moins de 3 min), les 2 plus récentes,
  « Tout voir (N) » / « Réduire », et la ligne des messages (toujours là, vide ou cachée par « Muet ») : la carte garde sa
  hauteur de 2 à 6 membres. Relu toutes les 20 s en séance ou dans un groupe (app visible), et tout de suite en touchant
  l'onglet de la séance. Une lecture qui échoue ne dit rien.
- **Hors réseau** : un message attend en mémoire (« 1 message partira au retour du réseau. ») et part à la lecture
  suivante qui réussit. La séance n'attend jamais le groupe. *(Remplacé par §7.3 : le message est gardé sur le
  téléphone, il survit à un rechargement.)*
- **« Terminé »** : `Social.membreTermine` appelle `Seance.estVivante` (45 min) sur les faits rendus par la base (statut,
  début, dernière série validée) ; une séance pas encore arrivée en base vaut « commencée à l'entrée dans le groupe ».
- **La fin** : à « Terminer », mon XP de la séance part au groupe (`Jeu.apport(...).xp`, nulle jeu éteint). À la
  fermeture de MON récap, si toutes les séances sont terminées, le récap du groupe s'ouvre ; sinon Séances dit « Groupe ·
  theo s'entraîne encore », puis « Le récap du groupe est prêt · Voir ».
- **Le récap du « combat »** : « Ensemble · mercredi 14 oct. », les pseudos dans l'ordre d'arrivée, tonnage
  (`Bilan.volumeKg`), séries de travail, records (une médaille par série médaillée du journal, la règle du fil et du
  récap), « +N XP ensemble » si mon jeu est allumé (la somme des XP publiées, celles des jeux éteints tues par la base),
  puis la part de chacun (« 1,8 t · 3 séries · 1 record »). Ni rang, ni vainqueur.
- **« Fermer »** fige mon récap (`groupe_recaps`) et me sort ; le dernier qui ferme éteint le groupe (messages et
  invitations effacés). **Une séance abandonnée** quitte le groupe sans récap (`groupe_quitter`).
- **Le détail de la séance** : « Faite en groupe avec theo, clara » (en ligne), qui rouvre le récap figé.
- **Bloquer en plein groupe** fait partir celui qui bloque, en silence (sa séance continue) — interprétation de « deux
  personnes qui se bloquent ne peuvent être dans le même groupe ».
  **v2_107 (22/10/2026, décision « personne ne part de la guilde »)** : (1) un membre dont la place est déjà fermée n'est pas
  retiré par le blocage, mais `groupe_etat` ne le rend plus à l'autre (la ligne reste : « Faite en groupe avec … ») ;
  (2) une invitation d'un tiers vers un groupe où se trouve la personne bloquée ne s'affiche plus
  (`groupe_invitations_recues`), et le déclencheur retire celles qui existaient ; (3) **un message de groupe encore dans la
  file après ce départ revient avec `groupe_pas_membre` : aucune phrase** (ni « Il faut le réseau »), l'opération sort de la
  file en silence. `guilde_bloque` n'a pas de phrase propre : la phrase générique ne révèle pas le blocage.
- **Le coach et les bilans** ne lisent rien du groupe : `plan.js` n'est pas touché ; le groupe n'écrit jamais dans une
  série ni dans un plan.

### 7.2 La base (v2_082, proposée)

Tables `groupes`, `groupe_membres` (clé `(groupe_id, user_id)` ; index unique `groupe_membres_un_a_la_fois` sur la
personne tant que son récap n'est pas fermé ; une séance dans un seul groupe ; colonnes : séance, liste d'exercices, XP,
`ferme`), `groupe_invitations`, `groupe_messages` (1 à 140 caractères, cascade avec le groupe), `groupe_recaps` (le récap
figé, lisible par son propriétaire seul). Déclencheurs : 6 membres au plus (ligne du groupe verrouillée), jamais avec
quelqu'un qu'on bloque, plus d'entrée une fois un récap fermé, jamais la séance d'un autre ; seuls la liste, l'XP et
`ferme` changent ; l'extinction quand tous ont fermé ; une invitation vient d'un membre et vise un de ses **mutuels**
(`social_mutuel`) ; un blocage (nouveau déclencheur sur `blocages`) fait partir celui qui bloque. Aucune écriture ni
lecture directe : des fonctions SECURITY DEFINER, `search_path` figé, `authenticated` seulement (`groupe_creer`,
`groupe_inviter`, `groupe_annuler_invitation`, `groupe_repondre`, `groupe_quitter`, `groupe_publier`, `groupe_envoyer`,
`groupe_fermer`, `groupe_moi`, `groupe_etat`, `groupe_direct`, `groupe_messages_lire`, `groupe_invitations_recues`,
`groupe_invitations_envoyees`, `groupe_recap`, `groupe_recap_seance`). Aucune politique ajoutée, ni sur les tables du
groupe ni sur sessions, sets, records ; aucune colonne interdite rendue.

### 7.3 Décisions du 15/10/2026 (prompt 106)

> Décisions d'Aurélien du 15/10/2026, reportées mot pour mot. Base : migration **proposée**
> `v2-atelier/migrations-proposees/v2_087_groupe_fin.sql` (relue et lancée par Claude.ai, après v2_082). Elles
> remplacent, au §7, « effacés à l'extinction du groupe » et « Le groupe s'éteint à la fermeture du récap de groupe ».

1. « Un message de groupe écrit hors ligne est gardé sur le téléphone (il survit à un rechargement de l'app) et part au retour du réseau. »
2. « Le groupe est terminé dès que toutes les séances sont finies (règle de la séance vivante : sans série validée depuis 45 min, un membre compte comme terminé). Chacun peut lancer ou rejoindre un autre groupe dès que SA séance est finie, sans attendre les autres. Le récap du « combat » reste à vie dans chaque séance (« Faite en groupe avec … »). Les messages s'effacent quand tout le monde a fermé le récap, ou au plus tard 24 h après la fin du groupe. »

### 7.3 bis Un compte supprimé — audit du 16/10/2026 (D7, prompt 118)

> Décision d'Aurélien du 16/10/2026 (D7), mot pour mot : « Faite en groupe avec un ancien membre », chiffres gardés.
> Base : migration **proposée** `v2-atelier/migrations-proposees/v2_092_comptes_supprimes.sql` (relue et lancée par
> Claude.ai, après v2_087 et après la fusion de la PR 118).

- **Le récap figé des autres** garde les chiffres d'un compte supprimé (tonnage, séries, records, XP), jamais son
  pseudo : son entrée devient `{ pseudo: null, ancien: true, … }` au moment où la ligne de profil part (déclencheur sur
  `profiles` : la fonction de suppression du compte comme la cascade d'`auth.users`). Le récap figé porte pour cela
  l'identifiant de chaque membre, que la base ne rend jamais à l'app. Un récap figé avant v2_092 se rapproche par le
  pseudo du compte supprimé (limite : un pseudo changé depuis n'y est pas retrouvé). L'app dit « Faite en groupe avec
  un ancien membre » (« 2 anciens membres » s'ils sont plusieurs) et, dans le récap, « un ancien membre ».
- **La guilde d'un administrateur supprimé** passe au membre le plus ancien (la règle du §6), ou disparaît si elle n'a
  plus personne ; `guildes.admin` a désormais sa clé étrangère (ON DELETE SET NULL, la transmission suit). **Le groupe**
  n'a pas d'administrateur : `groupes.createur` (jamais lu) prend la sienne (ON DELETE SET NULL) ; un groupe sans membre
  se termine déjà (§7.3).

### 7.4 Ce que le code en a fait (106)

- **Le message gardé** : chaque message part dans une file `{ id, groupe_id, texte, le }` écrite dans le cache de
  l'appareil (le brouillon `groupe-messages`, comme la séance) AVANT le premier essai d'envoi, relue au démarrage
  (`chargerCache`, filtrée par `Social.fileDeMessages` : un cache abîmé ne casse rien), vidée par « Quitter » et par un
  autre compte qui entre. Elle part au retour du réseau (l'évènement `online`, la lecture du groupe toutes les 20 s,
  l'ouverture d'un écran du groupe), un envoi à la fois, dans l'ordre. L'identifiant est fabriqué par l'app : renvoyé
  après un rechargement, le message ne se double pas. Il part pour le groupe où il a été écrit : si ce groupe est fini
  depuis 24 h, ou si je l'ai quitté, la base refuse ; le message est retiré et le refus se dit (« Ce groupe est
  terminé. »). Le réseau absent, il attend : rien n'est perdu. « 1 message partira au retour du réseau. » compte ceux
  du groupe montré.
- **Libre pour un autre groupe** (`Social.libreDuGroupe`) : sans place dans un groupe ; ou une AUTRE séance en cours
  (une seule séance à la fois : celle du groupe est finie) ; ou, sans séance en cours, la règle de la séance vivante
  sur ma ligne (`membreTermine`). Libre, les invitations d'un autre groupe se montrent (Séances, Saisie, la séance),
  même si le récap du groupe d'avant n'est pas encore prêt (« Groupe · theo s'entraîne encore » reste à côté).
- **Le groupe de CETTE séance** : la carte du direct, la liste publiée, l'XP de fin et la sortie d'une séance
  abandonnée ne concernent que la séance du groupe (ma ligne de `groupe_etat`, `session_id`). Une séance suivante n'en
  hérite rien : elle peut lancer (« S'entraîner ensemble ») ou rejoindre. Avant de lancer ou de rejoindre, la file
  d'envoi part (`vidanger`), pour que la base sache ma séance précédente finie.
- **Le récap** : il se lit depuis le détail de la séance dès que MA séance est finie (« Faite en groupe avec … »), tel
  qu'il est tant que le groupe existe — même si je suis parti vers un autre groupe sans le fermer —, et figé ensuite.
- **Hors ligne — audit du 16/10/2026 (05 #4, #12)** : chaque écran du groupe dit ce qu'il attend du réseau, avec la
  phrase du social (« Il faut le réseau pour voir le récap du groupe. », « Il faut le réseau pour s'entraîner
  ensemble. ») — jamais un récap à zéro (« 0 t · 0 séries · 0 records » + « Fermer »), jamais « Chargement… » sans fin.
  La trace « Faite en groupe avec … » et son récap sont gardés sur le téléphone (le brouillon `groupe-traces`, les 200
  dernières séances, relu au démarrage) : le détail d'une séance les montre hors ligne ; la lecture de la base les
  remplace dès qu'elle revient ; « Quitter » et un autre compte les effacent avec le cache.

### 7.5 La base (v2_087, proposée)

- `groupes.fini_le` : posée une fois, par l'**entretien**, quand toutes les séances sont finies — la plus tardive des
  fins ; une séance est finie (`groupe_fin_de_seance`) à sa fin si elle est `terminee`, sinon 45 min après son activité
  (dernière série validée, à défaut son début, à défaut l'entrée dans le groupe) : la règle de `Social.membreTermine`,
  au même seuil que `Seance.MINUTES_VIVANTE` (un test lit la migration). Une fois posée, elle ne bouge plus.
- **L'entretien** (`groupe_entretien`, interne) passe au début de CHAQUE fonction du groupe, lectures comprises
  (devenues VOLATILE), par n'importe qui : il pose les fins, retire les invitations des groupes finis et efface les
  messages des groupes finis depuis 24 h. Ni cron, ni Edge Function. On n'entre plus dans un groupe fini
  (`groupe_eteint`).
- **Un groupe à la fois** : l'index `groupe_membres_un_a_la_fois` reste. Lancer et rejoindre ferment d'abord ma place
  dans le groupe précédent si MA séance y est finie (`groupe_liberer`, interne), sinon `groupe_deja_dans_un`. Un
  refus annule tout (ma place reste ouverte).
- **Le récap** : figé à la fermeture du sien (v2_082) et, pour tous ceux qui restent, à l'extinction (`groupe_figer`,
  interne) ; pas à la fin même — une XP publiée un peu après la fin d'une séance compte encore. `groupe_recap_seance`
  rend le récap figé, sinon, tant que le groupe existe, celui du moment.
- **Le message** : `groupe_envoyer(p_texte, p_groupe, p_id)` (les deux derniers à défaut nul : l'appel d'une app
  d'avant reste valide) — refusé pour un autre groupe que le mien (`groupe_pas_membre`), refusé 24 h après la fin
  (`groupe_eteint`), une seule fois par identifiant.
- Toujours aucune politique, ni sur les tables du groupe ni sur sessions, sets, records ; les fonctions internes
  (`groupe_fin_de_seance`, `groupe_fini_le`, `groupe_recap_json`, `groupe_figer`, `groupe_entretien`, `groupe_liberer`)
  ne sont appelables par personne ; les autres, par `authenticated` seulement.

### 7.6 Les écritures du groupe, au registre — audit du 16/10/2026 (chantier 117)

Les huit fonctions du groupe qui écrivent (`groupe_creer`, `groupe_inviter`, `groupe_annuler_invitation`,
`groupe_repondre`, `groupe_publier`, `groupe_envoyer`, `groupe_fermer`, `groupe_quitter`) passaient par la fonction
générique `rpc`, inscrite au registre des écritures comme une lecture : la garde d'architecture ne les voyait pas.
Elles ont désormais leur écrivain (`groupeEcrire`, liste `GESTES_GROUPE`), et chacune est au registre avec ses
appelants et sa raison ; `rpc` refuse toute fonction qui écrit (guilde ou groupe). **Elles restent en direct, hors de
la file** : le groupe est du temps réel, fait réseau présent, et le direct est une décoration, jamais une dépendance
(§7) ; un message écrit hors ligne attend dans la file du groupe, sur l'appareil (§7.4).

## 8. Un geste social fait hors ligne — décision du 15/10/2026 (prompt 107)

> Décision d'Aurélien du 15/10/2026, reportée mot pour mot.

« Un geste social fait hors ligne est gardé sur le téléphone et part au retour du réseau, comme les séances ; il n'est jamais perdu en silence. Si la base le refuse au retour (le compte est devenu privé, un blocage entre-temps…), l'app le dit en une phrase. »

### 8.1 Ce que le code en a fait (107)

- **La file d'envoi des séances** (`attente.js`), réutilisée telle quelle, avec une table de plus, `social` (op `geste`) :
  elle est déjà sur disque (IndexedDB), relue au démarrage, vidée au retour du réseau (`online`) et dans l'ordre de pose,
  et l'état de synchronisation la compte déjà. Une seconde file aurait recopié tout cela. Ce qui lui est propre :
  **un refus de la base ne la bloque jamais** — l'entrée sort, au lieu de rester « refusée » en tête (un geste social ne
  retient pas une séance) ; ce qui est un refus, ce qui est « déjà fait » et ce qui se réessaie se décide dans
  `Social.issueDuGeste`.
- **Les gestes** : s'abonner (profil, recherche, « Suivre en retour »), accepter, refuser une demande, retirer un abonné,
  retirer l'abonnement ou annuler la demande, bloquer, débloquer, réagir et retirer sa réaction (fil et fil de la
  guilde), et les gestes de la guilde (créer, modifier, inviter, rejoindre ou refuser une invitation, retirer un membre,
  transmettre, choisir le défi, choisir son rang, partir). **« Compte privé »** est un champ du profil : il part par le
  chemin du profil, local d'abord et rejoué au retour du réseau, comme avant. **Le groupe de séance** n'entre pas dans la
  file : il n'existe que pendant la séance et réseau présent (créer, inviter, rejoindre lisent l'état du groupe) ; un
  refus s'y dit déjà en haut de la séance, et ses messages ont leur propre attente (§7.1).
- **L'écran** montre le geste aussitôt comme fait (la lecture de la base, plus les gestes qu'elle ne contient pas
  encore), avec une ligne discrète « En attente du réseau » (ou « · en attente du réseau » après l'état d'un profil)
  tant qu'il n'est pas parti. Hors réseau, une lecture qui échoue dit « Il faut le réseau pour voir … ».
- **Idempotence** : rejoué (la réponse perdue), un geste ne se double pas — un abonnement, un blocage ou une réaction
  « déjà là » vaut « fait », pas un refus.
  **16/10/2026 (audit du 16/10, 05 #3)** : « rejoué » se sait aussi après un rechargement — l'entrée est marquée
  « peut-être partie » sur le téléphone AVANT l'envoi (`Attente.marquerParti`, `dejaParti`) ; avant, seul un échec
  constaté la marquait, et une app tuée au retour de la réponse affichait un faux refus. « Inviter » rejoué après que
  l'invité a rejoint (`guilde_deja_membre`) vaut aussi « fait ». Un PREMIER envoi refusé reste un refus.
- **Un geste qui annule le précédent n'envoie que l'état final** : un geste sur un état (mon abonnement à quelqu'un, son
  abonnement à moi, ma réaction à une séance, mon rang, le défi, le nom de la guilde) remplace celui qui attend sur le
  même état, en fin de file. S'abonner puis se désabonner hors ligne n'envoie que le retrait. Bloquer, qui efface les
  liens, et les autres gestes de la guilde ont chacun leur envoi, dans l'ordre.
- **Refusé au retour** (bloqué entre-temps, guilde complète, nom pris…) : l'écran social ouvert le dit en une phrase
  (« « S'abonner à olga » n'a pas pu se faire. », ou les mots de la guilde), puis se relit et montre l'état réel. **Le
  compte devenu privé** n'est pas un refus de la base (l'abonnement arrive en demande) ; l'écran avait dit « tu le
  suis », il le dit : « Le compte de nina est devenu privé : ta demande attend son accord. »

## Refonte « Vivant » — Amis / Groupe / Jeu (173, 25/10/2026)
Seulement les jetons, aucune structure : les chiffres en Condensed, `--donnees` pour les graphiques (la courbe de l'autre, la jauge), `--record` pour les records (la médaille du fil, le récap de séance).

## 28/10/2026, décision d'Aurélien (177) — l'invitation se voit ; on peut quitter le groupe
**Le défaut** : un compte en invite un autre ; 12 s plus tard le second, qui n'a jamais vu l'invitation, crée SON groupe et invite le premier : deux groupes d'une personne. Et la base refusait de rejoindre un autre groupe tant que sa propre séance était en cours, même seul.
- **Côté base (v2_114)** : `groupe_liberer` laisse partir quelqu'un qui est **seul** dans son groupe, même séance en cours ; son groupe vide se fige et disparaît. Avec un autre membre actif, le refus `groupe_deja_dans_un` reste.
- **L'invitation reçue se voit** : sur l'écran « S'entraîner ensemble » **avant** la création, dans un groupe où je suis seul (en tête de la carte du groupe), et pendant une séance (en haut de la séance, avec le relevé périodique existant : aucun second minuteur). Deux gestes : « Rejoindre » et « Non merci » (`groupe_repondre` sans rejoindre). Avec un autre membre actif, la carte n'est pas montrée (le refus serait certain).
- **« Rejoindre » en séance** : ma séance rejoint, **même identifiant, mes séries restent** ; l'écran passe au groupe rejoint. Sans séance, « Rejoindre » ouvre le choix de ma séance (suivre, routine, vide).
- **Créer quand une invitation attend** : la carte passe d'abord ; créer quand même ne change rien.
- **Les refus se disent** (une phrase, jamais en silence) : `groupe_deja_dans_un` « Tu es déjà dans un groupe avec quelqu'un : quitte-le d'abord. » · `groupe_sans_invitation` « Cette invitation n'est plus valable. » · `groupe_eteint` « Ce groupe est terminé. » · `groupe_plein`, `groupe_bloque` inchangés.
- **« Quitter » le groupe** (la spec n'avait prévu que la séance abandonnée, d'où l'absence de bouton) : un bouton dans la carte du groupe (en séance) et sur la carte du groupe de l'accueil, avec une confirmation **dans la page** (« Ta séance continue, seule : tes séries restent les tiennes. » · « Oui, quitter le groupe » / « Non »). « Oui » appelle `groupe_quitter` en direct ; l'écran revient à « S'entraîner ensemble ». Un refus ou le réseau absent se dit.
- **Hors périmètre** : les notifications sur le téléphone (il n'y en a pas) — l'invitation se voit à l'ouverture et au relevé de 20 s.

> **Delta du 02/12/2026 — déc. 129 : le rang par défaut s'affiche « Membre ».** À l'affichage seulement (`Social.motDuRang`, table valeur en base → mot affiché) : la base garde `'Novice'` (contrainte `guilde_membres_rang`, v2_080, et son déclencheur), aucune migration. Les huit autres rangs gardent leur argot.

## Delta du 19/12/2026 — le défi « séances prévues » n'est plus offert (revue de l'app, P1-6)

« Chacun fait ses séances prévues » compte ce qui manque au plan : c'est l'assiduité, que le CADRAGE §3.1 bis écarte (« une seule définition, jamais “séances prévues” »). `Social.DEFIS` le marque `retire` : l'admin ne le trouve plus parmi les choix (il reste affiché s'il est celui de la semaine en cours, la base garde le type `seances` dans `guilde_defis_type`). Les trois autres défis ne changent pas ; `scoresPourLeDefi` ne publie plus l'assiduité que pour une semaine qui porte déjà ce défi. Retirer aussi le type en base serait une migration (à décider, Claude.ai).

## Delta du 21/12/2026 — « Ensemble ce mois-ci » remplace le classement mensuel de la guilde

Le sous-onglet « Progression » de la guilde (le mois, un rang par membre) devient « Ce mois-ci » : UN bilan collectif, `Social.ensembleDuMois` (les exercices du mois avec au moins un record, sans dépasser la charge proposée, additionnés sur la guilde, « N exercices avec record, sur M »), et ma part dite à côté (« Ta part : 7 exercices sur 10. »), jamais comparée à celle d'un autre. Aucun rang, aucun ordre, aucun nom de membre. Même lecture qu'avant (`guilde_progression`), aucune migration ; la carte « Semaine » ne porte plus la liste des rangs. Décision du 20/12/2026 (maquette v19 validée) ; les « notes du crew » restent à décider (table en base).

---

## Delta du 23/12/2026 — les notifications web du social

Décision d'Aurélien (23/12, 10 h 38) : réactions, commentaires, demandes de suivi, « veut s'entraîner avec toi » et « un membre de ta guilde commence » préviennent sur le téléphone ; « un membre de ta guilde commence » est **éteint d'office** et demande l'accord **des deux côtés** (celui qui s'entraîne : « Montrer quand je m'entraîne », éteint d'office ; celui qui reçoit : le type allumé). « Bilan prêt » n'est PAS dans ce lot (le fil des bilans écrira une ligne dans la file).

- **Une file, pas d'envoi dans l'écriture** : des déclencheurs additifs (jamais une fonction du social modifiée) posent une ligne dans `notifs_file` ; chacun attrape toute erreur (l'écriture d'origine n'est jamais annulée, la trace va dans `notifs_erreurs`). La ligne garde `cle` (ce qui compte pour UNE chose : l'acteur, ou le commentaire) et `ref` (la ligne source).
- **Relecture à l'envoi** (`notifs_encore_vrai`) : la chose existe encore, aucun blocage entre les deux, la séance reste visible par `social_lecteur_voit_seance(lecteur, séance)` (v2_175 : UNE règle, compte privé et guilde compris) ; un début de séance : `guilde_montre_seance_de`. Réagir, annuler, réagir ne dit rien deux fois ; « N personnes ont réagi » compte des acteurs distincts.
- **Une phrase par type et par heure** (le reste attend, regroupé), jamais pendant les heures calmes (22 h–8 h d'office, à l'heure de l'APPAREIL), jamais plus de 40 envois par passage ; une ligne trop vieille (24 h, 30 min pour un début de séance) s'éteint sans un mot. **Les types, défauts, libellés et phrases vivent dans `notifs_types`** ; l'app et le pont ne les recopient pas. Les mots suivent la Voix : des faits, jamais un reproche, jamais le compte d'une absence.
- **Un appareil = une adresse d'envoi** (`push_abonnements`, unique) : posée par `push_abonnement_poser` (elle REPREND l'appareil d'un autre compte), retirée par `push_abonnement_quitter` à la déconnexion et quand la personne éteint ; seuls les hôtes des services d'envoi connus sont permis (base ET pont) ; 10 appareils au plus par compte. Le pont (`functions/api/push.js`) chiffre (RFC 8291) et signe (VAPID, RFC 8292) ; un envoi qui échoue n'est pas rejoué.
- **L'écran** : Profil › Réglages › NOTIFICATIONS (`THPush`, `groupeDesNotifications`), fermé tant que `THConfig.PUSH_VAPID_PUBLIQUE` est vide. L'autorisation du téléphone se demande sur le toucher de l'interrupteur, jamais à l'ouverture. Pas de reco du coach : ce n'est pas un choix de coaching.
- **Confidentialité** : l'adresse d'envoi est un identifiant d'appareil ; elle est dite sur la page Confidentialité (bloc « Notifications », seulement quand la fonction est ouverte). À répondre dans la déclaration « Sécurité des données » de Google Play : identifiants d'appareil collectés, liés au compte, pour les notifications (à confirmer dans le formulaire).
- Tests : `tests/unit/v2-push.test.js` ; le SQL est essayé sur Postgres (`/mnt/project-files/android/notifs-web/essais-sql/`).

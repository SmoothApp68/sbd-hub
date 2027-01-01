// v2/js/modele.js — transformation des lignes brutes en structure d'affichage.
//
// Module PUR : aucune dépendance au DOM, au réseau, à Supabase. C'est la seule
// partie du socle testable sans navigateur, et donc la seule qui porte des tests.
//
// Vocabulaire (ECRAN-SAISIE-V1 §2.1) :
//   bloc     = l'unité de l'écran. Un exercice normal est un bloc d'un seul,
//              un superset un bloc de 2 à 6. Même objet, même carte, même code.
//   exercice = une ligne de la légende du bloc, repérée par une lettre A, B, C…
//   série    = une ligne de la grille.
//
// Étiquetage (§2.3, §2.4) : la LETTRE identifie l'exercice dans le bloc, le
// CHIFFRE identifie le TOUR. Rien n'est stocké : tout se recalcule à l'affichage
// à partir de « cette série appartient à cet exercice, qui appartient à ce bloc,
// à cette position ».

(function (racine) {
  'use strict';

  var LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  // Les quatre valeurs présentes en base à l'origine (28 103 lignes) :
  // travail 26 132 · echauffement 1 458 · degressive 387 · echec 126 — et `test` depuis v2_117 (186).
  var TYPES_CONNUS = ['travail', 'echauffement', 'degressive', 'echec', 'test', 'recul'];   // `recul` : v2_120 (193-1)

  // ⚠️ LA SÉRIE DE TRAVAIL : UNE DÉFINITION, ICI (PR 6 de la consolidation,
  // 02/10/2026). Le type d'une série, et `travail` quand il manque : c'est le
  // défaut de la base (`sets.type_serie` NOT NULL, défaut `travail`). Il y en
  // avait cinq — `estTravail` disait « non » à une série sans type, `typeDe`
  // (`seance.js`, `rejeu.js`) disait « oui ». Partout ailleurs, on appelle ;
  // la garde d'architecture refuse un `type_serie === 'travail'` écrit en dur.
  function typeDe(serie) { return (serie && serie.type_serie) || 'travail'; }
  // ⚠️ « À L'ÉCHEC » : UNE LECTURE, ICI (152, décision d'Aurélien du 23/10/2026). Les 128
  // séries `echec` de la base viennent de Hevy, où « failure » veut dire série MENÉE à
  // l'échec, reps faites. Donc : `echec` à 1 rep ou plus = une série de travail À FOND
  // (`estTravail` vrai, cran « max » : `palier.js`) ; à 0 rep ou reps vides = une
  // tentative manquée, ignorée comme avant. Rien ne se réécrit en base : c'est la lecture.
  // Tout ce qui demande « est-ce du travail ? », « est-ce à l'échec ? » passe par ici.
  function estAEchec(serie) {
    if (!serie || typeDe(serie) !== 'echec') return false;
    var r = lireNombre(serie.reps);
    return r !== null && r >= 1;
  }
  function estManquee(serie) {
    return !!serie && typeDe(serie) === 'echec' && !estAEchec(serie);
  }
  // ⚠️ PR 2 (chantier « première séance sûre », MOTEUR §9.42) — « UNE SÉANCE DE ZÉRO REP » : UNE LECTURE, ICI. Les séries de l'exercice dans la
  // séance, hors chauffes, hors « Non, ne compte pas » et hors séries de test (un max tenté au-dessus de la charge de travail rate par
  // construction), sont TOUTES à 0 rep, et il y en a au moins une. Une rep vide n'est pas un zéro (152 : les reps vides sont ignorées) ;
  // une seule rep lisible différente de 0 suffit à ne pas l'être. Rend `{ n, charge }` — `n` : le nombre de séries lues, `charge` : la
  // plus légère charge tentée (`null` si une charge manque) — ou `null`. Lue par le moteur (`contratDe`, le drapeau `zero`) et par
  // `faits.essaiAZero` ; aucune autre copie.
  // R2a (20/11/2026, MOTEUR §9.42 bis) — la charge `Ch` IGNORE les reculs (« la plus légère charge tentée » d'une séance à zéro est celle de la grosse série, pas d'un recul
  // plus léger : le coach ne baisse pas sur la charge d'un recul), sauf si la séance n'a que des reculs. La DÉTECTION du zéro ne change pas : toutes les séries lues,
  // reculs compris, sont à 0 rep (un recul réussi après une grosse série à 0 : la séance n'est pas « toute à zéro »).
  function seanceAZero(series) {
    var n = 0, charge = null, manque = false, chargeTout = null, manqueTout = false, horsRecul = 0;
    var lues = (series || []).filter(function (s) {
      return !!s && typeDe(s) !== 'echauffement' && !estHorsCalcul(s) && !estTest(s);
    });
    if (!lues.length) return null;
    for (var i = 0; i < lues.length; i++) {
      var r = lireNombre(lues[i].reps);
      if (r === null || r !== 0) return null;
      n++;
      var c = lireNombre(lues[i].charge_kg);
      if (c === null) manqueTout = true;
      else if (chargeTout === null || c < chargeTout) chargeTout = c;
      if (!estRecul(lues[i])) {
        horsRecul++;
        if (c === null) manque = true;
        else if (charge === null || c < charge) charge = c;
      }
    }
    if (horsRecul === 0) { charge = chargeTout; manque = manqueTout; }
    return { n: n, charge: manque ? null : charge };
  }
  // ⚠️ PR 4b (R-A, MOTEUR §9.42 bis) — « UN ZÉRO PARTIEL » : UNE LECTURE, ICI. Sur les mêmes séries lues que `seanceAZero` (hors chauffes, hors
  // « Non, ne compte pas », hors test), une série à 0 rep qui est de TRAVAIL ou MANQUÉE (le zéro saisi dans l'app est typé `echec` :
  // « Oui, manquée ») — jamais un recul, une dégressive (les mini-séries du rest-pause) ni un test. `porte !== false` (le plafond, le gris,
  // la réaction en séance) : la charge doit être STRICTEMENT plus lourde que la plus lourde série lue à 1 rep ou plus (un zéro à la charge
  // d'un succès est une série ratée dans une séance qui a marché, pas un maximum du jour sous cette charge). `porte: false` (le calage) :
  // toute série de travail à 0 rep, sans historique. Rend `{ charge, n }` (la plus légère charge candidate qui passe, `n` séries à cette
  // charge) ou `null`.
  function zeroPartiel(series, opt) {
    var porte = !(opt && opt.porte === false);
    var lues = (series || []).filter(function (s) {
      return !!s && typeDe(s) !== 'echauffement' && !estHorsCalcul(s) && !estTest(s);
    });
    var succes = null;
    lues.forEach(function (s) {
      var r = lireNombre(s.reps), c = lireNombre(s.charge_kg);
      if (r !== null && r >= 1 && c !== null && (succes === null || c > succes)) succes = c;
    });
    var cands = [];
    lues.forEach(function (s) {
      if (!estZeroDeTravail(s) || estRecul(s)) return;   // R1 : un recul raté ne plafonne jamais (MOTEUR §9.42 bis)
      var c = lireNombre(s.charge_kg);
      if (porte && succes !== null && !(c > succes + 1e-9)) return;
      cands.push(c);
    });
    if (!cands.length) return null;
    var min = cands.reduce(function (m, c) { return c < m ? c : m; }, cands[0]);
    return { charge: min, n: cands.filter(function (c) { return Math.abs(c - min) < 1e-9; }).length };
  }
  // ⚠️ « UNE SÉRIE À 0 REP » (19/11/2026, MOTEUR §9.39 et §9.42 bis, « Une seule voix après un zéro ») : UNE LECTURE, ICI. Une série de TRAVAIL ou MANQUÉE
  // (le zéro saisi dans l'app est typé `echec`), à 0 rep lisible et à charge > 0 ; jamais une chauffe, un « Non, ne compte pas », un test, un recul ni une
  // mini-série (dégressive, rest-pause : leur type n'est pas `travail`). `zeroPartiel` (le plafond, l'historique) et la réaction en séance (`plan.js`) la lisent.
  // Une dégressive, un essai de test et (R1, 20/11/2026) un RECUL « manquée » gardent leur type (`Seance.marquerManquee`). Le recul est ADMIS ici : UNE seule
  // lecture du zéro en séance (sa réaction est toujours Z2, une phrase seule, `Moteur.reactionAuZero`) ; le plafond entre les séances (`zeroPartiel`) l'exclut.
  // 25/12/2026 — une série de travail où quelque chose est PASSÉ : 0 rep (l'essai raté d'un exercice jamais fait) ne dit pas « fait pour la première fois ».
  function travailPasse(s) { return estTravail(s) && lireNombre(s.reps) !== 0; }
  function estZeroDeTravail(s) {
    if (!s || typeDe(s) === 'echauffement' || estHorsCalcul(s) || estTest(s)) return false;
    if (lireNombre(s.reps) !== 0) return false;
    if (typeDe(s) !== 'travail' && typeDe(s) !== 'recul' && !estManquee(s)) return false;
    var c = lireNombre(s.charge_kg);
    return c !== null && c > 0;
  }
  // ══ QUI VOTE (chantier « Le coach en un fil », lot 3, principe P6, MOTEUR §9.13 bis) ═══════════════════════════════════════════════════════════════════════════
  // UNE table : « cette séance (ou ce pari, qui porte les drapeaux de sa séance) compte-t-elle pour CE lecteur ? ». Elle remplace les filtres `neutre` / `decharge` / `allegee` /
  // `jourSans` écrits à la main aux lecteurs. Un lecteur = la liste des drapeaux qui l'ÉCARTENT ; `vote` rend `true` quand aucun n'est posé (et pour une séance absente : la
  // garde `se &&` reste à l'appelant). Aucun comportement ne change : chaque ligne est le filtre qu'écrivait le lecteur.
  //   neutre    séance sans série dans la zone, « sans coach », « J'ai mal », ou séance légère PASSÉE d'un jour sans (`neutraliserLeZero`, `jourSansDe`)
  //   decharge  séance d'une semaine allégée acceptée (MOTEUR §9.22)
  //   allegee / jourSans  (sur un PARI) le pari de la décharge, le pari de la séance plus légère d'un jour sans (MOTEUR §9.46, I255)
  // La séance « fin ajustée à la forme » n'est PAS ici : `faits.parisRatesALaSuite` la reçoit en liste d'identifiants (`app.js`), elle ne se lit pas sur la séance.
  var QUI_VOTE = {
    palier:          ['neutre'],              // la charge de travail, la zone, le report, la dernière séance (vues et séances du contrat)
    compteur:        ['neutre', 'decharge'],  // le compteur de stagnation et le compte long
    jetonDuJourSans: ['neutre', 'decharge'],  // les séances lues (I152), la légère candidate, le relèvement du jeton
    repli:           ['neutre', 'decharge'],  // le repli de reprise
    ouvreUnJourSans: ['decharge'],            // un zéro en décharge n'ouvre rien (la décharge l'oublie)
    plafondDuZero:   ['decharge'],            // le plafond après un zéro ne se lit pas sur une décharge
    equilibres:      ['decharge'],            // les séances d'une routine comptées pour ta semaine
    paris:           ['allegee', 'jourSans']  // `Bilan.compteLe` : un pari tenu à peu de frais n'est pas une vérification
  };
  function vote(x, lecteur) {
    var ecarte = QUI_VOTE[lecteur];
    if (!ecarte) throw new Error('vote : lecteur inconnu « ' + lecteur + ' »');
    if (!x) return true;
    for (var i = 0; i < ecarte.length; i++) if (x[ecarte[i]] === true) return false;
    return true;
  }
  // ── LA SPÉCIALITÉ DU BUT (fiche de spécialité, 26/11/2026) ─────────────────────────────────────────────────────────────────
  // Ce que le but d'entraînement change, à UN SEUL endroit. Elle CHOISIT (un gabarit, des reps de programme, des zones de bloc, un traitement
  // de la série ratée), elle ne recalcule rien : ce sont les fonctions du coach qui décident. Une valeur inconnue, vide ou absente : la fiche
  // `sans_reponse` (rien n'est deviné). La CLÉ rendue reste celle de la personne : le fondement du pari (I40) écrit `null`, jamais `les_deux`.
  // Les invariants (R4, I148, I125, I100, I40) gardent leur littéral ; `Profil.OBJECTIFS` (la liste de la base) aussi. La table de vérité du test
  // (`v2-specialite.test.js`) fixe chaque case une fois.
  //   programme   gabarit (`corps_entier` · `familles` · `standard` · `calisthenie`), reps [principal, secondaire, isolation], séries d'un principal,
  //               la pause, la carte des cycles, les ratios, la grosse série d'entretien « force »
  //   blocs       le menu des zones (`force` : Lourd et Mix ; `complet` : avec Hypertrophie ; les listes sont celles du moteur), zone du premier bloc, règle du suivant (`intensifier` · `alterner` · `mix`), grosse série cochée, grosse série d'un Hyp proposé
  //   mots        « comme le font les programmes de force » ; « En force, une série de plus aide peu. »
  //   seance      `proteger` { barre, autre } : `charge` (la 1re série ne baisse pas pour un écart de moins d'une rep) · `volume` (on baisse dès le bas
  //               de la zone) · `rien` ; `prudente` (garde 2, rappel « J'ai mal ») ; `protegee` (population protégée)
  //   chauffes    `douces` ; habiletes ; semaineDeForme
  //   serieDePlusEnMix  vrai pour Muscle seul : la série de plus vaut aussi en Mix (6-8) ; Lourd (3-5) n'en reçoit jamais
  //   reculs  `conseille` (le coach le propose, jamais préécrit : Force et Les deux, pratiquants confirmés sur les barres principales) · null (jamais proposé : Muscle, Calisthénie, Forme, sans objectif, même avec Force gardée en entretien : séries égales) ; 18/12/2026, la carte « séries plus légères » (MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent »)
  //   changerAuPoint     faux pour Forme seulement : au point des 8 semaines, le coach propose de lui-même de changer un exercice (25/12/2026, `THPoint`).
  //   effortAuFilDuBloc  vrai pour Force, Muscle et Les deux : l'option « l'effort monte sur le bloc » peut leur être proposée (25/12/2026, specs/deltas/2026-12-25-effort-sur-un-bloc.md) ; jamais Forme, Calisthénie, sans objectif
  //   remplacerParLeMateriel  `{ mouvements, ordre }` ou null : dans « Remplacer » d'un de ces mouvements, les exercices JAMAIS faits se rangent par matériel dans cet ordre (20/12/2026, Force : la barre d'abord, puis l'haltère, puis le reste ; la spécificité du geste, Haugen 2023 ; l'historique de la personne garde la priorité, X08)
  //   isolationsEnPlus vrai pour Muscle et Les deux : l'écran facultatif « Des exercices en plus ? » (23/12/2026 ; table `ISOLATIONS_EN_PLUS`, reco `THReco`)
  //   supersetsAuProgramme  vrai pour Force, Muscle et Les deux : la question « Enchaîner des exercices ? » à la création du programme (23/12/2026 ; `profiles.supersets`, `Generateur.associer`) ; jamais le débutant (`Profil.supersetsPourConstruire`)
  //   pistesDeBlocage  vrai pour Force, Muscle et Les deux : à un exercice qui stagne, une question facultative « où ça lâche ? » puis un échange de six semaines (20/12 et 26/12/2026, décisions d'Aurélien ; `THOuCaLache`) ; jamais pour le débutant, Forme, Calisthénie
  //   testParDefaut  la façon proposée d'abord en semaine de mesure : `max` (« Viser mon max ») · `serie` (« Série de mesure ») ; le choix de la personne prime (27/11/2026, Forme seule)
  // ── 18/12/2026 — LA RECO DU COACH PAR SPÉCIALITÉ (`reco.js`, décision d'Aurélien : « sur chaque choix, la reco du coach selon le profil ») ──────────
  //   reco.seances  les séances par semaine conseillées, par NIVEAU (`debutant` = moins d'un an, `intermediaire` = 1 à 3 ans, `avance` = 3 ans et plus) :
  //                 `{ cles: [nombres], raison, sources: [clés de Moteur.SOURCES] }`, ou `null` quand aucune source lue ne tranche (jamais devinée).
  //                 Rien n'est écrit en dur dans `reco.js` : il lit cette fiche. Sources : ACSM 2009 (position stand : novice 2-3, intermédiaire 3-4,
  //                 avancé 4-6), coachs lus (RECHERCHE-REPARTITION-SEANCES-14-12), Schoenfeld 2018 et Ralston 2018 (la fréquence change peu à volume égal).
  var CLES_DEBUTANT = Object.freeze([2, 3]), CLES_FORCE = Object.freeze([3, 4]), CLES_MUSCLE_INTERMEDIAIRE = Object.freeze([3, 4]), CLES_MUSCLE_AVANCE = Object.freeze([4, 5, 6]), CLES_FORME = Object.freeze([2, 3]);
  var RAISON_DEBUTANT = 'Tu commences : ' + plageDeSeances(CLES_DEBUTANT) + ' séances par semaine suffisent pour apprendre les mouvements et récupérer entre deux.';
  // « 3 à 4 » : la plage écrite d'une liste de séances conseillées, LUE sur `cles` (la phrase ne recopie jamais la borne).
  function plageDeSeances(cles) { return cles[0] + ' à ' + cles[cles.length - 1]; }
  var SEANCES_DEBUTANT = Object.freeze({ cles: CLES_DEBUTANT, raison: RAISON_DEBUTANT, sources: Object.freeze(['reco.seances.acsm', 'reco.seances.debutant']) });
  var SEANCES_FORCE = Object.freeze({ cles: CLES_FORCE,
    raison: 'Pour la force, ' + plageDeSeances(CLES_FORCE) + ' séances par semaine : chaque mouvement de barre revient environ 2 fois. À volume égal, la fréquence change peu la force.',
    sources: Object.freeze(['reco.seances.force', 'reco.seances.frequence']) });
  var SEANCES_CONSEILLEES = Object.freeze({
    force: Object.freeze({ debutant: SEANCES_DEBUTANT, intermediaire: SEANCES_FORCE, avance: SEANCES_FORCE }),
    les_deux: Object.freeze({ debutant: SEANCES_DEBUTANT, intermediaire: SEANCES_FORCE, avance: SEANCES_FORCE }),
    muscle: Object.freeze({
      debutant: SEANCES_DEBUTANT,
      intermediaire: Object.freeze({ cles: CLES_MUSCLE_INTERMEDIAIRE,
        raison: 'Pour le muscle à ton niveau, ' + plageDeSeances(CLES_MUSCLE_INTERMEDIAIRE) + ' séances par semaine : chaque muscle passe au moins 2 fois. À volume égal, la différence entre 3 et 5 séances reste petite.',
        sources: Object.freeze(['reco.seances.acsm', 'reco.seances.muscle', 'reco.seances.frequence']) }),
      avance: Object.freeze({ cles: CLES_MUSCLE_AVANCE,
        raison: 'Pour le muscle à ton niveau, ' + plageDeSeances(CLES_MUSCLE_AVANCE) + ' séances par semaine : chaque muscle passe au moins 2 fois. À volume égal, la différence entre ' + CLES_MUSCLE_AVANCE[0] + ' et ' + CLES_MUSCLE_AVANCE[CLES_MUSCLE_AVANCE.length - 1] + ' séances reste petite.',
        sources: Object.freeze(['reco.seances.acsm', 'reco.seances.muscle', 'reco.seances.frequence']) }) }),
    forme: Object.freeze((function () {
      var f = Object.freeze({ cles: CLES_FORME, raison: 'Pour la forme, ' + plageDeSeances(CLES_FORME) + ' séances par semaine en corps entier suffisent.', sources: Object.freeze(['reco.seances.acsm']) });
      return { debutant: SEANCES_DEBUTANT, intermediaire: f, avance: f };
    })()),
    calisthenie: Object.freeze({ debutant: SEANCES_DEBUTANT, intermediaire: null, avance: null }),
    sans_reponse: Object.freeze({ debutant: SEANCES_DEBUTANT, intermediaire: null, avance: null })
  });
  var RIEN_PROTEGE = Object.freeze({ barre: 'rien', autre: 'rien' });
  // 23/12/2026 — LA PHRASE DE L'ANNÉE (specs/deltas/2026-12-23-phrase-du-but-dans-le-bilan.md) : ce qui suit « Ton année » et « ≈ 11 jours entiers ».
  // `barre` : la phrase nomme la barre, donc elle ne se dit qu'à qui en a touché une dans l'année (`suiteDeLAnnee`).
  var SERIE_APRES_SERIE = Object.freeze({ suite: ', série après série', barre: false });
  var SOUS_LA_BARRE = Object.freeze({ suite: ' sous la barre', barre: true });
  // `chargeAvantLesReps` (19/12/2026) : { barre, autre } — la progression par la CHARGE, reps fixes, au lieu des reps d'abord (C6) ; `barre` = barre principale (plancherDeBarre ≠ null), comme `seance.proteger`.
  var RIEN_CHARGE_AVANT = Object.freeze({ barre: false, autre: false });
  // 23/12/2026 — LES REPS AU POIDS DU CORPS (specs/deltas/2026-12-23-poids-du-corps.md) : une fourchette large qui sert de BORNES, jamais de cible. `bas` : en
  // dessous, une version plus facile ; `haut` : une version plus dure ; `plafond` : quand il n'y a rien de plus dur. Des conventions de coachs, jamais une étude.
  function repsDuCorps(bas, haut, plafond) { return Object.freeze({ bas: bas, haut: haut, plafond: plafond }); }
  // Une NÉGATIVE (la seule descente, 3 à 5 secondes) : 3 à 5 reps pour tous les buts, une pratique de coachs (specs/deltas/2026-12-23-combien-de-tractions.md).
  var REPS_D_UNE_NEGATIVE = repsDuCorps(3, 5, 5);
  function estUneNegative(slug) { return /(^|_)negati(f|ve)s?(_|$)/.test(String(slug || '')); }

  // 26/12/2026 (specs/deltas/2026-12-26-exercices-selon-le-profil.md) — CE QUE LE COACH NE MET PAS D'OFFICE, selon la personne. UNE source, lue partout où le coach choisit
  // lui-même (création, changement proposé, marche suivante, version plus facile, place d'un exercice qui ne va pas). « Pas d'office » n'est jamais « interdit » : la liste que la
  // personne ouvre montre tout. Les PROPRIÉTÉS d'un exercice (des faits du catalogue, jamais un profil), puis pour qui chacune compte.
  var PROPRIETES = Object.freeze({
    corps_lourd: ['tractions', 'releve_de_genoux_suspendu', 'rowing_inverse'],   // 60-6, S3
    appui_reduit: ['split_squat_bulgare_poids_du_corps', 'squat_une_jambe_banc', 'squat_decline_une_jambe', 'step_up_peterson', 'step_up_poliquin', 'step_down_excentrique', 'pistol_squat', 'pistol_squat_leste', 'squat_crevette'],
    appui_reduit_charge: ['split_squat_bulgare', 'split_squat_bulgare_barre', 'split_squat_bulgare_machine_smith', 'squat_bulgare_kettlebell', 'souleve_de_terre_une_jambe_haltere', 'souleve_terre_une_jambe_kettlebell'],
    tete_en_bas: ['pompes_pike', 'pompes_pike_surelevees', 'pompes_equilibre_mur', 'pompes_equilibre_libre'],
    epaule_en_arriere: ['dips_banc', 'dips_banc_lestes'],   // 31/12/2026
    impact: ['burpee', 'burpee_dessus_barre', 'burpee_sans_pompe', 'burpee_saut_box', 'fente_sautee', 'pompes_claquees', 'saut_box', 'saut_longueur_sans_elan', 'saut_pieds_joints_lateral', 'saut_profondeur',
             'saut_vertical', 'sauts_groupes', 'sauts_haies', 'squat_saute', 'squat_saute_leste_haltere', 'tractions_sautees', 'corde_a_sauter', 'corde_sauter_double_tour', 'bonds_lateraux', 'jumping_jack'],
    technique: ['arrache_barre', 'arrache_force_barre', 'arrache_haltere', 'arrache_kettlebell', 'arrache_muscle_barre', 'arrache_suspension_barre', 'epaule_jete', 'epaule_jete_kettlebell', 'epaule_barre', 'epaule_haltere',
                'epaule_kettlebell', 'epaule_developpe_barre', 'epaule_developpe_haltere', 'epaule_developpe_kettlebell', 'epaule_force_barre', 'epaule_force_suspension_barre', 'epaule_suspension_barre', 'equilibre_arrache_barre',
                'jefferson_curl_barre', 'jete_barre', 'jete_fendu_barre', 'jete_force_barre', 'push_press_barre', 'push_press_haltere', 'releve_turc_kettlebell', 'souleve_de_terre_prise_arrache_barre', 'squat_overhead_barre',
                'swing_haltere', 'swing_kettlebell', 'swing_un_bras_kettlebell', 'thruster_barre', 'thruster_haltere', 'thruster_kettlebell', 'tirage_arrache_barre', 'devil_press_haltere', 'muscle_up_kipping']
  });
  // Pour qui (`qui` : `Profil.quiPourLeCoach`). `habiletes` : le but en travaille (Calisthénie), son départ se lit sur les échelles, où une traction ou un rowing inversé est une marche.
  var PAS_D_OFFICE = Object.freeze({
    impact: function () { return true; },
    technique: function () { return true; },
    habilete: function (q) { return q.habiletes !== true; },
    corps_lourd: function (q) { return q.debutant === true && q.habiletes !== true; },
    appui_reduit: function (q) { return q.plus65 === true; },
    appui_reduit_charge: function (q) { return q.plus65 === true || q.debutant === true; },
    descente: function (q) { return q.plus65 === true; },
    epaule_en_arriere: function (q) { return q.plus65 === true; },   // le bras chargé loin derrière le corps : convention prudente, sans étude ; jamais dite à l'écran
    personnel: function () { return true; },   // ajouté par la personne : c'est elle qui le met, jamais le coach
    tete_en_bas: function (q) { return q.plus65 === true; }   // convention prudente, sans source ; jamais dite à l'écran
  });
  function proprietesDe(slug, fiche) {
    var p = Object.keys(PROPRIETES).filter(function (k) { return PROPRIETES[k].indexOf(slug) >= 0; });
    if (estUneNegative(slug) || /^leg_curl_nordique/.test(slug)) p.push('descente');   // le nordique est presque toute une descente, sans être une « négative » (ses reps ne se bornent pas)
    if (fiche && fiche.habilete) p.push('habilete');
    if (estPersonnel(fiche || { slug: slug })) p.push('personnel');
    return p;
  }
  // La raison (une clé, jamais dite à l'écran) pour laquelle le coach ne met pas `slug` d'office, ou `null`. `connu` : la personne l'a déjà fait, choisi ou déclaré ; il passe toujours.
  function pasDOffice(slug, qui, fiche, connu) {
    if (connu === true || !qui) return null;
    return proprietesDe(slug, fiche).filter(function (k) { return PAS_D_OFFICE[k](qui); })[0] || null;
  }
  // 26/12/2026 — en DESCENDANT d'un exercice que la personne fait (`depuis`) : une propriété qu'il a déjà ne compte plus contre la version plus facile (l'équilibre au mur a déjà la tête en
  // bas, le pistol est déjà sur une jambe). Seulement pour descendre : la marche suivante et la création lisent `pasDOffice`.
  function pasDOfficePourDescendre(slug, qui, fiche, connu, depuis, ficheDepuis) {
    if (connu === true || !qui) return null;
    var deja = proprietesDe(depuis, ficheDepuis);
    return proprietesDe(slug, fiche).filter(function (k) { return PAS_D_OFFICE[k](qui) && deja.indexOf(k) < 0; })[0] || null;
  }
  // Ce qui prend la place d'un exercice écarté, dans l'ordre : le même travail, plus stable ou plus réglable. Sans entrée : la suite de la liste du coach.
  var RELAIS = Object.freeze({
    pompes_pike: ['developpe_epaules_elastique'],
    split_squat_bulgare: ['squat_goblet_haltere', 'fente_arriere_haltere'],
    split_squat_bulgare_poids_du_corps: ['fente_arriere'],
    traction_negative: ['traction_assistee', 'tractions_elastique'],
    dips_negatif: ['dips_torse_assiste', 'dips_torse_elastique']
  });
  // Une liste du coach pour CETTE personne : chaque exercice écarté laisse sa place à ses relais.
  function listePourElle(slugs, qui, connu) {
    var sortie = [];
    slugs.forEach(function (s) {
      var ici = pasDOffice(s, qui, null, connu(s)) ? RELAIS[s] || [] : [s];
      ici.forEach(function (x) { if (sortie.indexOf(x) < 0 && (x === s || slugs.indexOf(x) < 0)) sortie.push(x); });
    });
    return sortie;
  }
  // 24/12/2026 (maquette validée par Aurélien) — CE QUE CHAQUE BUT VEUT DIRE : `qui` (pour qui, toujours visible) et `programme` (ce que ça change, sous
  // le but touché). Une seule source, lue par le questionnaire et par la feuille du Profil. Chaque phrase doit rester vraie pour un débutant.
  function explique(qui, programme) { return Object.freeze({ qui: qui, programme: programme }); }
  function fiche(f) {
    return Object.freeze({ explique: f.explique || null, programme: Object.freeze(Object.assign({}, f.programme, { reps: Object.freeze(f.programme.reps.slice()) })), blocs: Object.freeze(f.blocs),
      mots: Object.freeze(f.mots), annee: f.annee, seance: Object.freeze(f.seance), chauffes: Object.freeze(f.chauffes), habiletes: f.habiletes, semaineDeForme: f.semaineDeForme,
      testParDefaut: f.testParDefaut, repsDuCorps: f.repsDuCorps, dechargeFacultative: f.dechargeFacultative === true, debutantParSeance: f.debutantParSeance === true, chargeAvantLesReps: f.chargeAvantLesReps || RIEN_CHARGE_AVANT,
      serieDePlusEnMix: f.serieDePlusEnMix === true, reculs: f.reculs || null, effortAuFilDuBloc: f.effortAuFilDuBloc === true, changerAuPoint: f.changerAuPoint === true, remplacerParLeMateriel: f.remplacerParLeMateriel || null, famillesDePriorite: Object.freeze(f.famillesDePriorite || ['muscle', 'figure', 'exercice']), pistesDeBlocage: f.pistesDeBlocage === true, isolationsEnPlus: f.isolationsEnPlus === true, supersetsAuProgramme: f.supersetsAuProgramme === true, seanceSeule: f.seanceSeule, reco: Object.freeze({ seances: f.reco && f.reco.seances ? f.reco.seances : null }), categoriesPrincipales: Object.freeze((f.categoriesPrincipales || ['force']).slice()) });
  }
  // 25/12/2026 — « LE COACH TE PROPOSE UNE SÉANCE » (specs/deltas/2026-12-25-seance-proposee.md) : les zones que chaque but propose, sans programme en cours (`libre`) et avec
  // (`programme`). `simple` : celles d'un débutant et des 65 ans et plus (absent : les mêmes). `assistance` : { avec, quand } — ces zones-là se prennent dans la semaine du but
  // `avec`, sans les barres du programme ; `quand` : 'toujours', ou 'programme' (seulement avec un programme en cours). `noms` : un autre mot pour une zone.
  function seanceSeule(o) { return Object.freeze({ libre: Object.freeze(o.libre), programme: Object.freeze(o.programme), simple: o.simple ? Object.freeze(o.simple) : null, assistance: o.assistance || null, noms: Object.freeze(o.noms || {}) }); }
  var SEULE_MUSCLE = seanceSeule({ libre: ['haut', 'bas', 'pousser', 'tirer', 'tout'], programme: ['haut', 'bas', 'pousser', 'tirer'] });
  function seuleAvecBarres(quand) { return seanceSeule({ libre: ['tout', 'haut', 'bas'], programme: ['haut', 'bas'], assistance: Object.freeze({ avec: 'muscle', quand: quand }) }); }
  // Les mouvements lourds d'un programme de force (`exercises.mouvement`) : à la barre, une séance à côté du programme n'y touche pas (le roumain compris).
  var MOUVEMENTS_DU_PROGRAMME = Object.freeze(['squat', 'developpe_couche', 'souleve_de_terre', 'jambes_tendues']);
  function estUneBarreDuProgramme(fiche) { return !!fiche && fiche.equipement === 'barre' && MOUVEMENTS_DU_PROGRAMME.indexOf(fiche.mouvement) >= 0; }
  var NEUTRE = { changerAuPoint: true, seanceSeule: SEULE_MUSCLE, mots: { deForce: false }, annee: SERIE_APRES_SERIE, repsDuCorps: repsDuCorps(4, 12, 30), chauffes: { douces: false }, habiletes: false, semaineDeForme: false, testParDefaut: 'max', dechargeFacultative: false, debutantParSeance: false, serieDePlusEnMix: false, pistesDeBlocage: false, isolationsEnPlus: false, supersetsAuProgramme: false };
  // `programme.jourDeBarre` (30/12/2026) : les jours par semaine qu'une grande barre garde quand la limite de temps fait retirer des exercices (coachs de force : le squat et le couché
  // deux fois, le soulevé une fois suffit souvent). `programme.petitsSiPresse` : les groupes dont ce but se passe d'abord quand le temps manque.
  var JOURS_DE_BARRE = Object.freeze({ squat_barre: 2, developpe_couche_barre: 2 });
  // `programme.volume` (23/12/2026) : comment la construction règle les séries de la semaine. 'cibles' : une plage par muscle, au choix de la personne
  // (`THCibles`) ; 'socle' : la table du gabarit est un MINIMUM, les séries montent ensuite vers les mêmes plages jusqu'au temps déclaré ; absent : la table seule.
  // `programme.equilibre` : le tirage et la poussée (I303) sont exigés de la construction, pas seulement affichés.
  var SPECIALITES = Object.freeze({
    force: fiche(Object.assign({}, NEUTRE, {
      explique: explique('Tu veux soulever plus lourd au squat, au développé couché et au soulevé de terre.',
        'Si tu as une barre, ces trois mouvements reviennent dans la semaine, surtout en séries courtes et lourdes (3 à 5 reps). Sur ces barres, c’est la charge qui monte, les reps ne changent pas.'),
      annee: SOUS_LA_BARRE,
      repsDuCorps: repsDuCorps(3, 8, 12),
      pistesDeBlocage: true,
      supersetsAuProgramme: true,
      reco: { seances: SEANCES_CONSEILLEES.force },
      seanceSeule: seuleAvecBarres('toujours'),
      reculs: 'conseille',
      effortAuFilDuBloc: true,   // 25/12/2026 — l'effort monte sur le bloc, en option, dans ses phases comprises
      // 20/12/2026 (Aurélien, après recherche : Haugen 2023, Dave Tate) — en Force, « Remplacer » un squat, un couché ou un soulevé propose la barre avant l'haltère, puis le reste.
      remplacerParLeMateriel: Object.freeze({ mouvements: Object.freeze(['squat', 'developpe_couche', 'souleve_de_terre']), ordre: Object.freeze(['barre', 'haltere']) }),
      programme: { gabarit: 'familles', reps: [5, 7, 12], seriesPrincipal: 4, pause: true, cycles: true, ratios: true, entretienForce: false, barreEnPriorite: true,
        jourDeBarre: JOURS_DE_BARRE, petitsSiPresse: Object.freeze(['deltoide_lateral', 'deltoide_posterieur', 'mollets', 'biceps']) },
      blocs: { menu: 'force', premier: 'lourd', suivant: 'intensifier', grosseParDefaut: false, grosseSurHypProposee: false },
      // 17/12/2026 (Q22, décision d'Aurélien) — le débutant en Force monte d'un cran à chaque séance réussie (Rippetoe, Helms), au lieu du test d'une série.
      debutantParSeance: true,
      famillesDePriorite: ['exercice', 'muscle', 'figure'],   // 26/12/2026 — « Ma priorité » : ce qui va avec ce but s'ouvre en premier
      // 19/12/2026 — la Force progresse par la CHARGE, reps fixes, à tout niveau (5/3/1, Texas, GZCLP, RTS) : les reps d'abord (C6) ne la concernent pas.
      chargeAvantLesReps: Object.freeze({ barre: true, autre: false }),
      mots: { deForce: true }, seance: { proteger: Object.freeze({ barre: 'charge', autre: 'charge' }), prudente: false, protegee: false } })),
    muscle: fiche(Object.assign({}, NEUTRE, {
      explique: explique('Tu veux prendre du muscle, partout ou là où tu veux.',
        'Des exercices pour tout le corps, le plus souvent en séries de 8 à 15 reps. Au fil des séances, tu montes en reps, puis en charge.'),
      pistesDeBlocage: true,
      supersetsAuProgramme: true,
      isolationsEnPlus: true,
      reco: { seances: SEANCES_CONSEILLEES.muscle },
      programme: { gabarit: 'standard', reps: [8, 9, 12], seriesPrincipal: 3, pause: false, cycles: false, ratios: false, entretienForce: true, formats: 'muscle', volume: 'cibles', equilibre: true },
      blocs: { menu: 'complet', premier: 'mix', suivant: 'alterner', grosseParDefaut: false, grosseSurHypProposee: false },
      // 15/12/2026 — le muscle sous 3 ans n'a pas besoin d'une décharge structurée (Bell 2025) : la carte de la décharge prévue propose « Continuer » d'abord.
      dechargeFacultative: true,
      // 17/12/2026 (décisions 47, 56, 68, 69) — « toute zone 6-8 en Muscle » : la série de plus vaut en Mix (6-8) pour ce but seulement.
      serieDePlusEnMix: true,
      effortAuFilDuBloc: true,
      seance: { proteger: Object.freeze({ barre: 'volume', autre: 'volume' }), prudente: false, protegee: false } })),
    les_deux: fiche(Object.assign({}, NEUTRE, {
      explique: explique('Tu veux les deux dans la même semaine.',
        'Comme pour le muscle, avec en plus des séries lourdes (3 à 5 reps) sur les grandes barres, si tu en as : squat, développé couché, soulevé de terre. Sur ces séries, c’est la charge qui monte.'),
      annee: SOUS_LA_BARRE,
      pistesDeBlocage: true,
      supersetsAuProgramme: true,
      isolationsEnPlus: true,
      reco: { seances: SEANCES_CONSEILLEES.les_deux },
      seanceSeule: seuleAvecBarres('programme'),
      // 19/12/2026 — les barres principales de « Les deux » suivent la charge comme en Force (powerbuilding : force sur les barres, reps sur le reste).
      chargeAvantLesReps: Object.freeze({ barre: true, autre: false }),
      programme: { gabarit: 'familles', reps: [5, 9, 12], seriesPrincipal: 4, pause: false, cycles: true, ratios: true, entretienForce: false, barreEnPriorite: true, volume: 'socle', equilibre: true, jourDeBarre: JOURS_DE_BARRE },
      blocs: { menu: 'complet', premier: 'lourd', suivant: 'intensifier', grosseParDefaut: false, grosseSurHypProposee: false },
      reculs: 'conseille', effortAuFilDuBloc: true, famillesDePriorite: ['exercice', 'muscle', 'figure'],
      mots: { deForce: true }, seance: { proteger: Object.freeze({ barre: 'charge', autre: 'volume' }), prudente: false, protegee: false } })),
    forme: fiche(Object.assign({}, NEUTRE, {
      explique: explique('T’entretenir avec la muscu, à ton rythme, à tout âge.',
        'Des machines, des haltères ou le poids de ton corps, selon ton matériel, environ 10 reps, et tu gardes toujours au moins 2 reps en réserve. En général, tout le corps à chaque séance. À partir de 65 ans, un exercice d’équilibre en plus.'),
      annee: Object.freeze({ suite: ' en mouvement', barre: false }), changerAuPoint: false,
      repsDuCorps: repsDuCorps(4, 15, 30),
      reco: { seances: SEANCES_CONSEILLEES.forme },
      seanceSeule: seanceSeule({ libre: ['tout'], programme: ['tout'] }),
      // 26/12/2026 (maquette validée par Aurélien) — `cardio` : ce qu'un programme neuf ajoute en fin de séance, là où il reste la place. Facultatif.
      programme: { gabarit: 'corps_entier', reps: [9, 12, 15], seriesPrincipal: 3, pause: false, cycles: false, ratios: false, entretienForce: false, formats: 'forme',
        cardio: Object.freeze({ minutes: 10 }) },
      blocs: { menu: 'force', premier: 'mix', suivant: 'mix', grosseParDefaut: false, grosseSurHypProposee: false },
      seance: { proteger: RIEN_PROTEGE, prudente: true, protegee: true }, chauffes: { douces: true }, semaineDeForme: true, testParDefaut: 'serie',
      // 17/12/2026 (Aurélien) — pour Forme, le cardio et la mobilité SONT le programme : aucune page « hors objectif » pour eux.
      categoriesPrincipales: ['force', 'sorties', 'sports', 'mobilite'],
      // 18/12/2026 (T02 Q10 A, 16/12) : « Continuer » par défaut pour Forme aussi, sous 3 ans (Force et Les deux gardent « Décharge », Q11 A).
      dechargeFacultative: true })),
    calisthenie: fiche(Object.assign({}, NEUTRE, {
      explique: explique('Tractions, dips, pompes et figures, avec le poids de ton corps.',
        'Tu ajoutes des reps, puis, vers 8, je te propose une version plus dure. Si tu vises une figure, comme le front lever, elle ouvre des séances.'),
      annee: Object.freeze({ suite: ' au poids du corps', barre: false }), famillesDePriorite: ['figure', 'exercice', 'muscle'],
      repsDuCorps: repsDuCorps(4, 8, 12),
      reco: { seances: SEANCES_CONSEILLEES.calisthenie },
      // Le créateur y mêle tirer et pousser le même jour : les séparer demanderait une autre semaine.
      seanceSeule: seanceSeule({ libre: ['tout', 'haut', 'bas'], programme: ['tout', 'haut', 'bas'], simple: ['tout'], noms: { bas: 'Jambes' } }),
      // `reps` : un reste, lu nulle part (son gabarit ne les lit pas ; le test le prouve)
      // 24/12/2026 : le programme débutant le plus suivi (la Recommended Routine) donne 18 séries de tirage et de poussée ; le plafond de 12 vient de la musculation.
      programme: { gabarit: 'calisthenie', debutantSansPlafond: true, prioriteEnTete: true, reps: [8, 9, 12], seriesPrincipal: 3, pause: false, cycles: false, ratios: false, entretienForce: true },
      blocs: { menu: 'force', premier: 'mix', suivant: 'intensifier', grosseParDefaut: false, grosseSurHypProposee: false },
      seance: { proteger: RIEN_PROTEGE, prudente: false, protegee: false }, habiletes: true,
      // 17/12/2026 — la calisthénie : la force ET les figures sont le programme.
      categoriesPrincipales: ['force', 'figures'], dechargeFacultative: true })),
    sans_reponse: fiche(Object.assign({}, NEUTRE, {
      reco: { seances: SEANCES_CONSEILLEES.sans_reponse },
      programme: { gabarit: 'standard', reps: [8, 9, 12], seriesPrincipal: 3, pause: false, cycles: false, ratios: false, entretienForce: true, formats: 'muscle' },
      // 12/12/2026 (décision d'Aurélien) : « sans objectif » commence en Hypertrophie (8-10), plus en Mix ; Hypertrophie entre donc au menu (I37).
      blocs: { menu: 'complet', premier: 'hypertrophie', suivant: 'hypertrophie', grosseParDefaut: false, grosseSurHypProposee: false },
      seance: { proteger: RIEN_PROTEGE, prudente: false, protegee: false }, dechargeFacultative: true }))
  });
  // La clé de fiche : l'une des cinq, sinon `sans_reponse`. `hasOwnProperty` : « toString » ou « constructor » ne sont pas des buts.
  function cleDeSpecialite(objectif) {
    return typeof objectif === 'string' && objectif !== 'sans_reponse' && Object.prototype.hasOwnProperty.call(SPECIALITES, objectif) ? objectif : 'sans_reponse';
  }
  function specialiteDe(objectif) { return SPECIALITES[cleDeSpecialite(objectif)]; }
  // La suite de « Ton année » selon le but. `aLaBarre` : au moins une série de travail à la barre dans l'année (`bilan.aLaBarre`).
  function suiteDeLAnnee(objectif, aLaBarre) {
    var a = specialiteDe(objectif).annee;
    return (a.barre && !aLaBarre ? SERIE_APRES_SERIE : a).suite;
  }
  // 23/12/2026 — deux faits du matériel, lus par `Generateur.rangDuRemplacant` : ce qui se charge (dans l'ordre où l'app le range, faute de mieux ;
  // le reste, anneaux, sangles, élastiques, poids du corps, ne se charge pas), et les postes que plusieurs exercices partagent.
  var MATERIEL_QUI_CHARGE = Object.freeze(['machine', 'poulie', 'haltere', 'machine_smith', 'barre', 'kettlebell', 'disque']);
  var POSTES_PARTAGES = Object.freeze(['barre', 'machine_smith', 'poulie']);
  // Le RANG de matériel d'un remplaçant (20/12/2026) : `null` quand la fiche du but ne range pas par matériel OU que l'exercice remplacé n'est pas l'un de ses
  // mouvements ; sinon une fonction `slug -> rang` (la place du matériel dans `ordre`, les autres après). Lue par `Generateur.rangDuRemplacant` ; jamais un nom de but ici.
  function rangDuMaterielDeRemplacement(index, slugRemplace, objectif) {
    var r = specialiteDe(objectif).remplacerParLeMateriel;
    if (!r || r.mouvements.indexOf(mouvementDe(index, slugRemplace)) < 0) return null;
    return function (slug) {
      var e = index && index[slug] ? index[slug].equipement : null;
      var i = r.ordre.indexOf(e);
      return i < 0 ? r.ordre.length : i;
    };
  }
  // ══ LES PISTES DE BLOCAGE (20/12/2026, décision d'Aurélien : « les coachs regardent où la barre bloque ») ═══════════════════════════
  // Quand un barre principale stagne, UNE question facultative (« où ça lâche d'habitude ? », avec « Je ne sais pas ») puis une PISTE à
  // tester 4 à 6 semaines : jamais un diagnostic. SEULS les liens qu'une source nomme figurent ici ; un mouvement sans lien sourcé n'a
  // aucune question. Les sources sont des avis de coachs (Layne Norton, Greg Nuckols/SBS) : l'app le dit. Les muscles sont ceux du catalogue.
  // 23/12/2026 — « DES EXERCICES EN PLUS ? » (maquette validée par Aurélien le 20/12, règle d'utilité « renforce la logique ») : les petits muscles
  // qu'un programme construit ne travaille pas directement. UNE table de DONNÉES : jamais un nom de but ni de muscle dans la logique (`THReco`).
  //   cle       — la clé du choix ; famille — la PLACE du générateur (`generateur.js`, `MOTIFS`) ; zone — la zone de `Semaine.ZONES` dont une
  //               priorité rend l'exercice utile (`null` : aucune) ; facultatif — proposé même sans priorité, jamais « utile » ;
  //               utileSiAvance — utile à qui n'est pas débutant et s'entraîne `joursMin` fois par semaine ou plus ;
  //   series    — le plafond de séries par semaine : { debutant, autres } ; source — la clé du registre `Moteur.SOURCES`.
  // L'avant-bras, les trapèzes et les lombaires sont couverts par les tirages et le soulevé (Renaissance Periodization, Henselmans, Fisher 2013) :
  // ils ne deviennent « utiles » que si la personne les a mis en priorité ; les lombaires ne se proposent jamais (le soulevé les sollicite déjà).
  var ISOLATIONS_EN_PLUS = Object.freeze([
    Object.freeze({ cle: 'abdos', libelle: 'Abdominaux', famille: 'abdos', zone: 'abdos', facultatif: true, utileSiAvance: false, joursMin: 4,
      series: Object.freeze({ debutant: 4, autres: 8 }), source: 'reco.isolations.abdos',
      textes: Object.freeze({ utile: 'Tu as mis les abdos en priorité : un travail direct en plus de ton tronc habituel.', facultatif: 'Squat et soulevé travaillent déjà le tronc. À ajouter si tu veux plus de volume ou des abdos plus marqués.' }) }),
    Object.freeze({ cle: 'avant_bras', libelle: 'Avant-bras', famille: 'avant_bras', zone: 'bras', facultatif: false, utileSiAvance: false, joursMin: 4,
      series: Object.freeze({ debutant: 4, autres: 6 }), source: 'reco.isolations.avant_bras',
      textes: Object.freeze({ utile: 'Tu as mis les bras en priorité : les avant-bras en font partie.', pasUtile: 'Tes tirages les font déjà travailler.' }) }),
    Object.freeze({ cle: 'trapezes', libelle: 'Trapèzes', famille: 'trapezes', zone: 'dos', facultatif: false, utileSiAvance: false, joursMin: 4,
      series: Object.freeze({ debutant: 4, autres: 6 }), source: 'reco.isolations.trapezes',
      textes: Object.freeze({ utile: 'Tu as mis le dos en priorité : un travail direct des trapèzes en plus des tirages.', pasUtile: 'Rowings, tirages et soulevé les chargent déjà.' }) }),
    Object.freeze({ cle: 'arriere', libelle: 'Arrière d’épaule', famille: 'arriere', zone: 'epaules', facultatif: false, utileSiAvance: true, joursMin: 4,
      series: Object.freeze({ debutant: 4, autres: 8 }), source: 'reco.isolations.arriere',
      textes: Object.freeze({ utile: 'Les développés font beaucoup travailler l’avant de l’épaule : l’arrière l’équilibre.', pasUtile: 'Le rowing travaille déjà l’arrière d’épaule.' }) })
  ]);

  // ══ LES CATÉGORIES D'ACTIVITÉ (17/12/2026, décision d'Aurélien : « il y a notre objectif qu'on choisit, et le reste ») ══════════
  // UNE seule lecture, ici : la catégorie d'un exercice se déduit de sa `nature` et de sa `mesure` du catalogue (jamais d'une liste
  // de noms) ; ce qui est PRINCIPAL pour une personne se lit dans la fiche de spécialité (`categoriesPrincipales`), pour son objectif
  // ET pour ses objectifs en entretien. Le bilan lit ces deux fonctions : une catégorie hors objectif
  // ne prend pas de place au premier plan des médailles ; aucun cas à part pour le cardio.
  //   force (nature force) · sorties (cardio, mesure distance_temps : course, vélo, randonnée, natation…) · sports (cardio, mesure temps :
  //   escalade, tennis, boxe…) · figures (habileté : front lever, muscle-up…) · mobilité (yoga, étirements, pilates).
  function categorieDActivite(exo) {
    var n = exo && exo.nature;
    if (n === 'cardio') return exo.mesure === 'distance_temps' ? 'sorties' : 'sports';
    if (n === 'habilete') return 'figures';
    if (n === 'mobilite') return 'mobilite';
    return 'force';
  }
  function categoriesPrincipalesDe(objectifs) {
    var sortie = [];
    (Array.isArray(objectifs) && objectifs.length ? objectifs : [null]).forEach(function (o) {
      specialiteDe(o).categoriesPrincipales.forEach(function (k) { if (sortie.indexOf(k) < 0) sortie.push(k); });
    });
    return sortie;
  }
  // LA lecture que le plan applique aux séries validées de la séance en cours : la séance entière à zéro (charge connue > 0), sinon le zéro partiel.
  function zeroDeSeance(series, opt) {
    var z = seanceAZero(series);
    if (z !== null && z.charge !== null && z.charge > 0) return z;
    return zeroPartiel(series, opt);
  }
  // Le mot de l'étiquette d'une ligne : « à l'échec » (ambre) ou « manquée » ; `null` sinon.
  function motDEchec(serie) {
    if (estHorsCalcul(serie)) return 'hors calcul';   // 185 — la série « Non, ne compte pas » se dit, à part
    if (estTest(serie)) return 'test';                // 186 — la série de test se dit aussi
    if (estRecul(serie)) return lireNombre(serie.reps) === 0 ? 'plus légère · manquée' : 'plus légère';   // 193-1 — la série de recul se dit aussi ; R1 (20/11/2026) : un recul à 0 rep, « manquée »
    return estAEchec(serie) ? 'à l’échec' : (estManquee(serie) ? 'manquée' : null);
  }
  // ⚠️ 185 (v2_116, décision d'Aurélien du 29/10/2026) — « NON, NE COMPTE PAS » : UNE LECTURE, ICI. Une série `hors_calcul` reste
  // au journal et au détail de la séance (elle existe, elle a été faite ou tapée), mais n'est PAS une série de travail : ni
  // record, ni palier, ni niveau, ni cran voisin, ni pari, ni jeu — tout ce qui demande « est-ce du travail ? » passe par
  // `estTravail`, et le palier par `roleDuTag` (`palier.js`), qui lit la même marque. La personne l'a dit ; rien ne la déduit.
  function estHorsCalcul(serie) { return !!serie && serie.hors_calcul === true; }
  // 31/12/2026 (v2_214) — « AUTRE MACHINE » : UNE LECTURE, ICI. La série a été faite sur une autre machine que celle de la personne (autre salle, appareil remplacé) : ses kilos ne se
  // comparent pas. C'est une série de travail pour tout ce qui compte ce qui a été fait (volume, muscles, tonnage, jeu : `estTravail` reste vrai) ; elle ne fait ni record, ni base de
  // charge, ni pari, ni recul, ni courbe. La personne le dit ; rien ne le déduit.
  function estAutreMachine(serie) { return !!serie && serie.autre_machine === true; }
  // ⚠️ 186 (v2_117, décision d'Aurélien du 29/10/2026) — « SÉRIE DE TEST » : UNE LECTURE, ICI. Un max tenté, un single de test : la
  // personne le dit (menu ⋯ de la série, type `test`), rien ne le déduit. C'est UNE SÉRIE DE TRAVAIL pour tout ce qui compte ce qui
  // a été fait (records, maximum estimé, volume, jeu : `estTravail` reste vrai, « comme aujourd'hui »), mais elle ne décide JAMAIS
  // de la charge de travail : ni palier, ni habitude, ni cran voisin (`palier.js`, rôle `hors_palier`).
  function estTest(serie) { return !!serie && !estHorsCalcul(serie) && typeDe(serie) === 'test'; }
  // ⚠️ 193-1 (v2_120, MOTEUR §9.28) — « SÉRIE DE RECUL » : UNE LECTURE, ICI. Une série plus légère que la grosse série du jour, au repos
  // normal (powerbuilding : 150 × 4, puis 135 × 6-6-6). La personne la dit (routine, menu ⋯, plus tard le générateur) ; rien ne la
  // déduit. C'est UNE SÉRIE DE TRAVAIL pour tout ce qui compte ce qui a été fait (volume, records, maximum estimé, jeu, récap :
  // `estTravail` reste vrai), mais elle ne décide JAMAIS de la charge : ni palier, ni habitude, ni cran voisin, ni test
  // (`palier.js`, rôle `recul`), et la consigne ne la couvre pas (`seance.js` `couvertureSeance`).
  function estRecul(serie) { return !!serie && !estHorsCalcul(serie) && typeDe(serie) === 'recul'; }
  // ⚠️ 21/11/2026 (MOTEUR §9.32, I253) — « SÉRIE DE MESURE » : UNE LECTURE, ICI. La série de la semaine de mesure en mode « série » est la
  // série qui porte la MARQUE `sets.serie_de_mesure` (v2_1xx, NOT NULL DEFAULT false), posée par le seul geste « Ajouter ces lignes »
  // (`Seance.insererChauffes`), ET qui est une série de travail (`typeDe` : une série de mesure changée en chauffe par « Modifier » ne mesure
  // plus rien) qui compte. Ni sa place, ni sa réserve ne disent rien : avant, c'était `au_max_reserve` (une colonne d'« Au max », I251),
  // retirée de la lecture avec cette marque. Un seul lecteur de la mesure : `faitsDeTest` (plan.js), qui prend la PREMIÈRE série marquée
  // (deux appareils hors ligne peuvent en poser deux ; aucun index unique : son refus bloquerait la file).
  function estSerieDeMesure(serie) {
    return !!serie && typeDe(serie) === 'travail' && !estHorsCalcul(serie) && serie.serie_de_mesure === true;
  }
  // ⚠️ 196 (MOTEUR §9.33) — « REST-PAUSE » : UNE LECTURE, ICI, SANS COLONNE NI TYPE (« on ne stocke que l'observé »,
  // MODIFICATEURS-SERIE §2.2). Une série de travail suivie de lignes `degressive` à la MÊME charge : la première partie est la
  // série de travail (elle seule décide du palier : une mini-série à bout de souffle n'est pas une mesure de ta charge), les
  // mini-séries sont des dégressives (hors travail : le rest-pause compte pour UNE série), et l'écran les dit « rest-pause » avec
  // les reps cumulées à part. Rend, par index, `null` | `{ role: 'tete', cumul, parties }` | `{ role: 'mini' }`.
  function restPauseDe(series) {
    var liste = series || [], out = liste.map(function () { return null; });
    var tete = -1, cumul = 0, parties = 0;
    var fermer = function () {
      if (tete >= 0 && parties > 1) out[tete] = { role: 'tete', cumul: cumul, parties: parties };
      tete = -1; cumul = 0; parties = 0;
    };
    liste.forEach(function (s, i) {
      var c = s ? lireNombre(s.charge_kg) : null;
      if (estTravail(s)) {
        fermer();
        tete = i; cumul = lireNombre(s.reps) || 0; parties = 1;
        return;
      }
      if (tete >= 0 && s && typeDe(s) === 'degressive' && !estHorsCalcul(s) &&
          (s.rest_pause === true || (c !== null && c > 0 && c === lireNombre(liste[tete].charge_kg)))) {
        out[i] = { role: 'mini' };
        cumul += lireNombre(s.reps) || 0; parties++;
        return;
      }
      fermer();
    });
    fermer();
    return out;
  }
  // 196 (v2_126, MOTEUR §9.33) — « ACCENT ALLONGÉ » : l'exercice charge le muscle ÉTIRÉ (leg curl assis, extension au-dessus de la tête,
  // curl incliné…). Une préférence, jamais une obligation : le générateur et l'échange d'exercice la préfèrent à égalité, aucune
  // routine existante ne change. Une seule lecture, ici.
  // Les séries de travail d'une ligne de programme : ses séries et ses reculs. Une seule somme (24/12/2026), lue par le générateur, le validateur et les équilibres.
  function seriesDeLaLigne(l) { return (Number(l && l.series) || 0) + (Number(l && l.reculs) || 0); }
  // 25/12/2026 (fiche des machines) — LES MACHINES À DISQUES DONT LE PLATEAU PÈSE DÉJÀ LOURD À VIDE (presse inclinée : 53 kg chez Hammer Strength, 75,7 kg chez PureGym). La case KG n'y
  // compte que les disques : la première série d'un débutant se fait à 0. Une seule lecture (le calage la reçoit du plan).
  var PLATEAUX_LOURDS = ['presse_a_cuisses'];
  function plateauDejaLourd(slug) { return PLATEAUX_LOURDS.indexOf(slug) >= 0; }
  // Ce que pèse au moins ce plateau vide : du plus léger mesuré (53 kg), arrondi en dessous. Ne sert qu'à dire de combien le premier disque monte la charge (`Moteur.partDuCran`).
  var PLATEAU_VIDE_KG = 50;
  // Sur ces machines, 0 dans la case n'est pas le poids du corps, c'est le plateau vide : son nom, donné au formateur (`avecNoms`), ou `null`.
  var SANS_DISQUE = 'Sans disque';
  function nomsDuZero(slug) { return plateauDejaLourd(slug) ? { '0': SANS_DISQUE } : null; }
  function estAccentAllonge(fiche) { return !!fiche && fiche.accent_allonge === true; }
  // ⚠️ UN ESSAI DE TEST RATÉ (D-ST1, #727) garde son type `test` à 0 rep, pour que `faitsDeTest` le voie (I92/I93). Il n'est PAS une série de travail :
  // `estTravail` le rejette, comme avant #727 (où il devenait `echec` à 0 rep, que `estAEchec` écarte). Une seule lecture du raté, ici.
  // R1 (20/11/2026, MOTEUR §9.39 (6)) — le RECUL « manquée » garde son type lui aussi (`Seance.marquerManquee`) : à 0 rep il n'est pas non plus une série de
  // travail (hors volume, hors séries faites, hors jeu) — UN prédicat, jamais un cas par type. Son nom garde l'historique (#727).
  function estEssaiRate(serie) {
    return !!serie && !estHorsCalcul(serie) && (typeDe(serie) === 'test' || typeDe(serie) === 'recul') && lireNombre(serie.reps) === 0;
  }
  // La notion d'AVANT l'exclusion : une série qui PEUT être du travail, essai à 0 rep compris. Seule la question « 0 rep : tu l'as manquée ? » la lit.
  function estTravailOuEssai(serie) {
    return !!serie && !estHorsCalcul(serie) && (typeDe(serie) === 'travail' || typeDe(serie) === 'test' || typeDe(serie) === 'recul' || estAEchec(serie));
  }
  function estTravail(serie) { return estTravailOuEssai(serie) && !estEssaiRate(serie); }
  // 24/12/2026 — UNE LIGNE DE TRAVAIL N'EST PAS TOUJOURS DU TRAVAIL FAIT : `estTravail` dit le RÔLE de la ligne (la routine, la grille et le coach la lisent, 0 rep compris : c'est un essai),
  // `compteAuVolume` dit si elle compte dans ce qui a été fait. Une série à 0 rep n'en est pas : trois tractions à 0 comptaient trois séries de dos. Du temps passé (une tenue, le cardio) ou des reps vides : inchangés.
  // LA SÉANCE DU PROGRAMME QU'UNE SÉANCE A TENUE (24/12/2026, SOCIAL-V1 delta « Copier la séance ») : sa routine, sinon celle qu'une séance copiée remplace (le geste
  // `a_la_place`), sinon `null`. Pour « qu'est-ce qui suit ? » et « cette séance a-t-elle eu lieu ? » seulement. Ce qui se compare à la routine (écarts, zone,
  // statistiques) lit `routine_id` : la séance copiée n'a pas ses exercices.
  var A_LA_PLACE = 'a_la_place';
  function routineTenue(s) {
    if (!s) return null;
    if (s.routine_id) return s.routine_id;
    var g = (Array.isArray(s.gestes) ? s.gestes : []).filter(function (x) { return !!x && x.geste === A_LA_PLACE && !!x.routine; })[0];
    return g ? g.routine : null;
  }
  function compteAuVolume(serie) { return estTravail(serie) && (lireNombre(serie.reps) !== 0 || lireNombre(serie.duree_s) > 0); }
  // 23/12/2026 — LE RANG D'UNE SÉRIE EN MOTS, pour l'écran verrouillé : « série 3 sur 5 » (les séries de travail, comme le numéro de la
  // grille), « échauffement 1 sur 2 », « dégressive ».
  function rangEnMots(series, i) {
    var s = series[i], type = typeDe(s);
    if (type === 'degressive') return 'dégressive';
    var memes = type === 'echauffement' ? function (x) { return typeDe(x) === 'echauffement'; } : estTravail;
    if (!memes(s)) return 'série';
    return (type === 'echauffement' ? 'échauffement ' : 'série ') + series.slice(0, i + 1).filter(memes).length + ' sur ' + series.filter(memes).length;
  }
  // La série de travail DE LA ROUTINE : du travail qui n'est pas un recul (câblage P2, 12/12/2026 : l'expression `estTravail(s) && !estRecul(s)` s'écrivait
  // 17 fois). Les reculs se comptent à part (`reculsRoutine`) ; la décharge, la consigne et le volume de la ligne lisent celle-ci.
  function estTravailHorsRecul(serie) { return estTravail(serie) && !estRecul(serie); }
  // 24/12/2026 — UNE SÉRIE PRÉVUE « À L'ÉCHEC » EST UNE SÉRIE PRÉVUE. Tant que ses reps sont vides et qu'elle n'est pas validée, `estTravail` la rejette (elle ne se
  // distingue pas d'une tentative manquée) : la routine en comptait deux au lieu de trois. Tout ce qui demande « combien de séries sont PRÉVUES ? » (la routine, la
  // séance pas encore faite) lit `estTravailPrevu` ; « combien sont FAITES ? » lit `compteAuVolume`.
  function estEchecPrevu(serie) {
    return !!serie && typeDe(serie) === 'echec' && !serie.validee_a && lireNombre(serie.reps) === null;
  }
  function estTravailPrevu(serie) { return estTravailHorsRecul(serie) || estEchecPrevu(serie); }
  // La même, reculs compris : le volume qu'une routine prévoit pour un muscle (équilibres, relecture, semaine qui déraille).
  function estTravailPrevuAvecReculs(serie) { return estTravail(serie) || estEchecPrevu(serie); }
  // 16/12/2026 — LA SÉRIE LA PLUS LOURDE D'UNE LISTE (UNE fonction, lue par `faits.meilleureSerieDeTravail` ET par `bilans.js`). `liste` : des
  // `{ charge, reps, jour }` déjà choisis par l'appelant (série de travail, fenêtre) ; sont écartées une charge absente ou nulle et moins d'une
  // rep. La plus lourde ; à charge égale, celle qui a le plus de reps ; à égalité, la première en date (`AAAA-MM-JJ`). Rend `{ charge, reps, jour }`
  // ou `null`. Un fait : rien n'est formaté ni jugé ici.
  function serieLaPlusLourde(liste) {
    var best = null;
    (liste || []).forEach(function (x) {
      if (!x || typeof x.charge !== 'number' || !isFinite(x.charge) || x.charge <= 0 || typeof x.reps !== 'number' || !(x.reps >= 1)) return;
      if (!best || x.charge > best.charge || (x.charge === best.charge && (x.reps > best.reps || (x.reps === best.reps && x.jour < best.jour)))) {
        best = { charge: x.charge, reps: x.reps, jour: x.jour };
      }
    });
    return best;
  }
  // Le type TEL QU'ON LE LIT : `travail` pour une série à l'échec (1 rep et +), le type de la base sinon. Le plan
  // (`plan.js`) l'écrit sur chacune de ses lignes : aucun invariant ne compare `type_serie` à `'echec'`.
  // 193-1 : une série de recul se lit `recul` (elle est du travail, mais la consigne ne la couvre pas : ligne `hors`, comme une dégressive).
  function typeLu(serie) { return estRecul(serie) ? 'recul' : (estTravail(serie) ? 'travail' : typeDe(serie)); }
  // 24/12/2026 — les séries que la personne COMPTE à l'écran, d'après leur type lu : ordinaires, plus légères, à l'échec, une tentative manquée comprise (elle
  // est là, ni ajoutée ni retirée). Pas le volume (`compteAuVolume`) : le nombre que « Pourquoi » compare à la routine.
  function estSerieComptee(type) { return type === 'travail' || type === 'recul' || type === 'echec'; }

  // UN EXERCICE « FAIT » (PR 6, décision du 02/10/2026) : au moins une série
  // de travail, cardio compris — le tapis est un exercice fait. Un exercice où
  // l'on n'a fait que des chauffes ne l'est pas. Une seule fonction pour
  // Progression (« N exercices »), le profil (« déjà faits »), Mes exercices
  // et la carte de séance. Rend `{ slug: date }` : la date la plus récente de
  // ses séances quand `debutDe` (`{ session_id: debut }`) est donné, sinon
  // `true`.
  function exercicesFaits(series, debutDe) {
    var faits = {};
    (series || []).forEach(function (s) {
      if (!estTravail(s) || !s.exercise_slug) return;
      var d = debutDe ? debutDe[s.session_id] : true;
      if (!d) return;
      if (faits[s.exercise_slug] === undefined || (debutDe && d > faits[s.exercise_slug])) faits[s.exercise_slug] = d;
    });
    return faits;
  }

  // ── Formatage des unités ────────────────────────────────────────────────
  // Le séparateur décimal est la virgule. Jamais d'unité brute à l'écran.

  // ⚠️ LE FORMATEUR UNIQUE (consolidation, PR 7). Tout chiffre, toute date
  // affichée par l'app s'écrit ICI : `rendu.js` (`nombreFr`, `MOIS`, `mmss`,
  // `dateCourte`, `dateLongue`), `app.js` (`nombreGroupe`), `poids.js`
  // (`arrondi`), `calendrier.js` (les mois), `rejeu.js` (l'horodatage) en
  // avaient chacun une copie. La garde d'architecture refuse une virgule
  // décimale, une date `toLocale…` ou une liste de mois écrite ailleurs.

  // Arrondi SYMÉTRIQUE. `Math.round` arrondit −11,5 vers −11 et +11,5 vers
  // +12 : une prise de 1,15 kg s'afficherait « +1,2 » et une perte de 1,15 kg
  // « −1,1 ». On arrondit la valeur absolue et on repose le signe. Le résidu
  // du flottant (97,4 − 98,55 = −1,1499999999999915) est effacé AVANT.
  function arrondi(v, decimales) {
    var f = Math.pow(10, decimales === undefined ? 1 : decimales);
    var x = Math.round(v * f * 1e6) / 1e6;
    return (x < 0 ? -Math.round(-x) : Math.round(x)) / f;
  }

  function nombreTexte(v, decimales) {
    if (v === null || v === undefined || v === '') return '';
    var n = Number(v);
    if (!isFinite(n)) return '';
    return String(arrondi(n, decimales === undefined ? 2 : decimales)).replace('.', ',');
  }

  // 20/12/2026 (« Brancher tout ce qui est écrit en dur ») — UN SEUL LEXIQUE DES NOMBRES EN LETTRES, de un à dix. Il existait
  // quatre copies (moteur, plan, social, parcours), dont une s'arrêtait à six : « les undefined groupes » dès que sept
  // groupes avaient un verdict. Au-delà de dix, le nombre s'écrit en chiffres (`enLettres` rend `String(n)`), comme avant.
  // `genre` : 'f' pour « une rep, une séance », sinon le masculin « un groupe ». `depuisLettres` est l'inverse (« trois » → 3,
  // « une » → 1, « 4 » → 4) pour les gardes qui relisent une phrase ; `null` quand ce n'est pas un nombre.
  var NOMBRES_EN_LETTRES = Object.freeze(['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix']);
  var NOMBRE_EN_LETTRES_MAX = NOMBRES_EN_LETTRES.length - 1;
  function enLettres(n, genre) {
    var k = Number(n);
    if (!isFinite(k) || k !== Math.floor(k) || k < 1 || k > NOMBRE_EN_LETTRES_MAX) return String(n);
    return k === 1 && genre === 'f' ? 'une' : NOMBRES_EN_LETTRES[k];
  }
  function depuisLettres(mot) {
    var t = String(mot === undefined || mot === null ? '' : mot).trim();
    if (t === 'une') return 1;
    var i = NOMBRES_EN_LETTRES.indexOf(t);
    if (i > 0) return i;
    return /^\d+$/.test(t) ? Number(t) : null;
  }
  // 23/12/2026 — Une phrase TAPÉE par la personne, ses nombres en lettres réécrits en chiffres, composés compris (« quatre-vingt-quinze » → 95,
  // « cent cinq » → 105, « vingt et un » → 21). « un » et « une » seuls restent des mots (l'article). `texte` : sans accents ni majuscules.
  var DE_ONZE_A_SEIZE = ['onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  var DIZAINES = { vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, septante: 70, huitante: 80, octante: 80, nonante: 90 };
  function nombresEnChiffres(texte) {
    var jetons = String(texte || '').replace(/([a-z])-(?=[a-z])/g, '$1 - ').split(/( +)/).filter(function (j) { return j !== ''; });
    var mots = [];   // les mots, leur place dans `jetons` ; un tiret de liaison compte comme une espace
    jetons.forEach(function (j, i) { if (/\S/.test(j) && j !== '-') mots.push({ m: j.replace(/^(?:quatrevingts?|quatre-vingts?)$/, 'quatrevingt'), i: i }); });
    var unite = function (k) { var x = mots[k] && mots[k].m; return x === 'une' ? 1 : Math.max(0, NOMBRES_EN_LETTRES.indexOf(x || ' ')); };
    // De 1 à 19, puis de 1 à 99 : `{ v, n }`, la valeur et le nombre de mots lus.
    var petit = function (k) {
      var u = unite(k), h = DE_ONZE_A_SEIZE.indexOf(mots[k] && mots[k].m);
      if (h >= 0) return { v: 11 + h, n: 1 };
      if (u === 10 && unite(k + 1) >= 7 && unite(k + 1) <= 9) return { v: 10 + unite(k + 1), n: 2 };
      return u ? { v: u, n: 1 } : null;
    };
    var souscent = function (k) {
      var m = mots[k] && mots[k].m, d = null, n = 1;
      if (m === 'quatrevingt') d = 80;
      else if (m === 'quatre' && mots[k + 1] && /^vingts?$/.test(mots[k + 1].m)) { d = 80; n = 2; }
      else if (Object.prototype.hasOwnProperty.call(DIZAINES, m || '')) d = DIZAINES[m];
      if (d === null) return petit(k);
      var et = mots[k + n] && mots[k + n].m === 'et', p = petit(k + n + (et ? 1 : 0));
      // « vingt et un », « soixante et onze » ; « vingt et trois » sont deux nombres.
      if (!p || (et && p.v !== 1 && p.v !== 11) || (p.v >= 10 && d !== 60 && d !== 80)) return { v: d, n: n };
      return { v: d + p.v, n: n + (et ? 1 : 0) + p.n };
    };
    var estCent = function (k) { return !!mots[k] && /^cents?$/.test(mots[k].m); };
    for (var k = 0; k < mots.length;) {
      var a = estCent(k) ? { v: 1, n: 0 } : souscent(k), lu = null;
      if (a && estCent(k + a.n)) { var b = souscent(k + a.n + 1); lu = { v: a.v * 100 + (b ? b.v : 0), n: a.n + 1 + (b ? b.n : 0) }; }
      else if (a && !(a.n === 1 && a.v === 1)) lu = a;
      if (!lu) { k++; continue; }
      for (var j = mots[k].i; j <= mots[k + lu.n - 1].i; j++) jetons[j] = '';
      jetons[mots[k].i] = String(lu.v);
      k += lu.n;
    }
    return jetons.join('').replace(/ - /g, '-').replace(/([a-z\d]) - /g, '$1 ');
  }
  // Les mots d'un nombre (« une|deux|… »), pour une expression régulière qui relit une phrase écrite par `enLettres`.
  function motsDeNombresPourRegex() { return ['une'].concat(NOMBRES_EN_LETTRES.slice(1)).join('|'); }

  // 75 — Un nombre à DÉCIMALES FIXES : « 0,50 », « 1,04 » (un rapport de force s'écrit au centième, zéros compris).
  // Le même arrondi que `nombreTexte`, puis les zéros qui manquent.
  function nombreFixe(v, decimales) {
    var t = nombreTexte(v, decimales);
    if (t === '' || !decimales) return t;
    var i = t.indexOf(',');
    if (i < 0) { t += ','; i = t.length - 1; }
    while (t.length - i - 1 < decimales) t += '0';
    return t;
  }

  // Un nombre TEL QUEL (sans arrondi) : séparateur décimal français, et le
  // vrai signe moins (U+2212), jamais le trait d'union du clavier — une
  // assistance se note « −50 kg ».
  function nombreSigne(n) {
    return String(n).replace('.', ',').replace(/^-/, '\u2212');
  }

  // ══ UN SEUL FORMATEUR (MOTEUR §9.51 quater, I197 à I201) ═══════════════════════════════════════════════════════════
  //
  // Un nombre, un volume, un pourcentage, un jour, une durée : chacun s'écrit PAR UNE FONCTION, ICI. La garde d'architecture
  // refuse un suffixe « kg » ou « t » écrit à la main, un `Math.round(x * 10) / 10` d'affichage, un `getDate()` suivi d'un mois,
  // un « 1er » écrit ailleurs. ⚠️ ARRONDI D'AFFICHAGE ≠ ARRONDI DE CALCUL : ces fonctions rendent du TEXTE ; aucune ne rend un
  // nombre à un calcul (le pas d'une approche, les minutes d'un plan, la valeur d'un record gardent le leur).
  var NBSP_FORMAT = '\u00a0';
  var MOINS_FORMAT = '\u2212';
  // Un NOMBRE FINI lu tel quel (câblage P11 : 8 copies ailleurs, bilans, moteur, plan, objectif, palier, parcours, faits, poids, partage-image) : null,
  // undefined et '' donnent null, ce qui n'est pas fini aussi. Différent de `lireNombre` (qui lit « 12,5 » et les espaces d'un champ saisi).
  function nombreFini(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  // « 127,25 kg » : la virgule, l'arrondi symétrique, au plus 2 décimales (0,25 kg ne disparaît pas), l'espace insécable, le vrai
  // signe moins. `opt` : un nombre (les décimales) ou `{ decimales, fixe (garde les zéros), plus (écrit « + ») }`.
  function kgTexte(v, opt) {
    var n = nombreFini(v);
    if (n === null) return '';
    var o = typeof opt === 'number' ? { decimales: opt } : (opt || {});
    var d = o.decimales === undefined ? 2 : o.decimales;
    var a = arrondi(n, d);
    var t = o.fixe ? nombreFixe(Math.abs(a), d) : nombreTexte(Math.abs(a), d);
    return (a < 0 ? MOINS_FORMAT : (a > 0 && o.plus ? '+' : '')) + t + NBSP_FORMAT + 'kg';
  }
  // « 100 · 120 · 150 kg » : plusieurs charges qui partagent leur unité (la ligne « Ce que je sais » du profil).
  function kgListe(valeurs, opt) {
    var textes = (valeurs || []).map(function (v) { return kgTexte(v, opt); }).filter(Boolean);
    return textes.map(function (t, i) { return i < textes.length - 1 ? t.slice(0, t.lastIndexOf(NBSP_FORMAT)) : t; }).join(' \u00b7 ');
  }
  // « 71 % » : l'espace insécable avant le signe.
  function pourcentTexte(v, decimales) {
    var n = nombreFini(v);
    return n === null ? '' : nombreTexte(n, decimales === undefined ? 0 : decimales) + NBSP_FORMAT + '%';
  }
  // Un volume soulevé : en tonnes au dixième (« 12,3 t »), les milliers séparés (« 1 234,5 t ») ; SOUS UNE TONNE, en kilos entiers
  // (26/12/2026 : une première séance à 45 kg s'écrivait « 0 t »). `tonnesValeur` : le nombre de tonnes arrondi, pour un compteur
  // qui défile ; `tonnesNombre` : ce nombre écrit SANS unité, pour un compteur qui pose la sienne à part.
  function tonnesValeur(kg) {
    var n = nombreFini(kg);
    return arrondi(n === null ? 0 : n / 1000, 1);
  }
  function tonnesNombre(kg) {
    var v = tonnesValeur(kg);
    var t = nombreTexte(Math.abs(v), 1), i = t.indexOf(',');
    return (v < 0 ? MOINS_FORMAT : '') + nombreGroupe(i < 0 ? t : t.slice(0, i)) + (i < 0 ? '' : t.slice(i));
  }
  function tonnesTexte(kg) {
    var n = nombreFini(kg);
    if (Math.abs(Math.round(n === null ? 0 : n)) < 1000) return kgTexte(n === null ? 0 : n, 0);
    return tonnesNombre(n) + NBSP_FORMAT + 't';
  }
  // Le quantième d'un jour : « 1er » le premier du mois, « 2 » ensuite. Jamais « 01 », jamais « 1 ».
  function quantieme(n) { return Number(n) === 1 ? '1er' : String(Number(n)); }
  // Un jour : « 1er nov. », « 2 nov. », « 1er nov. 2026 », « 1er novembre », « dimanche 1er nov. ». `jour` : un `Date` (le jour local) ou
  // « AAAA-MM-JJ ». `opt.annee` : `true` (toujours) ou une année de référence (écrite seulement si le jour est d'une autre) ;
  // `opt.mois: 'long'` ; `opt.nom: true` (le nom du jour devant).
  function jourDit(jour, opt) {
    var o = opt || {}, a, m, j, dow;
    if (jour instanceof Date) {
      if (isNaN(jour.getTime())) return '';
      a = jour.getFullYear(); m = jour.getMonth(); j = jour.getDate(); dow = jour.getDay();
    } else {
      var r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(jour === null || jour === undefined ? '' : jour));
      if (!r) return '';
      a = Number(r[1]); m = Number(r[2]) - 1; j = Number(r[3]);
      dow = new Date(Date.UTC(a, m, j)).getUTCDay();
    }
    var t = quantieme(j) + NBSP_FORMAT + (o.mois === 'long' ? MOIS_LONGS : MOIS_COURTS)[m];
    if (o.annee === true || (typeof o.annee === 'number' && o.annee !== a)) t += NBSP_FORMAT + a;
    return o.nom ? JOURS[dow] + ' ' + t : t;
  }
  // le mois seul d'un jour « 2026-03-05 » : « mars », « sept. »
  function moisDit(jour) { return MOIS_COURTS[Number(String(jour).slice(5, 7)) - 1] || ''; }
  // Lot 4 (n° 1) — LE JOUR DE LA BANDE « Mardi : 90 kg × 8, 8, 8 » : le nom du jour seul tant que la séance d'avant tient dans
  // la semaine (six jours), sinon le jour et la date (« Mardi 12 nov. ») ; jamais une durée. Le formateur unique (`jourDit`).
  function jourDeLaBande(date, maintenant) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '';
    var n = maintenant instanceof Date ? maintenant : new Date();
    var a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var b = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    var jours = Math.round((b - a) / 86400000);
    var t = jours >= 0 && jours <= 6 ? JOURS[d.getDay()] : jourDit(d, { nom: true });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // La phrase de la bande : « 90 kg × 8, 8, 8 » (le formateur unique du poids, `kgTexte`).
  function phraseDeLaBande(charge, reps) { return kgTexte(charge) + ' \u00d7 ' + (reps || []).join(', '); }
  // « 9 h 05 » : une heure du jour (et le format des minutes derrière une heure de durée).
  function heureDite(h, mi) { return h + ' h ' + (mi < 10 ? '0' : '') + mi; }

  // 132 (MOTEUR §10 ter, ECRAN-SAISIE §3 ter.6) — LE FORMATEUR D'UNE SÉRIE NOTÉE PAR NOM : « Noir × 12 », « Noir »
  // sans reps ; `null` pour une série sans nom (elle garde l'affichage d'avant). Le seul endroit qui l'écrit : le
  // journal, le détail, la page d'exercice et son meilleur, le récap, le fil, une séance d'ami, le direct du groupe,
  // la colonne « préc. » le lisent ici. La charge virtuelle n'y paraît jamais.
  function affichageElastique(serie) {
    if (!serie || serie.elastique === null || serie.elastique === undefined) return null;
    return serie.elastique + (serie.reps !== null && serie.reps !== undefined ? ' \u00d7 ' + serie.reps : '');
  }

  // 132 (maquette `maquette-elastiques-v2.html`) — LA PASTILLE D'UN ÉLASTIQUE : la couleur que son nom dit (« Noir »,
  // « Rouge », « Bleue »…), lue sur le premier mot, sans accent ni « e » final ; `null` pour un nom qui n'est pas une
  // couleur (la pastille reste neutre). Un repère pour l'œil, jamais une donnée : le coach ne lit que l'ordre.
  var COULEURS_ELASTIQUES = {
    noir: '#2b2b2b', rouge: '#b8433b', vert: '#3f8f5a', bleu: '#2f5f9e', jaune: '#d9b13b', orange: '#d9813b',
    violet: '#7d5bb5', mauve: '#9b7cc4', gris: '#8a8f96', rose: '#d27a9b', marron: '#7a5537', brun: '#7a5537',
    blanc: '#e6e6e6', argent: '#b9bec4', or: '#c9a23b', turquoise: '#3fa3a0', beige: '#cbb89a'
  };
  function pastilleElastique(nom) {
    var m = String(nom || '').trim().split(/\s+/)[0].toLowerCase()
      .replace(/[éèêë]/g, 'e').replace(/[àâ]/g, 'a').replace(/[îï]/g, 'i').replace(/[ôö]/g, 'o').replace(/[ûü]/g, 'u');
    if (Object.prototype.hasOwnProperty.call(COULEURS_ELASTIQUES, m)) return COULEURS_ELASTIQUES[m];
    var essais = [m.replace(/s$/, ''), m.replace(/s$/, '').replace(/e$/, ''), m.replace(/s$/, '').replace(/tte$/, 't')];
    for (var i = 0; i < essais.length; i++) {
      if (Object.prototype.hasOwnProperty.call(COULEURS_ELASTIQUES, essais[i])) return COULEURS_ELASTIQUES[essais[i]];
    }
    return null;
  }

  // \u26a0\ufe0f LA LECTURE D'UN NOMBRE TAP\u00c9 \u2014 L'INVERSE DU FORMATEUR (correctif du
  // 03/10/2026). Le champ de charge r\u00e9affiche une assistance avec le vrai
  // signe moins (`nombreSigne`, U+2212), que la relecture d'alors (`Number`
  // apr\u00e8s la seule virgule) rejetait : retoucher les reps d'une s\u00e9rie \u00e0
  // \u00ab \u221225 \u00bb effa\u00e7ait sa charge. Tout ce que le formateur \u00e9crit se relit ici
  // \u00e0 l'identique : les trois signes moins (le trait d'union du clavier
  // U+002D, le vrai moins U+2212, le tiret demi-cadratin U+2013 que certains
  // claviers produisent), la virgule d\u00e9cimale, les espaces (fine ins\u00e9cable
  // des milliers, ins\u00e9cable, ordinaire). Rien d'autre n'est devin\u00e9 : ce qui
  // ne fait pas un nombre rend `null`, et une cha\u00eene vide n'est pas z\u00e9ro.
  // Couper un texte à `max` signes sans couper un emoji en deux : la moitié restante n'est pas du texte valable, la base la refuse (22P02,
  // définitif dans la file) et toute la ligne avec elle, séance comprise.
  function couperTexte(t, max) {
    return t.length > max ? t.slice(0, max).replace(/[\uD800-\uDBFF]$/, '') : t;
  }
  function lireNombre(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var t = String(v).replace(/[\s\u00a0\u202f\u2009]/g, '')
      .replace(/[\u2212\u2013]/g, '-').replace(',', '.');
    if (t === '') return null;
    var n = Number(t);
    return isFinite(n) ? n : null;
  }

  // ⚠️ L'AIDE SE TAPE EN POSITIF ET SE RANGE EN NÉGATIF — PAR CETTE FONCTION ET
  // AUCUNE AUTRE (MOTEUR §9.17, 03/10/2026). Une aide (`charge = assistance` :
  // machine assistée, élastique) est rangée en base comme une charge NÉGATIVE —
  // la convention de 125 séries sur 129, et celle de Hevy : c'est le type
  // d'exercice qui porte le sens, pas le signe tapé. La colonne s'appelle
  // « Aide (kg) » et on y tape « 22,5 », jamais un moins : un signe à retenir,
  // c'est un signe oublié. Moins d'aide, c'est monter (−25 → −22,5).
  //
  // Elle lit comme `lireNombre` (tous les signes moins, la virgule, les
  // espaces) puis range : `22,5`, `−22,5` et `-22,5` donnent tous −22,5 — on
  // retape donc sans risque ce qu'un champ affichait. Zéro reste zéro (« pas
  // d'aide », sans signe), et ce qui n'est pas un nombre reste `null`. Elle sert
  // à TOUT ce qui entre dans une série d'aide : la saisie, et le pré-remplissage
  // que la validation écrit.
  function rangerAide(v) {
    var n = lireNombre(v);
    if (n === null) return null;
    return n === 0 ? 0 : -Math.abs(n);
  }

  // L'inverse, pour le champ « Aide (kg) » : ce qu'on y lit est la valeur
  // absolue de l'aide rangée. `null` traverse — « non renseigné » n'est pas 0.
  function aideAffichee(v) {
    var n = lireNombre(v);
    return n === null ? null : Math.abs(n);
  }

  // « 28 404 » : l'espace FINE insécable sépare les milliers (typographie
  // française ; un espace ordinaire casserait le nombre en bout de ligne).
  function nombreGroupe(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  }

  // « 1:30 » : un chronomètre.
  function mmss(secondes) {
    var s = Math.max(0, Math.round(secondes || 0));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  // 20/11/2026 (MOTEUR §9.52) — LES CRANS DE LA MOLETTE DE REPOS, UNE SEULE FOIS : 46 valeurs, de 5 en 5 jusqu'à 2:00 (24), de 15 en
  // 15 jusqu'à 5:00 (12), puis de 30 en 30 jusqu'à 10:00 (10 : 12/12/2026, un repos de 8:00 importé n'est plus ramené à 5:00 ; le repos CONSEILLÉ reste ≤ 4:00). La molette (`Rendu.VALEURS_REPOS`) et le repos conseillé (`Moteur.reposConseilleDeBase`) lisent cette liste ;
  // `reposAuCran` rend le cran le plus proche (à égalité, le plus long : un repos se rallonge plus volontiers qu'il ne se coupe).
  var VALEURS_DE_REPOS = (function () {
    var v = [], s;
    for (s = 5; s <= 120; s += 5) v.push(s);
    for (s = 135; s <= 300; s += 15) v.push(s);
    for (s = 330; s <= 600; s += 30) v.push(s);
    return Object.freeze(v);
  }());
  // UNE SEULE FOIS les bornes d'un repos (câblage du 12/12/2026, `Seance`, `Routines` et `Moteur` les LISENT) : `cibleMin`/`cibleMax` = la
  // contrainte `routine_exos_repos_borne` (repos_cible_s NULL ou 5 à 1800) ; `mesureMax` = `sets_repos_borne` (repos_s de 0 à 3600) et la
  // limite d'un repos mesuré (au-delà : une interruption, pas un repos). Un test relit les CHECK de la base dans SCHEMA-REEL.
  var BORNES_DE_REPOS = Object.freeze({ cibleMin: 5, cibleMax: 1800, mesureMax: 3600 });
  function reposAuCran(secondes) {
    var n = Number(secondes);
    if (!isFinite(n)) return null;
    var meilleur = VALEURS_DE_REPOS[0], ecart = Infinity;
    VALEURS_DE_REPOS.forEach(function (x) {
      var d = Math.abs(x - n);
      if (d < ecart || (d === ecart && x > meilleur)) { ecart = d; meilleur = x; }
    });
    return meilleur;
  }

  // « 2 oct. 2026 », « 1er nov. 2026 » (jamais « 01 nov. » : MOTEUR §9.51 quater).
  // DAT-2 (23/12/2026) — les deux formats lisent leur date par `jourLocal` : un jour nu « AAAA-MM-JJ » est CE jour, partout dans le monde.
  function dateCourte(iso) {
    var d = jourLocal(iso);
    return d === null ? '' : jourDit(d, { annee: true });
  }

  // « Jeudi 11 septembre » ; l'année seulement si ce n'est pas l'année courante.
  // (« Mardi 1er septembre » : le quantième de `jourDit`, jamais « 1 septembre »).
  function dateLongue(iso) {
    var d = jourLocal(iso);
    if (d === null) return '';
    var t = jourDit(d, { nom: true, mois: 'long', annee: new Date().getFullYear() });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // L'horodatage du rejeu (outil de développement) : à Paris, à la seconde.
  function heureParis(iso) {
    var d = new Date(iso);
    if (!isFinite(d.getTime())) return String(iso || '–');
    try {
      return d.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { return d.toISOString().slice(11, 19) + ' UTC'; }
  }
  function dateHeureParis(iso) {
    var d = new Date(iso);
    if (!isFinite(d.getTime())) return String(iso || '–');
    try {
      return d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' + heureParis(iso);
    } catch (e) { return d.toISOString(); }
  }

  // ══ MOTEUR §20 bis (49-U19) — CE QUE LE FORMATEUR DÉCLARE ══════════════
  //
  // « Chaque chiffre cité porte sa nature, déclarée par le formateur unique
  // qui l'écrit. » Une phrase du coach se rédige SOUS CAPTURE
  // (`capturer(fn)`) : chaque chiffre que le formateur écrit pendant ce temps
  // s'inscrit au registre, avec sa nature et son objet (`cite`, le dernier
  // argument de chaque fonction) — `cible_du_jour`, `fait_passe`,
  // `cible_suivante`, `regle`. La garde de cohérence (`THPlan.verifierPhrases`)
  // LIT CES DÉCLARATIONS : elle n'analyse pas le texte après coup.
  //
  // Hors capture, rien ne s'inscrit et le texte est exactement le même : la
  // capture est une observation du formateur, pas une autre façon d'écrire.
  // Synchrone, rendue dans `finally` : aucune autre phrase ne s'y glisse.
  var registres = [];

  function capturer(fn) {
    var r = [];
    registres.push(r);
    var texte;
    try { texte = fn(); } finally { registres.pop(); }
    return { texte: texte, citations: r };
  }

  // Les citations d'une capture intérieure, REPORTÉES dans la capture en
  // cours : une phrase rédigée à part (pour décider de la garder), puis gardée.
  function reporter(citations) {
    if (!registres.length || !citations) return;
    var r = registres[registres.length - 1];
    citations.forEach(function (q) { r.push(q); });
  }

  function declarer(cite, valeurs, texte) {
    if (!registres.length) return;
    var c = cite || null;
    registres[registres.length - 1].push({
      nature: c && c.nature ? c.nature : null,
      objet: c && c.objet !== undefined ? c.objet : null,
      charge: valeurs.charge === undefined ? undefined : valeurs.charge,
      reps: valeurs.reps === undefined ? undefined : valeurs.reps,
      date: valeurs.date === undefined ? undefined : valeurs.date,
      valeur: valeurs.valeur === undefined ? undefined : valeurs.valeur,
      texte: texte
    });
  }

  function nombre(v, decimales, cite) {
    var t = nombreTexte(v, decimales);
    declarer(cite, { valeur: v === undefined ? null : v }, t);
    return t;
  }
  // Les mêmes, avec leur unité (« 72,5 kg », « 4 % »), déclarés au registre de la capture : une phrase du coach qui dit un poids ou un
  // pourcentage passe ici, jamais par `nombre(...) + ' kg'` (MOTEUR §9.51 quater).
  function kg(v, opt, cite) {
    var t = kgTexte(v, opt);
    declarer(cite, { valeur: v === undefined ? null : v }, t);
    return t;
  }
  function pourcent(v, decimales, cite) {
    var t = pourcentTexte(v, decimales);
    declarer(cite, { valeur: v === undefined ? null : v }, t);
    return t;
  }

  // ── LA VOIX DU COACH : LE SEUL FORMATEUR (MOTEUR §20.2, 49-U9) ──────────
  //
  // Toutes les phrases du coach — moteur ET plan — passent par ici pour les
  // charges, les reps et les dates : un seul format, charge d'abord, avec
  // « kg » (`125 kg × 5`). Aucune phrase ne formate un nombre elle-même :
  // trois graphies ont coexisté (`croix`, `kgFois`, celle de « ton test
  // arrive »), et c'est ce qui les avait fait diverger.
  //
  // ⚠️ L'ESPACE INSÉCABLE, ÉCRITE EN ÉCHAPPEMENT : entre le nombre et « kg »,
  // autour du « × » et dans la date. Sans elle, « 127,5 » et « kg » se
  // séparent en bout de ligne à 360 px.
  var INSECABLE = '\u00a0';
  var CRAN_INCONNU = 'le cran au-dessus';

  // « 125 kg ». Une charge inconnue se dit, elle ne se tait pas : « le cran
  // au-dessus » (§10.2, rang 4) — ou le repli que l'appelant donne.
  //
  // §9.17 (03/10/2026) — LE SIGNE ET LE ZÉRO DISENT LA NATURE DE LA CHARGE, ICI,
  // UNE FOIS : zéro est le poids du corps (« Poids du corps × 8 »), et une charge
  // négative est une aide (« Aide 22,5 kg ») — la convention de la base, 125
  // séries sur 129. Une phrase du coach n'écrit jamais « 0 kg » ni « −22,5 kg » :
  // elle passe par ce formateur, et c'est lui qui sait que les deux n'ont pas le
  // même sens qu'une barre. Le « kg » reste collé au nombre par l'espace
  // insécable ; « Aide » et son nombre se séparent d'un espace ordinaire.
  var POIDS_DU_CORPS = 'Poids du corps';
  // 133 (audit 130 #10, décidé le 21/10/2026) — en cours de phrase (le journal, le détail, la médaille, le récap) :
  // « poids du corps × 12 », jamais « 0 kg × 12 ». Un seul mot, lu par `chargeDuJournal` et `chargeDeLaMedaille`.
  var POIDS_DU_CORPS_EN_LIGNE = 'poids du corps';
  // 133 — dans une colonne étroite (« préc. », 62 px ; la colonne des kilos de la table par reps, 66 px), « poids du
  // corps » ne tient pas : « PDC », l'abréviation du carnet (« PDC×12 »). Jamais « 0 ».
  var POIDS_DU_CORPS_COURT = 'PDC';
  // La charge d'une colonne étroite : « PDC » pour 0 kg, le nombre sinon (l'en-tête dit l'unité).
  // Sur un plateau vide qui pèse déjà lourd (`nomsDuZero`), 0 se lit 0 : c'est ce que la personne a tapé.
  function chargeEnColonne(kg, slug) { return Number(kg) === 0 && !plateauDejaLourd(slug) ? POIDS_DU_CORPS_COURT : nombreTexte(kg); }
  var AIDE = 'Aide';
  // 50-1 bis — ce que la page d'un exercice en reps dit de sa charge : le coach
  // suit les reps, la charge est le corps (§9.17). Une phrase, ici : le
  // formateur est le seul endroit où le coach (et ses pages) ont une voix.
  // Sans « palier », sans point d'interrogation (§20.2).
  var PHRASE_POIDS_DU_CORPS = 'Ta charge, c\u2019est ton poids du corps' + INSECABLE + ': le coach suit tes reps.';
  // 132 (MOTEUR §10 ter) — UN EXERCICE NOTÉ PAR NOM : ses charges sont VIRTUELLES (l'ordre de la liste), et le
  // formateur les dit par leur NOM (« Noir », « Noir × 12 »). C'est ici, au seul endroit de l'affichage, que la charge
  // virtuelle se traduit : une phrase rédigée sous `avecNoms(noms, fn)` — le plan pour un exercice, la consigne pour
  // ses libellés — écrit le nom à la place du chiffre ; la citation garde la charge (le coach la compare). Hors de
  // cette portée, rien ne change. Synchrone, rendue dans `finally`, comme la capture.
  var portees = [];
  function avecNoms(noms, fn) {
    if (!noms) return fn();
    portees.push(noms);
    try { return fn(); } finally { portees.pop(); }
  }
  // Le nom d'une charge virtuelle dans la portée en cours, ou `null`.
  function nomDeLaCharge(kg) {
    if (!portees.length || kg === null || kg === undefined || kg === '' || !isFinite(Number(kg))) return null;
    var noms = portees[portees.length - 1], k = String(Number(kg));
    return Object.prototype.hasOwnProperty.call(noms, k) ? noms[k] : null;
  }
  // 0 EN COURS DE PHRASE : « poids du corps », ou le nom que la portée lui donne (« sans disque », `nomsDuZero`). Une seule lecture : le journal, la médaille, l'« Avant ».
  function zeroEnLigne() {
    var nomme = nomDeLaCharge(0);
    return nomme === null ? POIDS_DU_CORPS_EN_LIGNE : nomme.charAt(0).toLowerCase() + nomme.slice(1);
  }
  function chargeTexte(kg, repli) {
    if (kg === null || kg === undefined || kg === '' || !isFinite(Number(kg))) {
      return repli === undefined ? CRAN_INCONNU : repli;
    }
    var nomme = nomDeLaCharge(kg);
    if (nomme !== null) return nomme;
    var n = Number(kg);
    if (n === 0) return POIDS_DU_CORPS;
    if (n < 0) return AIDE + ' ' + kgTexte(-n);
    return kgTexte(n);
  }
  function chargeOuNul(kg) {
    return kg === null || kg === undefined || kg === '' || !isFinite(Number(kg)) ? null : Number(kg);
  }

  function charge(kg, repli, cite) {
    var t = chargeTexte(kg, repli);
    declarer(cite, { charge: chargeOuNul(kg) }, t);
    return t;
  }

  // 149 (MOTEUR §9.17 ter) — UNE DURÉE QUE LE COACH DIT : « 22 s », « 1 min 30 » — le formateur unique des durées
  // (`formatDuree`, comme « Ton meilleur : 10 s »), déclaré au registre de la capture (§20 bis) avec sa valeur en
  // secondes. Aucune phrase du coach n'écrit « s » à la main.
  function secondes(v, cite) {
    var t = formatDuree(v);
    declarer(cite, { valeur: v === undefined ? null : v }, t);
    return t;
  }

  // « 125 kg × 5 » — la charge d'abord, puis les reps.
  // 163 — `approchee` : une charge jamais faite sur l'exercice se dit « ≈ 35 kg » (MOTEUR §10.2 bis).
  function chargeFois(kg, reps, repli, cite, approchee) {
    var t = (approchee === true && chargeOuNul(kg) !== null ? '\u2248' + INSECABLE : '') + chargeTexte(kg, repli) + INSECABLE + '\u00d7' + INSECABLE + nombreTexte(reps);
    declarer(cite, { charge: chargeOuNul(kg), reps: [reps === undefined ? null : reps] }, t);
    return t;
  }

  // UNE SÉRIE FAITE : « 125 kg × 5 », et « 3 reps » quand elle a été validée
  // sans charge. Jamais le repli de la charge INCONNUE DU COACH (« le cran
  // au-dessus ») : il dit une cible, pas ce que tu as fait.
  function serieFaite(kg, reps, cite) {
    if (chargeOuNul(kg) !== null) return chargeFois(kg, reps, undefined, cite);
    var t = repsTexte(reps);
    declarer(cite, { valeur: reps === undefined ? null : reps }, t);
    return t;
  }

  // « 125 kg × 4, 4, 4 » — une série de reps à une même charge.
  function serie(kg, reps, repli, cite) {
    var l = (reps || []).map(function (r) { return nombreTexte(r); }).join(', ');
    var t = chargeTexte(kg, repli) + INSECABLE + '\u00d7' + INSECABLE + l;
    declarer(cite, { charge: chargeOuNul(kg), reps: (reps || []).slice() }, t);
    return t;
  }

  // Les mois : en entier (le calendrier, « septembre 2026 ») et abrégés. La
  // seconde liste est assumée : l'abréviation ne se dérive pas du nom entier
  // (« févr. », « mars » sans point, « juil. »). Un test vérifie que les deux
  // tables ont douze entrées dans le même ordre.
  var MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin',
                    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
                     'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  // « 11 sept. », et « 11 sept. 2024 » hors de l'année de référence.
  function jourMois(d, anneeRef) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '';
    return jourDit(d, { annee: typeof anneeRef === 'number' ? anneeRef : false });
  }
  // « 7 oct. » : le jour civil « AAAA-MM-JJ » (lu tel quel, sans fuseau),
  // DÉCLARÉ comme une date — le bandeau de la semaine allégée.
  function jourCourt(jour, cite) {
    var t = jourDit(jour);
    if (!t) return '';
    declarer(cite, { date: jour }, t);
    return t;
  }
  // 242 — « 28 oct. » ; l'année s'ajoute seulement si ce n'est pas l'année courante (« 28 oct. 2025 »). La date de la note de la dernière fois.
  function jourCourtDeNote(jour) {
    return jourDit(jour, { annee: new Date().getFullYear() });
  }
  // « lundi 12 oct. » : le jour civil avec son nom (§9.22, le badge d'un bloc
  // pas encore commencé), déclaré comme une date.
  function jourNomme(jour, cite) {
    var t = jourDit(jour, { nom: true });
    if (!t) return '';
    declarer(cite, { date: jour }, t);
    return t;
  }
  // 71 — L'EN-TÊTE DU RÉCAP : « samedi 10 oct. · 14 h 27 → 15 h 30 », à
  // l'heure du téléphone. Sans fin, le jour et l'heure du début seulement.
  function heureMinute(iso) {
    var d = jourLocal(iso);
    if (d === null) return '';
    return heureDite(d.getHours(), d.getMinutes());
  }
  function plageDeSeance(debut, fin) {
    var d = jourLocal(debut);
    if (d === null) return '';
    var jour = jourDit(d, { nom: true });
    return jour + ' \u00b7 ' + heureMinute(debut) + (jourLocal(fin) ? ' \u2192 ' + heureMinute(fin) : '');
  }

  // 214 — LE TEXTE QU'ON PARTAGE d'un récap de séance (`faits.recapDeLaSeance`) : titre, durée, séries de travail, tonnage,
  // records en « nom : 130 kg × 5 ». Pur : ni autre personne, ni coach, ni lien. Les chiffres sont ceux du récap.
  function texteDePartage(r) {
    if (!r) return '';
    var dm = r.duree_min;
    var tete = [r.titre || 'Séance'];
    if (dm !== null && dm !== undefined) tete.push(dureeEnMinutes(dm));
    var lignes = [tete.join(' \u00b7 ')];
    var n = r.series || 0;
    lignes.push(n + (n > 1 ? ' séries' : ' série') + ' de travail \u00b7 ' + (r.volume_texte || ''));
    var recs = (r.records || []).filter(function (x) { return x && x.nom && x.mesure; });
    if (recs.length) {
      lignes.push(recs.length + (recs.length > 1 ? ' records' : ' record') + ' :');
      recs.forEach(function (x) { lignes.push('\u2022 ' + x.nom + ' : ' + x.mesure); });
    }
    return lignes.join('\n');
  }

  // « septembre 2026 ».
  function moisAnnee(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '';
    return MOIS_LONGS[d.getMonth()] + ' ' + d.getFullYear();
  }
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  // 124 (audit du 16/10/2026, 06 #15) — LES JOURS, UNE FOIS : du lundi au dimanche (la semaine de l'app), leur
  // abréviation (« Lun ») et leur initiale (« L »). Aucun autre fichier ne recopie un nom de jour (garde du formateur).
  var JOURS_DEPUIS_LUNDI = Object.freeze(JOURS.slice(1).concat(JOURS[0]));
  var JOURS_COURTS = Object.freeze(JOURS_DEPUIS_LUNDI.map(function (j) { return j.charAt(0).toUpperCase() + j.slice(1, 3); }));
  var INITIALES_JOURS = Object.freeze(JOURS_DEPUIS_LUNDI.map(function (j) { return j.charAt(0).toUpperCase(); }));
  // 124 (audit du 16/10/2026, 06 #16) — LES QUATRE BARRES, UNE FOIS : dans l'ordre de la spec (squat, couché, soulevé,
  // militaire — les bilans, le parcours, la relecture de la semaine), et leur nom court. L'ordre de « Ce que je sais »
  // (écran 3a du questionnaire, et le jeu qui lit les mêmes maximums) met le couché d'abord : les mêmes slugs, rangés.
  var BARRES = Object.freeze(['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_barre', 'developpe_militaire_barre']);
  var GRANDES_BARRES = Object.freeze(BARRES.slice(0, 3));   // celles qu'un programme garde quand le temps manque (30/12/2026)
  var BARRES_DE_CE_QUE_JE_SAIS = Object.freeze([BARRES[1], BARRES[0], BARRES[2], BARRES[3]]);
  var NOM_DE_BARRE = Object.freeze({ squat_barre: 'squat', developpe_couche_barre: 'couché',
                                     souleve_de_terre_barre: 'soulevé', developpe_militaire_barre: 'militaire' });
  // La forme LONGUE du nom (« soulevé de terre ») : les écrans qui ont la place (le parcours, les courbes) ; la courte reste `NOM_DE_BARRE`.
  // 30/12/2026 — le nom ENTIER, dans une phrase lue seule (« ton couché tire devant ton militaire » ne se comprenait pas).
  var NOM_ENTIER_DE_BARRE = Object.freeze({ squat_barre: 'squat', developpe_couche_barre: 'développé couché',
                                            souleve_de_terre_barre: 'soulevé de terre', developpe_militaire_barre: 'développé militaire' });
  // Les tables se lisent par `nomDeBarre(slug, 'entier' | 'long' | 'court', majuscule)` : aucun écran ne recopie un nom de barre.
  var NOM_LONG_DE_BARRE = Object.freeze({ squat_barre: 'squat', developpe_couche_barre: 'couché',
                                          souleve_de_terre_barre: 'soulevé de terre', developpe_militaire_barre: 'militaire' });
  function nomDeBarre(slug, forme, majuscule) {
    var t = (forme === 'entier' ? NOM_ENTIER_DE_BARRE : forme === 'long' ? NOM_LONG_DE_BARRE : NOM_DE_BARRE)[slug];
    if (!t) return null;
    return majuscule === true ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  var JOURS_NOMMES = 6;

  // Une date lue en heure LOCALE. DAT-2 (23/12/2026) — `new Date('AAAA-MM-JJ')` lit minuit UTC, donc la veille aux Antilles, en Guyane, au
  // Québec ou à Tahiti : un jour nu (naissance, pesée, fin d'une semaine) se lit par ses trois nombres.
  function jourLocal(iso) {
    if (iso === null || iso === undefined || iso === '') return null;
    var nu = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    if (nu) return new Date(Number(nu[1]), Number(nu[2]) - 1, Number(nu[3]));
    var d = new Date(iso);
    return isNaN(d.getTime()) ? null : d;
  }

  // LES JOURS DU CALENDRIER, UNE FOIS (câblage du 12/12/2026) : le numéro du jour local d'une Date (jours depuis 1970, sans heure : un
  // changement d'heure ne décale rien) et l'écart entre deux Date en jours du calendrier. Les écrans, les routines, le poids et le profil
  // les lisent ; plus aucune copie de `Date.UTC(an, mois, jour) / 86400000`.
  function numeroDuJourDe(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  function joursEntre(avant, apres) { return numeroDuJourDe(apres) - numeroDuJourDe(avant); }

  // LA DURÉE D'UNE SÉANCE, UNE FOIS (câblage P4, 12/12/2026) : fin − début, en minutes entières, ou `null` (une date illisible, une fin avant
  // le début). Et le seuil « une séance de plus de 5 h n'est pas une vraie séance » (une séance oubliée ouverte), lu par l'alerte de « Terminer »,
  // l'import et « À la salle » : strictement au-dessus, elle ne compte pas comme une durée réelle.
  var SEANCE_LONGUE_MS = 5 * 3600000;
  // 30/12/2026 (« Garder la séance ouverte ») — LA PAUSE N'EST PAS DU TEMPS DE SÉANCE : `gestes` porte les pauses que la personne a dites (`{ geste: 'pause', a, s }`, `s` en
  // secondes, posé par `Seance.terminer`), elles sortent de la durée. Toute durée de séance passe par ici.
  function pauseMs(gestes) {
    return (Array.isArray(gestes) ? gestes : []).reduce(function (t, g) { return t + (g && g.geste === 'pause' && g.s > 0 ? g.s * 1000 : 0); }, 0);
  }
  function dureeDeSeanceMs(debut, fin, gestes) {
    var instant = function (v) { return typeof v === 'number' ? v : (v instanceof Date ? v.getTime() : Date.parse(v)); };   // un instant, une Date ou un texte
    var d = instant(debut), f = instant(fin);
    return isNaN(d) || isNaN(f) || f < d ? null : Math.max(0, f - d - pauseMs(gestes));
  }
  function dureeDeSeanceMin(debut, fin, gestes) {
    var ms = dureeDeSeanceMs(debut, fin, gestes);
    return ms === null ? null : Math.round(ms / 60000);
  }

  // « aujourd'hui » (même jour local), le NOM DU JOUR de 1 à 6 jours avant
  // (« mardi »), sinon « le 13 sept. ». `tete` : la majuscule, en tête de
  // phrase (« Mardi : … »).
  //
  // ⚠️ LA RÉFÉRENCE EST UNE ENTRÉE, JAMAIS L'HORLOGE : la date de la séance pour
  // laquelle la phrase est écrite. Le moteur et le plan restent purs — la même
  // consigne se relit à l'identique. Sans référence, la date absolue.
  //
  // L'écart se compte en JOURS DU CALENDRIER LOCAL, pas en heures : une séance
  // de 23 h la veille est « hier » même 1 h plus tard, et un changement
  // d'heure (23 h ou 25 h dans la journée) ne décale rien.
  function quand(iso, reference, tete, cite) {
    var t = quandTexte(iso, reference, tete);
    if (t) declarer(cite, { date: iso }, t);
    return t;
  }
  function quandTexte(iso, reference, tete) {
    var d = jourLocal(iso);
    if (d === null) return '';
    var r = jourLocal(reference);
    // PR 6 des mots (Q7) : une date d'une AUTRE année que la référence porte son année (« le 12 mars 2025 »), comme
    // `dateDeLaMedaille` ; sans référence, inchangé (aucune horloge dans une fonction pure).
    var dit = 'le ' + jourDit(d, { annee: r !== null ? r.getFullYear() : false });
    if (r !== null) {
      var ecart = joursEntre(d, r);
      if (ecart === 0) dit = 'aujourd\'hui';
      else if (ecart >= 1 && ecart <= JOURS_NOMMES) dit = JOURS[d.getDay()];
    }
    return tete ? dit.charAt(0).toUpperCase() + dit.slice(1) : dit;
  }

  // 23715 -> « 6 h 35 » · 750 -> « 12 min 30 » · 60 -> « 1 min »
  function formatDuree(secondes) {
    if (secondes === null || secondes === undefined || secondes === '') return '';
    var s = Math.round(Number(secondes));
    if (!isFinite(s) || s < 0) return '';
    if (s < 60) return s + ' s';
    var minutes = Math.floor(s / 60);
    if (minutes < 60) {
      var reste = s % 60;
      return reste ? minutes + ' min ' + reste : minutes + ' min';
    }
    var heures = Math.floor(minutes / 60);
    var min = minutes % 60;
    return min ? heureDite(heures, min) : heures + ' h';
  }
  // Un écart entre deux durées, avec son signe : « +17 s », « −1 min 5 ».
  function ecartDeDuree(secondes) {
    var n = nombreFini(secondes);
    if (n === null) return '';
    return (n > 0 ? '+' : n < 0 ? MOINS_FORMAT : '') + formatDuree(Math.abs(n));
  }
  // Une durée donnée EN MINUTES (le chrono d'une séance, la durée d'un récap, une durée ESTIMÉE) : « 0 min », « 75 min », « 90 min »,
  // puis « 1 h 45 », « 2 h » — jamais en secondes. UNE fonction pour les durées vécues et les durées estimées (12/12/2026,
  // décision d'Aurélien : « 75 min » jusqu'à 90 min, les heures au-delà). `cite` : la citation du registre des phrases du coach.
  var DUREE_EN_MINUTES_MAX = 90;
  function dureeEnMinutes(minutes, cite) {
    var n = nombreFini(minutes);
    if (n === null || n < 0) return '';
    var m = Math.round(n);
    var t = m <= DUREE_EN_MINUTES_MAX ? m + ' min' : formatDuree(m * 60);
    declarer(cite, { valeur: m }, t);
    return t;
  }

  // 22660 -> « 22,7 km » · 850 -> « 850 m » · 1000 -> « 1 km »
  function formatDistance(metres) {
    if (metres === null || metres === undefined || metres === '') return '';
    var m = Number(metres);
    if (!isFinite(m) || m < 0) return '';
    if (m < 1000) return nombreTexte(m, 0) + ' m';
    return nombreTexte(m / 1000, 1) + ' km';
  }

  // ══ UN FIL : CE QU'UNE MESURE AFFICHE (119, audit du 16/10/2026) ══════════
  //
  // Aurélien, 16/10 : « Pour les exercices calculés en temps, il ne faut pas mettre les reps. » Une durée s'affiche
  // en durée, une distance en distance, des reps en reps — et UNE SEULE TABLE le dit, par mesure : l'en-tête de la
  // colonne au détail (« Charge » au-dessus d'une durée, E8), le libellé de la meilleure série sur la page de
  // l'exercice (E5), et la valeur, par `formatMesure`. Les écrans la lisent ; aucun n'écrit « reps » ou « Charge »
  // sur une mesure sans le demander ici.
  //
  // Les QUATRE mesures du catalogue (`charge_reps`, `reps`, `temps`, `distance_temps`), plus les deux que les
  // colonnes d'une série peuvent porter sans que le catalogue les connaisse (`charge_distance` : un portage chargé
  // sur une distance ; `charge_temps` : un gainage lesté) — aucune n'existe en base au 16/10/2026, la table les
  // affiche sans les inventer ailleurs.
  //
  // `seMesureEnReps` : ce qu'un bilan peut classer « en reps » (l'exercice du mois, de la saison, de l'année, F1).
  var MESURES_EN_REPS = ['charge_reps', 'reps'];
  function seMesureEnReps(exo) { return !!exo && MESURES_EN_REPS.indexOf(exo.mesure) >= 0; }

  // L'ACCORD DE « REP », UNE FOIS (F10) : « 0 rep », « 1 rep », « 2 reps », « 1 234 reps ». Le français met le
  // singulier sous 2. Partout ailleurs, on appelle.
  function uniteReps(n) { return Number(n) >= 2 ? 'reps' : 'rep'; }
  // L'ACCORD DU PLURIEL, UNE FOIS (19/11/2026) : « 0 série », « 1 série », « 2 séries ». Le français met le singulier sous 2 ;
  // `pluriel` s'écrit en entier quand il n'est pas « singulier + s » (« journal »/« journaux »). Partout ailleurs, on appelle.
  // Lot 2 (n° 2, 25/11/2026) — « 7 sur 12 séries » : les séries de travail FAITES sur celles que la séance contient. Le pluriel suit le total
  // prévu. Sans série prévue (rien à comparer), `null` : l'appelant garde « N séries de travail ».
  function avancementDeSeance(faites, prevues) {
    var f = Number(faites) || 0, p = Number(prevues) || 0;
    if (p <= 0) return null;
    return f + ' sur ' + p + ' ' + pluriel(p, 'série');
  }
  function pluriel(n, singulier, plurielDuMot) { return Number(n) >= 2 ? (plurielDuMot || singulier + 's') : singulier; }
  // « tes 8 dernières séances » / « ta dernière séance » : un seul fait ne s'écrit pas au pluriel. `chiffre` : le nombre déjà écrit
  // (le moteur le cite), sinon `n` lui-même.
  function tesDernieresSeances(n, chiffre) {
    return Number(n) >= 2 ? 'tes ' + (chiffre === undefined || chiffre === null ? n : chiffre) + ' derni\u00e8res s\u00e9ances' : 'ta derni\u00e8re s\u00e9ance';
  }
  // « 3 de tes 5 dernières séances » : des séances qui ne se suivent pas ne sont pas « tes 3 dernières ». Les deux nombres déjà écrits.
  function tantDeTesSeances(n, sur) { return n + ' de tes ' + sur + ' derni\u00e8res s\u00e9ances'; }
  function repsTexte(n) { return nombreGroupe(nombreTexte(n, 0)) + ' ' + uniteReps(n); }

  function aValeur(v) { return v !== null && v !== undefined && v !== ''; }
  // 268 (C) — UNE CHARGE PORTÉE : `charge_distance` (marche du fermier, traîneau) et `charge_temps` (pincé de disques). Pas de répétitions,
  // donc pas de moteur. UNE définition de « le coach ne suit pas cette mesure » (`horsMoteur`, avec `distance_temps`) : le palier, le plan
  // (I13), la durée d'une séance et la phrase de la page d'exercice la lisent ; personne ne recopie la liste.
  function estUnePortee(mesure) { return mesure === 'charge_distance' || mesure === 'charge_temps'; }
  function horsMoteur(mesure) { return mesure === 'distance_temps' || estUnePortee(mesure); }
  // §9.17 — une charge négative est une aide : « Aide 22,5 kg × 8 », jamais « −22,5 kg × 8 » (le journal dit la même
  // chose que le coach).
  // 133 (audit 130 #10) — une charge de 0 kg est le poids du corps : « poids du corps × 12 », comme la médaille.
  function chargeDuJournal(kg) {
    var n = Number(kg);
    if (n === 0) return zeroEnLigne();
    return n < 0 ? chargeTexte(kg) : kgTexte(kg);
  }
  function partiesDe(s, champs) {
    return champs.map(function (f) { return f(s); }).filter(Boolean).join(' · ') || '—';
  }
  var PART = {
    charge: function (s) { return aValeur(s.charge_kg) ? chargeDuJournal(s.charge_kg) : ''; },
    // 243 — une durée de 0 s est une valeur (un cache ou une file d'avant) : « 0 s », jamais vide.
    duree: function (s) { return aValeur(s.duree_s) ? formatDuree(s.duree_s) : ''; },
    distance: function (s) { return s.distance_m ? formatDistance(s.distance_m) : ''; },
    // ECRAN §3 ter.5 (prompt 131) — les champs en plus. Une valeur absente ne s'affiche
    // jamais, ni à zéro (jamais « D+ 0 m »).
    denivele: function (s) { return s.denivele_m ? 'D+ ' + nombreGroupe(nombreTexte(s.denivele_m, 0)) + ' m' : ''; },
    // 268 (B) — la pente moyenne d'un tapis : « pente 4,5 % ». 0 est une valeur (un tapis à plat), vide est « inconnue » : rien.
    pente: function (s) { return aValeur(s.pente_pct) && isFinite(Number(s.pente_pct)) ? 'pente ' + pourcentTexte(s.pente_pct, 1) : ''; },
    etages: function (s) {
      return s.etages ? nombreGroupe(nombreTexte(s.etages, 0)) + ' ' + (Number(s.etages) >= 2 ? 'étages' : 'étage') : '';
    }
  };
  var AFFICHAGE_DES_MESURES = {
    charge_reps: { entete: 'Charge', meilleure: 'Record de charge', valeur: function (s) {
      if (!aValeur(s.reps)) return PART.charge(s) || '—';
      return aValeur(s.charge_kg) ? chargeDuJournal(s.charge_kg) + ' × ' + s.reps : repsTexte(s.reps);
    } },
    reps: { entete: 'Reps', meilleure: 'Record de reps', valeur: function (s) {
      return aValeur(s.reps) ? repsTexte(s.reps) : '—';
    } },
    // ECRAN §3 ter.5 (prompt 131, maquette mesures-cardio écran 4) — distance, puis durée,
    // puis D+ ou étages : « 13,2 km · 3 h 25 · D+ 920 m », « 20 min · 72 étages ».
    temps: { entete: 'Durée', meilleure: 'Plus longue durée', valeur: function (s) {
      return partiesDe(s, [PART.duree, PART.denivele, PART.etages, PART.pente]);
    } },
    distance_temps: { entete: 'Distance · durée', meilleure: 'Plus longue durée', valeur: function (s) {
      return partiesDe(s, [PART.distance, PART.duree, PART.denivele, PART.etages, PART.pente]);
    } },
    charge_distance: { entete: 'Charge · distance', meilleure: 'Plus longue distance', valeur: function (s) {
      return partiesDe(s, [PART.charge, PART.distance]);
    } },
    charge_temps: { entete: 'Charge · durée', meilleure: 'Plus longue durée', valeur: function (s) {
      return partiesDe(s, [PART.charge, PART.duree]);
    } }
  };
  // La mesure qu'une série porte, lue sur ses COLONNES (« chaque mesure ne remplit que ses colonnes », mesuré sur
  // 28 103 séries) : ce qu'on affiche est ce qui a été fait, même sans catalogue.
  function mesureDesColonnes(s) {
    var c = aValeur(s.charge_kg), r = aValeur(s.reps), d = aValeur(s.duree_s), m = !!s.distance_m;
    // Prompt 131 — un D+ ou des étages seuls se disent avec la durée (`temps`).
    var plus = !!s.denivele_m || !!s.etages;
    if (r) return c ? 'charge_reps' : 'reps';
    if (c && m) return 'charge_distance';
    if (c && d) return 'charge_temps';
    if (m) return 'distance_temps';
    if (d || plus) return 'temps';
    return c ? 'charge_reps' : null;
  }
  // L'affichage d'une mesure (`{ entete, meilleure }`), ou `null` pour une mesure inconnue : on ne nomme pas ce qu'on
  // ne connaît pas.
  function affichageDeMesure(mesure) {
    return Object.prototype.hasOwnProperty.call(AFFICHAGE_DES_MESURES, mesure) ? AFFICHAGE_DES_MESURES[mesure] : null;
  }

  // « 52 kg × 12 » · « 22,7 km · 6 h 35 » · « 12 reps » · « 1 rep » — la valeur d'une série dans le journal.
  // `slug` : l'exercice, quand la série ne le porte pas (celles de la séance en cours) ; il ne sert qu'à nommer une charge de 0 (`nomsDuZero`).
  function formatMesure(serie, slug) {
    if (!serie) return '';
    // 132 (ECRAN-SAISIE §3 ter.6) — LE FORMATEUR UNIQUE écrit « Noir × 12 » pour une série notée par nom : le journal,
    // le détail, une séance d'ami, le direct du groupe — jamais sa charge (le kg d'une aide, ni rien de virtuel).
    if (notee(serie)) return affichageElastique(serie);
    var m = mesureDesColonnes(serie);
    return m ? avecNoms(nomsDuZero(slug || serie.exercise_slug), function () { return AFFICHAGE_DES_MESURES[m].valeur(serie); }) : '—';
  }

  // Des séries sur une seule ligne : « 140 kg × 6 · 142,5 × 5 · 140 × 4 ». L'unité se dit une fois.
  function enUneLigne(textes) {
    var unite = /\u00a0kg(?=\s\u00d7)/, dite = false;
    return textes.map(function (t) {
      if (!/^\d/.test(t) || !unite.test(t)) return t;
      if (dite) return t.replace(unite, '');
      dite = true;
      return t;
    }).join(' \u00b7 ');
  }
  // Les séries de travail d'une séance ; à défaut (des chauffes seules), toutes.
  function seriesEnLigne(series) {
    var travail = (series || []).filter(function (s) { return s.estTravail; });
    return enUneLigne((travail.length ? travail : series || []).map(function (s) { return formatMesure(s); }));
  }

  // ══ LES QUATRE MESURES ═══════════════════════════════════════════════════
  //
  // `exercises.mesure` définit QUATRE façons d'enregistrer une série, et toute
  // la grille de saisie avait été dessinée pour la première. Mesuré en base :
  //
  //   charge_reps     173 exos   22 056 séries de travail
  //   reps             45 exos    2 300   — pompes, tractions, dips
  //   temps            12 exos    1 275   — planche, gainage
  //   distance_temps    7 exos      501   — rando, course, natation, tapis
  //
  // 4 076 séries — 15 % de l'historique — ne s'enregistrent pas en charge ×
  // reps. Une planche à « 0 kg × 45 » est absurde, et c'est ce que la grille
  // unique produisait.
  //
  // Les données sont propres : chaque mesure ne remplit que ses colonnes, sans
  // une exception sur 28 103 séries. Rien à nettoyer, seulement à afficher.

  // ══ LA DURÉE SE SAISIT PAR DÉCALAGE, COMME UN PAVÉ DE CHRONOMÉTRAGE ══════
  //
  // Le chantier 24 avait tranché « l'unité suit la mesure » : secondes pour un
  // gainage, minutes pour une sortie. Vérifié sur device, c'était encore une
  // règle à apprendre, et elle ne couvrait pas l'écart réel entre exercices —
  // mesuré sur les séries : L-Sit 5 à 10 s, planche 10 s à 2 min, escaliers
  // 30 s à 8 min, pilates 15 min à 1 h, escalade 1 h 30 à 2 h, randonnée
  // jusqu'à 6 h 35. Un facteur MILLE entre les deux bouts.
  //
  // Les chiffres entrent PAR LA DROITE et poussent les autres vers la gauche :
  //
  //   `5` `0`           -> 00:50
  //   `1` `3` `0` `0`   -> 13:00
  //   `2` `0` `0` `0` `0` -> 02:00:00
  //
  // Aucune règle à deviner, aucune conversion, aucun choix d'unité : le même
  // geste vaut pour dix secondes et pour six heures. Et il n'y a plus deux
  // unités pour une seule colonne — `duree_min` a disparu avec son facteur 60.
  //
  // `saisie` dit au rendu quel champ construire ; `facteur` ne sépare plus que
  // les kilomètres des mètres.
  var CHAMPS_MESURE = {
    charge_kg:   { cle: 'charge_kg',  entete: 'KG',       unite: 'kg',  facteur: 1,    saisie: 'nombre', texte: 'Charge' },
    reps:        { cle: 'reps',       entete: 'REPS',     unite: null,  facteur: 1,    saisie: 'nombre', texte: 'Répétitions' },
    duree:       { cle: 'duree_s',    entete: 'DURÉE',    unite: null,  facteur: 1,    saisie: 'chrono' },
    // La DISTANCE ne change pas : une seule base de dix, une seule unité utile.
    // Taper `8,76` en kilomètres est aussi rapide que `8760` en mètres et plus
    // lisible. Le décalage n'apporte rien là où il n'y a ni trois groupes ni
    // base de soixante.
    distance_km: { cle: 'distance_m', entete: 'DISTANCE', unite: 'km',  facteur: 1000, saisie: 'nombre',
                   manque: 'la distance' },
    // 268 (C) — LA DISTANCE EN MÈTRES, pour un portage ou une poussée de traîneau : « 40 », jamais « 0,04 km ». La même colonne
    // (`distance_m`) et la même borne que la distance en kilomètres ; seul le facteur change.
    distance_m:  { cle: 'distance_m', entete: 'DISTANCE', unite: 'm',   facteur: 1,    saisie: 'nombre',
                   manque: 'la distance' },
    // ECRAN §3 ter.5 (prompt 131, v2_101) — LES CHAMPS EN PLUS, exercice par exercice : jamais
    // obligatoires, jamais de chiffre gris. `place` dit où la grille les pose : les étages
    // prennent la colonne de la distance (Escaliers = durée · étages) ; le D+ a sa propre
    // ligne, sous la série (une troisième colonne ne tient pas à 360 px à côté d'une durée
    // en horloge). `libelle` : ce que la légende ajoute sous le nom de l'exercice.
    denivele_m:  { cle: 'denivele_m', entete: 'D+',       unite: 'm',   facteur: 1,    saisie: 'nombre',
                   facultatif: true, place: 'dessous', libelle: 'D+', texte: 'Dénivelé +', manque: 'le D+' },
    etages:      { cle: 'etages',     entete: 'ÉTAGES',   unite: null,  facteur: 1,    saisie: 'nombre',
                   facultatif: true, place: 'colonne', libelle: 'ÉTAGES', manque: 'les étages' },
    // 268 (B, v2_140) — LA PENTE MOYENNE du tapis : sous la série comme le D+, facultative, jamais recopiée d'une séance à
    // l'autre. 0 est une valeur (tapis à plat), vide est « inconnue » ; décimale (4,5), 0 à 40 %. `sansRelance` : la pente
    // n'est JAMAIS réclamée après coup (ni « Ce qui manque à tes séances », ni la carte de fin de séance) — vide, elle est
    // inconnue, et personne n'a de pente à retrouver sur l'historique.
    pente_pct:   { cle: 'pente_pct',  entete: 'PENTE',    unite: '%',   facteur: 1,    saisie: 'nombre',
                   facultatif: true, place: 'dessous', libelle: 'PENTE', texte: 'Pente moyenne', manque: 'la pente',
                   sansRelance: true }
  };

  // Le mot d'un champ, en toutes lettres (« Charge », « Répétitions », « Distance », « Dénivelé + ») : ce qu'un lecteur d'écran dit de la case.
  // `nature` : une charge qui aide se dit « Aide », un poids ajouté « Lest », comme sur l'en-tête de la colonne.
  function motDeChamp(champ, nature) {
    if (!champ) return '';
    if (champ.cle === 'charge_kg' && nature === 'aide') return 'Aide';
    if (champ.cle === 'charge_kg' && nature === 'lest') return 'Lest';
    return champ.texte || champ.entete.charAt(0) + champ.entete.slice(1).toLowerCase();
  }

  // ── Le pavé de chronométrage, en fonctions pures ────────────────────────
  //
  // ⚠️ LE TAMPON DE CHIFFRES EST UN ÉTAT, et il ne peut pas se déduire de la
  // valeur. `6·3·5·0·0` passe par « 6350 » (63 min 50 s = 3 830 s) ; la forme
  // canonique de 3 830 s est « 10350 » (1 h 03 min 50), et repartir de celle-là
  // au chiffre suivant donnerait 1:03:50 au lieu de 6:35:00. Le tampon vit donc
  // dans le champ tant qu'on tape, et se recompose depuis la valeur au rendu
  // suivant — sans perte, puisque la valeur, elle, est exacte à la seconde.
  var MAX_DUREE_S = 9 * 3600 + 59 * 60 + 59;   // 9:59:59 — 35 999 s, LA borne
  var MAX_CHIFFRES_DUREE = 5;                  // sa conséquence, pas une règle

  // ══ LES BORNES DES MESURES (ECRAN §3 ter.5, décidées le 21/10/2026 — audit 130 n°8 et n°9) ══
  //
  // UNE TABLE, en unités de COLONNE, lue par la saisie (`THSeance.modifierSerie`), la
  // réparation de la file (`THSeance.bornerLigne`) et le champ lui-même (`maxDeSaisie`,
  // le chiffre de trop n'entre pas, comme au pavé). Une borne recopiée ailleurs
  // dériverait, et une contrainte en base sans la même borne dans l'app bloquerait la
  // file (23514, définitif).
  //
  // ⚠️ JAMAIS 0 : une durée, une distance à 0 ne se valident pas — le 0 s'affichait
  // « — » (audit 130 n°9). Hors borne, la valeur n'est PAS écrite (`null`) : la case
  // obligatoire reste vide, donc rouge au ✓.
  var MAX_DISTANCE_M = 300000;                 // 300 km (243, décidé le 05/11/2026 ; 400 km avant)
  var BORNES_DES_COLONNES = {
    duree_s:    { min: 1, max: MAX_DUREE_S },
    distance_m: { min: 1, max: MAX_DISTANCE_M },
    denivele_m: { min: 1, max: 10000 },        // D+ : 10 000 m
    etages:     { min: 1, max: 2000 },         // les étages tels que la machine les affiche
    pente_pct:  { min: 0, max: 40 }            // 268 (B) : la pente moyenne du tapis, en % — 0 accepté (à plat), 40 % au plus
  };
  // Ce que la BASE accepte (`sets_duree_borne`, `sets_distance_borne`) : plus large que la saisie. Une séance lue ailleurs
  // (import) garde ses vraies valeurs — une randonnée de 12 h — ; seul ce que la base refuserait n'est pas écrit.
  var FILET_DE_LA_BASE = { duree_s: { min: 1, max: 86399 }, distance_m: { min: 1, max: 1000000 } };
  function refuseeParLaBase(cle, v) {
    var b = Object.prototype.hasOwnProperty.call(FILET_DE_LA_BASE, cle) ? FILET_DE_LA_BASE[cle] : null;
    return !!b && typeof v === 'number' && !(v >= b.min && v <= b.max);
  }
  // La valeur bornée d'une colonne : la valeur, ou `null` (hors borne, ou pas un nombre).
  // Une colonne sans borne passe telle quelle.
  function borneDeColonne(cle, v) {
    var b = Object.prototype.hasOwnProperty.call(BORNES_DES_COLONNES, cle) ? BORNES_DES_COLONNES[cle] : null;
    if (!b || v === null || v === undefined) return v === undefined ? null : v;
    var n = Number(v);
    if (!isFinite(n) || n < b.min || n > b.max) return null;
    return v;
  }
  // Le plus grand nombre que le CHAMP de saisie accepte (unité de saisie : km pour la
  // distance), ou `null` : au-delà, le chiffre tapé n'entre pas.
  function maxDeSaisie(nom) {
    var c = Object.prototype.hasOwnProperty.call(CHAMPS_MESURE, nom) ? CHAMPS_MESURE[nom] : null;
    var b = c && Object.prototype.hasOwnProperty.call(BORNES_DES_COLONNES, c.cle) ? BORNES_DES_COLONNES[c.cle] : null;
    return b ? b.max / (c.facteur || 1) : null;
  }

  function deux(n) { return (n < 10 ? '0' : '') + n; }

  function sansZerosDeTete(s) { return String(s).replace(/^0+(?=\d)/, ''); }

  // Un chiffre de plus, par la droite. UNE SEULE borne, et c'est la VALEUR :
  // au-delà de **9:59:59**, le chiffre n'entre pas.
  //
  // ⚠️ Elle existe parce que le pavé ne doit JAMAIS produire une durée qu'il ne
  // sait pas reprendre. Les groupes bruts acceptent 99 minutes et 99 secondes :
  // « 99999 » vaudrait 10 h 40 min 39 s, dont la forme canonique est
  // « 104039 » — SIX chiffres. En rouvrant la série, le champ afficherait la
  // bonne heure et refuserait ensuite tout nouveau chiffre. Un pavé qui écrit
  // ce qu'il ne peut plus relire est un piège, et il ne se voit qu'à la
  // réédition, sur device, jamais en CI.
  //
  // Un compteur de chiffres serait REDONDANT, et le banc de mutation l'a
  // prouvé : au-dessus de cinq chiffres, le premier groupe vaut au moins dix
  // heures, donc la borne de valeur a déjà refusé. Le remplacer par 99 ne
  // faisait tomber aucun test — un garde-fou qu'aucune mutation ne tue est un
  // garde-fou mort (leçon de `palier.js`). `MAX_CHIFFRES_DUREE` reste comme ce
  // qu'il est vraiment : la CONSÉQUENCE de la borne, que les tests vérifient.
  //
  // Aucun groupe n'est tronqué au passage : le chiffre de trop n'entre pas,
  // rien n'est silencieusement perdu.
  //
  // ⚠️ `max` EST LA BORNE DE L'APPELANT, ET IL N'Y EN A TOUJOURS QU'UNE. Le
  // repos cible d'une routine est contraint à 1 800 s par `routine_exos_repos_borne`
  // (chantier 42) : lui laisser 9:59:59 lui ferait produire une valeur que la
  // base refuse, c'est-à-dire exactement le piège que ce commentaire décrit, un
  // cran plus loin. Absent, on retombe sur la borne du chronomètre de séance —
  // aucun appelant existant ne change de comportement.
  //
  // La borne du BAS ne se pose PAS ici, et ce n'est pas un oubli : pour écrire
  // 0:45 il faut passer par 0:04, qui est sous le minimum. Un pavé qui refuse
  // ses états de passage est un pavé où l'on ne peut rien taper. Le minimum est
  // donc affaire de `valider()`, au moment de l'enregistrement.
  function poserChiffreDuree(chiffres, chiffre, max) {
    var courant = String(chiffres === null || chiffres === undefined ? '' : chiffres);
    var c = String(chiffre).replace(/\D/g, '');
    if (c.length !== 1) return courant;
    var plafond = (max === null || max === undefined) ? MAX_DUREE_S : max;
    var suite = sansZerosDeTete(courant + c);
    return dureeDeChiffres(suite) > plafond ? courant : suite;
  }

  // Effacer retire le dernier chiffre, par la droite — geste inverse exact.
  function retirerChiffreDuree(chiffres) {
    return String(chiffres === null || chiffres === undefined ? '' : chiffres).slice(0, -1);
  }

  // Les groupes se lisent DEUX PAR DEUX depuis la droite, et aucun n'est
  // tronqué : « 6350 » vaut 63 minutes 50 secondes, ce qui est une durée, pas
  // une erreur. La valeur est donc toujours exactement ce que les chiffres
  // disent — et c'est `formatChrono` qui la rend sous forme d'horloge, où les
  // minutes et les secondes sont par construction sous 60.
  function dureeDeChiffres(chiffres) {
    var s = String(chiffres === null || chiffres === undefined ? '' : chiffres).replace(/\D/g, '');
    if (!s) return null;
    var ss = Number(s.slice(-2) || 0);
    var mm = Number(s.slice(-4, -2) || 0);
    var hh = Number(s.slice(0, -4) || 0);
    return hh * 3600 + mm * 60 + ss;
  }

  // L'inverse : la forme canonique d'une durée déjà enregistrée, pour que le
  // champ reparte de ce qu'il affiche.
  function chiffresDeDuree(secondes) {
    if (secondes === null || secondes === undefined || secondes === '') return '';
    var n = Number(secondes);
    if (!isFinite(n)) return '';
    n = Math.max(0, Math.round(n));
    var hh = Math.floor(n / 3600), mm = Math.floor((n % 3600) / 60), ss = n % 60;
    return sansZerosDeTete((hh ? String(hh) + deux(mm) : String(mm)) + deux(ss));
  }

  // « 00:50 » · « 13:00 » · « 02:00:00 ». Les heures ne s'affichent QUE si
  // elles existent : cinq caractères inutiles sur un gainage de dix secondes,
  // c'est cinq de trop.
  function formatChrono(secondes) {
    if (secondes === null || secondes === undefined || secondes === '') return '';
    var n = Number(secondes);
    if (!isFinite(n)) return '';
    n = Math.max(0, Math.round(n));
    var hh = Math.floor(n / 3600), mm = Math.floor((n % 3600) / 60), ss = n % 60;
    return (hh ? deux(hh) + ':' : '') + deux(mm) + ':' + deux(ss);
  }

  // Le libellé est rappelé sous le nom de l'exercice : sans lui, une ligne à
  // deux colonnes au milieu de lignes à trois désoriente.
  //
  // `effort` : la colonne n'existe QUE là où il y a des répétitions. Sur
  // `temps` et `distance_temps`, aucune colonne, aucune question, rien en base.
  // C'est une décision, pas un oubli — un RPE sur un gainage produisait deux
  // notations dans la même colonne, sur deux lignes voisines (`−1` sur un
  // développé, `9` sur une planche). On ne demande pas une donnée qu'on ne
  // sait pas formuler correctement.
  var GABARITS = {
    charge_reps:    { mesure: 'charge_reps',    champs: ['charge_kg', 'reps'],
                      effort: true,  libelle: 'CHARGE × REPS' },
    reps:           { mesure: 'reps',           champs: ['reps'],
                      effort: true,  libelle: 'REPS SEULES' },
    temps:          { mesure: 'temps',          champs: ['duree'],
                      effort: false, libelle: 'DURÉE' },
    distance_temps: { mesure: 'distance_temps', champs: ['duree', 'distance_km'],
                      effort: false, libelle: 'DURÉE · DISTANCE' },
    // 268 (C, v2_140) — UNE CHARGE PORTÉE OU POUSSÉE : sur une distance (marche du fermier, traîneau) ou pendant une durée (pincé de
    // disques). Pas de colonne d'effort : pas de répétitions (§3 ter.2) ; la distance se tape en mètres, la durée au pavé.
    charge_distance: { mesure: 'charge_distance', champs: ['charge_kg', 'distance_m'],
                       effort: false, libelle: 'CHARGE · DISTANCE' },
    charge_temps:    { mesure: 'charge_temps',    champs: ['charge_kg', 'duree'],
                       effort: false, libelle: 'CHARGE · DURÉE' }
  };

  var MESURES = Object.keys(GABARITS);

  // Une mesure inconnue — catalogue pas encore synchronisé, exercice ajouté
  // côté serveur — ne doit ni planter ni rendre une grille vide. On retombe sur
  // `charge_reps`, de loin la plus courante, et on TAIT le libellé : affirmer
  // « CHARGE × REPS » sur un exercice qu'on ne connaît pas serait mentir avec
  // aplomb. `inconnue` le dit à la vue.
  //
  // §9.17 — LA NATURE DE LA CHARGE DONNE SON NOM À LA COLONNE : « Lest (kg) » sur
  // une charge ajoutée, « Aide (kg) » sur une assistance. La mesure reste
  // `charge_reps` (mêmes champs, même grille) : seul l'en-tête change, et `nature`
  // dit à l'écran comment lire ce que l'on tape (l'aide se tape en positif,
  // `rangerAide`). Ni l'une ni l'autre pour une mesure inconnue : on ne nomme pas
  // ce qu'on ne connaît pas.
  var ENTETES_DE_CHARGE = { aide: 'AIDE (KG)', lest: 'LEST (KG)' };

  function natureDeCharge(exo) {
    var c = exo && exo.charge;
    return c === 'assistance' ? 'aide' : (c === 'ajoutee' ? 'lest' : null);
  }

  // L'EXERCICE À L'ÉLASTIQUE, qu'il résiste (`charge` : `elastique`) ou qu'il aide (`equipement`) : sa tension n'a pas de kilos fiables.
  function estALElastique(exo) { return !!exo && (exo.charge === 'elastique' || exo.equipement === 'elastique'); }

  // LE CORPS ENTRE DANS LA CHARGE de cet exercice : sa fiche en dit la part (`coef_pdc`).
  function corpsCompte(fiche) { return Number(fiche && fiche.coef_pdc) > 0; }
  // 01/01/2027 — cette part, pour comparer deux versions d'un même geste (pompes au sol 0,64, pieds surélevés 0,70) ; `null` : la fiche ne la dit pas.
  function partDuCorps(fiche) { return corpsCompte(fiche) ? Number(fiche.coef_pdc) : null; }

  // ══ LA CHARGE EFFECTIVE (12/12/2026, règle d'Aurélien : une seule formule du tonnage au poids du corps) ═══════════════
  // UNE fonction dit la charge soulevée PAR REP d'une série : `coef_pdc` de la fiche × le poids du jour + le lest − l'aide.
  // Tractions et dips à la barre 1,00 ; pompes ≈ 0,64 (convention : la part du poids du corps portée) ; `coef_pdc` vide ou 0 =
  // l'exercice se charge de l'extérieur (barre, machine) : la charge saisie, comme avant. Une aide (machine assistée) n'est
  // JAMAIS un poids soulevé : sans poids du corps pour la retrancher, la série n'est pas comptée. 23/12/2026 — l'aide est rangée en
  // NÉGATIF (`rangerAide`) : c'est sa valeur absolue qui se retranche (avant, un −30 valait 0 et la série comptait tout le corps).
  // Un élastique, qu'il résiste ou qu'il aide, n'a pas de kilos fiables (`estALElastique`) : pas comptée. Sans poids du corps connu
  // (aucune pesée : `Poids.poidsDeLaSeance`, sans limite d'âge depuis le 23/12/2026), ou quand l'aide notée dépasse le poids connu (c'est
  // lui qui n'est plus le bon), une série au poids du corps N'EST PAS COMPTÉE et `raison` vaut `'poids'` : l'écran le DIT (jamais un
  // « 0 t » silencieux). Rend `{ kg, raison }` : `kg` = null quand la série n'entre pas dans le tonnage.
  // Un coefficient est une CONVENTION, pas une mesure : il se lit dans le catalogue (`exercises.coef_pdc`), jamais recopié ici.
  function chargeEffective(serie, fiche, poidsKg) {
    var saisie = Number(serie && serie.charge_kg);
    saisie = isFinite(saisie) ? saisie : 0;
    var ch = saisie > 0 ? saisie : 0;
    var nature = natureDeCharge(fiche);
    if (!corpsCompte(fiche)) {
      if (nature === 'aide') return { kg: null, raison: 'aide' };
      return ch > 0 ? { kg: ch, raison: null } : { kg: null, raison: null };
    }
    if (estALElastique(fiche)) return { kg: null, raison: 'elastique' };
    // Une aide VIDE n'est pas une aide de 0 kg : on ne sait pas combien la machine a porté, la série n'est pas comptée.
    if (nature === 'aide' && (!serie || serie.charge_kg === null || serie.charge_kg === undefined || serie.charge_kg === '')) return { kg: null, raison: 'aide' };
    var p = Number(poidsKg);
    if (!(p > 0)) return { kg: null, raison: 'poids' };
    var kg = Number(fiche.coef_pdc) * p + (nature === 'lest' ? ch : 0) - (nature === 'aide' ? Math.abs(saisie) : 0);
    return kg > 0 ? { kg: kg, raison: null } : { kg: null, raison: 'poids' };
  }

  // LA PART DU CORPS QU'UN EXERCICE LESTÉ SOULÈVE AVEC SON LEST (23/12/2026) : la charge effective d'une série sans lest, donc la même formule. `0` : la
  // charge notée est toute la charge ; `null` : un lest dont on ne sait rien du corps (pas de pesée récente, ou pas de `coef_pdc`). Lue par les options
  // de la consigne (`optionsDeConsigne`), jamais recalculée par le moteur.
  function corpsPorte(fiche, poidsKg) {
    return natureDeCharge(fiche) === 'lest' ? chargeEffective({ charge_kg: 0 }, fiche, poidsKg).kg : 0;
  }

  // La phrase qui dit les séries laissées hors du tonnage faute de poids du corps (jamais un « 0 t » silencieux).
  // Une pesée d'aujourd'hui compte aussi pour une séance passée (la plus proche en date) : le même conseil sur une séance et sur un bilan.
  function phraseNonComptees(n) {
    return n + (n > 1 ? ' séries au poids du corps ne sont pas comptées' : ' série au poids du corps n\u2019est pas comptée') +
      ' : il me manque une pesée. Pèse-toi pour les compter.';
  }
  // 23/12/2026 — la pesée lue est loin de la séance (`Poids.poidsDeLaSeance().loin`) : l'écran dit laquelle, sans rien demander.
  function phraseDeLaPesee(date) { return 'Tes séries au poids du corps comptent avec ta pesée du ' + jourCourtDeNote(date).replace(/\.$/, '') + '.'; }

  function gabaritDe(exo) {
    var m = exo && exo.mesure;
    var g = Object.prototype.hasOwnProperty.call(GABARITS, m) ? GABARITS[m] : null;
    if (g) {
      var nature = g.mesure === 'charge_reps' ? natureDeCharge(exo) : null;
      if (nature === null) return g;
      return Object.assign({}, g, { nature: nature, entetes: { charge_kg: ENTETES_DE_CHARGE[nature] } });
    }
    return { mesure: 'charge_reps', champs: GABARITS.charge_reps.champs,
             effort: true, libelle: null, inconnue: true };
  }

  // ══ LES CHAMPS D'UNE SÉRIE (ECRAN §3 ter.5, prompt 131) ═══════════════════════
  //
  // ⚠️ UNE SEULE FONCTION DIT LES CHAMPS D'UNE SÉRIE : ceux de la MESURE (`gabaritDe`),
  // puis ceux du CATALOGUE (`exercises.champs_series`, v2_101 : « au cas par cas, jamais
  // un champ pour tout »). La mesure ne change pas — une Randonnée reste `distance_temps`,
  // donc le coach, les bilans, le jeu et les records ne voient rien de neuf. Tout le reste
  // la lit : la grille (`grilleDe`), la série vide, la reprise, l'envoi, les cases
  // remplies non validées, le compte de fin, la carte « Ce qui manque », le formateur.
  //
  // `champsDeSerie(exo)` rend des NOMS de champ (`CHAMPS_MESURE`) : Randonnée →
  // `['duree', 'distance_km', 'denivele_m']`, Escaliers → `['duree', 'etages']`. Une valeur
  // du catalogue que la table ne connaît pas est ignorée (on ne saisit pas ce qu'on ne sait
  // pas ranger). Sans fiche, la mesure inconnue : ses champs, et aucun en plus.
  // `colonnesDeSerie(exo)` : les COLONNES de `sets` de ces champs ; sans argument, TOUTES
  // celles que la table connaît — ce que porte toute série, quel que soit son exercice.
  function champsEnPlusDe(exo) {
    var l = exo && Array.isArray(exo.champs_series) ? exo.champs_series : [];
    var g = gabaritDe(exo);
    if (g.inconnue) return [];
    return l.filter(function (nom, i) {
      var c = Object.prototype.hasOwnProperty.call(CHAMPS_MESURE, nom) ? CHAMPS_MESURE[nom] : null;
      return !!c && c.facultatif === true && l.indexOf(nom) === i;
    });
  }
  function champsDeSerie(exo) {
    return gabaritDe(exo).champs.concat(champsEnPlusDe(exo));
  }
  function colonnesDeSerie(exo) {
    var noms = arguments.length ? champsDeSerie(exo) : Object.keys(CHAMPS_MESURE);
    var cles = [];
    noms.forEach(function (n) { var c = CHAMPS_MESURE[n].cle; if (cles.indexOf(c) < 0) cles.push(c); });   // 268 (C) : `distance_km` et `distance_m` partagent la colonne
    return cles;
  }
  // La grille d'un exercice : le gabarit de sa mesure, plus `colonnes` (les champs en
  // colonne), `dessous` (les champs sous la série) et la légende complétée (« DURÉE ·
  // ÉTAGES »). `programme` (l'éditeur de routine) : aucun champ en plus — `routine_sets`
  // n'a pas de colonne pour eux.
  // 245 — AUX HALTÈRES, la charge est la PAIRE (MOTEUR §10.1) : une ligne d'aide sous le champ de charge le dit (jamais sur une barre).
  var AIDE_DES_HALTERES = 'kg, les deux haltères';
  // 16/11/2026, 23/12/2026 — quand on ne tient qu'UN haltère pour les deux côtés à la fois (goblet, pull-over), la charge notée est L'HALTÈRE TENU (MOTEUR §10.1).
  var AIDE_DE_L_HALTERE = 'kg, l\u2019haltère';
  // 16/11/2026 — UNE SEULE NOTION pour « un exercice où l'on ne tient qu'UN haltère » : une liste NOMMÉE de slugs. Aucune colonne du
  // catalogue ne le porte (MOTEUR l. 782 : le côté est une variante du catalogue, jamais une case) ; le nom est du texte libre, jamais lu.
  // Les « Une Jambe » aux haltères ne sont PAS ici : on y tient un ou deux haltères, la paire reste notée.
  // 23/12/2026 (revue des écrans, M30) — et ceux où UN SEUL haltère se tient à deux mains, se pose sur le corps ou pend d'un côté : le squat goblet
  // demandait « les deux haltères » à un débutant qui n'en tient qu'un. Lus sur NOS fiches de mouvement (`v2/mouvements`), jamais devinés : le test
  // `v2-un-bras-un-haltere` relit chaque fiche et refuse celle qui montre un seul haltère sans être ici ou parmi ses exceptions, avec leur raison.
  // Un exercice ajouté au catalogue avec un seul haltère s'inscrit ICI, une fois ; `Moteur.equipementEffectif` en tire le matériel `haltere_seul`.
  // 30/12/2026 (décision d'Aurélien) — les variantes « un bras » (et le Kroc) en sont SORTIES : on y note les deux bras ensemble, comme au rowing (`EXERCICES_D_UN_COTE`).
  var EXERCICES_A_UN_SEUL_HALTERE = ['squat_goblet_haltere', 'squat_talons_sureleves_haltere', 'sumo_squat_haltere', 'souleve_terre_sumo_haltere',   // tenu à deux mains
    'extension_triceps_haltere', 'pull_over',
    'hip_thrust_haltere', 'leg_curl_haltere',                                                                        // posé sur le bassin, serré entre les pieds
    'flexion_laterale_haltere', 'extension_mollets_debout_haltere'];                                                 // dans une main, d'un seul côté
  // 15/12/2026 (v2_164) — `reglage` : ce que la personne a DIT de cet exercice (`Profil.reglageDeLExercice`) ; il l'emporte sur la liste du catalogue, jamais l'inverse.
  function unSeulHaltere(exo, reglage) {
    if (reglage && exo && exo.equipement === 'haltere' && (reglage.halteres === 'un' || reglage.halteres === 'paire')) return reglage.halteres === 'un';
    return !!exo && typeof exo.slug === 'string' && EXERCICES_A_UN_SEUL_HALTERE.indexOf(exo.slug) >= 0;
  }
  // 245 — UNE SEULE NOTION : la charge d'un exercice aux haltères (`equipement = haltere`) est la PAIRE, les deux ensemble —
  // sauf quand on n'en tient qu'un (`unSeulHaltere`) : l'haltère tenu. (Le matériel EFFECTIF `haltere_seul` du moteur n'est plus `haltere` : faux aussi.)
  // Où le geste met la charge, pour la DESSINER (le film du Winter Arc) : une barre au sol, du sol au-dessus de la tête (`tete`), des épaules au-dessus de la tête (`epaules`), au banc ou sur le dos (`debout`) ; un corps à la
  // barre de traction, aux barres parallèles, les mains à plat (`mains` : les pompes), le buste qui se redresse (`buste` : un crunch) ou sur un tapis. Une famille inconnue : le sol, le tapis. Aucune décision du coach ne la lit.
  var PLACES_DU_GESTE = { developpe_couche: 'banc', developpe_incline: 'banc', developpe_decline: 'banc', barre_au_front: 'banc', jm_press: 'banc', pull_over: 'banc', squat: 'debout', good_morning: 'debout',
    fentes: 'debout', mollets_debout: 'debout', developpe_epaules: 'epaules', push_press: 'epaules', jete: 'epaules', thruster: 'epaules', arrache: 'tete' };
  var PLACES_DU_CORPS = { tirage_vertical: 'traction', muscle_up: 'traction', dips_torse: 'dips', dips_triceps: 'dips', developpe_couche: 'mains', pompes_pike: 'mains', crunch: 'buste', sit_up: 'buste' };
  function placeDuGeste(exo) { var m = exo && exo.mouvement; return { barre: PLACES_DU_GESTE[m] || 'sol', corps: PLACES_DU_CORPS[m] || 'tapis' }; }
  function chargeEstLaPaire(exo, reglage) { return !!exo && exo.equipement === 'haltere' && !unSeulHaltere(exo, reglage); }
  // 14/12/2026 (décision d'Aurélien, maquette « poulie à deux câbles » v5, MOTEUR §10.1 delta) — À LA POULIE, la charge notée est le TOTAL des deux piles quand l'exercice
  // se fait à deux câbles (un écarté, une élévation latérale, un oiseau : 9 = 4,5 × 2), une seule pile sinon (un pushdown, un tirage). UNE liste NOMMÉE de slugs (aucune
  // colonne du catalogue ne le porte ; les variantes « Un Bras » n'y sont jamais) ; un exercice ajouté à deux câbles s'inscrit ICI, une fois. L'appoint compte double sur deux
  // câbles (1,25 par pile = 2,5 au total) : le pas se lit dans l'historique, qui est déjà noté ainsi. Le réglage par exercice (la question au bon moment) viendra de la fiche.
  var AIDE_DES_DEUX_CABLES = 'kg, total des deux câbles';
  var AIDE_D_UNE_PILE = 'kg, une pile';
  var EXERCICES_A_DEUX_CABLES = ['ecarte_assis_poulie', 'ecarte_couche_poulie', 'ecarte_incline_poulie', 'ecarte_poulie_haute', 'ecartes_poulie',
    'ecartes_poulie_basse', 'elevation_laterale_poulie', 'oiseau_poulie'];
  function deuxCables(exo, reglage) {
    if (!exo || exo.equipement !== 'poulie') return false;
    if (reglage && (reglage.cables === 1 || reglage.cables === 2)) return reglage.cables === 2;   // 15/12/2026 : ce que la personne a dit l'emporte
    return typeof exo.slug === 'string' && EXERCICES_A_DEUX_CABLES.indexOf(exo.slug) >= 0;
  }
  // 30/12/2026 (décision d'Aurélien, delta `2026-12-30-exercices-a-un-bras.md`) — UN CÔTÉ APRÈS L'AUTRE : la charge notée est celle des DEUX côtés ensemble, les reps
  // celles d'un seul (32 kg sur la pile, 11 de chaque côté : 64 × 11). Une liste NOMMÉE, et le côté qui travaille. `exercises.unilateral` ne suffit pas : il dit aussi
  // vrai d'une fente, d'un squat bulgare ou d'un curl alterné, où l'on tient DÉJÀ les deux haltères. Les « une jambe » aux haltères, la barre d'un côté, le kettlebell,
  // l'élastique et le poids du corps n'y sont pas : rien ne s'y double.
  var EXERCICES_D_UN_COTE = {
    developpe_couche_un_bras_haltere: 'bras', developpe_militaire_un_bras_haltere: 'bras', elevation_laterale_un_bras_haltere: 'bras',
    extension_triceps_dessus_tete_un_bras_haltere: 'bras', rowing_kroc_haltere: 'bras', rowing_haltere: 'bras', curl_concentre_haltere: 'bras',
    kickback_triceps_haltere: 'bras', oiseau_allonge_cote_haltere: 'bras',
    chest_press_un_bras_machine: 'bras', rowing_convergent_un_bras_machine: 'bras', rowing_divergent_un_bras_machine: 'bras', tirage_poitrine_un_bras_machine: 'bras',
    extension_mollets_une_jambe: 'jambe', extensions_une_jambe: 'jambe', leg_curl_allonge_une_jambe: 'jambe', leg_curl_assis_une_jambe: 'jambe',
    presse_a_cuisses_une_jambe: 'jambe', rear_kick_machine: 'jambe',
    curl_biceps_un_bras_poulie: 'bras', ecarte_un_bras_poulie: 'bras', elevation_laterale_un_bras_poulie: 'bras', extension_triceps_dessus_tete_un_bras_poulie: 'bras',
    extension_triceps_un_bras_poulie: 'bras', kickback_triceps_poulie: 'bras', oiseau_un_bras_poulie: 'bras', rowing_poulie_un_bras: 'bras',
    tirage_poitrine_un_bras: 'bras', tirage_poitrine_un_bras_genoux_poulie: 'bras', kickbacks_poulie: 'jambe'
  };
  // 'bras', 'jambe', ou `null` : l'exercice se fait-il un côté après l'autre, avec une charge qui se note en kilos ?
  function coteDeLExercice(exo) {
    return exo && typeof exo.slug === 'string' && Object.prototype.hasOwnProperty.call(EXERCICES_D_UN_COTE, exo.slug) ? EXERCICES_D_UN_COTE[exo.slug] : null;
  }
  // COMMENT ELLE LE NOTE : 'double' (les deux côtés ensemble), 'seul' (un seul), ou `null` : ce n'est pas un exercice d'un côté, ou d'anciennes séances existent et
  // elle n'a pas dit comment elle les notait (rien ne se devine : 64 lu à tort annoncerait 32). Aux haltères, la réponse existe déjà (`reglage.halteres`) et la paire
  // est la règle. Ailleurs, `reglage.cote` vient de `THUnCote`, et une réponse d'avant sur les câbles la vaut (une pile = un côté, le total = les deux).
  function noteDUnCote(exo, reglage) {
    if (!coteDeLExercice(exo)) return null;
    if (exo.equipement === 'haltere') return unSeulHaltere(exo, reglage) ? 'seul' : 'double';
    if (reglage && (reglage.cote === 'double' || reglage.cote === 'seul')) return reglage.cote;
    return reglage && reglage.cables === 2 ? 'double' : reglage && reglage.cables === 1 ? 'seul' : null;
  }
  // Le côté à dire quand la charge notée en compte deux : 'bras', 'jambe', ou `null`.
  function coteDouble(exo, reglage) { return noteDUnCote(exo, reglage) === 'double' ? coteDeLExercice(exo) : null; }
  // Ce qu'on met d'un côté, d'après la charge notée : la SEULE division par deux de l'app. Elle ne sert qu'à l'écran.
  function chargeDUnCote(charge) { var c = nombreFini(charge); return c === null ? null : Math.round(c * 50) / 100; }
  // « Soit 32 kg × 11 par bras. »
  function soitParCote(charge, reps, cote) {
    var c = chargeDUnCote(charge);
    return cote && c !== null && c > 0 && nombreFini(reps) !== null ? 'Soit ' + kgTexte(c) + '\u00a0×\u00a0' + nombreTexte(reps) + ' par ' + cote + '.' : null;
  }
  // « 16 kg notés, soit 8 par bras. » — sous la toute première série, quand rien d'avant ne permet de voir un oubli.
  function notesSoitParCote(charge, cote) {
    var c = chargeDUnCote(charge);
    return cote && c !== null && c > 0 ? kgTexte(charge) + ' notés, soit ' + nombreTexte(c) + ' par ' + cote + '.' : null;
  }
  // 268 (C) — la charge d'un portage ou d'une poussée dit ce qu'on tape, sous les en-têtes : aux haltères la paire (la marche du fermier) ;
  // sinon, sur une distance, ce qui est POSÉ sur le traîneau (jamais le traîneau) ; sur une durée, TOUT ce qu'on tient (le pincé de disques).
  var AIDE_DU_TRAINEAU = 'kg posés dessus';
  var AIDE_DE_CE_QU_ON_TIENT = 'kg, tout ce que tu tiens';
  function avecAideDeLUnite(g, exo, reglage) {
    var aide = null;
    var halteres = chargeEstLaPaire(exo, reglage) ? AIDE_DES_HALTERES : (unSeulHaltere(exo, reglage) ? AIDE_DE_L_HALTERE : null);
    var cote = coteDeLExercice(exo), note = noteDUnCote(exo, reglage);
    if (g.mesure === 'charge_reps' && note) return Object.assign({}, g, { aide: note === 'double' ? 'kg, les deux ' + cote + (cote === 'jambe' ? 's' : '') : 'kg, un' + (cote === 'jambe' ? 'e seule jambe' : ' seul bras'), cote: note === 'double' ? cote : null });
    if (g.mesure === 'charge_reps') aide = halteres || (deuxCables(exo, reglage) ? AIDE_DES_DEUX_CABLES : (exo && exo.equipement === 'poulie' ? AIDE_D_UNE_PILE : null));
    else if (g.mesure === 'charge_distance') aide = halteres || AIDE_DU_TRAINEAU;
    else if (g.mesure === 'charge_temps') aide = halteres || AIDE_DE_CE_QU_ON_TIENT;
    return aide ? Object.assign({}, g, { aide: aide }) : g;
  }
  // 15/12/2026 (v2_164, maquette « poulie / appoints » v5) — CE QUE LA PERSONNE PEUT DIRE du matériel d'un exercice, et ce qui s'affiche : UNE fonction, lue par la fiche.
  // Aux haltères : la paire ou un seul ; à la poulie (charge × reps) : une pile ou les deux câbles. Ailleurs `null` (rien à demander). `actuel` = ce qui est LU
  // aujourd'hui (le réglage dit, sinon le catalogue), `choisi` = la clé DITE (ou `null`) : « Revenir au réglage d'origine » n'existe que si elle l'a été.
  function materielDeLExercice(exo, reglage) {
    if (!exo) return null;
    // 30/12/2026 — un côté après l'autre, à la poulie ou à la machine : les deux ensemble, ou un seul. Sans réponse, la ligne le dit (`actuel` nul).
    var cote = coteDeLExercice(exo);
    if (cote && exo.equipement !== 'haltere' && gabaritDe(exo).mesure === 'charge_reps') {
      var note = noteDUnCote(exo, reglage), un = cote === 'jambe' ? 'Une seule jambe' : 'Un seul bras', les2 = cote === 'jambe' ? 'Les deux jambes ensemble' : 'Les deux bras ensemble';
      return { champ: 'cote', choisi: reglage && reglage.coteDit === true ? note : null, actuel: note,
        question: 'Comment tu notes la charge ?',
        options: [
          { cle: 'double', libelle: les2, sous: 'Tu mets 32 kg de chaque côté, tu notes 64.' },
          { cle: 'seul', libelle: un, sous: 'Tu mets 32 kg de chaque côté, tu notes 32.' }],
        resume: note === 'double' ? les2.toLowerCase() : note === 'seul' ? un.toLowerCase() : 'à préciser' };
    }
    if (exo.equipement === 'haltere' && exo.charge !== 'assistance' && exo.charge !== 'elastique') {
      var dit = reglage && (reglage.halteres === 'paire' || reglage.halteres === 'un') ? reglage.halteres : null;
      var a = unSeulHaltere(exo, reglage) ? 'un' : 'paire';
      return { champ: 'halteres', choisi: dit, actuel: a,
        question: 'Comment tu notes la charge ?',
        options: [
          { cle: 'paire', libelle: 'Les deux haltères ensemble', sous: 'Deux haltères de 16 kg, tu notes 32.' },
          { cle: 'un', libelle: 'Un seul haltère', sous: 'Un haltère de 16 kg, tu notes 16.' }],
        resume: a === 'un' ? 'un seul haltère' : 'les deux haltères ensemble' };
    }
    if (exo.equipement === 'poulie' && gabaritDe(exo).mesure === 'charge_reps') {
      var ditC = reglage && (reglage.cables === 1 || reglage.cables === 2) ? reglage.cables : null;
      var deux = deuxCables(exo, reglage);
      return { champ: 'cables', choisi: ditC, actuel: deux ? 2 : 1,
        question: 'Comment tu notes la charge ?',
        options: [
          { cle: 1, libelle: 'Une pile', sous: 'Un câble à la fois : tu notes la pile utilisée.' },
          { cle: 2, libelle: 'Le total des deux câbles', sous: 'Deux piles en même temps : 4,5 sur chaque, tu notes 9.' }],
        resume: deux ? 'total des deux câbles' : 'une pile' };
    }
    return null;
  }
  function grilleDe(exo, programme, reglage) {
    var g = gabaritDe(exo);
    var plus = programme ? [] : champsDeSerie(exo).slice(g.champs.length);
    var colonnes = g.champs.concat(plus.filter(function (n) { return CHAMPS_MESURE[n].place === 'colonne'; }));
    var dessous = plus.filter(function (n) { return CHAMPS_MESURE[n].place === 'dessous'; });
    if (!plus.length) return avecAideDeLUnite(Object.assign({}, g, { colonnes: g.champs, dessous: [] }), exo, reglage);
    return avecAideDeLUnite(Object.assign({}, g, {
      colonnes: colonnes, dessous: dessous,
      libelle: g.libelle ? [g.libelle].concat(plus.map(function (n) { return CHAMPS_MESURE[n].libelle; })).join(' \u00b7 ') : g.libelle
    }), exo, reglage);
  }

  function champDeMesure(nom) {
    if (nom === CHAMP_ELASTIQUE.cle) return CHAMP_ELASTIQUE;
    return Object.prototype.hasOwnProperty.call(CHAMPS_MESURE, nom)
      ? CHAMPS_MESURE[nom] : null;
  }

  // 132 (ECRAN-SAISIE §3 ter.6, MOTEUR §10 ter) — LA COLONNE « ÉLASTIQUE » d'un exercice noté par son nom : une case qui
  // ouvre la liste qui va avec l'exercice (grands élastiques ou mini-bandes). En résistance, le gabarit `reps` la reçoit
  // devant les reps ; sur une aide, elle remplace « AIDE (KG) ». Elle n'est PAS une colonne de mesure
  // (`CHAMPS_MESURE`) : elle n'existe que pour qui note par nom, et sa valeur est un nom, jamais un nombre — `sets.elastique`
  // s'écrit par `THProfil.ecrireSerie` (le nom, et le kg déclaré d'une aide). Obligatoire (§3 bis.3 bis) : une série
  // sans élastique passe au rouge, sauf si le coach en propose un (le gris), qui est alors validé.
  var CHAMP_ELASTIQUE = { cle: 'elastique', entete: 'ÉLASTIQUE', unite: null, facteur: 1, saisie: 'elastique',
                          manque: 'l’élastique' };
  // La grille d'un exercice noté par nom : `grilleDe` (sa mesure), où la colonne de charge — ou, en `reps`, une colonne
  // devant les reps — devient « ÉLASTIQUE ». `programme` (l'éditeur de routine) : jamais (comme la charge de départ).
  function grilleElastique(g) {
    var colonnes = ['elastique', 'reps'];
    return Object.assign({}, g, { champs: colonnes, colonnes: colonnes, dessous: [], elastique: true, nature: 'elastique',
      entetes: { elastique: CHAMP_ELASTIQUE.entete }, libelle: 'ÉLASTIQUE × REPS' });
  }

  // ══ 268 (E) — LES NOUVEAUX AU CATALOGUE, ET CE QU'ON Y TAPE ══════════════════════════════════════════════════
  //
  // Le catalogue vit en base (`exercises`) ; ce que le code sait, c'est la LISTE de ce qui est nouveau et depuis quand : un slug, la date
  // d'arrivée. Un exercice « Nouveau » le reste 30 jours, ou jusqu'à la première séance qui le contient (`faits`, le nombre de séances de
  // chaque exercice) : le premier des deux. Un slug que le catalogue de l'appareil ne contient pas encore (migration pas lancée, cache
  // d'avant) ne compte pas : l'onglet n'existe qu'avec ce qu'il montre.
  var NOUVEAUX_AU_CATALOGUE = Object.freeze({
    marche_du_fermier_halteres: '2026-11-07', poussee_de_traineau: '2026-11-07'
  });
  var JOURS_DE_NOUVEAUTE = 30;
  var ETIQUETTE_NOUVEAU = 'Nouveau';
  function estNouveau(slug, aujourdhui, faits) {
    if (!Object.prototype.hasOwnProperty.call(NOUVEAUX_AU_CATALOGUE, slug)) return false;
    if (faits && Number(faits[slug]) > 0) return false;
    var depuis = jourLocal(NOUVEAUX_AU_CATALOGUE[slug]), auj = jourLocal(aujourdhui);
    if (depuis === null || auj === null) return false;
    var jours = joursEntre(depuis, auj);
    return jours <= JOURS_DE_NOUVEAUTE;
  }
  // Les slugs nouveaux présents au catalogue de l'appareil, par nom.
  function nouveauxDuCatalogue(exercices, aujourdhui, faits) {
    return (exercices || []).filter(function (e) { return e && estNouveau(e.slug, aujourdhui, faits); })
      .sort(function (a, b) { return String(a.nom || a.slug).localeCompare(String(b.nom || b.slug), 'fr'); })
      .map(function (e) { return e.slug; });
  }
  // CE QU'ON Y TAPE, écrit comme les en-têtes de la grille (« KG · REPS », « DURÉE ») : on le sait avant d'ajouter l'exercice. Une mesure
  // inconnue : rien (on ne nomme pas ce qu'on ne connaît pas).
  var LIBELLES_DE_MESURE = { charge_reps: 'KG \u00b7 REPS', reps: 'REPS', temps: 'DUR\u00c9E', distance_temps: 'DUR\u00c9E \u00b7 DISTANCE',
                             charge_distance: 'KG \u00b7 DISTANCE', charge_temps: 'KG \u00b7 DUR\u00c9E' };
  function libelleDeMesure(exo) {
    var m = exo && exo.mesure;
    if (!Object.prototype.hasOwnProperty.call(LIBELLES_DE_MESURE, m)) return '';
    var nature = m === 'charge_reps' ? natureDeCharge(exo) : null;
    return nature ? ENTETES_DE_CHARGE[nature].replace(' (KG)', '') + ' \u00b7 REPS' : LIBELLES_DE_MESURE[m];
  }

  // La colonne « précédent » : 62 px. `formatMesure` y déborderait — on donne
  // la grandeur qui porte l'information, et elle seule.
  //   charge_reps → « 122,5×5 » · reps → « 12 » · temps → « 45 s »
  //   distance_temps → « 6 h 35 » (la distance ne tient pas, la durée gagne)
  function formatPrecedent(serie, mesure, nature, slug) {
    if (!serie) return '—';
    // 132 (ECRAN-SAISIE §3 ter.6) — une série notée par nom : « Noir × 12 », le formateur unique, quelle que soit la
    // grille d'aujourd'hui (un élastique retiré garde son nom ; revenu « en kg », la série d'avant dit encore son nom).
    if (serie.elastique !== null && serie.elastique !== undefined) return affichageElastique(serie);
    if (mesure === 'reps') {
      return serie.reps === null || serie.reps === undefined ? '—' : String(serie.reps);
    }
    // ⚠️ EN HORLOGE, comme le champ juste à côté. `formatDuree` dirait « 45 s »
    // à trois millimètres d'un champ qui dit « 00:45 » : deux écritures du même
    // chiffre sur la même ligne, et c'est la famille de défauts que l'audit v1
    // a cataloguée. La grille de saisie est une horloge ; le journal — cartes,
    // détail, résumés — reste en prose et garde `formatDuree`. Les deux ne se
    // rencontrent jamais.
    // Audit 130 n°5 (prompt 131) — « durée OU distance » : une série en distance seule
    // montre sa distance (le même formateur que le journal), jamais « — ».
    if (mesure === 'temps' || mesure === 'distance_temps') {
      var chrono = formatChrono(serie.duree_s);
      if (chrono) return chrono;
      return mesure === 'distance_temps' && serie.distance_m ? formatDistance(serie.distance_m) : '—';
    }
    // 268 (C) — UNE CHARGE PORTÉE : « 64 · 40 m », « 20 · 00:40 » (la durée en horloge, comme le champ juste à côté).
    if (mesure === 'charge_distance' || mesure === 'charge_temps') {
      var kgP = aValeur(serie.charge_kg) ? chargeEnColonne(serie.charge_kg) : '';
      var finP = mesure === 'charge_distance' ? (serie.distance_m ? formatDistance(serie.distance_m) : '') : formatChrono(serie.duree_s);
      return kgP && finP ? kgP + ' \u00b7 ' + finP : (kgP || finP || '\u2014');
    }
    if (serie.charge_kg === null || serie.charge_kg === undefined) return '—';
    // §9.17 — sous « AIDE (KG) », l'aide se lit comme elle se tape : sans signe.
    // La colonne est de 62 px : « Aide 22,5 kg » n'y tient pas, et l'en-tête de
    // la colonne d'à côté dit déjà ce que c'est.
    var kg = nature === 'aide' ? aideAffichee(serie.charge_kg) : serie.charge_kg;
    // 133 — 0 kg : « PDC×12 », jamais « 0×12 » (`chargeEnColonne`).
    return chargeEnColonne(kg, slug) +
      (serie.reps === null || serie.reps === undefined ? '' : '\u00d7' + serie.reps);
  }

  // ⚠️ `Number(null)` vaut ZÉRO, et `isFinite(0)` vaut vrai.
  //
  // Sans cette garde, une série dont le champ est vide remontait « 0 » comme
  // s'il avait été mesuré — la « planche à 0 » que ce chantier supprime,
  // réintroduite par la porte de derrière. Le test l'a attrapée avant l'écran.
  function valeurNumerique(s, champ) {
    var v = s && s[champ];
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  // Le maximum d'un champ sur un lot de séries, rendu en texte. `null` si
  // aucune série ne le porte — on n'affiche pas un zéro faute de mieux.
  function texteMax(series, champ, format) {
    var max = null;
    (series || []).forEach(function (s) {
      var v = valeurNumerique(s, champ);
      if (v === null) return;
      if (max === null || v > max) max = v;
    });
    return max === null ? null : format(max);
  }

  // ── Catalogue ───────────────────────────────────────────────────────────

  function indexerExercices(exercices) {
    var index = {};
    (exercices || []).forEach(function (e) {
      if (e && e.slug) index[e.slug] = e;
    });
    return index;
  }

  function nommer(index, slug) {
    var e = index && index[slug];
    return (e && e.nom) || (estPersonnel({ slug: slug }) ? 'Exercice personnel' : slug) || '(exercice inconnu)';
  }
  // 30/12/2026 (`THMonExercice`) — L'EXERCICE QU'UNE PERSONNE A AJOUTÉ. Son identifiant le dit même quand sa fiche n'est pas lisible : celui d'un
  // autre se lit « Exercice personnel », jamais son nom ni son identifiant.
  var PREFIXE_PERSONNEL = 'perso_';
  function estPersonnel(fiche) { return !!fiche && (!!fiche.proprietaire || String(fiche.slug || '').indexOf(PREFIXE_PERSONNEL) === 0); }

  // Dans « Remplacer », un exercice ajouté par la personne est représenté par celui du catalogue qui lui ressemble (`ressemble_a`), choisi par elle :
  // `repereDe` ; ses remplaçants directs sont ce voisin et ses frères (`freresPourRemplacer`). Aucune charge n'y passe : c'est `freresDe` que le moteur lit.
  function repereDe(index, slug) {
    var f = index && index[slug];
    return estPersonnel(f) && index[f.ressemble_a] ? f.ressemble_a : slug;
  }
  function freresPourRemplacer(index, slug) {
    var r = repereDe(index, slug), l = freresDe(index, r);
    return r === slug ? l : [r].concat(l);
  }
  // Et dans l'autre sens : ceux qu'elle a ajoutés et qui ressemblent à `slug` ou à un de ses frères.
  function ajoutesQuiRessemblent(index, slug) {
    var proches = freresPourRemplacer(index, slug).concat(slug);
    return Object.keys(index || {}).filter(function (s) { return s !== slug && estPersonnel(index[s]) && proches.indexOf(index[s].ressemble_a) >= 0; }).sort();
  }

  // MOTEUR §13.6 (49-U20) — LES FRÈRES d'un exercice : les exercices de même
  // `mouvement` au catalogue (`exercises.mouvement`, migration `v2_053`), lui
  // excepté. `NULL` = sans frère. Plus fin que la `famille` (affichage, repli
  // de calcul §13.3), qui n'en fait PAS des frères. C'est la seule lecture de
  // `mouvement` de l'app (registre NOTIONS). Triés par slug : la même liste à
  // chaque calcul.
  // 27/11/2026 (plancher roumain) — le `mouvement` d'UN exercice, ou `null` : la même lecture de la colonne, pour le plancher de réserve par mouvement
  // (`Moteur.cleDePlancher`) ; jamais une liste de frères, jamais un schéma.
  function mouvementDe(index, slug) {
    var e = index && index[slug];
    return e && typeof e.mouvement === 'string' && e.mouvement ? e.mouvement : null;
  }
  // 19/12/2026 (X07, Q57 B puis carte du 16/12 : « A ») — LA CONSIGNE DE GESTE d'un exercice, ou `null`. Une ligne tournée vers la barre ou le
  // sol, jamais vers une partie du corps, et seulement là où une étude l'a testée pour CE mouvement : le squat et le soulevé de terre à la barre
  // (Taylor 2017, Nadzalan 2019 et 2020 ; Grgic 2021). Une table de DONNÉES lue par `mouvement` et `equipement` (jamais par slug) : un
  // mouvement sans source n'y entre pas, et chaque entrée porte sa SOURCE dite en clair (« source faible », jamais « prouvé »).
  var SOURCE_FAIBLE_DU_GESTE = 'Source faible : trois petites études sur la force soulevée.';
  var CONSIGNES_DE_GESTE = {
    squat: { equipement: 'barre', texte: 'Envoie la barre vers le plafond.', source: SOURCE_FAIBLE_DU_GESTE },
    souleve_de_terre: { equipement: 'barre', texte: 'Pousse le sol pour décoller la barre.', source: SOURCE_FAIBLE_DU_GESTE }
  };
  function consigneDeGeste(index, slug) {
    var m = mouvementDe(index, slug);
    var c = m === null ? null : CONSIGNES_DE_GESTE[m];
    var e = index && index[slug];
    if (!c || !e || e.equipement !== c.equipement) return null;
    return { texte: c.texte, source: c.source };
  }
  // 23/12/2026 (décision d'Aurélien, carte « Je code repos, imprévu et temps restant ») — LA FICHE DE SÉCURITÉ d'un mouvement à la barre sur
  // le corps, ou `null`. Même forme que `consigneDeGeste` : une table de DONNÉES lue par `mouvement` et `equipement` (jamais par slug), chaque
  // entrée avec sa SOURCE dite en clair. Seulement ce que deux pages de coachs LUES disent mot pour mot (REP Fitness, Aimee Heckel, 2024 ; CrossFit,
  // Eric O'Connor, 2026) ; AUCUNE étude lue n'a testé qu'un rappel protège, et la fiche le dit. Rien pour le soulevé de terre, le
  // militaire ni la douleur : un mouvement sans source n'entre pas. Jamais une partie du corps, jamais un kilo.
  // 23/12/2026 (T02 Q42 C) — LE COUCHÉ (plat, incliné, décliné : une seule entrée) : deux pages de coachs lues (StrongLifts, Mehdi, 2024 ; Barbell Logic,
  // Nick Soleyn, 2020) disent les sécurités sous le point bas et les pouces autour de la barre ; Ban 2022 (un cas mortel, seul, sécurités trop basses) dit
  // pourquoi. Son `rappel` est la phrase du plan les jours où la charge prévue dépasse la plus lourde déjà faite (`Plan.securiteDeLExercice`).
  var SOURCE_DE_LA_SECURITE = 'Conseil de coachs (REP Fitness 2024, CrossFit 2026), pas une étude : aucune étude lue ne montre qu’un tel rappel protège.';
  var CONSIGNES_DE_SECURITE = {
    squat: { equipement: 'barre', titre: 'Squat à la barre : avant ta première série',
             lignes: ['Règle les sécurités juste sous ta position la plus basse.',
                      'Entraîne-toi à lâcher la barre avec une charge légère, pendant l’échauffement.'],
             source: SOURCE_DE_LA_SECURITE }
  };
  var SECURITE_DU_COUCHE = { cle: 'couche|barre', equipement: 'barre', titre: 'Développé couché à la barre : avant ta première série',
    lignes: ['Dans une cage, règle les sécurités juste sous ton point le plus bas, avant de t’allonger.',
             'Garde les pouces autour de la barre.'],
    rappel: 'Ta charge la plus lourde sur ce mouvement : règle les sécurités juste sous ton point le plus bas.',
    source: 'Conseil de coachs (StrongLifts 2024, Barbell Logic 2020), pas une étude : aucune étude lue ne montre qu’un tel rappel protège.' };
  ['developpe_couche', 'developpe_incline', 'developpe_decline'].forEach(function (m) { CONSIGNES_DE_SECURITE[m] = SECURITE_DU_COUCHE; });
  function consigneDeSecurite(index, slug) {
    var m = mouvementDe(index, slug);
    var c = m === null ? null : CONSIGNES_DE_SECURITE[m];
    var e = index && index[slug];
    if (!c || !e || e.equipement !== c.equipement) return null;
    return { cle: c.cle || m + '|' + c.equipement, titre: c.titre, lignes: c.lignes.slice(), rappel: c.rappel || null, source: c.source };
  }
  // Les exercices du MÊME geste que `slug` : lui-même, ses frères (`freresDe`, la seule lecture de `mouvement`) et le même matériel. Lue par la fiche
  // de sécurité (« jamais fait » = aucun d'eux dans l'historique).
  function memeGesteQue(index, slug) {
    var e = index && index[slug];
    if (!e) return [];
    return [slug].concat(freresDe(index, slug)).filter(function (s) { var x = index[s]; return x && x.equipement === e.equipement; });
  }
  // 23/12/2026 — les frères se rangent UNE fois par catalogue (`WeakMap` sur l'index), par mouvement : la fonction est lue pour chaque série
  // de l'historique (`THEquilibres`), et parcourir puis trier 866 fiches à chaque appel figeait S'entraîner une à trois secondes.
  // Un index se remplace, il ne se modifie pas en place ; chaque appel rend une liste neuve, que l'appelant peut trier.
  var FRERES_PAR_INDEX = new WeakMap();
  function mouvementDeLaFiche(e) { return e && typeof e.mouvement === 'string' && e.mouvement ? e.mouvement : null; }
  function freresDe(index, slug) {
    var m = mouvementDeLaFiche(index && index[slug]);
    if (m === null) return [];
    var parMouvement = FRERES_PAR_INDEX.get(index);
    if (!parMouvement) {
      parMouvement = new Map();
      Object.keys(index).sort().forEach(function (s) {
        var x = mouvementDeLaFiche(index[s]);
        if (x === null) return;
        if (parMouvement.has(x)) parMouvement.get(x).push(s); else parMouvement.set(x, [s]);
      });
      FRERES_PAR_INDEX.set(index, parMouvement);
    }
    return (parMouvement.get(m) || []).filter(function (s) { return s !== slug; });
  }

  // MOTEUR §13.6 bis (67A) — LA MÊME FAMILLE d'un exercice : les exercices de même `schema_mouvement` (pousser à
  // l'horizontale, tirer vers le bas, s'accroupir… ; les isolations par muscle), sans l'exercice lui-même ni un de
  // ses frères (`freresDe`). La seule lecture de `schema_mouvement` (registre NOTIONS) ; elle ne sert QU'À la feuille
  // « Remplacer » — jamais à un calcul, qui lit les frères. Une habileté n'a jamais de famille et n'en fait jamais
  // partie (la colonne la laisse à NULL ; la règle le garde aussi ici). Sans famille (NULL, colonne absente) : `[]`.
  // Triés par slug : l'ordre de présentation vient d'ailleurs (`Seance.exercicesProposes`).
  function cousinsDe(index, slug) {
    var e = index && index[slug];
    var f = e && !e.habilete && typeof e.schema_mouvement === 'string' && e.schema_mouvement ? e.schema_mouvement : null;
    if (f === null) return [];
    var freres = {};
    freresDe(index, slug).forEach(function (s) { freres[s] = true; });
    return Object.keys(index).filter(function (s) {
      var x = index[s];
      return s !== slug && !freres[s] && x && !x.habilete && !estPersonnel(x) && x.schema_mouvement === f;
    }).sort();
  }

  // CHOISIR UN EXERCICE (11/12/2026, ECRAN-SAISIE §7 quindecies.13) — LE REGROUPEMENT d'un exercice : le nom sous lequel
  // la recherche le range (« Développé Couché » pour « Développé Couché Prise Serrée (Barre) »), puis sa variante et son
  // matériel au toucher. Un AFFICHAGE seulement : chaque exercice garde son slug, son historique, ses records et ses
  // frères ; aucun calcul du coach ne lit le regroupement.
  //   · LA RÈGLE : la tête du nom (le nom sans la parenthèse du matériel, `teteDuNom`) ; puis le plus court début de
  //     cette tête, coupé à un mot, qui est lui-même la tête d'un exercice du catalogue ET partage son `mouvement` (les
  //     frères, `mouvementDe`) ou son échelle (`echelleDe`). Sans mouvement ni échelle, l'exercice garde sa tête. Jamais
  //     un nom inventé.
  //   · LES EXCEPTIONS RELUES (`REGROUPEMENTS_RELUS`, par slug, relues le 11/12/2026 avec trois tours de contradicteur) :
  //     là où le nom guide mieux que la règle (les dips réunis, la planche de calisthénie, le rowing inversé à part…).
  //   · Les exercices perso suivent la même règle. Mémorisé sur la référence de l'index (le catalogue se réassigne).
  var REGROUPEMENTS_RELUS = {
    arrache_muscle_barre: 'Arraché',
    crunch_bicyclette: 'Crunch Oblique',
    crunch_croise: 'Crunch Oblique',
    curl_poignet_arriere_debout_barre: 'Curl Poignets',
    dips_banc: 'Dips',
    dips_banc_lestes: 'Dips',
    dips_barre_droite: 'Dips',
    dips_coreens: 'Dips',
    dips_triceps: 'Dips',
    dips_triceps_assiste: 'Dips',
    dips_triceps_elastique: 'Dips',
    dips_triceps_lestes: 'Dips',
    machine_dips_assis: 'Dips',
    dragon_flag_negatif: 'Dragon Flag',
    fente_rotation_worlds_greatest: 'Fente',
    fente_sautee: 'Fente',
    front_lever_negatif: 'Front Lever',
    front_lever_raises: 'Front Lever',
    gainage_jacks: 'Gainage',
    gainage_pompe_basse: 'Gainage',
    gainage_tape_epaule: 'Gainage',
    planche_commando: 'Gainage',
    planche_laterale_abduction_elastique: 'Gainage Latéral',
    planche_laterale_montee_de_hanches: 'Gainage Latéral',
    planche_laterale_rotation: 'Gainage Latéral',
    muscle_up_kipping: 'Muscle-Up',
    ecarte_inverse_elastique: 'Oiseau',
    grenouille_equilibre: 'Planche',
    planche_complete_street: 'Planche',
    planche_groupee_avancee_street: 'Planche',
    planche_groupee_street: 'Planche',
    planche_jambes_ecartees_street: 'Planche',
    planche_penchee_parallettes: 'Planche',
    planche_penchee_street: 'Planche',
    pompes_claquees: 'Pompes',
    pompes_doigts: 'Pompes',
    pompes_hindoues: 'Pompes',
    pompes_pseudo_planche: 'Pompes',
    pompes_pic: 'Pompes Pike',
    pompes_pic_pieds_sureleves: 'Pompes Pike',
    pompes_planche_groupee: 'Pompes Planche',
    pompes_equilibre_libre: 'Pompes en Équilibre',
    pompes_equilibre_mur: 'Pompes en Équilibre',
    releve_jambes_obliques_suspendu: 'Relevé de Jambes',
    rowing_anneaux: 'Rowing Inversé',
    rowing_inverse: 'Rowing Inversé',
    rowing_inverse_pieds_sureleves: 'Rowing Inversé',
    rowing_sangles: 'Rowing Inversé',
    souleve_terre_kickstand_haltere: 'Soulevé de Terre Roumain',
    split_squat_bulgare_poids_du_corps: 'Squat Bulgare',
    step_up_peterson: 'Step-Up',
    step_up_poliquin: 'Step-Up',
    traction_supination_negative: 'Tractions',
    tractions_kipping: 'Tractions',
    tractions_l_sit: 'Tractions',
    tractions_machine_a_ecrire: 'Tractions',
    elevation_y_incline_haltere: 'Élévation Y'
  };
  function teteDuNom(nom) {
    return String(nom === null || nom === undefined ? '' : nom).replace(/\s*\([^()]*\)\s*$/, '').trim();
  }
  // Le matériel écrit dans le nom (« Poulie Haute » pour « Extension Triceps (Poulie Haute) »), ou `null`.
  function materielDuNom(nom) {
    var m = /\(([^()]*)\)\s*$/.exec(String(nom || ''));
    return m ? m[1].trim() : null;
  }
  var memoRegroupements = { index: null, r: null };
  function regroupementsDuCatalogue(index) {
    if (memoRegroupements.index === index && memoRegroupements.r) return memoRegroupements.r;
    var cles = {};      // tête → { 'm:…': true, 'e:…': true }
    var slugs = Object.keys(index || {}).filter(function (s) { return index[s] && index[s].slug; }).sort();
    var clesDe = function (x) {
      var k = [], m = mouvementDe(index, x.slug), e = echelleDe(x);
      if (m !== null) k.push('m:' + m);
      if (e !== null) k.push('e:' + e);
      return k;
    };
    slugs.forEach(function (s) {
      var t = teteDuNom(index[s].nom || s);
      if (!cles[t]) cles[t] = {};
      clesDe(index[s]).forEach(function (k) { cles[t][k] = true; });
    });
    var de = {}, membres = {};
    slugs.forEach(function (s) {
      var x = index[s], t = teteDuNom(x.nom || s), nom = t;
      var k = clesDe(x);
      if (Object.prototype.hasOwnProperty.call(REGROUPEMENTS_RELUS, s)) nom = REGROUPEMENTS_RELUS[s];
      else if (k.length) {
        var mots = t.split(' ');
        for (var n = 1; n < mots.length; n++) {
          var debut = mots.slice(0, n).join(' ');
          if (cles[debut] && k.some(function (c) { return cles[debut][c]; })) { nom = debut; break; }
        }
      }
      de[s] = nom;
      (membres[nom] = membres[nom] || []).push(s);
    });
    memoRegroupements = { index: index, r: { de: de, membres: membres } };
    return memoRegroupements.r;
  }
  // Le nom du regroupement d'un exercice (sa tête s'il est seul), et ses membres (lui compris, triés par slug).
  function regroupementDe(index, slug) {
    var r = regroupementsDuCatalogue(index);
    return Object.prototype.hasOwnProperty.call(r.de, slug) ? r.de[slug] : teteDuNom(nommer(index, slug));
  }
  // Le même geste sur le même matériel : un autre modèle de la machine, une variante à la même barre.
  function memePoste(index, a, b) {
    return !!index[a] && !!index[b] && index[a].equipement === index[b].equipement && regroupementDe(index, a) === regroupementDe(index, b);
  }
  function membresDuRegroupement(index, nom) {
    return (regroupementsDuCatalogue(index).membres[nom] || []).slice();
  }
  // La variante d'un exercice DANS son regroupement : la tête sans le nom du regroupement (« Prise Serrée »), '' pour la
  // variante de base ; une tête qui ne commence pas par le nom (une exception relue) se dit en entier.
  function varianteDansLeRegroupement(nomDuRegroupement, nomDeLExercice) {
    var t = teteDuNom(nomDeLExercice), r = String(nomDuRegroupement || '');
    if (t === r) return '';
    return t.indexOf(r + ' ') === 0 ? t.slice(r.length + 1) : t;
  }
  // L'échelle d'un regroupement, quand plus de la moitié de ses membres en sont des marches (la planche, le front lever) :
  // la fiche les range alors de la plus facile à la plus dure (`echelle_rang`, lu ici seulement). `null` sinon.
  function echelleDuRegroupement(index, slugs) {
    var n = {};
    (slugs || []).forEach(function (s) { var e = echelleDe(index[s]); if (e !== null) n[e] = (n[e] || 0) + 1; });
    var e = Object.keys(n).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); })[0];
    return e && n[e] * 2 > slugs.length ? e : null;
  }
  // Les membres dans l'ordre de la fiche : les marches de l'échelle du regroupement d'abord (rang, puis slug), puis la
  // variante de base, puis les autres variantes par ordre alphabétique de leur nom, matériel compris.
  function membresRanges(index, nom) {
    var l = membresDuRegroupement(index, nom), ech = echelleDuRegroupement(index, l);
    var cle = function (s) {
      var x = index[s], marche = ech !== null && echelleDe(x) === ech;
      return [marche ? 0 : 1, marche ? x.echelle_rang : 0, varianteDansLeRegroupement(nom, x.nom) === '' ? 0 : 1,
              String(x.nom || s).toLowerCase()];
    };
    var c = {};
    l.forEach(function (s) { c[s] = cle(s); });
    return l.sort(function (a, b) {
      for (var i = 0; i < 4; i++) { if (c[a][i] < c[b][i]) return -1; if (c[a][i] > c[b][i]) return 1; }
      return a < b ? -1 : a > b ? 1 : 0;
    });
  }
  // La garde : les exceptions qui ne visent aucun exercice du catalogue lu (un slug renommé, retiré). Vide d'ordinaire.
  function exceptionsOrphelines(index) {
    return Object.keys(REGROUPEMENTS_RELUS).filter(function (s) { return !(index && index[s]); }).sort();
  }

  // 188-1 (MOTEUR §9.27) — LE SENS D'UN TIRAGE OU D'UNE POUSSÉE : `'horizontal'` ou `'vertical'` d'après le
  // `schema_mouvement` du catalogue (`pousser_horizontal`, `tirer_vertical`…), ou `null` (un autre schéma, une colonne
  // absente, une habileté). Avec `cousinsDe`, la SEULE lecture de `schema_mouvement` : les cartes d'équilibre de la
  // semaine (`equilibres.js`) comparent le tirage et la poussée à l'horizontale, puis à la verticale.
  function sensDuMouvement(fiche) {
    var m = fiche && !fiche.habilete && typeof fiche.schema_mouvement === 'string' ? fiche.schema_mouvement : '';
    var r = /^(?:pousser|tirer)_(horizontal|vertical)$/.exec(m);
    return r ? r[1] : null;
  }

  // MOTEUR §9.17 (50-1) — LA VERSION LESTÉE d'un exercice libre : l'exercice du
  // catalogue dont `parent` EST lui et dont la charge est ajoutée
  // (`charge = ajoutee` : `tractions_leste` pour `tractions`). C'est un AUTRE
  // exercice, avec son histoire, son palier et son compteur (§8.4) : « J'ai du
  // lest » le met à la place de l'exercice libre. `null` quand le catalogue n'en
  // a pas — la carte du lest ne promet alors pas ce qu'elle ne sait pas livrer.
  // Avec `baseDeVariante`, la seule lecture de `parent` de l'app (registre NOTIONS). Triée par
  // slug : la même version à chaque calcul.
  function lesteDe(index, slug) {
    if (!index || !slug) return null;
    var versions = Object.keys(index).filter(function (s) {
      var x = index[s];
      return s !== slug && x && x.parent === slug && x.charge === 'ajoutee';
    }).sort();
    return versions.length ? versions[0] : null;
  }

  // 30/12/2026 (specs/deltas/2026-12-30-ou-se-met-le-lest.md) — OÙ SE MET LE POIDS d'une version lestée. La carte disait « une ceinture ou un gilet » partout : au relevé de jambes, à la taille,
  // il ne charge pas les jambes. Une table de DONNÉES par version lestée (le catalogue ne porte pas l'endroit), relue par le test sur tout le catalogue ; une version absente : aucun endroit dit.
  // `ou` : la ceinture et le gilet se possèdent une fois pour toutes, « Pas de lest » y vaut pour tous (`commun`) ; un disque, un haltère ou des poids de chevilles, pour cet exercice seulement.
  var LESTS = {
    ceinture: { dit: 'Avec une ceinture ou un gilet', commun: true },
    dos: { dit: 'Avec un gilet, ou un disque posé sur le haut du dos', commun: true },
    cuisses: { dit: 'Avec un disque posé sur les cuisses' },
    poitrine: { dit: 'Avec un disque tenu contre la poitrine' },
    mains: { dit: 'Avec un poids tenu devant toi' },
    chevilles: { dit: 'Avec des poids aux chevilles' }
  };
  var PLACES_DU_LEST = {
    tractions_leste: 'ceinture', tractions_prise_neutre_lestees: 'ceinture', tractions_supination_lestees: 'ceinture', dips_torse_lestes: 'ceinture', dips_triceps_lestes: 'ceinture', muscle_up_leste: 'ceinture',
    pompes_lestees: 'dos', dips_banc_lestes: 'cuisses',
    crunch_leste: 'poitrine', crunch_decline_disque: 'poitrine', sit_up_decline_leste_disque: 'poitrine', extension_dos_hyperextension_lestee: 'poitrine',
    pistol_squat_leste: 'mains', rotation_russe_leste: 'mains',
    releve_jambes_suspendu_leste_lest_cheville: 'chevilles', kickback_fessier_quatre_pattes_lest_cheville: 'chevilles'
  };
  function lestDe(slug) {
    var ou = Object.prototype.hasOwnProperty.call(PLACES_DU_LEST, slug) ? PLACES_DU_LEST[slug] : null;
    return ou === null ? null : { ou: ou, dit: LESTS[ou].dit, commun: LESTS[ou].commun === true };
  }

  // L'exercice dont celui-ci est une VARIANTE (le couché aux haltères pour le décliné) : `parent`, quand la charge n'est pas un lest. `null` sinon. Il dit un
  // ordre de grandeur (l'import, 26/12/2026), jamais une charge ni une consigne.
  function baseDeVariante(fiche) { return fiche && fiche.charge !== 'ajoutee' && fiche.parent || null; }

  // LE MEILLEUR d'un exercice, tel que la page d'exercice l'écrit (« Dernière séance », le record) — et, depuis 127,
  // « Ton échelle » (ECRAN-SAISIE §7 quater.6), qui montre le même chiffre. Les mêmes clés que la carte de séance,
  // dans le même ordre : `charge` et `reps` d'abord, les autres grandeurs ensuite. (Venu de `rendu.js`, inchangé.)
  function texteMeilleure(m) {
    if (!m) return '';
    if (m.charge !== null && m.charge !== undefined) {
      return formatMesure({ charge_kg: m.charge, reps: m.reps }, m.exercise_slug);
    }
    if (!m.valeur) return '';
    return m.valeur + (m.complement ? ' ' + m.complement : '');
  }

  // ══ MOTEUR §9.17 bis (127) — L'ÉCHELLE DES VARIANTES ═════════════════════════
  //
  // Le catalogue range les variantes d'un mouvement au poids du corps en ÉCHELLE (`exercises.echelle`,
  // `exercises.echelle_rang`, v2_099 ; 1 = la plus facile, un rang peut être partagé). La seule lecture des deux
  // colonnes de l'app (registre NOTIONS) : la marche suivante (`marcheSuivante`) et la carte « Ton échelle » de la
  // page d'exercice (`vueEchelle`). Une ligne SANS les colonnes (v2_099 pas lancée, cache d'avant) n'est sur aucune
  // échelle : rien ne change pour elle. Référence : `echelle127.py`.
  // 24/12/2026 — UNE TRACTION SANS AIDE : un tirage vertical au poids du corps, lesté ou non, compté en reps. Le catalogue le dit (`mouvement`, `equipement`, `mesure`), sauf
  // pour ces variantes complètes qui n'ont pas de `mouvement` ; sautée, les jambes font le départ. Ni machine, ni élastique, ni aide (une charge négative).
  var TRACTIONS_SANS_MOUVEMENT = ['tractions_archer', 'traction_un_bras', 'tractions_l_sit', 'tractions_machine_a_ecrire'], TRACTIONS_AVEC_ELAN = ['tractions_sautees'];
  function estTractionSansAide(x, serie) {
    if (!x || x.equipement !== 'aucun' || x.mesure === 'temps' || TRACTIONS_AVEC_ELAN.indexOf(x.slug) >= 0) return false;
    return (x.mouvement === 'tirage_vertical' || TRACTIONS_SANS_MOUVEMENT.indexOf(x.slug) >= 0) && !(serie && (Number(serie.charge_kg) < 0 || serie.elastique));
  }
  function echelleDe(x) {
    return x && typeof x.echelle === 'string' && x.echelle && typeof x.echelle_rang === 'number' ? x.echelle : null;
  }
  // Une habileté (`nature = habilete` : archer, un bras, anneaux, le muscle-up) n'est jamais proposée par le coach.
  // `habilete` (v2_071) dit la même chose (`exercises_nature_habilete`) : une ligne sans `nature` la lit.
  function estDeForce(x) {
    return x.nature ? x.nature === 'force' : x.habilete !== true;
  }
  // 195-3 — les marches d'une échelle, de la plus facile à la plus dure (à rang égal : par slug), et le rang d'une marche : la
  // seule lecture de `echelle_rang` pour le générateur de calisthénie, qui ne la lit pas lui-même.
  function marchesTriees(index, echelle) {
    return marchesDe(index, echelle).slice().sort(function (a, b) { return a.echelle_rang - b.echelle_rang || parSlug(a, b); });
  }
  // `b` est la même chose que `a`, en plus dur : sa version lestée, ou un rang plus haut de son échelle.
  function versionPlusDure(index, a, b) {
    var x = (index || {})[a], y = (index || {})[b];
    return !!x && !!y && (lesteDe(index, a) === b || (echelleDe(x) !== null && echelleDe(x) === echelleDe(y) && rangDeLEchelle(y) > rangDeLEchelle(x)));
  }
  function rangDeLEchelle(x) { return echelleDe(x) !== null ? x.echelle_rang : null; }
  function parSlug(a, b) { return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0; }
  function marchesDe(index, echelle) {
    return Object.keys(index || {}).map(function (s) { return index[s]; })
      .filter(function (x) { return echelleDe(x) === echelle; });
  }
  // 14/12/2026 (« Parler au coach », intention `competence`) — LES LIENS ENTRE ÉCHELLES. Une figure en suppose d'autres : le muscle-up
  // tire sur les tractions ET les dips. Chaque lien nomme l'échelle et la marche qu'il suppose (le slug, jamais un rang : une
  // renumérotation du catalogue ne le casse pas), et porte sa SOURCE : un repère chiffré (`repere`) n'existe que s'il vient d'une page lue
  // (niveau `C`) ; sans repère, le lien dit seulement « conseillé » (cité par la plupart des spécialistes lus, fourchettes de 5 à 15
  // selon l'auteur, aucun seuil commun). Un conseil, jamais un blocage : rien ici ne retire une marche ni n'en interdit une.
  // `note` : ce que disent les sources, mot pour mot de la recherche (recherche/echelles-liens/RESULTAT-1.md).
  // 23/12/2026 (maquette « tirer d'un côté, pousser de l'autre », validée) — chaque lien est une COLONNE de la figure : `voie` (`tirer`, `pousser`) la nomme et
  // reçoit les marches de l'échelle de la figure qui portent la même `echelle_voie` au catalogue. `un` : une répétition complète, dite dans une phrase ;
  // `depart` : le chiffre du questionnaire qui la dit (`profiles.depart_calisthenie`), s'il y en a un.
  // `le`, `a` : la figure dans une phrase ; `chemin` : ce qu'elle est ; `coachs` : ce que disent les pages lues ; `precisions` : une marche en trois mots.
  var NOTE_SANS_SEUIL = 'de 5 à 15 reps selon l\u2019auteur, aucun seuil commun';
  // Le bas de la fourchette lue (5 à 15) : la base d'un lien sans repère chiffré.
  var SOCLE_SANS_REPERE = 5;
  // Les reps qu'un lien demande à sa base, qu'il ait un repère chiffré ou non. Le chemin et la séance lisent celle-ci.
  function seuilDuLien(l) { return l.repere ? l.repere.n : SOCLE_SANS_REPERE; }
  var LIEN_TRACTIONS = { echelle: 'tractions', voie: 'tirer', titre: 'Tractions', un: 'traction complète', depart: 'tractions', marche: 'tractions', repere: null, niveau: 'C', note: NOTE_SANS_SEUIL };
  var LIEN_DIPS = { echelle: 'dips_torse', voie: 'pousser', titre: 'Dips', un: 'dip complet', depart: 'dips', marche: 'dips_torse', repere: null, niveau: 'C', note: NOTE_SANS_SEUIL };
  function lienAvecRepere(lien, n, unite) { return Object.assign({}, lien, { repere: { n: n, unite: unite }, note: 'FitnessVolt' }); }
  var COACHS_MUSCLE_UP = 'La plupart demandent d\u2019abord des tractions et des dips solides, mais pas le même nombre : de 5 à 15 reps. C\u2019est un repère, tu peux essayer avant.';
  var LIENS_DE_FIGURES = Object.freeze({
    muscle_up: { nom: 'Muscle-up', le: 'le muscle-up', a: 'Au muscle-up', chemin: 'Le muscle-up, c\u2019est une traction puis un dip.',
      coachs: COACHS_MUSCLE_UP + ' L\u2019élastique aide à faire le geste entier.',
      precisions: { muscle_up_negatif: 'descente lente', transition_muscle_up: 'le passage au-dessus' }, liens: [LIEN_TRACTIONS, LIEN_DIPS] },
    // Une figure à part (Aurélien, 23/12/2026 : le muscle-up à la barre est le sommet de SON échelle) : la suite proposée une fois le muscle-up acquis (`VOISINES`).
    muscle_up_anneaux: { nom: 'Muscle-up aux anneaux', le: 'le muscle-up aux anneaux', a: 'Au muscle-up aux anneaux', chemin: 'Le muscle-up aux anneaux, c\u2019est une traction puis un dip.',
      coachs: COACHS_MUSCLE_UP, liens: [LIEN_TRACTIONS, LIEN_DIPS] },
    front_lever: { nom: 'Front lever', le: 'le front lever', a: 'Au front lever', chemin: 'Le front lever part des tractions.', liens: [lienAvecRepere(LIEN_TRACTIONS, 8, 'tractions strictes')] },
    back_lever: { nom: 'Back lever', le: 'le back lever', a: 'Au back lever', chemin: 'Le back lever part des tractions.', liens: [lienAvecRepere(LIEN_TRACTIONS, 5, 'tractions strictes')] },
    drapeau: { nom: 'Drapeau', le: 'le drapeau', a: 'Au drapeau', chemin: 'Au drapeau, un bras tire et l\u2019autre pousse.', liens: [
      lienAvecRepere(LIEN_TRACTIONS, 8, 'tractions strictes'),
      { echelle: 'pompes_pike', voie: 'pousser', titre: 'Pompes pike', un: 'pompe pike complète', marche: 'pompes_pike', repere: { n: 10, unite: 'pompes pike' }, niveau: 'C', note: 'FitnessVolt' }
    ] },
    planche_street: { nom: 'Planche', le: 'la planche', a: 'À la planche', chemin: 'La planche part des pompes.', liens: [
      { echelle: 'pompes', voie: 'pousser', titre: 'Pompes', un: 'pompe complète', depart: 'pompes', marche: 'pompes', repere: { n: 20, unite: 'pompes' }, niveau: 'C', note: 'FitnessVolt' }
    ] },
    poirier: { nom: 'Poirier', le: 'le poirier', a: 'Au poirier', liens: [] },
    // 15/12/2026 — LE GRAND ÉCART : une figure, DEUX échelles propres (v2_162), aucun lien, aucun « Viser » (le programme ne la construit pas).
    // La note vient de recherche/mobilite/R-ECHELLES-DE-MOBILITE-2.md (K) : aucun délai, une marche se tient ou non.
    grand_ecart: { nom: 'Grand écart', le: 'le grand écart', a: 'Au grand écart', liens: [], propres: ['ecart_facial', 'ecart_lateral'], titres: { ecart_facial: 'Jambe devant', ecart_lateral: 'Jambes sur les côtés' }, sansViser: true,
                   note: 'Aucun délai : une marche se tient ou non. Tout le monde ne descend pas aussi bas, même avec du travail : ne pas arriver à une marche ne te retire rien.' }
  });
  // Le chiffre du questionnaire (`profiles.depart_calisthenie`) qui dit le maximum de CET exercice (`tractions`, `pompes`, `dips`), ou `null`. Lu sur les liens : une seule table.
  function chiffreDuDepart(slug) {
    var trouve = null;
    Object.keys(LIENS_DE_FIGURES).forEach(function (f) { LIENS_DE_FIGURES[f].liens.forEach(function (l) { if (l.depart && l.marche === slug) trouve = l.depart; }); });
    return trouve;
  }
  // Les échelles PROPRES d'une figure (celle qu'elle se montre à elle-même) : la clé de la figure, sauf mention `propres`. Une échelle absente du catalogue est écartée.
  function propresDeLaFigure(index, figure) {
    var def = LIENS_DE_FIGURES[figure];
    if (!def) return [];
    return (def.propres || [figure]).filter(function (E) { return marchesDe(index, E).length > 0; });
  }
  // Cet exercice est-il une étape de cette figure, ou de ce dont elle part (les tractions, les dips) ? Faux pour une priorité qui n'est pas une figure.
  function estDeLaFigure(index, figure, slug) {
    var E = echelleDe(index[slug]);
    return E !== null && figureAViser(figure) && propresDeLaFigure(index, figure).concat(LIENS_DE_FIGURES[figure].liens.map(function (l) { return l.echelle; })).indexOf(E) >= 0;
  }
  // Les figures que la personne peut viser : celles dont l'échelle est au catalogue (la liste que « Parler au coach » envoie au modèle).
  function figuresVisables(index) {
    return Object.keys(LIENS_DE_FIGURES).filter(function (f) { return propresDeLaFigure(index, f).length > 0; });
  }
  // Celle qu'on peut mettre en priorité (26/12/2026) : `Profil.choixDe`, l'écran « Ma priorité » et `THFigure` lisent la même règle.
  function figureAViser(cle) { return typeof cle === 'string' && Object.prototype.hasOwnProperty.call(LIENS_DE_FIGURES, cle) && LIENS_DE_FIGURES[cle].sansViser !== true; }
  // 23/12/2026 — la voie d'une marche (`exercises.echelle_voie`, v2_183) : `tirer`, `pousser`, ou `null` (le tronc commun, et toute échelle à une seule colonne).
  // La seule lecture de la colonne.
  function voieDe(x) { return echelleDe(x) !== null && (x.echelle_voie === 'tirer' || x.echelle_voie === 'pousser') ? x.echelle_voie : null; }

  // OÙ EN EST LA PERSONNE POUR UNE FIGURE, ET CE QUI VIENT ENSUITE (23/12/2026). UNE fonction, lue par le chat (« Où tu en es »), par le programme de
  // calisthénie (`Generateur.genererCalisthenie`) et par sa phrase : les trois disent la même étape.
  //   · `lire(slug)` : ce que ses séances disent d'un exercice (`faits.faitsDesMarches`) : `{ date, reps (la meilleure série), duree, tenue, meilleure }`, ou `null` ;
  //   · `o.depart` : ce qu'elle a dit au questionnaire (`profiles.depart_calisthenie`) ; `o.libre(slug)` : faux pour une marche écartée ou infaisable.
  //     `o.compte(slug)` : cette marche de la figure compte-t-elle comme faite ? Absent : dès une fois ; une figure en priorité attend plusieurs séances (`THFigure`).
  // Rend `{ figure, nom, def, chemins: [{ echelle, titre, colonnes, tronc, sommet, etapes, commence }] }`, ou `null` (figure inconnue).
  //   · une COLONNE par lien : `{ voie, titre, un, socle, marches }` : la base (la marche du lien, `seuil` = son repère, sinon SOCLE_SANS_REPERE), puis les marches
  //     de l'échelle qui portent sa voie, de la plus facile à la plus dure ;
  //   · le TRONC : les marches sans voie, par rang ; le dernier rang est le sommet. Une aide (élastique, machine) ne s'y montre que faite : elle ne prouve pas la marche ;
  //   · les ÉTAPES : la première marche pas encore acquise de CHAQUE colonne ; toutes les colonnes acquises : celle du tronc (`etapes` à plusieurs = au choix) ;
  //     `[]` au sommet. Une base sans aucune donnée a `connu: false` : elle se demande, elle ne se compte jamais comme une faiblesse.
  function acquise(x, f) {
    if (!f) return false;
    if (x.mesure === 'temps') { var s = seuilDeLaMarche(x); return s === null || (typeof f.duree === 'number' && f.duree >= s); }
    return f.tenue === true;
  }
  function ouEnEstPourFigure(index, figure, lire, o) {
    var def = LIENS_DE_FIGURES[figure], propres = propresDeLaFigure(index, figure), opt = o || {};
    if (!def || !propres.length) return null;
    var libre = typeof opt.libre === 'function' ? opt.libre : function () { return true; };
    var depart = opt.depart || {};
    var vue = function (x) {
      var f = lire(x.slug), compte = !!f && (typeof opt.compte !== 'function' || opt.compte(x.slug));
      return { slug: x.slug, nom: x.nom || x.slug, precision: (def.precisions && def.precisions[x.slug]) || null, rang: x.echelle_rang,
               aide: x.charge === 'assistance', fait: f || null, compte: compte, acquise: compte && acquise(x, f) };
    };
    var chemins = propres.map(function (E, k) {
      var toutes = marchesTriees(index, E).filter(function (x) { return libre(x.slug) || !!lire(x.slug); });
      var rangs = [];
      toutes.filter(function (x) { return voieDe(x) === null; }).map(vue).forEach(function (m) {
        if (m.aide && !m.fait) return;
        var r = rangs[rangs.length - 1];
        if (!r || r.rang !== m.rang) rangs.push(r = { rang: m.rang, marches: [] });
        r.marches.push(m);
      });
      var sansAide = function (m) { return !m.aide; };
      var troncFait = rangs.some(function (r) { return r.marches.some(function (m) { return sansAide(m) && m.compte; }); });
      var colonnes = (k === 0 ? def.liens : []).map(function (l) {
        var cle = marchesDe(index, l.echelle).filter(function (x) { return x.slug === l.marche; })[0] || null;
        var marches = toutes.filter(function (x) { return voieDe(x) === l.voie; }).map(vue);
        var seuil = seuilDuLien(l);
        var dit = l.depart && typeof depart[l.depart] === 'number' ? depart[l.depart] : null;
        var f = cle ? lire(cle.slug) : null;
        var connue = marchesDe(index, l.echelle).filter(function (x) { return !!lire(x.slug); });
        var auDessus = !!cle && connue.some(function (x) { return x.echelle_rang > cle.echelle_rang; });
        var reps = f && typeof f.reps === 'number' ? Math.max(f.reps, dit || 0) : dit;
        var lestee = connue.filter(function (x) { return x.charge === 'ajoutee' && lire(x.slug).meilleure; })[0] || null;
        var dessous = cle ? marcheDEnDessous(index, cle.slug) : null;
        var socle = {
          echelle: l.echelle, depart: l.depart || null, slug: cle ? cle.slug : l.marche, nom: l.titre, un: l.un, seuil: seuil, reps: reps, fait: f || null,
          connu: connue.length > 0 || dit !== null || troncFait || marches.some(function (m) { return !!m.fait; }),
          // la base est là : assez de reps, une marche plus dure de son échelle, ou déjà une marche de cette colonne ou du tronc
          acquise: auDessus || (reps !== null && reps >= seuil) || (!!f && typeof f.reps !== 'number' && f.tenue === true) || troncFait || marches.some(function (m) { return m.compte; }),
          // pas encore une répétition complète : la marche d'en dessous (la négative)
          dessous: !(reps >= 1) && dessous ? { slug: dessous.slug, nom: dessous.nom || dessous.slug } : null,
          lestee: lestee ? { slug: lestee.slug, nom: lestee.nom || lestee.slug, meilleure: lire(lestee.slug).meilleure } : null
        };
        return { voie: l.voie, titre: l.titre, repere: l.repere, note: l.note, socle: socle, marches: marches };
      });
      var etapes = [];
      colonnes.forEach(function (c, i) {
        if (troncFait) return;
        if (!c.socle.acquise) return etapes.push({ slug: (c.socle.dessous || c.socle).slug, nom: (c.socle.dessous || c.socle).nom, colonne: i, socle: true, connu: c.socle.connu, enCours: !!c.socle.fait });
        var haute = c.marches.reduce(function (h, m, j) { return m.acquise ? j : h; }, -1);
        var m = c.marches[haute + 1];
        if (m) etapes.push({ slug: m.slug, nom: m.nom, colonne: i, socle: false, connu: true, enCours: !!m.fait });
      });
      var dernier = rangs[rangs.length - 1] || null;
      if (!etapes.length && dernier) {
        // le rang le plus haut qui a une marche acquise ; le sommet est fait dès sa première répétition ou seconde
        var h = rangs.reduce(function (a, r, j) { return r.marches.some(function (m) { return sansAide(m) && (m.acquise || (r === dernier && m.compte)); }) ? j : a; }, -1);
        var enCours = rangs.reduce(function (a, r, j) { return r.marches.some(function (m) { return sansAide(m) && !!m.fait; }) ? j : a; }, -1);
        var suite = rangs[Math.max(h + 1, enCours)];
        if (h < rangs.length - 1 && suite) {
          var l = suite.marches.filter(sansAide), faites = l.filter(function (m) { return !!m.fait; });
          var avecSeuil = l.filter(function (m) { return seuilDeLaMarche(index[m.slug]) !== null; });
          (faites.length ? faites.slice(0, 1) : avecSeuil.length ? avecSeuil : l).forEach(function (m) {
            etapes.push({ slug: m.slug, nom: m.nom, colonne: null, socle: false, connu: true, enCours: !!m.fait });
          });
        }
      }
      return { echelle: E, titre: (def.titres && def.titres[E]) || null, colonnes: colonnes, tronc: rangs, etapes: etapes,
               sommet: dernier ? dernier.marches.filter(sansAide)[0] || null : null,
               commence: troncFait || colonnes.some(function (c) { return c.socle.connu; }) };
    });
    return { figure: figure, nom: def.nom, def: def, sansViser: def.sansViser === true, note: def.note || null, chemins: chemins };
  }
  // 245 (F3, MOTEUR §9.17 bis, I133) — LA MESURE D'UNE MARCHE : des secondes (`temps`), ou des reps (`reps`, `charge_reps`, tout le
  // reste). Une carte ne propose JAMAIS une marche d'une autre mesure que l'exercice en cours : une tenue (le soutien aux barres
  // parallèles, au rang 1 des dips) n'est pas « la marche d'en dessous » d'une série de reps. Elle reste visible dans « Ton échelle ».
  // Aucun slug : la colonne `mesure` du catalogue.
  function memeMesure(a, b) {
    return !!a && !!b && ((a.mesure === 'temps') === (b.mesure === 'temps'));
  }

  // 149 (v2_108, MOTEUR §9.17 ter) — UNE ÉCHELLE DE FIGURES : une échelle dont TOUTES les marches sont en secondes
  // (`mesure = 'temps'` : front lever, back lever, planche, L-sit, équilibre, drapeau). Elle se lit sur le catalogue,
  // jamais sur une liste de slugs. Vraie aussi pour l'échelle d'un exercice (`echelleDe(x)`), pas seulement pour sa clé.
  function estEchelleDeFigures(index, echelle) {
    if (typeof echelle !== 'string' || !echelle) return false;
    var m = marchesDe(index, echelle);
    return m.length > 0 && m.every(function (x) { return x.mesure === 'temps'; }) && !m.every(function (x) { return x.nature === 'force'; });
  }
  // 26/12/2026 (specs/deltas/2026-12-26-la-planche.md) — UNE ÉCHELLE DE TENUES DE FORCE (le gainage) : toutes ses marches en secondes ET de nature « force ». Ni tenue max
  // ni part du max : `THTenues`. Une figure est une habileté, un étirement une mobilité : la nature du catalogue les sépare.
  function estEchelleDeTenues(index, echelle) {
    if (typeof echelle !== 'string' || !echelle) return false;
    var m = marchesDe(index, echelle);
    return m.length > 0 && m.every(function (x) { return x.mesure === 'temps' && x.nature === 'force'; });
  }
  function estUneTenueDeForce(index, slug) {
    var E = echelleDe(index && slug ? index[slug] : null);
    return E !== null && estEchelleDeTenues(index, E);
  }
  // Ce que le catalogue dit d'une tenue de force : `{ seuil, premierRang, cote }` (sur le côté : ce sont les hanches qui tombent, pas le dos qui se creuse), ou `null`.
  function tenueDeForce(index, slug) {
    if (!estUneTenueDeForce(index, slug)) return null;
    var x = index[slug];
    return { seuil: seuilDeLaMarche(x), premierRang: x.echelle_rang === 1, cote: x.mouvement === 'gainage_lateral' };
  }
  // L'exercice est une marche d'une échelle de figures.
  function estUneFigure(index, slug) {
    var x = index && slug ? index[slug] : null;
    var E = echelleDe(x);
    return E !== null && estEchelleDeFigures(index, E);
  }
  // 23/12/2026 (reprise d'une figure) — UNE FIGURE QUI SE REPREND : une marche d'une échelle de figures qui n'est pas de la souplesse (`nature = mobilite` : les écarts).
  // Ce qui a été lu sur la reprise (gymnastique, pratiquants) parle des figures de force et d'équilibre ; rien sur la souplesse : la règle ne s'y applique pas.
  function figureQuiSeReprend(index, slug) {
    return estUneFigure(index, slug) && index[slug].nature !== 'mobilite';
  }
  // 149 — LA MARCHE D'EN DESSOUS d'une figure : une marche du rang juste en dessous dans la même échelle (à rang égal :
  // par slug), ou `null` au rang 1. « Sous 5 s, travaille plutôt la marche d'en dessous : <nom>. »
  function marcheDEnDessous(index, slug) {
    var e = index && slug ? index[slug] : null;
    var E = echelleDe(e);
    if (E === null) return null;
    // Une échelle à deux colonnes : on descend dans SA colonne, jamais dans l'autre (sous une traction, pas un dip).
    var voie = voieDe(e);
    var moins = marchesDe(index, E).filter(function (x) {
      return x.echelle_rang < e.echelle_rang && memeMesure(x, e) && (voie === null || voieDe(x) === null || voieDe(x) === voie);
    });
    if (!moins.length) return null;
    var r = Math.max.apply(null, moins.map(function (x) { return x.echelle_rang; }));
    return moins.filter(function (x) { return x.echelle_rang === r; }).sort(parSlug)[0] || null;
  }
  // 23/12/2026 (specs/deltas/2026-12-23-zero-rep-la-suite.md) — LA VERSION PLUS FACILE À FAIRE, quand l'exercice est à 0 rep ou à peu de reps. `marcheDEnDessous`
  // dit la place dans l'échelle ; ici, ce que la personne PEUT faire : le rang le plus proche en dessous, de même mesure, jamais lesté, avec son matériel, et qui
  // n'est pas lui-même à 0. Une descente freinée passe après toute autre version (ses reps ne se dosent pas), jamais un exercice que le coach ne met pas d'office (`qui`, `pasDOffice`).
  // `o` : `{ hors(slug), exclus(slug), qui, tenus: { slug: n }, sansEchelle }`. Sans rien dans l'échelle et si `sansEchelle` : un exercice du même
  // mouvement déjà TENU, sinon le premier de `REMPLACANTS_A_ZERO`. Rend `{ slug, origine: 'echelle' | 'tenu' | 'reglable' | 'facile' }` ou `null`.
  //
  // `REMPLACANTS_A_ZERO` — une liste RELUE, par mouvement : « on règle la charge » ne veut pas dire « plus facile » (un squat avec haltère est plus dur que le squat
  // sans charge). Donc rien qui s'ajoute au poids du corps : la charge remplace le corps (machine, poulie, haltère allongé ou assis) ou les bras aident.
  // Une clé est un schéma, ou un `mouvement` quand le schéma est trop large (« pencher » réunit le hip thrust et le soulevé de terre).
  var REMPLACANTS_A_ZERO = {
    hip_thrust: ['hip_thrust_poids_corps', 'pont_fessier'],
    pousser_horizontal: ['chest_press_machine', 'developpe_couche_haltere', 'pompes_contre_mur'],
    pousser_vertical: ['presse_epaules_assis_machine', 'developpe_militaire_assis_haltere', 'developpe_epaules_elastique'],
    tirer_vertical: ['traction_assistee', 'tractions_elastique', 'tirage_poitrine_poulie', 'tirage_poitrine_machine', 'tirage_vertical_elastique'],
    tirer_horizontal: ['rowing_assis_machine', 'rowing_poulie_assis', 'rowing_haltere', 'rowing_elastique'],
    accroupir: ['presse_a_cuisses', 'squat_sangles'],
    ischios: ['leg_curl_assis', 'leg_curl_allonge_machine', 'leg_curl_elastique']
  };
  function versionPlusFacile(index, slug, o) {
    var e = index && slug ? index[slug] : null;
    if (!e) return null;
    var x = o || {}, tenus = x.tenus || {}, E = echelleDe(e), voie = voieDe(e);
    var possible = function (f) {
      return !!f && f.slug !== slug && f.charge !== 'ajoutee' && !(typeof x.hors === 'function' && x.hors(f.slug)) &&
        !(typeof x.exclus === 'function' && x.exclus(f.slug)) && !pasDOfficePourDescendre(f.slug, x.qui, f, tenus[f.slug] > 0, slug, e);
    };
    var tenu = function (f) { return tenus[f.slug] > 0 ? 0 : 1; };
    if (E !== null) {
      var bas = marchesDe(index, E).filter(function (f) {
        return f.echelle_rang < e.echelle_rang && memeMesure(f, e) && (voie === null || voieDe(f) === null || voieDe(f) === voie) && possible(f);
      }).sort(function (a, b) {
        return (estUneNegative(a.slug) ? 1 : 0) - (estUneNegative(b.slug) ? 1 : 0) || b.echelle_rang - a.echelle_rang || tenu(a) - tenu(b) || parSlug(a, b);
      });
      if (bas.length) return { slug: bas[0].slug, origine: 'echelle' };
    }
    if (x.sansEchelle !== true) return null;
    // Un exercice du même mouvement que la personne TIENT déjà : jamais une marche de la même échelle au-dessus de l'exercice.
    var deja = freresDe(index, slug).map(function (s) { return index[s]; }).filter(function (f) {
      return possible(f) && tenu(f) === 0 && memeMesure(f, e) && !(E !== null && echelleDe(f) === E);
    }).sort(function (a, b) { return tenus[b.slug] - tenus[a.slug] || parSlug(a, b); });
    if (deja.length) return { slug: deja[0].slug, origine: 'tenu' };
    var liste = REMPLACANTS_A_ZERO[e.mouvement] || REMPLACANTS_A_ZERO[e.schema_mouvement] || [], i = liste.indexOf(slug);
    var choix = liste.slice(i < 0 ? 0 : i + 1).map(function (s) { return index[s]; }).filter(possible)[0] || null;
    return choix ? { slug: choix.slug, origine: choix.charge === 'aucune' ? 'facile' : 'reglable' } : null;
  }
  // 149 — LE SEUIL DE LA MARCHE, en secondes (`exercises.echelle_seuil_s`) : la tenue de travail qui ouvre la marche
  // suivante. La seule lecture de la colonne. `null` : vide (le sommet d'une échelle, les échelles en reps) ou absente.
  function seuilDeLaMarche(x) {
    var v = x ? x.echelle_seuil_s : null;
    return typeof v === 'number' && isFinite(v) && v > 0 && Math.floor(v) === v ? v : null;
  }

  // 145 — le rang d'une marche, pour les faits (`faits.echellesDeLaSemaine`) : la marche la plus haute d'une liste
  // d'exercices d'une même échelle (à rang égal : la plus récente selon `quand(slug)`, puis le slug), et « plus haut que ».
  // La seule lecture de `echelle_rang` : le fait ne lit pas la colonne.
  function marcheLaPlusHaute(index, slugs, quand) {
    var rang = function (s) { return index[s].echelle_rang; };
    return (slugs || []).slice().sort(function (x, y) {
      return rang(y) - rang(x) || String(quand(y)).localeCompare(String(quand(x))) || (x < y ? -1 : x > y ? 1 : 0);
    })[0] || null;
  }
  function estPlusHaute(index, a, b) {
    return !!index[a] && !!index[b] && index[a].echelle_rang > index[b].echelle_rang;
  }

  // LA MARCHE SUIVANTE d'un exercice d'échelle : `{ type, cible: [slugs], proposable }`, ou `null` (pas d'échelle, ou
  // rien au-dessus). Une seule fonction, lue par la carte du plan et par la page d'exercice :
  //   · depuis une AIDE (`charge = assistance`) : la marche stricte (« sans aide »), qui s'AJOUTE ;
  //   · depuis la STRICTE (le slug porte le nom de l'échelle) : sa version lestée au rang au-dessus — la carte du
  //     lest (§9.17), qui REMPLACE, et que cette fonction ne propose donc pas (`proposable: false`) ;
  //   · sinon : le rang au-dessus, qui s'AJOUTE ; plusieurs exercices sur ce rang : par slug, ceux de force ;
  //   · un rang au-dessus fait seulement d'habiletés : `habilete`, visible, jamais proposé (21/10/2026).
  //
  // 175 (MOTEUR §9.17 bis, décision d'Aurélien du 26/10/2026) — LA VARIANTE SANS MATÉRIEL : depuis la stricte, quand le
  // rang au-dessus compte, avec la version lestée, un exercice de force SANS lest (les pompes déclinées), la marche lestée
  // porte `variante` (son slug) : la carte du lest propose les deux. Une fois le lest refusé (`o.lestRefuse`, la réponse
  // « Pas de lest »), la variante devient la marche suivante, proposable : la carte « marche suivante » la propose seule.
  //
  // 23/12/2026 — UNE ÉCHELLE À DEUX COLONNES (`echelle_voie` : le muscle-up). Une marche monte dans SA colonne, puis vers le tronc ; avant le tronc, l'autre
  // colonne : `o.fait(slug)` (ce que la personne a fait) nomme la marche qui y manque, et c'est elle, la suivante. Sans `o.fait`, le tronc.
  function manqueDansLAutreVoie(marches, e, cible, fait) {
    var voie = voieDe(e);
    if (voie === null || typeof fait !== 'function' || cible.some(function (x) { return voieDe(x) !== null || fait(x.slug); })) return null;
    var autres = marches.filter(function (x) { return voieDe(x) !== null && voieDe(x) !== voie; }).sort(function (a, b) { return a.echelle_rang - b.echelle_rang || parSlug(a, b); });
    var haute = autres.reduce(function (h, x, i) { return fait(x.slug) ? i : h; }, -1);
    return autres[haute + 1] || null;
  }
  function marcheSuivante(index, slug, o) {
    var e = index && slug ? index[slug] : null;
    var E = echelleDe(e);
    if (E === null) return null;
    var toutes = marchesDe(index, E).filter(function (x) { return memeMesure(x, e); });   // 245 (F3) : jamais une marche d'une autre mesure
    var marches = toutes.filter(function (x) { return voieDe(e) === null || voieDe(x) === null || voieDe(x) === voieDe(e); });   // ni une marche de l'autre colonne
    var stricte = echelleDe(index[E]) === E && memeMesure(index[E], e) ? index[E] : null;
    var cible, type;
    if (e.charge === 'assistance' && stricte && stricte.echelle_rang > e.echelle_rang) {
      cible = [stricte]; type = 'sans_aide';
    } else {
      // 26/12/2026 — `o.qui` : une marche que le coach ne met pas d'office pour elle se passe, la suivante prend sa place (des pompes aux genoux aux pompes, sans la descente seule) ;
      // jamais jusqu'à une habileté, dont la marche passée était la préparation.
      var auDessus = marches.filter(function (x) { return x.echelle_rang > e.echelle_rang; });
      var plus = auDessus.filter(function (x) { return !pasDOffice(x.slug, o && o.qui, x, !!(o && o.fait && o.fait(x.slug))); }).map(function (x) { return x.echelle_rang; });
      if (!plus.length) return null;
      var r = Math.min.apply(null, plus);
      cible = marches.filter(function (x) { return x.echelle_rang === r && !pasDOffice(x.slug, o && o.qui, x, !!(o && o.fait && o.fait(x.slug))); }).sort(parSlug);
      if (auDessus.some(function (x) { return x.echelle_rang < r; }) && !cible.some(estDeForce)) return null;
      // une aide au même rang que la marche stricte (le muscle-up à l'élastique, à côté du négatif) n'est pas ce qui vient après une marche sans aide
      if (cible.some(function (x) { return x.charge !== 'assistance'; })) cible = cible.filter(function (x) { return x.charge !== 'assistance'; });
      var manque = manqueDansLAutreVoie(toutes, e, cible, o && o.fait);
      if (manque) cible = [manque];
      var lest = cible.filter(function (x) { return x.charge === 'ajoutee'; });
      if (stricte && e.slug === stricte.slug && lest.length) {
        var sansLest = cible.filter(function (x) { return x.charge !== 'ajoutee' && estDeForce(x); });
        var lestForce = lest.filter(estDeForce);
        if (sansLest.length && lestForce.length) {
          if (o && o.lestRefuse === true) return { type: 'marche', cible: [sansLest[0].slug], proposable: true };
          return { type: 'lest', cible: lestForce.map(function (x) { return x.slug; }), variante: sansLest[0].slug, proposable: false };
        }
        cible = lest; type = 'lest';
      }
      else type = 'marche';
    }
    // 149 — DANS UNE ÉCHELLE DE FIGURES, une habileté est proposable : la règle « une habileté n'est jamais proposée »
    // vise le saut d'une échelle de force vers une habileté (les tractions vers l'archer), pas l'intérieur d'une figure
    // (déjà dit le 17/10 pour le muscle-up, qui reste inchangé).
    // 195 — EN OBJECTIF CALISTHÉNIE, une habileté d'une échelle (pistol, équilibre, archer) se propose : c'est le but de la personne.
    // `o.objectif` est l'objectif GELÉ du plan ; partout ailleurs la règle ci-dessus tient (le générateur n'en propose jamais).
    var calisthenie = !!o && specialiteDe(o.objectif).habiletes;
    var force = estEchelleDeFigures(index, E) || calisthenie ? cible : cible.filter(estDeForce);
    if (!force.length) return { type: 'habilete', cible: cible.map(function (x) { return x.slug; }), proposable: false };
    return { type: type, cible: force.map(function (x) { return x.slug; }), proposable: type !== 'lest' };
  }

  // I133 (245, F3, MOTEUR §9.17 bis) — AUCUNE CARTE NE PROPOSE UNE MARCHE D'UNE AUTRE MESURE QUE L'EXERCICE EN COURS. Vérifié sur tout
  // le catalogue : pour chaque exercice d'échelle, la marche suivante (et celle d'en dessous) a la même mesure (la clause « ni une marche
  // qui charge une zone à ménager » est retirée le 18/12/2026 avec la zone). Rend la liste des erreurs (vide = tenu).
  function verifierI133(index, o) {
    var erreurs = [];
    Object.keys(index || {}).forEach(function (slug) {
      var e = index[slug];
      if (echelleDe(e) === null) return;
      var opt = Object.assign({}, o || {});
      var m = marcheSuivante(index, slug, opt);
      (m && m.cible || []).forEach(function (c) {
        if (!memeMesure(index[c], e)) erreurs.push('I133 — ' + slug + ' (' + e.mesure + ') : la marche suivante ' + c + ' est mesurée en ' + index[c].mesure);
      });
      var d = marcheDEnDessous(index, slug);
      if (d && !memeMesure(d, e)) erreurs.push('I133 — ' + slug + ' (' + e.mesure + ') : la marche d’en dessous ' + d.slug + ' est mesurée en ' + d.mesure);
    });
    return erreurs;
  }

  // LE DÉPART d'une échelle : l'exercice de ta marche (`tienne`, le plus haut rang fait) fait le plus récemment, puis le
  // slug (comme la référence). `faits` : les exercices faits de l'échelle ; `F` : leurs faits (`derniere`). 145 : « Tes
  // échelles cette semaine » le lit ici, par la même fonction que « Ton échelle ».
  function departDeLEchelle(faits, tienne, F) {
    return faits.filter(function (x) { return x.echelle_rang === tienne; }).sort(function (a, b) {
      var da = String(F[a.slug].derniere || ''), db = String(F[b.slug].derniere || '');
      return da < db ? 1 : da > db ? -1 : (a.slug < b.slug ? 1 : a.slug > b.slug ? -1 : 0);
    })[0];
  }

  // « TON ÉCHELLE » (ECRAN-SAISIE §7 quater.6, maquette validée le 21/10/2026) — la vue de la carte de la page d'un
  // exercice d'échelle, ou `null` sans échelle. Elle ne calcule rien de neuf : l'échelle du catalogue, les faits
  // (`faites` : `{ [slug]: { meilleur, quand, derniere } }`, les exercices qui ont au moins une série de travail, leur
  // meilleur et sa date DÉJÀ FORMATÉS par l'app, et la date ISO de leur dernière séance) et la marche suivante.
  // `zonesHaut` : `{ [slug]: haut de la zone }` quand l'app la connaît. `phraseDe` : la phrase de la suivante, que le
  // coach rédige (`THMoteur.phraseDeLaSuivante`, donnée par l'appelant : ce module ne lit pas le moteur) ; elle
  // n'est pas appelée sans coach (`coachActif` faux : « Juste un carnet », ou l'exercice en Entretenir).
  // Rend `{ echelle, marches: [{ rang, tienne, suivante, vue, exercices: [{ slug, nom, habilete, fait, meilleur,
  // quand }] }], phrase }`, du plus difficile au plus facile.
  function vueEchelle(index, slug, faites, zonesHaut, coachActif, phraseDe, o) {
    var e = index && slug ? index[slug] : null;
    var E = echelleDe(e);
    if (E === null) return null;
    var F = faites || {};
    var fait = function (s) { return Object.prototype.hasOwnProperty.call(F, s) && !!F[s]; };
    var marches = marchesDe(index, E);
    var faits = marches.filter(function (x) { return fait(x.slug); });
    var tienne = faits.length ? Math.max.apply(null, faits.map(function (x) { return x.echelle_rang; })) : null;
    var suivante = null, phrase = null;
    if (tienne !== null) {
      // Le départ : l'exercice de ta marche fait le plus récemment (puis le slug, comme la référence).
      var depart = departDeLEchelle(faits, tienne, F);
      var m = marcheSuivante(index, depart.slug, Object.assign({ fait: fait }, o || {}));
      if (m) {
        var c = index[m.cible[0]];
        suivante = c.echelle_rang;
        var zh = zonesHaut && Object.prototype.hasOwnProperty.call(zonesHaut, depart.slug) ? zonesHaut[depart.slug] : null;
        if (coachActif && typeof phraseDe === 'function') {
          // 149 — une FIGURE se dit en secondes : le seuil du catalogue (`echelle_seuil_s` de l'exercice de départ).
          phrase = phraseDe({ type: m.type, nomCible: c.nom || c.slug,
                              nomVariante: m.variante && index[m.variante] ? (index[m.variante].nom || m.variante) : null, nomDepart: depart.nom || depart.slug, depart: depart.slug,
                              haut: typeof zh === 'number' ? zh : null, meilleur: F[depart.slug].meilleur || null,
                              tenues: estEchelleDeTenues(index, E),
                              seuil: estEchelleDeFigures(index, E) || estEchelleDeTenues(index, E) ? seuilDeLaMarche(depart) : null });
        }
      }
    }
    var rangs = [];
    marches.forEach(function (x) { if (rangs.indexOf(x.echelle_rang) < 0) rangs.push(x.echelle_rang); });
    rangs.sort(function (a, b) { return b - a; });
    var sortie = {
      echelle: E,
      marches: rangs.map(function (r) {
        return {
          rang: r, tienne: r === tienne, suivante: r === suivante, vue: r === e.echelle_rang,
          exercices: marches.filter(function (x) { return x.echelle_rang === r; }).sort(parSlug).map(function (x) {
            var f = fait(x.slug) ? F[x.slug] : null;
            var ligne = { slug: x.slug, nom: x.nom, habilete: !estDeForce(x), fait: !!f,
                          meilleur: f && f.meilleur !== undefined ? f.meilleur : null,
                          quand: f && f.quand !== undefined ? f.quand : null };
            if (voieDe(x) !== null) ligne.voie = voieDe(x);   // 23/12/2026 : « tirer » / « pousser », seulement sur une échelle à deux colonnes
            return ligne;
          })
        };
      }),
      phrase: phrase
    };
    // La décision gardée au sommet (« Changer ma décision » l'efface) : la clé n'existe que s'il y en a une (le contrat d'avant ne bouge pas).
    var rep = o && o.reponses ? o.reponses['sommet:' + E] : null;
    var decision = rep ? decisionDuSommet(o.reponses, E, rep.le ? jourDit(rep.le) : '') : null;
    if (decision) sortie.decision = decision;
    return sortie;
  }

  // « TES ÉCHELLES CETTE SEMAINE » (ECRAN-SAISIE §7 quater.7, maquette validée le 23/10/2026, 145) — la vue de la carte
  // de Saisie, ou `[]`. Elle ne calcule rien de neuf : « Ton échelle » (`vueEchelle`) donne ta marche, la suivante et sa
  // phrase ; les faits de la semaine (`faits.echellesDeLaSemaine`) arrivent DÉJÀ FORMATÉS par l'app (le formateur unique).
  //   · `items` : `[{ echelle, exercices: { slug: { semaine, avant, reps } }, nouvelle }]`, dans l'ordre des faits
  //     (l'échelle travaillée le plus récemment d'abord) ; `semaine` / `avant` : le meilleur de la semaine / de la semaine
  //     d'avant (texte, ou `null`), `reps` : les reps des séries de travail de la semaine, dans l'ordre ; `nouvelle` :
  //     `{ slug, ancienne: { nom, texte } }` quand la marche vient d'être franchie ;
  //   · `o` : `{ faites, zonesHaut, coachActif, phraseDe, rondsDe, lestRefuse, objectif }` — `faites` : comme `vueEchelle` (les exercices de
  //     l'échelle faits, avec `derniere`) ; `phraseDe(e)` la phrase COURTE du coach ; `rondsDe(slug, e)` les deux ronds.
  // Sans coach (« Juste un carnet »), ni phrase, ni ronds, ni reps de la condition. Rend, par échelle :
  // `{ echelle, nom, marche: { slug, nom }, fait: { slug, nom, meilleur, avant } | null, nouvelle: { avant } | null,
  //    suite: { phrase, ronds, serie } | null, ouvre }`.
  function vueEchellesDeLaSemaine(index, items, o) {
    var opt = o || {};
    var out = [];
    (items || []).forEach(function (it) {
      if (!it || !index) return;
      var membres = Object.keys(it.exercices || {}).filter(function (s) { return index[s] && echelleDe(index[s]) === it.echelle; });
      if (!membres.length) return;
      var v = vueEchelle(index, membres[0], opt.faites, opt.zonesHaut, opt.coachActif === true, opt.phraseDe, { lestRefuse: opt.lestRefuse === true, objectif: opt.objectif });
      if (!v) return;
      var F = opt.faites || {};
      var faits = marchesDe(index, it.echelle).filter(function (x) {
        return Object.prototype.hasOwnProperty.call(F, x.slug) && !!F[x.slug];
      });
      var tienne = faits.length ? Math.max.apply(null, faits.map(function (x) { return x.echelle_rang; })) : null;
      if (tienne === null) return;
      var depart = departDeLEchelle(faits, tienne, F);
      var nom = function (s) { return (index[s] && index[s].nom) || s; };
      var ex = it.exercices;
      // L'exercice dont la semaine se dit : la marche franchie, sinon ta marche, sinon le plus haut rang travaillé.
      var travailles = membres.filter(function (s) { return ex[s] && ex[s].semaine; });
      var ligne = it.nouvelle && ex[it.nouvelle.slug] && ex[it.nouvelle.slug].semaine ? it.nouvelle.slug
        : ex[depart.slug] && ex[depart.slug].semaine ? depart.slug
        : travailles.sort(function (a, b) { return index[b].echelle_rang - index[a].echelle_rang || parSlug(index[a], index[b]); })[0] || null;
      var m = marcheSuivante(index, depart.slug, { lestRefuse: opt.lestRefuse === true, objectif: opt.objectif,
        fait: function (s) { return Object.prototype.hasOwnProperty.call(F, s) && !!F[s]; } });
      var suite = null, tenue = false;
      if (opt.coachActif === true && m) {
        var haut = opt.zonesHaut && Object.prototype.hasOwnProperty.call(opt.zonesHaut, depart.slug) ? opt.zonesHaut[depart.slug] : null;
        var habilete = m.type === 'habilete';
        var ronds = !habilete && typeof opt.rondsDe === 'function'
          ? opt.rondsDe(depart.slug, { haut: typeof haut === 'number' ? haut : null, aide: index[depart.slug].charge === 'assistance',
                                       tenues: estEchelleDeTenues(index, it.echelle),
                                       seuil: estEchelleDeFigures(index, it.echelle) || estEchelleDeTenues(index, it.echelle) ? seuilDeLaMarche(depart) : null }) : null;
        var reps = ex[depart.slug] && ex[depart.slug].reps && ex[depart.slug].reps.length ? ex[depart.slug].reps : null;
        tenue = !!ronds && ronds.length > 0 && ronds.every(function (r) { return r === true; });
        suite = { phrase: v.phrase, ronds: ronds || null, serie: !habilete && !tenue && reps ? reps.join(', ') : null };
        if (!suite.phrase) suite = null;
      }
      out.push({
        echelle: it.echelle,
        nom: nom(it.echelle),
        marche: { slug: depart.slug, nom: nom(depart.slug) },
        fait: ligne ? { slug: ligne, nom: nom(ligne), meilleur: ex[ligne].semaine, avant: ex[ligne].avant || null } : null,
        nouvelle: it.nouvelle ? { avant: it.nouvelle.ancienne ? it.nouvelle.ancienne.nom + (it.nouvelle.ancienne.texte ? ', ' + it.nouvelle.ancienne.texte : '') : null } : null,
        suite: suite,
        // Fin d'échelle : la carte du sommet (ou `null`) ; `opt.reponses` absent = l'appelant d'avant, rien ne change.
        sommet: opt.reponses ? carteDuSommet(index, depart.slug, { objectif: opt.objectif, lestRefuse: opt.lestRefuse === true,
          reponses: opt.reponses, seances: typeof opt.seancesDe === 'function' ? opt.seancesDe(it.echelle) : 0, fait: opt.fait,
          tenue: tenue, coachActif: opt.coachActif === true, peutCharger: opt.peutCharger }) : null,
        ouvre: depart.slug
      });
    });
    return out;
  }

  // ── FIN D'UNE ÉCHELLE (12/12/2026, maquette validée par Aurélien ; MOTEUR §9.17 bis delta) ──────────────────────────────────
  // Que fait l'app à la DERNIÈRE marche d'une échelle ? Elle le DIT comme un fait, une carte, jamais un « bravo », et laisse la
  // personne choisir. Rien ne change dans ses séances sans son oui. Deux causes de « rien au-dessus » ne se confondent plus :
  //   · `sommet`   : aucun rang au-dessus (la vraie dernière marche) ;
  //   · `objectif` : le rang au-dessus est une habileté que l'objectif de la personne ne propose pas (« la dernière marche que ton
  //                  objectif propose ») ;
  // Les réponses vivent dans `profiles.cartes_semaine['sommet:' + échelle]` (colonne existante, jamais de migration) :
  // `{ r: 'garder'|'plus_tard'|'silence'|'suite', le, rang, cause, slug, seances }`. « Ne plus m'en parler » vaut pour l'échelle ;
  // « Garder » et « Voir la suite » valent tant que le sommet est le MÊME (rang et cause) ; « Plus tard » revient après
  // SOMMET_SEANCES_PLUS_TARD séances de l'échelle. Un sommet qui change rappelle la réponse d'avant : rien ne s'efface en silence.
  var SOMMET_SEANCES_PLUS_TARD = 4;
  function finDeLEchelle(index, slug, o) {
    var e = index && slug ? index[slug] : null;
    var E = echelleDe(e);
    if (E === null) return null;
    if (e.charge === 'ajoutee') return null;          // une marche LESTÉE monte par la charge, sans fin (la carte du lest)
    var m = marcheSuivante(index, slug, o);
    // 23/12/2026 — rien de la même mesure au-dessus n'est pas le sommet quand un rang plus haut existe (le soutien aux anneaux, tenu, sous le muscle-up aux anneaux).
    if (m === null && marchesDe(index, E).some(function (x) { return x.echelle_rang > e.echelle_rang; })) return null;
    var cause = m === null ? 'sommet' : (m.type === 'habilete' && m.proposable === false ? 'objectif' : null);
    if (cause === null) return null;
    return { echelle: E, nom: (index[E] && index[E].nom) || E, slug: slug, rang: e.echelle_rang, cause: cause };
  }
  // Le nombre de séances où la personne a travaillé un exercice de l'échelle (séries de travail, par séance distincte).
  function seancesDeLEchelle(index, echelle, series) {
    var vues = {}, n = 0;
    (series || []).forEach(function (x) {
      if (!x || !x.session_id || vues[x.session_id] || x.type_serie === 'echauffement') return;
      if (index[x.exercise_slug] && echelleDe(index[x.exercise_slug]) === echelle) { vues[x.session_id] = true; n++; }
    });
    return n;
  }
  // Les échelles VOISINES : un CHOIX DE CONCEPTION (aucune étude ne dit quoi faire au sommet d'une échelle ; Convict Conditioning,
  // r/bodyweightfitness et Calisteniapp convergent seulement sur « le sommet n'est pas la fin »). Une voisine n'est proposée que si
  // ses prérequis sont un FAIT de la personne (une marche de l'échelle faite à ce rang ou au-dessus) ou DÉCLARÉS (« Je l'ai déjà
  // fait », noté comme déclaré). Pas de back lever (épaule), pas de planche depuis les seules pompes. Nordique et pistol débouchent
  // sur la charge : ce sont les « passages » du chantier coach, pas des voisines.
  var VOISINES = {
    tractions: [
      { vers: 'muscle_up', depart: 'tractions_explosives', prerequis: [{ echelle: 'tractions', rang: 3 }, { echelle: 'dips_torse', rang: 3 }] },
      { vers: 'front_lever', depart: 'front_lever_groupe', prerequis: [{ echelle: 'tractions', rang: 4 }] }
    ],
    dips_torse: [
      { vers: 'muscle_up', depart: 'tractions_explosives', prerequis: [{ echelle: 'tractions', rang: 3 }, { echelle: 'dips_torse', rang: 3 }] }
    ],
    muscle_up: [
      { vers: 'muscle_up_anneaux', depart: 'soutien_anneaux', prerequis: [{ echelle: 'muscle_up', rang: 4 }] }
    ],
    pompes: [
      { vers: 'pompes_pike', depart: 'pompes_pike', prerequis: [{ echelle: 'pompes', rang: 3 }] }
    ],
    pompes_pike: [
      { vers: 'poirier', depart: 'poirier_contre_mur', prerequis: [{ echelle: 'pompes_pike', rang: 3 }] }
    ],
    releves_suspendus: [
      { vers: 'l_sit', depart: 'l_sit_pieds_sol', prerequis: [{ echelle: 'releves_suspendus', rang: 3 }] }
    ],
    l_sit: [
      { vers: 'planche_street', depart: 'planche_penchee_street', prerequis: [{ echelle: 'l_sit', rang: 3 }, { echelle: 'pompes', rang: 5 }] }
    ]
  };
  function prerequisTenu(index, p, o) {
    var d = o && o.reponses && o.reponses['declare:' + p.echelle];
    if (d && typeof d === 'object' && typeof d.rang === 'number' && d.rang >= p.rang) return true;
    return Object.keys(index).some(function (s) {
      var x = index[s];
      return echelleDe(x) === p.echelle && x.echelle_rang >= p.rang && !!(o && typeof o.fait === 'function' && o.fait(s));
    });
  }
  function nomDuRang(index, echelle, rang) {
    var l = marchesDe(index, echelle).filter(function (x) { return x.echelle_rang === rang; }).sort(parSlug);
    return l.length ? l[0].nom || l[0].slug : echelle;
  }
  // « Voir la suite » : UNE proposition refusable. `{ ouverte: true, vers, depart, nom, nomDepart, prerequis: [noms] }` quand tous les
  // prérequis sont tenus ; `{ ouverte: false, vers, nom, manque: [{ echelle, rang, nom }] }` sinon (la première voisine de la table) ;
  // `null` sans voisine : l'app le dit (« Aucune échelle voisine n'est ouverte pour l'instant. »).
  function propositionDeSuite(index, echelle, o) {
    var liste = VOISINES[echelle] || [], fermee = null;
    for (var i = 0; i < liste.length; i++) {
      var v = liste[i];
      if (!index[v.depart] || echelleDe(index[v.depart]) !== v.vers) continue;
      var manque = v.prerequis.filter(function (p) { return !prerequisTenu(index, p, o); });
      var nom = (index[v.vers] && index[v.vers].nom) || v.vers;
      if (!manque.length) {
        return { ouverte: true, vers: v.vers, nom: nom, depart: v.depart, nomDepart: index[v.depart].nom || v.depart,
                 prerequis: v.prerequis.map(function (p) { return nomDuRang(index, p.echelle, p.rang); }) };
      }
      if (!fermee) fermee = { ouverte: false, vers: v.vers, nom: nom,
        manque: manque.map(function (p) { return { echelle: p.echelle, rang: p.rang, nom: nomDuRang(index, p.echelle, p.rang) }; }) };
    }
    return fermee;
  }
  // LE PASSAGE À LA CHARGE (24/12/2026, réponse d'Aurélien, T02 Q39 B, specs/deltas/2026-12-24-squat-a-la-barre.md) — une échelle au poids du corps qui débouche sur un exercice à la barre :
  // l'échelle des jambes, sa dernière marche sans charge tenue (`rang`). Proposé, jamais imposé : la Recommended Routine conseille la barre à qui a une barre et un rack ; aucune étude
  // (convention). `o` : `{ coachActif, tenue (la marche est tenue, les ronds de la suivante), peutCharger(slug) (le matériel déclaré le permet, pas déjà dans une routine), fait(slug) }`.
  // Rien à qui a déjà fait ce geste avec ce matériel (`memeGesteQue`).
  var PASSAGES = { squat_poids_du_corps: { rang: 3, vers: 'squat_barre' } };
  function passageALaCharge(index, slug, o) {
    var e = index && index[slug], E = echelleDe(e), opt = o || {};
    var p = E !== null && Object.prototype.hasOwnProperty.call(PASSAGES, E) ? PASSAGES[E] : null;
    if (!p || !index[p.vers] || opt.coachActif !== true || e.echelle_rang < p.rang || (e.echelle_rang === p.rang && opt.tenue !== true)) return null;
    if (typeof opt.peutCharger !== 'function' || !opt.peutCharger(p.vers)) return null;
    if (memeGesteQue(index, p.vers).some(function (s) { return typeof opt.fait === 'function' && opt.fait(s); })) return null;
    var nom = index[p.vers].nom || p.vers;
    return { ouverte: true, passage: true, vers: p.vers, nom: nom, depart: p.vers, nomDepart: nom, prerequis: [],
             fait: 'Tu as une barre : tes jambes peuvent continuer avec elle, kilo après kilo.',
             note: 'Un repère de coachs : aucune étude ne dit qu’il faut passer à la barre. Rien n’est ajouté à tes séances avant ton oui.' };
  }
  // La carte du sommet d'une échelle pour ta marche `slug`, ou `null` (pas au sommet, marche écartée, ou déjà répondu).
  // `o` : `{ objectif, lestRefuse, reponses (cartes_semaine), seances (n), fait(slug) }`.
  function carteDuSommet(index, slug, o) {
    var opt = o || {};
    var fin = finDeLEchelle(index, slug, { objectif: opt.objectif, lestRefuse: opt.lestRefuse === true });
    var passage = passageALaCharge(index, slug, opt);
    if (!fin && passage) fin = { echelle: echelleDe(index[slug]), nom: (index[echelleDe(index[slug])] || {}).nom || echelleDe(index[slug]), slug: slug, rang: index[slug].echelle_rang, cause: 'passage' };
    if (!fin) return null;
    var rep = opt.reponses && opt.reponses['sommet:' + fin.echelle];
    var n = typeof opt.seances === 'number' ? opt.seances : 0;
    var rappel = null;
    if (rep && typeof rep === 'object') {
      if (rep.r === 'silence') return null;
      var meme = rep.rang === fin.rang && rep.cause === fin.cause;
      if (meme && (rep.r === 'garder' || rep.r === 'suite')) return null;
      if (meme && rep.r === 'plus_tard' && n < (typeof rep.seances === 'number' ? rep.seances : 0) + SOMMET_SEANCES_PLUS_TARD) return null;
      if (!meme && index[rep.slug]) rappel = 'Tu avais répondu pour ' + (index[rep.slug].nom || rep.slug) + ' ; ta dernière marche est maintenant ' + (index[slug].nom || slug) + '.';
    }
    var nomMarche = index[slug].nom || slug;
    return {
      echelle: fin.echelle, nom: fin.nom, slug: slug, rang: fin.rang, cause: fin.cause, seances: n,
      phrase: fin.cause === 'passage' ? nomMarche + ' : tu es en haut de cette échelle au poids du corps.'
        : nomMarche + ' : dernière marche de l’échelle ' + fin.nom + (fin.cause === 'objectif' ? ' que ton objectif propose.' : '.'),
      rappel: rappel,
      suite: passage || propositionDeSuite(index, fin.echelle, opt)
    };
  }
  // Écrit UNE réponse dans une COPIE de `cartes_semaine` (l'appelant écrit, par la file). `r` : 'garder' | 'plus_tard' | 'silence' |
  // 'suite' ; `r === null` efface la réponse (« Changer ma décision »). `declare` : « Je l'ai déjà fait » (prérequis, noté déclaré).
  function reponseDuSommet(reponses, carte, r, jour, extra) {
    var out = Object.assign({}, reponses && typeof reponses === 'object' && !Array.isArray(reponses) ? reponses : {});
    var cle = 'sommet:' + carte.echelle;
    if (r === null) { delete out[cle]; return out; }
    out[cle] = Object.assign({ r: r, le: jour, rang: carte.rang, cause: carte.cause, slug: carte.slug, seances: carte.seances }, extra || {});
    return out;
  }
  function declarerUnPrerequis(reponses, echelle, rang, jour) {
    var out = Object.assign({}, reponses && typeof reponses === 'object' && !Array.isArray(reponses) ? reponses : {});
    out['declare:' + echelle] = { rang: rang, le: jour, declare: true };
    return out;
  }
  // La décision gardée, DITE sur la page de l'échelle (« Changer ma décision » l'efface). `null` sans réponse.
  function decisionDuSommet(reponses, echelle, jourTexte) {
    var rep = reponses && reponses['sommet:' + echelle];
    if (!rep || typeof rep !== 'object' || !rep.r) return null;
    var mot = { garder: 'garder cet exercice', plus_tard: 'plus tard', silence: 'ne plus en parler', suite: 'voir la suite' }[rep.r];
    // `jourDit` rend « 13 déc. » : le point de l'abréviation fait déjà la fin de la phrase (jamais « déc.. »).
    return mot ? ('Décision : ' + mot + (jourTexte ? ', le ' + jourTexte : '') + '.').replace(/\.\.$/, '.') : null;
  }

  // « 12 au 18 oct. » : la semaine (lundi → dimanche) de la carte « Tes échelles cette semaine ». Les mois et les
  // chiffres ne s'écrivent que dans ce module.
  function libelleDeLaSemaine(lundi, dimanche) {
    if (!(lundi instanceof Date) || !(dimanche instanceof Date) || isNaN(lundi.getTime()) || isNaN(dimanche.getTime())) return '';
    var memeMois = lundi.getMonth() === dimanche.getMonth() && lundi.getFullYear() === dimanche.getFullYear();
    return (memeMois ? quantieme(lundi.getDate()) : jourMois(lundi)) + ' au ' + jourMois(dimanche);
  }

  // ══ PR 6 DES MOTS (14/11/2026) — LES NOMS DES PÉRIODES S'ÉCRIVENT ICI, ET NULLE PART AILLEURS ═══════════════════════
  //
  // « Les périodes disent vrai » : un écran ne dit « ce mois-ci », « cette semaine », « (en cours) » que si la période
  // CONTIENT le jour J ; sinon il la nomme (« en septembre », « du 28 au 30 sept. »). `THPeriode.contient` répond, ce module
  // écrit. Aucun « depuis N mois », aucun commentaire sur une pause : une plage de dates le dit, une date seule.
  //
  //   p.genre : 'fenetre' | 'jours'  — `{ debut, fin }` (jours « AAAA-MM-JJ ») : « du 12 avr. au 11 oct. » ;
  //             'semaine'            — `{ debut, fin }` (lundi → dimanche) : « cette semaine » si J y est, sinon la plage ;
  //             'mois'               — `{ cle: 'AAAA-MM' }` : « ce mois-ci » / « en septembre » (« en septembre 2025 » si l'année
  //                                     n'est pas celle de J) ; `forme: 'pied'` : « sept. 2026 » (+ « (en cours) » si J y est) ;
  //                                     `forme: 'axe'` : « sept. 2026 », jamais « (en cours) » ;
  //             'annee'              — `{ cle: 'AAAA' }` : « cette année » / « en 2025 » ;
  // `J` : la date du jour, un `Date` ou « AAAA-MM-JJ ». Sans J lisible : jamais « ce/cette », toujours la période nommée.
  function jourDeLaReference(J) {
    var P = racine.THPeriode;
    return P ? P.jourISO(J) : null;
  }
  function jourEtMois(iso, avecAnnee) {
    return jourDit(String(iso || '').slice(0, 10), { annee: !!avecAnnee });
  }
  // « du 12 avr. au 11 oct. » · « du 28 au 30 sept. » · « du 11 oct. 2025 au 11 avr. 2026 » · « le 6 oct. » (un seul jour).
  function plageDeJours(debut, fin, J) {
    var d = String(debut || '').slice(0, 10), f = String(fin || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return '';
    var ref = jourDeLaReference(J);
    var anRef = ref ? ref.slice(0, 4) : null;
    var autre = anRef !== null && (d.slice(0, 4) !== anRef || f.slice(0, 4) !== anRef);
    if (d === f) return 'le ' + jourEtMois(d, autre);
    if (d.slice(0, 7) === f.slice(0, 7)) {
      return 'du ' + quantieme(d.slice(8)) + ' au ' + jourEtMois(f, autre);
    }
    return 'du ' + jourEtMois(d, autre) + ' au ' + jourEtMois(f, autre);
  }
  // Une période ouverte à `debut` : « depuis le 10 déc. » tant qu'elle court, « du 10 au 31 déc. 2026 » une fois finie (`fin` avant J).
  function depuisOuPlage(debut, fin, J) {
    return fin < jourDeLaReference(J) ? plageDeJours(debut, fin, J) : 'depuis le ' + jourEtMois(debut);
  }
  // « Aucune séance cette semaine. » seulement si la semaine affichée contient J ; sinon « Aucune séance du 6 au 12 juil. ».
  function phraseDeSemaineVide(lundi, dimanche, J) {
    var P = racine.THPeriode;
    var t = libelleDePeriode({ genre: 'semaine', debut: P ? P.jourISO(lundi) : null, fin: P ? P.jourISO(dimanche) : null }, J);
    return t ? 'Aucune séance ' + t + (/\.$/.test(t) ? '' : '.') : 'Aucune séance.';   // « du 6 au 12 juil. » porte déjà son point
  }
  function libelleDePeriode(p, J) {
    if (!p) return '';
    var ref = jourDeLaReference(J), P = racine.THPeriode;
    var contientJ = !!(ref && P && p.debut && p.fin && P.contient(p, ref));
    var genre = p.genre;
    if (genre === 'fenetre' || genre === 'jours') return plageDeJours(p.debut, p.fin, J);
    if (genre === 'semaine') return contientJ ? 'cette semaine' : plageDeJours(p.debut, p.fin, J);
    if (genre === 'jour') {   // « le 17 août » (une date seule, l'année si elle n'est pas celle de J) : « Depuis le 17 août »
      var un = String(p.debut || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(un)) return '';
      return 'le ' + jourEtMois(un, !!(ref && ref.slice(0, 4) !== un.slice(0, 4)));
    }
    if (genre === 'mois') {
      var m = /^(\d{4})-(\d{2})$/.exec(String(p.cle || ''));
      if (!m) return '';
      var finDuMois = new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate();
      var dansLeMois = !!(ref && P && P.contient({ debut: p.cle + '-01', fin: p.cle + '-' + (finDuMois < 10 ? '0' : '') + finDuMois }, ref));
      if (p.forme === 'long') return MOIS_LONGS[+m[2] - 1] + ' ' + m[1];   // « octobre 2026 » (une étiquette d'accessibilité)
      if (p.forme === 'pied' || p.forme === 'axe') {
        return MOIS_COURTS[+m[2] - 1] + ' ' + m[1] + (p.forme === 'pied' && dansLeMois ? ' (en cours)' : '');
      }
      if (dansLeMois) return 'ce mois-ci';
      return 'en ' + MOIS_LONGS[+m[2] - 1] + (ref && ref.slice(0, 4) !== m[1] ? ' ' + m[1] : '');
    }
    if (genre === 'annee') {
      var a = String(p.cle || '');
      if (!/^\d{4}$/.test(a)) return '';
      return ref && ref.slice(0, 4) === a ? 'cette année' : 'en ' + a;
    }
    return '';
  }

  // « mardi » (sur les 7 derniers jours, `quandTexte`), sinon le mois (« mars » ; « mars 2025 » une autre année) :
  // la date d'un meilleur sur « Ton échelle » (§7 quater.6). `reference` : l'instant de la page.
  function quandDeLEchelle(iso, reference) {
    var d = jourLocal(iso), r = jourLocal(reference);
    if (d === null) return '';
    if (r !== null) {
      var ecart = joursEntre(d, r);
      if (ecart >= 0 && ecart <= JOURS_NOMMES) return quandTexte(iso, reference);
      if (r.getFullYear() === d.getFullYear()) return MOIS_LONGS[d.getMonth()];
    }
    return moisAnnee(d);
  }

  // Une « sortie » n'est pas une séance de musculation : c'est le CARDIO du catalogue.
  //
  // 133 (audit 130 #11, décidé le 21/10/2026, ECRAN-SAISIE §3 ter.4, JEU §… « Cardio ») — UNE SORTIE, ET LE CARDIO
  // DU JEU, CE SONT SEULEMENT LES EXERCICES DE NATURE `cardio` (course, vélo, randonnée, sports, corde à sauter…).
  // Les étirements et la mobilité, le gainage et les figures tenues restent des séances ordinaires, avec leurs
  // exercices. Sans `nature` connue (un catalogue en cache d'avant v2_096), l'ancienne règle : aucune charge, et une
  // mesure en temps et/ou en distance.
  //
  // Ses lecteurs (133b, 22/10/2026) : le jeu (minutes de cardio), le résumé d'une séance, « les autres activités »
  // des faits. Le générateur et les habitudes NE la lisent PAS : ils lisent `THSemaine.porteDuVolume`.
  function estExerciceSortie(exo) {
    if (!exo) return false;
    if (exo.nature) return exo.nature === 'cardio';
    return exo.charge === 'aucune' && (exo.mesure === 'temps' || exo.mesure === 'distance_temps');
  }

  // ── Découpage en blocs ──────────────────────────────────────────────────

  // Deux séries appartiennent au même bloc si elles se suivent par `rang` ET
  // partagent le même groupe de superset — ou, hors superset, le même exercice.
  //
  // ⚠️ UN BLOC EST UNE OCCURRENCE, JAMAIS UN REGROUPEMENT PAR EXERCICE (MOTEUR
  // §9.19, précisé le 05/10/2026). Deux occurrences voisines d'un même
  // exercice — le couché puis le couché, « Plus tard » l'ayant amené là —
  // s'affichaient en UN bloc : huit lignes sous un en-tête, et le menu agissait
  // sur les deux. La séance en cours porte l'occurrence de chaque ligne
  // (`_iExo`, posé par `blocsDeSeance`) : deux occurrences, deux blocs. Les
  // lignes lues en base portent la leur depuis 51-3 (`sets.occurrence`, MOTEUR
  // §9.20) : une séance relue sépare aussi deux occurrences voisines. Sans
  // elle (NULL : importée, ou d'avant la colonne), la règle par exercice.
  function memeBloc(a, b) {
    if (!a || !b) return false;
    var ga = a.groupe_superset, gb = b.groupe_superset;
    if (ga !== null && ga !== undefined) return ga === gb;
    if (gb !== null && gb !== undefined) return false;
    if (a._iExo !== undefined && b._iExo !== undefined && a._iExo !== b._iExo) return false;
    if (a.occurrence && b.occurrence && a.occurrence !== b.occurrence) return false;
    return a.exercise_slug === b.exercise_slug;
  }

  // Tri stable par `rang` croissant. `rang` est NOT NULL en base ; une ligne
  // sans rang exploitable est renvoyée en fin de liste.
  function trierParRang(series) {
    return (series || []).slice().sort(function (x, y) {
      var rx = typeof x.rang === 'number' ? x.rang : Infinity;
      var ry = typeof y.rang === 'number' ? y.rang : Infinity;
      return rx - ry;
    });
  }

  function estChauffe(s) { return s && s.type_serie === 'echauffement'; }

  // Découpe les séries de travail d'UN exercice (ordre de rang) en paquets : un
  // paquet sort à un tour.
  //
  // Une dégressive ou un échec PROLONGE la série qui précède — on descend la
  // charge sans repos — donc ils restent dans le paquet de cette série, et l'on
  // obtient A1, A↓, B1 plutôt que A1, B1, A↓.
  //
  // ⚠️ LES CHAUFFES N'ARRIVENT PLUS JUSQU'ICI : elles sont retirées en amont et
  // forment leurs propres tours (§2.5, corrigé le 13/09). Elles ouvraient
  // autrefois le paquet suivant, ce qui les dispersait dans un superset.
  function paqueter(seriesExo) {
    var paquets = [];
    var courant = [];
    (seriesExo || []).forEach(function (s) {
      if (!estTravail(s) && paquets.length) {
        paquets[paquets.length - 1].push(s);
        return;
      }
      courant.push(s);
      if (estTravail(s)) { paquets.push(courant); courant = []; }
    });
    if (courant.length) paquets.push(courant);   // queue sans série de travail
    return paquets;
  }

  // Entrelace des tours : `parExo[e][t]` est ce que l'exercice `e` produit au
  // tour `t`, ou rien. Un exercice qui n'a pas de t-ième tour ne produit rien —
  // pas d'étiquette fantôme (§2.4). C'est la mécanique des séries inégales du
  // chantier 27, et les chauffes s'en servent à l'identique.
  //
  // ⚠️ ELLE MARQUE LA PREMIÈRE LIGNE DE CHAQUE TOUR (§7 undecies.2). C'est ici,
  // et nulle part ailleurs, qu'on sait où un tour commence : le rendu ne doit
  // pas le re-deviner en comparant des numéros — un tour de chauffe n'en a pas.
  // La toute première ligne du bloc n'est pas marquée : on ne sépare pas d'un
  // vide un tour de rien.
  function entrelacerTours(parExo, dejaEmis) {
    var out = [];
    var emis = !!dejaEmis;
    var profondeur = parExo.reduce(function (m, p) { return Math.max(m, p.length); }, 0);
    for (var t = 0; t < profondeur; t++) {
      var tour = [];
      for (var e = 0; e < parExo.length; e++) {
        if (parExo[e][t]) tour = tour.concat(parExo[e][t]);
      }
      if (!tour.length) continue;
      if (emis) tour[0] = Object.assign({}, tour[0], { debutTour: true });
      emis = true;
      out = out.concat(tour);
    }
    return out;
  }

  /**
   * construireBlocs(series, exercices) -> [bloc]
   *
   * bloc = {
   *   superset: bool,                     // vrai seulement à partir de 2 exercices
   *   exercices: [{ slug, nom, lettre, series, nbTravail }],
   *   series: [série],                    // dans l'ordre d'AFFICHAGE
   *   nbTravail: int, nbTours: int, chronologie: bool, resume: string
   * }
   * série = { …ligne brute, estTravail, tour, etiquette }
   */
  // ⚠️ « FAITE » N'EST PAS « `validee_a` » (chantier 35, D3).
  //
  // Les 28 103 séries importées ont `validee_a` à NULL — la contrainte
  // `sets_validee_si_saisie` ne l'exige que pour `source = 'app'`. Une séance
  // d'il y a trois semaines s'affichait donc entièrement vierge : aucune case
  // cochée, rien de vert, comme si elle n'avait jamais eu lieu. Le NULL ne dit
  // pas « pas faite », il dit « on ne sait pas QUAND ».
  //
  // ⚠️ ET ON NE RÉPARE PAS ÇA EN ÉCRIVANT `validee_a` : ce champ est aussi ce
  // qui décide `bloc.chronologie` ci-dessous, et une chronologie inventée
  // ENTRELACERAIT les séances importées — Hevy a aplati leurs tours (1 031
  // blocs groupés contre 53 entrelacés), et les entrelacer inventerait un ordre
  // que personne n'a fait. `faite` est donc une vérité D'AFFICHAGE : elle ne
  // s'écrit nulle part, et `chronologie` continue de lire `validee_a` seul.
  //
  // ⚠️ MIROIR DE `THSeance.partEnBase` — la même question, posée de l'autre
  // côté : « cette série existe-t-elle ? » et « a-t-elle été faite ? » ont la
  // même réponse. Recopiée plutôt qu'appelée parce que `modele.js` se charge
  // AVANT `seance.js` et que deux suites de tests chargent l'un sans l'autre.
  // `tests/unit/v2-gestes-corriges.test.js` prouve qu’elles ne divergent pas.
  function faiteEnBase(serie) {
    if (!serie) return false;
    if (serie.validee_a) return true;
    return !!serie.source && serie.source !== 'app';
  }

  // 119 (audit du 16/10/2026, E8) — L'EN-TÊTE DE LA COLONNE D'UN BLOC SUIT SA MESURE (`AFFICHAGE_DES_MESURES`) :
  // « Charge » au-dessus d'une durée ou d'une distance contredisait son chiffre. La mesure de chaque exercice au
  // catalogue ; un exercice inconnu, celle que ses séries portent (`mesureDesColonnes`). Un superset de mesures
  // différentes (le couché et les dips) : « Mesure », qui ne ment sur aucune ligne.
  function enteteDuBloc(bloc, index) {
    var vues = {};
    bloc.exercices.forEach(function (e) {
      var fiche = index[e.slug];
      if (fiche && affichageDeMesure(fiche.mesure)) { vues[fiche.mesure] = true; return; }
      e.series.forEach(function (x) { var m = mesureDesColonnes(x); if (m) vues[m] = true; });
    });
    var m = Object.keys(vues);
    if (m.length === 1) return AFFICHAGE_DES_MESURES[m[0]].entete;
    return m.length ? 'Mesure' : 'Charge';
  }

  function construireBlocs(series, exercices, options) {
    var o = options || {};
    var index = indexerExercices(exercices);
    var blocs = [];
    var courant = null;
    var precedente = null;

    // 1. Découpage en blocs et en exercices, dans l'ordre de rang.
    trierParRang(series).forEach(function (brute) {
      if (!courant || !memeBloc(precedente, brute)) {
        courant = { superset: false, groupe: null, exercices: [], series: [], nbTravail: 0,
                    nbTours: 0, chronologie: false, resume: '' };
        courant.groupe = brute.groupe_superset === undefined ? null : brute.groupe_superset;
        blocs.push(courant);
      }
      var slug = brute.exercise_slug;
      var exo = null;
      for (var i = 0; i < courant.exercices.length; i++) {
        if (courant.exercices[i].slug === slug) { exo = courant.exercices[i]; break; }
      }
      if (!exo) {
        exo = { slug: slug, nom: nommer(index, slug), lettre: '', series: [], nbTravail: 0 };
        courant.exercices.push(exo);
      }
      exo.series.push(brute);
      precedente = brute;
    });

    // 2. Étiquetage et ordre d'affichage, bloc par bloc.
    blocs.forEach(function (bloc) {
      // §2.1 et §5.9 : un bloc d'un seul exercice n'est pas un superset — même
      // si `groupe_superset` est renseigné (anomalie des 13 blocs importés).
      bloc.superset = bloc.exercices.length > 1;

      bloc.exercices.forEach(function (exo, i) {
        exo.lettre = bloc.superset ? (LETTRES[i] || '?') : '';
        var tour = 0;
        var rp = restPauseDe(exo.series);
        exo.series = exo.series.map(function (brute, k) {
          var travail = estTravail(brute);
          if (travail) tour++;
          return Object.assign({}, brute, {
            estTravail: travail,
            // 152 : « à l'échec » (1 rep et +) ou « manquée » (0 rep) ; la lecture unique.
            motEchec: rp[k] && rp[k].role === 'mini' ? 'rest-pause' : motDEchec(brute),
            // 196 — la série de travail qui porte des mini-séries : les reps cumulées se disent à part.
            repsCumulees: rp[k] && rp[k].role === 'tete' ? rp[k].cumul : null,
            // 185 — « Non, ne compte pas » : visible, mais hors du calcul (l'écran la montre à part).
            horsCalcul: estHorsCalcul(brute),
            // Ce que l'écran doit montrer comme fait — coché, vert, compté.
            faite: faiteEnBase(brute),
            // Le tour d'une série de travail est son rang parmi les séries de
            // travail de SON exercice. Une série non-travail n'a pas de tour.
            tour: travail ? tour : null,
            // §2.3 : lettre = exercice, chiffre = tour. Bloc simple → pas de
            // lettre. §2.5 : l'échauffement porte la lettre seule, jamais un
            // libellé — la distinction se fait par le style.
            etiquette: travail ? exo.lettre + tour : exo.lettre
          });
        });
        exo.nbTravail = tour;
        // Carnet (10/12/2026, relevé D3) — la note de l'exercice (la première série qui en porte une : l'app projette la note sur
        // chaque série), pour le détail d'une séance. Un fait, ses mots tels quels.
        var notee = exo.series.filter(function (x) { return x && typeof x.note === 'string' && x.note.trim() !== ''; })[0];
        exo.note = notee ? notee.note.trim() : null;
        exo.autreMachine = exo.series.some(estAutreMachine);
        bloc.nbTravail += tour;
        if (tour > bloc.nbTours) bloc.nbTours = tour;
      });

      // §7.1/§7.3 : `validee_a` est NULL sur les 28 103 séries importées. Une
      // série importée n'a pas de tours — elle s'affiche dans l'ordre de `rang`
      // (Hevy a aplati les tours : mesuré, 1 031 blocs groupés par exercice
      // contre 53 entrelacés). Dès qu'une chronologie existe, les tours sont
      // réels et l'affichage s'entrelace (§2.3).
      bloc.chronologie = bloc.exercices.some(function (e) {
        return e.series.some(function (s) { return !!s.validee_a; });
      });

      // ⚠️ `entrelacer` FORCE l'entrelacement, et c'est l'écran de SAISIE qui
      // le demande (chantier 27). La garde `chronologie` ci-dessus existe pour
      // le CORPUS IMPORTÉ : Hevy a aplati les tours, et entrelacer des séries
      // qui n'ont jamais été faites en alternance inventerait un ordre. Une
      // séance EN COURS n'a pas ce problème — la routine prescrit
      // l'enchaînement, et c'est justement ce qu'il faut montrer. Les deux
      // lectures se rejoignent dès la première validation, `chronologie`
      // devenant vraie : une séance saisie dans l'app s'affiche pareil à la
      // saisie et au détail.
      if (bloc.superset && !o.parExercice && (bloc.chronologie || o.entrelacer)) {
        // ⚠️ §2.5 CORRIGÉ LE 13/09 — LES CHAUFFES S'ENTRELACENT AUSSI.
        //
        // « Juste avant la première série de travail de son exercice » avait été
        // écrit en pensant à un exercice isolé, où cela veut dire « en tête ».
        // Dans un superset, la règle dispersait les chauffes :
        //
        //   A A A1 B B B1 C C1 D1      ← ce que ça donnait, constaté sur device
        //
        // — il fallait quitter une machine puis y revenir, exactement ce qu'un
        // superset cherche à éviter. Les chauffes forment donc leurs PROPRES
        // tours, tous avant le travail :
        //
        //   A B C D · A B · A1 B1 C1 D1 · A2 B2 C2 D2
        //
        // C'est le geste réel : un premier passage léger sur toutes les
        // machines, un second sur celles qui en ont besoin, puis le travail.
        // Les chauffes ne comptent toujours pas dans le compteur de tours —
        // `tour` reste `null` sur elles, plus haut.
        var chauffes = bloc.exercices.map(function (e) {
          return e.series.filter(estChauffe).map(function (s) { return [s]; });
        });
        var travail = bloc.exercices.map(function (e) {
          return paqueter(e.series.filter(function (s) { return !estChauffe(s); }));
        });
        var lignesChauffe = entrelacerTours(chauffes);
        bloc.series = lignesChauffe.concat(
          entrelacerTours(travail, lignesChauffe.length > 0));
      } else {
        bloc.series = trierParRang(
          bloc.exercices.reduce(function (acc, e) { return acc.concat(e.series); }, []));
      }

      // PR 6 (décision du 02/10/2026) — « DE TRAVAIL » SE DIT SUR LA RÈGLE
      // UNIQUE (`THSemaine.compteSeriesTravail`) : la somme des blocs « de
      // travail » du détail égale la carte. Un bloc dont aucun exercice ne
      // porte de volume (le tapis) dit « 3 séries », sans « de travail » :
      // elles existent, elles n'entrent pas dans le total. `nbTravail` reste
      // le compte de structure (tours, « 2 / 4 séries » replié).
      var brutes = [];
      bloc.exercices.forEach(function (e) { brutes = brutes.concat(e.series); });
      bloc.nbTravailVolume = racine.THSemaine.compteSeriesTravail(brutes, exercices);
      var horsVolume = bloc.nbTravail > 0 && bloc.nbTravailVolume === 0;
      var nResume = horsVolume ? bloc.nbTravail : bloc.nbTravailVolume;
      bloc.resume = (bloc.superset ? 'Superset · ' : '') +
        nResume + ' série' + (nResume > 1 ? 's' : '') + (horsVolume ? '' : ' de travail');
      bloc.entete = enteteDuBloc(bloc, index);
    });

    return blocs;
  }

  // ── Les blocs de la SÉANCE EN COURS (chantier 27) ───────────────────────
  //
  // ⚠️ MÊME FONCTION QUE LE DÉTAIL, PAS UNE SECONDE IMPLÉMENTATION.
  //
  // L'écran de saisie porte une structure imbriquée (`seance.exercices[].series[]`)
  // là où le détail lit des lignes plates de `sets`. On APLATIT donc la séance
  // et on appelle `construireBlocs` — celui-là même qui rend le détail. Écrire
  // un second entrelaceur, c'était garantir que les deux divergent un jour :
  // ici, ils ne peuvent pas.
  //
  // `_iExo` / `_iSerie` voyagent sur la ligne aplatie et ressortent intacts —
  // `construireBlocs` recopie la ligne entière (`Object.assign`). Ce sont eux
  // qui rebranchent chaque rangée affichée sur sa série réelle, l'affichage
  // étant entrelacé alors que le modèle reste rangé par exercice.
  // 233 — SANS `o.entrelacer`, un superset de la séance en cours se range PAR EXERCICE (une carte par exercice, validation dans
  // n'importe quel ordre, comme Hevy) : ni A1/B1/A2/B2 ni tour imposé. Les tours restent comptés (`toursComplets` lit `tour`, pas
  // l'ordre). L'éditeur de routine, lui, passe `{ entrelacer: true }` : une routine prescrit l'enchaînement.
  function blocsDeSeance(seance, exercices, opt) {
    var entrelace = !!(opt && opt.entrelacer);
    var rang = 0;
    var plat = [];
    ((seance && seance.exercices) || []).forEach(function (exo, iExo) {
      (exo.series || []).forEach(function (serie, iSerie) {
        rang++;
        plat.push(Object.assign({}, serie, {
          exercise_slug: exo.exercise_slug,
          groupe_superset: exo.groupe_superset === undefined ? null : exo.groupe_superset,
          rang: rang,
          _iExo: iExo, _iSerie: iSerie
        }));
      });
    });
    var blocs = construireBlocs(plat, exercices, entrelace ? { entrelacer: true } : { parExercice: true });
    // L'indice de l'exercice remonte sur la légende, avec ses deux réglages :
    // c'est la légende qui porte la note, le repos cible et le « + Série » de
    // chaque branche du superset — un réglage par exercice, jamais par bloc.
    blocs.forEach(function (b) {
      b.exercices.forEach(function (e) {
        var i = e.series.length ? e.series[0]._iExo : null;
        garnir(e, i, seance);
      });
    });
    return blocs.concat(exercicesSansSerie(seance, exercices, blocs))
      .sort(function (x, y) { return positionDe(x) - positionDe(y); });
  }

  function garnir(e, i, seance) {
    var src = i === null ? null : ((seance && seance.exercices) || [])[i];
    e._iExo = i;
    e.repos_cible_s = (src && src.repos_cible_s !== undefined) ? src.repos_cible_s : null;
    e.note = (src && src.note !== undefined) ? src.note : null;
    // 193-3 — la zone que la ROUTINE fixe à l'exercice (l'éditeur la montre et la change) et la zone de plan de la séance en
    // cours (l'étiquette « ta routine »). Deux champs, deux sources : jamais l'un pour l'autre.
    e.zone_routine = (src && src.zone) ? src.zone : null;
    e.zone_plan = (src && src.zone_plan) ? src.zone_plan : null;
    // 99 (MOTEUR §9.24) — la mention d'un exercice ajouté pour cette semaine seulement.
    e.ajout = (src && src.ajout) ? src.ajout : null;
    return e;
  }

  function positionDe(bloc) {
    return bloc.exercices.reduce(function (m, e) {
      return e._iExo === null || e._iExo === undefined ? m : Math.min(m, e._iExo);
    }, Infinity);
  }

  // ⚠️ UN EXERCICE VIDÉ DE SES SÉRIES RESTE À L'ÉCRAN.
  //
  // `construireBlocs` travaille sur des LIGNES : un exercice qui n'en produit
  // aucune n'existe pas pour lui. Or supprimer la dernière série d'un exercice
  // est un geste possible — et le bloc disparaîtrait alors entièrement, avec sa
  // note, son repos cible et son « + Série ». Plus aucun chemin pour y revenir :
  // la séance perdrait l'exercice sans que personne ne l'ait demandé.
  //
  // On regreffe donc un bloc vide à sa place. Il n'a pas de série, donc pas de
  // tour, donc rien à éclairer — juste sa tête et son bouton.
  function exercicesSansSerie(seance, exercices, blocs) {
    var index = indexerExercices(exercices);
    var vus = {};
    blocs.forEach(function (b) {
      b.exercices.forEach(function (e) { if (e._iExo !== null) vus[e._iExo] = true; });
    });
    var orphelins = [];
    ((seance && seance.exercices) || []).forEach(function (exo, iExo) {
      if (vus[iExo] || (exo.series || []).length) return;
      orphelins.push({
        superset: false, groupe: null, series: [], nbTravail: 0, nbTours: 0,
        chronologie: false, resume: '0 série de travail',
        exercices: [garnir({
          slug: exo.exercise_slug, nom: nommer(index, exo.exercise_slug),
          lettre: '', series: [], nbTravail: 0
        }, iExo, seance)]
      });
    });
    return orphelins;
  }

  // ── Le tour, et son éclairage (§2.6 et §2.7) ────────────────────────────
  //
  // Un TOUR du bloc, c'est la n-ième série de travail de chaque exercice qui le
  // compose. Il est COMPLET quand toutes ces séries sont validées — dans
  // n'importe quel ordre, et sans attendre un `C3` qui n'existe pas : un
  // exercice à deux séries ne produit rien au troisième tour, donc ne bloque
  // rien.
  //
  // Rien n'est stocké (§2.4) : tout se déduit de « cette série appartient à cet
  // exercice, à cette position ».
  //
  // ⚠️ UNE SEULE CONDITION, ET C'EST LA CAMPAGNE DE MUTATIONS QUI L'A DIT.
  // Le premier jet écrivait `if (!s.estTravail || !s.tour) return;` — deux
  // façons de dire la même chose, puisque `construireBlocs` ne donne un `tour`
  // QU'AUX séries de travail (`tour: travail ? tour : null`).
  //
  // Ce qui reste n'est pas non plus tuable par mutation, et c'est assumé : ce
  // n'est pas une garde mais un FILTRE D'ENTRÉE, dont la précondition est déjà
  // garantie en amont — la retirer ne ferait qu'ajouter une clé `null` que
  // personne ne lit. On la garde parce qu'elle dit la règle (« un tour est fait
  // de séries de travail »), pas parce qu'elle protège de quelque chose.
  function toursComplets(bloc) {
    var parTour = {};
    ((bloc && bloc.series) || []).forEach(function (s) {
      if (!s.tour) return;
      if (parTour[s.tour] === undefined) parTour[s.tour] = true;
      // `faite`, pas `validee_a` (chantier 35, D3) : sinon un tour entièrement
      // fait, mais importé, resterait éteint sur la séance rouverte.
      if (!s.faite) parTour[s.tour] = false;
    });
    return parTour;
  }

  // Le TOUR ATTEINT : combien de tours complets se suivent depuis le premier.
  // On s'arrête au premier trou — valider le tour 3 en sautant le 2 ne fait pas
  // avancer de deux crans.
  function toursFaits(bloc) {
    var complets = toursComplets(bloc);
    var n = 0;
    while (complets[n + 1] === true) n++;
    return n;
  }

  // Ce que l'appelant pose sur la séance : un compte par groupe de superset.
  // Les blocs d'un seul exercice n'y figurent pas — ils n'ont pas de tour à
  // annoncer, leur éclairage suffit.
  function toursFaitsParGroupe(blocs) {
    var faits = {};
    (blocs || []).forEach(function (b) {
      if (!b.superset || b.groupe === null || b.groupe === undefined) return;
      faits[String(b.groupe)] = toursFaits(b);
    });
    return faits;
  }

  // ── Résumé d'une séance pour la liste ───────────────────────────────────

  // ── L'aperçu d'une carte de séance (ECRAN-SAISIE §7 bis.5) ──────────────
  //
  // Les TROIS PREMIERS exercices dans l'ordre de la séance, puis « et N autres ».
  // Trois, parce que les séances font 8,1 exercices en moyenne et que tout
  // afficher rendrait la semaine illisible. Les trois PREMIERS, parce que
  // l'ordre porte l'intention : le mouvement principal vient en premier.
  //
  // ⚠️ Le PALIER manque, et ce n'est pas un oubli. Le §7 bis.5 veut « palier ×
  // meilleures reps au palier ». Le palier au sens du §7 du moteur exige les
  // exclusions des §4.1 (chauffe probable), §5 (montée) et §6 — c'est-à-dire le
  // moteur de progression, hors périmètre ici. La règle de majorité du §7.2
  // prise seule ne reconnaît un palier que sur 63,9 % des séance-exercices,
  // contre 93-98 % avec les exclusions : un tiers des cartes serait muet et
  // certaines afficheraient un chiffre que le moteur contredira ensuite. Deux
  // voix pour le même chiffre : la famille de défauts que l'audit v1 a
  // cataloguée. La colonne de droite attend le moteur.
  var APERCU_MAX = 2;

  // 251-U1 — L'ÉNUMÉRATION « A », « A et B », « A, B et C » : UNE fonction, lue partout où une liste de noms se joint par « et »
  // (une notion, une fonction ; la garde d'architecture refuse tout autre `join(' et ')` dans `v2/js/`). Une liste vide rend ''.
  function enumerer(noms, mot) {   // `mot` : « et » sauf s'il est dit (« ou »)
    var l = (noms || []).map(String);
    if (l.length < 2) return l.join('');
    return l.slice(0, -1).join(', ') + ' ' + (mot || 'et') + ' ' + l[l.length - 1];
  }

  // 13/12/2026 (câblage P8) — TROIS petites notions qui s'écrivaient en copie : UNE fonction chacune, lue partout.
  // La majuscule initiale (4 copies : annee, notes-ia, questionnaire, rendu).
  function majuscule(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  // La médiane d'une liste de nombres déjà nettoyée ; vide : null ; longueur paire : la moyenne des deux du milieu
  // (c'est ELLE qui produit les demi-entiers que MOTEUR §8.2 et §9.1.2 arrondissent AU-DESSUS).
  function mediane(valeurs) {
    var l = (valeurs || []).slice().sort(function (a, b) { return a - b; });
    if (!l.length) return null;
    var m = l.length >> 1;
    return (l.length % 2) ? l[m] : (l[m - 1] + l[m]) / 2;
  }
  // 13/12/2026 (câblage P10) — LE LUNDI, UNE FOIS : la semaine de l'app commence le lundi. Le RANG d'un jour dans la semaine
  // (0 = lundi … 6 = dimanche) d'une date locale, et le LUNDI d'un jour civil « AAAA-MM-JJ » (null si ce n'est pas un jour).
  function rangDansLaSemaine(d) { return (d.getDay() + 6) % 7; }
  // Le même rang pour un NUMÉRO de jour (jours depuis 1970, UTC : `Moteur.numeroDuJour`).
  function rangDuNumero(n) { return (new Date(n * 864e5).getUTCDay() + 6) % 7; }
  function lundiDuJour(jour) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(jour || ''));
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var n = Math.round(t / 864e5);
    return jourDuNumeroCivil(n - rangDuNumero(n));
  }
  function jourDuNumeroCivil(n) {
    var l = new Date(n * 864e5);
    return l.getUTCFullYear() + '-' + (l.getUTCMonth() < 9 ? '0' : '') + (l.getUTCMonth() + 1) + '-' + (l.getUTCDate() < 10 ? '0' : '') + l.getUTCDate();
  }
  // Le lundi qui SUIT (strictement) un jour civil : le lundi même renvoie le lundi d'après.
  // Au-delà, un programme dont plus aucune séance ne se fait n'est plus « en cours » (24/12/2026, quatre semaines : une convention).
  var JOURS_EN_COURS = 28;
  function lundiQuiSuit(jour) {
    var l = lundiDuJour(jour);
    if (!l) return null;
    return jourDuNumeroCivil(Math.round(Date.parse(l + 'T00:00:00Z') / 864e5) + 7);
  }
  // Les espaces INSÉCABLES (fine ou non) lus comme des espaces simples, pour comparer un texte du coach (6 copies dans plan.js).
  function espacesNormaux(t) { return String(t || '').replace(/[\u00a0\u202f]/g, ' '); }
  // 13/12/2026 (câblage P13) — LES BORNES, UNE FOIS. La durée d'une séance au profil : 10 à 300 minutes (la contrainte `profiles_rythme_borne`).
  var BORNES_DE_DUREE_DE_SEANCE = { min: 10, max: 300 };
  // Les séries par muscle et par semaine (séries fractionnaires) : 20 en usage, 22 avec une priorité, 26 en spécialisation, 18 au réglage « chargé »
  // (décision d'Aurélien, 11/12) ; les deux constructions (`construction.js`, `construction-par-cibles.js`) lisent ces mêmes nombres.
  var PLAFONDS_DE_SERIES = { semaine: 20, priorite: 22, specialisation: 26, charge: 18, debutant: 12 };   // débutant : 16/12/2026, convention [K] (aucune étude ne fixe un plafond ; Swinton 2024 : effet faible et linéaire)
  var PLANCHER_DE_SERIES = 4;      // K : le « maintien » d'un muscle travaillé (1 à 6 séries par semaine selon RP, BM, NSCA)
  // La copie profonde d'une donnée JSON (14 copies : app, construction-par-cibles, seance) : UNE fonction ; undefined reste undefined.
  function copieProfonde(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  // Une erreur de RÉSEAU (hors ligne, requête coupée), reconnue à son texte : app, auth, routines la lisaient chacune avec sa regex.
  var REGEX_ERREUR_RESEAU = /fetch|network|load failed|internet connection/i;
  function estErreurReseau(texte) { return REGEX_ERREUR_RESEAU.test(String(texte)); }

  // La colonne de droite porte la MEILLEURE SÉRIE (§7 bis.5), pas le palier.
  //
  // Corrigé au chantier 18 après vérification sur device : le palier est la
  // charge tenue sur la majorité des séries — la grandeur du MOTEUR, elle décide
  // de la suite. Ce n'est pas ce qu'on lit dans un journal. Sur le hack squat du
  // 24/08 (`122,6×10 ×3 + 127,6×10`), le palier vaut 122,6 et c'est juste, mais
  // ce qu'on a fait de mieux ce jour-là, c'est 127,6 × 10.
  //
  // Les deux grandeurs cohabitent et ne se fusionnent pas.
  //
  // `etats` est la table de THPalier.etatsExercices, calculée une fois sur tout
  // le cache. Un exercice absent de la table reste « indéterminé » : aucune
  // hypothèse, jamais une valeur par défaut.
  //
  // ⚠️ LA MEILLEURE SÉRIE D'UN EXERCICE — UN SEUL CALCUL, DEUX LECTEURS.
  //
  // La carte de séance l'affichait déjà ; la page d'exercice (§7 quater) en a
  // besoin aussi. Extraite ici plutôt que réécrite là-bas : deux versions de
  // « ce qu'on a fait de mieux » finiraient par se contredire, comme la carte et
  // la barre du §1 de ce chantier (`CADRAGE-V2 §2 undecies`).
  //
  // Elle rend les mêmes clés qu'avant : `charge`/`reps` sur `charge_reps`,
  // `valeur` (+ `complement`) sur les trois autres mesures. Une absence reste
  // une absence — aucune clé plutôt qu'un zéro.
  // 132 (MOTEUR §10 ter, ECRAN-SAISIE §3 ter.6) — `nomme` (facultatif) : `nomme(slug, series)` rend le meilleur d'un
  // exercice noté par nom (« Rouge × 10 », `THProfil.meilleurElastique` : l'ordre de Ma salle, que ce module ne lit
  // pas), ou `null`. Des séries notées par nom : la meilleure série se dit par lui (`valeur`), jamais par une charge —
  // la carte de séance, « Dernière séance », la page d'exercice et le sommaire lisent la même.
  function meilleureNommee(slug, series, nomme) {
    var siennes = (series || []).filter(function (x) { return x && x.exercise_slug === slug && estTravail(x) && notee(x); });
    if (!siennes.length) return null;
    var t = typeof nomme === 'function' ? nomme(slug, siennes) : null;
    return { charge: null, reps: null, valeur: t || affichageElastique(siennes[siennes.length - 1]) };
  }
  function meilleureSerieDe(slug, series, exercices, palier, etats, nomme) {
    var index = indexerExercices(exercices || []);
    var g = gabaritDe(index[slug]);
    var e = {};
    var n = meilleureNommee(slug, series, nomme);
    if (n) return n;

    // ⚠️ L'ORDRE ET LES CLÉS SONT CEUX D'AVANT L'EXTRACTION. `charge` et `reps`
    // sont posées — à `null` s'il n'y a rien — pour TOUTES les mesures dès qu'un
    // moteur est fourni : « absent » s'écrit `null`, jamais `undefined`, et un
    // consommateur qui distingue les deux verrait une régression là où il n'y a
    // qu'un déplacement de code.
    if (palier) {
      var parExo = {};
      palier.decouperParExercice(series || []).forEach(function (se) { parExo[se.slug] = se.series; });
      // ⚠️ LA MESURE EST DONNÉE AU MOTEUR, pas devinée par lui. Sans elle, il ne
      // distingue pas une planche — qui n'aura jamais de palier — d'un développé
      // couché dont les kilos n'ont pas été saisis ce jour-là.
      var r = palier.analyser(parExo[slug] || [], (etats || {})[slug], { mesure: g.mesure, charge: index[slug] ? index[slug].charge : null, zeroCompte: plateauDejaLourd(slug) });
      // Une meilleure série absente ne s'invente pas.
      e.charge = r.meilleure ? r.meilleure.charge : null;
      e.reps = r.meilleure ? r.meilleure.reps : null;
    }
    if (g.mesure === 'charge_reps') {
      // 25/12/2026 — « sans disque × 10 » : le nom du 0 dépend de l'exercice (`texteMeilleure`).
      if (e.charge === 0 && plateauDejaLourd(slug)) e.exercise_slug = slug;
      return e;
    }

    // ⚠️ LES TROIS AUTRES MESURES N'ONT PAS DE PALIER, ET C'EST CORRECT.
    // `palier.analyser` écarte toute série sans charge NI reps : sur `reps`,
    // `temps` et `distance_temps` il rend une absence propre. On lit donc la
    // meilleure série DIRECTEMENT, dans la grandeur de la mesure — aucune
    // formule, aucune comparaison, le maximum de ce qui a été fait.
    var siennes = (series || []).filter(function (x) {
      return x && x.exercise_slug === slug && estTravail(x);
    });
    if (!siennes.length) return e;

    // 268 (C) — UNE CHARGE PORTÉE : la plus longue distance (ou durée) À LA CHARGE LA PLUS LOURDE — la même règle que le record
    // (« à cette charge ou plus ») : 80 m à 20 kg ne passe pas devant 60 m à 64 kg.
    if (estUnePortee(g.mesure)) {
      var cle = g.mesure === 'charge_distance' ? 'distance_m' : 'duree_s';
      var lourde = null;
      siennes.forEach(function (x) {
        var v = valeurNumerique(x, cle), k = valeurNumerique(x, 'charge_kg');
        if (v === null || v <= 0 || k === null) return;
        if (lourde === null || k > lourde.k || (k === lourde.k && v > lourde.v)) lourde = { x: x, k: k, v: v };
      });
      if (lourde === null) return e;
      e.valeur = cle === 'distance_m' ? formatDistance(lourde.v) : formatDuree(lourde.v);
      e.complement = '\u00b7 ' + chargeDuJournal(lourde.k);
      e.libelle = (cle === 'distance_m' ? 'Plus longue distance' : 'Plus longue durée') + ', à ' + chargeDuJournal(lourde.k);
      return e;
    }

    if (g.mesure === 'reps') {
      // Pas de clé du tout quand il n'y a rien à dire : « rien » et « zéro » ne
      // doivent pas se ressembler, même en interne.
      var t = texteMax(siennes, 'reps', String);
      if (t !== null) e.valeur = t;
      return e;
    }

    var longue = null, plusLongue = null;
    siennes.forEach(function (x) {
      var d = valeurNumerique(x, 'duree_s');
      if (d === null) return;
      if (longue === null || d > plusLongue) { longue = x; plusLongue = d; }
    });
    if (longue === null) {
      // Audit 130 n°5 (prompt 131) — « durée OU distance » : sans aucune durée, la page
      // montre la plus longue DISTANCE, et le libellé le dit (« un libellé ne contredit
      // jamais son chiffre ») : `libelle` remplace « Plus longue durée ».
      if (g.mesure !== 'distance_temps') return e;
      var loin = null, plusLoin = null;
      siennes.forEach(function (x) {
        var m = valeurNumerique(x, 'distance_m');
        if (m === null || m <= 0) return;
        if (loin === null || m > plusLoin) { loin = x; plusLoin = m; }
      });
      if (loin === null) return e;
      e.valeur = formatDistance(loin.distance_m);
      e.libelle = 'Plus longue distance';
      return e;
    }
    e.valeur = formatDuree(longue.duree_s);
    if (g.mesure === 'distance_temps' && longue.distance_m) {
      e.complement = '\u00b7 ' + formatDistance(longue.distance_m);
    }
    return e;
  }

  // ── LA MEILLEURE SÉRIE DE TOUT L'HISTORIQUE (§7 quater) ──────────────────
  //
  // ⚠️ AUCUN SECOND CALCUL ICI — on RAPPELLE le chemin de la carte. La page
  // d'exercice montre un record, la carte montre le meilleur du jour : c'est la
  // même question posée sur un périmètre plus large, et deux calculs finiraient
  // par se contredire (`CADRAGE-V2` §2 undecies).
  //
  // ⚠️ ET ON NE LUI DONNE PAS L'UNION DE TROIS ANS. Le palier est une notion de
  // SÉANCE : « chauffe probable » se juge à ≤ 75 % de la plus lourde DU JOUR, et
  // `rang` n'ordonne que l'intérieur d'une séance. Sur l'union, une série de
  // travail de 2024 passerait pour l'échauffement d'un record de 2026.
  //
  // Les mesures SANS charge échappent à ce piège : leur meilleure série est un
  // maximum (reps, durée), et un maximum ne dépend pas du découpage en séances.
  // Un seul appel sur tout l'historique y donne exactement le même résultat que
  // le meilleur des appels séance par séance — on ne fait donc pas les autres.
  //
  // `parSeance` est une liste de `{ cle, series }` : la clé est ce que
  // l'appelant veut retrouver — la date du jour du record. Elle ressort sur la
  // meilleure série SEULEMENT quand on a comparé séance par séance, c'est-à-dire
  // sur `charge_reps`. Ailleurs, un maximum n'a pas de séance gagnante à
  // désigner sans la rechercher, et on ne prétend pas la connaître.
  function meilleureSerieDeTout(slug, parSeance, exercices, palier, etats, nomme) {
    var groupes = parSeance || [];
    var g = gabaritDe(indexerExercices(exercices || [])[slug]);
    // 132 — des séries notées par nom, toutes séances confondues : le meilleur se lit sur l'ordre de la liste.
    var tout = [];
    groupes.forEach(function (gr) { tout = tout.concat((gr && gr.series) || []); });
    var n = meilleureNommee(slug, tout, nomme);
    if (n) return n;
    if (g.mesure !== 'charge_reps') {
      var toutes = [];
      groupes.forEach(function (gr) { toutes = toutes.concat((gr && gr.series) || []); });
      return meilleureSerieDe(slug, toutes, exercices, palier, etats);
    }

    // Même contrat que la carte : sans moteur, il n'y a rien à dire, et rien se
    // dit avec aucune clé — pas avec un `null`.
    if (!palier) return {};

    var best = null;
    groupes.forEach(function (gr) {
      var m = meilleureSerieDe(slug, (gr && gr.series) || [], exercices, palier, etats);
      if (m.charge === null || m.charge === undefined) return;
      // La plus lourde ; à charge égale, les meilleures reps — l'arbitrage de
      // `THPalier.meilleureSerie`, appliqué d'une séance à l'autre.
      if (!best || m.charge > best.charge ||
          (m.charge === best.charge && m.reps > best.reps)) {
        m.cle = gr ? gr.cle : null;
        best = m;
      }
    });
    // « Absent » s'écrit `null`, jamais `undefined` : c'est ce que la carte
    // rend, et un consommateur qui distingue les deux verrait une régression.
    return best || { charge: null, reps: null };
  }

  // ── LA TABLE PAR NOMBRE DE RÉPÉTITIONS (§7 quater.3) ─────────────────────
  //
  // « C'est elle qui dit le niveau réel » — « mon record c'est 140 » ne veut
  // rien dire sans le nombre de répétitions.
  //
  // ⚠️ ELLE NE VAUT QUE POUR `charge_reps` ET `reps`. Sur `distance_temps`, il
  // n'y a pas de table : ces exercices sont hors du périmètre du moteur
  // (§3 ter.3). Sur `temps`, la spec veut une table par nombre de SÉRIES — « la
  // plus longue en une série, en deux, en trois » — qui est un AUTRE calcul, et
  // la phrase se lit de deux façons. On ne l'invente pas : on rend une liste
  // vide, et la page affiche la meilleure série. Écart signalé, pas comblé.
  //
  // ⚠️ BRUT, AVEC LES LIGNES DÉDUITES SIGNALÉES. Une ligne est DÉDUITE quand un
  // meilleur résultat existe à PLUS de répétitions : qui a fait 80 × 15 a
  // forcément pu faire 80 × 14. On n'écrase pas le brut — on le garde et on dit
  // qu'il est dépassé, parce que « ce que j'ai fait » et « ce que je pourrais
  // revendiquer » sont deux lectures différentes.
  //
  // Mesuré sur le développé couché d'aurel_br : une seule ligne déduite sur
  // quinze, celle des 14 reps — le brut y donnait 42,5 kg de février 2024 alors
  // qu'il a fait 80 × 15 en juillet 2025.
  //
  // La DATE est portée par chaque ligne, et elle change la lecture : un record à
  // 8 reps de novembre et un à 6 reps d'hier ne se lisent pas pareil.
  function tableParReps(series, mesure, dateDe) {
    if (mesure !== 'charge_reps' && mesure !== 'reps') return [];
    var quand = dateDe || function (s) { return s && s.validee_a; };

    // Le meilleur par nombre de reps. « Meilleur » veut dire la charge la plus
    // lourde sur `charge_reps` ; sur `reps`, il n'y a pas de charge à comparer,
    // et c'est la règle du déduit ci-dessous qui s'en charge.
    var parReps = {};
    (series || []).forEach(function (s) {
      if (!estTravail(s)) return;
      var r = valeurNumerique(s, 'reps');
      if (r === null || r <= 0) return;
      var c = mesure === 'charge_reps' ? valeurNumerique(s, 'charge_kg') : 0;
      if (mesure === 'charge_reps' && c === null) return;
      var actuel = parReps[r];
      var le = quand(s);
      // À charge égale, un record date du jour où il a été fait la PREMIÈRE fois, comme sa médaille ; les séries arrivent dans n'importe quel ordre.
      if (!actuel || c > actuel.charge || (c === actuel.charge && le && (!actuel.date || new Date(le) < new Date(actuel.date)))) parReps[r] = { reps: r, charge: c, date: le };
    });

    var lignes = Object.keys(parReps)
      .map(function (k) { return parReps[k]; })
      .sort(function (a, b) { return a.reps - b.reps; });

    // Déduite : un meilleur résultat existe à PLUS de répétitions. On balaie de
    // la droite vers la gauche en gardant le maximum vu — une seule passe.
    //
    // ⚠️ LA GRANDEUR COMPARÉE N'EST PAS LA MÊME SELON LA MESURE. Sur
    // `charge_reps`, c'est la CHARGE qui tranche : 42,5 × 14 est déduit par
    // 80 × 15. Sur `reps`, il n'y a pas de charge — `charge` vaut 0 partout, et
    // une comparaison de charges ne déduirait JAMAIS rien alors que tout est
    // déduit : on ne fait pas 15 répétitions sans pouvoir en faire 14. La table
    // d'un exercice en `reps` a donc une seule ligne pleine, la plus haute.
    //
    // §9.23 (55-1) — SUR `charge_reps`, LE CHIFFRE REVENDIQUÉ EST CELUI DE LA
    // TABLE CUMULÉE (`tableCumulee`, ECRAN §7 bis.16 : « cumulée, jamais
    // brute »). La table brute garde son affichage — ce qui a été fait, et ce
    // qui s'en déduit, grisé —, mais le chiffre d'une ligne déduite se LIT sur
    // la cumulée : une seule source pour « au moins N reps ».
    var cumulee = mesure === 'charge_reps' ? tableCumulee(series, quand) : [];
    for (var i = lignes.length - 1; i >= 0; i--) {
      if (mesure === 'reps') {
        lignes[i].deduit = i < lignes.length - 1;
        continue;
      }
      var c = auMoinsDe(cumulee, lignes[i].reps);
      lignes[i].deduit = c !== null && c.charge > lignes[i].charge + EPS_RECORD;
      // Ce qu'on pourrait revendiquer ne s'écrit que s'il y a quelque chose à
      // revendiquer : sur `reps`, la charge déduite serait un zéro trompeur.
      if (lignes[i].deduit) lignes[i].chargeDeduite = c.charge;
    }
    return lignes;
  }

  // CE QUI SE MONTRE D'UNE TABLE PAR REPS (`tableParReps`, charge × reps) : une ligne part quand une charge aussi lourde a été faite pour plus de reps.
  // Au-delà de `RECORDS_A_LA_VUE`, on garde la plus lourde, la plus longue et des lignes réparties entre les deux : quelqu'un qui fait du lourd et du long
  // voit les deux.
  var RECORDS_A_LA_VUE = 5;
  function recordsALaVue(table) {
    var plafond = -Infinity, l = (table || []).slice().sort(function (a, b) { return b.reps - a.reps; }).filter(function (x) {
      if (x.charge <= plafond + EPS_RECORD) return false;
      plafond = x.charge;
      return true;
    }).reverse(), n = l.length;
    if (n <= RECORDS_A_LA_VUE) return l;
    return l.filter(function (x, i) {
      for (var k = 0; k < RECORDS_A_LA_VUE; k++) if (Math.round(k * (n - 1) / (RECORDS_A_LA_VUE - 1)) === i) return true;
      return false;
    });
  }

  // ══ LES RECORDS (MOTEUR §9.23, chantier 55) ═════════════════════════════
  //
  // « Un record est un fait : une série que rien de ton passé ne dépasse. »
  // Trois fonctions pures, une seule source : la TABLE CUMULÉE (la charge la
  // plus lourde faite pour N reps OU PLUS), les RECORDS BATTUS par une série,
  // et la PHRASE de la médaille. La médaille, le tableau des records, le
  // « record de charge » de la page d'exercice et le bloc Records de
  // Progression lisent les mêmes.
  //
  // La fenêtre des 12 mois (machines, poulies, haltères, Smith) et le 1RM
  // estimé (Epley) ne sont PAS écrits ici : `THMoteur.plancherDuMateriel` et
  // `THMoteur.unRMEpley`, ceux du §10.2 et du report (§9.10). Lecture TARDIVE,
  // comme `THSeance` plus bas : `moteur.js` se charge après `modele.js`.
  var EPS_RECORD = 1e-6;
  var CAP_ROND = 10;

  // 216 — les instants déjà lus (chaîne ISO -> ms) : un historique est reparsé des milliers de fois par un onglet.
  var instants = new Map();
  function instantRecord(iso) {
    if (iso === null || iso === undefined || iso === '') return null;
    var cle = typeof iso === 'string';
    if (cle) { var v = instants.get(iso); if (v !== undefined) return v; }
    var t = new Date(iso).getTime();
    t = isNaN(t) ? null : t;
    if (cle) { if (instants.size > 60000) instants.clear(); instants.set(iso, t); }
    return t;
  }
  // `a` est-il strictement plus tôt que `b` ? Une date absente vient en dernier.
  function plusTot(a, b) {
    var ta = instantRecord(a), tb = instantRecord(b);
    if (ta === null) return false;
    return tb === null || ta < tb;
  }

  // La charge d'une série POUR UN RECORD. `corps` (un exercice au poids du
  // corps, lesté ou non) : une charge vide est le corps, 0. Ailleurs, une
  // charge vide n'est pas un fait — une aide non saisie n'est pas « sans
  // aide » —, et la série ne compte pas.
  function chargeDeRecord(serie, corps) {
    var c = valeurNumerique(serie, 'charge_kg');
    if (c === null) return corps ? 0 : null;
    return c;
  }

  // LA TABLE CUMULÉE : pour chaque nombre de reps fait, la charge la plus
  // lourde faite pour CE nombre OU PLUS, et la date de la première fois (une
  // série de travail seulement). Qui a fait 150 × 7 a pu faire 150 × 5 : la
  // table brute de Hevy paraît trouée (ECRAN §7 bis.16).
  // Rend `[{ reps, charge, date }]`, par reps croissantes.
  function tableCumulee(series, dateDe, options) {
    var quand = dateDe || function (s) { return s && s.validee_a; };
    var corps = !!(options && options.corps);
    var faites = [];
    (series || []).forEach(function (s) {
      if (!estTravail(s)) return;
      var r = valeurNumerique(s, 'reps');
      if (r === null || r <= 0) return;
      var c = chargeDeRecord(s, corps);
      if (c === null) return;
      faites.push({ reps: r, charge: c, date: quand(s) });
    });
    var vues = {};
    faites.forEach(function (f) { vues[f.reps] = true; });
    var rangs = Object.keys(vues).map(Number).sort(function (a, b) { return a - b; });
    // 232 — `auMoins` : la première ligne à N reps ou plus suffit (celle de `auMoinsDe`) ; les lignes d'avant et d'après ne se calculent pas.
    if (options && typeof options.auMoins === 'number') {
      var premier = null;
      for (var q = 0; q < rangs.length; q++) if (rangs[q] >= options.auMoins) { premier = rangs[q]; break; }
      rangs = premier === null ? [] : [premier];
    }
    return rangs.map(function (n) {
      var best = null;
      faites.forEach(function (f) {
        if (f.reps < n) return;
        if (!best || f.charge > best.charge + EPS_RECORD ||
            (Math.abs(f.charge - best.charge) <= EPS_RECORD && plusTot(f.date, best.date))) best = f;
      });
      return { reps: n, charge: best.charge, date: best.date };
    });
  }

  // La ligne « au moins `n` reps » d'une table cumulée : la première ligne à
  // `n` reps ou plus. `null` si rien n'a été fait à `n` reps ou plus.
  function auMoinsDe(table, n) {
    var t = table || [];
    for (var i = 0; i < t.length; i++) if (t[i].reps >= n) return t[i];
    return null;
  }

  // Le plus grand d'une liste `{ v, date }`, et la PREMIÈRE fois qu'il a été
  // atteint. `null` sur une liste vide.
  function plusGrand(liste) {
    var best = null;
    (liste || []).forEach(function (x) {
      if (x.v === null || x.v === undefined) return;
      if (!best || x.v > best.v + EPS_RECORD ||
          (Math.abs(x.v - best.v) <= EPS_RECORD && plusTot(x.date, best.date))) best = x;
    });
    return best;
  }

  // ══ « UN SEUL MAX » (MOTEUR §9.51, I170) — L'ÉLIGIBILITÉ AU MAX ESTIMÉ, UNE SEULE FOIS ═══════════════════════
  //
  // Une série compte (ou non) pour le max estimé d'un exercice par CETTE fonction, et par aucune autre : la fiche
  // (`recordsDeLExercice`), la courbe (`faits.pointsDeLExercice`) et Progression la lisent. Trois étages, dans l'ordre :
  //   1. L'EXERCICE : mesuré en charge × reps (une mesure inconnue se lit `charge_reps`, le repli de `gabaritDe` ; un `exo`
  //      absent aussi), sans lest ni aide (`natureDeCharge`), et pas au poids du corps (`equipement: 'aucun'`) ;
  //   2. LA SÉRIE : du travail (`estTravail`, « Non, ne compte pas » l'emporte), une charge > 0, pas un élastique nommé ;
  //   3. LES REPS : 1 ou 2 → `plancher` (la charge nue, une borne basse : « au moins ») ; 3 à 10 → `projection` (Epley,
  //      `Moteur.unRMEpley`, lu TARDIVEMENT) ; sinon rien.
  // `{ mode: 'plancher' | 'projection' | null, charge, reps, valeur }`. La fenêtre de 12 mois reste l'affaire du périmètre.
  // ── LES COUPURES DE REPS (MOTEUR §9.51 quinquies, 15/11/2026) — UNE TABLE POUR DÉCRIRE UNE SÉRIE PAR SES REPS ──
  // Trois bornes, quatre bandes : 5 reps ou moins · 6 à 8 · 9 à 12 · 13 et plus. C'est une table de DESCRIPTION (le passé se lit par
  // elle), PAS la prescription du coach : `ZONES` et `RANGEMENT` (moteur.js) restent maîtres de ce que le coach propose, et ne la
  // lisent pas — un test de lien (`v2-coupures-de-reps.test.js`) rougit si les deux divergent sans que l'écart soit nommé. Les
  // clés disent des reps (`lourdes`, `moyennes`, `hautes`, `longues`), jamais un objectif (« force », « muscle »).
  // Les bornes ne s'écrivent QU'ICI (garde `v2-architecture.test.js`) : `bandeDeReps`, `libelleDeBande` et `estSerieLourde` les lisent.
  var COUPURES_DE_REPS = Object.freeze({ lourdMax: 5, milieuMax: 8, hautMax: 12 });
  var BANDES_DE_REPS = Object.freeze(['lourdes', 'moyennes', 'hautes', 'longues']);
  function repsEntier(reps) {
    var n = (typeof reps === 'number') ? reps : (reps === null || reps === undefined || reps === '' ? NaN : Number(reps));
    return isFinite(n) && n >= 1 ? n : null;
  }
  // `null` pour des reps absentes, nulles ou négatives (une tenue, une série vide) : aucune bande n'est devinée.
  function bandeDeReps(reps) {
    var n = repsEntier(reps), C = COUPURES_DE_REPS;
    if (n === null) return null;
    if (n <= C.lourdMax) return 'lourdes';
    if (n <= C.milieuMax) return 'moyennes';
    if (n <= C.hautMax) return 'hautes';
    return 'longues';
  }
  function libelleDeBande(cle) {
    var C = COUPURES_DE_REPS;
    if (cle === 'lourdes') return C.lourdMax + ' reps ou moins';
    if (cle === 'moyennes') return (C.lourdMax + 1) + ' à ' + C.milieuMax;
    if (cle === 'hautes') return (C.milieuMax + 1) + ' à ' + C.hautMax;
    if (cle === 'longues') return (C.hautMax + 1) + ' et plus';
    return null;
  }
  function estSerieLourde(reps) { return bandeDeReps(reps) === 'lourdes'; }
  var ELIGIBILITE_1RM = Object.freeze({ plancherMin: 1, plancherMax: 2, projectionMin: 3, projectionMax: 10 });
  function exerciceAUnMax(exo) {
    return gabaritDe(exo).mesure === 'charge_reps' && natureDeCharge(exo) === null && !(exo && exo.equipement === 'aucun');
  }
  // L'étage des reps, SEUL : `plancher` (1 ou 2 reps : la charge elle-même), `projection` (3 à 10 : Epley), `null` sinon. `eligibilite1RM` le lit, et le
  // plancher de zone de la reprise longue (MOTEUR §9.9, 16/11/2026) : aucune borne de reps n'est recopiée dans le moteur.
  function modeDeReps(reps) {
    var r = Number(reps), E = ELIGIBILITE_1RM;
    if (reps === null || reps === undefined || reps === '' || !isFinite(r)) return null;
    if (r >= E.plancherMin && r <= E.plancherMax) return 'plancher';
    if (r >= E.projectionMin && r <= E.projectionMax) return 'projection';
    return null;
  }
  function eligibilite1RM(serie, exo) {
    var rien = { mode: null, charge: null, reps: null, valeur: null };
    if (!exerciceAUnMax(exo)) return rien;
    if (!serie || !estTravail(serie) || serie.elastique) return rien;
    var c = valeurNumerique(serie, 'charge_kg'), r = valeurNumerique(serie, 'reps');
    if (c === null || !(c > 0) || r === null) return rien;
    var mode = modeDeReps(r);
    if (mode === 'plancher') return { mode: 'plancher', charge: c, reps: r, valeur: c };
    if (mode === 'projection') return { mode: 'projection', charge: c, reps: r, valeur: racine.THMoteur.unRMEpley(c, r) };
    return rien;
  }

  // La note de pied de la courbe (§9.51.6.8) : la plage vient de `ELIGIBILITE_1RM`, jamais recopiée ailleurs.
  function phraseDesReps() {
    var E = ELIGIBILITE_1RM;
    return 'Séries de ' + E.plancherMin + ' à ' + E.projectionMax + ' reps ; à ' + E.plancherMin + ' ou ' + E.plancherMax + ' reps, la charge elle-même.';
  }

  // LA LIGNE DE FENÊTRE d'une courbe (MOTEUR §9.51.6.3, VOIX) : le matériel, puis ce que la courbe lit. Un lexique FERMÉ :
  // « Barre : tout l'historique. », « Machine : 12 derniers mois. » (haltères, poulie, Smith de même) ; un autre matériel sans
  // fenêtre : « Tout l'historique. ». `douzeMois` : `Moteur.plancherDuMateriel(...) !== null` (le même prédicat que la fiche et les points gris).
  var MOTS_DE_FENETRE = { barre: 'Barre', machine: 'Machine', machine_smith: 'Smith', poulie: 'Poulie', haltere: 'Haltères' };
  function phraseDeFenetre(equipement, douzeMois) {
    var mot = Object.prototype.hasOwnProperty.call(MOTS_DE_FENETRE, equipement) ? MOTS_DE_FENETRE[equipement] : null;
    if (douzeMois) return (mot || 'Matériel') + ' : 12 derniers mois.';
    return mot ? mot + ' : tout l\u2019historique.' : 'Tout l\u2019historique.';
  }

  // ══ « UN SEUL CHIFFRE DE FORCE » (MOTEUR §9.51 bis, I180) — LE FORMATEUR UNIQUE DU CHIFFRE DE FORCE ═══════════
  //
  // La fiche (« Force estimée »), la tête de la courbe, la bulle d'un point, l'aria-label, « Pic ancien » et la carte de Progression
  // écrivaient le même chiffre par huit chemins (dixième ici, entier là, avec ou sans « ≈ », « max » ou « force »). Un seul : il lit la
  // `force` de `recordsDeLExercice` (ou un point de courbe, de même forme : `valeur`, `mode`, `charge`, `reps`, `date` ou `debut`) et rend
  //   · `mode` : `projection` (« ≈ 93 kg », au kg), `plancher` (« au moins 150 kg », AU DIXIÈME — 152,5 ne devient jamais 153),
  //              `mesure` (« Max mesuré », sans ≈ : une mesure, pas une estimation) ;
  //   · `mot`, `devant`, `nombre` (le nombre tel qu'AFFICHÉ, pour comparer), `chiffre` (« 93 kg »), `valeur` (avec son ≈), `texteCourt`
  //     (« au moins 152,5 kg » : bulle, aria, « Pic ancien », Progression) ;
  //   · `sous` (« d'après 73,5 kg × 8 »), `quand` (« le 1er oct. » : date absolue, l'année hors de celle de `aujourdhui`), `dit`.
  // Les mots ne s'écrivent QU'ICI (`MOTS_DE_FORCE`) : la garde (NOTIONS) refuse un « Force estimée » ou un « au moins » recopiés ailleurs.
  var MOTS_DE_FORCE = Object.freeze({ force: 'Force estimée', mesure: 'Max mesuré', parSeance: 'Force estimée par séance', devant: 'au moins',
                                  ordinaire: 'ce que je fais d\u2019ordinaire', meilleur: 'Mon meilleur jour' });
  function libelleDeForce(f, aujourdhui) {
    if (!f || f.valeur === null || f.valeur === undefined || f.valeur === '' || !isFinite(Number(f.valeur))) return null;
    var mode = f.mesure === true || f.mode === 'mesure' ? 'mesure' : f.mode === 'plancher' ? 'plancher' : 'projection';
    var nombre = arrondi(Number(f.valeur), mode === 'projection' ? 0 : 1);
    var chiffre = kgTexte(nombre, 1);
    var devant = mode === 'plancher' ? MOTS_DE_FORCE.devant : null;
    var serie = chargeOuNul(f.charge) !== null && f.reps !== null && f.reps !== undefined && f.reps !== '' ? chargeFois(f.charge, f.reps) : '';
    var sous = mode === 'mesure' ? 'à ta semaine de mesure' + (serie ? ', ' + serie : '') : (serie ? 'd\u2019après ' + serie : '');
    var quand = '', iso = f.date || f.debut, d = iso ? new Date(iso) : null;
    if (d && !isNaN(d.getTime())) {
      var P = racine.THPeriode, jour = P ? P.jourISO(d) : null;
      quand = jour ? plageDeJours(jour, jour, aujourdhui) : '';
    }
    var dit = mode === 'mesure' ? MOTS_DE_FORCE.mesure + ' ' + chiffre + ', à ta semaine de mesure'
      : mode === 'plancher' ? devant + ' ' + chiffre : MOTS_DE_FORCE.force.toLowerCase() + ' ' + chiffre;
    return { mode: mode, mot: mode === 'mesure' ? MOTS_DE_FORCE.mesure : MOTS_DE_FORCE.force, devant: devant, nombre: nombre, chiffre: chiffre,
             valeur: mode === 'projection' ? '\u2248' + INSECABLE + chiffre : chiffre, texteCourt: devant ? devant + ' ' + chiffre : chiffre,
             sous: sous, quand: quand, dit: dit };
  }

  // LES SÉANCES DU PÉRIMÈTRE D'UN RECORD, à une date : celles d'avant elle, et,
  // pour un matériel de salle (§10.2), des 12 mois d'avant `ancre` seulement
  // (`ancre` : la date elle-même par défaut).
  function seancesDuPerimetre(seances, aDate, options, ancre) {
    var t = instantRecord(aDate);
    var plancher = racine.THMoteur.plancherDuMateriel((options || {}).equipement, ancre || aDate);
    return (seances || []).filter(function (h) {
      var x = instantRecord(h && h.debut);
      return x !== null && (t === null || x < t) && (plancher === null || x >= plancher);
    });
  }

  // LES RECORDS D'UN EXERCICE À UNE DATE (MOTEUR §9.23, ECRAN §7 bis.15) : le
  // même périmètre que la médaille. `seances` : `[{ debut, series }]` de cet
  // exercice. Rend `{ table, lourde, unRM }` — la table cumulée, la charge la
  // plus lourde (`recordDeLaTable`) et la force estimée — le meilleur 1RM
  // d'Epley, `{ valeur, charge, reps, date }`, ou `null` ; une progression, pas
  // un record (120, D1) ; `douzeMois` : vrai pour un matériel de
  // salle — l'affichage le DIT (« sur 12 mois », §9.23 H1) : un vieux record
  // sorti de la fenêtre n'est jamais présenté comme un recul.
  // 19/12/2026 (Q49 C, décision d'Aurélien du 16/12, maquette validée) — « CE QUE TU FAIS D'ORDINAIRE » : la force estimée du milieu de tes
  // `SEANCES_DE_L_ORDINAIRE` dernières séances (la meilleure projection de chacune, la valeur du milieu). Un max pris sur un seul bon jour
  // gonfle la force (le bruit d'une mesure s'ajoute au maximum, M09) ; le meilleur jour reste `force`, dit en petit dessous. Seulement une
  // PROJECTION (3 à 10 reps) : un plancher (1 ou 2 reps) et un max mesuré se disent tels quels ; moins de 3 séances, ou un écart sous
  // `ECART_DE_L_ORDINAIRE_KG`, rien : le chiffre d'avant. L'AFFICHAGE seul le lit : le coach lit `unRM` (le meilleur point), les records et
  // les médailles aussi. UNE fonction.
  var SEANCES_DE_L_ORDINAIRE = 3;
  var ECART_DE_L_ORDINAIRE_KG = 1;
  function forceOrdinaire(series, force, o) {
    if (!force || force.mode !== 'projection' || (o && o.corps)) return null;
    var parSeance = {};
    (series || []).forEach(function (x) {
      if (x._allegee) return;   // 25/12/2026 — une séance de décharge n'est pas « ce que tu fais d'ordinaire » (`allegee`, posée par l'app sur la séance)
      var q = eligibilite1RM(x, o && o.exo);
      if (q.mode !== 'projection') return;
      var cle = String(x._debut);
      if (!parSeance[cle] || q.valeur > parSeance[cle].valeur) parSeance[cle] = { valeur: q.valeur, charge: q.charge, reps: q.reps, date: x._debut };
    });
    var liste = Object.keys(parSeance).map(function (k) { return parSeance[k]; });
    liste.sort(function (a, b) { return plusTot(a.date, b.date) ? -1 : (plusTot(b.date, a.date) ? 1 : 0); });
    var dernieres = liste.slice(-SEANCES_DE_L_ORDINAIRE);
    if (dernieres.length < SEANCES_DE_L_ORDINAIRE) return null;
    var rangees = dernieres.slice().sort(function (a, b) { return a.valeur - b.valeur; });
    var milieu = rangees[Math.floor(rangees.length / 2)];
    if (!(force.valeur - milieu.valeur >= ECART_DE_L_ORDINAIRE_KG)) return null;
    return { valeur: milieu.valeur, charge: milieu.charge, reps: milieu.reps, date: milieu.date, mode: 'projection', ordinaire: true,
             seances: dernieres.length };
  }

  function recordsDeLExercice(seances, aDate, options, ancre) {
    var o = options || {};
    var series = [];
    seancesDuPerimetre(seances, aDate, o, ancre).forEach(function (h) {
      (h.series || []).forEach(function (x) { if (!estAutreMachine(x)) series.push(Object.assign({}, x, { _debut: h.debut, _allegee: h.allegee === true })); });
    });
    var table = tableCumulee(series, function (x) { return x._debut; }, { corps: o.corps });
    // §9.51 — UNE éligibilité (`eligibilite1RM`), DEUX champs : `unRM` (la meilleure PROJECTION de 3 à 10 reps, ou le max mesuré
    // actif) est ce que lit le COACH (semaine de mesure, chauffes, paris) — il ne change pas ; `force` (le plus grand de `unRM` et de
    // la plus lourde charge à 1 ou 2 reps) est ce que lit l'AFFICHAGE (fiche, courbe). `force` = `unRM` dès que le plancher ne le
    // dépasse pas : à l'égalité, le libellé d'avant est tenu.
    var unRM = null, plancher = null;
    series.forEach(function (x) {
      if (o.corps) return;
      var q = eligibilite1RM(x, o.exo);
      if (q.mode === 'projection') {
        if (!unRM || q.valeur > unRM.valeur + EPS_RECORD ||
            (Math.abs(q.valeur - unRM.valeur) <= EPS_RECORD && plusTot(x._debut, unRM.date))) {
          unRM = { valeur: q.valeur, charge: q.charge, reps: q.reps, date: x._debut };
        }
      } else if (q.mode === 'plancher') {
        if (!plancher || q.valeur > plancher.valeur + EPS_RECORD ||
            (Math.abs(q.valeur - plancher.valeur) <= EPS_RECORD && plusTot(x._debut, plancher.date))) {
          plancher = { valeur: q.valeur, charge: q.charge, reps: q.reps, date: x._debut };
        }
      }
    });
    var force = null;
    if (unRM && (!plancher || plancher.valeur <= unRM.valeur + EPS_RECORD)) {
      force = { valeur: unRM.valeur, charge: unRM.charge, reps: unRM.reps, date: unRM.date, mode: 'projection' };
    } else if (plancher) {
      force = { valeur: plancher.valeur, charge: plancher.charge, reps: plancher.reps, date: plancher.date, mode: 'plancher' };
    }
    // 193-4 (MOTEUR §9.32) — LE MAX MESURÉ PAR UNE SEMAINE DE TEST prime sur l'estimation pendant 90 jours : `o.mesures`
    // (`[{ valeur, date, charge, reps }]`, ce que le profil a rangé), jamais une ligne du journal des records.
    if (Array.isArray(o.mesures) && o.mesures.length && !o.corps && exerciceAUnMax(o.exo)) {
      var mv = racine.THMoteur.testMesureValable(o.mesures, aDate);
      if (mv) {
        unRM = { valeur: Number(mv.valeur), charge: Number(mv.charge), reps: Number(mv.reps), date: mv.date, mesure: true };
        force = { valeur: unRM.valeur, charge: unRM.charge, reps: unRM.reps, date: unRM.date, mode: 'mesure' };
      }
    }
    return { table: table, lourde: recordDeLaTable(table), unRM: unRM, force: force, ordinaire: forceOrdinaire(series, force, o),
             douzeMois: racine.THMoteur.plancherDuMateriel(o.equipement, aDate) !== null };
  }

  // LE TABLEAU DES RECORDS : la charge pour au moins 1, 3, 5, 8 et 10 reps, à
  // chacune des `dates` (aujourd'hui, il y a 6 mois, il y a 1 an).
  // `[{ reps, valeurs: [{ charge, date } | null, …] }]`.
  //
  // ⚠️ LA FENÊTRE D'UN MATÉRIEL DE SALLE EST CELLE D'AUJOURD'HUI, pour toutes
  // les colonnes (§9.23 H1, #371) : « sur 12 mois » veut dire les 12 derniers
  // mois. Ancrée sur chaque date, la colonne « il y a 1 an » montrait un vieux
  // 150 kg à côté d'un record de 120 — un recul, ce que H1 interdit. Ancrée sur
  // aujourd'hui, une colonne passée est un sous-ensemble : elle ne dépasse
  // jamais le record d'aujourd'hui.
  var REPS_DU_TABLEAU = [1, 3, 5, 8, 10];
  // LA MÉDAILLE LIT LA MÊME TABLE, À TOUTES LES LIGNES : « N reps ou plus », N de 1 à `PLAFOND_REPS_MEDAILLE` (les reps au-delà comptent 20).
  // Les lignes 1, 3, 5, 8, 10 ne sont plus que l'AFFICHAGE du tableau ; aucune règle de médaille ne les lit. Le tableau garde sa fenêtre
  // de 12 mois (matériel de salle) ; la médaille compare à TOUTE LA VIE (23/12/2026).
  var PLAFOND_REPS_MEDAILLE = 20;
  function tableauDesRecords(seances, dates, options) {
    var ancre = (dates || [])[0];
    var tables = (dates || []).map(function (d) { return recordsDeLExercice(seances, d, options, ancre).table; });
    return REPS_DU_TABLEAU.map(function (n) {
      return { reps: n, valeurs: tables.map(function (t) {
        var l = auMoinsDe(t, n);
        return l ? { charge: l.charge, date: l.date } : null;
      }) };
    });
  }

  // LES RECORDS BATTUS PAR UNE SÉRIE (MOTEUR §9.23).
  //
  //   `historique` : les séances `{ debut, series }` — toutes, la séance en
  //                  cours exclue (elle n'est comparée qu'à ses séries d'AVANT
  //                  `indice`) ; seules les antérieures comptent ;
  //   `seance`     : la séance de la série, `{ debut, series }` ;
  //   `indice`     : la position de la série dans `seance.series` ;
  //   `options`    : `optionsDeRecord(exo)` — `corps` (au poids du corps, lesté ou non : une charge vide vaut 0), `equipement` (le cap
  //                  rond à la barre), `exo` — et `poids`, le poids du corps de la séance (seulement pour un lest ou une aide).
  //
  // ══ UNE SEULE MÉDAILLE, POUR LES VRAIS RECORDS DE TOUJOURS (23/12/2026, décision d'Aurélien) ══════════════════════
  //
  // Rend `{ records, mieux, types }`. `records` : LA MÉDAILLE (le journal, les comptes, le jeu). `mieux` : un progrès vrai qui n'est pas un record
  // de toujours, une simple phrase, jamais comptée ni journalisée. La règle se lit selon L'EXERCICE (ce qui s'y mesure), jamais selon le but
  // de la personne : la même série est un record pour tout le monde, et changer de but ne change pas le passé.
  //   · charge et reps : jamais autant de reps à ce poids ou plus lourd (`charge_a_reps`, `reps_a_charge`), ET au moins un TYPE de record
  //     (`typesDeCharge`) : la charge la plus lourde, plus de reps à cette charge-là, la force estimée, la meilleure série. Sinon : `mieux` ;
  //   · au poids du corps : plus de reps ; une tenue : plus de secondes ; la distance, l'allure, les étages ; la première fois sur une marche ;
  //   · la durée d'un exercice qui a une distance (course, randonnée) et le D+ : `mieux` (du temps passé et un terrain, pas une capacité).
  // Rien à la première séance d'un exercice, ni pour une série notée par nom.
  // Chaque record porte `valeur`, l'ancien record `ancien` et sa date `ancien_le` (le début de sa séance).
  // `types` : LES TYPES NOMMÉS de la médaille (`TYPES_DE_RECORD`), sans hiérarchie : le lourd et les séries longues en gagnent autant. Ils se
  // CALCULENT, ils ne s'écrivent pas au journal ; un type porte sa série (`charge`, `reps`), sa `valeur`, son `ancien`.
  // ══ 153 — LES SPORTS DE DISTANCE : UNE LISTE, ICI (registre NOTIONS) ═════════════════════════════════════════
  //
  // Pour chaque sport : ses exercices du catalogue (slugs), et — s'il a une ALLURE — l'unité du record
  // (`records.unite`), la distance de l'unité (« /km », « /100 m », « /500 m ») et les paliers « pour au moins N »
  // (mètres). Course et tapis ne font qu'un sport (le tapis est de la course). Le vélo (dehors et d'appartement), la
  // marche et la randonnée n'ont PAS d'allure (le dénivelé, le vent, la pause : une allure y serait fausse) ; la
  // randonnée garde son cap de 20 km (jeu). Ajouter un exercice à un sport, c'est ajouter son slug ICI, nulle part ailleurs.
  // ⚠️ L'ALLURE SE COMPTE EN SECONDES PAR UNITÉ : PLUS BAS = MIEUX. Tout lecteur qui trie ou compare la `valeur` d'un
  // record `allure` le sait ; `recordsBattus` est le seul à la comparer.
  var SPORTS = {
    course: { slugs: ['course_a_pieds', 'tapis_roulant'], unite: 's_km', metres: 1000,
              paliers: [1000, 5000, 10000, 21097, 42195] },
    nage: { slugs: ['natation'], unite: 's_100m', metres: 100, paliers: [400, 1000, 1500] },
    rameur: { slugs: ['rameur'], unite: 's_500m', metres: 500, paliers: [500, 2000, 5000] },
    velo: { slugs: ['cyclisme'] }
  };
  var LIBELLE_PALIER_COURSE = { 1000: '1 km', 5000: '5 km', 10000: '10 km', 21097: 'un semi', 42195: 'un marathon' };
  function sportDe(slug) {
    var trouve = null;
    Object.keys(SPORTS).forEach(function (k) { if (SPORTS[k].slugs.indexOf(slug) >= 0) trouve = k; });
    return trouve;
  }
  // La plus grande distance d'une série de travail, par sport de distance (course, nage, velo) — le jeu (153, D).
  function distancesMaxParSport(series) {
    var out = {};
    (series || []).forEach(function (x) {
      if (!x || !estTravail(x)) return;
      var sp = sportDe(x.exercise_slug), m = valeurNumerique(x, 'distance_m');
      if (sp === null || m === null || m <= 0) return;
      if (out[sp] === undefined || m > out[sp]) out[sp] = m;
    });
    return out;
  }
  // L'ALLURE D'UNE SÉRIE : `{ allure, palier, unite }` (secondes par unité du sport, le plus grand palier ≤ sa distance),
  // ou `null` : pas un sport à allure, pas de distance ou de durée, ou sous le premier palier.
  function allureDeSerie(serie) {
    var sp = serie ? sportDe(serie.exercise_slug) : null;
    var def = sp ? SPORTS[sp] : null;
    if (!def || !def.unite) return null;
    var d = valeurNumerique(serie, 'duree_s'), m = valeurNumerique(serie, 'distance_m');
    if (d === null || m === null || d <= 0 || m <= 0) return null;
    var palier = null;
    def.paliers.forEach(function (p) { if (p <= m + EPS_RECORD && (palier === null || p > palier)) palier = p; });
    if (palier === null) return null;
    return { allure: d / m * def.metres, palier: palier, unite: def.unite };
  }
  var UNITES_D_ALLURE = { s_km: '/km', s_100m: '/100\u00a0m', s_500m: '/500\u00a0m' };
  function arrondi2(v) { return Math.round(v * 100) / 100; }

  function notee(s) { return !!s && s.elastique !== null && s.elastique !== undefined; }
  function aucunRecord() { return { records: [], mieux: [], types: [] }; }
  // LES TYPES DE RECORD, ET LEUR NOM À L'ÉCRAN (23/12/2026, « plusieurs types possibles, pas seulement la force ») : l'ordre est celui où ils se
  // disent, jamais un rang. `poids` et `repsPoids` n'existent que pour un journal lu sans les séries (le fil d'un ami) : la ligne ne dit pas pourquoi.
  var TYPES_DE_RECORD = {
    lourde: 'Charge la plus lourde', aide: 'Moins d’aide', reps: 'Plus de reps', corps: 'Reps au poids du corps', force: 'Force estimée',
    serie: 'Meilleure série', poids: 'Nouveau poids', repsPoids: 'Plus de reps à ce poids', marche: 'Première fois', temps: 'Temps', distance: 'Distance', allure: 'Allure',
    etages: 'Étages', denivele: 'Dénivelé'
  };
  // UN SURNOM ET UNE PHRASE PAR TYPE (24/12/2026, accord d'Aurélien) : LA table, lue par le bloc « Tes médailles » de Progression ; le film de l'année et
  // les titres à porter liront la même. `quoi` finit « Surtout … : 62 fois. ». Sans masculin ni féminin. Pas d'entrée pour `poids` ni `repsPoids` (journal d'un ami), ni `denivele` (une phrase, jamais une médaille).
  var DITS_DES_TYPES = {
    lourde: { quoi: 'ta charge la plus lourde', titre: 'Mode bourrin', phrase: 'Les poids te voient arriver et soupirent.' },
    aide: { quoi: 'avec moins d’aide', titre: 'Sans filet', phrase: 'Le filet s’ennuie.' },
    reps: { quoi: 'des reps en plus', titre: 'Gratte-rep', phrase: 'Toujours une petite dernière.' },
    corps: { quoi: 'au poids du corps', titre: 'Apesanteur', phrase: 'Aucun disque n’a été dérangé.' },
    force: { quoi: 'ta force estimée', titre: 'Force tranquille', phrase: 'Ta force est estimée. Toi aussi.' },
    serie: { quoi: 'ta meilleure série', titre: 'Fan de séries', phrase: 'Une bonne série, et tu lances déjà la suivante.' },
    marche: { quoi: 'des premières fois', titre: 'Acrobate', phrase: 'La gravité a déposé plainte.' },
    temps: { quoi: 'en temps', titre: 'Batterie pleine', phrase: 'Même le chrono fatigue avant toi.' },
    distance: { quoi: 'en distance', titre: 'Croque-bornes', phrase: 'Les bornes ont perdu le compte.' },
    allure: { quoi: 'en allure', titre: 'Courant d’air', phrase: 'Quelqu’un vient de passer, non\u00a0?' },
    etages: { quoi: 'en étages', titre: 'Grimpe-étages', phrase: 'Sixième sans ascenseur, vue dégagée.' }
  };
  // LE TYPE QUI DOMINE une répartition (`faits.repartitionDesMedailles`), ou `null` : trop peu de médailles, ou un second type trop près. Les deux
  // seuils sont des conventions [K]. Il décrit les médailles, jamais un point fort ou faible.
  var MEDAILLES_POUR_UNE_PHRASE = 10, AVANCE_DU_TYPE = 1.1;
  function typeQuiDomine(repartition) {
    var r = repartition || {}, t = r.types || [], premier = t[0];
    if (!premier || !(r.total >= MEDAILLES_POUR_UNE_PHRASE) || !DITS_DES_TYPES[premier.cle]) return null;
    if (t[1] && premier.n < t[1].n * AVANCE_DU_TYPE) return null;
    var d = DITS_DES_TYPES[premier.cle];
    return { cle: premier.cle, fait: 'Surtout ' + d.quoi + '\u00a0: ' + premier.n + ' fois.', dit: d.titre + '. ' + d.phrase };
  }
  var TYPE_DE_LA_LIGNE = { marche: 'marche', duree_s: 'temps', distance_m: 'distance', allure: 'allure', etages: 'etages', denivele_m: 'denivele' };
  // Une charge portée sans rivale à ce poids ou plus lourd : la plus lourde jamais portée. `ancien` absent (le fil d'un ami ne le rend pas) : on ne sait pas.
  function plusLourdePortee(l) { return (l.type === 'duree_s' || l.type === 'distance_m') && Number(l.charge) > 0 && l.ancien === null; }
  function typeDeLaLigne(l) { return plusLourdePortee(l) ? 'lourde' : TYPE_DE_LA_LIGNE[l.type]; }
  // Les types que des lignes de record disent d'elles-mêmes (le journal, une durée, une distance) : `[{ cle }]`.
  function typesDesLignes(lignes) {
    var vus = {};
    (lignes || []).forEach(function (l) {
      if (l.type === 'charge_max' || l.type === 'cap') vus.lourde = true;
      else if (l.type === 'reps_a_charge') vus[Number(l.charge) === 0 ? 'corps' : 'repsPoids'] = true;
      else if (l.type === 'charge_a_reps') vus[Number(l.valeur) > 0 ? 'poids' : 'aide'] = true;
      else if (TYPE_DE_LA_LIGNE[l.type]) vus[typeDeLaLigne(l)] = true;
    });
    if (vus.lourde) delete vus.poids;
    return typesRanges(vus);
  }
  function typesRanges(parCle) {
    return Object.keys(TYPES_DE_RECORD).filter(function (k) { return parCle[k]; }).map(function (k) { return parCle[k] === true ? { cle: k } : parCle[k]; });
  }
  // « Force estimée · Meilleure série » : le nom lu à côté de la médaille, partout.
  function nomsDesTypes(types) {
    return (types || []).map(function (t) { return TYPES_DE_RECORD[t.cle]; }).filter(Boolean).join(' · ');
  }
  // CE QUE VAUT UNE SÉRIE, POUR COMPARER UN EXERCICE À LUI-MÊME : la charge portée et ses reps réunies (`unRMEpley`, reps plafonnées à 20). Jamais
  // affichée : elle ne sert qu'à écarter une série trop facile du type « meilleure série » (`PART_D_UNE_VRAIE_SERIE`).
  // `porte` : la part du corps portée, LA MÊME pour toutes les séries comparées (prendre du poids ne fait gagner aucune médaille).
  function valeurDeSerie(charge, reps, porte) { return racine.THMoteur.unRMEpley(charge + porte, Math.min(reps, PLAFOND_REPS_MEDAILLE)); }
  // Au-delà du plafond, deux séries de reps différentes se valent : cette valeur ne les départage plus.
  function repsQuiComptent(reps) { return reps <= PLAFOND_REPS_MEDAILLE; }
  // Cette part : 0 sans lest ni aide ; `null` quand on ne la connaît pas (aucune pesée, pas de `coef_pdc`) — l'arbitre se tait.
  function porteDuCorps(exo, poidsKg) {
    if (natureDeCharge(exo) === null) return 0;
    return corpsCompte(exo) && Number(poidsKg) > 0 ? Number(exo.coef_pdc) * Number(poidsKg) : null;
  }
  // Une série légère et très longue bat vite « poids × reps » : elle ne compte que si elle vaut au moins 80 % de la meilleure (une convention [K] :
  // aucune étude ne teste ce seuil ; à charge très légère, la prise de muscle est moindre).
  var PART_D_UNE_VRAIE_SERIE = 0.8;
  function vautUneVraieSerie(valeur, meilleure) { return valeur >= PART_D_UNE_VRAIE_SERIE * meilleure - EPS_RECORD; }
  // LES VRAIES SÉRIES D'UN EXERCICE, POUR COMPARER DEUX PÉRIODES (24/12/2026, specs/deltas/2026-12-24-le-progres-lit-les-vraies-series.md) : la même
  // règle que les médailles. Une série de montée (100 kg × 6 avant 200 kg) est rangée en travail mais ne dit rien de ce que la personne savait faire à
  // 6 reps. `series` : `[{ charge, reps }]` d'UN exercice et d'UNE période. Avec un lest ou une aide, le corps manque ici : rien n'est écarté.
  function vraiesSeries(exo, series) {
    if (natureDeCharge(exo) !== null) return series;
    var valeurs = series.map(function (s) { return valeurDeSerie(s.charge, s.reps, 0); });
    var meilleure = valeurs.reduce(function (a, b) { return Math.max(a, b); }, 0);
    return series.filter(function (s, i) { return vautUneVraieSerie(valeurs[i], meilleure); });
  }
  // LES TYPES D'UNE SÉRIE CHARGE × REPS qui n'avait jamais été faite. `s` : la série ; `c`, `r` : sa charge et ses reps ; `faites` : les séries
  // d'avant (`{ charge, reps, date, force }`), toute la vie ; `lourde` : la plus lourde d'avant (`{ v, date }`).
  function typesDeCharge(s, c, r, faites, lourde, o) {
    var vus = {};
    var type = function (cle, valeur, ancien) {
      vus[cle] = { cle: cle, charge: c, reps: r, valeur: valeur, ancien: ancien.v, ancien_le: ancien.date };
      return vus[cle];
    };
    var plusGrande = function (valeur) {
      return plusGrand(faites.map(function (f) { return { v: valeur(f), date: f.date, f: f }; }));
    };
    var repsDAvant = function () {
      return plusGrand(faites.filter(function (f) { return f.charge >= c - EPS_RECORD; }).map(function (f) { return { v: f.reps, date: f.date }; }));
    };
    if (c > lourde.v + EPS_RECORD) type(c > 0 ? 'lourde' : 'aide', c, lourde);
    else if (c === 0) type('corps', r, repsDAvant());
    else if (c >= lourde.v - EPS_RECORD) type('reps', r, repsDAvant());
    // La force estimée : 3 à 10 reps (`eligibilite1RM`), au-dessus de toute estimation ET de toute charge faite à 1 ou 2 reps, toute la vie. Une
    // telle série doit exister à une séance d'avant : sinon il n'y a rien à battre. Au kilo affiché : « ≈ 117 kg, avant ≈ 117 kg » n'est pas un record. Ni le max d'un test, ni la force « d'ordinaire ».
    var q = eligibilite1RM(s, o.exo);
    if (q.mode === 'projection' && faites.some(function (f) { return f.force.mode === 'projection'; })) {
      var forceAvant = plusGrande(function (f) { return f.force.mode ? f.force.valeur : null; });
      if (Math.round(q.valeur) > Math.round(forceAvant.v)) type('force', q.valeur, forceAvant);
    }
    // La meilleure série : poids × reps (reps comptées jusqu'à 20), le corps porté compris pour un lest. Pas avec une aide.
    var porte = porteDuCorps(o.exo, o.poids);
    if (c > 0 && porte !== null) {
      var total = function (charge, reps) { return (charge + porte) * Math.min(reps, PLAFOND_REPS_MEDAILLE); };
      var totalAvant = plusGrande(function (f) { return total(f.charge, f.reps); });
      var valeurAvant = plusGrande(function (f) { return valeurDeSerie(f.charge, f.reps, porte); });
      if (total(c, r) > totalAvant.v + EPS_RECORD && vautUneVraieSerie(valeurDeSerie(c, r, porte), valeurAvant.v)) {
        var t = type('serie', total(c, r), totalAvant);
        t.corps = porte > 0;
        t.ancien_charge = totalAvant.f.charge;
        t.ancien_reps = totalAvant.f.reps;
      }
    }
    return typesRanges(vus);
  }
  // Une durée est-elle ce que l'exercice mesure ? Non quand il a une distance : elle dit alors le temps passé.
  function aUneDistance(exo) { return !!exo && (exo.mesure === 'distance_temps' || exo.mesure === 'charge_distance'); }
  function recordsBattus(historique, seance, indice, options) {
    var o = options || {};
    var se = seance || {};
    var series = se.series || [];
    var s = series[indice];
    if (!s || !estTravail(s) || estAutreMachine(s) || o.sansRecord === true) return aucunRecord();
    // 132 (MOTEUR §10 ter, I51) — UNE SÉRIE NOTÉE PAR NOM NE FAIT AUCUN RECORD (ni médaille, ni ligne du journal) :
    // un record est immuable, et l'ordre d'une liste d'élastiques peut changer. Elle ne sert pas non plus de base à
    // battre (ci-dessous, `siennes`). Le meilleur d'un tel exercice se lit à l'affichage (`THProfil.meilleurElastique`).
    if (notee(s)) return aucunRecord();
    var slug = s.exercise_slug;
    var t0 = instantRecord(se.debut);
    if (t0 === null) return aucunRecord();
    var corps = !!o.corps;
    var siennes = function (liste) {
      return (liste || []).filter(function (x) { return x && x.exercise_slug === slug && estTravail(x) && !notee(x) && !estAutreMachine(x); });
    };
    // Les séances antérieures qui ont fait cet exercice, toute la vie.
    // 232 — CE QUI NE DÉPEND QUE DES SÉANCES D'AVANT SE LIT UNE FOIS PAR SÉANCE ET PAR EXERCICE : les séries d'une même séance
    // se comparent aux mêmes séances passées. `o.partage` est un objet que l'appelant crée pour UNE séance (faits.js,
    // `recordsCalcules`) et jette ensuite ; sans lui, tout se calcule comme avant.
    var partage = o.partage || null;
    var base = partage && partage[slug] && partage[slug].hist === historique && partage[slug].debut === se.debut ? partage[slug] : null;
    if (!base) {
      var passeesB = (historique || []).filter(function (h) {
        var t = instantRecord(h && h.debut);
        return t !== null && t < t0 && siennes(h.series).length > 0;
      });
      base = { hist: historique, debut: se.debut, passees: passeesB, fait0: null };
      if (partage) partage[slug] = base;
    }
    var passees = base.passees;
    var avant = siennes(series.slice(0, indice));
    var dater = function (seances) {
      var out = [];
      seances.forEach(function (h) { siennes(h.series).forEach(function (x) { out.push({ s: x, date: h.debut }); }); });
      return out;
    };
    var out = [], mieux = [], types = [];

    // ── Les charges : pas de médaille à la première séance de l'exercice — il n'y a rien à battre.
    var r = valeurNumerique(s, 'reps');
    var c = chargeDeRecord(s, corps);
    if (passees.length && r !== null && r > 0 && c !== null) {
      if (base.fait0 === null) {
        base.fait0 = [];
        passees.forEach(function (h) {
          siennes(h.series).forEach(function (x) {
            var rx = valeurNumerique(x, 'reps');
            var cx = chargeDeRecord(x, corps);
            if (rx !== null && rx > 0 && cx !== null) base.fait0.push({ reps: rx, charge: cx, date: h.debut, force: eligibilite1RM(x, o.exo) });
          });
        });
      }
      // SEULEMENT LES SÉANCES D'AVANT, jamais une autre série du jour : 110 × 3 puis 110 × 4 battent toutes deux les 105 kg d'avant, et la
      // médaille dit « Avant : 105 kg ». La gagnante du jour est l'affaire de `recordsDeLaGagnante`.
      var faites = base.fait0;
      // LE FAIT D'ABORD : jamais autant de reps à ce poids OU PLUS LOURD.
      //   · charge jamais soulevée (aucune série à cette charge exacte) : elle bat la table cumulée à `min(reps, 20)` reps ou plus — la MÊME
      //     fonction que le tableau (`tableCumulee` + `auMoinsDe`) ;
      //   · charge déjà faite : plus de reps que le meilleur d'avant à cette charge ou plus lourde.
      //   · MOD-4 (23/12/2026) : 0 kg n'est « le corps » que si l'exercice s'y fait, ou s'il a déjà été fait à 0 ; la première fois sans
      //     aide sur une machine à assistance est un poids jamais soulevé, comme les autres (−15 kg puis 0).
      var faits = [];
      var memeCharge = faites.some(function (f) { return Math.abs(f.charge - c) <= EPS_RECORD; });
      if (memeCharge || (c === 0 && corps && faites.some(function (f) { return f.charge > 0; }))) {   // sans lest, après du lest : 20 tractions
        var haut = plusGrand(faites.filter(function (f) { return f.charge >= c - EPS_RECORD; })
          .map(function (f) { return { v: f.reps, date: f.date }; }));
        if (r > haut.v) faits.push({ type: 'reps_a_charge', valeur: r, charge: c, ancien: haut.v, ancien_le: haut.date });
      } else if (!(c === 0 && corps) && faites.length) {
        var rr = Math.min(r, PLAFOND_REPS_MEDAILLE);   // pour comparer seulement : la ligne porte les reps faites
        var ligneN = auMoinsDe(tableCumulee(faites.map(function (f) {
          return { charge_kg: f.charge, reps: f.reps, _date: f.date };
        }), function (x) { return x._date; }, { auMoins: rr }), rr);
        if (ligneN === null || c > ligneN.charge + EPS_RECORD) {
          faits.push({ type: 'charge_a_reps', valeur: c, reps: r, ancien: ligneN ? ligneN.charge : null, ancien_le: ligneN ? ligneN.date : null });
        }
      }
      if (faits.length) {
        var lourde = plusGrand(faites.map(function (f) { return { v: f.charge, date: f.date }; }));
        // La charge la plus lourde — une charge qu'on soulève : ni le corps, ni une aide. À la barre, un multiple de 10 kg est un cap rond.
        if (c > 0 && c > lourde.v + EPS_RECORD) {
          faits.push({ type: 'charge_max', valeur: c, ancien: lourde.v, ancien_le: lourde.date });
          if (o.equipement === 'barre' && Math.abs(c / CAP_ROND - Math.round(c / CAP_ROND)) <= EPS_RECORD) {
            faits.push({ type: 'cap', valeur: c });
          }
        }
        types = typesDeCharge(s, c, r, faites, lourde, o);
        if (types.length) out = faits; else mieux = faits;
      }
      // 120 (D1, audit du 16/10/2026) — LA FORCE ESTIMÉE NE S'ÉCRIT PAS AU JOURNAL : elle donne son nom à la médaille (un type), jamais une ligne.
    }

    // ── La durée, la distance, le D+ et les étages : toute la vie (153 : le D+ et les étages, la même règle).
    if (passees.length) {
      // 268 (D) — UNE CHARGE PORTÉE (charge × distance, charge × durée : `estUnePortee(mesureDesColonnes(s))`) ne se bat qu'« À CHARGE ÉGALE
      // OU PLUS » : 80 m à 20 kg ne bat pas 60 m à 64 kg. Les séries d'avant qui comptent sont celles de la MÊME charge ou plus lourdes ;
      // le record porte sa charge (`records.charge`) et celle de l'ancien (`ancien_charge`, pour dire « Avant : 40 m à 64 kg »). Une série
      // sans charge garde la règle d'avant, octet pour octet.
      var chargeP = estUnePortee(mesureDesColonnes(s)) ? valeurNumerique(s, 'charge_kg') : null;
      ['duree_s', 'distance_m', 'denivele_m', 'etages'].forEach(function (champ) {
        var v = valeurNumerique(s, champ);
        if (v === null || v <= 0) return;
        var portee = chargeP !== null && chargeP > 0 && (champ === 'duree_s' || champ === 'distance_m');
        var avantLui = plusGrand(dater(passees).map(function (x) {
          var vx = valeurNumerique(x.s, champ);
          var cx = portee ? valeurNumerique(x.s, 'charge_kg') : null;
          var compte = vx !== null && vx > 0 && (!portee || (cx !== null && cx >= chargeP - EPS_RECORD));
          return { v: compte ? vx : null, date: x.date, c: cx };
        }));
        // Rien à battre (jamais noté avant) : pas de record. Sauf une charge portée plus lourde que toutes : c'est la charge la plus lourde.
        if (avantLui === null ? portee : v > avantLui.v + EPS_RECORD) {
          var rec = { type: champ, valeur: v, ancien: avantLui ? avantLui.v : null, ancien_le: avantLui ? avantLui.date : null };
          if (portee) { rec.charge = chargeP; rec.ancien_charge = avantLui ? avantLui.c : null; }
          (champ === 'denivele_m' || (champ === 'duree_s' && aUneDistance(o.exo)) ? mieux : out).push(rec);
        }
      });
      // 153 (A) — L'ALLURE POUR AU MOINS N : la série entière (durée ÷ distance), au plus grand palier atteint par sa
      // distance. Un record si AUCUNE série passée du même exercice d'au moins ce palier n'a une allure ≤ (plus vite ou
      // égale) ; sans série passée d'au moins ce palier, rien à battre. Toute la vie. PLUS BAS = MIEUX.
      var al = allureDeSerie(s);
      if (al) {
        var rivale = null;
        dater(passees).forEach(function (x) {
          var ax = allureDeSerie(x.s);
          if (!ax || ax.palier < al.palier) return;
          if (rivale === null || ax.allure < rivale.v - EPS_RECORD ||
              (Math.abs(ax.allure - rivale.v) <= EPS_RECORD && plusTot(x.date, rivale.date))) rivale = { v: ax.allure, date: x.date };
        });
        if (rivale !== null && al.allure < rivale.v - EPS_RECORD) {
          out.push({ type: 'allure', valeur: arrondi2(al.allure), unite: al.unite, palier_m: al.palier,
                     ancien: arrondi2(rivale.v), ancien_le: rivale.date, slug: slug });
        }
      }
    }
    // 153 (B) — LA PREMIÈRE FOIS SUR UNE MARCHE. Jamais à la toute première séance de la personne dans l'app (on ne sait
    // rien d'avant), et une seule fois par exercice (la première série de travail). Une HABILETÉ faite pour la première
    // fois, toute échelle, même sans marche d'avant ; une marche plus HAUTE que toute marche déjà faite sur son échelle
    // (au moins une déjà faite). L'échelle se lit par `echelleDe` : jamais `echelle_rang` en direct ailleurs.
    var mq = o.marche;
    // À 0 rep, rien n'est fait : ni aujourd'hui, ni une autre fois (la vraie première fois reste à venir).
    if (mq && mq.index && travailPasse(s) && !avant.some(travailPasse) && !passees.some(function (h) { return siennes(h.series).some(travailPasse); })) {
      var exoM = mq.index[slug];
      var toutes = typeof mq.passees === 'function' ? mq.passees() : (mq.passees || []);
      var anterieures = toutes.filter(function (h) {
        var t = instantRecord(h && h.debut);
        return t !== null && t < t0 && (h.series || []).some(function (x) { return x && estTravail(x); });
      });
      if (exoM && anterieures.length) {
        if (exoM.nature === 'habilete') {
          out.push({ type: 'marche', valeur: echelleDe(exoM) !== null ? exoM.echelle_rang : 1, ancien: null, ancien_le: null,
                     slug: slug, habilete: true });
        } else if (echelleDe(exoM) !== null) {
          var E = echelleDe(exoM), vus = [];
          var noter = function (x, date) {
            if (!x || !travailPasse(x) || notee(x)) return;
            var e2 = mq.index[x.exercise_slug];
            if (e2 && echelleDe(e2) === E) vus.push({ rang: e2.echelle_rang, slug: x.exercise_slug, date: date });
          };
          anterieures.forEach(function (h) { (h.series || []).forEach(function (x) { noter(x, h.debut); }); });
          series.slice(0, indice).forEach(function (x) { noter(x, se.debut); });
          if (vus.length) {
            var R = Math.max.apply(null, vus.map(function (v) { return v.rang; }));
            if (exoM.echelle_rang > R) {
              var premiers = {};
              vus.filter(function (v) { return v.rang === R; }).forEach(function (v) {
                if (!premiers[v.slug] || plusTot(v.date, premiers[v.slug])) premiers[v.slug] = v.date;
              });
              var choix = Object.keys(premiers).sort(function (a, b) {
                return instantRecord(premiers[a]) - instantRecord(premiers[b]) || (a < b ? -1 : a > b ? 1 : 0);
              })[0];
              out.push({ type: 'marche', valeur: exoM.echelle_rang, ancien: R, ancien_le: premiers[choix],
                         slug: slug, ancien_slug: choix });
            }
          }
        }
      }
    }
    // Un temps, une distance, une version : le type porte sa ligne, pour que la phrase la dise même quand une autre série a la médaille.
    out.forEach(function (l) { if (TYPE_DE_LA_LIGNE[l.type]) types.push({ cle: typeDeLaLigne(l), ligne: l }); });
    return { records: out, mieux: mieux, types: types };
  }

  // LA DATE DE LA BASCULE DU JEU : deux lectures du JOURNAL, jamais une règle — les POINTS (une ligne d'avant garde ses 20 XP : l'acquis ne
  // baisse pas) et la phrase d'une ligne d'avant (`phraseDeRecord`, ancien sens des colonnes) ; faits.js s'en sert pour ne pas lire un
  // `volume_seance` écrit après.
  var DATE_BASCULE_DU_JEU = '2026-12-11';
  function avantLaBasculeDuJeu(iso) {
    var t = instantRecord(iso);
    return t === null || t < instantRecord(DATE_BASCULE_DU_JEU);   // sans date : le passé (on ne rattrape rien)
  }

  // LA GAGNANTE, UN ORDRE TOTAL (MOD-3, 23/12/2026) : entre deux séries médaillées du même exercice et de la même séance,
  // la charge, puis les reps, puis — sans charge ni reps à comparer (course, rameur, gainage) — la sorte de record (`SORTES_SANS_CHARGE`) et sa
  // valeur (l'allure : plus bas = mieux), enfin la première faite. L'ordre ne dépend que des deux séries elles-mêmes : quel que soit leur
  // nombre, une seule gagne et il y en a toujours une. (Avant, deux exploits de sortes différentes ne se comparaient pas : trois séries
  // pouvaient se battre en rond et aucune ne portait la médaille.) `x` : `{ records, charge, reps, rang }`. Lu par la séance
  // (`recordsDeLaGagnante`) ET par le journal (`medaillesDuJournal`).
  var SORTES_SANS_CHARGE = ['marche', 'distance_m', 'allure', 'duree_s', 'denivele_m', 'etages'];
  function cleDeMedaille(x) {
    var sorte = SORTES_SANS_CHARGE.length, valeur = 0;
    (x.records || []).forEach(function (r) {
      var k = SORTES_SANS_CHARGE.indexOf(r.type);
      if (k < 0 || k >= sorte) return;
      sorte = k;
      valeur = r.type === 'allure' ? Number(r.valeur) : -Number(r.valeur);
    });
    return [-(x.charge === null ? 0 : x.charge), -(x.reps === null ? 0 : x.reps),
            sorte, valeur, x.rang];
  }
  // `a` porte-t-elle la médaille plutôt que `b` ? Deux clés rendues par `cleDeMedaille`.
  function passeAvant(a, b) {
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
    return false;
  }

  // UNE MÉDAILLE PAR EXERCICE ET PAR SÉANCE : une série dont une AUTRE série du même exercice, dans la même séance, passe avant
  // (`cleDeMedaille`) n'en porte aucune. `mieux` pareil : une phrase au plus, et aucune quand l'exercice a déjà sa médaille.
  // LA MÉDAILLE NOMME TOUS LES TYPES BATTUS CE JOUR-LÀ SUR L'EXERCICE, même par une autre série : 92 kg × 10 (force estimée) puis 88 kg × 12
  // (meilleure série), une médaille, deux noms. Le même type battu deux fois : la meilleure des deux séries.
  function meilleurType(a, b) {
    var va = Number(a.ligne ? a.ligne.valeur : a.valeur), vb = Number(b.ligne ? b.ligne.valeur : b.valeur);
    if (Math.abs(va - vb) <= EPS_RECORD) return a.reps > b.reps;
    return a.cle === 'allure' ? va < vb : va > vb;
  }
  function recordsDeLaGagnante(historique, seance, indice, options) {
    var res = recordsBattus(historique, seance, indice, options);
    if (!res.records.length && !res.mieux.length) return res;
    var series = seance.series, slug = series[indice].exercise_slug;
    var cle = function (records, k) {
      return cleDeMedaille({ records: records, charge: valeurNumerique(series[k], 'charge_kg'), reps: valeurNumerique(series[k], 'reps'), rang: k });
    };
    var medaille = res.records.length > 0, moi = cle(medaille ? res.records : res.mieux, indice);
    var parCle = {};
    var perdu = series.some(function (x, k) {
      if (!x || x.exercise_slug !== slug) return false;
      var autre = k === indice ? res : recordsBattus(historique, seance, k, options);
      autre.types.forEach(function (t) { if (!parCle[t.cle] || meilleurType(t, parCle[t.cle])) parCle[t.cle] = t; });
      if (k === indice) return false;
      if (!medaille && autre.records.length) return true;
      var liste = medaille ? autre.records : autre.mieux;
      return liste.length > 0 && passeAvant(cle(liste, k), moi);
    });
    return perdu ? aucunRecord() : { records: res.records, mieux: medaille ? [] : res.mieux, types: typesRanges(parCle) };
  }
  // CE QUI SE DIT SOUS UNE SÉRIE, PENDANT LA SÉANCE (31/12/2026) : `{ records, types, mieux }`. La médaille est celle de `recordsDeLaGagnante` ; `types`, ce que la série médaillée a battu ELLE-MÊME ;
  // `mieux`, la phrase sans médaille de la meilleure des séries sans record : une fois, même refaite à l'identique, et même quand une autre série a la médaille.
  function recordsDansLaSeance(historique, seance, indice, options) {
    var brut = recordsBattus(historique, seance, indice, options), records = recordsDeLaGagnante(historique, seance, indice, options).records;
    if (brut.records.length) {
      var parCle = {};
      if (records.length) brut.types.forEach(function (t) { parCle[t.cle] = t; });
      return { records: records, types: typesRanges(parCle), mieux: [] };
    }
    if (!brut.mieux.length) return brut;
    var series = seance.series, cle = function (lignes, k) {
      return cleDeMedaille({ records: lignes, charge: valeurNumerique(series[k], 'charge_kg'), reps: valeurNumerique(series[k], 'reps'), rang: k });
    };
    var moi = cle(brut.mieux, indice);
    var perdue = series.some(function (x, k) {
      if (k === indice || !x || x.exercise_slug !== series[indice].exercise_slug) return false;
      var m = recordsBattus(historique, seance, k, options).mieux;
      return m.length > 0 && passeAvant(cle(m, k), moi);
    });
    return perdue ? aucunRecord() : brut;
  }

  // ⚠️ LES MÉDAILLES DU JOURNAL, UNE LECTURE (FAI-2, 23/12/2026) : `lignes` (déjà filtrées par l'appelant) → une entrée par médaille,
  // `{ id, slug, battu_le, lignes }`, dans l'ordre du journal. Depuis la bascule, UNE par exercice et par séance, la gagnante
  // (`cleDeMedaille`) : corriger une séance laisse au journal les lignes de la série qui ne gagne plus — elles sont immuables, elles ne se
  // lisent plus. Avant la bascule, une par série : l'acquis du jeu ne baisse pas. La séance est `session_id`, sinon son début
  // (`battu_le` : le journal d'une autre personne arrive sans elle). Lu par le jeu, `recordsDuJournal` et le fil (`medaillesDuSocial`).
  function medaillesDuJournal(lignes) {
    var parSerie = {}, ordre = [];
    (lignes || []).forEach(function (l) {
      if (!l || !l.set_id) return;
      if (!parSerie[l.set_id]) {
        parSerie[l.set_id] = { id: l.set_id, slug: l.exercise_slug, seance: l.session_id || l.battu_le, battu_le: l.battu_le || null, lignes: [] };
        ordre.push(parSerie[l.set_id]);
      }
      parSerie[l.set_id].lignes.push(l);
    });
    var gagnantes = {};
    ordre.forEach(function (m, rang) {
      if (avantLaBasculeDuJeu(m.battu_le)) { m.gagne = true; return; }
      var de = function (type) { return m.lignes.filter(function (l) { return l.type === type; })[0] || null; };
      var nombre = function (l, champ) { return l ? valeurNumerique(l, champ) : null; };
      var car = de('charge_a_reps'), rac = de('reps_a_charge'), max = de('charge_max');
      m.cle = cleDeMedaille({ records: m.lignes, rang: rang,
        charge: car ? nombre(car, 'valeur') : rac ? nombre(rac, 'charge') : max ? nombre(max, 'valeur') : nombre(m.lignes[0], 'charge'),
        reps: car ? nombre(car, 'reps') : nombre(rac, 'valeur') });
      var ou = m.seance + '|' + m.slug;
      if (gagnantes[ou] && !passeAvant(m.cle, gagnantes[ou].cle)) return;
      if (gagnantes[ou]) gagnantes[ou].gagne = false;
      gagnantes[ou] = m;
      m.gagne = true;
    });
    return ordre.filter(function (m) { return m.gagne; }).map(function (m) {
      return { id: m.id, slug: m.slug, battu_le: m.battu_le, lignes: m.lignes };
    });
  }

  // Les options d'un exercice pour ses records : son matériel (la fenêtre des
  // 12 mois du TABLEAU, le cap rond) et `corps` — au poids du corps, lesté ou non (§9.17) : une charge
  // vide y est le corps, et jamais de 1RM estimé.
  function optionsDeRecord(exo) {
    var e = exo || {};
    return { equipement: e.equipement || null,
             // §9.51 — l'exercice lui-même, pour `eligibilite1RM` (étage 1) : le catalogue seul dit lesté, assisté, au poids du corps.
             exo: exo || null,
             corps: e.mesure === 'reps' || natureDeCharge(e) === 'lest' || e.equipement === 'aucun',
             // 194-1 (MOTEUR §9.31) — une série de mobilité (étirement, mobilité en mouvement) ne fait AUCUN record : une tenue plus longue n'est pas un progrès.
             sansRecord: e.nature === 'mobilite' };
  }

  // LE NOM COURT d'un exercice, celui qui suit « au » (« Premier 150 kg au
  // squat. ») : le nom du catalogue sans sa précision entre parenthèses, en
  // minuscules (« Squat (Barre) » → « squat »).
  function nomCourt(nom) {
    return String(nom || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim().toLowerCase();
  }
  // 256 (D13) — LE NOM PARLÉ d'un exercice dans une phrase du coach : le nom du catalogue sans sa précision entre parenthèses, SA CASSE
  // gardée (« Squat (Barre) » → « Squat », « Développé Couché (Barre) » → « Développé Couché »). `nomCourt` (minuscules) sert derrière « au ».
  function nomParle(nom) {
    var s = String(nom || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
    return s || String(nom || '').trim();
  }

  // LA PHRASE DE LA MÉDAILLE : `[gras, gris]`, ou `null` sans record.
  //   `exercice`   : le nom court qui suit « au » dans le cap rond (« squat ») ;
  //   `aujourdhui` : la date de la séance — la référence des dates, jamais
  //                  l'horloge (§20.2).
  // Le gras nomme tous les records, dans l'ordre du §9.23 ; le gris dit le
  // record d'avant et sa date, celui de la charge (ou des reps), sinon de la
  // durée, sinon de la distance. Un volume ne dit pas d'« Avant » : c'est un
  // agrégat, pas une série que l'on refait. (120, D1 : la force estimée n'est
  // plus un record — elle ne figure plus dans la médaille.)
  function chargeDeLaMedaille(kg) {
    var n = Number(kg);
    if (n === 0) return zeroEnLigne();
    if (n < 0) return kgTexte(-n) + ' d\'aide';
    return kgTexte(n);
  }
  // 119 (F10) — l'accord unique (`repsTexte`).
  function repsDeLaMedaille(n) { return repsTexte(n); }
  // « le 1er sept. », « le 6 août 2025 » ; de 0 à 6 jours de la référence,
  // le jour relatif (§20.2 : « mardi », « aujourd'hui »).
  function dateDeLaMedaille(iso, reference) {
    var d = jourLocal(iso);
    if (d === null) return '';
    var r = jourLocal(reference);
    if (r !== null) {
      var ecart = joursEntre(d, r);
      if (ecart >= 0 && ecart <= JOURS_NOMMES) return quandTexte(iso, reference);
    }
    return 'le ' + jourDit(d, { annee: r !== null ? r.getFullYear() : true });
  }
  // Le palier d'une allure, en mots : « 1 km », « un semi », « 1 000 m » (course et tapis en km, les autres en mètres).
  function libelleDuPalier(r) {
    if (r.unite === 's_km' && LIBELLE_PALIER_COURSE[r.palier_m]) return LIBELLE_PALIER_COURSE[r.palier_m];
    return nombreGroupe(nombreTexte(r.palier_m, 0)) + INSECABLE + 'm';
  }
  // Une phrase par SÉRIE qui porte un type (son premier type ; les autres se lisent dans le nom de la médaille). `null` : la charge la plus lourde,
  // l'aide et le cap gardent la phrase de leur ligne de record.
  function phraseDuType(t, cap) {
    if (t.cle === 'lourde' && !cap) return 'Ta charge la plus lourde : ' + chargeDeLaMedaille(t.charge) + ' \u00d7 ' + nombreTexte(t.reps, 0) + '.';
    if (t.cle === 'reps' && t.charge > 0) {
      var gain = t.valeur - t.ancien;
      return (gain === 1 ? 'Une rep' : nombreTexte(gain, 0) + INSECABLE + 'reps') + ' de plus à ta charge la plus lourde, ' + kgTexte(t.charge) + ' : ' + nombreTexte(t.valeur, 0) + '.';
    }
    if (t.cle === 'force') return 'Ta plus haute force estimée : ≈' + INSECABLE + kgTexte(t.valeur, 0) + ', avec ' + kgTexte(t.charge) + ' \u00d7 ' + nombreTexte(t.reps, 0) + '.';
    if (t.cle === 'serie') {
      return 'Ta meilleure série : ' + kgTexte(t.charge) + ' \u00d7 ' + nombreTexte(t.reps, 0) + (t.reps > PLAFOND_REPS_MEDAILLE ? '' : ', soit ' + kgTexte(t.valeur, 0) + (t.corps ? ', ton corps compris' : '')) + '.';
    }
    return null;
  }
  function avantDuType(t) {
    if (t.cle === 'force') return '≈' + INSECABLE + kgTexte(t.ancien, 0);
    if (t.cle === 'serie') {
      return (t.ancien_charge === 0 ? repsDeLaMedaille(t.ancien_reps) + ' ' + (nomDeLaCharge(0) === null ? 'au ' : '') + zeroEnLigne() : chargeDeLaMedaille(t.ancien_charge) + ' \u00d7 ' + nombreTexte(t.ancien_reps, 0)) +
        (t.ancien_reps > PLAFOND_REPS_MEDAILLE ? '' : ', soit ' + kgTexte(t.ancien, 0));   // au-delà de 20 reps, le produit compté n'est pas poids × reps
    }
    return null;
  }
  //   `types` : les types de la médaille (`recordsBattus(...).types`). Sans eux (une ligne du journal, un `mieux`), les lignes parlent seules.
  function repsDePlus(rac, gain) {
    return (gain === 1 ? 'Une rep de plus à ' : nombreTexte(gain, 0) + INSECABLE + 'reps de plus à ') + chargeDeLaMedaille(rac.charge);
  }
  function phraseDeRecord(records, exercice, aujourdhui, nomDe, types) {
    var liste = records || [];
    if (!liste.length) return null;
    liste = liste.concat((types || []).map(function (t) { return t.ligne; }).filter(function (l) { return l && liste.indexOf(l) < 0; }));
    var de = function (type) { return liste.filter(function (x) { return x.type === type; })[0] || null; };
    var cap = de('cap'), car = de('charge_a_reps'), rac = de('reps_a_charge'), lourde = de('charge_max');
    var vol = de('volume_seance'), duree = de('duree_s'), distance = de('distance_m');
    var allure = de('allure'), marche = de('marche'), deniv = de('denivele_m'), etages = de('etages');
    var nomComplet = function (slug) { return nomDe ? nomDe(slug) : slug; };
    var gras = [];
    // Un type par série ; celle que les lignes décrivent (la médaille) d'abord.
    var ligneC = car || rac, series = [];
    (types || []).forEach(function (t) {
      if (t.charge === undefined || series.some(function (x) { return x.charge === t.charge && x.reps === t.reps; })) return;
      series.push(t);
    });
    var sienne = function (t) { return !!ligneC && t.charge === Number(car ? car.valeur : rac.charge); };
    series.sort(function (a, b) { return (sienne(b) ? 1 : 0) - (sienne(a) ? 1 : 0); });
    var tete = series.length ? series[0] : null, ditParLeType = tete ? phraseDuType(tete, !!cap) : null;
    // Les mots de la règle se disent pour tout record CALCULÉ (la règle se lit sur tout l'historique) ; seule une ligne de journal d'avant la
    // bascule du jeu (elle porte `battu_le`, ses colonnes ont l'ancien sens) garde l'ancienne phrase.
    var neuf = !liste[0].battu_le || !avantLaBasculeDuJeu(liste[0].battu_le);
    // La charge la plus lourde de toujours, dite avec ses reps : « Ta charge la plus lourde : 110 kg × 3. »
    var plusLourde = !!(neuf && car && lourde && Math.abs(car.valeur - lourde.valeur) <= EPS_RECORD);
    if (ditParLeType) gras.push(ditParLeType);
    else if (cap) gras.push('Premier ' + chargeDeLaMedaille(cap.valeur) + ' au ' + exercice + '.');
    else if (plusLourde) gras.push('Ta charge la plus lourde : ' + chargeDeLaMedaille(car.valeur) + ' \u00d7 ' + nombreTexte(car.reps, 0) + '.');
    else if (car) gras.push(neuf ? 'Nouveau poids : ' + chargeDeLaMedaille(car.valeur) + (Number(car.valeur) < 0 ? ', ' + repsDeLaMedaille(car.reps) : ' \u00d7 ' + nombreTexte(car.reps, 0)) + '.'
                                 : 'Record à ' + repsDeLaMedaille(car.reps) + ' : ' + chargeDeLaMedaille(car.valeur) + '.');
    else if (rac) {
      // Le fait, jamais un bravo : « Une rep de plus à 100 kg : 9. », « 3 reps de plus à 100 kg : 12. ».
      var gainR = rac.ancien !== null && rac.ancien !== undefined ? Number(rac.valeur) - Number(rac.ancien) : null;
      gras.push(Number(rac.charge) === 0
        ? 'Record ' + (nomDeLaCharge(0) === null ? 'au ' : '') + zeroEnLigne() + ' : ' + repsDeLaMedaille(rac.valeur) + '.'
        : !neuf || gainR === null || gainR < 1
          ? 'Record à ' + chargeDeLaMedaille(rac.charge) + ' : ' + repsDeLaMedaille(rac.valeur) + '.'
          : repsDePlus(rac, gainR) + ' : ' + nombreTexte(rac.valeur, 0) + '.');
    }
    if (lourde && !cap && !ditParLeType && !(car && Math.abs(car.valeur - lourde.valeur) <= EPS_RECORD)) {
      gras.push('Charge la plus lourde : ' + chargeDeLaMedaille(lourde.valeur) + '.');
    }
    series.slice(1).forEach(function (t) { var p = phraseDuType(t, false); if (p) gras.push(p); });
    if (vol) gras.push('Volume de la séance : ' + (vol.unite === 'reps' ? nombreTexte(vol.valeur, 0) + INSECABLE + 'reps' : kgTexte(vol.valeur, 0)) + '.');
    // 119 (audit du 16/10/2026, E9) — LA PROSE DE LA MÉDAILLE ÉCRIT COMME LE JOURNAL : « 1 min 30 », « 3,2 km » (la
    // ligne d'au-dessus dit « Tapis : 20 min · 3,2 km ») ; l'horloge (« 01:30 ») reste sous la rangée de la grille.
    // 268 (D) — une charge portée : « Plus longue distance, à 64 kg ou plus : 60 m. » (à charge égale ou plus, jamais à une charge plus légère).
    var chargeOuPlus = function (x) { return x.charge !== undefined && x.charge !== null && Number(x.charge) > 0 ? ', à ' + chargeDeLaMedaille(x.charge) + ' ou plus' : ''; };
    if (duree && plusLourdePortee(duree)) gras.push('Ta charge la plus lourde : ' + chargeDeLaMedaille(duree.charge) + ', ' + formatDuree(duree.valeur) + '.');
    else if (duree) gras.push('Plus longue durée' + chargeOuPlus(duree) + ' : ' + formatDuree(duree.valeur) + '.');
    if (distance && plusLourdePortee(distance)) gras.push('Ta charge la plus lourde : ' + chargeDeLaMedaille(distance.charge) + ', ' + formatDistance(distance.valeur) + '.');
    else if (distance) gras.push('Plus longue distance' + chargeOuPlus(distance) + ' : ' + formatDistance(distance.valeur) + '.');
    // 153 — l'allure pour au moins N (« Record d'allure sur 1 km ou plus : 7:00 /km. »), le D+, les étages, la première
    // fois sur une marche (« Première fois : Tractions Lestées. »).
    if (allure) gras.push('Record d’allure sur ' + libelleDuPalier(allure) + ' ou plus : ' + mmss(allure.valeur) + INSECABLE +
      UNITES_D_ALLURE[allure.unite] + '.');
    if (deniv) gras.push('Record de D+ : ' + nombreTexte(deniv.valeur, 0) + INSECABLE + 'm.');
    if (etages) gras.push('Record d’étages : ' + nombreTexte(etages.valeur, 0) + '.');
    if (marche) gras.push('Première fois : ' + nomComplet(marche.slug) + '.');
    var quandAvant = function (x) { return dateDeLaMedaille(x.ancien_le, aujourdhui); };
    // 268 (D) — l'ancien record d'une charge portée dit sa charge : « Avant : 40 m à 64 kg, le 3 oct. ».
    var avecSaCharge = function (x) {
      return x.ancien_charge !== undefined && x.ancien_charge !== null && Number(x.ancien_charge) > 0 ? ' à ' + chargeDeLaMedaille(x.ancien_charge) : '';
    };
    // Le point final, une fois : « le 1er sept. », jamais « sept.. ».
    var fin = function (t) { return /\.$/.test(t) ? t : t + '.'; };
    var gris = null;
    if (tete && avantDuType(tete)) {
      gris = 'Avant : ' + avantDuType(tete) + ', ' + fin(dateDeLaMedaille(tete.ancien_le, aujourdhui));
    } else if (plusLourde || cap) {
      if (lourde && lourde.ancien !== null && lourde.ancien !== undefined) gris = 'Avant : ' + chargeDeLaMedaille(lourde.ancien) + ', ' + fin(quandAvant(lourde));
    } else if (car) {
      if (car.ancien !== null && car.ancien !== undefined) {
        gris = 'Avant : ' + chargeDeLaMedaille(car.ancien) + ' à ' + repsDeLaMedaille(car.reps) + ', ' + fin(quandAvant(car));
      }
    } else if (rac) {
      gris = 'Avant : ' + repsDeLaMedaille(rac.ancien) + ', ' + fin(quandAvant(rac));
    } else if (duree) {
      if (duree.ancien !== null) gris = 'Avant : ' + formatDuree(duree.ancien) + avecSaCharge(duree) + ', ' + fin(quandAvant(duree));
    } else if (distance) {
      if (distance.ancien !== null) gris = 'Avant : ' + formatDistance(distance.ancien) + avecSaCharge(distance) + ', ' + fin(quandAvant(distance));
    } else if (allure) {
      gris = 'Avant : ' + mmss(allure.ancien) + INSECABLE + UNITES_D_ALLURE[allure.unite] + ', ' + fin(quandAvant(allure));
    } else if (deniv) {
      if (deniv.ancien !== null) gris = 'Avant : ' + nombreTexte(deniv.ancien, 0) + INSECABLE + 'm, ' + fin(quandAvant(deniv));
    } else if (etages) {
      if (etages.ancien !== null) gris = 'Avant : ' + nombreTexte(etages.ancien, 0) + ', ' + fin(quandAvant(etages));
    } else if (marche) {
      gris = marche.habilete ? 'Une habileté.'
        : fin('Avant : ' + nomComplet(marche.ancien_slug) + ', depuis ' + dateDeLaMedaille(marche.ancien_le, aujourdhui));
    }
    return [gras.join(' '), gris];
  }

  // « BRAVO », DEUX MOMENTS ET PAS UN DE PLUS (Aurélien, 27/12/2026, `.claude/rules/bravo.md`) : l'objectif choisi est atteint ; la première fois sur une version plus dure au poids
  // du corps. Le fait d'abord, le mot après. LA SEULE fonction qui l'écrit ; tout le reste dit un fait.
  function bravo(fait) { return fait + ' Bravo.'; }
  // Cette première fois (`slug`, une ligne `marche` de `recordsBattus`) se félicite quand la personne y est MONTÉE : une version plus facile de la même échelle déjà faite une autre séance
  // (`passees`, avant `debut`), aucune aussi dure. Sans rien avant, on ne sait pas si ça résistait. Et seulement le mouvement qui donne son nom à l'échelle (la vraie traction, la vraie pompe)
  // ou une figure : jamais une prise ou des pieds changés, une charge ajoutée, une aide, ni une descente seule (on peut toujours descendre).
  function premiereFoisQuiCompte(index, slug, passees, debut) {
    var x = index[slug], E = echelleDe(x), t0 = instantRecord(debut), haut = null;
    if (E === null || x.charge !== 'aucune' || estUneNegative(slug) || (x.nature !== 'habilete' && slug !== E)) return false;
    (passees || []).forEach(function (h) {
      var t = instantRecord(h && h.debut);
      if (t === null || t >= t0) return;
      (h.series || []).forEach(function (s) {
        var y = s && index[s.exercise_slug];
        if (y && travailPasse(s) && !notee(s) && echelleDe(y) === E) haut = Math.max(haut === null ? y.echelle_rang : haut, y.echelle_rang);
      });
    });
    return haut !== null && haut < x.echelle_rang;
  }

  // L'ANCIEN RECORD (la fiche d'un exercice) : « Ancien record : 165 kg, battu par 170 kg le 12 oct. » — le fait, jamais un bravo. `ao` :
  // `faits.ancienRecordDeLExercice`.
  function phraseDeLAncienRecord(ao, reference) {
    if (!ao) return null;
    return 'Ancien record : ' + kgTexte(ao.ancien) + ', battu par ' + kgTexte(ao.valeur) + ' ' + dateDeLaMedaille(ao.debut, reference).replace(/\.$/, '') + '.';
  }

  // 268 (D) — « MIEUX UN JOUR » : LA LIGNE DU COACH sous une série dont la durée ou la distance bat la meilleure d'avant — UN FAIT, jamais un
  // « bravo », jamais un point d'exclamation : « Gainage : 2:10, ton meilleur. Avant : 1:55, le 12 oct. » ; sur une charge portée, à charge égale
  // ou plus : « Marche du Fermier : 60 m à 64 kg, ton meilleur. Avant : 40 m à 64 kg, le 3 oct. ». La même règle que la médaille et le journal
  // (`recordsBattus` : UNE notion, un câblage) ; ce n'est pas une décision du coach, seulement un fait lu. Une distance d'abord (une course en
  // distance et en durée dit sa distance), sinon la durée. `exercice` : le nom parlé (`nomParle`). Sans record de durée ni de distance : `null`.
  function phraseDuMeilleur(records, exercice, aujourdhui) {
    var liste = records || [];
    var r = liste.filter(function (x) { return x.type === 'distance_m'; })[0] || liste.filter(function (x) { return x.type === 'duree_s'; })[0] || null;
    if (!r) return null;
    var dit = function (v) { return r.type === 'distance_m' ? formatDistance(v) : (Number(v) < 3600 ? mmss(v) : formatDuree(v)); };
    var kg = function (c) { return c !== undefined && c !== null && Number(c) > 0 ? ' à ' + chargeDeLaMedaille(c) : ''; };
    var gras = nomParle(exercice) + ' : ' + dit(r.valeur) + kg(r.charge) + ', ton meilleur.', gris = null;
    if (r.ancien !== null && r.ancien !== undefined) {
      var quand = dateDeLaMedaille(r.ancien_le, aujourdhui);
      gris = 'Avant : ' + dit(r.ancien) + kg(r.ancien_charge) + (quand ? ', ' + quand : '');
      if (!/\.$/.test(gris)) gris += '.';   // « le 12 oct. » porte déjà son point
    }
    return [gras, gris];
  }

  // LA LIGNE SOUS LA SÉRIE QUI VIENT D'ÊTRE VALIDÉE (31/12/2026) : `{ medaille, gras, gris }`, ou `null`. `lu` : ce que rend `recordsDansLaSeance`. La rangée dit déjà la charge et les reps : la ligne
  // nomme ce qui est battu, puis l'ancien et sa date. Une valeur que la rangée ne montre pas (force estimée, poids × reps) s'écrit. UN seul type, le premier : le récap les nomme tous.
  function ligneDuRecord(lu, exercice, aujourdhui, nomDe) {
    var medaille = lu.records.length > 0, t = medaille ? lu.types[0] : null, aussi = lu.mieux;
    var rend = function (p) { return p ? { medaille: medaille, gras: p[0], gris: p[1] } : null; };
    if (t && t.ligne) return rend(phraseDuMeilleur([t.ligne], exercice, aujourdhui) || phraseDeRecord([t.ligne], nomCourt(exercice), aujourdhui, nomDe));
    if (t) {
      var avant = avantDuType(t) || (t.cle === 'reps' || t.cle === 'corps' ? repsDeLaMedaille(t.ancien) : chargeDeLaMedaille(t.ancien));
      var date = t.ancien === null || t.ancien === undefined ? null : dateDeLaMedaille(t.ancien_le, aujourdhui);
      return rend([TYPES_DE_RECORD[t.cle] + (t.cle === 'force' ? ' : ≈' + INSECABLE + kgTexte(t.valeur, 0) : t.cle === 'serie' && t.reps <= PLAFOND_REPS_MEDAILLE ? ' : ' + kgTexte(t.valeur, 0) : '') + '.',
                   date ? 'Avant : ' + avant + ', ' + date.replace(/\.$/, '') + '.' : null]);
    }
    if (!aussi.length) return null;
    var p = phraseDuMeilleur(aussi, exercice, aujourdhui) || phraseDeRecord(aussi, nomCourt(exercice), aujourdhui, nomDe);
    var rac = aussi.filter(function (x) { return x.type === 'reps_a_charge'; })[0], gain = rac ? Number(rac.valeur) - Number(rac.ancien) : 0;
    return rend(rac && Number(rac.charge) !== 0 && gain >= 1 ? [repsDePlus(rac, gain) + '.', p[1]] : p);
  }

  // ── LE RECORD DE CHARGE (§7 quater, PR 5 de la consolidation) ────────────
  //
  // LA LIGNE LA PLUS LOURDE DE LA TABLE PAR REPS ; à charge égale, celle qui
  // a le plus de reps (l'autre est déduite). Un record est un FAIT, en vraies
  // barres, exploration comprise (décision du 02/10/2026) : la fiche et la
  // table d'une même page ne peuvent plus se contredire, elles lisent la même
  // liste. Rend `{ charge, reps, date }`, ou `{ charge: null, reps: null,
  // date: null }` sans table.
  function recordDeLaTable(table) {
    var best = null;
    (table || []).forEach(function (l) {
      if (!l || l.charge === null || l.charge === undefined) return;
      if (!best || l.charge > best.charge || (l.charge === best.charge && l.reps > best.reps)) best = l;
    });
    return best ? { charge: best.charge, reps: best.reps, date: best.date || null }
      : { charge: null, reps: null, date: null };
  }

  function apercuExercices(series, exercices, palier, etats, nomme, max) {
    var plafond = Number(max) > 0 ? Number(max) : APERCU_MAX;   // `max` : les bancs de la grandeur de chaque mesure lisent plus que la carte
    var index = indexerExercices(exercices || []);
    var vus = {}, ordre = [];
    trierParRang(series || []).forEach(function (s) {
      if (!s || !s.exercise_slug || vus[s.exercise_slug]) return;
      vus[s.exercise_slug] = true;
      ordre.push({ slug: s.exercise_slug, nom: nommer(index, s.exercise_slug) });
    });

    var tete = ordre.slice(0, plafond);
    // Un seul calcul, partagé avec la page d'exercice : voir `meilleureSerieDe`.
    tete.forEach(function (e) {
      var m = meilleureSerieDe(e.slug, series, exercices, palier, etats, nomme);
      Object.keys(m).forEach(function (k) { e[k] = m[k]; });
    });

    return {
      tete: tete
    };
  }

  function resumerSeance(seance, series, exercices, palier, etats, nomme) {
    var index = indexerExercices(exercices);
    var listeSeries = series || [];
    // ⚠️ LA CARTE LIT LE MÊME COMPTE QUE LA BARRE (chantier 40).
    //
    // Elle comptait `estTravail` seul, sans la règle du volume : la séance du
    // 14/09 affichait 23 dans la barre et 25 sur sa carte, pour les MÊMES séries
    // — les deux du tapis. Le chantier 39 avait posé la règle à un endroit sur
    // deux, ce que `CADRAGE-V2 §2 undecies` appelle la maladie de la semaine.
    //
    // ⚠️ ON APPELLE, ON NE RECOPIE PAS. Trois lignes recopiées ici divergeraient
    // le jour où la règle bouge — et elle a déjà bougé deux fois. `THSemaine` se
    // charge APRÈS `THModele` mais AVANT tout appel : la lecture est donc tardive,
    // et sans repli, pour qu'une dépendance manquante casse bruyamment plutôt que
    // de rendre un compte faux en silence.
    var dureeTotale = 0, distanceTotale = 0;
    var sortie = listeSeries.length > 0;

    listeSeries.forEach(function (s) {
      if (aValeur(s.duree_s)) dureeTotale += Number(s.duree_s) || 0;   // 243 — le prédicat UN : 0 s est une valeur
      if (s.distance_m) distanceTotale += Number(s.distance_m) || 0;
      if (!estExerciceSortie(index[s.exercise_slug])) sortie = false;
    });

    // Une séance dont AUCUNE série n'est en cache n'est pas une séance vide :
    // elle est incomplète. Vérifié en base — toutes les séances ont leurs
    // séries, randonnées et natations comprises (charge `aucune`, mesure
    // `distance_temps`). L'afficher « 0 exercice · 0 série » la ferait passer
    // pour un fait légitime alors que c'est un manque, et le manque se dit.
    //
    // ⚠️ ON DEMANDE, ON NE RECOMPTE PAS (chantier 47). La règle vit dans
    // `THSeance.seriesIncompletes` et couvre DEUX manques — aucune série, ou
    // des séries sans provenance. La recopier ici (`listeSeries.length === 0`,
    // ce qu'elle disait) laissait la carte plus permissive que la garde de la
    // réouverture, et c'est par cet écart qu'une séance se faisait effacer.
    // Lecture TARDIVE, comme `THSemaine` juste en dessous : `seance.js` se
    // charge après `modele.js`, et sans repli pour qu'une dépendance manquante
    // casse bruyamment plutôt que de rendre un verdict faux en silence.
    // 225 — une ACTIVITÉ notée (un sport) porte son étiquette et son intensité ; lecture tardive, comme `THSemaine`.
    var activite = racine.THSemaine.estActivite(listeSeries, index)
      ? { intensite: racine.THMoteur.intensiteDActivite(listeSeries.filter(estTravail)) } : null;
    var incomplet = racine.THSeance.seriesIncompletes(listeSeries);
    var nbTravail = racine.THSemaine.compteSeriesTravail(listeSeries, exercices);

    return {
      id: seance.id,
      titre: seance.titre || 'Séance',
      incomplet: incomplet,
      debut: seance.debut,
      salle: seance.salle || seance.salle_norme || '',
      nbExercices: Object.keys(exercicesFaits(listeSeries)).length,
      nbSeriesTravail: nbTravail,
      // Une sortie ne se résume pas en séries : elle se résume en durée et
      // distance. Elle reste visible, simplement plus discrète.
      // Une séance incomplète n'est jamais classée en sortie : `sortie` part de
      // `listeSeries.length > 0`, donc sans série il vaut déjà faux.
      estSortie: sortie,
      activite: activite,
      // Une sortie n'a pas d'aperçu d'exercices : elle se dit en durée et en
      // distance. On ne construit donc rien qu'on n'affichera pas.
      apercu: sortie ? null : apercuExercices(listeSeries, exercices, palier, etats, nomme),
      dureeTotale: dureeTotale || null,
      distanceTotale: distanceTotale || null
    };
  }

  // ══ L'ANCIENNETÉ, EN CLAIR (§7 nonies, §7 octodecies.3) ══════════════════
  //
  // ⚠️ ELLE RÈGLE LE PROBLÈME DU SEUIL SANS QU'ON EN FIXE UN. On n'a jamais su
  // dire à partir de combien de temps une séance ouverte — ou un brouillon —
  // devient un oubli. On ne le dit pas : on affiche « depuis 3 jours », et ça
  // se lit tout seul comme un oubli. C'est le raisonnement du §7 nonies, et il
  // vaut pour les deux bandeaux.
  //
  // ⚠️ `maintenant` EST UN PARAMÈTRE, pas un `Date.now()` caché. Une fonction
  // qui lit l'horloge ne se teste qu'en attendant, et un bandeau qui se teste
  // en attendant ne se teste pas.
  //
  // Le futur — une horloge d'appareil en avance, un fuseau mal posé — retombe
  // sur « à l'instant » plutôt que sur un « depuis -2 h » qui n'existe pas.
  var MINUTE = 60, HEURE = 3600, JOUR = 86400;
  function anciennete(depuis, maintenant) {
    var t = Date.parse(depuis);
    var n = maintenant instanceof Date ? maintenant.getTime() : Number(maintenant);
    if (!isFinite(t) || !isFinite(n)) return '';
    var s = Math.floor((n - t) / 1000);
    if (s < MINUTE) return 'à l\u2019instant';
    if (s < HEURE) return 'depuis ' + Math.floor(s / MINUTE) + ' min';
    if (s < JOUR) {
      var h = Math.floor(s / HEURE);
      return 'depuis ' + h + ' h';
    }
    var j = Math.floor(s / JOUR);
    return 'depuis ' + j + ' jour' + (j > 1 ? 's' : '');
  }

  var api = {
    LETTRES: LETTRES,
    TYPES_CONNUS: TYPES_CONNUS,
    MESURES: MESURES,
    NOUVEAUX_AU_CATALOGUE: NOUVEAUX_AU_CATALOGUE, ETIQUETTE_NOUVEAU: ETIQUETTE_NOUVEAU,
    estNouveau: estNouveau, nouveauxDuCatalogue: nouveauxDuCatalogue, libelleDeMesure: libelleDeMesure,
    estUnePortee: estUnePortee,
    horsMoteur: horsMoteur,
    GABARITS: GABARITS,
    CHAMPS_MESURE: CHAMPS_MESURE,
    gabaritDe: gabaritDe,
    AIDE_DES_HALTERES: AIDE_DES_HALTERES,
    AIDE_DE_L_HALTERE: AIDE_DE_L_HALTERE,
    EXERCICES_A_UN_SEUL_HALTERE: EXERCICES_A_UN_SEUL_HALTERE,
    motDeChamp: motDeChamp,
    unSeulHaltere: unSeulHaltere,
    chargeEstLaPaire: chargeEstLaPaire,
    deuxCables: deuxCables,
    EXERCICES_D_UN_COTE: EXERCICES_D_UN_COTE, coteDeLExercice: coteDeLExercice, noteDUnCote: noteDUnCote, coteDouble: coteDouble,
    chargeDUnCote: chargeDUnCote, soitParCote: soitParCote, notesSoitParCote: notesSoitParCote,
    materielDeLExercice: materielDeLExercice,
    AIDE_DES_DEUX_CABLES: AIDE_DES_DEUX_CABLES,
    AIDE_D_UNE_PILE: AIDE_D_UNE_PILE,
    EXERCICES_A_DEUX_CABLES: EXERCICES_A_DEUX_CABLES,
    natureDeCharge: natureDeCharge, lestDe: lestDe, estALElastique: estALElastique,
    placeDuGeste: placeDuGeste, valeurDeSerie: valeurDeSerie, repsQuiComptent: repsQuiComptent, chargeEffective: chargeEffective, corpsCompte: corpsCompte, partDuCorps: partDuCorps, corpsPorte: corpsPorte,
    phraseNonComptees: phraseNonComptees,
    phraseDeLaPesee: phraseDeLaPesee,
    PHRASE_POIDS_DU_CORPS: PHRASE_POIDS_DU_CORPS,
    ENTETES_DE_CHARGE: ENTETES_DE_CHARGE,
    champDeMesure: champDeMesure,
    champsEnPlusDe: champsEnPlusDe,
    champsDeSerie: champsDeSerie,
    colonnesDeSerie: colonnesDeSerie, rangEnMots: rangEnMots,
    grilleDe: grilleDe,
    MAX_CHIFFRES_DUREE: MAX_CHIFFRES_DUREE,
    MAX_DUREE_S: MAX_DUREE_S,
    MAX_DISTANCE_M: MAX_DISTANCE_M,
    BORNES_DES_COLONNES: BORNES_DES_COLONNES,
    borneDeColonne: borneDeColonne, refuseeParLaBase: refuseeParLaBase,
    maxDeSaisie: maxDeSaisie,
    poserChiffreDuree: poserChiffreDuree,
    retirerChiffreDuree: retirerChiffreDuree,
    dureeDeChiffres: dureeDeChiffres,
    chiffresDeDuree: chiffresDeDuree,
    formatChrono: formatChrono,
    formatPrecedent: formatPrecedent,
    jourDeLaBande: jourDeLaBande,
    phraseDeLaBande: phraseDeLaBande,
    estTravail: estTravail,
    estTravailHorsRecul: estTravailHorsRecul,
    estEchecPrevu: estEchecPrevu,
    estTravailPrevu: estTravailPrevu,
    estTravailPrevuAvecReculs: estTravailPrevuAvecReculs,
    serieLaPlusLourde: serieLaPlusLourde,
    estTravailOuEssai: estTravailOuEssai,
    compteAuVolume: compteAuVolume, A_LA_PLACE: A_LA_PLACE, routineTenue: routineTenue, JOURS_EN_COURS: JOURS_EN_COURS,
    estEssaiRate: estEssaiRate,
    estTest: estTest,
    estRecul: estRecul,
    estSerieDeMesure: estSerieDeMesure,
    estHorsCalcul: estHorsCalcul, estAutreMachine: estAutreMachine,
    estAEchec: estAEchec,
    estManquee: estManquee,
    seanceAZero: seanceAZero,
    zeroPartiel: zeroPartiel,
    zeroDeSeance: zeroDeSeance,
    estZeroDeTravail: estZeroDeTravail, travailPasse: travailPasse,
    vote: vote,
    QUI_VOTE: QUI_VOTE,
    SPECIALITES: SPECIALITES, estUneBarreDuProgramme: estUneBarreDuProgramme,
    specialiteDe: specialiteDe,
    suiteDeLAnnee: suiteDeLAnnee,
    freresPourRemplacer: freresPourRemplacer, repereDe: repereDe, ajoutesQuiRessemblent: ajoutesQuiRessemblent,
    estPersonnel: estPersonnel, PREFIXE_PERSONNEL: PREFIXE_PERSONNEL,
    REPS_D_UNE_NEGATIVE: REPS_D_UNE_NEGATIVE, estUneNegative: estUneNegative, PROPRIETES: PROPRIETES, RELAIS: RELAIS, proprietesDe: proprietesDe, pasDOffice: pasDOffice, listePourElle: listePourElle, rangDuMaterielDeRemplacement: rangDuMaterielDeRemplacement, MATERIEL_QUI_CHARGE: MATERIEL_QUI_CHARGE, POSTES_PARTAGES: POSTES_PARTAGES, ISOLATIONS_EN_PLUS: ISOLATIONS_EN_PLUS,
    categorieDActivite: categorieDActivite, categoriesPrincipalesDe: categoriesPrincipalesDe,
    cleDeSpecialite: cleDeSpecialite,
    motDEchec: motDEchec,
    restPauseDe: restPauseDe,
    estAccentAllonge: estAccentAllonge, plateauDejaLourd: plateauDejaLourd, nomsDuZero: nomsDuZero, PLATEAU_VIDE_KG: PLATEAU_VIDE_KG, seriesDeLaLigne: seriesDeLaLigne,
    typeDe: typeDe,
    typeLu: typeLu, estSerieComptee: estSerieComptee,
    exercicesFaits: exercicesFaits,
    nombre: nombre,
    charge: charge,
    secondes: secondes,
    capturer: capturer,
    reporter: reporter,
    chargeFois: chargeFois,
    serie: serie,
    quand: quand,
    MOIS_COURTS: MOIS_COURTS,
    heureMinute: heureMinute,
    plageDeSeance: plageDeSeance,
    texteDePartage: texteDePartage,
    MOIS_LONGS: MOIS_LONGS,
    arrondi: arrondi,
    nombreFixe: nombreFixe,
    enLettres: enLettres, depuisLettres: depuisLettres, nombresEnChiffres: nombresEnChiffres, motsDeNombresPourRegex: motsDeNombresPourRegex, NOMBRE_EN_LETTRES_MAX: NOMBRE_EN_LETTRES_MAX,
    nombreTexte: nombreTexte,
    nombreSigne: nombreSigne,
    pastilleElastique: pastilleElastique,
    affichageElastique: affichageElastique,
    grilleElastique: grilleElastique,
    avecNoms: avecNoms,
    nomDeLaCharge: nomDeLaCharge,
    couperTexte: couperTexte,
    lireNombre: lireNombre,
    // §9.17 — l'aide : tapée en positif, rangée en négatif, lue sans signe.
    rangerAide: rangerAide,
    aideAffichee: aideAffichee,
    nombreGroupe: nombreGroupe,
    mmss: mmss,
    VALEURS_DE_REPOS: VALEURS_DE_REPOS, BORNES_DE_REPOS: BORNES_DE_REPOS, reposAuCran: reposAuCran,
    dateCourte: dateCourte,
    dateLongue: dateLongue,
    jourMois: jourMois,
    jourCourt: jourCourt,
    jourCourtDeNote: jourCourtDeNote,
    jourNomme: jourNomme,
    serieFaite: serieFaite,
    moisAnnee: moisAnnee,
    heureParis: heureParis,
    dateHeureParis: dateHeureParis,
    JOURS: JOURS,
    JOURS_DEPUIS_LUNDI: JOURS_DEPUIS_LUNDI,
    JOURS_COURTS: JOURS_COURTS,
    INITIALES_JOURS: INITIALES_JOURS,
    BARRES: BARRES,
    BARRES_DE_CE_QUE_JE_SAIS: BARRES_DE_CE_QUE_JE_SAIS,
    GRANDES_BARRES: GRANDES_BARRES, NOM_DE_BARRE: NOM_DE_BARRE, NOM_LONG_DE_BARRE: NOM_LONG_DE_BARRE, nomDeBarre: nomDeBarre, plageDeSeances: plageDeSeances, SEANCES_DEBUTANT: SEANCES_DEBUTANT,
    JOURS_NOMMES: JOURS_NOMMES,
    anciennete: anciennete,
    formatDuree: formatDuree,
    ecartDeDuree: ecartDeDuree,
    dureeEnMinutes: dureeEnMinutes,
    DUREE_EN_MINUTES_MAX: DUREE_EN_MINUTES_MAX,
    heureDite: heureDite,
    kgTexte: kgTexte,
    kg: kg,
    pourcent: pourcent,
    kgListe: kgListe,
    pourcentTexte: pourcentTexte,
    tonnesTexte: tonnesTexte,
    tonnesValeur: tonnesValeur,
    tonnesNombre: tonnesNombre,
    quantieme: quantieme,
    jourDit: jourDit, moisDit: moisDit, jourLocal: jourLocal,
    numeroDuJourDe: numeroDuJourDe, joursEntre: joursEntre,
    SEANCE_LONGUE_MS: SEANCE_LONGUE_MS, dureeDeSeanceMin: dureeDeSeanceMin, dureeDeSeanceMs: dureeDeSeanceMs, pauseMs: pauseMs,
    formatDistance: formatDistance,
    formatMesure: formatMesure,
    chargeEnColonne: chargeEnColonne,
    affichageDeMesure: affichageDeMesure,
    mesureDesColonnes: mesureDesColonnes,
    seMesureEnReps: seMesureEnReps,
    uniteReps: uniteReps,
    pluriel: pluriel,
    avancementDeSeance: avancementDeSeance,
    tesDernieresSeances: tesDernieresSeances,
    tantDeTesSeances: tantDeTesSeances,
    repsTexte: repsTexte,
    estExerciceSortie: estExerciceSortie,
    memeBloc: memeBloc,
    trierParRang: trierParRang,
    paqueter: paqueter,
    indexerExercices: indexerExercices,
    nommer: nommer,
    freresDe: freresDe, mouvementDeLaFiche: mouvementDeLaFiche,
    mouvementDe: mouvementDe,
    consigneDeGeste: consigneDeGeste,
    consigneDeSecurite: consigneDeSecurite,
    memeGesteQue: memeGesteQue,
    cousinsDe: cousinsDe,
    sensDuMouvement: sensDuMouvement,
    // ECRAN-SAISIE §7 quindecies.13 (11/12/2026) — choisir un exercice par son regroupement, puis sa variante.
    teteDuNom: teteDuNom,
    materielDuNom: materielDuNom,
    regroupementDe: regroupementDe, memePoste: memePoste,
    membresDuRegroupement: membresDuRegroupement,
    membresRanges: membresRanges,
    echelleDuRegroupement: echelleDuRegroupement,
    varianteDansLeRegroupement: varianteDansLeRegroupement,
    exceptionsOrphelines: exceptionsOrphelines,
    REGROUPEMENTS_RELUS: REGROUPEMENTS_RELUS,
    lesteDe: lesteDe,
    baseDeVariante: baseDeVariante,
    // MOTEUR §9.17 bis (127) — l'échelle des variantes.
    echelleDe: echelleDe,
    marcheSuivante: marcheSuivante,
    memeMesure: memeMesure,
    verifierI133: verifierI133,
    marchesTriees: marchesTriees,
    chiffreDuDepart: chiffreDuDepart,
    estTractionSansAide: estTractionSansAide, LIENS_DE_FIGURES: LIENS_DE_FIGURES, seuilDuLien: seuilDuLien, figureAViser: figureAViser, estDeLaFigure: estDeLaFigure, figuresVisables: figuresVisables, ouEnEstPourFigure: ouEnEstPourFigure, voieDe: voieDe,
    versionPlusDure: versionPlusDure, rangDeLEchelle: rangDeLEchelle,
    estEchelleDeFigures: estEchelleDeFigures, estUneTenueDeForce: estUneTenueDeForce, tenueDeForce: tenueDeForce,
    estUneFigure: estUneFigure, figureQuiSeReprend: figureQuiSeReprend,
    marcheDEnDessous: marcheDEnDessous,
    versionPlusFacile: versionPlusFacile, REMPLACANTS_A_ZERO: REMPLACANTS_A_ZERO,
    seuilDeLaMarche: seuilDeLaMarche,
    vueEchelle: vueEchelle,
    vueEchellesDeLaSemaine: vueEchellesDeLaSemaine,
    finDeLEchelle: finDeLEchelle, seancesDeLEchelle: seancesDeLEchelle, carteDuSommet: carteDuSommet, passageALaCharge: passageALaCharge, propositionDeSuite: propositionDeSuite,
    VOISINES: VOISINES, reponseDuSommet: reponseDuSommet, declarerUnPrerequis: declarerUnPrerequis, decisionDuSommet: decisionDuSommet, SOMMET_SEANCES_PLUS_TARD: SOMMET_SEANCES_PLUS_TARD,
    marcheLaPlusHaute: marcheLaPlusHaute,
    estPlusHaute: estPlusHaute,
    libelleDeLaSemaine: libelleDeLaSemaine,
    libelleDePeriode: libelleDePeriode,
    plageDeJours: plageDeJours,
    depuisOuPlage: depuisOuPlage,
    phraseDeSemaineVide: phraseDeSemaineVide,
    // Le geste d'import, dit pareil partout où il se trouve : S'entraîner avant la première séance, l'inscription, Réglages.
    IMPORTER_MES_SEANCES: 'Importer mes séances de Hevy ou Strong',
    texteMeilleure: texteMeilleure,
    quandDeLEchelle: quandDeLEchelle,
    construireBlocs: construireBlocs,
    faiteEnBase: faiteEnBase,
    blocsDeSeance: blocsDeSeance,
    toursComplets: toursComplets,
    toursFaits: toursFaits,
    toursFaitsParGroupe: toursFaitsParGroupe,
    resumerSeance: resumerSeance,
    apercuExercices: apercuExercices,
    APERCU_MAX: APERCU_MAX,
    meilleureSerieDe: meilleureSerieDe,
    meilleureSerieDeTout: meilleureSerieDeTout,
    tableParReps: tableParReps,
    recordsALaVue: recordsALaVue,
    seriesEnLigne: seriesEnLigne,
    enUneLigne: enUneLigne,
    recordDeLaTable: recordDeLaTable,
    tableCumulee: tableCumulee,
    auMoinsDe: auMoinsDe,
    recordsBattus: recordsDeLaGagnante, recordsDansLaSeance: recordsDansLaSeance,
    vraiesSeries: vraiesSeries,
    nomsDesTypes: nomsDesTypes,
    DITS_DES_TYPES: DITS_DES_TYPES,
    MEDAILLES_POUR_UNE_PHRASE: MEDAILLES_POUR_UNE_PHRASE,
    typeQuiDomine: typeQuiDomine,
    typesDesLignes: typesDesLignes,
    medaillesDuJournal: medaillesDuJournal,
    DATE_BASCULE_DU_JEU: DATE_BASCULE_DU_JEU,
    avantLaBasculeDuJeu: avantLaBasculeDuJeu,
    SPORTS: SPORTS,
    allureDeSerie: allureDeSerie,
    distancesMaxParSport: distancesMaxParSport,
    phraseDeRecord: phraseDeRecord, bravo: bravo, premiereFoisQuiCompte: premiereFoisQuiCompte,
    phraseDeLAncienRecord: phraseDeLAncienRecord,
    phraseDuMeilleur: phraseDuMeilleur, ligneDuRecord: ligneDuRecord,
    optionsDeRecord: optionsDeRecord,
    recordsDeLExercice: recordsDeLExercice,
    eligibilite1RM: eligibilite1RM, exerciceAUnMax: exerciceAUnMax,
    modeDeReps: modeDeReps,
    phraseDeFenetre: phraseDeFenetre,
    libelleDeForce: libelleDeForce,
    MOTS_DE_FORCE: MOTS_DE_FORCE,
    phraseDesReps: phraseDesReps,
    ELIGIBILITE_1RM: ELIGIBILITE_1RM,
    COUPURES_DE_REPS: COUPURES_DE_REPS,
    BANDES_DE_REPS: BANDES_DE_REPS,
    bandeDeReps: bandeDeReps,
    libelleDeBande: libelleDeBande,
    estSerieLourde: estSerieLourde,
    seancesDuPerimetre: seancesDuPerimetre,
    tableauDesRecords: tableauDesRecords,
    REPS_DU_TABLEAU: REPS_DU_TABLEAU,
    PLAFOND_REPS_MEDAILLE: PLAFOND_REPS_MEDAILLE,
    nomCourt: nomCourt,
    nomParle: nomParle,
    enumerer: enumerer,
    majuscule: majuscule,
    mediane: mediane,
    copieProfonde: copieProfonde,
    BORNES_DE_DUREE_DE_SEANCE: BORNES_DE_DUREE_DE_SEANCE,
    PLAFONDS_DE_SERIES: PLAFONDS_DE_SERIES, PLANCHER_DE_SERIES: PLANCHER_DE_SERIES,
    espacesNormaux: espacesNormaux,
    nombreFini: nombreFini,
    rangDansLaSemaine: rangDansLaSemaine,
    rangDuNumero: rangDuNumero,
    lundiDuJour: lundiDuJour,
    lundiQuiSuit: lundiQuiSuit,
    estErreurReseau: estErreurReseau
  };

  // Pas de module ES6 (contrainte du dépôt) : namespace global côté navigateur,
  // module.exports côté Jest.
  racine.THModele = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  // ⚠️ `globalThis` ET NON `this` — corrigé le 19/09/2026 (48b-5b-1). Sous Jest,
  // le code est transformé en mode STRICT, où `this` vaut `undefined` à la
  // racine d'un module : `racine.THModele = api` levait un TypeError et le
  // module devenait INCHARGEABLE dans un test `@jest-environment node`. Dans le
  // navigateur `self` gagne toujours, donc rien ne change à l'écran ; en node
  // nu, `this` valait `module.exports` et le global restait vide — le module se
  // chargeait mais ne se câblait pas. `palier.js`, `moteur.js` et onze autres
  // modules v2 emploient déjà `globalThis`.
})(typeof self !== 'undefined' ? self : globalThis);

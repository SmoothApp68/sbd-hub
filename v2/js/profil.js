// v2/js/profil.js — les règles du profil, de l'inscription et du pseudo.
//
// Module PUR : aucune dépendance au DOM, au réseau, à Supabase. Les référentiels
// (discipline, matériel, ancienneté…), la phrase du bandeau, le verdict d'un
// pseudo et la liste des champs qu'on a le droit d'écrire vivent ici, et se
// testent sans navigateur.
//
// ⚠️ LES LISTES SONT CELLES DE LA BASE, RELEVÉES SUR LES CONTRAINTES — pas
// supposées. `profiles_materiel_ok`, `profiles_anciennete_ok`,
// `profiles_sexe_ok`, `profiles_intention_ok` : une valeur hors liste est
// refusée par Postgres, donc une faute de frappe ici devient un 23514 à
// l'écriture, pas un défaut visible.
//
// UN SEUL CRITÈRE GOUVERNE CHAQUE CHAMP (ECRAN-PROFIL-V1) : quelque chose le
// lit, ou le lira au chantier 1. Rien n'est demandé « au cas où ». C'est
// pourquoi on ne trouvera ici ni score articulaire, ni objectif de barre, ni
// style de coaching — la v1 les collectait, et personne ne sait ce qu'ils valent.

(function (racine) {
  'use strict';

  // ── Référentiels ─────────────────────────────────────────────────────────

  // 60-1 (QUESTIONNAIRE-COACH-V2 §6) — LA DISCIPLINE, LE NIVEAU DÉCLARÉ, LES JOURS
  // VISÉS ET LES UNITÉS ONT QUITTÉ L'ÉCRAN : aucune règle ne les lit (relevé
  // 60-0), et la discipline est absorbée par l'objectif (60-2). Leurs valeurs
  // restent en base ; ce module n'en porte plus la liste, et ils ne sont plus
  // écrits (`CHAMPS_ECRITS`) ni relus (`COLONNES_PROFIL`).

  var MATERIELS = [
    { cle: 'salle_complete', libelle: 'Salle complète', sous: 'Barres, machines, poulies' },
    { cle: 'salle_basique', libelle: 'Salle sans machines guidées', sous: 'Barres, haltères, poulies. Ni presse, ni machines (à pile ou à plaques), ni Smith.' },
    { cle: 'maison_equipee', libelle: 'Maison équipée', sous: 'Barre, rack, haltères' },
    { cle: 'maison_minimal', libelle: 'Maison, minimum', sous: 'Haltères, avec ou sans élastiques' },
    { cle: 'poids_du_corps', libelle: 'Poids du corps', sous: 'Sans matériel, ou avec des élastiques' }
  ];

  // ── LE MATÉRIEL RANGE, IL NE CACHE JAMAIS (60-1, QUESTIONNAIRE-COACH-V2 §4) ──
  //
  // `exercises.equipement`, relevé en base le 07/10/2026 : aucun 58 · machine 54
  // · barre 50 · poulie 31 · haltere 30 · machine_smith 5 · elastique 5 ·
  // kettlebell 2 · disque 2. Une valeur que cette liste ne connaît pas (ou
  // l'absence de valeur) n'est JAMAIS « hors matériel » : on ne devine pas.
  var EQUIPEMENTS = ['aucun', 'barre', 'haltere', 'machine', 'machine_smith', 'poulie',
                     'elastique', 'kettlebell', 'disque'];
  // 67B (ECRAN-SAISIE §7 quindecies.10) — LEURS LIBELLÉS, une seule table, à côté de la liste : le filtre « matériel »
  // du catalogue et la sous-ligne de chaque résultat. Une valeur que la table ne connaît pas se rend telle quelle.
  var LIBELLES_EQUIPEMENT = { aucun: 'Sans matériel', barre: 'Barre', haltere: 'Haltère', machine: 'Machine',
                              machine_smith: 'Machine Smith', poulie: 'Poulie', elastique: 'Élastique',
                              kettlebell: 'Kettlebell', disque: 'Disque' };
  // 266 — LE MATÉRIEL DIT DANS UNE PHRASE du coach (« la poulie », « les haltères », « l’élastique », « le poids du corps ») : `[article,
  // mot]`, à côté des libellés de la liste. Une valeur inconnue : « le » et la valeur telle quelle.
  var EQUIPEMENT_DIT = { aucun: ['le', 'poids du corps'], barre: ['la', 'barre'], haltere: ['les', 'haltères'], machine: ['la', 'machine'],
                         machine_smith: ['la', 'Smith'], poulie: ['la', 'poulie'], elastique: ['l\u2019', '\u00e9lastique'],
                         kettlebell: ['la', 'kettlebell'], disque: ['le', 'disque'] };
  function equipementDit(e) {
    if (Object.prototype.hasOwnProperty.call(EQUIPEMENT_DIT, e)) return EQUIPEMENT_DIT[e].slice();
    return ['le', String(e === null || e === undefined ? '' : e)];
  }
  function libelleEquipement(e) {
    if (Object.prototype.hasOwnProperty.call(LIBELLES_EQUIPEMENT, e)) return LIBELLES_EQUIPEMENT[e];
    return String(e === null || e === undefined ? '' : e);
  }

  // La table, exacte. `null` : tout le matériel (Salle complète), et aussi
  // « pas renseigné » — dans les deux cas, rien ne change d'ordre. `poulie` :
  // salle seulement.
  var EQUIPEMENTS_DU_MATERIEL = {
    salle_complete: null,
    salle_basique: ['aucun', 'barre', 'haltere', 'poulie', 'elastique', 'kettlebell', 'disque'],
    maison_equipee: ['barre', 'haltere', 'disque', 'kettlebell', 'elastique', 'aucun'],
    maison_minimal: ['haltere', 'kettlebell', 'elastique', 'aucun'],
    poids_du_corps: ['aucun', 'elastique']
  };

  // Les équipements du matériel, ou `null` quand rien n'est à ranger.
  function equipementsDe(materiel) {
    if (!Object.prototype.hasOwnProperty.call(EQUIPEMENTS_DU_MATERIEL, materiel)) return null;
    var liste = EQUIPEMENTS_DU_MATERIEL[materiel];
    return liste === null ? null : liste.slice();
  }

  // Une salle : ce que la table dit avoir une poulie (jamais une maison).
  // D'une salle à un lieu qui n'en est pas une, ou l'inverse. Un lieu jamais dit n'est pas un changement.
  function changeDeLieu(avant, apres) { return !!avant && !!apres && enSalle(avant) !== enSalle(apres); }
  // Ce qu'un lieu qui change (ou s'efface) fait écrire : « Ma salle » sans la réponse sur la barre de traction, qui était celle du lieu d'avant ; le reste gardé.
  function sansLaBarreDAvant(profil, materiel) {
    var p = profil || {};
    if (!p.materiel || (materiel && !changeDeLieu(p.materiel, materiel)) || barreTractionDe(p) === null) return {};
    return { ma_salle: champsSalle(poserReglageMateriel(brouillonSalle(p), 'barre_traction', INCONNU)).ma_salle };
  }
  function enSalle(materiel) { var a = equipementsDe(materiel); return a === null || a.indexOf('poulie') >= 0; }

  // Un équipement connu, que le matériel n'a pas.
  function estHorsMateriel(equipement, autorises) {
    if (!autorises || EQUIPEMENTS.indexOf(equipement) < 0) return false;
    return autorises.indexOf(equipement) < 0;
  }

  // LES ÉCARTÉS, EN FIN DE LISTE (ECRAN-SAISIE §7 quindecies.9, MOTEUR §9.19) : un exercice que la personne a refusé
  // n'est jamais caché — il passe APRÈS tout le reste, dans l'ordre où il était. Une partition stable, comme le
  // matériel : la même règle « range, ne cache jamais ». `liste` : des éléments qui portent `.slug` ; `ecartes` : des
  // slugs. Sans écarté, la liste reçue (la même référence).
  function ecartesALaFin(liste, ecartes) {
    var e = Array.isArray(ecartes) ? ecartes : [];
    if (!e.length) return liste;
    var dans = [], fin = [];
    (liste || []).forEach(function (x) { (x && e.indexOf(x.slug) >= 0 ? fin : dans).push(x); });
    return dans.concat(fin);
  }

  // EN FOURCHETTE, PAS UNE DATE (§2.2). « Depuis quand régulièrement » — on peut
  // s'entraîner depuis cinq ans et rester débutant, et une date exacte
  // demanderait une précision que personne n'a.
  var ANCIENNETES = [
    { cle: 'moins_1_an', libelle: 'Moins d’un an' },
    { cle: '1_a_3_ans', libelle: '1 à 3 ans' },
    { cle: '3_a_5_ans', libelle: '3 à 5 ans' },
    { cle: 'plus_5_ans', libelle: 'Plus de 5 ans' }
  ];

  var SEXES = [
    { cle: 'homme', libelle: 'Homme' },
    { cle: 'femme', libelle: 'Femme' },
    { cle: 'non_precise', libelle: 'Non précisé' }
  ];

  // DEUX CRANS, ET C'EST UNE INTENTION (§2.3). En Entretenir, la double
  // progression n'a rien à dire : le moteur se tait sur la charge et garde le
  // repos, la structure, le suivi.
  //
  // 60-1 (QUESTIONNAIRE-COACH-V2 §4) — « JUSTE UN CARNET » est le nom, à
  // l'écran, d'Entretenir RENDU SILENCIEUX : la valeur en base reste
  // `entretien` (la contrainte `profiles_intention_ok` n'en connaît pas
  // d'autre), et le plan ne dit plus rien — ni charge, ni dégressive, ni
  // bandeau (I13, `sansCoach`). Le nom d'un EXERCICE en Entretenir (sa feuille
  // de zone) ne change pas : ce n'est pas le choix du profil.
  var INTENTIONS = [
    { cle: 'progresser', libelle: 'Progresser' },
    { cle: 'entretien', libelle: 'Juste un carnet' }
  ];

  // La section « POURQUOI » en entier, au même endroit que « Ton rythme » : la
  // phrase dépend du choix, et l'écran n'en écrit aucune. ⚠️ « Tes séries
  // restent pré-remplies » dit ce que fait la cascade du fantôme
  // (`Seance.fantome`) sans consigne : la charge de la dernière séance, les
  // reps de la routine d'abord, puis celles de la dernière séance. « Avec ta
  // dernière séance » seul serait faux pour les reps d'une routine qui en vise.
  // `ecrire` reçoit l'objet COMPLET : le nom de la colonne vit ici.
  function sectionIntention(profil, ecrire) {
    var intention = (profil && profil.intention) === 'entretien' ? 'entretien' : 'progresser';
    return {
      titre: 'Le coach',
      segment: {
        options: INTENTIONS,
        valeur: intention,
        surChoix: function (v) { ecrire({ intention: v }); }
      },
      note: intention === 'entretien'
        ? { fort: 'Je me tais :',
            reste: 'aucune proposition, aucune phrase. Tes séries restent pré-remplies avec ta routine et ta dernière séance.' }
        : { fort: 'Je propose des charges',
            reste: 'en mode Progresser. Avec « Juste un carnet », je me tais.' }
    };
  }

  // ── MOTEUR §9.8 — LE RÉGLAGE DE RYTHME ───────────────────────────────────
  //
  // Clés, libellés et PHRASES au même endroit : l'écran n'en écrit aucune, il
  // lit cette table. Une phrase recopiée dans `app.js` finirait par dire autre
  // chose que la spec, et personne ne verrait laquelle des deux a raison.
  //
  // Les CLÉS sont celles de la contrainte de `profiles.rythme_progression`
  // (`v2_046`) : une valeur hors liste est refusée par Postgres.
  //
  // ⚠️ LES PHRASES NE DISENT JAMAIS QU'UN RÉGLAGE EST MEILLEUR. Mesuré au banc
  // M11 : les montées tiennent 79 à 81 fois sur 100 quel que soit le réglage —
  // « Prudent est plus lent, pas plus sûr » est un fait pour qui conçoit le
  // moteur, jamais un argument à l'écran (CADRAGE §2 terdecies). Depuis le
  // 01/12/2026 (déc. 103, I291), « Me ménager » porte aussi des gardes de
  // sécurité (saut ≤ +10 %, jamais « Passer à 3-5 reps », aucune dégressive
  // proposée) : la phrase ne les annonce pas encore (à valider avec la voix). Chaque phrase
  // dit CE QUE FAIT le réglage, et rien d'autre.
  var RYTHMES = [
    { cle: 'prudent', libelle: 'Me ménager',
      phrase: 'Monte quand toutes tes séries touchent le haut de ta zone, ' +
              'deux séances de suite.' },
    { cle: 'normal', libelle: 'Normal',
      phrase: 'Monte quand tes deux premières séries touchent le haut de ta zone.' },
    { cle: 'franc', libelle: 'Me pousser',
      phrase: 'Dès qu\u2019une série touche le haut de ta zone avec la réserve visée, la charge monte, ' +
              'et deux crans d\u2019un coup quand tu dépasses nettement.' }
  ];

  // Le défaut de la colonne en base, répété ici parce que l'écran doit pouvoir
  // afficher un choix AVANT toute écriture : un profil créé avant `v2_046`, ou
  // relu d'un cache d'alors, n'a pas la valeur.
  var RYTHME_DEFAUT = 'normal';

  // Le rythme EFFECTIF : celui du profil, ou le défaut. Un seul endroit décide,
  // parce que l'écran s'en sert DEUX fois — pour marquer le bouton actif et
  // pour choisir la phrase — et que deux lectures divergentes afficheraient
  // « Normal » sous un bouton « Franc ».
  function rythmeDe(profil) {
    var cle = profil && profil.rythme_progression;
    for (var i = 0; i < RYTHMES.length; i++) if (RYTHMES[i].cle === cle) return cle;
    return RYTHME_DEFAUT;
  }
  // À 65 ans et plus, ou au rythme Prudent, le coach ne propose aucune figure.
  function figureMuette(p, maintenant) { return plus65DuProfil(p, maintenant) === true || rythmeDe(p) === 'prudent'; }

  // La phrase du rythme affiché. Une clé inconnue retombe sur celle du défaut :
  // l'écran ne reste jamais muet sous son propre sélecteur.
  function phraseRythme(cle) {
    for (var i = 0; i < RYTHMES.length; i++) if (RYTHMES[i].cle === cle) return RYTHMES[i].phrase;
    return phraseRythme(RYTHME_DEFAUT);
  }

  // ── LA SECTION « TON RYTHME », EN ENTIER ET AU MÊME ENDROIT ──────────────
  //
  // ⚠️ ELLE VIT ICI, PAS DANS `app.js`, ET LE BANC DE MUTATION L'A IMPOSÉ.
  //
  // Le test de l'écran ne rend pas `rendreProfilEcran` — il ne peut pas : cette
  // fonction referme sur la moitié d'`app.js`. Il REPRODUIT la déclaration des
  // sections, et son en-tête le dit depuis le chantier 46. Tant que la
  // déclaration ne portait que des libellés, la copie coûtait peu. Le rythme y
  // met une RÈGLE — la section n'existe pas en Entretenir — et une COLONNE
  // écrite : mutées dans `app.js`, ni l'une ni l'autre ne faisait tomber un
  // test, parce qu'aucun test ne lisait `app.js`.
  //
  // Déplacée ici, la règle est exercée par les tests ET par l'écran, qui
  // appellent la même fonction. `app.js` ne garde que le branchement.
  //
  // ⚠️ EN ENTRETENIR, LA SECTION N'EXISTE PAS — elle ne se grise pas. Le moteur
  // s'y tait sur la charge : un réglage de vitesse de montée n'y a rien à
  // régler, et l'afficher inerte promettrait un effet qu'il n'aurait pas.
  // Zones et consignes disparaissent pour la même raison (ECRAN-PROFIL §2.3).
  //
  // ⚠️ L'ABSENCE D'INTENTION VAUT « progresser », comme partout ailleurs sur cet
  // écran : un compte neuf voit son rythme, il n'a pas à choisir d'abord.
  //
  // `ecrire` reçoit l'objet COMPLET — c'est ici que le nom de la colonne est
  // connu, avec les clés et le défaut, et nulle part ailleurs.
  function sectionRythme(profil, ecrire) {
    var intention = (profil && profil.intention) || 'progresser';
    if (intention === 'entretien') return null;
    var cle = rythmeDe(profil);
    return {
      titre: 'Mon rythme',
      segment: {
        options: RYTHMES,
        valeur: cle,
        // 18/12/2026 — la reco du coach selon ton profil (`THReco`) ; `null` quand aucune source lue ne tranche.
        reco: racine.THReco ? racine.THReco.vue('rythme', profilDuCoach(profil), cle) : null,
        surChoix: function (v) { ecrire({ rythme_progression: v }); }
      },
      note: { fort: phraseRythme(cle),
              reste: 'La prochaine consigne en tient compte.' },
      // 23/12/2026 (T02 Q2, décision d'Aurélien du 16/12) — ce qui attend toute personne qui progresse, replié ICI : jamais dans une carte que ses séries déclenchent
      // (T02 Q1 : là, un texte général se lit comme un verdict sur elle).
      pourquoi: { resume: 'À quoi t\u2019attendre', texte: PHRASE_RYTHME_DE_PROGRES }
    };
  }
  var PHRASE_RYTHME_DE_PROGRES = 'Au début, ça progresse vite. Ensuite, ça ralentit, et c\u2019est normal : après quelques années, une rep de plus en un mois, ' +
    'c\u2019est déjà un progrès. Quelques séances sans progrès ne veulent rien dire ; je juge sur plusieurs semaines.';

  // ── MOTEUR §9.16 — LA PHASE (49-U11, 30/09/2026) ─────────────────────────
  //
  // Les CLÉS sont celles de la contrainte `profiles_phase_valeurs`
  // (`v2_051_profil_phase`) : `prise_de_masse`, `maintien`, `seche`, ou vide.
  // « Je ne sais pas » écrit le VIDE — au questionnaire comme au Profil, par la même
  // `preparerChamps` (60-2c) — et le vide se lit « maintien » : c'est `phaseDe` qui le
  // dit, une fois, pour l'écran comme pour le plan.
  var PHASES = [
    { cle: 'prise_de_masse', libelle: 'Prise de masse' },
    { cle: 'maintien', libelle: 'Maintien ou recomposition' },
    { cle: 'seche', libelle: 'Sèche' },
    { cle: 'inconnue', libelle: 'Je ne sais pas' }
  ];
  var PHASES_EN_BASE = ['prise_de_masse', 'maintien', 'seche'];
  var PHASE_DEFAUT = 'maintien';
  // Ce que le récapitulatif du questionnaire et le Profil disent d'une phase vide.
  var LIBELLE_PHASE_VIDE = 'Maintien (par défaut)';

  // La phase EFFECTIVE d'un profil : sa valeur si elle est connue, sinon
  // « maintien » (MOTEUR §9.16 : vide = maintien). Jamais vide.
  function phaseDe(profil) {
    var v = profil && profil.phase;
    return PHASES_EN_BASE.indexOf(v) >= 0 ? v : PHASE_DEFAUT;
  }
  // LE DÉBUTANT : « Moins d'un an » d'ancienneté régulière (la règle du
  // générateur, 60-6) ; absente ou inconnue : pas débutant. Lu par la semaine
  // qui déraille et par la dégressive proposée (MOTEUR §14, 111).
  //
  // 23/12/2026 (Q62) — LA DURÉE N'EST PAS LE NIVEAU. `anciennete` dit DEPUIS QUAND la personne s'entraîne (le Profil,
  // le questionnaire, le plafond d'un objectif la lisent telle quelle) ; `debutant_fin` dit que le coach ne la traite plus en débutant
  // AVANT un an (la sortie précoce). UNE fonction les réunit pour qui coache : `ancienneteDuCoach`, la tranche que le moteur, le générateur
  // et la reco lisent. Sans sortie précoce, c'est `anciennete`.
  var ANCIENNETE_DEBUTANT = 'moins_1_an', ANCIENNETE_APRES_DEBUTANT = '1_a_3_ans';
  function sortiAvantUnAn(profil) {
    return !!profil && profil.anciennete === ANCIENNETE_DEBUTANT && !!profil.debutant_fin;
  }
  function ancienneteDuCoach(profil) {
    return sortiAvantUnAn(profil) ? ANCIENNETE_APRES_DEBUTANT : (profil && profil.anciennete) || null;
  }
  // Le profil tel que le coach le lit, pour qui en demande un entier (la reco sur un choix, `THReco`).
  function profilDuCoach(profil) { return Object.assign({}, profil, { anciennete: ancienneteDuCoach(profil) }); }
  function estDebutant(profil) {
    return ancienneteDuCoach(profil) === ANCIENNETE_DEBUTANT;
  }
  // 272 — LE NIVEAU D'ENTRAÎNEMENT MONTE SEUL (« le débutant qui ne vieillit jamais »). `estDebutant` lit `anciennete` ; ce bloc
  // décide quand `anciennete` change toute seule. UNE fonction pure par décision, aucune lecture de l'horloge ni de la base : l'app
  // donne les faits (`faits.js` : les séances, les records) et câble le reste.
  //
  // RÈGLE 1 — les années d'entraînement : le MINIMUM de (les années depuis la 1re séance, le nombre de séances ÷ 50). Un an = 365,25 j.
  // Le nombre de séances n'est jamais montré : il ne sort pas d'ici (doctrine : jamais l'assiduité).
  var AN_MS = 365.25 * 86400000;
  var SEANCES_PAR_AN = 50;
  // RÈGLE 3 — la sortie précoce du statut débutant : 6 mois (182 j, comme le choix), 24 séances, 6 semaines (42 j) sans nouveau record
  // sur les gros mouvements qu'elle travaille (`mouvementsDuPlateau`).
  var SORTIE_PRECOCE_JOURS = 182, SORTIE_PRECOCE_SEANCES = 24, PLATEAU_JOURS = 42;
  // RÈGLE 5 — un choix explicite de moins de 6 mois (182 j) prime.
  var CHOIX_PRIME_JOURS = 182;

  function rangDeLAnciennete(cle) {
    for (var i = 0; i < ANCIENNETES.length; i++) if (ANCIENNETES[i].cle === cle) return i;
    return 0;                                   // `null` (ou inconnue) : le rang le plus bas, celui de « moins d'un an »
  }
  function niveauDesAnnees(annees) {
    return annees >= 5 ? 'plus_5_ans' : annees >= 3 ? '3_a_5_ans' : annees >= 1 ? '1_a_3_ans' : 'moins_1_an';
  }
  // LE PLATEAU DU DÉBUTANT (23/12/2026, Q62) : `mouvements` = les gros mouvements faits dans la fenêtre (`faits.faitsDuNiveau`), chacun avec
  // ses séances et le jour de sa dernière hausse. Un mouvement ne compte que s'il a été VRAIMENT travaillé : le minimum du plateau du moteur
  // (`Moteur.SEUIL_COMPTEUR` séances), lu, jamais recopié. Une absence n'en laisse aucun, un exercice tout neuf non plus : pas de plateau.
  // Il en faut deux (un seul si la personne n'en fait qu'un), et aucun n'a monté dans la fenêtre : ni record, ni remontée (`remonte` : la
  // dernière séance fait mieux que la première, comme après une pause). Rend leurs slugs, le plus travaillé d'abord, ou `null`.
  var MOUVEMENTS_DU_PLATEAU = 2;
  function mouvementsDuPlateau(mouvements, aujourdhui) {
    var faits = (mouvements || []).filter(function (m) { return m && m.slug && m.seances > 0; });
    var travailles = faits.filter(function (m) { return m.seances >= racine.THMoteur.SEUIL_COMPTEUR; });
    if (!travailles.length || travailles.length < Math.min(MOUVEMENTS_DU_PLATEAU, faits.length)) return null;
    if (travailles.some(function (m) { return m.remonte === true || (m.jourDuRecord && joursDepuis(m.jourDuRecord, aujourdhui) < PLATEAU_JOURS); })) return null;
    return travailles.slice().sort(function (a, b) { return b.seances - a.seances || (a.slug < b.slug ? -1 : 1); })
      .map(function (m) { return m.slug; });
  }
  // `e` : { seances: [`debut` (ISO) ou `{ debut }`] — TOUTES les séances terminées, imports compris, mouvements: [...], debutantFin:
  // 'AAAA-MM-JJ' | null, aujourdhui }. Rend `{ cle, sortiePrecoce, premiere, mouvements }` : `cle` est la DURÉE, une tranche de
  // `ANCIENNETES` (`null` sans séance ; la sortie précoce ne la change jamais) ; `sortiePrecoce` est VRAI quand la sortie précoce vient
  // d'être constatée (l'appelant pose `debutant_fin`, UNE fois) ; `mouvements` ceux du plateau (seulement avec `sortiePrecoce`) ;
  // `premiere` : l'instant de la 1re séance.
  function niveauCalcule(e) {
    var x = e || {};
    var maintenant = (x.aujourdhui instanceof Date ? x.aujourdhui : new Date(x.aujourdhui === undefined ? Date.now() : x.aujourdhui)).getTime();
    var instants = (x.seances || []).map(function (s) { return Date.parse(s && typeof s === 'object' ? s.debut : s); })
      .filter(function (t) { return !isNaN(t); });
    if (!instants.length || isNaN(maintenant)) return { cle: null, sortiePrecoce: false, premiere: null, mouvements: [] };
    var premiere = Math.min.apply(null, instants);
    var depuis = Math.max(0, maintenant - premiere);
    var annees = Math.min(depuis / AN_MS, instants.length / SEANCES_PAR_AN);
    var cle = niveauDesAnnees(annees), plateau = null;
    // `debutantFin` posée, plus rien à constater : un nouveau record ne ramène jamais en débutant.
    if (cle === ANCIENNETE_DEBUTANT && !x.debutantFin && depuis >= SORTIE_PRECOCE_JOURS * 86400000 && instants.length >= SORTIE_PRECOCE_SEANCES) {
      plateau = mouvementsDuPlateau(x.mouvements, new Date(maintenant));
    }
    return { cle: cle, sortiePrecoce: plateau !== null, premiere: new Date(premiere).toISOString(), mouvements: plateau || [] };
  }
  // 273 — LE JALON DE NIVEAU du carnet : rien n'est stocké, le niveau passé ne se relit pas ; on date le niveau ACTUEL. `e` : comme
  // `niveauCalcule` (`seances`, `debutantFin`, `aujourdhui`). Rend `{ cle, precoce, date }` (`date` : instant ISO, ou `null` si le
  // franchissement ne se retrouve pas) ou `null` (sans séance, ou « moins d'un an » encore coaché en débutant : aucun changement à dire).
  // `precoce` : la sortie avant un an, datée par `debutant_fin` (posée une fois) ; la tranche, elle, reste « moins d'un an ». Sinon le
  // franchissement du seuil — le plus tard de (1re séance + N ans) et de la (50 × N)e séance —, CONFIRMÉ par `niveauCalcule` appelée à
  // cette date (sinon `null`, jamais une date devinée).
  function jalonDeNiveau(e) {
    var x = e || {};
    var maintenant = x.aujourdhui instanceof Date ? x.aujourdhui : new Date(x.aujourdhui === undefined ? Date.now() : x.aujourdhui);
    var actuel = niveauCalcule(x);
    if (!actuel.cle) return null;
    if (actuel.cle === ANCIENNETE_DEBUTANT) {
      var d = x.debutantFin ? new Date(x.debutantFin + 'T12:00:00') : null;
      return d ? { cle: actuel.cle, precoce: true, date: isNaN(d.getTime()) ? null : d.toISOString() } : null;
    }
    var instants = (x.seances || []).map(function (s) { return Date.parse(s && typeof s === 'object' ? s.debut : s); })
      .filter(function (t) { return !isNaN(t); }).sort(function (a, b) { return a - b; });
    var n = actuel.cle === 'plus_5_ans' ? 5 : actuel.cle === '3_a_5_ans' ? 3 : 1;
    var t = Math.max(instants[0] + n * AN_MS, instants[n * SEANCES_PAR_AN - 1] || 0);
    if (!(t > 0) || t > maintenant.getTime()) return { cle: actuel.cle, precoce: false, date: null };
    var jusque = instants.filter(function (i) { return i <= t; }).map(function (i) { return new Date(i).toISOString(); });
    var ce = niveauCalcule({ seances: jusque, aujourdhui: new Date(t) });
    return { cle: actuel.cle, precoce: false, date: rangDeLAnciennete(ce.cle) >= rangDeLAnciennete(actuel.cle) ? new Date(t).toISOString() : null };
  }
  // Le nom du jalon : la durée, ou la fin du coaching de débutant (avant un an, jamais une durée).
  var PHRASE_SORTI = 'Je ne te coache plus en débutant';
  function libelleDuJalon(j) { return j && j.precoce === true ? PHRASE_SORTI : libelleDeNiveau(j && j.cle); }
  function phraseSortiAvantUnAn(profil) { return sortiAvantUnAn(profil) ? PHRASE_SORTI + '.' : null; }
  // RÈGLES 4 à 6 : `null`, ou `{ de, vers, precoce, sortDuDebutant }` (`de` : l'ancienneté du profil, `null` si vide). `precoce` : la durée
  // ne change pas (`vers` = `de`), seul le coaching change ; `sortDuDebutant` : la personne était coachée en débutant. Jamais vers le bas ;
  // le choix de moins de 182 jours prime ; `bloque` (décharge, semaine de mesure : l'app les lit dans leurs prédicats) : l'évaluation attend.
  function changementDeNiveau(profil, calcul, aujourdhui, bloque) {
    if (bloque === true || !calcul || !calcul.cle) return null;
    var p = profil || {};
    var j = p.anciennete_choisie_le ? joursDepuis(p.anciennete_choisie_le, aujourdhui) : null;
    if (j !== null && j < CHOIX_PRIME_JOURS) return null;
    var debutant = estDebutant(p);
    if (rangDeLAnciennete(calcul.cle) > rangDeLAnciennete(p.anciennete)) {
      return { de: p.anciennete || null, vers: calcul.cle, precoce: false, sortDuDebutant: debutant };
    }
    return calcul.sortiePrecoce === true && debutant ? { de: p.anciennete, vers: p.anciennete, precoce: true, sortDuDebutant: true } : null;
  }
  // Les niveaux AU-DESSUS d'un niveau (« J'ai commencé avant », fin d'un import).
  function niveauxAuDessus(cle) {
    return ANCIENNETES.filter(function (a, i) { return i > rangDeLAnciennete(cle); });
  }
  // « 1 à 3 ans d'entraînement » : le libellé en minuscule après la majuscule initiale (« Plus de 5 ans d'entraînement »).
  function libelleDeNiveau(cle) {
    var l = libelleDe(ANCIENNETES, cle);
    return l ? l + ' d’entraînement' : '';
  }
  function datePourNiveau(iso) {
    var d = new Date(iso);
    return isNaN(d.getTime()) ? '' : racine.THModele.jourMois(d, 0);
  }
  // Le fait de la sortie précoce : les mouvements qui n'ont pas monté, par leur nom du catalogue (donné par l'app : `Modele.nomParle`). Au
  // plus trois, les plus travaillés, puis leur nombre. Sans possessif ni accord : le catalogue ne dit pas le genre d'un nom.
  var MOUVEMENTS_DITS = 3;
  function phraseDuPlateau(noms) {
    var l = (noms || []).filter(function (n, i, tous) { return n && tous.indexOf(n) === i; }), M = racine.THModele, reste = l.length - MOUVEMENTS_DITS;
    if (!l.length) return '';
    var dits = l.slice(0, MOUVEMENTS_DITS);
    if (reste > 0) dits.push(M.enLettres(reste) + ' ' + M.pluriel(reste, 'autre'));
    return M.enumerer(dits) + ' : aucune hausse depuis ' + Math.round(PLATEAU_JOURS / 7) + ' semaines.';
  }
  var PHRASE_DEBUTANT_FIN = 'Le coach monte maintenant selon ta zone et ta réserve.';
  // 23/12/2026 (Q63) — ce qui attend la personne à la sortie du statut débutant, avant un an ou à un an, dit UNE fois : sur cette carte, nulle
  // part ailleurs. Un fait, puis où regarder ; aucun reproche.
  var PHRASE_APRES_LES_PREMIERS_MOIS = 'Les montées s’espacent : c’est la suite normale des premiers mois. Une rep de plus est aussi un progrès.';
  // L'annonce de l'accueil (écran A). `a` : `{ de, vers, premiere, precoce, sortDuDebutant, mouvements }` (`mouvements` : leurs noms). Rien n'est
  // calculé : des phrases. 23/12/2026 (Q62) — avant un an, le titre ne dit QUE la façon de coacher : jamais une durée que la personne n'a pas.
  function annonceDeNiveau(a) {
    var x = a || {}, precoce = x.precoce === true;
    var fait = precoce ? phraseDuPlateau(x.mouvements) : 'Ta première séance notée date du ' + datePourNiveau(x.premiere) + '.';
    var suite = null, gris = null, voir = false;
    if (x.sortDuDebutant === true) { suite = PHRASE_APRES_LES_PREMIERS_MOIS; gris = PHRASE_DEBUTANT_FIN; voir = true; }
    else if (x.de === '1_a_3_ans' && (x.vers === '3_a_5_ans' || x.vers === 'plus_5_ans')) {
      gris = 'Tes objectifs visent maintenant 15 % par an au lieu de 20 %.'; voir = true;
    }
    return { surtitre: 'Nouveau niveau', titre: precoce ? PHRASE_SORTI + '.' : libelleDeNiveau(x.vers) + ', depuis aujourd’hui.',
             fait: fait, suite: suite, gris: gris, voir: voir,
             annule: precoce ? 'Je continue à te coacher en débutant.'
               : 'Entraînement : ' + (x.de ? libelleDe(ANCIENNETES, x.de) : 'non renseigné') + ', gardé.' };
  }
  // L'écran B : le tableau Avant / Maintenant (chaque ligne relue dans le moteur le 272), ou la ligne des objectifs.
  var LIGNES_DEBUTANT = [
    { quoi: 'Montée', avant: '+10 % au plus', apres: 'Selon ta zone et ta réserve' },
    { quoi: 'Série ratée', avant: 'Aucune réaction', apres: 'Le coach propose une suite, tu choisis' },
    { quoi: 'Programme', avant: '3 × 5 sans zone', apres: 'Une carte te propose de passer en cycles', cycles: true },
    { quoi: 'Dégressive', avant: 'Jamais', apres: 'Proposée sur certains exercices' },
    { quoi: 'Tes records', avant: null, apres: 'Ne bougent pas' }
  ];
  // La ligne « Programme » dit ce qui est vrai pour l'objectif : seules les spécialités à cycles (`programme.cycles`)
  // reçoivent la carte « Passer en cycles » ; pour les autres la ligne n'existe pas (17/12/2026, Q13 B).
  function lignesDeCeQuiChange(a, objectif) {
    var x = a || {}, de = x.de, vers = x.vers;
    if (x.sortDuDebutant === true) {
      var cycles = !!racine.THModele.specialiteDe(objectif).programme.cycles;
      return LIGNES_DEBUTANT.filter(function (l) { return !l.cycles || cycles; })
        .map(function (l) { return { quoi: l.quoi, avant: l.avant, apres: l.apres }; });
    }
    if (de === '1_a_3_ans' && (vers === '3_a_5_ans' || vers === 'plus_5_ans')) {
      return [{ quoi: 'Objectifs', avant: '20 % par an', apres: '15 % par an' }];
    }
    return [];
  }
  // L'écran C (fin d'un import) : `null`, ou la carte « Ton niveau » — seulement si le niveau calculé dépasse la déclaration.
  function carteDeNiveauImport(profil, calcul) {
    if (!calcul || !calcul.cle || rangDeLAnciennete(calcul.cle) <= rangDeLAnciennete((profil || {}).anciennete)) return null;
    return { cle: calcul.cle, titre: libelleDeNiveau(calcul.cle) + ', d’après ton historique.',
             fait: 'Ta première séance importée date du ' + datePourNiveau(calcul.premiere) + '.',
             au_dessus: niveauxAuDessus(calcul.cle) };
  }

  // 191 — LA PRUDENCE DE MONTÉE du profil : l'ancienneté (le débutant) et l'âge (`date_naissance`, l'année qu'on donne au
  // questionnaire), donnés au prédicat du moteur (`THMoteur.prudenceDeMontee`) — la seule définition ; le profil ne fait que lui
  // fournir les faits. Sans année de naissance, l'âge reste inconnu (`null`) : aucune règle d'âge, jamais un âge deviné.
  // 23/12/2026 — `debuts` : les débuts des séances de musculation de la personne (`faits.debutsDesSeances`). Avec eux, chaque « Oui » à « On repart en douceur ? » porte l'arrêt
  // auquel il répond (`THMoteur.arretDuOui`) : la dose d'une reprise se lit sur l'arrêt de la personne. Sans eux, sur l'absence de chaque exercice.
  // 24/12/2026 — UN « OUI » PAR COUPURE (`douces`) : deux réponses qui tombent sur le même arrêt (deux appareils, une réponse d'avant ce jour) n'en font qu'une, la plus récente.
  function prudenceDuProfil(profil, aujourdhui, debuts) {
    var p = profil || {}, M = racine.THMoteur, parArret = {};
    reponsesDeLaReprise(p, aujourdhui).forEach(function (r) {
      var arret = debuts ? M.arretDuOui(debuts, r.le) : null;
      parArret[arret ? arret.avant : r.avant || r.le] = { r: r.r, depuis: r.le, arret: arret };
    });
    var douces = Object.keys(parArret).map(function (k) { return parArret[k]; }).filter(function (d) { return d.r === 'oui'; })
      .map(function (d) { return { depuis: d.depuis, arret: d.arret }; });
    return M.prudenceDeMontee({ debutant: estDebutant(p), age: age(p.date_naissance, aujourdhui), reglage: rythmeDe(p), objectif: objectifDe(p), douces: douces });
  }

  // 23/12/2026 (Q64) — « ON REPART EN DOUCEUR ? » : la réponse de la personne, datée, dans `cartes_semaine` (`{ r: 'oui' | 'non', le: 'AAAA-MM-JJ' }`, la forme des autres cartes).
  // Elle vaut pour la coupure qu'elle suit (`Moteur.coupureDuRetour`) : une réponse donnée après la dernière séance d'avant ne se redemande pas ; une AUTRE coupure repose la question.
  // Jamais en « Juste un carnet ». L'ancienneté n'est ni lue ni écrite ici : le niveau ne change pas.
  // 24/12/2026 (relecture, REP-3) — UNE RÉPONSE PAR COUPURE. Une seule réponse était gardée : répondre à une seconde coupure effaçait la première, et le coach relisait la
  // première reprise comme des séances ordinaires. Les réponses se rangent maintenant par coupure, `cartes_semaine.reprises_douces` : `{ '<avant>': { r, le } }` (`avant` : le
  // dernier jour d'avant la coupure, `coupureDuRetour().avant`). Une entrée par coupure : deux appareils qui répondent chacun à la sienne gardent les deux (la colonne se
  // fusionne par clé), deux réponses à la même n'en font qu'une. La réponse rangée sous l'ancienne clé (`reprise_douce`) reste LUE, jamais réécrite.
  // `reponsesDeLaReprise` : toutes, de la plus ancienne à la plus récente, `{ r, le, avant }` (`avant` nul pour l'ancienne forme). Une réponse de plus d'un an ne change plus
  // rien au calcul (`Moteur.SEUIL_EXERCICE_RETROUVE`) : elle n'est plus lue (`aujourdhui` donné), et la réponse suivante l'efface (`avecLaReponse`).
  var CLE_REPRISE_DOUCE = 'reprise_douce', CLE_REPRISES_DOUCES = 'reprises_douces';
  var JOUR_CIVIL = /^\d{4}-\d{2}-\d{2}$/;
  function estReponseDeReprise(r) { return !!r && (r.r === 'oui' || r.r === 'non') && JOUR_CIVIL.test(r.le); }
  function encoreUtile(le, aujourdhui) {
    var jours = aujourdhui ? joursDepuis(le, aujourdhui) : null;
    return jours === null || jours <= racine.THMoteur.SEUIL_EXERCICE_RETROUVE;
  }
  function reponsesDeLaReprise(profil, aujourdhui) {
    var c = profil && profil.cartes_semaine, cartes = c && typeof c === 'object' ? c : {}, out = [];
    var parCoupure = cartes[CLE_REPRISES_DOUCES] && typeof cartes[CLE_REPRISES_DOUCES] === 'object' ? cartes[CLE_REPRISES_DOUCES] : {};
    Object.keys(parCoupure).forEach(function (avant) {
      var r = parCoupure[avant];
      if (JOUR_CIVIL.test(avant) && estReponseDeReprise(r) && r.le > avant) out.push({ r: r.r, le: r.le, avant: avant });
    });
    // L'ancienne forme : une réponse, sans sa coupure. Elle s'efface devant une réponse rangée pour la même coupure (donnée après elle, pour un arrêt commencé avant elle).
    var seule = cartes[CLE_REPRISE_DOUCE];
    if (estReponseDeReprise(seule) && !out.some(function (x) { return x.avant < seule.le && seule.le <= x.le; })) out.push({ r: seule.r, le: seule.le, avant: null });
    return out.filter(function (x) { return encoreUtile(x.le, aujourdhui); }).sort(function (a, b) { return a.le < b.le ? -1 : a.le > b.le ? 1 : 0; });
  }
  // La réponse donnée à CETTE coupure : la sienne, ou une réponse de l'ancienne forme donnée après son dernier jour d'avant. `null` : pas encore répondu.
  function reponsePourLaCoupure(profil, coupure) {
    if (!coupure) return null;
    var toutes = reponsesDeLaReprise(profil).filter(function (x) { return x.avant === null ? x.le > coupure.avant : x.avant === coupure.avant; });
    return toutes.length ? toutes[toutes.length - 1] : null;
  }
  function repriseAProposer(profil, coupure) {
    if (!profil || !coupure || racine.THMoteur.coachSeTait(profil.intention)) return false;
    return reponsePourLaCoupure(profil, coupure) === null;
  }
  // Ce qui s'écrit quand la personne répond à la carte de CETTE coupure (`r` : `oui` ou `non`, `jour` : le jour civil de la réponse) : les réponses par coupure, la sienne posée,
  // celles qui ne changent plus rien retirées (la liste reste courte). Les autres cartes ne sont pas touchées ; l'ancienne clé non plus.
  function reprisesAvecLaReponse(profil, coupure, r, jour) {
    var out = {};
    reponsesDeLaReprise(profil, jour).forEach(function (x) { if (x.avant !== null) out[x.avant] = { r: x.r, le: x.le }; });
    out[coupure.avant] = { r: r, le: jour };
    return out;
  }
  // La personne a-t-elle un « Oui » qui compte encore (la prudence en porte un) ? Un raccourci pour ne rien calculer sans lui.
  function aDitOuiALaReprise(profil, aujourdhui) {
    return reponsesDeLaReprise(profil, aujourdhui).some(function (x) { return x.r === 'oui'; });
  }
  // 30/12/2026 (delta « la reprise déclarée ») — « TU T'ENTRAÎNES EN CE MOMENT ? », à l'inscription, un an de salle et plus : `{ r: 'oui' | 'non', le }` dans `cartes_semaine`. Une clé à elle :
  // elle ne dit pas QUAND la personne s'est arrêtée, elle ne se range donc jamais avec les réponses par coupure. `r` nul : la réponse retirée. `null` : pas répondu.
  var CLE_EN_CE_MOMENT = 'en_ce_moment';
  function enCeMomentDe(profil) {
    var c = profil && profil.cartes_semaine, r = c && typeof c === 'object' ? c[CLE_EN_CE_MOMENT] : null;
    return estReponseDeReprise(r) ? { r: r.r, le: r.le } : null;
  }
  // Les cartes à écrire avec cette réponse (`null` : retirée), ou `undefined` quand rien ne change.
  function cartesEnCeMoment(profil, r, jour) {
    var avant = enCeMomentDe(profil), c = {};
    if ((avant ? avant.r : null) === (r || null)) return undefined;
    c[CLE_EN_CE_MOMENT] = { r: r || null, le: jour };
    return Object.assign({}, profil && profil.cartes_semaine, c);
  }
  // La séance de ce jour-là est-elle celle de quelqu'un qui a dit reprendre sans que l'app ait son histoire ? `debuts` : `faits.debutsDesSeances` (un import passe devant). Jamais un débutant.
  function reprendSansHistoire(profil, debuts, jour) {
    var rep = enCeMomentDe(profil), M = racine.THMoteur;
    return !!rep && rep.r === 'non' && M.jourCivil(jour) >= rep.le && !estDebutant(profil) && !M.coachSeTait(profil.intention) && M.sansHistorique(debuts, jour);
  }
  // 23/12/2026 (second lot) — LA CARTE DES FIGURES : la réponse de la personne, datée, dans `cartes_semaine` (`{ r, le, figures }` ; `r` : une des `Moteur.REPONSES_DE_FIGURE`,
  // `figures` : les figures que la carte nommait, la réponse ne vaut que pour elles). Même durée de vie que la carte des charges : elle vaut pour la coupure qu'elle suit.
  // Elle vient APRÈS la carte des charges (`aUneCharge` : la personne a une charge à reprendre) : seulement une fois celle-ci répondue « Oui » ; un « Non, comme
  // d'habitude » vaut pour tout le retour, la carte des figures ne se pose pas. Sans charge au programme, elle vient directement.
  var CLE_REPRISE_FIGURES = 'reprise_figures';
  function reponseDesFigures(profil) {
    var c = profil && profil.cartes_semaine, r = c && typeof c === 'object' ? c[CLE_REPRISE_FIGURES] : null;
    if (!r || racine.THMoteur.REPONSES_DE_FIGURE.indexOf(r.r) < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(r.le)) return null;
    return { r: r.r, le: r.le, figures: (Array.isArray(r.figures) ? r.figures : []).filter(function (s) { return typeof s === 'string' && !!s; }) };
  }
  function figuresAProposer(profil, coupure, aUneCharge) {
    if (!profil || !coupure || racine.THMoteur.coachSeTait(profil.intention)) return false;
    var f = reponseDesFigures(profil);
    if (f && f.le > coupure.avant) return false;
    // 24/12/2026 — la réponse aux charges d'abord : un « Non » vaut pour tout le retour, même quand plus aucune charge ne reste à doser (`aUneCharge` suit la coupure).
    var r = reponsePourLaCoupure(profil, coupure);
    return r !== null ? r.r === 'oui' : !aUneCharge;
  }
  // La réponse qui vaut pour CETTE figure (`{ r, le }`), ou `null` : pas de réponse, ou la carte ne la nommait pas.
  function reponsePourLaFigure(profil, slug) {
    var f = reponseDesFigures(profil);
    return f && f.figures.indexOf(slug) >= 0 ? { r: f.r, le: f.le } : null;
  }

  // 197 — 65 ans et plus, lu sur `date_naissance` : `true`, `false`, ou `null` (pas de date : rien de deviné). La borne est celle du moteur.
  function plus65DuProfil(profil, aujourdhui) {
    return racine.THMoteur.plusDe65Ans(age((profil || {}).date_naissance, aujourdhui));
  }

  // 26/12/2026 — ce que `Modele.pasDOffice` lit de la personne : débutant, 65 ans et plus, un but qui travaille des figures. `p` : un profil, ou l'entrée du générateur (`plus65` déjà lu).
  function quiPourLeCoach(p, aujourdhui) {
    var x = p || {};
    return { debutant: estDebutant(x), plus65: x.plus65 === true || (!!x.date_naissance && plus65DuProfil(x, aujourdhui || new Date()) === true), habiletes: racine.THModele.specialiteDe(x.objectif).habiletes === true };
  }

  // « Depuis le 29 sept. » : la date de la dernière déclaration, au format de
  // la voix (`THModele.quand` sans référence : toujours la date, jamais
  // « mardi » — la ligne se relit des semaines plus tard).
  function depuisPhase(profil) {
    var d = profil && profil.phase_depuis;
    if (!d || !racine.THModele) return null;
    var q = racine.THModele.quand(d);
    return q ? 'Depuis ' + q : null;
  }

  // ══ LE RAPPEL DE PHASE (MOTEUR §9.16, 60-2b) ═════════════════════════════
  //
  // Une phase se déclare, puis elle dure : la plupart vont de 8 à 16 semaines. Au
  // bout de 6 semaines, on la redemande — par un bandeau, sans question (§20.2).
  // `phase_confirmee_le` est la date de la dernière réponse (le questionnaire, le
  // Profil, le bandeau lui-même) ; à défaut, `phase_depuis`. Sans phase déclarée
  // (`profiles.phase` vide : « maintien » par défaut), rien à confirmer.
  var RAPPEL_PHASE_JOURS = 42;

  // Le numéro du jour CALENDRIER LOCAL d'un instant (Date, ISO complet ou date
  // seule `AAAA-MM-JJ`), ou `null` s'il est illisible. Comme `quand` : l'écart se
  // compte en jours du calendrier, pas en heures — 42 jours à cheval sur un
  // changement d'heure valent 42 jours, pas 41 jours et 23 h.
  function jourCalendaire(v) {
    if (v === null || v === undefined || v === '') return null;
    var d = v instanceof Date ? v : new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) + 'T00:00:00' : v);
    if (isNaN(d.getTime())) return null;
    return racine.THModele.numeroDuJourDe(d);
  }

  // 60-4 — Les jours CALENDAIRES écoulés depuis un instant (Date, ISO ou date seule) jusqu'à `aujourdhui` : la carte
  // « Passer en cycles » compte 21 jours après la création du programme (`programme_construit_le`). `null` si l'un
  // des deux est illisible ; négatif si `depuis` est dans le futur.
  function joursDepuis(depuis, aujourdhui) {
    var d = jourCalendaire(depuis);
    var a = jourCalendaire(aujourdhui === undefined ? new Date() : aujourdhui);
    return d === null || a === null ? null : a - d;
  }

  // 137 (MOTEUR §9.22, décision du 22/10/2026) — « PAS MAINTENANT » VAUT POUR CE PROGRAMME-LÀ. La carte « Passer en
  // cycles » est déjà vue quand `carte_cycles_le` existe ET n'est pas antérieure à `programme_construit_le`
  // (comparées comme des instants) : un programme reconstruit réécrit `programme_construit_le`, et le refus d'avant
  // ne vaut plus. Sans refus : jamais vue. Un refus sans date de programme lisible : vue (la règle d'avant).
  function carteCyclesDejaVue(profil) {
    var p = profil || {};
    if (!p.carte_cycles_le) return false;
    var refus = new Date(p.carte_cycles_le).getTime();
    var construit = p.programme_construit_le ? new Date(p.programme_construit_le).getTime() : NaN;
    if (isNaN(refus) || isNaN(construit)) return true;
    return refus >= construit;
  }

  // Vrai quand une phase est DÉCLARÉE et que sa dernière confirmation date de
  // 42 jours calendaires ou plus. Faux sans date lisible, avec une date dans le
  // futur, ou sans phase déclarée. `aujourdhui` : l'horloge, passée pour les tests.
  function rappelDePhase(profil, aujourdhui) {
    var p = profil || {};
    if (PHASES_EN_BASE.indexOf(p.phase) < 0) return false;
    var depuis = jourCalendaire(p.phase_confirmee_le || p.phase_depuis);
    var auj = jourCalendaire(aujourdhui === undefined ? new Date() : aujourdhui);
    if (depuis === null || auj === null) return false;
    return auj - depuis >= RAPPEL_PHASE_JOURS;
  }

  // « Sèche depuis le 28 sept. » : la phase, puis la date où elle a été déclarée
  // (`phase_depuis`, par le formateur de la voix `quand`). Sans cette date — une
  // phase posée par le questionnaire sur un profil qui n'en avait pas —, la phase
  // seule : on ne ment pas sur un « depuis ».
  function phraseRappelDePhase(profil) {
    var p = profil || {};
    if (PHASES_EN_BASE.indexOf(p.phase) < 0) return null;
    var nom = libelleDe(PHASES, p.phase);
    var q = p.phase_depuis && racine.THModele ? racine.THModele.quand(p.phase_depuis) : '';
    return q ? nom + ' depuis ' + q : nom + '.';
  }

  // LE GEL (MOTEUR §9.16) : la phase d'une séance se lit UNE fois et ne bouge
  // plus. `gel` : `{ seanceId, phase }`, le gel en cours ou `null` ; `sauvee` :
  // la phase gelée relue du disque pour cette séance (rechargement), ou `null`.
  // Même séance : le gel reste, quoi que dise le profil. Autre séance : la
  // phase sauvée, sinon celle du profil maintenant.
  function phaseGelee(gel, seanceId, sauvee, profil) {
    if (gel && gel.seanceId === seanceId) return gel;
    return { seanceId: seanceId, phase: PHASES_EN_BASE.indexOf(sauvee) >= 0 ? sauvee : phaseDe(profil) };
  }

  // L'OBJECTIF EFFECTIF d'un profil (MOTEUR §9.16, 60-2b) : l'une des quatre
  // valeurs de la contrainte `profiles_objectif_ok`, sinon `null` — « sans
  // réponse ». PAS de défaut, contrairement à la phase : un vide est une réponse
  // (rien n'est supposé), et le fondement des paris le dit tel quel.
  function objectifDe(profil) {
    var v = profil && profil.objectif;
    return dansLaListe(OBJECTIFS, v) ? v : null;
  }
  // 13/12/2026 (décision d'Aurélien du 11/12, 22 h 51) — « sans objectif » n'existe plus pour CONSTRUIRE : une personne sans objectif répondu
  // (`objectifDe` rend `null`) reçoit un programme Muscle (hypertrophie). Le profil ne change pas (rien n'est écrit) ; seule la construction lit ceci.
  var OBJECTIF_PAR_DEFAUT = 'muscle';
  function objectifPourConstruire(profil) { return objectifDe(profil) || OBJECTIF_PAR_DEFAUT; }


  // ══ 225 — LES OBJECTIFS EN ENTRETIEN ═════════════════════════════════════════════════════════════════════════════════
  // `profiles.objectif` reste l'objectif PRINCIPAL (79 lecteurs, aucun ne change). `profiles.objectifs_entretien` (text[], v2_129) en
  // ajoute jusqu'à trois qu'on ENTRETIENT : 1 à 3 séries dures par semaine, l'intensité gardée (Spiering 2021). UNE seule fonction les
  // lit — `objectifsDe` : le générateur, le plan et l'écran passent par elle. Jamais le principal ; « Force et muscle » (`les_deux`)
  // contient déjà force ET muscle. Colonne absente ou illisible : `[]`, rien ne change.
  var ENTRETIEN_CLES = ['force', 'muscle', 'calisthenie', 'forme'];
  var ENTRETIEN_MAX = 3;
  var ENTRETIEN_SERIES_MAX = 3;      // « 1 à 3 séries dures » par objectif en entretien (Spiering 2021) : lu par le générateur ET par la phrase de l'écran
  function entretienValide(liste, principal) {
    var sortie = [];
    (Array.isArray(liste) ? liste : []).forEach(function (c) {
      if (typeof c !== 'string' || ENTRETIEN_CLES.indexOf(c) < 0 || sortie.indexOf(c) >= 0) return;
      if (c === principal) return;
      if (principal === 'les_deux' && (c === 'force' || c === 'muscle')) return;
      if (sortie.length < ENTRETIEN_MAX) sortie.push(c);
    });
    return sortie;
  }
  function objectifsDe(profil) {
    var p = profil || {};
    return entretienValide(p.objectifs_entretien, objectifDe(p));
  }
  // Les puces proposées sous le principal : les quatre, moins celles que le principal couvre déjà.
  function optionsEntretien(profil) {
    var principal = objectifDe(profil);
    return OBJECTIFS.filter(function (o) { return o.cle !== 'les_deux' && entretienValide([o.cle], principal).length === 1; });
  }
  function basculerEntretien(liste, cle, principal) {
    var l = entretienValide(liste, principal), i = l.indexOf(cle);
    if (i >= 0) { l.splice(i, 1); return l; }
    return entretienValide(l.concat([cle]), principal);
  }
  function resumeDesEntretiens(profil) {
    var l = objectifsDe(profil);
    return l.length ? l.map(function (c) { return libelleDe(OBJECTIFS, c); }).join(', ') : 'Aucun';
  }

  // LE GEL de l'objectif, jumeau de `phaseGelee` : lu UNE fois et gelé pour la
  // séance (MOTEUR §9.16, I40). `gel` : `{ seanceId, objectif }` ou `null` ;
  // `sauvee` : l'objectif gelé relu du disque pour cette séance. ⚠️ `null` est une
  // valeur LÉGITIME (« sans réponse ») : `undefined` seul veut dire « rien de
  // sauvé » (séance gelée avant 60-2b) — alors, l'objectif du profil maintenant.
  function objectifGele(gel, seanceId, sauvee, profil) {
    if (gel && gel.seanceId === seanceId) return gel;
    var gardee = sauvee === null || (sauvee !== undefined && dansLaListe(OBJECTIFS, sauvee));
    return { seanceId: seanceId, objectif: gardee ? sauvee : objectifDe(profil) };
  }

  // ── LA SECTION « TA PHASE », À CÔTÉ DU RYTHME ────────────────────────────
  //
  // Le même composant et la même écriture que « Ton rythme » (`ecrire` =
  // `ecrireProfil`, local d'abord puis la file du profil). Elle existe aussi
  // en Entretenir : la phase est un fait sur l'utilisateur, pas un réglage du
  // moteur de charge. Choisir écrit `phase`, `phase_depuis` ET `phase_confirmee_le` (maintenant).
  // `maintenant` : l'horloge, passée pour les tests.
  function sectionPhase(profil, ecrire, maintenant, note) {
    var p = profil || {};
    var valeur = PHASES_EN_BASE.indexOf(p.phase) >= 0 ? p.phase : 'inconnue';
    return {
      titre: 'Ma phase',
      aide: 'Ce que tu vises en ce moment. Je l’enregistre avec chaque séance.',
      segment: {
        options: PHASES,
        valeur: valeur,
        deuxColonnes: true,
        surChoix: function (v) {
          var quand = typeof maintenant === 'function' ? maintenant() : new Date();
          // 60-2c : la MÊME préparation que le questionnaire — un seul endroit dit ce
          // qu'une réponse sur la phase écrit. TOUTE réponse est une confirmation
          // (`phase_confirmee_le`, que lit le rappel de phase) ; re-toucher la phase déjà
          // choisie ne fait que cela (`phase_depuis`, le début de cette phase, ne repart pas
          // de zéro) ; « Je ne sais pas » écrit le vide.
          ecrire(preparerChamps(p, { phase: v }, quand));
        }
      },
      // Une phase vide ne dit pas « depuis » : elle dit ce que le coach en fait.
      // 189 — la fin d'une « série de moins » se dit ici : « Tes séries reviennent à ta routine. »
      // 256 (D5) — une phase posée sans date de début n'a pas de « Depuis… » : jamais le mot « null », et pas de pied du tout s'il est vide.
      pied: [PHASES_EN_BASE.indexOf(p.phase) >= 0 ? depuisPhase(p) : LIBELLE_PHASE_VIDE, note].filter(Boolean).join(' ') || null
    };
  }

  // La ligne d'un réglage à choix (le coach, mon rythme, ma phase) : son titre, le choix du moment. Toucher ouvre la section entière.
  function ligneDuReglage(section, ouvrir) {
    return { libelle: section.titre, valeur: libelleDe(section.segment.options, section.segment.valeur), facultatif: true, surChoix: ouvrir };
  }

  // `profiles_rythme_borne` : 1 à 14 séances, 10 à 300 minutes. Les durées
  // proposées sont un sous-ensemble sensé de l'intervalle — une durée VISÉE ne
  // se règle pas à la minute.
  var SEANCES_MIN = 1, SEANCES_MAX = 14;
  var DUREES = [30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300];

  function libelleDe(liste, cle) {
    if (cle === null || cle === undefined || cle === '') return null;
    for (var i = 0; i < liste.length; i++) if (liste[i].cle === cle) return liste[i].libelle;
    return null;
  }

  // ── L'identité affichée ──────────────────────────────────────────────────

  function initiale(pseudo) {
    var s = String(pseudo === null || pseudo === undefined ? '' : pseudo).trim();
    return s ? s.charAt(0).toUpperCase() : '?';
  }

  // L'âge en années révolues. `aujourdhui` est passé, jamais lu d'une horloge
  // interne : un module pur ne connaît pas l'heure, et c'est ce qui le rend
  // testable.
  function age(dateNaissance, aujourdhui) {
    if (!dateNaissance) return null;
    var d = dateNaissance instanceof Date ? dateNaissance : new Date(String(dateNaissance) + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    var ref = aujourdhui instanceof Date ? aujourdhui : new Date(aujourdhui);
    if (isNaN(ref.getTime())) return null;
    var n = ref.getFullYear() - d.getFullYear();
    var m = ref.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && ref.getDate() < d.getDate())) n--;
    return n >= 0 && n < 130 ? n : null;
  }

  // « 98 kg · 182 cm · 28 ans » — et ce qui manque ne laisse pas de trou.
  // Un profil neuf rend une chaîne VIDE plutôt qu'une suite de tirets : un champ
  // vide est un état, pas une erreur, et le bandeau n'a pas à l'annoncer trois
  // fois de suite.
  function sousTitre(profil, poidsKg, aujourdhui) {
    var p = profil || {};
    var bouts = [];
    if (poidsKg !== null && poidsKg !== undefined && isFinite(poidsKg)) {
      bouts.push(racine.THModele.kgTexte(poidsKg));
    }
    var a = age(p.date_naissance, aujourdhui);
    if (a !== null) bouts.push(a + ' ans');
    return bouts.join(' · ');
  }

  // ── Navigation PR 2 (20/12/2026) — le graphique de « Mes chiffres » ─────────────────────────────────────────────────────────
  //
  // Barres par semaine, comme Hevy : la DURÉE ou le VOLUME des dernières semaines, une bascule. Les chiffres viennent de
  // `faits.chiffresParSemaine` (rien ne se calcule dans l'écran) ; ici on ne fait que les mettre en mots, par les formateurs uniques
  // de `modele.js`. `mode` : une clé de `MODES_DU_GRAPHIQUE`. Reps n'y est pas : aucune source unique des reps par semaine n'existe.
  var SEMAINES_DU_GRAPHIQUE = 10;
  var MODES_DU_GRAPHIQUE = [
    { cle: 'duree', libelle: 'Durée', champ: 'duree_min' },
    { cle: 'volume', libelle: 'Volume', champ: 'volume_kg' }
  ];
  function vueDesChiffres(semaines, mode) {
    var M = racine.THModele;
    var m = MODES_DU_GRAPHIQUE.filter(function (x) { return x.cle === mode; })[0] || MODES_DU_GRAPHIQUE[0];
    var liste = semaines || [];
    function texte(v) { return m.cle === 'duree' ? M.dureeEnMinutes(v) : M.tonnesTexte(v); }
    var max = 0;
    liste.forEach(function (w) { if ((Number(w[m.champ]) || 0) > max) max = Number(w[m.champ]); });
    var derniere = liste.length ? liste[liste.length - 1] : null;
    var avec = liste.filter(function (w) { return (Number(w[m.champ]) || 0) > 0; }).length;
    return {
      mode: m.cle,
      boutons: MODES_DU_GRAPHIQUE.map(function (x) { return { cle: x.cle, libelle: x.libelle }; }),
      // Rien à dessiner sans une seule semaine non vide : la carte le dit au lieu d'un graphique plat.
      vide: avec === 0,
      valeur: derniere ? texte(Number(derniere[m.champ]) || 0) : '',
      legende: 'cette semaine \u00b7 ' + liste.length + ' dernières semaines',
      barres: liste.map(function (w, i) {
        var v = Number(w[m.champ]) || 0;
        return { part: max > 0 ? v / max : 0, texte: texte(v), etiquette: i % 3 === 0 ? M.jourDit(w.lundi) : '' };
      })
    };
  }

  // ── Navigation PR 2 — « Voir comme les autres me voient » ──────────────────────────────────────────────────────────────────────────────
  //
  // Ce que chaque cercle voit de MON profil, LU sur les règles du social (`Social.voitLeCalendrier`, `Social.voitLeDetail` : la même
  // source que le profil d'un ami ; SOCIAL-V1 §1) et jamais recopié ; plus la liste de ce qui ne part JAMAIS. Lecture seule, rien n'est écrit.
  // `ctx` : `comptePrive` (la colonne, `comptePrive(profil)`), `apercuInconnus` (`apercuInconnusDe(profil)`, le réglage que lit Découvrir), `jeu` (le jeu est visible : le niveau se montre). `S` : le module social.
  var FACETTES_DU_PROFIL = [
    { texte: 'Mon pseudo et mon blason', voit: function () { return true; } },
    { texte: function (c) { return 'Mes séances partagées, dans Découvrir : ' + apercuInconnusEnMots(c.apercuInconnus); },
      voit: function (S, c, ctx) { return !ctx.comptePrive && c === S.INCONNU; } },
    { texte: 'Ma bio', voit: function (S, c) { return S.voitLeCalendrier(c); } },
    { texte: 'Mon niveau du jeu', jeu: true, voit: function (S, c) { return S.voitLeCalendrier(c); } },
    { texte: 'Le fil de mes séances : titre, date, records avec leur charge, tonnage', voit: function (S, c) { return S.voitLeCalendrier(c); } },
    { texte: 'Mon calendrier : les jours, un résumé au toucher', voit: function (S, c) { return S.voitLeCalendrier(c); } },
    { texte: 'Le détail de mes séances : exercices, séries, charges', voit: function (S, c) { return S.voitLeDetail(c); } }
  ];
  var JAMAIS_VISIBLE = [
    'Mon poids, mes mensurations et mes photos',
    'Mes statistiques et mes bilans',
    'Mes notes et mon ressenti',
    'Les réglages du coach'
  ];
  function apercuDeMonProfil(ctx, S) {
    var c = ctx || {};
    var cercles = [
      { cle: 'inconnu', titre: 'Quelqu’un qui ne me suit pas', cercle: S.INCONNU },
      { cle: 'suivi', titre: 'Un abonné accepté', cercle: S.SUIVI },
      { cle: 'mutuel', titre: 'Un abonné que je suis aussi', cercle: S.MUTUEL }
    ].map(function (x) {
      return { cle: x.cle, titre: x.titre, voit: FACETTES_DU_PROFIL.filter(function (f) {
        return (!f.jeu || c.jeu) && f.voit(S, x.cercle, c);
      }).map(function (f) { return typeof f.texte === 'function' ? f.texte(c) : f.texte; }) };
    });
    return {
      titre: 'Ce que voient les autres',
      phraseCompte: c.comptePrive
        ? 'Compte privé : on ne te suit qu’avec ton accord.'
        : 'Compte ouvert : un abonnement est accepté tout de suite.',
      cercles: cercles,
      jamais: JAMAIS_VISIBLE.slice()
    };
  }

  // ── Le résumé d'une ligne de chaque groupe du Profil (213) ───────────────
  //
  // Un fait d'affichage, rien d'une décision du coach : les libellés des réglages tels que le Profil les montre.
  // `ctx` : `poids` (« 96,8 kg » ou null), `routines` (le nombre ; `null` tant que la bibliothèque n'est pas lue : rien ne s'affiche, F6), `email`, `pages` (les titres des pages d'« À propos »).
  function resumesDesGroupes(profil, ctx) {
    var p = profil || {};
    var c = ctx || {};
    function lie(bouts) { return bouts.filter(Boolean).join(' \u00B7 '); }
    var coach = p.intention === 'entretien'
      ? libelleDe(INTENTIONS, 'entretien')
      : lie([libelleDe(OBJECTIFS, objectifDe(p)), libelleDe(RYTHMES, rythmeDe(p)), libelleDe(PHASES, phaseDe(p))]);
    // F6 — « pas encore lu » n'est pas « zéro » : un fait n'est pas affiché avant d'être connu.
    var n = c.routines === null || c.routines === undefined ? null : c.routines;
    var age_ = age(p.date_naissance, new Date());
    return {
      'Mon coach': coach || 'À régler',
      'Mon programme': n === null ? '' : n ? n + (n > 1 ? ' routines' : ' routine') : 'Aucune routine',
      'Moi': lie([p.username, c.poids, age_ !== null ? age_ + ' ans' : null]) || 'À renseigner',
      'Mon compte': c.email || 'Connexion, suppression',
      'Mes données': 'Importer de Hevy ou Strong \u00B7 Exporter',
      'À propos': (c.pages || []).join(' \u00B7 ')
    };
  }

  // ── Les trois chiffres du bandeau ────────────────────────────────────────
  //
  // Séances, séries, années d'historique. Comptés sur ce qu'on a en local, donc
  // exacts hors ligne — et « années » se compte de la PREMIÈRE séance à
  // aujourd'hui, pas sur le calendrier : quelqu'un qui a commencé en décembre
  // 2023 n'a pas « 3 ans » en janvier 2026.
  // PR 6 de la consolidation (décision du 02/10/2026) — `series` : les
  // SÉRIES DE TRAVAIL, sur la règle unique (`THSemaine.compteSeriesTravail`,
  // `exercices` = le catalogue). Le KPI comptait toutes les lignes, chauffes
  // comprises : un chiffre que le reste de l'app calcule autrement. `lignes` :
  // toutes les lignes, pour ce qui dit ce qui sera EFFACÉ (la suppression du
  // compte) — une autre question.
  function statsDe(seances, series, aujourdhui, exercices) {
    var liste = seances || [];
    var plusAncienne = null;
    liste.forEach(function (s) {
      if (!s || !s.debut) return;
      var d = new Date(s.debut);
      if (isNaN(d.getTime())) return;
      if (!plusAncienne || d < plusAncienne) plusAncienne = d;
    });
    var annees = null;
    if (plusAncienne) {
      var ref = aujourdhui instanceof Date ? aujourdhui : new Date(aujourdhui);
      if (!isNaN(ref.getTime())) {
        var jours = (ref - plusAncienne) / 86400000;
        annees = jours > 0 ? jours / 365.25 : 0;
      }
    }
    return { seances: liste.length, series: racine.THSemaine.compteSeriesTravail(series || [], exercices),
             lignes: (series || []).length, annees: annees, depuis: plusAncienne };
  }

  // « 3 ans », « 8 mois », « 1 mois ». Sous l'année, les mois disent quelque
  // chose ; au-delà, ils n'ajoutent rien.
  function libelleAnciennete(annees) {
    if (annees === null || annees === undefined || !isFinite(annees)) return '—';
    if (annees < 1) {
      if (annees * 12 < 1) return '<\u00a01 mois';   // 23/12/2026 (L23) : le premier jour n'est pas « 1 mois »
      var mois = Math.round(annees * 12);
      return mois <= 1 ? '1 mois' : mois + ' mois';
    }
    var n = Math.floor(annees);
    return n + ' an' + (n > 1 ? 's' : '');
  }

  // ── LE QUESTIONNAIRE EST UNE RÈGLE DE ROUTAGE (ECRAN-PROFIL §4 bis) ──────
  //
  // 60-2a — IL REMPLACE L'ANCIENNE RÈGLE (`doitOuvrirProfil`, retirée). Ce n'est plus `onboarding_completed`
  // (« profil vu », déjà vrai chez les quatre comptes existants) qui décide,
  // mais `questionnaire_fait_le` : vide tant que la personne n'est pas arrivée
  // au récapitulatif (QUESTIONNAIRE-COACH-V2 §2).
  //
  // ⚠️ TROIS ÉTATS, PAS DEUX — la leçon de l'ancienne règle, gardée :
  //   `null`      → la base dit qu'il n'a jamais été rempli → on l'ouvre ;
  //   une date    → rempli → on ouvre ce que l'URL demande ;
  //   ABSENT      → on ne sait pas : profil pas encore chargé, cache d'avant la
  //                 colonne, premier démarrage hors ligne, ligne partielle écrite
  //                 sans réseau. **On n'ouvre pas un questionnaire sur une
  //                 supposition.**
  //
  // Une lecture lâche (`!profil.questionnaire_fait_le`) confondrait le troisième
  // cas avec le premier, et un compte qui a trois ans d'historique rouvrirait
  // le questionnaire à chaque démarrage hors ligne.

  // Le questionnaire n'est pas terminé — ce que le bandeau de Saisie et la ligne
  // du Profil lisent, tant qu'il ne l'est pas : la même règle à trois états, sans
  // la mémoire de l'appareil.
  function questionnaireAFaire(profil) {
    return !!profil && Object.prototype.hasOwnProperty.call(profil, 'questionnaire_fait_le') &&
      profil.questionnaire_fait_le === null;
  }

  // ── Ce qu'on a le DROIT d'écrire ─────────────────────────────────────────
  //
  // ⚠️ LISTE BLANCHE, PAS LISTE NOIRE. `profiles` porte `is_admin`, `tier` et
  // `tier_awarded_at`, qu'un trigger SECURITY DEFINER
  // (`protect_privileged_profile_columns`) remet à leur valeur d'avant pour un
  // non-admin. Les envoyer ne casserait rien — elles seraient silencieusement
  // ignorées — mais envoyer une colonne qu'on sait refusée est une écriture qui
  // ment sur son effet. Elle porte aussi `xp_high_water_mark`, `friend_code` et
  // les six réglages de visibilité : c'est du social, et rien ici ne les touche.
  var CHAMPS_ECRITS = ['username', 'bio', 'sexe', 'date_naissance',
                       'anciennete', 'intention',
                       // 272 (v2_143) — `debutant_fin` (date, posée UNE fois : la sortie précoce du statut débutant) et `anciennete_choisie_le` (date : le dernier choix explicite de l'ancienneté).
                       'debutant_fin', 'anciennete_choisie_le',
                       'rythme_progression', 'phase', 'phase_depuis', 'lest_reponse', 'lest_reponse_le',
                       // 127 (v2_099, MOTEUR §9.17 bis) — la réponse à la carte « marche suivante », par exercice de
                       // départ (`{ slug: { r, le, aide } }`). FACULTATIVE en lecture et en écriture tant que la migration
                       // n'est pas lancée (`COLONNES_FACULTATIVES`, donnees.js).
                       'marche_reponses',
                       // 131 (v2_101, ECRAN §3 ter.5) — « Je ne sais plus » : les groupes (« slug:colonne ») que la
                       // carte « Ce qui manque à tes séances » ne propose plus, pour de bon.
                       'completer_refus',
                       'materiel',
                       'seances_par_semaine', 'duree_seance_min',
                       // 60-2a (v2_065) — le questionnaire du coach. `zone_force_reponse*` n'y
                       // est PAS : ni écrite ni lue (SCHEMA-REEL).
                       'objectif', 'objectif_depuis', 'priorites', 'temps_reponse',
                       'historique_declare', 'phase_confirmee_le', 'questionnaire_fait_le',
                       // 60-3 — l'écran 8 (« Ton programme ») : `deduit`, `moi`, et depuis 60-4
                       // `construis` (CHECK `deduit` · `moi` · `construis`, relevé au schéma le 08/10).
                       'programme_choix',
                       // 60-4 (v2_066) — le programme construit (QUESTIONNAIRE-COACH-V2 §5 bis) : la
                       // zone à ménager (colonne ignorée depuis le 11/12/2026), les exercices écartés, le
                       // dossier du programme construit et sa date, la date de la carte « Passer en
                       // cycles ». Leurs bornes sont celles des CHECK (`preparerChamps`) : un 23514
                       // bloquerait l'envoi de TOUT le profil.
                       'zones_raides', 'exercices_ecartes', 'programme_construit_dossier',
                       'programme_construit_le', 'carte_cycles_le',
                       // 64B (v2_068) — l'interrupteur du jeu (JEU-V1 §9.1).
                       'jeu_actif',
                       // 87 (v2_078) — le compte privé, et le niveau et le titre du jeu que l'app publie
                       // (`publierJeu`, app.js) : l'affichage social seulement, jamais relus par le jeu.
                       'compte_prive', 'jeu_niveau', 'jeu_titre',
                       // 24/12/2026 — le titre choisi (`Insolites.titrePorte`), ou `null` : celui du niveau.
                       'titre_actif',
                       // 104 (v2_086, NOT NULL DEFAULT '{}', au plus 200) — les bilans déjà annoncés ('2026',
                       // '2026-ete', '2026-09') : l'annonce ne revient pas sur un autre appareil (BILANS-V1).
                       // Colonne FACULTATIVE (`Donnees`) : absente en base, le profil se lit et s'écrit sans elle.
                       'bilans_annonces',
                       // 108 (v2_088) — ma salle (MOTEUR §10 bis). FACULTATIVE en lecture et en écriture tant que
                       // la migration n'est pas lancée (`COLONNES_FACULTATIVES`, donnees.js).
                       'ma_salle',
                       // 160 (v2_112) — l'accord à « Demander au coach » (timestamptz) : écrit une fois, relu. FACULTATIVE.
                       'assistant_accord_a',
                       // 188-1 (v2_118, NOT NULL DEFAULT '{}', un objet) — les réponses aux cartes de la semaine :
                       // `{ cle: { r: 'oui'|'non', le: 'AAAA-MM-JJ', refus: n } }`. FACULTATIVE (comme `marche_reponses`).
                       'cartes_semaine',
                       // 195 (v2_125, jsonb NULL) — le départ de la calisthénie : `{ tractions, pompes, dips, pistol, le }`. FACULTATIVE.
                       'depart_calisthenie',
                       // 225 (v2_129) — les objectifs ENTRETENUS en plus du principal (text[] NULL) ; FACULTATIVE (`COLONNES_FACULTATIVES`).
                       'objectifs_entretien',
                       // 242 (v2_131, jsonb NOT NULL DEFAULT '{}') — les notes d'exercice : `{ slug: { texte, a } }` (la note épinglée, modifiée par la
                       // personne) ou `{ slug: { masquee: <id de la série>, a } }` (« Ne plus afficher »). FACULTATIVE (`COLONNES_FACULTATIVES`).
                       'notes_exercices',
                       // 250 (v2_137, timestamptz NULL) — « Lire mes notes » (L9) : l'accord (NULL : pas d'accord, ou retiré) et la question posée
                       // (« Oui » ou « Non merci », elle ne revient jamais). FACULTATIVES (`COLONNES_FACULTATIVES`).
                       'notes_ia_accord_a', 'notes_ia_question_a',
                       // 11/12/2026 — « Parler au coach » : l'accord (timestamptz NULL, NULL = pas d'accord). FACULTATIVE (`COLONNES_FACULTATIVES`) :
                       // absente en base tant que la migration (Claude.ai) n'est pas passée, le profil se lit et s'écrit sans elle.
                       'coach_parler_accord_a',
                       // 30/12/2026 (`v2_212`) — l'accord pour les mesures du corps ; `mesures_retrait_a` n'y est pas : la base seule l'écrit.
                       'mesures_accord_a', 'mesures_question_a',
                       // 12/12/2026 — le contrat Winter Arc (jsonb NULL, v2_159) : `{ debut, mouvements, phrase }` ; NULL = pas de défi.
                       // FACULTATIVE (`COLONNES_FACULTATIVES`). Écrite par la file du profil seulement (`poserProfil`).
                       'winter_arc',
                       // 17/12/2026 — ce que la personne passe dans « Ton année » de son carnet corporel (jsonb NULL, v2_132) : `{ poids, mensurations }`
                       // (booléens) ; NULL = rien (le défaut). FACULTATIVE (`COLONNES_FACULTATIVES`). Écrite par `poserProfil` seulement.
                       'bilan_corps',
                       // 13/12/2026 — « Comment veux-tu travailler tes muscles ? » (text NULL, v2_profiles_volume_programme, CHECK leger · standard ·
                       // charge) : lue par la construction du programme en Muscle (`THCibles`, réglage de volume). FACULTATIVE (`COLONNES_FACULTATIVES`).
                       'volume_programme',
                       // 14/12/2026 — la figure VISÉE (text NULL, un slug du catalogue, ex. `muscle_up`) : posée à un toucher dans « Parler au coach », retirée
                       // par `null`. FACULTATIVE (`COLONNES_FACULTATIVES`) : absente en base, le profil se lit et s'écrit sans elle. Rien ne la lit encore.
                       'figure_visee',
                       // 15/12/2026 — le matériel dit exercice par exercice (jsonb NULL, v2_164) : `{ slug: { cables, halteres, pas, appoints } }`. FACULTATIVE.
                       'reglages_exercices',
                       // 23/12/2026 — ce qu'un inconnu voit de mes séances dans Découvrir (text NULL, v2_167, CHECK resume · exercices · charge). FACULTATIVE.
                       'apercu_inconnus',
                       // 23/12/2026 — « Des exercices en plus ? » : la LISTE choisie (jsonb NULL, v2_172 ; NULL = pas répondu, [] = aucun). FACULTATIVE.
                       'isolations_en_plus',
                       // 23/12/2026 — « Choisir son format de semaine » : la clé du format (text NULL, v2_191 ; NULL = le conseillé). FACULTATIVE.
                       'format_semaine',
                       // 23/12/2026 — « Enchaîner des exercices ? » : le choix et les paires séparées (jsonb NULL, v2_173 ; NULL = pas répondu). FACULTATIVE.
                       'supersets'];
  // 136 (audit du 16/10, 03 #18) — `onboarding_completed` n'est plus écrite (ni lue) : plus rien ne la décide depuis
  // 60-2a (`questionnaire_fait_le`). La colonne reste en base.

  // ⚠️ `jeu_actif` EST NOT NULL (v2_068) : un `null` serait un 23502, que la file classe définitif — et le profil part
  // en ligne ENTIÈRE à chaque envoi, il bloquerait tout. Seul un booléen part ; absent ou nul, il n'est pas envoyé (la
  // base garde sa valeur, `true` par défaut).
  var BOOLEENS_NON_NULS = ['jeu_actif', 'compte_prive'];
  // 195 — LE DÉPART DE LA CALISTHÉNIE (`profiles.depart_calisthenie`) : les quatre chiffres du questionnaire, chacun `null` quand la
  // personne ne sait pas. Tractions 0-100, pompes 0-300, dips 0-100, pistol booléen ; `le` (AAAA-MM-JJ) si présent. `null` si
  // rien d'utilisable : tout est inconnu, ou l'objet n'en est pas un.
  var DEPART_BORNES = { tractions: 100, pompes: 300, dips: 100 };
  function departCalisthenieValide(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    var o = {}, un = false;
    Object.keys(DEPART_BORNES).forEach(function (k) {
      var v = d[k];
      o[k] = typeof v === 'number' && Math.floor(v) === v && v >= 0 && v <= DEPART_BORNES[k] ? v : null;
      if (o[k] !== null) un = true;
    });
    o.pistol = typeof d.pistol === 'boolean' ? d.pistol : null;
    if (o.pistol !== null) un = true;
    o.le = typeof d.le === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.le) ? d.le : null;
    return un ? o : null;
  }
  function memeDepart(a, b) {
    var x = departCalisthenieValide(a), y = departCalisthenieValide(b);
    if (x === null || y === null) return x === y;
    return ['tractions', 'pompes', 'dips', 'pistol'].every(function (k) { return x[k] === y[k]; });
  }
  // 17/12/2026 — LE RÉGLAGE « DANS TON BILAN » (`profiles.bilan_corps`, v2_132) : `{ poids: bool, mensurations: bool }`, jamais autre chose ; `null` (rien,
  // le défaut) quand aucune des deux n'est choisie. UNE fonction, lue par l'écriture, le carnet et le bilan.
  function bilanCorpsValide(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
    var o = { poids: b.poids === true, mensurations: b.mensurations === true };
    return o.poids || o.mensurations ? o : null;
  }
  function bilanCorpsDe(profil) { return bilanCorpsValide(profil && profil.bilan_corps) || { poids: false, mensurations: false }; }
  // 12/12/2026 — LE CONTRAT WINTER ARC (`profiles.winter_arc`, BILANS-V2 delta § « Winter Arc ») : `{ debut: 'AAAA-MM-JJ', mouvements: [slugs],
  // phrase }` ; 1 à 4 mouvements sans doublon, une phrase facultative de 140 caractères au plus (la personne l'écrit, rien n'est écrit à sa
  // place). `null` si l'objet n'en est pas un : rien ne part, et `null` (colonne vidée) reste la façon d'abandonner.
  var WINTER_ARC_MOUVEMENTS_MAX = 4, WINTER_ARC_PHRASE_MAX = 140;
  function winterArcValide(w) {
    if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
    if (typeof w.debut !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(w.debut) || isNaN(Date.parse(w.debut + 'T12:00:00Z'))) return null;
    var vus = {}, mv = [];
    (Array.isArray(w.mouvements) ? w.mouvements : []).forEach(function (s) {
      if (typeof s !== 'string' || !s || vus[s] || mv.length >= WINTER_ARC_MOUVEMENTS_MAX) return;
      vus[s] = true;
      mv.push(s);
    });
    if (!mv.length) return null;
    var phrase = typeof w.phrase === 'string' ? racine.THModele.couperTexte(w.phrase.replace(/\s+/g, ' ').trim(), WINTER_ARC_PHRASE_MAX) : '';
    return { debut: w.debut, mouvements: mv, phrase: phrase };
  }
  // Le contrat d'un profil, ou `null` (pas de défi, ou une valeur illisible).
  function winterArcDe(profil) { return winterArcValide(profil && profil.winter_arc); }
  // 14/12/2026 — LA FIGURE VISÉE (`profiles.figure_visee`) : un slug du catalogue ou `null`. UNE validation, lue par l'écriture et l'accesseur.
  function figureViseeValide(s) { return typeof s === 'string' && /^[a-z0-9_]{1,60}$/.test(s) ? s : null; }
  function figureViseeDe(profil) { return figureViseeValide(profil && profil.figure_visee); }
  // 15/12/2026 (v2_164, décision d'Aurélien) — LE MATÉRIEL DIT EXERCICE PAR EXERCICE (`profiles.reglages_exercices`) : `{ slug: { cables: 1|2, halteres: 'paire'|'un', pas, appoints: [] } }`.
  // UNE validation, qui DOUBLE la contrainte `profiles_reglages_exercices_ok` (un 23514 bloquerait l'envoi de TOUT le profil) : une clé hors liste, une valeur hors bornes,
  // un slug mal formé sont écartés, jamais corrigés ; `{}` n'est pas écrit (rien à dire). Lue par l'écriture et par `reglageDeLExercice`.
  var REGLAGES_EXERCICES_MAX = 100;
  function nombreEntre(v, bas, haut) { return typeof v === 'number' && isFinite(v) && v >= bas && v <= haut; }
  function reglageValide(r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    var o = {};
    if (r.cables === 1 || r.cables === 2) o.cables = r.cables;
    if (r.halteres === 'paire' || r.halteres === 'un') o.halteres = r.halteres;
    if (nombreEntre(r.pas, 0.1, 50)) o.pas = Math.round(r.pas * 100) / 100;
    if (Array.isArray(r.appoints)) {
      var ap = [];
      r.appoints.forEach(function (a) { if (nombreEntre(a, 0.1, 10) && ap.length < 6) ap.push(Math.round(a * 100) / 100); });
      o.appoints = ap;
    }
    return Object.keys(o).length ? o : null;
  }
  function reglagesExercicesValides(v) {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'object' || Array.isArray(v)) return null;
    var sortie = {}, n = 0;
    Object.keys(v).forEach(function (slug) {
      if (n >= REGLAGES_EXERCICES_MAX || !/^[a-z0-9_]{1,80}$/.test(slug)) return;
      var r = reglageValide(v[slug]);
      if (r !== null) { sortie[slug] = r; n++; }
    });
    return sortie;
  }
  // Le réglage d'un exercice, ou `null` : ce que la personne en a dit (rien ne se devine).
  function reglageDeLExercice(profil, slug) {
    var tous = reglagesExercicesValides(profil && profil.reglages_exercices);
    return tous && typeof slug === 'string' && Object.prototype.hasOwnProperty.call(tous, slug) ? tous[slug] : null;
  }
  // 23/12/2026 — L'ACCÈS À L'IA : UNE seule source, `profiles.tier` (`member` | `premium`), posée par un administrateur, jamais par
  // la personne (un trigger la remet à sa valeur d'avant pour un non-admin). Fermé par défaut : un profil absent, un `tier` absent ou
  // inconnu ferment. Le serveur (`demander-coach`) relit la MÊME colonne : masquer un bouton ne protège rien, le refus vient de lui.
  // Concerne « Parler au coach » et le « Pourquoi » par IA ; les « pourquoi » CALCULÉS par le moteur restent pour tous.
  function accesALIA(profilLu) { return !!profilLu && profilLu.tier === 'premium'; }

  function champsEcrits(champs) {
    var src = champs || {}, sortie = {};
    CHAMPS_ECRITS.forEach(function (c) {
      if (!Object.prototype.hasOwnProperty.call(src, c)) return;
      if (BOOLEENS_NON_NULS.indexOf(c) >= 0 && typeof src[c] !== 'boolean') return;
      // 104 — `bilans_annonces` est NOT NULL et borné à 200 (CHECK, 23514 définitif pour TOUTE la ligne) : seule une
      // liste part, ramenée à ses 200 dernières périodes ; absente ou illisible, elle ne part pas (la base garde la sienne).
      if (c === 'bilans_annonces') {
        if (!Array.isArray(src[c])) return;
        sortie[c] = ajouterBilansAnnonces(src[c], []);
        return;
      }
      // 127 — les réponses à la carte « marche suivante » : un objet, jamais une liste ni un scalaire.
      if (c === 'marche_reponses') {
        var mr = src[c];
        if (mr === null || (mr && typeof mr === 'object' && !Array.isArray(mr))) sortie[c] = mr;
        return;
      }
      // 13/12/2026 — le volume : une des trois clés du CHECK, jamais autre chose (un 23514 bloquerait l'envoi de tout le profil).
      if (c === 'volume_programme') {
        if (src[c] === null || dansLaListe(VOLUMES, src[c])) sortie[c] = src[c];
        return;
      }
      // 23/12/2026 — l'aperçu pour les inconnus : une des trois clés du CHECK ou `null`, jamais autre chose.
      if (c === 'apercu_inconnus') {
        if (src[c] === null || dansLaListe(APERCUS_INCONNUS, src[c])) sortie[c] = src[c];
        return;
      }
      // 23/12/2026 — « Des exercices en plus ? » : une liste de clés connues (jsonb) ou `null`, jamais autre chose.
      if (c === 'isolations_en_plus') {
        if (src[c] === null) sortie[c] = null;
        else if (isolationsValides(src[c]) !== null) sortie[c] = isolationsValides(src[c]);
        return;
      }
      // 23/12/2026 — le format de semaine : une clé courte (le CHECK de la base) ou `null` (le conseillé).
      if (c === 'format_semaine') {
        if (src[c] === null || FORMAT_DE_CLE.test(src[c])) sortie[c] = src[c];
        return;
      }
      // 23/12/2026 — « Enchaîner des exercices ? » : `{ choix, refus }` valide ou `null`, jamais autre chose.
      if (c === 'supersets') {
        if (src[c] === null) sortie[c] = null;
        else if (supersetsValides(src[c]) !== null) sortie[c] = supersetsValides(src[c]);
        return;
      }
      // 14/12/2026 — la figure visée : un slug (lettres, chiffres, tiret bas) ou `null` (retirée) ; jamais autre chose.
      if (c === 'figure_visee') {
        if (src[c] === null || figureViseeValide(src[c]) !== null) sortie[c] = src[c];
        return;
      }
      // 15/12/2026 — le matériel exercice par exercice : l'objet validé (`{}` part : « rien de déclaré » ne s'écrit pas, `null` efface) ; jamais autre chose.
      if (c === 'reglages_exercices') {
        if (src[c] === null) sortie[c] = null;
        else { var rx = reglagesExercicesValides(src[c]); if (rx !== null) sortie[c] = Object.keys(rx).length ? rx : null; }
        return;
      }
      // 194-1 — les zones raides : une liste de clés connues (`{}` = aucune) ; jamais autre chose (le CHECK refuserait la ligne entière).
      if (c === 'zones_raides') {
        var zr = zonesRaidesValides(src[c]);
        if (zr !== null) sortie[c] = zr;
        return;
      }
      // 188-1 — les réponses aux cartes de la semaine : un objet (NOT NULL côté base), jamais une liste ni un scalaire.
      if (c === 'cartes_semaine') {
        var cs = src[c];
        if (cs && typeof cs === 'object' && !Array.isArray(cs)) sortie[c] = cs;
        return;
      }
      // 242 — les notes d'exercice : un objet (NOT NULL côté base), jamais une liste ni un scalaire.
      if (c === 'notes_exercices') {
        var ne = src[c];
        if (ne && typeof ne === 'object' && !Array.isArray(ne)) sortie[c] = ne;
        return;
      }
      // 195 — le départ de la calisthénie : un objet borné (`departCalisthenieValide`), sinon rien ne part.
      if (c === 'depart_calisthenie') {
        var dc = src[c];
        if (dc === null) sortie[c] = null;
        else { var dv = departCalisthenieValide(dc); if (dv !== null) sortie[c] = dv; }
        return;
      }
      // 225 — les objectifs en entretien : une liste de clés connues (le CHECK refuserait la ligne ENTIÈRE sinon), au plus 3.
      if (c === 'objectifs_entretien') {
        if (src[c] === null) sortie[c] = null;
        else if (Array.isArray(src[c])) sortie[c] = entretienValide(src[c], src.objectif);
        return;
      }
      // 131 — les refus de « Ce qui manque » : une liste de « slug:colonne », jamais autre chose.
      if (c === 'completer_refus') {
        var cr = src[c];
        if (Array.isArray(cr)) sortie[c] = cr.filter(function (x, i) { return typeof x === 'string' && x && cr.indexOf(x) === i; });
        return;
      }
      // 108 — une salle hors bornes ne part pas (elle serait refusée en 23514, et tout le profil avec elle).
      if (c === 'ma_salle') {
        var s = salleValide(src[c]);
        if (s !== undefined) sortie[c] = s;
        return;
      }
      // 17/12/2026 — le réglage « Dans ton bilan » : `null` = rien ; un objet part réduit à ses deux booléens (aucun choix = `null`).
      if (c === 'bilan_corps') {
        if (src[c] === null || (src[c] && typeof src[c] === 'object' && !Array.isArray(src[c]))) sortie[c] = bilanCorpsValide(src[c]);
        return;
      }
      // 12/12/2026 — le contrat Winter Arc : `null` l'abandonne (rien d'autre n'est gardé) ; un objet valide part tel que borné ; le reste ne part pas.
      if (c === 'winter_arc') {
        if (src[c] === null) sortie[c] = null;
        else { var wa = winterArcValide(src[c]); if (wa !== null) sortie[c] = wa; }
        return;
      }
      // 160, 250 — Un accord à l'IA (« Demander au coach », « Parler au coach », « Lire mes notes » et sa question) : un instant (texte) OU `null`
      // (accord retiré, 23/12/2026 pour les deux premiers) ; jamais un autre type.
      if (c === 'assistant_accord_a' || c === 'coach_parler_accord_a' || c === 'notes_ia_accord_a' || c === 'notes_ia_question_a' || c === 'mesures_accord_a' || c === 'mesures_question_a') {
        if (src[c] === null || (typeof src[c] === 'string' && !isNaN(Date.parse(src[c])))) sortie[c] = src[c];
        return;
      }
      sortie[c] = src[c];
    });
    return sortie;
  }

  // ── CE QUI ATTEND D'ÊTRE ENVOYÉ (audit du 16/10/2026, prompt 116) ─────────
  //
  // ⚠️ UN GESTE N'ENVOIE QUE SES COLONNES. Avant 116, chaque geste renvoyait TOUTE la ligne en cache, et le profil
  // ne se relit qu'au démarrage : un réglage fait sur un autre appareil (ou une prévisualisation de PR, une autre
  // origine) était réécrit à son ancienne valeur par le geste suivant de l'appareil resté ouvert — Ma salle, la
  // phase, les priorités, « questionnaire rempli ». L'`upsert` de PostgREST ne touche que les colonnes reçues :
  // n'envoyer que celles du geste suffit.
  //
  // L'ATTENTE : `false` (rien n'attend), un objet `{ colonne: valeur }` — les colonnes des gestes pas encore partis,
  // FUSIONNÉES (deux gestes hors réseau partent ensemble, chacun avec ses colonnes ; le plus récent l'emporte sur une
  // même colonne) —, ou `true` : la forme d'avant 116, un simple drapeau gardé sur l'appareil, qui ne dit pas
  // quelles colonnes ont changé. Celle-là envoie la ligne entière, UNE fois (ne rien envoyer perdrait le geste).
  //
  // ⚠️ UNE COLONNE RANGÉE PAR CLÉ NE S'ENVOIE PAS TELLE QUELLE (23/12/2026, relecture, PRO-1). Une note d'exercice, un
  // réglage de matériel, une réponse à une carte sont des ENTRÉES d'un même objet : envoyer l'objet du cache effaçait
  // l'entrée posée entre-temps sur un autre appareil. L'attente retient donc aussi l'objet d'AVANT le premier geste
  // (`_avant`) ; à l'envoi, seul ce que la personne a changé depuis se pose sur la ligne lue en base
  // (`fusionnerParCle`). Sans `_avant` (attente gardée par une version d'avant) : ce qui est ici s'ajoute, rien ne s'efface.
  //
  // CE QUI EST PARTI SANS RÉPONSE (25/12/2026, delta `2026-12-25-reponses-jamais-perdues.md`). Un envoi peut arriver au serveur sans que l'app
  // l'apprenne (app fermée, réseau coupé). `_avant` ne suffit plus : revenue à sa valeur de départ, la réponse semblait inchangée et celle de
  // l'envoi restait en base. L'attente retient donc aussi ce qui est parti (`_partis`, noté AVANT l'envoi) : ce qui en diffère ici s'écrit.
  var COLONNES_PAR_CLE = ['marche_reponses', 'reglages_exercices', 'cartes_semaine', 'notes_exercices'];
  var AVANT = '_avant', PARTIS = '_partis';
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  function estObjet(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  // Une réponse datée ou une note (`{ r, le }`, `{ ou, le }`, `{ texte, a }`) se prend ENTIÈRE : mélanger la réponse
  // d'un appareil et la date de l'autre fabriquerait une réponse que personne n'a donnée.
  function seParcourt(o) { return estObjet(o) && !possede(o, 'r') && !possede(o, 'le') && !possede(o, 'a'); }
  function fusionnerObjets(base, avant, ici) {
    var a = estObjet(avant) ? avant : {}, i = estObjet(ici) ? ici : {}, out = Object.assign({}, estObjet(base) ? base : {});
    Object.keys(a).forEach(function (c) {
      if (possede(i, c)) return;
      // Seul ce qui était là avant s'en va : une réponse posée depuis sous la même clé (un autre exercice, un autre appareil) reste.
      var reste = seParcourt(a[c]) && seParcourt(out[c]) ? fusionnerObjets(out[c], a[c], {}) : {};
      if (Object.keys(reste).length) out[c] = reste; else delete out[c];
    });
    Object.keys(i).forEach(function (c) {
      if (possede(a, c) && memeValeur(a[c], i[c])) return;
      // Retirée entre-temps ailleurs, une clé à étages ne revient pas entière : seulement ce qui a changé ici.
      var etages = seParcourt(i[c]) && (seParcourt(out[c]) || (!possede(out, c) && seParcourt(a[c])));
      var fondu = etages ? fusionnerObjets(out[c], a[c], i[c]) : i[c];
      if (etages && !possede(out, c) && !Object.keys(fondu).length) return;
      out[c] = fondu;
    });
    return out;
  }
  function aFusionner(champs) { return COLONNES_PAR_CLE.some(function (c) { return possede(champs, c); }); }
  // Ce qui s'écrit : `champs` (ce qui attend), ses colonnes par clé posées sur `ligne` (la ligne lue en base).
  function fusionnerParCle(champs, ligne, attente) {
    var avant = estObjet(attente) && estObjet(attente[AVANT]) ? attente[AVANT] : {}, out = Object.assign({}, champs);
    COLONNES_PAR_CLE.forEach(function (c) {
      if (!possede(champs, c)) return;
      out[c] = [avant[c]].concat(partisDe(attente, c)).reduce(function (base, depart) { return fusionnerObjets(base, depart, champs[c]); }, ligne && ligne[c]);
    });
    return champsEcrits(out);
  }
  function partisDe(attente, c) {
    var p = estObjet(attente) && estObjet(attente[PARTIS]) ? attente[PARTIS][c] : null;
    return Array.isArray(p) ? p : [];
  }
  // L'attente, au moment où `champs` part : ses colonnes par clé s'y notent, une fois par valeur, jusqu'à la réponse du serveur (`retirerEnvoyes`).
  function noterLeDepart(attente, champs) {
    if (!estObjet(attente)) return attente;
    var out = Object.assign({}, attente);
    COLONNES_PAR_CLE.forEach(function (c) {
      if (!possede(champs, c) || partisDe(attente, c).some(function (v) { return memeValeur(v, champs[c]); })) return;
      out[PARTIS] = Object.assign({}, out[PARTIS]);
      out[PARTIS][c] = partisDe(attente, c).concat([champs[c]]);
    });
    return out;
  }
  // « ANNULER » D'UNE CARTE : les réponses de MAINTENANT, moins ce que ce geste-là avait changé (`avant` et `apres` : les réponses juste avant et juste
  // après lui). Remettre toutes les réponses d'avant effaçait en silence celle donnée entre-temps à une autre carte.
  function reponsesSansLeGeste(maintenant, avant, apres) { return fusionnerObjets(maintenant, apres, avant); }
  // `profilAvant` : la ligne locale telle qu'elle était avant ce geste.
  function fusionnerEnAttente(attente, champs, profilAvant) {
    if (attente === true) return true;
    // `avant` passe par le même filtre que ce qui s'écrit : la comparaison porte sur deux formes identiques.
    var ecrits = champsEcrits(champs), avant = champsEcrits(profilAvant), deja = estObjet(attente) ? attente : {};
    var out = Object.assign({}, deja, ecrits);
    COLONNES_PAR_CLE.forEach(function (c) {
      if (!possede(ecrits, c) || possede(deja, c) || !profilAvant) return;
      out[AVANT] = Object.assign({}, out[AVANT]);
      out[AVANT][c] = estObjet(avant[c]) ? avant[c] : {};
    });
    return Object.keys(out).length ? out : false;
  }
  // Ce qui part : les colonnes en attente (filtrées par la liste blanche), ou la ligne entière pour `true`.
  function champsEnAttente(attente, profil) {
    if (attente === true) return champsEcrits(profil);
    return champsEcrits(attente && typeof attente === 'object' ? attente : {});
  }
  // L'attente, moins ce qui vient de partir : une colonne n'en sort que si elle vaut TOUJOURS ce qui est parti — un
  // geste posé pendant l'envoi, sur la même colonne, attend le sien. `true` est rendu tel quel (l'appelant décide).
  function memeValeur(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function retirerEnvoyes(attente, envoyes) {
    if (attente === true) return true;
    if (!attente || typeof attente !== 'object') return false;
    var e = envoyes || {}, out = {};
    Object.keys(attente).forEach(function (c) {
      if (c === AVANT || c === PARTIS) return;
      if (possede(e, c) && memeValeur(attente[c], e[c])) return;
      out[c] = attente[c];
      if (COLONNES_PAR_CLE.indexOf(c) < 0) return;
      // Ce qui vient de partir est l'état d'avant du geste qui reste.
      var avant = possede(e, c) ? (estObjet(e[c]) ? e[c] : {}) : attente[AVANT] && attente[AVANT][c];
      if (avant) { out[AVANT] = out[AVANT] || {}; out[AVANT][c] = avant; }
      if (!possede(e, c) && partisDe(attente, c).length) { out[PARTIS] = out[PARTIS] || {}; out[PARTIS][c] = partisDe(attente, c); }
    });
    return Object.keys(out).length ? out : false;
  }
  // ── UN REFUS DÉFINITIF NE BLOQUE PLUS LE PROFIL (audit du 16/10/2026, 03 #6) ──
  //
  // Les bornes de l'app doublent les CHECK connus ; mais une borne qui diverge, ou un CHECK pas relevé, faisait
  // refuser l'envoi À L'IDENTIQUE à chaque départ — et tous les gestes suivants avec lui, sans un mot. Ces codes ne
  // passeront jamais tels quels : la colonne fautive quitte l'envoi, le reste part, et une phrase discrète le dit.
  // `PGRST204` (une colonne que la base n'a pas, hors colonnes facultatives) en est ; `42703` n'en est PAS : il vient
  // de la lecture qui suit l'écriture, et toutes les colonnes le recevraient — les jeter perdrait tous les gestes.
  // Ni le refus d'un pseudo (`23505`, son propre chemin : `estRefusDePseudo`), ni le RLS (`42501`, un état de
  // session) n'en sont : ils gardent leur traitement.
  // 02/12/2026 (lot D2) — « refus » se lit dans `Attente.classerLErreur` ; le profil garde SA suite (retirer la
  // colonne fautive) et n'y met pas ce qui n'est pas une colonne : une clé, une contrainte nommée, un état de session.
  var PAS_UNE_COLONNE = ['23503', '23505', '42501', '42703', '42P01', 'PGRST205', 'PGRST202', '42883', 'TH001', 'P0001', 'PGRST100'];
  function estRefusDefinitif(erreur) {
    if (!erreur) return false;
    var A = racine.THAttente || (typeof require === 'function' ? require('./attente.js') : null);
    return A.classerLErreur(erreur) === 'refus' && PAS_UNE_COLONNE.indexOf(String(erreur.code || '')) < 0;
  }
  // Le nom d'une colonne, comme le Profil la montre ; une colonne sans ligne au Profil : « un réglage ».
  var LIBELLES_COLONNES = {
    username: 'Pseudo', bio: 'Bio', sexe: 'Sexe', date_naissance: 'Date de naissance',
    anciennete: 'Ancienneté', intention: 'Progresser ou carnet', rythme_progression: 'Mon rythme', phase: 'Ma phase',
    phase_depuis: 'Ma phase', lest_reponse: 'Lest', materiel: 'Matériel', seances_par_semaine: 'Séances par semaine',
    duree_seance_min: 'Durée d’une séance', objectif: 'But d’entraînement', priorites: 'Ma priorité', temps_reponse: 'Mon temps',
    historique_declare: 'Historique', programme_choix: 'Mon programme', zones_raides: 'Zones raides',
    exercices_ecartes: 'Exercices écartés', jeu_actif: 'Le jeu', compte_prive: 'Compte privé', ma_salle: 'Ma salle', reglages_exercices: 'Mon matériel par exercice',
    marche_reponses: 'Marche suivante', completer_refus: 'Ce qui manque à mes séances', assistant_accord_a: 'Demander au coach', cartes_semaine: 'Les cartes de ma semaine', objectifs_entretien: 'Objectifs en entretien', notes_exercices: 'Mes notes d’exercice', notes_ia_accord_a: 'Lire mes notes', notes_ia_question_a: 'Lire mes notes', coach_parler_accord_a: 'Parler au coach', mesures_accord_a: 'Accord pour mes mesures', mesures_question_a: 'Accord pour mes mesures', winter_arc: 'Mon Winter Arc', bilan_corps: 'Mon corps dans le bilan', volume_programme: 'Ma façon de travailler', apercu_inconnus: 'Ce que voient les inconnus', format_semaine: 'Mon format de semaine', isolations_en_plus: 'Des exercices en plus', supersets: 'Enchaîner des exercices', figure_visee: 'Ma figure visée'
  };
  // « Pas enregistré : Bio. La base a refusé cette valeur ; celle d'avant est gardée. » — `null` sans colonne.
  function phraseRefusProfil(colonnes) {
    var noms = [];
    (colonnes || []).forEach(function (c) {
      var n = LIBELLES_COLONNES[c] || 'un réglage';
      if (noms.indexOf(n) < 0) noms.push(n);
    });
    if (!noms.length) return null;
    return noms.length === 1
      ? 'Pas enregistré : ' + noms[0] + '. La base a refusé cette valeur ; celle d’avant est gardée.'
      : 'Pas enregistrés : ' + noms.join(', ') + '. La base a refusé ces valeurs ; celles d’avant sont gardées.';
  }

  // Relue sur l'appareil : un objet ou `true` (la forme d'avant 116) ; tout le reste vaut « rien n'attend ».
  function lireEnAttente(v) {
    return v === true || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) ? v : false;
  }

  // ── Les bilans déjà annoncés (104, BILANS-V1, v2_086) ───────────────────
  // La liste des périodes annoncées (la `cle` de la période : '2026', '2026-ete', '2026-09'), la plus ancienne
  // d'abord. Au plus 200 : les plus anciennes sortent (une période ancienne ne s'annonce de toute façon plus).
  var BILANS_ANNONCES_MAX = 200;
  function bilansAnnonces(profil) {
    var l = profil && profil.bilans_annonces;
    return Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string' && x; }) : [];
  }
  // La liste, plus les clés nouvelles (sans doublon, dans l'ordre), ramenée aux 200 dernières. Rien n'est muté.
  function ajouterBilansAnnonces(liste, cles) {
    var out = [];
    (Array.isArray(liste) ? liste : []).concat(Array.isArray(cles) ? cles : []).forEach(function (x) {
      if (typeof x === 'string' && x && out.indexOf(x) < 0) out.push(x);
    });
    return out.length > BILANS_ANNONCES_MAX ? out.slice(out.length - BILANS_ANNONCES_MAX) : out;
  }

  // ── Le jeu est-il allumé ? (64B, JEU-V1 §9.1) ────────────────────────────
  // Éteint SEULEMENT si le profil le dit (`false`). Absent — un cache d'avant la colonne, un profil pas encore lu,
  // pas de profil du tout — : allumé, comme le défaut de la base.
  function jeuActif(profil) {
    return !(profil && profil.jeu_actif === false);
  }

  // 87 — le compte est-il privé ? Privé SAUF si le profil dit `false` (le défaut de la base est `true`).
  function comptePrive(profil) {
    return !(profil && profil.compte_prive === false);
  }
  // 184 (V-reglage-incomplet) — ce que ce réglage fait, tel que la base le fait (`social_profil`, `social_rechercher`, SOCIAL-V1 §1 ; les
  // colonnes `visibility_*` du v1 ne sont lues nulle part). UN texte : l'écran Amis et la page Confidentialité le lisent.
  var COMPTE_PRIVE_DIT = {
    allume: 'Chaque abonnement attend ton accord. Un inconnu voit ton pseudo et ton blason, un abonné ton niveau et ton fil, avec la charge ' +
      'de tes records, un mutuel toutes tes séries et tes charges ; ta guilde ne voit tes séances qu’une fois son abonnement accepté. ' +
      'Ta bio et ton titre se lisent par tes abonnés et ta guilde.',
    coupe: 'Coupé : n’importe qui peut te suivre, sans demande, et voit ton fil, avec la charge de tes records ; ta guilde voit tes séances. ' +
      'Un mutuel voit aussi toutes tes séries et tes charges. Ta bio et ton titre se lisent par tes abonnés et ta guilde.'
  };

  // ── Bornes de saisie ─────────────────────────────────────────────────────
  //
  // Elles DOUBLENT les CHECK de la base, et ce n'est pas une duplication de
  // règle : un refus côté serveur arrive en 23514, un code que la file classe
  // DÉFINITIF (attente.js) — la ligne partirait et ne reviendrait jamais. On
  // refuse donc AVANT, avec une phrase, plutôt qu'après, avec un blocage.

  // 24/12/2026 (M71) — l'âge minimum : UN nombre, lu par la page Santé (`mentions.js`), par la saisie ci-dessous et par la case de
  // l'inscription (`index.html`, comparée par un test). Il ne juge que ce qu'on SAISIT : une date déjà enregistrée se lit telle quelle,
  // rien n'est bloqué ni effacé.
  var AGE_MINIMUM = 18, AGE_MAXIMUM = 120;
  var PHRASE_AGE_MINIMUM = 'L’app est réservée aux personnes de ' + AGE_MINIMUM + ' ans et plus.';
  // Pourquoi une date de naissance est refusée : une phrase, ou `null` si elle est bonne. Une date dans le futur, ou d'il y a 200 ans, n'en est pas une.
  // Un jour qui existe : tapé en trois cases (l'inscription), « 31 février » deviendrait le 3 mars sans un mot, et la base le refuserait.
  function jourQuiExiste(txt) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(txt || ''));
    if (!m) return false;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
  }
  function refusDeNaissance(txt, aujourdhui) {
    var a = jourQuiExiste(txt) ? age(txt, aujourdhui) : null;
    if (a === null || a > AGE_MAXIMUM) return 'Une date de naissance plausible.';
    return a < AGE_MINIMUM ? PHRASE_AGE_MINIMUM : null;
  }
  function naissanceValide(txt, aujourdhui) {
    return refusDeNaissance(txt, aujourdhui) === null ? String(txt) : null;
  }

  // ══ LE QUESTIONNAIRE DU COACH (60-2a, QUESTIONNAIRE-COACH-V2 §3 et §4) ══════
  //
  // Les LISTES du questionnaire vivent ici, avec celles du profil : un libellé
  // par valeur, pour l'écran du questionnaire et pour la ligne du Profil (60-2a
  // §4.1). Les CLÉS sont celles des contraintes de la base (`v2_065`, relevées
  // par Claude.ai le 07/10/2026) : une valeur hors liste y devient un 23514 —
  // et le profil ne classe pas les refus (`profilAEnvoyer` reste vrai, l'envoi
  // de TOUTE la ligne est retenté sans fin). On refuse donc ICI, avant.
  var OBJECTIFS = [
    { cle: 'force', libelle: 'Force' },
    { cle: 'muscle', libelle: 'Muscle' },
    { cle: 'les_deux', libelle: 'Force et muscle' },   // 225 : « Les deux » se lit « Force et muscle » (la clé de la base ne change pas)
    { cle: 'forme', libelle: 'Forme et santé' },
    { cle: 'calisthenie', libelle: 'Calisthénie' }   // 195 (v2_125)
  ];

  // Les quatre réponses de l'écran « Temps et matériel ». Les sous-lignes du
  // questionnaire (« Je te proposerai des séances plus courtes ») vivent dans le
  // questionnaire ; celles de la feuille du Profil (`AIDE_TEMPS`, `optionsTemps`)
  // disent ce que le coach fait de la réponse, maintenant que quelque chose la lit.
  var TEMPS_REPONSES = [
    { cle: 'max', libelle: 'C’est mon maximum' },
    { cle: 'marge', libelle: 'J’ai de la marge pour en faire plus' },
    { cle: 'moins', libelle: 'J’ai moins de temps en ce moment' },
    { cle: 'varie', libelle: 'Ça varie beaucoup' }
  ];

  var HISTORIQUES = [
    { cle: 'import', libelle: 'Oui, dans une autre app' },
    { cle: 'non_note', libelle: 'Oui, mais je ne l’ai pas noté' },
    { cle: 'debutant', libelle: 'Non, je débute' }
  ];

  // L'écran 8 (« Ton programme », 60-3) : trois chemins. « Construis-le-moi »
  // (`construis`, permis par la base) a son lecteur depuis 60-4 : le générateur
  // (QUESTIONNAIRE-COACH-V2 §5 bis).
  var PROGRAMMES = [
    { cle: 'deduit', libelle: 'Garder ce que je fais' },
    { cle: 'moi', libelle: 'Je crée mes routines moi-même' },
    { cle: 'construis', libelle: 'Construis-le-moi' }
  ];

  // 13/12/2026 — « Comment veux-tu travailler tes muscles ? » (but Muscle, programme construit) : le réglage de volume de `THCibles`
  // (`leger` · `standard` · `charge`, le CHECK de `profiles.volume_programme`). UNE liste : le questionnaire, le récapitulatif et la
  // construction la lisent ; les nombres de séries vivent dans `construction-par-cibles.js`, jamais ici.
  var VOLUMES = [
    { cle: 'leger', libelle: 'Tranquille', sous: 'Moins de séries pour chaque muscle : des séances plus courtes.' },
    { cle: 'standard', libelle: 'Un bon rythme', sous: 'Le réglage du milieu : ni le moins, ni le plus de séries.' },
    { cle: 'charge', libelle: 'À fond', sous: 'Plus de séries pour chaque muscle : des séances plus longues.' }
  ];
  // Le volume d'un profil : sa clé, ou `null` (pas répondu, ou illisible) ; la construction lit alors « standard ».
  function volumeDe(profil) {
    var v = profil && profil.volume_programme;
    return dansLaListe(VOLUMES, v) ? v : null;
  }

  // 23/12/2026 — « Confidentialité » : ce qu'un inconnu voit de mes séances dans Découvrir (`profiles.apercu_inconnus`, v2_167). UNE liste ;
  // la base lit la même clé (`social_decouvrir`). Le défaut est le résumé : rien ne s'ouvre sans un geste.
  var APERCUS_INCONNUS = [
    { cle: 'resume', libelle: 'Résumé', sous: 'Le titre, la légende, la date, la durée et le nombre d’exercices.' },
    { cle: 'exercices', libelle: 'Exercices', sous: 'En plus : la liste de tes exercices, dans l’ordre.' },
    { cle: 'charge', libelle: 'Exercices + charge', sous: 'En plus : ta charge la plus lourde par exercice, avec ses reps.' }
  ];
  // Tout ce que ce choix montre, en une phrase : chaque ligne s'ajoute aux précédentes.
  function apercuInconnusEnMots(cle) {
    var n = APERCUS_INCONNUS.map(function (a) { return a.cle; }).indexOf(cle);
    return APERCUS_INCONNUS.slice(0, Math.max(0, n) + 1).map(function (a) {
      return a.sous.replace('En plus : ', '').replace(/\.$/, '').replace(/^Le /, 'le ');
    }).join(' ; ');
  }
  function apercuInconnusDe(profil) {
    var v = profil && profil.apercu_inconnus;
    return dansLaListe(APERCUS_INCONNUS, v) ? v : 'resume';
  }


  // 23/12/2026 — « Des exercices en plus ? » (facultatif, Muscle et Les deux) : `profiles.isolations_en_plus` (jsonb, v2_172) est la SEULE source :
  // `null` = pas répondu, `[]` = aucun, sinon les clés choisies (de `Modele.ISOLATIONS_EN_PLUS`). Le questionnaire, le programme et le récapitulatif passent ici.
  // Une liste valide : des clés connues, sans doublon, ou `null` (ce n'est pas une liste).
  function isolationsValides(v) {
    if (!Array.isArray(v)) return null;
    var connues = racine.THModele.ISOLATIONS_EN_PLUS.map(function (d) { return d.cle; });
    return v.filter(function (k, i) { return connues.indexOf(k) >= 0 && v.indexOf(k) === i; });
  }

  // 23/12/2026 — « Enchaîner des exercices ? » (Programme, à la création) : `profiles.supersets` (jsonb, v2_173) est la SEULE source :
  // `null` = pas répondu, sinon `{ choix: 'oui' | 'non', refus: [[slugA, slugB, raison?]] }`. Une paire séparée se retient par ses DEUX slugs
  // (jamais le nom de la séance, qui se renomme) et survit à la reconstruction du programme ; la raison est facultative (`RAISONS_DE_SEPARATION`).
  // Au plus 40 paires (le CHECK de la base). Le questionnaire, l'aperçu du programme et le générateur passent tous par ici.
  var RAISONS_DE_SEPARATION = ['pas_envie', 'trop_loin'];
  var SUPERSETS_REFUS_MAX = 40;
  // La clé d'une paire, quel que soit l'ordre des deux slugs : UNE seule écriture, lue aussi par `Generateur.separationsDesPaires`.
  function clePaire(a, b) { return [a, b].sort().join('\u0000'); }
  function supersetsValides(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v) || (v.choix !== 'oui' && v.choix !== 'non')) return null;
    var vus = {}, refus = [];
    (Array.isArray(v.refus) ? v.refus : []).forEach(function (p) {
      if (!Array.isArray(p) || typeof p[0] !== 'string' || typeof p[1] !== 'string' || p[0] === p[1] || refus.length >= SUPERSETS_REFUS_MAX) return;
      var cle = clePaire(p[0], p[1]);
      if (vus[cle]) return;
      vus[cle] = true;
      refus.push(RAISONS_DE_SEPARATION.indexOf(p[2]) >= 0 ? [p[0], p[1], p[2]] : [p[0], p[1]]);
    });
    return { choix: v.choix, refus: refus };
  }
  function supersetsDe(profil) { return supersetsValides(profil && profil.supersets); }
  function choixDesSupersets(profil) { var s = supersetsDe(profil); return s ? s.choix : null; }
  function refusDesSupersets(profil) { var s = supersetsDe(profil); return s ? s.refus : []; }
  // Une paire de plus ou de moins dans les refus (une COPIE du profil à écrire) ; `raison` facultative (la dernière dite gagne).
  function avecPaireSeparee(profil, a, b, raison) {
    var s = supersetsDe(profil) || { choix: 'oui', refus: [] };
    var cle = clePaire(a, b);
    var refus = s.refus.filter(function (p) { return clePaire(p[0], p[1]) !== cle; });
    refus.push(RAISONS_DE_SEPARATION.indexOf(raison) >= 0 ? [a, b, raison] : [a, b]);
    // 40 au plus : la plus ancienne s'efface, jamais la paire qui vient d'être séparée.
    return supersetsValides({ choix: s.choix, refus: refus.slice(-SUPERSETS_REFUS_MAX) });
  }
  function sansPaireSeparee(profil, a, b) {
    var s = supersetsDe(profil);
    if (!s) return null;
    var cle = clePaire(a, b);
    return supersetsValides({ choix: s.choix, refus: s.refus.filter(function (p) { return clePaire(p[0], p[1]) !== cle; }) });
  }
  // 25/12/2026 — LE DROIT D'ENCHAÎNER, UNE lecture pour tout ce que le coach enchaîne de lui-même (le programme construit, « J'ai peu de temps », la carte des séances
  // écourtées) : `{ choix, refus }`, toujours. `refus` : les paires séparées. `choix` :
  //   'oui' : elle veut des paires ; 'non' : le coach n'en pose aucune ; `null` : pas répondu, il enchaîne seulement quand le temps manque.
  // « Non » vaut pour tous les buts. Un débutant : 'non' (la question ne lui est pas posée, un vieux « oui » ne vaut rien). À 65 ans et plus : 'non' tant qu'elle n'a pas
  // dit « Oui » (aucune étude lue à cet âge). Un « oui » donné pour un autre but, quand la fiche du but ne porte pas la question (`supersetsAuProgramme`) : `null`.
  function supersetsPourConstruire(profil, aujourdhui) {
    var p = profil || {}, s = supersetsDe(p) || { choix: null, refus: [] };
    var ferme = s.choix === 'non' || estDebutant(p) || (s.choix !== 'oui' && plus65DuProfil(p, aujourdhui || new Date()) === true);
    var ouvert = s.choix === 'oui' && !!racine.THModele.specialiteDe(objectifPourConstruire(p)).supersetsAuProgramme;
    return { choix: ferme ? 'non' : ouvert ? 'oui' : null, refus: s.refus };
  }
  var FORMAT_DE_CLE = /^[a-z0-9_]{1,40}$/;
  function formatDe(profil) { var v = profil && profil.format_semaine; return typeof v === 'string' && FORMAT_DE_CLE.test(v) ? v : null; }

  function isolationsDe(profil) { return isolationsValides(profil && profil.isolations_en_plus); }
  // Les clés choisies, ramenées à celles que la règle propose (`proposees`, de `THReco.isolationsProposees`) ; rien : aucune.
  function isolationsAAjouter(profil, proposees) {
    return (isolationsDe(profil) || []).filter(function (k) { return (proposees || []).indexOf(k) >= 0; });
  }
    // Ce que la construction du programme ajoute pour CE profil : la liste choisie, ramenée à ce que la règle (`THReco`) propose pour lui.
  function isolationsPourConstruire(profil) {
    var R = racine.THReco, p = profil || {};
    if (!R) return [];
    return isolationsAAjouter(p, R.isolationsProposees({ objectif: objectifPourConstruire(p), anciennete: ancienneteDuCoach(p), priorites: prioritesDe(p), jours: p.seances_par_semaine }, { aujourdhui: new Date() }));
  }
  // Une clé de plus ou de moins dans la liste en cours (une COPIE) ; une clé inconnue de `proposees` est sans effet.
  function basculerIsolation(liste, cle, proposees) {
    var l = Array.isArray(liste) ? liste.slice() : [];
    if ((proposees || []).indexOf(cle) < 0) return l;
    var i = l.indexOf(cle);
    if (i >= 0) l.splice(i, 1); else l.push(cle);
    return l;
  }

  // ── LE PROGRAMME CONSTRUIT : exercices écartés, dossier (60-4) ──
  //
  // 11/12/2026 — LA ZONE À MÉNAGER N'EXISTE PLUS (décision d'Aurélien) : la colonne `profiles.zones_a_menager` et son CHECK restent en base, ignorés ; le code
  // ne la lit ni ne l'écrit.

  // ── 194-1 — LES ZONES RAIDES (`profiles.zones_raides`, v2_124) : celles où la personne manque d'amplitude ──────────────────────────
  // Six clés, celles du CHECK de la base ET de la table du moteur (`Moteur.ZONES_RAIDES`, un test les rapproche). « aucune » EST une réponse : `{}` (la liste vide), distincte de `NULL` (pas répondu).
  var ZONES_RAIDES = [
    { cle: 'chevilles', libelle: 'Chevilles' },
    { cle: 'hanches', libelle: 'Hanches' },
    { cle: 'ischios', libelle: 'Ischios' },
    { cle: 'quadriceps', libelle: 'Quadriceps' },
    { cle: 'epaules', libelle: 'Épaules' },
    { cle: 'haut_du_dos', libelle: 'Haut du dos' }
  ];
  // « deux zones au plus » = `Moteur.MOBILITE_ZONES_MAX`, lu, jamais recopié.
  function phraseRaides() {
    var M = racine.THModele, Mo = racine.THMoteur;
    return 'Celles où tu manques d\u2019amplitude. Je t\u2019ajoute un bloc court en fin de séance pour elles, ' + M.enLettres(Mo.MOBILITE_ZONES_MAX, 'f') + ' zones au plus par séance.';
  }
  function zonesRaidesValides(liste) {
    if (!Array.isArray(liste)) return null;
    return ZONES_RAIDES.filter(function (z) { return liste.indexOf(z.cle) >= 0; }).map(function (z) { return z.cle; });
  }
  function basculerZoneRaide(liste, cle) {
    if (cle === 'aucune') return [];
    var l = zonesRaidesValides(liste) || [];
    if (ZONES_RAIDES.every(function (z) { return z.cle !== cle; })) return l;
    var i = l.indexOf(cle);
    if (i >= 0) l.splice(i, 1); else l.push(cle);
    return zonesRaidesValides(l);
  }
  // « Hanches, Ischios » ; « Aucune » (une réponse) ; « Pas répondu » (le trou).
  function libelleDesZonesRaides(profil) {
    var zones = zonesRaidesValides(profil && profil.zones_raides);
    if (zones === null) return 'Pas répondu';
    if (!zones.length) return 'Aucune';
    return ZONES_RAIDES.filter(function (z) { return zones.indexOf(z.cle) >= 0; }).map(function (z) { return z.libelle; }).join(', ');
  }

  // LES EXERCICES ÉCARTÉS (`profiles.exercices_ecartes`, ECRAN-SAISIE §7 quindecies.9) : des slugs du catalogue,
  // sans doublon, dans l'ordre où on les a écartés ; deux cents au plus (le CHECK de la base) — au-delà, les plus
  // anciens s'effacent. `[]` est valide ; ce qui n'est pas une liste n'en est pas une (`null`).
  var ECARTES_MAX = 200, SLUG_MAX = 120;
  function ecartesValides(liste) {
    if (!Array.isArray(liste)) return null;
    var vus = Object.create(null), sortie = [];     // sans prototype : « constructor » est un slug comme un autre
    liste.forEach(function (x) {
      if (typeof x !== 'string' || x === '' || x.length > SLUG_MAX || x !== x.trim() || vus[x]) return;
      vus[x] = true;
      sortie.push(x);
    });
    return sortie.length > ECARTES_MAX ? sortie.slice(sortie.length - ECARTES_MAX) : sortie;
  }

  // Les écartés EFFECTIFS d'un profil : la liste valide, sinon aucun.
  function ecartesDe(profil) { return ecartesValides(profil && profil.exercices_ecartes) || []; }

  // LE DOSSIER DU PROGRAMME CONSTRUIT (`profiles.programme_construit_dossier`) : la borne de `routines.dossier`
  // (`routines_dossier_ok`) — 1 à 40 caractères, SANS espace autour. Il ne se tronque pas : c'est le NOM RÉEL du
  // dossier créé, un nom coupé ne désignerait plus rien (la carte « Passer en cycles » compte les séances de ce
  // dossier).
  var DOSSIER_PROGRAMME_MAX = 40;
  function dossierDuProgrammeValide(nom) {
    return typeof nom === 'string' && nom === nom.trim() && nom.length >= 1 && nom.length <= DOSSIER_PROGRAMME_MAX
      ? nom : null;
  }

  // LES PRIORITÉS (QUESTIONNAIRE §3, écran 6) : jusqu'à trois, des EXERCICES
  // ou des MUSCLES. Les cinq exercices sont des slugs du catalogue, relevés sur
  // les fixtures tirées de la base (`cas-51-1-peu-de-temps.json` les porte
  // tous) — pas dans un catalogue statique, qui n'existe pas côté client : un
  // slug absent du catalogue d'une personne est simplement sans effet. Les six
  // muscles sont les ZONES de `semaine.js` (par leur `cle`), dans l'ordre du
  // radar (`periode.js`) : lus là, jamais recopiés — un libellé par zone.
  // 124 (audit du 16/10/2026, 06 #16) — les quatre barres et leur nom court sont écrits une fois, dans `THModele`.
  function exercicesPrioritaires() {
    var M = racine.THModele;
    return M.BARRES.map(function (b) {
      var n = M.NOM_DE_BARRE[b];
      return { cle: b, libelle: n.charAt(0).toUpperCase() + n.slice(1) };
    }).concat([{ cle: 'tractions', libelle: 'Tractions' }]);
  }
  var PRIORITES_MAX = 2;   // 23/12/2026 (décision d'Aurélien) : deux au plus. Trois déjà enregistrées restent tant qu'on n'y touche pas.

  function musclesPrioritaires() {
    var zones = (racine.THSemaine && racine.THSemaine.ZONES) || [];
    var ordre = (racine.THPeriode && racine.THPeriode.ORDRE) ||
      zones.map(function (z) { return z.cle; });
    var sortie = [];
    ordre.forEach(function (cle) {
      zones.forEach(function (z) { if (z.cle === cle) sortie.push({ cle: z.cle, libelle: z.libelle }); });
    });
    return sortie;
  }

  // Une liste de priorités telle que la base la veut : connues, sans doublon,
  // `PRIORITES_MAX` au plus (dans l'ordre où on les a choisies). `[]` est une RÉPONSE
  // (« Pas de priorité »), pas un trou ; ce qui n'est pas une liste n'en est pas
  // une (`null`).
  function prioritesValides(liste) {
    if (!Array.isArray(liste)) return null;
    var connues = {};
    exercicesPrioritaires().concat(musclesPrioritaires()).forEach(function (x) { connues[x.cle] = true; });
    var vues = {}, sortie = [];
    liste.forEach(function (c) {
      if (sortie.length >= PRIORITES_MAX || !connues[c] || vues[c]) return;
      vues[c] = true;
      sortie.push(c);
    });
    return sortie;
  }

  // LES PRIORITÉS EFFECTIVES d'un profil (MOTEUR §14.6, 60-2b) : la liste de
  // chaînes que la base donne, sinon aucune — `null` (jamais répondu) et `[]`
  // (« Pas de priorité ») valent la même chose pour le coach. Elle se LIT sans se
  // valider (`prioritesValides` garde l'ÉCRITURE) : une valeur ancienne ou inconnue
  // (un exercice retiré du catalogue, une zone renommée) ne correspond à rien, ni
  // routine ni zone, donc n'a aucun effet — inoffensive sans qu'on la filtre.
  function prioritesDe(profil) {
    var l = profil && profil.priorites;
    if (!Array.isArray(l)) return [];
    var out = [];
    l.forEach(function (x) { if (typeof x === 'string' && out.indexOf(x) < 0) out.push(x); });
    return out;
  }

  // CE QU'ELLE A CHOISI SUR « MA PRIORITÉ » (26/12/2026) : ses priorités, et sa figure, qui vit dans sa propre colonne (`figure_visee`). Une seule liste pour l'écran, l'avant / après et la
  // page ; `champsDuChoix` la range à l'écriture. Ce qui se compte en séries (programme, moteur) lit `prioritesDe` seule.
  function choixDe(profil) {
    var figure = figureViseeDe(profil), l = prioritesDe(profil);
    return racine.THModele.figureAViser(figure) ? l.concat(figure) : l;
  }
  // `null` : pas encore répondu.
  function choixRepondu(profil) { var l = choixDe(profil); return l.length || Array.isArray(profil && profil.priorites) ? l : null; }
  function champsDuChoix(liste) {
    var estFigure = racine.THModele.figureAViser;
    return { priorites: liste.filter(function (c) { return !estFigure(c); }), figure_visee: liste.filter(estFigure)[0] || null };
  }

  // LE GEL des priorités, jumeau de `phaseGelee` : lues UNE fois, gelées pour la
  // séance — changer une priorité dans Profil en pleine séance ne fait ni
  // apparaître ni disparaître une carte de série de plus (I12 : le mémo du plan
  // ne voit pas les priorités). `gel` : `{ seanceId, priorites }` ou `null` ;
  // `sauvee` : la liste gelée relue du disque (rechargement) — ⚠️ `[]` est une
  // valeur LÉGITIME ; ce qui n'est pas une liste veut dire « rien de sauvé »
  // (séance gelée avant 60-2b) : alors, les priorités du profil maintenant.
  function prioritesGelees(gel, seanceId, sauvee, profil) {
    if (gel && gel.seanceId === seanceId) return gel;
    return { seanceId: seanceId, priorites: Array.isArray(sauvee) ? prioritesDe({ priorites: sauvee }) : prioritesDe(profil) };
  }

  // Une priorité qu'on touche : on l'ajoute, ou on la retire ; `PRIORITES_MAX` au plus (une
  // de plus est sans effet), dont UN exercice : un autre exercice prend la place du premier
  // (26/12/2026). Le questionnaire et la feuille du Profil la
  // partagent : un seul geste, une seule règle.
  // Une figure tient la même place qu'un exercice : un seul des deux à la fois.
  function estUnExercicePrioritaire(cle) { return racine.THModele.figureAViser(cle) || exercicesPrioritaires().some(function (x) { return x.cle === cle; }); }
  function basculerPriorite(liste, cle) {
    var l = Array.isArray(liste) ? liste.slice() : [];
    var i = l.indexOf(cle);
    if (i >= 0) { l.splice(i, 1); return l; }
    var garde = estUnExercicePrioritaire(cle) ? l.filter(function (c) { return !estUnExercicePrioritaire(c); }) : l;
    if (garde.length < PRIORITES_MAX) l = garde;
    if (l.length >= PRIORITES_MAX) return l;
    l.push(cle);
    return l;
  }

  // « En faire ma priorité » : un « oui » AJOUTE, il ne retire jamais (la bascule est pour une liste à cocher).
  function avecPriorite(liste, cle) {
    return Array.isArray(liste) && liste.indexOf(cle) >= 0 ? liste.slice() : basculerPriorite(liste, cle);
  }

  function libelleDePriorite(cle) {
    return libelleDe(exercicesPrioritaires(), cle) || libelleDe(musclesPrioritaires(), cle) || (racine.THModele.figureAViser(cle) ? racine.THModele.LIENS_DE_FIGURES[cle].nom : cle);
  }

  // Ce que la ligne « Priorités » montre : `null` (pas répondu → « à renseigner »),
  // « Pas de priorité » (`[]`, une réponse), ou les libellés dans l'ordre choisi.
  function resumeDesPriorites(liste) {
    if (!Array.isArray(liste)) return null;
    return liste.length ? liste.map(libelleDePriorite).join(', ') : 'Rien en particulier';
  }

  function memeListe(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function dansLaListe(liste, cle) {
    for (var i = 0; i < liste.length; i++) if (liste[i].cle === cle) return true;
    return false;
  }

  function entierDans(v, min, max) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) && Math.floor(n) === n && n >= min && n <= max ? n : null;
  }

  // `profiles_rythme_borne` : 10 à 300 minutes (les durées PROPOSÉES au profil
  // en sont un sous-ensemble ; celles du questionnaire vont jusqu'à 120).

  // ══ LA PRÉPARATION DES CHAMPS — UNE FOIS, POUR LE QUESTIONNAIRE ET LE PROFIL ═
  //
  // Une réponse devient les colonnes à écrire. Le questionnaire (un écran à la
  // fois) et le Profil (une ligne à la fois) appellent CETTE fonction : une
  // valeur changée écrit la même chose partout, et les dates qui la datent
  // aussi.
  //
  //   · RIEN QUI N'AIT CHANGÉ N'EST ÉCRIT — comparé au profil tel qu'on le
  //     connaît. Une réponse vide ne vide rien (le questionnaire ne sait pas
  //     effacer) ; une valeur hors liste ou hors bornes ne part pas.
  //   · `objectif_depuis` : QUAND l'objectif change, et seulement alors.
  //   · `phase_depuis` : quand la phase EFFECTIVE change (un vide vaut
  //     « maintien », `phaseDe`). `phase_confirmee_le` : à CHAQUE réponse sur la
  //     phase, changée ou non — c'est la date que lira le rappel de phase
  //     (60-2b). « Je ne sais pas » écrit une phase VIDE (QUESTIONNAIRE §3, 60-2c).
  //   · `date_naissance` (la date COMPLÈTE, AAAA-MM-JJ, jamais un jour inventé) ne s'écrit que si elle change.
  //   · `fait: true` pose `questionnaire_fait_le`.
  //
  // `entrees` : `{ historique_declare, anciennete, seances_par_semaine,
  // duree_seance_min, sexe, date_naissance, objectif, phase,
  // priorites, temps_reponse, materiel, rythme_progression, intention, fait }`,
  // tous facultatifs. `maintenant` : l'horloge, passée pour les tests.
  function preparerChamps(profil, entrees, maintenant) {
    var p = profil || {}, e = entrees || {}, sortie = {};
    var quand = (maintenant instanceof Date ? maintenant : new Date()).toISOString();
    var present = function (v) { return v !== undefined && v !== null && v !== ''; };
    var differe = function (cle, v) { return v !== p[cle]; };

    function fermee(cle, liste) {
      if (present(e[cle]) && dansLaListe(liste, e[cle]) && differe(cle, e[cle])) sortie[cle] = e[cle];
    }
    fermee('historique_declare', HISTORIQUES);
    fermee('anciennete', ANCIENNETES);
    fermee('sexe', SEXES);
    fermee('materiel', MATERIELS);
    // 30/12/2026 — la barre de traction est un fait du LIEU : passer de chez soi à la salle (ou l'inverse) oublie la réponse d'avant, sinon un « Non » de la maison
    // retirait les tractions à la salle. Le questionnaire la pose avec le lieu (`barre_traction`) : sa réponse vaut alors pour le nouveau.
    if (sortie.materiel && e.barre_traction === undefined) Object.assign(sortie, sansLaBarreDAvant(p, sortie.materiel));
    fermee('temps_reponse', TEMPS_REPONSES);
    fermee('rythme_progression', RYTHMES);
    fermee('intention', INTENTIONS);
    fermee('programme_choix', PROGRAMMES);
    fermee('volume_programme', VOLUMES);
    fermee('apercu_inconnus', APERCUS_INCONNUS);
    // 23/12/2026 — la liste des exercices en plus : une liste de clés connues (le CHECK de la base refuserait la ligne ENTIÈRE sinon).
    var iso = isolationsValides(e.isolations_en_plus);
    if (iso !== null && JSON.stringify(iso) !== JSON.stringify(p.isolations_en_plus)) sortie.isolations_en_plus = iso;
    // 23/12/2026 — le choix des supersets et les paires séparées : un objet valide, sinon rien (le CHECK de la base refuserait la ligne ENTIÈRE).
    var sup = supersetsValides(e.supersets);
    if (sup !== null && JSON.stringify(sup) !== JSON.stringify(p.supersets)) sortie.supersets = sup;
    // 23/12/2026 — le format de semaine : une clé courte, ou `null` (le conseillé).
    var fmt = e.format_semaine;
    if ((fmt === null || (typeof fmt === 'string' && FORMAT_DE_CLE.test(fmt))) && fmt !== (p.format_semaine || null)) sortie.format_semaine = fmt;

    var seances = entierDans(e.seances_par_semaine, SEANCES_MIN, SEANCES_MAX);
    if (seances !== null && differe('seances_par_semaine', seances)) sortie.seances_par_semaine = seances;
    var duree = entierDans(e.duree_seance_min, racine.THModele.BORNES_DE_DUREE_DE_SEANCE.min, racine.THModele.BORNES_DE_DUREE_DE_SEANCE.max);
    if (duree !== null && differe('duree_seance_min', duree)) sortie.duree_seance_min = duree;

    if (present(e.date_naissance)) {
      var jour = naissanceValide(String(e.date_naissance), maintenant instanceof Date ? maintenant : new Date());
      if (jour !== null && differe('date_naissance', jour)) sortie.date_naissance = jour;
    }

    if (present(e.objectif) && dansLaListe(OBJECTIFS, e.objectif) && differe('objectif', e.objectif)) {
      sortie.objectif = e.objectif;
      sortie.objectif_depuis = quand;
    }
    // 225 — les objectifs en entretien : jamais le principal. Un principal qui change retire de la liste ce qu'il couvre désormais
    // (sinon le CHECK `profiles_objectifs_entretien_ok` refuserait la ligne entière) ; la liste n'est écrite que si elle change.
    if (e.objectifs_entretien !== undefined || sortie.objectif !== undefined) {
      var prin = sortie.objectif !== undefined ? sortie.objectif : p.objectif;
      var brut = e.objectifs_entretien !== undefined ? e.objectifs_entretien : p.objectifs_entretien;
      if (Array.isArray(brut)) {
        var net = entretienValide(brut, prin);
        var avant225 = Array.isArray(p.objectifs_entretien) ? p.objectifs_entretien : null;
        // « Aucun » n'est pas une réponse à écrire quand rien n'était écrit : le questionnaire ne pose pas un `[]` de plus.
        if (!memeListe(net, avant225) && !(net.length === 0 && avant225 === null)) sortie.objectifs_entretien = net;
      }
    }

    // « Je ne sais pas » (`'inconnue'`) écrit le VIDE (60-2c) : la colonne reste NULL, le coach
    // la compte « maintien » (`phaseDe`) et le rappel de phase ne la voit pas. Le vide se compare
    // à ce que la base porte (`declaree`), pas à un `undefined` : jamais d'écriture pour rien.
    if (present(e.phase)) {
      var vide = e.phase === 'inconnue';
      var cible = vide ? null : e.phase;
      if (vide || PHASES_EN_BASE.indexOf(cible) >= 0) {
        var declaree = PHASES_EN_BASE.indexOf(p.phase) >= 0 ? p.phase : null;
        if (declaree !== cible) sortie.phase = cible;
        if (phaseDe(p) !== (cible || PHASE_DEFAUT)) sortie.phase_depuis = quand;
        sortie.phase_confirmee_le = quand;
      }
    }

    if (e.priorites !== undefined && e.priorites !== null) {
      // La figure choisie sur le même écran part dans sa colonne ; une liste sans figure retire celle d'avant.
      var choix = Array.isArray(e.priorites) ? champsDuChoix(e.priorites) : { priorites: e.priorites }, liste = prioritesValides(choix.priorites);
      // Une liste inchangée ne s'écrit pas : sinon valider la feuille couperait une troisième priorité gardée.
      if (liste !== null && !memeListe(choix.priorites, p.priorites) && !memeListe(liste, p.priorites)) sortie.priorites = liste;
      if (liste !== null && choix.figure_visee !== figureViseeDe(p)) sortie.figure_visee = choix.figure_visee;
    }

    // 60-4 — le programme construit. Les listes vides s'écrivent `NULL` (vide = NULL) et se comparent
    // comme telles : « aucune zone » sur une colonne vide n'écrit rien. Un dossier hors des bornes, une date
    // illisible ne partent pas (un 23514 bloquerait l'envoi de tout le profil).
    // 194-1 — les zones raides : `[]` s'écrit `{}` (« aucune »), `NULL` reste « pas répondu » ; une liste identique n'écrit rien.
    if (e.zones_raides !== undefined && e.zones_raides !== null) {
      var raides = zonesRaidesValides(e.zones_raides);
      var avant = zonesRaidesValides(p.zones_raides);
      if (raides !== null && (avant === null || !memeListe(raides, avant))) sortie.zones_raides = raides;
    }
    if (e.exercices_ecartes !== undefined && e.exercices_ecartes !== null) {
      var ecartes = ecartesValides(e.exercices_ecartes);
      if (ecartes !== null && !memeListe(ecartes, ecartesValides(p.exercices_ecartes) || [])) {
        sortie.exercices_ecartes = ecartes.length ? ecartes : null;
      }
    }
    if (present(e.programme_construit_dossier)) {
      var dossier = dossierDuProgrammeValide(e.programme_construit_dossier);
      if (dossier !== null && differe('programme_construit_dossier', dossier)) sortie.programme_construit_dossier = dossier;
    }
    ['programme_construit_le', 'carte_cycles_le'].forEach(function (cle) {
      if (!present(e[cle])) return;
      var t = e[cle] instanceof Date ? e[cle] : new Date(e[cle]);
      if (!isNaN(t.getTime()) && differe(cle, t.toISOString())) sortie[cle] = t.toISOString();
    });

    // 195 — le départ de la calisthénie : seulement si au moins un chiffre est donné et qu'il diffère de ce que la base porte.
    if (e.depart_calisthenie !== undefined && e.depart_calisthenie !== null) {
      var dep = departCalisthenieValide(Object.assign({}, e.depart_calisthenie, { le: quand.slice(0, 10) }));
      if (dep !== null && !memeDepart(dep, p.depart_calisthenie)) sortie.depart_calisthenie = dep;
    }

    if (e.fait === true) sortie.questionnaire_fait_le = quand;
    return sortie;
  }

  // ══ « TON BUT » ET « TON TEMPS », AU PROFIL (60-2a, QUESTIONNAIRE-COACH-V2 §6) ═
  //
  // Les mêmes réponses que le questionnaire, une ligne à la fois : elles s'écrivent
  // par `preparerChamps` (ci-dessus), donc `objectif_depuis` suit un objectif qui
  // change, et une réponse inchangée n'écrit rien. Les phrases d'aide (#382 les avait
  // retirées : elles promettaient un effet absent) sont revenues avec leurs lecteurs
  // (60-2b) : voir `AIDE_OBJECTIF`, `optionsTemps`. `ouvrir(cle)` ouvre
  // la feuille de la ligne (`objectif`, `priorites`, `temps_reponse`) : le voile vit chez l'appelant.
  // `sousPriorite` (25/12/2026) : ce que l'app sait de la priorité choisie (« Tes séances n'ont pas changé »), ou `null`.
  function sectionBut(profil, ouvrir, sousPriorite) {
    var p = profil || {}, priorite = { libelle: 'Ma priorité', valeur: resumeDesPriorites(choixRepondu(p)), surChoix: function () { ouvrir('priorites'); } };
    if (sousPriorite) priorite.sous = sousPriorite;
    return {
      titre: 'MON BUT',
      lignes: [
        { libelle: 'But d’entraînement', valeur: libelleDe(OBJECTIFS, p.objectif),
          surChoix: function () { ouvrir('objectif'); } },
        // 225 — ce que j'entretiens en plus (1 à 3 séries dures par semaine, intensité gardée).
        { libelle: 'Objectifs en entretien', valeur: resumeDesEntretiens(p),
          surChoix: function () { ouvrir('entretien'); } },
        priorite
      ]
    };
  }

  // LES PHRASES D'AIDE de « Ton but » et « Ton temps » (ECRAN-PROFIL §4 bis, 08/10/2026,
  // 60-2b) : chaque réponse dit ce que le coach en fait — maintenant que quelque chose la
  // lit. Elles s'écrivent ICI, une fois : l'écran ne compose aucun mot.
  //   · Objectif et Priorités : une phrase sous le titre de la feuille ;
  //   · Ton temps : une sous-ligne par réponse, et seulement pour celles que quelque chose
  //     lit en séance — « C'est mon maximum » et « J'ai de la marge » n'ont pas de phrase.
  // 23/12/2026 (logique d'ensemble, constat 3) — le but est la RACINE, pas un réglage parmi d'autres : la phrase dit les trois choses qu'il règle
  // (les reps : `programme.reps` et `blocs` ; la montée : `chargeAvantLesReps` ; la construction : `programme.gabarit`).
  var AIDE_OBJECTIF = 'Ton but règle tes reps, la façon de monter ta charge et la construction de ton programme.';
  function aideObjectif() { return AIDE_OBJECTIF; }
  // Les buts de la feuille, avec leurs deux phrases lues dans la fiche du but (`Modele`, `explique`).
  function optionsDesButs() {
    return OBJECTIFS.map(function (o) {
      var e = racine.THModele.specialiteDe(o.cle).explique;
      return { cle: o.cle, libelle: o.libelle, sous: e.qui, detail: e.programme };
    });
  }
  // 23/12/2026 — CHANGER DE BUT NE PASSE PLUS EN SILENCE (décision d'Aurélien du 23/12 sur maquette ; « une décision ne s'efface jamais en silence »).
  // `de`, `vers` : les clés du but (`null` = sans réponse). `o` : { duCoach (le programme en cours vient du coach), blocOuvert (un bloc est en cours), enPhase (c'est une phase), sansCoach (« Juste un carnet ») }.
  // Rend `null` quand rien de ce que la personne voit ne change (même fiche, ou aucune ligne) : l'app écrit alors comme avant. Sinon la feuille :
  // `{ titre, lignes, options: [{ cle: 'refaire' | 'garder', libelle, sous }] }`. Chaque ligne se LIT sur l'écart des deux fiches de spécialité
  // (`Modele.specialiteDe`) : aucun nom de but n'est comparé ici, une fiche qui change change la feuille. Aucune reco : aucune source lue ne dit
  // s'il faut refaire un programme à un changement de but (`reco.js` : pas de source, pas de reco) ; l'ordre des deux choix suit le FAIT
  // (un programme du coach a été construit pour l'ancien but : « Refaire » d'abord ; des séances à soi : « Garder » d'abord).
  var CHANGER_DE_BUT = {
    // Ce que devient le bloc en cours dépend du choix : chaque bouton le dit pour lui.
    // Le même mot que sur ses écrans : un programme de force a des phases.
    blocGarde: function (phase) { return phase ? 'Ta phase en cours se termine comme prévu. La suivante suit ton nouveau but.' : 'Ton bloc en cours se termine comme prévu. Le suivant suit ton nouveau but.'; },
    blocArrete: function (phase) { return (phase ? 'Ta phase' : 'Ton bloc') + ' en cours s’arrête.'; },
    charge: 'Sur tes barres principales, je monte la charge et je garde les reps.',
    reps: 'Je fais monter tes reps avant ta charge.',
    construit: 'Ton programme a été construit pour ton ancien but.',
    refaire: { cle: 'refaire', libelle: 'Refaire mon programme', sous: 'Je le construis pour ton nouveau but. Tu le vois avant de valider.' },
    garder: { cle: 'garder', libelle: 'Garder mes séances', sous: 'Tes séances restent. Seules mes propositions suivent ton nouveau but.' },
    garderCarnet: { cle: 'garder', libelle: 'Garder mes séances', sous: 'Tes séances restent telles quelles.' }
  };
  function changementDeBut(de, vers, o) {
    var M = racine.THModele, x = o || {};
    var a = M.specialiteDe(de), b = M.specialiteDe(vers);
    if (a === b) return null;
    var lignes = [], T = CHANGER_DE_BUT;
    var blocs = a.blocs.premier !== b.blocs.premier || a.blocs.suivant !== b.blocs.suivant || a.blocs.menu !== b.blocs.menu;
    var bloc = !x.sansCoach && !!x.blocOuvert && blocs;
    if (!x.sansCoach && a.chargeAvantLesReps.barre !== b.chargeAvantLesReps.barre) lignes.push(b.chargeAvantLesReps.barre ? T.charge : T.reps);
    var bati = a.programme.gabarit !== b.programme.gabarit || a.programme.seriesPrincipal !== b.programme.seriesPrincipal ||
      a.programme.reps.join() !== b.programme.reps.join();
    if (x.duCoach && bati) lignes.push(T.construit);
    if (!lignes.length && !bloc) return null;
    var nomDe = libelleDe(OBJECTIFS, de), nomVers = libelleDe(OBJECTIFS, vers);
    if (!nomVers) return null;
    var et = function (option, suite) { return bloc ? Object.assign({}, option, { sous: option.sous + ' ' + suite }) : option; };
    var garder = et(x.sansCoach ? T.garderCarnet : T.garder, T.blocGarde(x.enPhase === true)), refaire = et(T.refaire, T.blocArrete(x.enPhase === true));
    return { titre: nomDe ? 'Tu passes de ' + nomDe + ' à ' + nomVers + '.' : 'Ton but devient ' + nomVers + '.',
             lignes: lignes, options: x.sansRefaire ? [garder] : x.duCoach ? [refaire, garder] : [garder, refaire] };
  }
  // 30/12/2026 — « MA SEMAINE » CHANGÉE, LE PROGRAMME NON : la question qui suit l'écriture. `n` : les séances du programme suivi. `null` : le programme suit déjà, ou rien n'est à refaire.
  function semaineChangee(v, n) {
    var G = racine.THGenerateur;
    if (!(v >= G.JOURS_MIN && v <= G.JOURS_MAX) || !(n >= 1) || v === n) return null;
    return { titre: 'Tu vises maintenant ' + v + ' séances', aide: 'Ton programme, lui, en a toujours ' + n + '. Le refaire pour ' + v + ' séances\u00a0?' };
  }
  function dureeChangee(v, avant) {
    if (!(v >= 1) || v === avant) return null;
    return { titre: 'Tu vises maintenant ' + v + '\u00a0min', aide: (avant ? 'Ton programme, lui, est toujours fait pour ' + avant + '\u00a0min.' : 'Ton programme, lui, n’a pas changé.') + ' Le refaire pour ' + v + '\u00a0min\u00a0?' };
  }
  // 225 — ce que le coach fait d'un objectif en entretien (une phrase sous le titre de la feuille ; la voix : un fait, au tu).
  // Le nombre de la phrase se LIT (`ENTRETIEN_MAX`), jamais écrit : changer la borne change la phrase.
  // 25/12/2026 — elle dit ce qui est VRAI : `entreeDuProgramme` ne passe pas ces objectifs au générateur, aucune série ne s'ajoute (elle promettait « une à trois séries dures par semaine »).
  function aideEntretien() {
    var M = racine.THModele;
    return 'Jusqu’à ' + M.enLettres(ENTRETIEN_MAX) + ' objectifs en plus du principal. Ton programme suit ton but principal : je n’y ajoute pas de séries pour eux. Ils comptent dans certaines de mes propositions, comme les séries plus légères ou tes défis.';
  }
  var AIDE_TEMPS = {
    moins: 'Quand ta routine dépasse ta durée visée, je te propose de la raccourcir dès son ouverture.',
    varie: 'Quand ta routine dépasse ta durée visée, sa durée change de couleur dans Programme.'
  };

  // Les quatre réponses de « Ton temps », celles qui ont une phrase la portant en sous-ligne.
  function optionsTemps() {
    return TEMPS_REPONSES.map(function (o) {
      return Object.prototype.hasOwnProperty.call(AIDE_TEMPS, o.cle)
        ? { cle: o.cle, libelle: o.libelle, sous: AIDE_TEMPS[o.cle] } : { cle: o.cle, libelle: o.libelle };
    });
  }

  // ── « MOINS EN CE MOMENT » DEMANDE COMBIEN (60-2c, QUESTIONNAIRE §3) ──────────
  //
  // Choisir « Moins en ce moment » fait apparaître JUSTE DESSOUS les durées de `DUREES_DE_MOINS`
  // (30 min depuis le 30/12/2026) : sans durée, la réponse n'a pas de lecteur (`Moteur.reponseDeTemps` ne lit que
  // `duree_seance_min`). UNE SEULE fonction compose ces puces pour l'écran 7 du questionnaire
  // ET pour la feuille « Ton temps » du Profil — elle ne dessine rien et ne lit rien :
  //   · `declaree`   — `duree_seance_min` (la durée visée, déclarée), ou `null` ;
  //   · `habituelle` — la durée habituelle MONTRÉE (la médiane des séances, un nombre), ou `null` ;
  //   · `choisie`    — la puce que la personne vient de toucher, ou `null`.
  // `valeur` (la puce cochée) : celle qu'on vient de toucher ; sinon la durée visée, SI elle est
  // l'une d'elles ET plus courte que l'habituelle (« moins » que d'habitude) ; sinon aucune.
  // L'écriture reste `preparerChamps` : `duree_seance_min` avec `temps_reponse`, et rien du tout
  // tant qu'aucune puce n'est touchée.
  var DUREES_DE_MOINS = [30, 45, 60, 75, 90];
  // 31/12/2026 (phrase validée par Aurélien) — ce que compte la durée d'une séance, sous chaque endroit où on la choisit. La règle qu'elle dit : `Construction.resserrerLaSemaine`.
  function phraseDeLaDuree(minutes) {
    return (typeof minutes === 'number' && minutes > 0 ? minutes + '\u00a0min' : 'Le temps') + ' de musculation, séries de chauffe comprises. L’échauffement et les étirements s’ajoutent.';
  }
  var TITRE_DUREES_DE_MOINS = 'Combien de temps par séance ?';

  function pucesDeMoins(declaree, habituelle, choisie) {
    var dedans = function (v) { return DUREES_DE_MOINS.indexOf(Number(v)) >= 0; };
    var valeur = null;
    if (dedans(choisie)) valeur = Number(choisie);
    else if (dedans(declaree) && typeof habituelle === 'number' && Number(declaree) < habituelle) valeur = Number(declaree);
    return {
      cle: 'dureeMoins', titre: TITRE_DUREES_DE_MOINS, valeur: valeur, note: phraseDeLaDuree(valeur),
      options: DUREES_DE_MOINS.map(function (n) { return { cle: n, libelle: n + ' min' }; })
    };
  }

  // La ligne « Ton temps », sous la durée d'une séance (« Ta semaine »).
  function ligneTemps(profil, ouvrir) {
    return { libelle: 'Mon temps', valeur: libelleDe(TEMPS_REPONSES, (profil || {}).temps_reponse),
             surChoix: function () { ouvrir('temps_reponse'); } };
  }

  // « Terminer mon questionnaire › », en tête du Profil tant qu'il n'est pas rempli
  // (QUESTIONNAIRE §2) ; `null` sinon — y compris pour une ligne qu'on ne connaît
  // pas (même règle que l'ouverture : on ne devine pas).
  function ligneQuestionnaire(profil, ouvrir) {
    if (!questionnaireAFaire(profil)) return null;
    return { libelle: 'Terminer mon questionnaire', surChoix: ouvrir };
  }

  // ══ LE PROGRAMME CONSTRUIT, AU PROFIL (60-4, ECRAN-PROFIL §4 bis, G10) ════════
  //
  // Dans la section du matériel : « Zones raides » et « Refaire mon programme » (les deux
  // questions de l'écran 8b, puis l'aperçu ; un NOUVEAU dossier, l'ancien reste). Chaque phrase dit ce qui est
  // branché : le programme construit lit les écartés, rien d'autre.
  var PHRASE_REFAIRE = 'Je te pose quelques questions et je te construis un nouveau dossier. Le tien reste tel quel.';

  // `ouvrir(quoi)` : 'raides' ou 'refaire'. Les lignes sont rendues par `rendreProfil` comme les autres.
  function lignesProgramme(profil, ouvrir) {
    var lignes = [];
    lignes.push({ libelle: 'Refaire mon programme', sous: PHRASE_REFAIRE, sansValeur: true,
                  surChoix: function () { ouvrir('refaire'); } });
    // 194-1 — les zones du bloc de mobilité ; les valider le remet s'il s'était arrêté.
    lignes.push({ libelle: 'Zones raides', sous: phraseRaides(), valeur: libelleDesZonesRaides(profil), surChoix: function () { ouvrir('raides'); } });
    return lignes;
  }

  // ══ MA SALLE (MOTEUR §10 bis, ECRAN-PROFIL §2.4 quinquies — 108, décidé le 15/10/2026) ══
  //
  // « Seulement pour qui le déclare ; non renseigné, rien ne change (on suppose qu'on peut ajouter des disques). »
  // Une fois, dans le Profil : les barres fixes EZ et droites (les poids cochés), et les haltères (jusqu'à X kg, de
  // Y en Y). Les machines : pas pour l'instant. En base, UNE colonne (`profiles.ma_salle`, jsonb, v2_088) :
  //   `{ barres_ez: [10, 15, …], barres_droites: [10, …], halteres: { max: 40, pas: 2 } | [{ jusqua, pas }, …] | null }`,
  //   ou `NULL` (les tranches : 123, v2_095 — plus bas).
  // Les bornes ci-dessous DOUBLENT la contrainte `profiles_ma_salle_ok` : un 23514 bloquerait l'envoi de TOUT le
  // profil (la file le classe définitif) — on refuse avant, on ne l'envoie pas.
  //
  // ⚠️ LES HALTÈRES SE DÉCLARENT PAR HALTÈRE, comme une salle les range (« jusqu'à 40 kg, de 2 en 2 ») ; les séries
  // les notent pour la PAIRE (MOTEUR §10.1 : 92 kg = 2 × 46). La conversion est faite ici, une fois.
  var SALLE_BARRE_MIN = 1, SALLE_BARRE_MAX = 100, SALLE_BARRES_MAX = 20;
  var SALLE_HALTERES_MIN = 1, SALLE_HALTERES_MAX = 100, SALLE_PAS_MIN = 0.5, SALLE_PAS_MAX = 10;
  var PHRASE_SALLE = 'Le matériel que ta salle a. Tes charges, elles, se lisent dans ton historique.';

  // Un nombre (jamais une chaîne : la contrainte refuse « "10" »), au demi-kilo.
  function auDemi(v) {
    if (typeof v !== 'number' || !isFinite(v)) return null;
    return Math.abs(v * 2 - Math.round(v * 2)) < 1e-9 ? Math.round(v * 2) / 2 : null;
  }
  // Une liste de barres valide : des poids au demi-kilo, de 1 à 100 kg, sans doublon, croissants, au plus 20 ; ou
  // `null` si un poids est hors bornes (on refuse, on ne corrige pas en silence).
  function barresValides(l) {
    if (l === null || l === undefined) return [];
    if (!Array.isArray(l)) return null;
    var sortie = [];
    for (var i = 0; i < l.length; i++) {
      var v = auDemi(l[i]);
      if (v === null || v < SALLE_BARRE_MIN || v > SALLE_BARRE_MAX) return null;
      if (sortie.indexOf(v) < 0) sortie.push(v);
    }
    sortie.sort(function (a, b) { return a - b; });
    return sortie.length > SALLE_BARRES_MAX ? null : sortie;
  }
  // 123 (16/10/2026, v2_095) — LES HALTÈRES PAR TRANCHES. Demande d'Aurélien, mot pour mot : « Ok ma salle, par contre
  // pour les petites haltères de 1 à 10 c'est de 1 en 1 » (Basic-Fit : de 1 en 1 jusqu'à 10 kg, puis de 2 en 2
  // jusqu'à 40). Une tranche `{ jusqua, pas }` donne les multiples de son pas, de la fin de la précédente (exclue ; 0
  // pour la première) à son « jusqu'à » (inclus) ; 1 à 3 tranches, des « jusqu'à » croissants, chaque pas au plus la
  // longueur de sa tranche (il y a toujours une charge dedans — `pas ≤ max` d'avant). DEUX FORMES ÉCRITES :
  //   · UNE tranche : l'ancienne, `{ max, pas }` — acceptée par v2_088 comme par v2_095, lue par toutes les apps en
  //     circulation (un autre appareil resté sur une version d'avant ne perd pas la salle) ;
  //   · deux ou trois : la liste `[{ jusqua, pas }, …]` (v2_095). Avant la migration, la base la refuse (23514) : la
  //     colonne sort de l'envoi, la salle d'avant est gardée, le Profil le dit (le mécanisme de 116, `estRefusDefinitif`)
  //     — rien n'est inventé (aucune tranche « équivalente » écrite à la place de celle déclarée).
  // L'ancienne forme est lue comme une tranche unique, jamais réécrite sans geste. `halteresValides` rend la forme
  // écrite ; `tranchesDe` la liste des tranches, quelle que soit la forme.
  var SALLE_TRANCHES_MAX = 3;
  function tranchesValides(l) {
    if (!Array.isArray(l) || !l.length || l.length > SALLE_TRANCHES_MAX) return undefined;
    var t = [];
    for (var i = 0; i < l.length; i++) {
      var x = l[i];
      if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
      var j = auDemi(x.jusqua), pas = auDemi(x.pas);
      if (j === null || pas === null || j < SALLE_HALTERES_MIN || j > SALLE_HALTERES_MAX ||
          pas < SALLE_PAS_MIN || pas > SALLE_PAS_MAX) return undefined;
      t.push({ jusqua: j, pas: pas });
    }
    t.sort(function (a, b) { return a.jusqua - b.jusqua; });
    for (var k = 0; k < t.length; k++) {
      var debut = k ? t[k - 1].jusqua : 0;
      if (t[k].jusqua <= debut || t[k].pas > t[k].jusqua - debut) return undefined;
    }
    return t;
  }
  function halteresValides(h) {
    if (h === null || h === undefined) return null;
    if (typeof h !== 'object') return undefined;
    var t = Array.isArray(h) ? tranchesValides(h) : tranchesValides([{ jusqua: h.max, pas: h.pas }]);
    if (t === undefined) return undefined;
    return t.length === 1 ? { max: t[0].jusqua, pas: t[0].pas } : t;
  }
  // Les tranches d'une forme écrite (valide), ou `[]`.
  function tranchesDe(h) {
    if (!h) return [];
    return Array.isArray(h) ? h.map(function (t) { return { jusqua: t.jusqua, pas: t.pas }; })
      : [{ jusqua: h.max, pas: h.pas }];
  }
  // Les charges PAR HALTÈRE que les tranches font, croissantes : Aurélien, 1 … 10, 12, 14 … 40.
  function chargesDesTranches(tranches) {
    var sortie = [], debut = 0;
    (tranches || []).forEach(function (t) {
      for (var k = Math.floor(debut / t.pas + 1e-9) + 1; k * t.pas <= t.jusqua + 1e-9 && sortie.length < 400; k++) {
        var v = Math.round(k * t.pas * 100) / 100;
        if (v > debut + 1e-9) sortie.push(v);
      }
      debut = t.jusqua;
    });
    return sortie;
  }
  // 132 (B3, ECRAN-PROFIL §2.4 sexies, MOTEUR §10 ter) — MES ÉLASTIQUES : deux listes, chacune rangée de la plus
  // forte à la plus légère (l'ORDRE est la donnée : le coach ne lit que lui). `elastiques` (v2_099) : `[{ nom, kg? }]`,
  // le kg facultatif (il ne sert qu'à rattacher un ancien historique noté en kg) ; `mini_bandes` (v2_102) : `[{ nom }]`.
  // `elastiques_par_nom` (v2_099) : un booléen, « J'ai noté une aide à l'élastique : en kg / par son nom ».
  // Les bornes DOUBLENT `profiles_ma_salle_elastiques_ok` et `profiles_ma_salle_mini_bandes_ok` : 10 au plus par
  // liste, un nom de 1 à 30 caractères sans espace au bord, un kg de 0,5 à 100 au demi-kilo. Et une de plus que la
  // base, décidée au prompt 132 : deux élastiques d'une même liste n'ont jamais le même nom (sans compter la casse —
  // « Noir » et « noir » se confondraient dans la feuille de choix).
  var ELASTIQUES_MAX = 10, ELASTIQUE_NOM_MAX = 30, ELASTIQUE_KG_MIN = 0.5, ELASTIQUE_KG_MAX = 100;
  var NOM_ELASTIQUE = /^[^ ](.{0,28}[^ ])?$/;
  function nomElastiqueValide(n) {
    return typeof n === 'string' && n.length <= ELASTIQUE_NOM_MAX && NOM_ELASTIQUE.test(n) ? n : null;
  }
  function cleDeNom(n) { return String(n).toLowerCase(); }
  // Une liste valide, dans son ordre (jamais triée : l'ordre est la déclaration), ou `null` (refusée).
  function elastiquesValides(l, avecKg) {
    if (l === null || l === undefined) return [];
    if (!Array.isArray(l) || l.length > ELASTIQUES_MAX) return null;
    var vus = {}, sortie = [];
    for (var i = 0; i < l.length; i++) {
      var x = l[i];
      if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
      var cles = Object.keys(x);
      for (var k = 0; k < cles.length; k++) {
        if (cles[k] !== 'nom' && !(avecKg && cles[k] === 'kg')) return null;
      }
      var nom = nomElastiqueValide(x.nom);
      if (nom === null || vus[cleDeNom(nom)]) return null;
      vus[cleDeNom(nom)] = true;
      var e = { nom: nom };
      if (avecKg && x.kg !== undefined && x.kg !== null) {
        var kg = auDemi(x.kg);
        if (kg === null || kg < ELASTIQUE_KG_MIN || kg > ELASTIQUE_KG_MAX) return null;
        e.kg = kg;
      }
      sortie.push(e);
    }
    return sortie;
  }

  // 190 (MOTEUR §10.2, décision d'Aurélien du 30/10/2026) — « LE PLUS PETIT DISQUE » et « UNE BARRE DE TRACTION » : les deux
  // lignes de Ma salle que lisent le cran de la barre (`THMoteur.pasDeLaBarre`) et le générateur (`demandeUneBarreDeTraction`).
  // En base (v2_119) : `plus_petit_disque`, kg PAR CÔTÉ, de 0,25 à 5 au pas de 0,25 ; `barre_traction`, un booléen. Absents =
  // inconnu : « Je ne sais pas » RETIRE la clé (jamais `false`, jamais 0). Les bornes DOUBLENT `profiles_ma_salle_equipement_ok`.
  var SALLE_DISQUE_MIN = 0.25, SALLE_DISQUE_MAX = 5, SALLE_DISQUE_PAS = 0.25;
  var DISQUES_PROPOSES = [0.5, 1.25, 2.5];
  var INCONNU = 'inconnu';
  // `undefined` : hors bornes (refusé) ; `null` : inconnu ; sinon le nombre.
  function disqueValide(v) {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'number' || !isFinite(v) || v < SALLE_DISQUE_MIN || v > SALLE_DISQUE_MAX) return undefined;
    return Math.abs(v / SALLE_DISQUE_PAS - Math.round(v / SALLE_DISQUE_PAS)) < 1e-9 ? v : undefined;
  }

  // 205 — `null` : pas déclaré ; `undefined` : illisible (un disque hors de la liste, un doublon) ; sinon le tableau, du plus lourd au plus léger.
  function disquesAbsentsValides(v) {
    if (v === null || v === undefined) return null;
    var tous = racine.THMoteur.DISQUES_STANDARD;
    if (!Array.isArray(v)) return undefined;
    for (var i = 0; i < v.length; i++) if (tous.indexOf(v[i]) < 0 || v.indexOf(v[i]) !== i) return undefined;
    return tous.filter(function (k) { return v.indexOf(k) >= 0; });
  }

  // LA DÉCLARATION, normalisée : l'objet tel qu'il s'écrit, `null` quand rien n'est déclaré (non renseigné), ou
  // `undefined` quand une valeur est hors bornes (refusée : rien ne s'écrit).
  // 132 — les élastiques n'y figurent que déclarés : une salle sans élastique s'écrit exactement comme avant
  // (`{ barres_ez, barres_droites, halteres }`), lisible par une app d'avant 132.
  function salleValide(v) {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'object' || Array.isArray(v)) return undefined;
    var ez = barresValides(v.barres_ez), droites = barresValides(v.barres_droites), h = halteresValides(v.halteres);
    if (ez === null || droites === null || h === undefined) return undefined;
    var el = elastiquesValides(v.elastiques, true), mini = elastiquesValides(v.mini_bandes, false);
    var parNom = v.elastiques_par_nom;
    if (el === null || mini === null) return undefined;
    if (parNom !== undefined && parNom !== null && typeof parNom !== 'boolean') return undefined;
    // 159 — « une barre EZ / droite qu'on charge » : deux booléens, absents = non (v2_111, `profiles_ma_salle_chargees_ok`).
    var chEz = v.barre_ez_chargee, chDr = v.barre_droite_chargee;
    if ((chEz !== undefined && chEz !== null && typeof chEz !== 'boolean') ||
        (chDr !== undefined && chDr !== null && typeof chDr !== 'boolean')) return undefined;
    // 190 — le plus petit disque et la barre de traction (v2_119, `profiles_ma_salle_equipement_ok`).
    var dq = disqueValide(v.plus_petit_disque), bt = v.barre_traction;
    if (dq === undefined) return undefined;
    // 205 — les disques que la salle n'a pas (v2_127, `profiles_ma_salle_disques_ok`) et le poids de la barre.
    var absents = disquesAbsentsValides(v.disques_absents), barreKg = v.barre_kg;
    if (absents === undefined) return undefined;
    if (barreKg !== undefined && barreKg !== null && racine.THMoteur.BARRES_PROPOSEES.indexOf(barreKg) < 0) return undefined;
    if (barreKg === undefined) barreKg = null;
    if (bt !== undefined && bt !== null && typeof bt !== 'boolean') return undefined;
    if (!ez.length && !droites.length && h === null && !el.length && !mini.length && parNom !== true &&
        chEz !== true && chDr !== true && dq === null && absents === null && barreKg === null && typeof bt !== 'boolean') return null;
    var s = { barres_ez: ez, barres_droites: droites, halteres: h };
    if (dq !== null && absents === null) s.plus_petit_disque = dq;   // 205 — les disques déclarés prennent la place de l'ancienne ligne
    if (absents !== null) s.disques_absents = absents;
    if (barreKg !== null) s.barre_kg = barreKg;
    if (typeof bt === 'boolean') s.barre_traction = bt;
    if (el.length) s.elastiques = el;
    if (mini.length) s.mini_bandes = mini;
    if (parNom === true) s.elastiques_par_nom = true;
    if (chEz === true) s.barre_ez_chargee = true;
    if (chDr === true) s.barre_droite_chargee = true;
    return s;
  }
  // La salle d'un profil, lisible, ou `null` (absente, illisible, ou une colonne pas encore là : rien ne change).
  function salleDe(profil) {
    var s = salleValide(profil && profil.ma_salle);
    return s === undefined ? null : s;
  }
  // Les gestes de la feuille, en fonctions pures (la feuille garde un brouillon ; « Valider » l'écrit).
  // 123 — les haltères du brouillon : `null` (« Pas d'haltères », ou rien de déclaré), ou les lignes de la feuille,
  // une par tranche : `{ jusqua (null : vide ou illisible), pas, pasChoisi }`.
  function brouillonSalle(profil) {
    var s = salleDe(profil);
    // 132 — les élastiques suivent le brouillon : « Valider » les barres ne les efface pas.
    return s ? { barres_ez: s.barres_ez.slice(), barres_droites: s.barres_droites.slice(),
                 halteres: s.halteres ? tranchesDe(s.halteres).map(function (t) {
                   return { jusqua: t.jusqua, pas: t.pas, pasChoisi: true };
                 }) : null,
                 elastiques: (s.elastiques || []).map(function (e) { return Object.assign({}, e); }),
                 mini_bandes: (s.mini_bandes || []).map(function (e) { return Object.assign({}, e); }),
                 elastiques_par_nom: s.elastiques_par_nom === true,
                 barre_ez_chargee: s.barre_ez_chargee === true, barre_droite_chargee: s.barre_droite_chargee === true,
                 plus_petit_disque: s.plus_petit_disque === undefined ? null : s.plus_petit_disque,
                 disques_absents: s.disques_absents === undefined ? null : s.disques_absents.slice(),
                 barre_kg: s.barre_kg === undefined ? null : s.barre_kg,
                 barre_traction: typeof s.barre_traction === 'boolean' ? s.barre_traction : null }
             : { barres_ez: [], barres_droites: [], halteres: null, elastiques: [], mini_bandes: [], elastiques_par_nom: false,
                 barre_ez_chargee: false, barre_droite_chargee: false, plus_petit_disque: null, disques_absents: null, barre_kg: null, barre_traction: null };
  }
  // 190 — LES DEUX LIGNES, UN SEUL ÉDITEUR : le questionnaire (« Ajuster Ma salle ») et la feuille « Ma salle » du Profil
  // dessinent ces mêmes lignes (puces) et passent par les mêmes gestes. `valeur` d'une ligne : la clé de la puce choisie —
  // « Je ne sais pas » (`inconnu`) quand rien n'est déclaré.
  var LIGNES_MATERIEL = {
    disques: { titre: 'Mes disques', multiple: true,
      // Ce que je suppose sans réponse se lit dans le moteur (`disquesPresentsDe`), jamais recopié.
      aide: function () {
        return 'Allume les disques de ta salle, grise les autres. Le plus petit donne le cran de ta barre. Sans réponse, je suppose ' + racine.THModele.kgListe(racine.THMoteur.disquesPresentsDe(null)) + '.';
      } },
    barre_kg: { titre: 'Ma barre', unite: 'kg',
      aide: 'Le poids de la barre sert à la feuille « Disques » ; 20 kg sans réponse.' },
    barre_traction: { titre: 'Une barre de traction',
      aide: 'Sans barre de traction, je ne te propose ni tractions ni exercices suspendus.' }
  };
  function libelleDisque(kg) {
    var M = racine.THModele;
    return M ? M.kgTexte(kg) : String(kg);
  }
  function optionsDeLaLigne(cle) {
    var inconnu = { cle: INCONNU, libelle: 'Je ne sais pas' };
    if (cle === 'disques') {
      return racine.THMoteur.DISQUES_STANDARD.map(function (kg) { return { cle: kg, libelle: libelleDisque(kg) }; });
    }
    if (cle === 'barre_kg') {
      return racine.THMoteur.BARRES_PROPOSEES.map(function (kg) { return { cle: kg, libelle: libelleDisque(kg) }; }).concat([inconnu]);
    }
    return [{ cle: 'oui', libelle: 'Oui' }, { cle: 'non', libelle: 'Non' }, inconnu];
  }
  // La clé de puce d'une valeur du brouillon (un disque qui n'est pas dans les puces — 0,75 — n'a pas de puce : aucune ne s'allume).
  function valeurDeLaLigne(brouillon, cle) {
    var b = brouillon || {};
    if (cle === 'barre_kg') return b.barre_kg > 0 ? b.barre_kg : INCONNU;   // 30/12/2026 : sans réponse, aucun poids allumé (20 kg est supposé, l'aide le dit)
    return b.barre_traction === true ? 'oui' : b.barre_traction === false ? 'non' : INCONNU;
  }
  function lignesMateriel(brouillon) {
    return ['disques', 'barre_kg', 'barre_traction'].map(function (cle) {
      var l = LIGNES_MATERIEL[cle];
      var r = { cle: cle, titre: l.titre, aide: typeof l.aide === 'function' ? l.aide() : l.aide, options: optionsDeLaLigne(cle) };
      // 205 — les disques : des puces à choix multiple, allumées = PRÉSENTS (un disque gris est un disque que la salle n'a pas).
      if (cle === 'disques') { r.multiple = true; r.absence = true; r.valeurs = racine.THMoteur.disquesPresentsDe(brouillon); }   // 215 : une puce éteinte dit « absent »
      else r.valeur = valeurDeLaLigne(brouillon, cle);
      return r;
    });
  }
  // Le geste : une puce touchée. `inconnu` écrit `null` (la clé part de la base) ; une clé ou une valeur inconnue est sans effet.
  function poserReglageMateriel(brouillon, cle, valeur) {
    var b = Object.assign({}, brouillon || {});
    if (cle === 'disques') {
      // 205 — un toucher grise un disque, un autre le rend ; la liste part de ce qui est lu (déclaré, ancien disque, ou défaut).
      var Mo = racine.THMoteur;
      if (Mo.DISQUES_STANDARD.indexOf(valeur) < 0) return b;
      var abs = Mo.disquesAbsentsDe(b);
      abs = abs.indexOf(valeur) >= 0 ? abs.filter(function (k) { return k !== valeur; }) : abs.concat([valeur]);
      b.disques_absents = Mo.DISQUES_STANDARD.filter(function (k) { return abs.indexOf(k) >= 0; });
      b.plus_petit_disque = null;
    } else if (cle === 'barre_kg') {
      if (valeur === INCONNU) b.barre_kg = null;
      else if (racine.THMoteur.BARRES_PROPOSEES.indexOf(valeur) >= 0) b.barre_kg = valeur;
    } else if (cle === 'plus_petit_disque') {
      if (valeur === INCONNU) b.plus_petit_disque = null;
      else if (DISQUES_PROPOSES.indexOf(valeur) >= 0) b.plus_petit_disque = valeur;
    } else if (cle === 'barre_traction') {
      if (valeur === INCONNU) b.barre_traction = null;
      else if (valeur === 'oui') b.barre_traction = true;
      else if (valeur === 'non') b.barre_traction = false;
    }
    return b;
  }
  // La barre de traction (`true`, `false`) ou `null` (inconnue) : `barreTractionDe`. Le plus petit disque se lit dans le moteur (`plusPetitDisquePresent`).
  // 205 — le poids de la barre (20 kg sans réponse) et les disques présents, lus sur la salle du profil.
  function barreDe(profil) { return racine.THMoteur.barreDeLaSalle(salleDe(profil)); }
  function disquesPresentsDuProfil(profil) { return racine.THMoteur.disquesPresentsDe(salleDe(profil)); }
  // 205 — « Barre 20 kg › » de la feuille « Disques » : les champs à écrire pour ce poids de barre (`null` : poids refusé).
  function champsBarre(profil, kg) {
    if (racine.THMoteur.BARRES_PROPOSEES.indexOf(kg) < 0) return null;
    var b = brouillonSalle(profil);
    b.barre_kg = kg;
    return champsSalle(b);
  }
  // 215 — « Mes disques › » de la feuille « Disques » : LE MÊME geste que « Ma salle » (`poserReglageMateriel`), appliqué à la
  // salle du profil ; les champs à écrire (`null` : disque inconnu).
  function champsDisque(profil, kg) {
    if (racine.THMoteur.DISQUES_STANDARD.indexOf(kg) < 0) return null;
    return champsSalle(poserReglageMateriel(brouillonSalle(profil), 'disques', kg));
  }
  // 215 — le résumé de la ligne : les disques présents, du plus lourd au plus léger (« 25 · 20 · 15 … »).
  function resumeDisques(profil) {
    var M = racine.THModele;
    return racine.THMoteur.disquesPresentsDe(salleDe(profil)).slice().sort(function (a, b) { return b - a; })
      .map(function (k) { return M.nombreSigne(k); }).join(' \u00b7 ');
  }
  function barreTractionDe(profil) {
    var s = salleDe(profil);
    return s && typeof s.barre_traction === 'boolean' ? s.barre_traction : null;
  }
  // 31/12/2026 — la personne a noté un élastique dans « Ma salle » ? Le matériel choisi ne le dit pas (« Sans matériel, ou avec des élastiques »).
  function aDesElastiques(profil) { var s = salleDe(profil); return !!s && (s.elastiques || []).length > 0; }
  // Les exercices qui demandent une barre de traction (une barre fixe, en hauteur), lus sur le catalogue : le SLUG et l'ÉQUIPEMENT
  // de la fiche — le catalogue n'a pas de colonne qui le dise (l'équipement des tractions est `aucun`), et c'est la seule liste. Les
  // tractions et toutes leurs variantes (supination, archer, lestées, négatives, à l'élastique), le muscle-up, les levers, les relevés
  // suspendus (genoux, jambes), le rowing inversé, les toes-to-bar. Sur une machine ou une poulie (tractions assistées à la machine),
  // pas de barre. `fiche` : `{ equipement }` (facultatif).
  function demandeUneBarreDeTraction(slug, fiche) {
    var eq = fiche && fiche.equipement;
    if (eq === 'machine' || eq === 'poulie' || eq === 'machine_smith') return false;
    var t = String(slug || '').split('_');
    function suite(a) {
      for (var i = 0; i + a.length <= t.length; i++) {
        var tout = true;
        for (var j = 0; j < a.length; j++) if (t[i + j] !== a[j]) { tout = false; break; }
        if (tout) return true;
      }
      return false;
    }
    return t.indexOf('traction') >= 0 || t.indexOf('tractions') >= 0 || t.indexOf('suspendu') >= 0 ||
      t.indexOf('suspendue') >= 0 || t.indexOf('suspendus') >= 0 || suite(['rowing', 'inverse']) ||
      suite(['muscle', 'up']) || suite(['front', 'lever']) || suite(['back', 'lever']) || suite(['toes', 'to', 'bar']);
  }
  // 23/12/2026 — LES DIPS DEMANDENT DES BARRES PARALLÈLES (ou des anneaux) : leur échelle au catalogue, sauf une marche sur machine. Jamais une liste d'exercices recopiée.
  function demandeDesBarresParalleles(fiche) {
    var f = fiche || {};
    return f.echelle === 'dips_torse' && f.equipement !== 'machine' && f.equipement !== 'poulie';
  }
  // 26/12/2026 — hors d'une salle, rien ne dit que la personne a des barres parallèles (le catalogue note les dips « aucun » matériel). Des dips dits ou déjà faits le disent.
  // `depart` : `departCalisthenieValide` ; `fiches` : celles des exercices déjà faits.
  function sansBarresParalleles(materiel, depart, fiches) {
    return !enSalle(materiel) && !(depart && depart.dips > 0) && !(fiches || []).some(demandeDesBarresParalleles);
  }
  // La barre de traction que la personne a dite absente : ce qui la demande sort du matériel (rangé, jamais caché, hors le
  // générateur qui ne le propose pas). `true` ou inconnue : rien ne sort.
  function sansBarreDeTraction(profil) { return barreTractionDe(profil) === false; }
  // LA RÈGLE « HORS DE MA SALLE » d'un exercice : son équipement sort du matériel déclaré (`estHorsMateriel`), ou il demande une
  // barre de traction que la personne a dite absente. Une seule fonction pour la recherche, les frères et les mentions : elle
  // RANGE (après), elle ne cache jamais (60-1). `autorises` : `equipementsDe(materiel)` ; `sansBarre` : `sansBarreDeTraction`.
  function estHorsDeMaSalle(slug, fiche, autorises, sansBarre) {
    return (!!autorises && estHorsMateriel(fiche && fiche.equipement, autorises)) ||
      (sansBarre === true && demandeUneBarreDeTraction(slug, fiche));
  }
  // Les haltères du brouillon : le « jusqu'à » tapé de la ligne `i` (`null` : effacé) et l'écart choisi (2 kg par
  // défaut, la maquette). Une seule ligne, sans « jusqu'à » ni écart choisi : pas d'haltères ; un écart sans
  // « jusqu'à » attend sa saisie (« Valider » n'écrit alors pas d'haltères, `halteresGardees`).
  function lignesHalteres(brouillon) {
    var h = brouillon && brouillon.halteres;
    return Array.isArray(h) ? h.map(function (l) { return Object.assign({}, l); }) : null;
  }
  // Ce qui part en base : `{ ma_salle }` — l'objet, ou `NULL` quand rien n'est déclaré ; `null` (rien à écrire)
  // quand le brouillon est hors bornes. Les haltères : une tranche → `{ max, pas }`, deux ou trois → la liste (123).
  function champsSalle(brouillon) {
    var b = Object.assign({}, brouillon || {});
    // Une ligne sans « jusqu'à » (un écart choisi sans le plus lourd) : rien à déclarer pour elle.
    var l = (lignesHalteres(b) || []).filter(function (x) { return x.jusqua !== null && x.jusqua !== undefined; });
    b.halteres = l.length ? l.map(function (x) { return { jusqua: x.jusqua, pas: x.pas }; }) : null;
    var s = salleValide(b);
    return s === undefined ? null : { ma_salle: s };
  }
  // La phrase d'un brouillon hors bornes (la feuille reste ouverte) : celle d'avant pour une tranche unique.
  function kgDit(kg) { return racine.THModele ? racine.THModele.kgTexte(kg) : String(kg); }
  function phraseHalteresHorsBornes(brouillon) {
    var l = lignesHalteres(brouillon) || [];
    var pas = (racine.THModele ? racine.THModele.nombreSigne(SALLE_PAS_MIN) : String(SALLE_PAS_MIN));
    if (l.length <= 1) {
      return 'Haltères : le plus lourd entre ' + SALLE_HALTERES_MIN + ' et ' + kgDit(SALLE_HALTERES_MAX) + ', un écart de ' +
        pas + ' à ' + kgDit(SALLE_PAS_MAX) + '.';
    }
    return 'Haltères : chaque « jusqu’à » entre ' + SALLE_HALTERES_MIN + ' et ' + kgDit(SALLE_HALTERES_MAX) +
      ', plus lourd que le précédent ; un écart de ' + pas + ' à ' + kgDit(SALLE_PAS_MAX) + ', pas plus grand que sa tranche.';
  }
  // 116 (audit du 16/10/2026, 03 #8) — UN « JUSQU'À » VIDÉ OU ILLISIBLE N'EFFACE PAS LES HALTÈRES DÉCLARÉS. Le champ
  // est numérique : une faute de frappe (« 4O ») s'y lit vide, et « Valider » écrivait la salle SANS haltères, sans
  // un mot. Haltères déjà déclarés et un « jusqu'à » absent du brouillon : la feuille reste ouverte, la ligne reprend
  // le « jusqu'à » déclaré (l'écart choisi est gardé), et une phrase dit pourquoi. `null` : rien à garder.
  // 123 — par ligne : avec autant de lignes que de tranches déclarées, chaque ligne vide reprend la sienne ; sinon
  // (une tranche ajoutée et laissée vide, rien de déclaré mais une autre ligne remplie) la feuille reste ouverte, rien
  // n'est repris, et la phrase dit quoi faire. Toutes vides et rien de déclaré : pas d'haltères (inchangé).
  function halteresGardees(profil, brouillon) {
    var l = lignesHalteres(brouillon);
    if (!l) return null;
    var vides = [];
    l.forEach(function (x, i) { if (x.jusqua === null || x.jusqua === undefined) vides.push(i); });
    if (!vides.length) return null;
    var s = salleDe(profil), declarees = s ? tranchesDe(s.halteres) : [];
    if (!declarees.length && vides.length === l.length) return null;
    if (declarees.length !== l.length) {
      return { brouillon: brouillon,
               phrase: '« Jusqu’à » vide ou illisible : remplis-le, ou retire la tranche.' };
    }
    var repris = [];
    vides.forEach(function (i) {
      l[i] = { jusqua: declarees[i].jusqua, pas: l[i].pas, pasChoisi: true };
      repris.push(racine.THModele ? racine.THModele.kgTexte(declarees[i].jusqua) : String(declarees[i].jusqua));
    });
    var b = Object.assign({}, brouillon, { halteres: l });
    return { brouillon: b,
             phrase: l.length === 1 ? '« Jusqu’à » vide ou illisible : tes haltères restent à ' + kgDit(declarees[0].jusqua) + '.'
               : '« Jusqu’à » vide ou illisible : je remets ' + racine.THModele.enumerer(repris) + '.' };
  }

  // 23/12/2026 (décision d'Aurélien, maquette « Les haltères de ta salle » v1, MOTEUR « Delta du 23/12/2026 — les haltères de ta salle ») — LES HALTÈRES
  // DE LA SALLE SE LISENT DE NOUVEAU, par la colonne qui existe déjà (`ma_salle.halteres`, les tranches de 123 : aucune colonne de plus). UNE lecture :
  // `chargesDHalteres` rend les charges NOTÉES de l'exercice (la paire × 2, l'haltère tenu × 1 : `Modele.chargeEstLaPaire`, le réglage de l'exercice compris),
  // croissantes, ou `[]` sans déclaration. `salleDeLExercice` en fait la salle du moteur ; le rack des scènes (`faits.js`) lit la même liste.
  function chargesDHalteres(profil, exo, reglage) {
    var s = salleDe(profil), t = s ? tranchesDe(s.halteres) : [];
    if (!t.length || !exo || exo.equipement !== 'haltere') return [];
    var f = racine.THModele.chargeEstLaPaire(exo, reglage) ? 2 : 1;
    return chargesDesTranches(t).map(function (v) { return Math.round(v * f * 100) / 100; });
  }
  // Des valeurs de DÉPART, jamais la vérité d'une salle : aucune source fiable n'en donne (l'écran le dit, `PHRASE_MODELES_DE_SALLE`). Une table de données ;
  // « Je ne sais pas » n'en fait pas partie : il retire la déclaration et le coach relit l'historique, comme avant.
  var MODELES_DE_SALLE = [
    { cle: 'quartier', nom: 'Salle de quartier', tranches: [{ jusqua: 30, pas: 2 }] },
    { cle: 'grande', nom: 'Grande salle', tranches: [{ jusqua: 10, pas: 1 }, { jusqua: 40, pas: 2 }] },
    { cle: 'maison', nom: 'Chez moi', tranches: [{ jusqua: 20, pas: 2 }] }
  ];
  var PHRASE_MODELES_DE_SALLE = 'Ce sont des valeurs de départ, pas celles de ta salle : corrige-les.';
  var PHRASE_HALTERES_DE_SALLE = 'Facultatif. Sans ça, je pars de ce que tu as déjà soulevé. Tes charges se notent comme dans l’appli : le poids de la paire.';
  function modeleDeSalleDe(brouillon) {
    var l = lignesHalteres(brouillon);
    if (!l || !l.length) return null;
    var m = MODELES_DE_SALLE.filter(function (x) {
      return x.tranches.length === l.length && x.tranches.every(function (t, i) { return t.jusqua === l[i].jusqua && t.pas === l[i].pas; });
    })[0];
    return m ? m.cle : null;
  }
  // Les gestes du brouillon, purs. `cle` d'un modèle ; `null` (« Je ne sais pas ») retire les haltères.
  function poserModeleDeSalle(brouillon, cle) {
    var m = MODELES_DE_SALLE.filter(function (x) { return x.cle === cle; })[0];
    return Object.assign({}, brouillon, { halteres: m ? m.tranches.map(function (t) { return { jusqua: t.jusqua, pas: t.pas, pasChoisi: true }; }) : null });
  }
  // Un cran de « jusqu'à » (de son pas) ou de « de … en … » (au demi-kilo) ; un cran qui ferait sortir la liste des bornes ne change rien.
  function bougerTranche(brouillon, i, champ, sens) {
    var l = lignesHalteres(brouillon);
    if (!l || !l[i] || (champ !== 'jusqua' && champ !== 'pas')) return brouillon;
    var x = l[i];
    if (x.jusqua === null || x.jusqua === undefined || x.pas === null || x.pas === undefined) return brouillon;
    var cran = champ === 'jusqua' ? x.pas : SALLE_PAS_MIN;
    var v = Math.round((x[champ] + (sens < 0 ? -cran : cran)) * 100) / 100;
    var essai = l.map(function (y, k) {
      if (k !== i) return y;
      var z = Object.assign({}, y, { pasChoisi: true });
      z[champ] = v;
      return z;
    });
    if (tranchesValides(essai.map(function (y) { return { jusqua: y.jusqua, pas: y.pas }; })) === undefined) return brouillon;
    return Object.assign({}, brouillon, { halteres: essai });
  }
  // Une plage de plus, au-delà de la dernière : de 2 en 2, sur dix kilos de plus (borné à 100). Au plus 3 plages (`SALLE_TRANCHES_MAX`).
  function ajouterTranche(brouillon) {
    var l = lignesHalteres(brouillon) || [];
    if (l.length >= SALLE_TRANCHES_MAX) return brouillon;
    var fin = l.length && l[l.length - 1].jusqua ? l[l.length - 1].jusqua : 0;
    var pas = 2, jusqua = Math.min(SALLE_HALTERES_MAX, fin + 10);
    if (jusqua <= fin || tranchesValides(l.concat([{ jusqua: jusqua, pas: pas }]).map(function (y) { return { jusqua: y.jusqua, pas: y.pas }; })) === undefined) return brouillon;
    return Object.assign({}, brouillon, { halteres: l.concat([{ jusqua: jusqua, pas: pas, pasChoisi: true }]) });
  }
  function retirerTranche(brouillon, i) {
    var l = lignesHalteres(brouillon);
    if (!l || !l[i]) return brouillon;
    l.splice(i, 1);
    return Object.assign({}, brouillon, { halteres: l.length ? l : null });
  }
  // Ce que le brouillon ferait : les charges PAR HALTÈRE et leur paire, ou `[]` (rien de valide).
  function apercuDesHalteres(brouillon) {
    var l = (lignesHalteres(brouillon) || []).filter(function (x) { return x.jusqua !== null && x.jusqua !== undefined && x.pas !== null && x.pas !== undefined; });
    var t = l.length ? tranchesValides(l.map(function (x) { return { jusqua: x.jusqua, pas: x.pas }; })) : undefined;
    return t === undefined ? [] : chargesDesTranches(t).map(function (v) { return { haltere: v, paire: Math.round(v * 200) / 100 }; });
  }
  // Le début de chaque plage (pour « de … à … ») : le pas de la première, puis la fin de la précédente + son pas.
  function debutsDesTranches(brouillon) {
    var l = lignesHalteres(brouillon) || [];
    return l.map(function (x, i) { return i ? (l[i - 1].jusqua + x.pas) : x.pas; });
  }

  // 132 (ECRAN-PROFIL §2.4 sexies, maquette `maquette-elastiques-v2.html`, écran 1) — LES GESTES DES DEUX LISTES, purs.
  // `liste` : `elastiques` (les grands, un kg facultatif) ou `mini_bandes` (un nom seul). Chaque geste rend
  // `{ brouillon, erreur }` : `erreur` est la phrase qui dit pourquoi rien n'a changé (la feuille reste ouverte), ou
  // `null`. Le nom tapé perd ses espaces au bord (un nom ne commence ni ne finit par une espace).
  var LISTES_ELASTIQUES = ['elastiques', 'mini_bandes'];
  function listeDuBrouillon(brouillon, liste) {
    return ((brouillon && brouillon[liste]) || []).map(function (e) { return Object.assign({}, e); });
  }
  function avecListe(brouillon, liste, l) {
    var b = Object.assign({}, brouillon || {});
    b[liste] = l;
    return b;
  }
  function peutAjouterElastique(brouillon, liste) {
    return LISTES_ELASTIQUES.indexOf(liste) >= 0 && listeDuBrouillon(brouillon, liste).length < ELASTIQUES_MAX;
  }
  function ajouterElastique(brouillon, liste, nom, kg) {
    var l = listeDuBrouillon(brouillon, liste);
    var refus = function (phrase) { return { brouillon: brouillon, erreur: phrase }; };
    if (LISTES_ELASTIQUES.indexOf(liste) < 0) return refus(null);
    if (l.length >= ELASTIQUES_MAX) return refus('Dix au plus dans une liste.');
    var n = nomElastiqueValide(String(nom === null || nom === undefined ? '' : nom).trim());
    if (n === null) return refus('Un nom de 1 à ' + ELASTIQUE_NOM_MAX + ' caractères.');
    if (l.some(function (e) { return cleDeNom(e.nom) === cleDeNom(n); })) return refus('« ' + n + ' » est déjà dans la liste.');
    var e = { nom: n };
    // `kg` : le nombre que l'écran a lu (`THModele.lireNombre`), `null` pour un champ vide, `NaN` pour un champ
    // illisible (refusé : on ne garde pas un élastique sans le kg qu'on a voulu lui donner).
    var M = racine.THModele;
    var vide = kg === null || kg === undefined;
    if (liste === 'elastiques' && !vide) {
      var v = auDemi(kg);
      if (v === null || v < ELASTIQUE_KG_MIN || v > ELASTIQUE_KG_MAX) {
        return refus('Un kg entre ' + (M ? M.nombreSigne(ELASTIQUE_KG_MIN) : '0,5') + ' et ' + ELASTIQUE_KG_MAX +
          ', au demi-kilo — ou rien.');
      }
      e.kg = v;
    }
    // L'ordre est la donnée (du plus fort au plus léger) : quand TOUS les kg sont connus, le nouveau prend son rang ;
    // sinon rien ne se devine, il va en fin de liste et se range à la main (Ma salle).
    var rang = l.length;
    if (e.kg !== undefined && l.every(function (x) { return typeof x.kg === 'number'; })) {
      rang = l.filter(function (x) { return x.kg >= e.kg; }).length;
    }
    l.splice(rang, 0, e);
    return { brouillon: avecListe(brouillon, liste, l), erreur: null };
  }
  function retirerElastique(brouillon, liste, i) {
    var l = listeDuBrouillon(brouillon, liste);
    if (!l[i]) return brouillon;
    l.splice(i, 1);
    return avecListe(brouillon, liste, l);
  }
  // Glisser : l'élastique `de` prend la place `vers` (les autres se décalent). L'ordre est la donnée.
  function deplacerElastique(brouillon, liste, de, vers) {
    var l = listeDuBrouillon(brouillon, liste);
    if (!l[de] || vers < 0 || vers >= l.length || vers === de) return brouillon;
    var e = l.splice(de, 1)[0];
    l.splice(vers, 0, e);
    return avecListe(brouillon, liste, l);
  }
  // 159 — la bascule « J'ai aussi une barre EZ / droite qu'on charge » (`type` : 'barres_ez' | 'barres_droites').
  function poserParNom(brouillon, parNom) {
    return Object.assign({}, brouillon || {}, { elastiques_par_nom: parNom === true });
  }
  var PHRASE_GRANDS_ELASTIQUES = 'Du plus fort au plus léger. Pour les tractions, les dips, et les exercices à ' +
    'l’élastique (curl, face pull…).';
  var PHRASE_MINI_BANDES = 'Les bandes en boucle autour des jambes : clamshell, marche latérale, abductions…';
  var PHRASE_PAR_NOM = 'Seulement pour l’élastique qui t’aide (tractions, dips, nordique). Un élastique qui fait ' +
    'résistance se note toujours par son nom.';

  // « Élastiques, mini-bandes » — ce qui est déclaré ; `null` : non renseigné. 163 : seuls les élastiques se lisent.
  function resumeSalle(profil) {
    var s = salleDe(profil);
    if (!s) return null;
    var t = [];
    if (s.elastiques) t.push('Élastiques');
    if (s.mini_bandes) t.push(t.length ? 'mini-bandes' : 'Mini-bandes');
    // 190 — ce qui est réglé, dit tel quel : jamais un cran ni une barre que la salle n'a pas.
    var petit = racine.THMoteur.plusPetitDisquePresent(s);
    if (petit !== null) t.push((t.length ? 'disque de ' : 'Disque de ') + libelleDisque(petit));
    if (typeof s.barre_kg === 'number') t.push((t.length ? 'barre de ' : 'Barre de ') + libelleDisque(s.barre_kg));
    if (typeof s.barre_traction === 'boolean') {
      t.push(s.barre_traction ? (t.length ? 'barre de traction' : 'Barre de traction') : (t.length ? 'sans barre de traction' : 'Sans barre de traction'));
    }
    return t.length ? t.join(', ') : null;
  }
  // 190 — « Ma salle » est toujours dans le Profil : le plus petit disque et la barre de traction se règlent pour tout le monde
  // (avant, 163 : seulement avec un exercice à l'élastique). Les listes d'élastiques, elles, ne se montrent que dans ce cas.
  function ligneSalle(profil, ouvrir) {
    return { libelle: 'Ma salle', sous: PHRASE_SALLE, valeur: resumeSalle(profil), surChoix: ouvrir };
  }

  // ── QUELLE SALLE POUR QUEL EXERCICE (MOTEUR §10 bis) ─────────────────────
  //
  // La donnée du catalogue qui dit le matériel : `exercises.equipement`. `haltere` → les haltères déclarés. `barre`
  // → une barre FIXE seulement si le catalogue le dit (`exercises.barre_charge_fixe`, v2_099, 128 — audit du 16/10,
  // 03 #14) : `true` (les curls à la barre, les poignets, la barre au front, l'extension EZ, l'élévation frontale, le
  // rowing debout, le pull-over) → les barres fixes déclarées ; `false` (un rowing, une fente, un hip thrust, un good
  // morning, un shrug…) → une barre qu'on charge, la salle n'en dit rien (`null`). Une fiche SANS la colonne (cache
  // d'avant v2_099, faux serveur : `undefined`) garde l'ancienne règle — une barre fixe sauf la barre lourde (les
  // quatre barres et leurs frères à la barre, la définition du générateur, `THGenerateur.estBarreLourde`). Ne pas
  // confondre avec `barre_fixe` du générateur (R3, 60-5) : la barre de TRACTION d'une ligne de programme.
  // Le moteur ajoute une garde (`salleEnVigueur`) : un palier au-delà de la plus lourde barre fixe déclarée vient
  // d'une barre qu'on charge, et la salle n'en dit rien.
  //
  // Rend `{ materiel: 'barre_ez' | 'barre_droite' | 'halteres', charges: [...] }` (charges des séries : une barre, son
  // poids ; des haltères, la paire), ou `null` : rien de déclaré pour ce matériel, ou un exercice qui n'est pas
  // concerné — et alors rien ne change.
  // §10 bis (16/10/2026) — `isolation: true` pour un exercice d'isolation (la définition du moteur,
  // `THMoteur.estIsolation` sur les trois listes de muscles du catalogue : des muscles, moins de trois ; un exercice
  // sans muscle connu n'en est pas une — 124, la même que le plan) : à la plus lourde de la salle, sa fourchette
  // s'étend jusqu'à 15 reps. La clé n'y figure que si elle est vraie.
  function avecIsolation(salle, fiche) {
    var Mo = racine.THMoteur;
    if (!salle || !Mo || !Mo.estIsolation) return salle;
    var muscles = { prim: fiche.muscles_primaires || [], sec: fiche.muscles_secondaires || [],
                    stab: fiche.muscles_stabilisateurs || [] };
    return Mo.estIsolation(muscles) ? Object.assign(salle, { isolation: true }) : salle;
  }
  // ══ 132 (B3, MOTEUR §10 ter) — LES ÉLASTIQUES PAR LEUR NOM : LA SALLE DONT LES CRANS SONT DES NOMS ══════════════
  //
  // ⚠️ UNE SEULE SOURCE : la référence `elastiques132.py`, portée fonction par fonction (le fichier de cas
  // `cas-132.json` les rejoue à 0 écart). « Une liste d'élastiques de Ma salle est une salle (§10 bis) dont les crans
  // sont des noms. Le coach ne lit que l'ordre de la liste, jamais un chiffre : jamais de pourcentage, jamais de kg
  // inventé. » Chaque élastique reçoit une charge VIRTUELLE, ordonnée dans le sens où monter est plus dur : sur une
  // AIDE (`charge = assistance`), [Noir, Rouge, Vert] donne −3, −2, −1 (monter = un élastique plus léger) ; en
  // RÉSISTANCE (`charge = elastique`), 3, 2, 1 (monter = un élastique plus fort). LA CHARGE VIRTUELLE N'EST JAMAIS
  // AFFICHÉE, NI ÉCRITE : le moteur la lit, l'affichage la traduit en nom (`nomDeLaCharge`), une série écrit son nom
  // (`ecrireSerie`).
  //
  // `fiche` : la fiche du catalogue (`charge`, `type_elastique`) ; `salle` : `ma_salle` (brute ou `salleDe`).
  function listeDe(fiche, salle) {
    var s = salle || {}, t = fiche && fiche.type_elastique;
    var l = t === 'grand' ? s.elastiques : t === 'mini' ? s.mini_bandes : null;
    return Array.isArray(l) ? l.map(function (e) { return e && e.nom; }) : [];
  }
  // L'exercice se note-t-il par le nom de l'élastique ? Sa liste a au moins un élastique, et : en résistance, toujours ;
  // sur une aide à l'élastique, si « par son nom » est choisi ; jamais ailleurs (une machine d'aide se note en kg).
  function parNom(fiche, salle) {
    if (!listeDe(fiche, salle).length) return false;
    if (fiche.charge === 'elastique') return true;
    if (fiche.charge === 'assistance' && fiche.type_elastique) return !!(salle || {}).elastiques_par_nom;
    return false;
  }
  function chargesVirtuelles(fiche, liste) {
    var n = (liste || []).length, cv = {};
    (liste || []).forEach(function (nom, i) { cv[nom] = fiche && fiche.charge === 'assistance' ? i - n : n - i; });
    return cv;
  }
  function kgDeLElastique(salle, nom) {
    var l = (salle || {}).elastiques || [];
    for (var i = 0; i < l.length; i++) {
      if (l[i] && l[i].nom === nom) return l[i].kg === undefined ? null : l[i].kg;
    }
    return null;
  }
  // Une aide notée en kg (sans nom) se rattache à l'élastique dont le kg déclaré est EXACTEMENT celui de l'aide ; sinon
  // `null` (la série reste en kg, neutre pour la consigne par nom). Jamais en résistance. Un 20 kg sans élastique de
  // 20 kg ne devient pas « Rouge ».
  function rattacherElastique(fiche, salle, chargeKg) {
    if (!fiche || fiche.charge !== 'assistance' || chargeKg === null || chargeKg === undefined) return null;
    var c = Number(chargeKg);
    if (!isFinite(c)) return null;
    var l = (salle || {}).elastiques || [];
    for (var i = 0; i < l.length; i++) {
      var e = l[i];
      if (e && e.kg !== null && e.kg !== undefined && Math.abs(-c - Number(e.kg)) < 1e-9) return e.nom;
    }
    return null;
  }
  // Le nom de l'élastique d'une série, au sens du coach : son nom s'il est dans la liste ; le rattachement d'une aide
  // en kg ; sinon `null` — NEUTRE : un nom absent de la liste (retiré, renommé) n'est jamais deviné.
  function elastiqueDeSerie(fiche, salle, serie) {
    var liste = listeDe(fiche, salle);
    var nom = serie ? serie.elastique : null;
    if (nom !== null && nom !== undefined) return liste.indexOf(nom) >= 0 ? nom : null;
    return rattacherElastique(fiche, salle, serie ? serie.charge_kg : null);
  }
  // La charge virtuelle que le moteur lit pour une série d'un exercice noté par nom ; `null` = série neutre.
  function chargePourLeMoteur(fiche, salle, serie) {
    var nom = elastiqueDeSerie(fiche, salle, serie);
    return nom === null ? null : chargesVirtuelles(fiche, listeDe(fiche, salle))[nom];
  }
  // La salle au sens du §10 bis : les charges proposables (virtuelles, croissantes) et leurs noms ; `null` quand
  // l'exercice ne se note pas par nom.
  function salleElastique(fiche, salle) {
    if (!parNom(fiche, salle)) return null;
    var cv = chargesVirtuelles(fiche, listeDe(fiche, salle)), noms = {};
    var charges = Object.keys(cv).map(function (n) { noms[String(cv[n])] = n; return cv[n]; })
      .sort(function (a, b) { return a - b; });
    return { charges: charges, noms: noms };
  }
  // CE QUE LE MOTEUR LIT d'un exercice noté par nom (`salleExo` : sa salle, `salleDeLExercice`) : chaque série avec sa
  // charge virtuelle (`chargePourLeMoteur`). L'HISTORIQUE (`seancesPourLeMoteur`) : les séries NEUTRES en sortent — un
  // élastique retiré ou renommé, une aide en kg qui ne se rattache à aucun élastique — et une séance qui n'en garde
  // aucune aussi (elle reste dans l'historique, avec son nom ; elle ne compte pas pour la consigne). LA SÉANCE DU JOUR
  // (`seriesPourLeMoteur(…, true)`) garde toutes ses lignes : une ligne pas encore remplie se lit sans charge. Sans
  // salle d'élastiques, rien ne change : les séries telles quelles.
  function seriesPourLeMoteur(salleExo, series, garderNeutres) {
    if (!salleExo || salleExo.materiel !== 'elastique') return series;
    var out = [];
    (series || []).forEach(function (s) {
      if (!s) return;
      var v = chargePourLeMoteur(salleExo.fiche, salleExo.ma, s);
      if ((v === null || v === undefined) && !garderNeutres) return;
      out.push(Object.assign({}, s, { charge_kg: v === undefined ? null : v }));
    });
    return out;
  }
  function seancesPourLeMoteur(salleExo, groupes) {
    if (!salleExo || salleExo.materiel !== 'elastique') return groupes;
    return (groupes || []).map(function (g) {
      var l = seriesPourLeMoteur(salleExo, (g && g.series) || [], false);
      return l.length ? Object.assign({}, g, { series: l }) : null;
    }).filter(Boolean);
  }

  // ECRAN-SAISIE §3 ter.6 (écran 4) — L'ÉLASTIQUE RETIRÉ OU RENOMMÉ : le nom d'un élastique de la DERNIÈRE séance de
  // l'exercice qui n'est plus dans la liste (« Gris »), ou `null`. La consigne le dit quand il ne reste rien pour
  // proposer (« Ton élastique Gris n'est plus dans Ma salle : je note sans proposer. ») ; on ne devine jamais lequel
  // c'était.
  function elastiqueRetireDe(salleExo, groupes) {
    if (!salleExo || salleExo.materiel !== 'elastique') return null;
    var derniere = null;
    (groupes || []).forEach(function (g) {
      var d = g && g.seance ? Date.parse(g.seance.debut) : NaN;
      if (isFinite(d) && (derniere === null || d > derniere.d)) derniere = { d: d, g: g };
    });
    var liste = listeDe(salleExo.fiche, salleExo.ma), nom = null;
    ((derniere && derniere.g.series) || []).forEach(function (s) {
      if (nom === null && s && typeof s.elastique === 'string' && s.elastique && liste.indexOf(s.elastique) < 0) nom = s.elastique;
    });
    return nom;
  }

  // Ce qui part en base pour une série notée par nom : `elastique` = le nom ; `charge_kg` = −kg déclaré d'une aide
  // (un grand élastique), sinon `NULL` — toujours `NULL` en résistance.
  function ecrireSerie(fiche, salle, nom, reps) {
    var kg = fiche && fiche.charge === 'assistance' && fiche.type_elastique === 'grand' ? kgDeLElastique(salle, nom) : null;
    return { elastique: nom, charge_kg: kg !== null ? -kg : null, reps: reps };
  }
  // Le meilleur d'un exercice noté par nom : l'élastique le plus dur, puis le plus de reps ; séries neutres exclues.
  // « Rouge × 10 », ou `null`. Il se calcule à l'affichage (un record est immuable, l'ordre d'une liste peut changer).
  function meilleurElastique(fiche, salle, series) {
    var best = null;
    (series || []).forEach(function (s) {
      var v = chargePourLeMoteur(fiche, salle, s);
      if (v === null || v === undefined || !s || s.reps === null || s.reps === undefined) return;
      if (best === null || v > best.v || (v === best.v && s.reps > best.reps)) {
        best = { v: v, nom: elastiqueDeSerie(fiche, salle, s), reps: s.reps };
      }
    });
    return best === null ? null : racine.THModele.affichageElastique({ elastique: best.nom, reps: best.reps });
  }

  // 163 (24/10/2026) — « AJOUTE TES ÉLASTIQUES » : au premier usage, en séance, l'exercice à l'élastique dont la liste est
  // vide propose une feuille où l'on choisit PAR SON NOM (rangés du plus fort au plus léger) ou PAR SON POIDS (kg). Les
  // deux écrivent dans Ma salle (`elastiques` / `mini_bandes`) ; le réglage existant « par son nom » (`elastiques_par_nom`)
  // est posé pour une aide. Les élastiques déjà déclarés ne s'effacent jamais d'eux-mêmes (on AJOUTE au brouillon de la
  // salle), et un nom déjà là n'est pas une erreur.
  var ELASTIQUES_CLASSIQUES = ['Noir', 'Violet', 'Rouge', 'Bleu', 'Vert', 'Jaune'];
  function elastiqueAAjouter(profil, fiche) {
    var t = fiche && fiche.type_elastique;
    if (t !== 'grand' && t !== 'mini') return false;
    return listeDe(fiche, salleDe(profil)).length === 0;
  }
  // `choix` : `{ noms: [...], kgs: [nombre, ...] }`. Rend `{ champs }` (à écrire par le profil) ou `{ erreur }`.
  // La feuille de choix offre « Ajouter un élastique » tant que la liste de l'exercice n'est pas pleine ; `parKg` :
  // tout y est déclaré avec son kg, la feuille d'ajout s'ouvre alors « par son poids ».
  function ajoutDElastique(profil, fiche) {
    var t = fiche && fiche.type_elastique;
    if (t !== 'grand' && t !== 'mini') return null;
    var liste = t === 'mini' ? 'mini_bandes' : 'elastiques';
    var b = brouillonSalle(profil);
    if (!peutAjouterElastique(b, liste)) return null;
    var l = listeDuBrouillon(b, liste);
    return { parKg: l.length > 0 && l.every(function (e) { return typeof e.kg === 'number'; }) };
  }
  function elastiquesAjoutes(profil, fiche, choix) {
    var t = fiche && fiche.type_elastique;
    if (t !== 'grand' && t !== 'mini') return { erreur: 'Cet exercice ne se note pas à l’élastique.' };
    var liste = t === 'mini' ? 'mini_bandes' : 'elastiques';
    var c = choix || {};
    var b = brouillonSalle(profil), erreur = null, ajoutes = 0;
    var noms = (c.noms || []).slice().sort(function (x, y) {
      var i = ELASTIQUES_CLASSIQUES.indexOf(x), j = ELASTIQUES_CLASSIQUES.indexOf(y);
      return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
    });
    var kgs = liste === 'elastiques' ? (c.kgs || []).slice().sort(function (x, y) { return y - x; }) : [];
    var M = racine.THModele;
    noms.forEach(function (nom) {
      var r = ajouterElastique(b, liste, nom, null);
      if (r.erreur && !/déjà dans la liste/.test(r.erreur)) erreur = r.erreur;
      else if (!r.erreur) { ajoutes++; b = r.brouillon; }
    });
    kgs.forEach(function (kg) {
      var v = auDemi(kg);
      var r = ajouterElastique(b, liste, v === null ? '' : (M ? M.kgTexte(v) : String(v)), kg);
      if (r.erreur && !/déjà dans la liste/.test(r.erreur)) erreur = r.erreur;
      else if (!r.erreur) { ajoutes++; b = r.brouillon; }
    });
    if (erreur) return { erreur: erreur };
    if (!ajoutes && !(salleDe(profil) && listeDe(fiche, salleDe(profil)).length)) return { erreur: 'Choisis au moins un élastique.' };
    if (liste === 'elastiques' && fiche.charge === 'assistance') b = poserParNom(b, true);
    var champs = champsSalle(b);
    return champs ? { champs: champs } : { erreur: 'Un nom de 1 à ' + ELASTIQUE_NOM_MAX + ' caractères, un kg entre ' + ELASTIQUE_KG_MIN + ' et ' + ELASTIQUE_KG_MAX + '.' };
  }

  function salleDeLExercice(profil, slug, index) {
    var s = salleDe(profil);
    var fiche = index && slug && Object.prototype.hasOwnProperty.call(index, slug) ? index[slug] : null;
    if (!s || !fiche) return null;
    // 132 (MOTEUR §10 ter) — UN EXERCICE NOTÉ PAR NOM : sa liste est sa salle. Le moteur reçoit les charges virtuelles
    // (§10 bis tel quel) ; `noms` les traduit à l'affichage, `fiche` et `ma` disent comment lire une série
    // (`chargePourLeMoteur`), `aide` le sens. Jamais rien d'autre : une barre, des haltères ne sont pas concernés.
    var el = salleElastique(fiche, s);
    if (el) {
      return avecIsolation({ materiel: 'elastique', charges: el.charges, noms: el.noms,
                             aide: fiche.charge === 'assistance', liste: listeDe(fiche, s),
                             fiche: { charge: fiche.charge, type_elastique: fiche.type_elastique }, ma: s }, fiche);
    }
    // 163 (24/10/2026, décision d'Aurélien) — « MA SALLE » NE GARDE QUE LES ÉLASTIQUES. Les barres fixes (EZ, droites)
    // et les deux bascules « barre chargée » (159) ne sont plus lues : `null` — le pas vient de l'historique, sinon du
    // repli du matériel, et la charge jamais faite se dit « ≈ » (MOTEUR §10.2 bis). Les clés `barres_*` et
    // `barre_*_chargee` restent permises en base (aucune migration) ; l'app ne les lit plus.
    // 23/12/2026 (décision d'Aurélien, MOTEUR « Delta du 23/12/2026 — les haltères de ta salle ») — LES HALTÈRES SE LISENT DE
    // NOUVEAU, et eux seuls : des paliers fixes (12, 14, 16 kg…), jamais un poids qu'on charge. Seulement pour qui les a déclarés.
    var charges = fiche.equipement === 'haltere' ? chargesDHalteres(profil, Object.assign({ slug: slug }, fiche), reglageDeLExercice(profil, slug)) : [];
    if (charges.length) return avecIsolation({ materiel: 'halteres', charges: charges }, fiche);
    return null;
  }

  // ══ LE PSEUDO ════════════════════════════════════════════════════════════

  var PSEUDO_MIN = 3, PSEUDO_MAX = 20;

  // Les accents partent, les espaces deviennent des tirets bas, le reste tombe.
  // Un pseudo sert d'identifiant lisible PARTOUT (§3.1) — dans une URL, dans un
  // code ami, dans une notification — donc il vit dans un alphabet qui traverse
  // tout sans se faire réécrire en chemin.
  var ACCENTS = 'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ';
  var SANS = 'aaaaaaceeeeiiiinooooouuuuyy';

  function sansAccent(s) {
    var sortie = '';
    for (var i = 0; i < s.length; i++) {
      var k = ACCENTS.indexOf(s.charAt(i));
      sortie += k >= 0 ? SANS.charAt(k) : s.charAt(i);
    }
    return sortie;
  }

  function normaliserPseudo(brut) {
    var s = sansAccent(String(brut === null || brut === undefined ? '' : brut).trim().toLowerCase());
    s = s.replace(/[^a-z0-9_]+/g, '_').replace(/_{2,}/g, '_').replace(/^_+/, '');
    return s.slice(0, PSEUDO_MAX).replace(/_+$/, '');
  }

  // ── Les deux alternatives (§3.1, décision 121) ───────────────────────────
  //
  // « Le refus PROPOSE DEUX ALTERNATIVES — sinon on tâtonne. »
  //
  // ⚠️ Un pseudo est PUBLIC, l'e-mail ne l'est pas (décision 121 d'Aurélien, 02/12/2026) : les
  // propositions sont NEUTRES — un mot de salle et un nombre (`barre_42`, `squat_317`) — et ne
  // lisent JAMAIS l'adresse e-mail, ni le pseudo tapé (qui peut être un prénom). `contexte.email`
  // est ignoré exprès. Le tirage est DÉTERMINISTE (graine = le pseudo refusé) : le rendu reste pur,
  // et la même frappe redonne les mêmes propositions. Format : `[a-z0-9_]`, 3 à 20 caractères
  // (`normaliserPseudo`, `PSEUDO_MIN`/`PSEUDO_MAX`). La disponibilité ne change pas de chemin :
  // celles que l'on sait prises (`contexte.pris`) sont sautées ; la base reste l'autorité à l'envoi.
  // Mots de salle, français, sans genre ni nom de personne ; aucun ne contient « nom ».
  var MOTS_DE_SALLE = ['barre', 'squat', 'banc', 'fonte', 'disque', 'rack', 'tirage', 'charge',
                       'serie', 'chauffe', 'tempo', 'gainage', 'presse', 'traction', 'poids', 'force',
                       'rep', 'magnesie', 'plateau', 'collier'];

  // Un petit hachage (FNV-1a, 32 bits) : de quoi varier les tirages, rien de plus.
  function graineDe(texte) {
    var h = 2166136261;
    for (var i = 0; i < texte.length; i++) {
      h ^= texte.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  function alternatives(brut, contexte) {
    var ctx = contexte || {};
    var base = normaliserPseudo(brut);
    var pris = {};
    (ctx.pris || []).forEach(function (n) { pris[normaliserPseudo(n)] = true; });

    var sortie = [], vus = {};
    vus[base] = true;
    var graine = graineDe(base);
    for (var k = 0; k < 200 && sortie.length < 2; k++) {
      var h = graineDe(base + '|' + k) ^ graine;
      var mot = MOTS_DE_SALLE[(h >>> 0) % MOTS_DE_SALLE.length];
      var nombre = 10 + (((h >>> 0) >>> 5) % 990);            // 10 à 999
      var p = normaliserPseudo(mot + '_' + nombre);
      if (!p || vus[p] || pris[p]) continue;
      if (p.length < PSEUDO_MIN || p.length > PSEUDO_MAX) continue;
      vus[p] = true;
      sortie.push(p);
    }
    return sortie;
  }

  // ── Le verdict ───────────────────────────────────────────────────────────
  //
  // ⚠️ TROIS ÉTATS, PAS DEUX. `pris` vaut `true`, `false`, ou `null` quand la
  // question n'a pas pu être posée — hors réseau, ou parce que la base ne sait
  // pas répondre. `null` rend « inconnu », et l'écran se TAIT : annoncer
  // « libre » sur une question sans réponse serait une affirmation fausse, et
  // c'est précisément le genre de chiffre inventé que ce projet refuse.
  function verdictPseudo(brut, pris, contexte) {
    var p = normaliserPseudo(brut);
    if (!p) return { code: 'vide', pseudo: '', message: null, alternatives: [] };
    if (p.length < PSEUDO_MIN) {
      return { code: 'court', pseudo: p, alternatives: [],
               message: PSEUDO_MIN + ' caractères minimum.' };
    }
    if (!/^[a-z]/.test(p)) {
      return { code: 'invalide', pseudo: p, alternatives: [],
               message: 'Commence par une lettre.' };
    }
    if (pris === true) {
      var alts = alternatives(p, contexte);
      var msg = 'Déjà pris';
      if (alts.length === 2) msg += ' — essaie « ' + alts[0] + ' » ou « ' + alts[1] + ' ».';
      else if (alts.length === 1) msg += ' — essaie « ' + alts[0] + ' ».';
      else msg += '.';
      return { code: 'pris', pseudo: p, alternatives: alts, message: msg };
    }
    if (pris === false) return { code: 'libre', pseudo: p, alternatives: [], message: null };
    return { code: 'inconnu', pseudo: p, alternatives: [], message: null };
  }

  // Un mot de passe trop court part en 422 côté Supabase, qui répond en
  // anglais. On refuse avant, en français, sur la même borne.
  var MDP_MIN = 8;
  function mdpValide(v) { return String(v || '').length >= MDP_MIN; }

  // La règle, dite pareil partout où un mot de passe se choisit (l'inscription, « Changer mon mot de passe »).
  var AIDE_MDP = MDP_MIN + ' caractères minimum.';

  // ── Ce qui manque à l'inscription ────────────────────────────────────────
  //
  // F22 (24/12/2026) — `{ champ: phrase }`, vide quand elle peut partir. Le bouton reste actif et l'écran dit, sous chaque champ, ce qui
  // manque : éteint sans un mot, il laissait un nouvel inscrit devant un mur. Un pseudo dont on ne sait pas s'il est pris ne bloque
  // PAS : on ne retient personne sur une question sans réponse.
  // UNE lecture d'une adresse complète : l'inscription et la liste d'attente.
  function emailComplet(email) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || '').trim()); }

  function manquesInscription(etat) {
    var e = etat || {}, manques = {};
    var v = verdictPseudo(e.pseudo, e.pseudoPris, e);
    var email = String(e.email || '').trim();
    if (v.code !== 'libre' && v.code !== 'inconnu') manques.pseudo = v.message || 'Choisis un pseudo.';
    if (!emailComplet(email)) manques.email = email ? 'Cette adresse n’est pas complète.' : 'Écris ton e-mail.';
    if (!mdpValide(e.mdp)) manques.mdp = AIDE_MDP;
    if (e.age18 !== true) manques.age18 = 'Coche la case : TrainBase est réservé aux 18 ans et plus.';   // 212 : obligatoire à l'inscription seulement
    return manques;
  }

  // ── 60-3b — LE PSEUDO TRAVERSE LA CONFIRMATION D'E-MAIL (ECRAN-PROFIL §3.1) ──────────────────
  //
  // La confirmation d'e-mail est activée sur le projet : le lien s'ouvre souvent dans une AUTRE
  // page, où la mémoire de l'inscription (`pseudoAInscrire`, `app.js`) n'existe plus. Le pseudo
  // voyage donc avec le compte : l'inscription le dépose dans `user_metadata.pseudo`, et la
  // création de la ligne de profil le reprend de là.
  //
  // ⚠️ UN SEUL ENDROIT CHOISIT, et c'est ici. Le pseudo de la page d'abord ; sinon celui des
  // données du compte. Les deux sont NORMALISÉS (par la même fonction) et doivent valoir un pseudo
  // (3 caractères au moins, une lettre en tête, les bornes de l'inscription) : les données d'un
  // compte sont modifiables par son propriétaire, ce ne sont pas une valeur de confiance — un
  // pseudo qui n'en est pas un est ignoré, la ligne naît sans lui, comme avant. `null` : aucun.
  function pseudoPosable(p) { return p.length >= PSEUDO_MIN && /^[a-z]/.test(p); }

  function pseudoDeLInscription(enMemoire, metadonnees) {
    var meta = metadonnees && typeof metadonnees === 'object' ? metadonnees.pseudo : null;
    var candidats = [enMemoire, meta];
    for (var i = 0; i < candidats.length; i++) {
      if (typeof candidats[i] !== 'string') continue;
      var p = normaliserPseudo(candidats[i]);
      if (pseudoPosable(p)) return p;
    }
    return null;
  }

  // La ligne « Pseudo » du Profil. « Pris entre-temps » : un pseudo a été refusé par la base (celui de l'inscription,
  // le 23505 de `chargerProfil` ; ou un pseudo choisi depuis le Profil, 60-5) ; la ligne le dit tant que `pseudoPris`
  // se tient. `pseudoPris` est un ÉTAT DE L'ÉCRAN, retenu en local par compte (`app.js`), pas une colonne — et c'est
  // `app.js` qui sait s'il parle encore de CETTE ligne (le pseudo que la ligne portait au refus : aucun, ou l'ancien,
  // qui est alors revenu sans un mot — ECRAN-PROFIL §3.1) ; ici on ne fait que le dire.
  var PHRASE_PSEUDO_PRIS = 'Ce pseudo vient d’être pris : choisis-en un autre.';

  function lignePseudo(profil, pseudoPris, surChoix) {
    var p = profil || {};
    return { libelle: 'Pseudo', valeur: p.username || null,
             sous: pseudoPris ? PHRASE_PSEUDO_PRIS : null, surChoix: surChoix };
  }

  // ── 60-5 — UN PSEUDO REFUSÉ NE BLOQUE JAMAIS LE RESTE DU PROFIL (ECRAN-PROFIL §3.1) ─────────────
  //
  // Le profil n'a pas de file : une ligne entière part en un `upsert`, et un envoi refusé reste en attente
  // (`profilAEnvoyer`) pour repartir à l'identique. Un pseudo refusé par l'unicité (`23505`) ne changera pas
  // au rejeu : il bloquerait, avec lui, TOUTES les colonnes — les réponses du questionnaire comprises.
  //
  // `estRefusDePseudo` : l'erreur est-elle le refus d'unicité du pseudo, sur une ligne qui en portait un ?
  // Une contrainte NOMMÉE qui n'est pas celle du pseudo (une clé primaire) n'en est pas un : elle reste une
  // erreur ordinaire, et l'envoi repartira comme avant. Sans nom (une erreur réduite), le code seul décide —
  // c'est la lecture de `chargerProfil` depuis 60-2c. `sansPseudo` : la même ligne, sans la colonne.
  function estRefusDePseudo(erreur, champs) {
    if (!erreur || String(erreur.code || '') !== '23505') return false;
    if (!champs || typeof champs.username !== 'string' || !champs.username) return false;
    var nom = /constraint "([^"]+)"/.exec(String(erreur.message || '') + ' ' + String(erreur.details || ''));
    return !nom || /username/i.test(nom[1]);
  }

  function sansPseudo(champs) {
    var sortie = {};
    Object.keys(champs || {}).forEach(function (c) { if (c !== 'username') sortie[c] = champs[c]; });
    return sortie;
  }

  var api = {
    estRefusDePseudo: estRefusDePseudo, sansPseudo: sansPseudo,
    MATERIELS: MATERIELS, ANCIENNETES: ANCIENNETES,
    SEXES: SEXES, INTENTIONS: INTENTIONS,
    sectionIntention: sectionIntention,
    RYTHMES: RYTHMES, RYTHME_DEFAUT: RYTHME_DEFAUT,
    rythmeDe: rythmeDe, figureMuette: figureMuette, phraseRythme: phraseRythme, sectionRythme: sectionRythme,
    PHASES: PHASES, RAPPEL_PHASE_JOURS: RAPPEL_PHASE_JOURS,
    rappelDePhase: rappelDePhase, phraseRappelDePhase: phraseRappelDePhase, PHASE_DEFAUT: PHASE_DEFAUT, PHASES_EN_BASE: PHASES_EN_BASE, LIBELLE_PHASE_VIDE: LIBELLE_PHASE_VIDE,
    DUREES_DE_MOINS: DUREES_DE_MOINS, pucesDeMoins: pucesDeMoins, phraseDeLaDuree: phraseDeLaDuree, phaseDe: phaseDe, estDebutant: estDebutant, ancienneteDuCoach: ancienneteDuCoach, profilDuCoach: profilDuCoach, phraseSortiAvantUnAn: phraseSortiAvantUnAn, libelleDuJalon: libelleDuJalon, PLATEAU_JOURS: PLATEAU_JOURS, niveauCalcule: niveauCalcule, jalonDeNiveau: jalonDeNiveau, changementDeNiveau: changementDeNiveau, annonceDeNiveau: annonceDeNiveau, lignesDeCeQuiChange: lignesDeCeQuiChange, carteDeNiveauImport: carteDeNiveauImport, niveauxAuDessus: niveauxAuDessus, libelleDeNiveau: libelleDeNiveau, rangDeLAnciennete: rangDeLAnciennete, prudenceDuProfil: prudenceDuProfil, CLE_REPRISE_DOUCE: CLE_REPRISE_DOUCE, CLE_REPRISES_DOUCES: CLE_REPRISES_DOUCES, reponsePourLaCoupure: reponsePourLaCoupure, reprisesAvecLaReponse: reprisesAvecLaReponse, repriseAProposer: repriseAProposer, reponsesDeLaReprise: reponsesDeLaReprise, aDitOuiALaReprise: aDitOuiALaReprise, enCeMomentDe: enCeMomentDe, cartesEnCeMoment: cartesEnCeMoment, reprendSansHistoire: reprendSansHistoire, CLE_REPRISE_FIGURES: CLE_REPRISE_FIGURES, reponseDesFigures: reponseDesFigures, figuresAProposer: figuresAProposer, reponsePourLaFigure: reponsePourLaFigure, plus65DuProfil: plus65DuProfil, quiPourLeCoach: quiPourLeCoach, phaseGelee: phaseGelee, sectionPhase: sectionPhase, ANCIENNETE_DEBUTANT: ANCIENNETE_DEBUTANT,
    objectifDe: objectifDe, objectifPourConstruire: objectifPourConstruire, objectifGele: objectifGele,
    prioritesDe: prioritesDe, choixDe: choixDe, choixRepondu: choixRepondu, champsDuChoix: champsDuChoix, prioritesGelees: prioritesGelees,
    DUREES: DUREES, SEANCES_MIN: SEANCES_MIN, SEANCES_MAX: SEANCES_MAX,
    comptePrive: comptePrive,
    BILANS_ANNONCES_MAX: BILANS_ANNONCES_MAX, bilansAnnonces: bilansAnnonces, ajouterBilansAnnonces: ajouterBilansAnnonces,
    PSEUDO_MIN: PSEUDO_MIN, PSEUDO_MAX: PSEUDO_MAX, MDP_MIN: MDP_MIN, AIDE_MDP: AIDE_MDP,
    CHAMPS_ECRITS: CHAMPS_ECRITS,
    EQUIPEMENTS: EQUIPEMENTS, LIBELLES_EQUIPEMENT: LIBELLES_EQUIPEMENT, libelleEquipement: libelleEquipement, equipementDit: equipementDit,
    equipementsDe: equipementsDe, estHorsMateriel: estHorsMateriel,
    libelleDe: libelleDe,
    initiale: initiale,
    age: age,
    sousTitre: sousTitre,
    apercuDeMonProfil: apercuDeMonProfil, ligneDuReglage: ligneDuReglage, vueDesChiffres: vueDesChiffres, SEMAINES_DU_GRAPHIQUE: SEMAINES_DU_GRAPHIQUE, MODES_DU_GRAPHIQUE: MODES_DU_GRAPHIQUE,
    statsDe: statsDe,
    libelleAnciennete: libelleAnciennete,
    objectifsDe: objectifsDe, entretienValide: entretienValide, optionsEntretien: optionsEntretien, basculerEntretien: basculerEntretien,
    resumeDesEntretiens: resumeDesEntretiens, ENTRETIEN_MAX: ENTRETIEN_MAX, ENTRETIEN_SERIES_MAX: ENTRETIEN_SERIES_MAX, aideEntretien: aideEntretien,
    departCalisthenieValide: departCalisthenieValide, DEPART_BORNES: DEPART_BORNES, supersetsPourConstruire: supersetsPourConstruire, clePaire: clePaire, supersetsValides: supersetsValides, supersetsDe: supersetsDe, choixDesSupersets: choixDesSupersets, refusDesSupersets: refusDesSupersets, avecPaireSeparee: avecPaireSeparee, sansPaireSeparee: sansPaireSeparee, RAISONS_DE_SEPARATION: RAISONS_DE_SEPARATION, OBJECTIFS: OBJECTIFS, TEMPS_REPONSES: TEMPS_REPONSES, HISTORIQUES: HISTORIQUES, PROGRAMMES: PROGRAMMES, VOLUMES: VOLUMES, volumeDe: volumeDe, APERCUS_INCONNUS: APERCUS_INCONNUS, COMPTE_PRIVE_DIT: COMPTE_PRIVE_DIT, apercuInconnusDe: apercuInconnusDe, isolationsDe: isolationsDe, formatDe: formatDe, isolationsAAjouter: isolationsAAjouter, isolationsPourConstruire: isolationsPourConstruire, basculerIsolation: basculerIsolation,
    ZONES_RAIDES: ZONES_RAIDES, zonesRaidesValides: zonesRaidesValides, basculerZoneRaide: basculerZoneRaide,
    libelleDesZonesRaides: libelleDesZonesRaides, phraseRaides: phraseRaides,
    ECARTES_MAX: ECARTES_MAX, ecartesValides: ecartesValides, ecartesDe: ecartesDe, ecartesALaFin: ecartesALaFin,
    DOSSIER_PROGRAMME_MAX: DOSSIER_PROGRAMME_MAX, dossierDuProgrammeValide: dossierDuProgrammeValide,
    PHRASE_PSEUDO_PRIS: PHRASE_PSEUDO_PRIS, pseudoDeLInscription: pseudoDeLInscription, lignePseudo: lignePseudo, resumesDesGroupes: resumesDesGroupes,
    get EXERCICES_PRIORITAIRES() { return exercicesPrioritaires(); }, PRIORITES_MAX: PRIORITES_MAX,
    musclesPrioritaires: musclesPrioritaires, prioritesValides: prioritesValides,
    preparerChamps: preparerChamps,
    basculerPriorite: basculerPriorite, estUnExercicePrioritaire: estUnExercicePrioritaire, avecPriorite: avecPriorite, libelleDePriorite: libelleDePriorite, resumeDesPriorites: resumeDesPriorites,
    aideObjectif: aideObjectif, optionsDesButs: optionsDesButs, changementDeBut: changementDeBut, semaineChangee: semaineChangee, dureeChangee: dureeChangee, optionsTemps: optionsTemps,
    sectionBut: sectionBut, ligneTemps: ligneTemps, ligneQuestionnaire: ligneQuestionnaire,
    lignesProgramme: lignesProgramme, joursDepuis: joursDepuis, carteCyclesDejaVue: carteCyclesDejaVue,
    PHRASE_REFAIRE: PHRASE_REFAIRE,
    questionnaireAFaire: questionnaireAFaire,
    accesALIA: accesALIA, champsEcrits: champsEcrits, figureViseeValide: figureViseeValide, figureViseeDe: figureViseeDe, reglagesExercicesValides: reglagesExercicesValides, reglageDeLExercice: reglageDeLExercice, winterArcValide: winterArcValide, winterArcDe: winterArcDe, bilanCorpsValide: bilanCorpsValide, bilanCorpsDe: bilanCorpsDe,
    WINTER_ARC_MOUVEMENTS_MAX: WINTER_ARC_MOUVEMENTS_MAX, WINTER_ARC_PHRASE_MAX: WINTER_ARC_PHRASE_MAX,
    // 116 — ce qui attend d'être envoyé : les colonnes des gestes, fusionnées (audit du 16/10/2026).
    fusionnerEnAttente: fusionnerEnAttente, fusionnerParCle: fusionnerParCle, noterLeDepart: noterLeDepart, reponsesSansLeGeste: reponsesSansLeGeste, aFusionner: aFusionner, champsEnAttente: champsEnAttente, retirerEnvoyes: retirerEnvoyes,
    lireEnAttente: lireEnAttente,
    estRefusDefinitif: estRefusDefinitif, phraseRefusProfil: phraseRefusProfil,
    jeuActif: jeuActif,
    naissanceValide: naissanceValide, refusDeNaissance: refusDeNaissance, AGE_MINIMUM: AGE_MINIMUM, PHRASE_AGE_MINIMUM: PHRASE_AGE_MINIMUM,
    normaliserPseudo: normaliserPseudo,
    alternatives: alternatives,
    verdictPseudo: verdictPseudo,
    mdpValide: mdpValide,
    manquesInscription: manquesInscription, emailComplet: emailComplet,
    // 108 — ma salle (MOTEUR §10 bis).
    SALLE_BARRE_MIN: SALLE_BARRE_MIN, SALLE_BARRE_MAX: SALLE_BARRE_MAX, SALLE_BARRES_MAX: SALLE_BARRES_MAX,
    SALLE_HALTERES_MIN: SALLE_HALTERES_MIN, SALLE_HALTERES_MAX: SALLE_HALTERES_MAX,
    SALLE_PAS_MIN: SALLE_PAS_MIN, SALLE_PAS_MAX: SALLE_PAS_MAX,
    PHRASE_SALLE: PHRASE_SALLE,
    salleValide: salleValide, salleDe: salleDe, brouillonSalle: brouillonSalle, // 190 — le plus petit disque et la barre de traction.
    SALLE_DISQUE_MIN: SALLE_DISQUE_MIN, SALLE_DISQUE_MAX: SALLE_DISQUE_MAX, DISQUES_PROPOSES: DISQUES_PROPOSES,
    lignesMateriel: lignesMateriel, poserReglageMateriel: poserReglageMateriel, barreDe: barreDe, disquesPresentsDuProfil: disquesPresentsDuProfil, champsBarre: champsBarre, champsDisque: champsDisque, resumeDisques: resumeDisques,
    aDesElastiques: aDesElastiques, barreTractionDe: barreTractionDe, sansBarreDeTraction: sansBarreDeTraction, estHorsDeMaSalle: estHorsDeMaSalle, demandeUneBarreDeTraction: demandeUneBarreDeTraction,
    demandeDesBarresParalleles: demandeDesBarresParalleles, sansBarresParalleles: sansBarresParalleles, enSalle: enSalle, changeDeLieu: changeDeLieu, sansLaBarreDAvant: sansLaBarreDAvant,
    // 132 (ECRAN-PROFIL §2.4 sexies) — les deux listes d'élastiques.
    ELASTIQUES_MAX: ELASTIQUES_MAX, peutAjouterElastique: peutAjouterElastique, ajouterElastique: ajouterElastique,
    retirerElastique: retirerElastique, deplacerElastique: deplacerElastique, poserParNom: poserParNom, PHRASE_GRANDS_ELASTIQUES: PHRASE_GRANDS_ELASTIQUES, PHRASE_MINI_BANDES: PHRASE_MINI_BANDES, PHRASE_PAR_NOM: PHRASE_PAR_NOM,
    champsSalle: champsSalle, halteresGardees: halteresGardees,
    // 123 — les haltères par tranches.
    SALLE_TRANCHES_MAX: SALLE_TRANCHES_MAX, tranchesDe: tranchesDe, chargesDesTranches: chargesDesTranches,
    phraseHalteresHorsBornes: phraseHalteresHorsBornes, resumeSalle: resumeSalle, ligneSalle: ligneSalle,
    salleDeLExercice: salleDeLExercice,
    chargesDHalteres: chargesDHalteres, MODELES_DE_SALLE: MODELES_DE_SALLE, PHRASE_MODELES_DE_SALLE: PHRASE_MODELES_DE_SALLE,
    PHRASE_HALTERES_DE_SALLE: PHRASE_HALTERES_DE_SALLE, modeleDeSalleDe: modeleDeSalleDe, poserModeleDeSalle: poserModeleDeSalle,
    bougerTranche: bougerTranche, ajouterTranche: ajouterTranche, retirerTranche: retirerTranche, apercuDesHalteres: apercuDesHalteres,
    debutsDesTranches: debutsDesTranches,
    elastiqueAAjouter: elastiqueAAjouter, elastiquesAjoutes: elastiquesAjoutes, ajoutDElastique: ajoutDElastique, ELASTIQUES_CLASSIQUES: ELASTIQUES_CLASSIQUES,
    // 132 (MOTEUR §10 ter) — les élastiques par leur nom (la référence `elastiques132.py`).
    listeDe: listeDe, parNom: parNom, chargesVirtuelles: chargesVirtuelles, rattacherElastique: rattacherElastique,
    elastiqueDeSerie: elastiqueDeSerie, chargePourLeMoteur: chargePourLeMoteur, salleElastique: salleElastique,
    ecrireSerie: ecrireSerie, meilleurElastique: meilleurElastique,
    seriesPourLeMoteur: seriesPourLeMoteur, seancesPourLeMoteur: seancesPourLeMoteur, elastiqueRetireDe: elastiqueRetireDe
  };

  racine.THProfil = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

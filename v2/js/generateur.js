// v2/js/generateur.js — le programme construit (« Construis-le-moi »), côté PUR.
//
// QUESTIONNAIRE-COACH-V2 §5 bis (60-4). Ce module choisit des EXERCICES, leur ORDRE, des SÉRIES de travail et des
// REPS visées — rien d'autre. Aucun DOM, aucun réseau, aucune écriture : c'est testable sans navigateur, et les
// règles vivent ici et nulle part ailleurs (MOTEUR §9.13 bis : un seul coach, un seul câblage).
//
// ══ CE QU'IL NE DÉCIDE JAMAIS ══════════════════════════════════════════════
//
//   · une CHARGE   — le coach la propose séance par séance (« Première fois ici », MOTEUR §9.21) ;
//   · une CHAUFFE  — le coach les propose (MOTEUR §9.15.2) ;
//   · un REPOS     — le chemin de « Créer la routine » les donne (ECRAN-SAISIE §7 quindecies.4) ;
//   · une DURÉE    — la durée visée passe APRÈS, par la fonction de « J'ai peu de temps » (MOTEUR §9.18).
//
// ══ CE QU'IL LIT, ET D'OÙ ══════════════════════════════════════════════════
//
//   · le matériel   — la table de 60-1 (`THProfil.equipementsDe`), jamais recopiée ;
//   · les zones     — le radar (`THSemaine.ZONES`) : « Poitrine », « Dos »… sont ses libellés, dans son ordre ;
//   · l'historique  — un fait (`THFaits`), passé en entrée : `faits` = { slug : séances sur 12 semaines } ;
//   · le catalogue  — celui que l'app a déjà chargé : { slug : { equipement, muscles_primaires, muscles_secondaires } }.
//
// La référence est `tests/unit/fixtures/gen60b.py` (Claude.ai, 08/10/2026 : `gen60.py` de 60-4 + les règles de 60-6) ;
// ses cas, `cas-60-6-generateur.json`, sont rejoués à l'identique par `tests/unit/v2-generateur.test.js`. Un cas qui
// semble faux se rapporte : il ne se corrige pas ici en silence.

(function (racine) {
  'use strict';

  // ── Les motifs : des candidats, dans l'ordre par défaut ────────────────────
  var MOTIFS = {
    squat: ['squat_barre', 'hack_squat_machine', 'belt_squat_machine', 'split_squat_bulgare', 'squat_poids_du_corps'],
    // 17/12/2026 (Aurélien : « pas de pansement, on résout à la racine ») — la place « jambes » du tronc commun du débutant à 3 séances est un MOUVEMENT,
    // pas la presse : presse d'abord (sans historique), mais ce que la personne a déjà fait (squat, hack, belt, bulgare) est candidat et l'historique le classe
    // en tête (60-1 : un exercice déjà fait n'est jamais écarté). Une table de motifs, comme les autres : aucun mécanisme de plus. Lue APRÈS `squat` et `presse` par `motifDe`.
    jambes_tronc: ['presse_a_cuisses', 'hack_squat_machine', 'belt_squat_machine', 'squat_barre', 'split_squat_bulgare', 'squat_poids_du_corps'],
    presse: ['presse_a_cuisses', 'split_squat_bulgare', 'step_up_haltere', 'step_up', 'squat_poids_du_corps'],
    charniere: ['souleve_de_terre_barre', 'souleve_de_terre_barre_hex', 'souleve_de_terre_haltere'],
    jambes_tendues: ['souleve_de_terre_roumain_barre', 'souleve_de_terre_roumain_haltere', 'souleve_terre_roumain_elastique', 'souleve_de_terre_une_jambe'],
    // 23/12/2026 — chaque motif de bas du corps finit par un candidat SANS matériel ou à l'élastique : au poids du corps, la charnière et les ischios restaient sans exercice.
    hip_thrust: ['hip_thrust_barre', 'hip_thrust_machine', 'hip_thrust_une_jambe_haltere', 'hip_thrust_une_jambe_poids_corps', 'pont_fessier'],
    leg_curl: ['leg_curl_assis', 'leg_curl_allonge_machine', 'souleve_de_terre_roumain_haltere', 'leg_curl_elastique', 'leg_curl_glisse'],
    quad_iso: ['extension_jambes', 'step_up_haltere', 'step_up', 'squat_poids_du_corps'],
    goblet: ['squat_goblet_haltere', 'squat_goblet_kettlebell'],   // 16/12/2026 : le squat goblet du débutant (jamais squat_haltere), à côté de la presse
    // M01b (20/12/2026) : les mollets DEBOUT d'abord (genou tendu : les gastrocnémiens, la partie haute et bombée, ne grossissent presque pas assis, Kinoshita 2023), l'assis en dernier ;
    // il n'a plus qu'un rôle de repli (`mollets_repli`, voir `MOTIFS_DU_GROUPE`).
    mollets: ['extension_mollets_debout_machine', 'presse_mollets_machine', 'extension_mollets_debout_machine_smith', 'extension_mollets_debout_haltere', 'extension_mollets_debout_barre',
              'extension_mollets_debout_poids_du_corps', 'extension_mollets_assis'],   // PR 4d : le candidat sans matériel manquait (jamais choisi, d'où des programmes sans mollets)
    mollets_repli: ['extension_mollets_assis'],
    abdos: ['releve_de_genoux_suspendu', 'crunch_poulie', 'crunch'],
    couche: ['developpe_couche_barre', 'developpe_couche_haltere', 'chest_press_machine', 'pompes'],
    incline: ['developpe_couche_incline_haltere', 'developpe_couche_incline_barre', 'chest_press_incline_machine',
              'pompes_declinees'],
    militaire: ['developpe_militaire_barre', 'developpe_militaire_haltere', 'presse_epaules_assis_machine', 'pompes_pike'],
    // 23/12/2026 — la poulie d'abord : on ne sait pas si la personne fait une traction ; faites dans l'historique, le tri les remet devant.
    tirage_vertical: ['tirage_poitrine_poulie', 'tirage_poitrine_machine', 'tractions', 'tirage_poitrine_prise_neutre', 'tirage_vertical_elastique'],
    rowing: ['rowing_poulie_assis', 'rowing_penche_barre', 'rowing_haltere', 'rowing_assis_machine',
             'rowing_incline_poitrine_haltere', 'rowing_elastique', 'rowing_inverse'],
    // 23/12/2026 — le rowing qui se fait sur le même banc que l'incliné ou l'écarté aux haltères : un seul poste, donc un superset possible en salle. Après `rowing` :
    // `motifDe` garde `rowing` pour ces exercices.
    rowing_banc: ['rowing_haltere', 'rowing_incline_poitrine_haltere', 'rowing_poulie_assis', 'rowing_assis_machine', 'rowing_elastique', 'rowing_inverse'],
    // 26/12/2026 — la machine, puis la poulie dans le dos, avant l'élastique : une troisième élévation dans la semaine donnait un élastique à qui a une salle entière.
    elev_lat: ['elevation_laterale_poulie', 'elevation_laterale_haltere', 'elevation_laterale_machine', 'elevation_laterale_derriere_dos_poulie', 'elevation_laterale_elastique'],
    arriere: ['tirage_vers_visage', 'oiseau_haltere', 'face_pull_elastique'],
    // 23/12/2026 — « Des exercices en plus ? » : deux motifs de plus, jamais dans un gabarit : seulement posées par `avecIsolations` quand la personne les a choisies.
    avant_bras: ['curl_poignets_haltere', 'curl_poignets_poulie'],
    trapezes: ['shrug_haltere', 'shrug_barre', 'shrug_barre_hex'],
    curl: ['curl_biceps_barre_ez', 'curl_biceps_haltere', 'curl_marteau_haltere', 'curl_biceps_elastique'],
    triceps: ['extension_triceps_poulie_haute', 'extension_des_triceps_au_dessus_de_la_tete_cable',
              'extension_triceps_haltere', 'pompes_diamant', 'pompes_prise_serree'],
    ecarte: ['ecarte_machine', 'ecartes_poulie', 'ecarte_haltere'],
    // 197 (MOTEUR §9.36) — LES MOTIFS DE « FORME ET SANTÉ » : le geste d'abord, le matériel léger d'abord (haltère, poids du corps).
    // 24/12/2026 — l'ordre donne deux exercices de jambes vraiment différents (goblet et presse en salle, goblet et fente avec des haltères, squat et fente sans rien),
    // jamais le même goblet à l'haltère puis à la kettlebell.
    forme_jambes: ['squat_goblet_haltere', 'presse_a_cuisses', 'fente_arriere_haltere', 'squat_goblet_kettlebell', 'squat_poids_du_corps', 'fente_arriere'],
    forme_charniere: ['souleve_de_terre_roumain_haltere', 'souleve_de_terre_haltere', 'hip_thrust_une_jambe_poids_corps'],
    forme_poussee: ['pompes_inclinees', 'developpe_couche_haltere', 'chest_press_machine', 'pompes'],
    // Le tirage ALTERNE d'une séance à l'autre (décision du 31/10/2026) : vertical (A, C), horizontal (B). La règle du débutant
    // s'applique au vertical, à toute ancienneté (02/12/2026, Q5) : la poulie d'abord ; les tractions seulement si elles sont déjà
    // dans l'historique (le tri par historique de `choisirBrut` les remet devant), jamais d'office (Flanagan et al. 2003).
    forme_tirage_vertical: ['tirage_poitrine_poulie', 'tirage_poitrine_machine', 'tractions', 'tirage_vertical_elastique'],
    forme_tirage: ['rowing_haltere', 'rowing_poulie_assis', 'rowing_elastique', 'rowing_inverse'],
    // La poussée au-dessus de la tête : sans elle, le côté de l'épaule n'avait aucune série au but Forme, à aucun nombre de séances (rejoué sur huit profils).
    // Coachs : 7 programmes de débutant lus sur 9 travaillent l'épaule ; pas une règle prouvée. Les pompes piquées restent hors de ce but (trop dures).
    forme_epaules: ['developpe_militaire_haltere', 'presse_epaules_assis_machine', 'developpe_epaules_elastique'],
    // Le porté : AUCUN exercice du catalogue (relevé du 31/10/2026) — la place saute tant qu'il n'y en a pas (rapport du 197).
    forme_porte: [],
    forme_gainage: ['planche', 'planche_laterale', 'gainage_dorsal'],
    forme_equilibre: ['equilibre_une_jambe'],
    // 28/11/2026 — LES MOTIFS DE LA CALISTHÉNIE : les marches de chaque échelle (MOTEUR §9.35). Ils ne servent pas à CHOISIR (le programme de
    // calisthénie prend la marche de la personne, `marcheDeLaPersonne`) mais à LIRE : `motifDe` donne ainsi un motif à un pistol ou à des dips
    // d'une routine existante.
    cal_jambes: ['squat_poids_du_corps', 'split_squat_bulgare_poids_du_corps', 'pistol_squat', 'pistol_squat_leste'],
    cal_charniere: ['pont_fessier', 'pont_fessier_une_jambe', 'souleve_de_terre_une_jambe', 'leg_curl_nordique_assiste_elastique', 'leg_curl_nordique'],
    cal_tirage: ['traction_negative', 'tractions', 'tractions_leste'],
    cal_rowing: ['rowing_inverse', 'rowing_inverse_pieds_sureleves'],
    cal_poussee: ['dips_negatif', 'dips_torse', 'dips_torse_lestes', 'pompes_pike', 'pompes_pike_surelevees', 'pompes_equilibre_mur', 'pompes_equilibre_libre'],
    cal_pompes: ['pompes_inclinees', 'pompes_genoux', 'pompes', 'pompes_declinees'],
    cal_tronc: ['releve_de_jambes_allonge', 'releve_de_genoux_suspendu', 'releve_de_jambes_suspendu', 'toes_to_bar'],
    // 03/12/2026 (SEC-08, décision 107) — TOUS LES DIPS, en lecture seule comme les `cal_*` : aucune place ne le choisit, mais un dips d'une
    // routine (barres, banc, machine, anneaux, assisté, lesté) reçoit son motif de `motifDe`. Placé APRÈS `cal_poussee` : `motifDe` garde
    // le motif des marches d'échelle pour les dips que la calisthénie connaît déjà.
    dips: ['dips_torse', 'dips_triceps', 'dips_banc', 'dips_negatif', 'dips_torse_assiste', 'dips_triceps_assiste', 'dips_torse_elastique',
      'dips_triceps_elastique', 'dips_torse_lestes', 'dips_triceps_lestes', 'machine_dips_assis', 'dips_anneaux']
  };

  // Les places qui sautent ENTIÈRES quand la séance dépasse la durée choisie, avant toute coupe chez les autres (`Construction.raccourcirLeProgramme`).
  var PLACES_FACULTATIVES = ['forme_epaules'];

  // Rien de faisable dans un motif : son voisin (même muscle, autre angle).
  var VOISIN = { goblet: 'presse', rowing_banc: 'rowing', tirage_vertical: 'rowing', rowing: 'tirage_vertical', quad_iso: 'presse', leg_curl: 'jambes_tendues',
                 incline: 'couche', couche: 'incline', ecarte: 'incline',
                 forme_tirage_vertical: 'forme_tirage', forme_tirage: 'forme_tirage_vertical' };   // 197 : la place du tirage ne reste pas vide

  // +3 reps en isolation : les petits muscles se travaillent long.
  var PETITS = ['elev_lat', 'arriere', 'mollets', 'abdos', 'avant_bras'];

  // ── Les noms de séance par défaut : UNE table (« Brancher tout ce qui est écrit en dur », 20/12/2026) ─────────
  // Un nom n'est qu'une ÉTIQUETTE posée sur la routine à sa création : la personne la renomme, et tout écran lit le nom ENREGISTRÉ,
  // jamais celui d'ici ; aucune règle ne lit un nom (les jambes lourdes se reconnaissent à leurs exercices, `aDesJambesLourdes`).
  var NOMS_DE_SEANCE = {
    haut: 'Haut', bas: 'Bas', poussee: 'Poussée', tirage: 'Tirage', jambes: 'Jambes', corps: 'Corps entier', seance: 'Séance',
    hautDuCorps: 'Haut du corps', basDuCorps: 'Bas du corps', volumeHaut: 'Volume haut', basLeger: 'Bas léger (facultatif)'
  };
  function nomDeSeance(base, lettre) { return NOMS_DE_SEANCE[base] + ' ' + lettre; }
  // Un nom que le coach a posé (avec son accent ou son numéro) : un changement de format peut réécrire cette séance. Un nom à la personne, jamais.
  function estNomDuCoach(nom) {
    var n = String(nom || '').replace(/, surtout .*$/, '').replace(/ \(\d+\)$/, '');
    return Object.keys(NOMS_DE_SEANCE).some(function (k) { var v = NOMS_DE_SEANCE[k]; return n === v || (n.indexOf(v + ' ') === 0 && /^[A-F]$/.test(n.slice(v.length + 1))); });
  }
  // 23/12/2026 (T02 Q32 A, delta 2026-12-23-accent-des-seances) — L'ACCENT D'UNE SÉANCE : « Haut A, surtout pectoraux ». Seulement là où c'est vrai :
  // la séance OUVRE par ce groupe, aucun autre grand groupe n'y a plus de séries, l'autre séance du même nom ouvre par un autre, et ce groupe a ici plus de séries que là-bas. Lu sur le programme
  // construit, jamais écrit dans un gabarit. Le nom sans accent reste la clé de la séance pendant la construction ; l'accent se pose à l'écriture.
  var SEANCES_A_ACCENT = ['haut', 'bas', 'poussee', 'tirage', 'jambes'];
  var PETITS_GROUPES = ['mollets', 'abdos'];   // ils finissent une séance, ils ne lui donnent pas son accent
  function baseAAccent(nom) {
    return SEANCES_A_ACCENT.filter(function (b) { return ['A', 'B'].some(function (l) { return nomDeSeance(b, l) === nom; }); })[0] || null;
  }
  function groupeOuvert(index, rt) {
    var l = liste(rt.exercices)[0], f = l && index[l.exercise_slug];
    return f ? racine.THSemaine.zoneDuMuscle(liste(f.muscles_primaires)[0]) : null;
  }
  function seriesDuGroupe(index, rt, cle) {
    var series = [];
    liste(rt.exercices).forEach(function (l) {
      for (var i = 0; i < racine.THModele.seriesDeLaLigne(l); i++) series.push({ exercise_slug: l.exercise_slug });
    });
    var g = racine.THSemaine.repartitionParGroupe(series, liste(rt.exercices).map(function (l) { return Object.assign({}, index[l.exercise_slug], { slug: l.exercise_slug }); }))
      .filter(function (x) { return x.groupe === cle; })[0];
    return g ? g.series : 0;
  }
  function nomAvecAccent(index, routines, rt) {
    var base = baseAAccent(rt.nom);
    var autres = base ? liste(routines).filter(function (x) { return x !== rt && baseAAccent(x.nom) === base; }) : [];
    var g = autres.length ? groupeOuvert(index, rt) : null;
    if (!g) return rt.nom;
    var ici = seriesDuGroupe(index, rt, g.cle);
    // Dans la séance elle-même, aucun autre grand groupe n'a plus de séries : « surtout quadriceps » ne se dit pas d'un jour où les fessiers et ischios en ont le double.
    var premier = racine.THSemaine.ZONES.every(function (z) { return z === g || contient(PETITS_GROUPES, z.cle) || seriesDuGroupe(index, rt, z.cle) <= ici; });
    var vrai = premier && autres.every(function (x) { return groupeOuvert(index, x) !== g && seriesDuGroupe(index, x, g.cle) < ici; });
    return vrai ? rt.nom + ', surtout ' + g.libelle.toLowerCase() : rt.nom;
  }

  // ── Les gabarits, par nombre de jours : [nom, [[motif, rôle]]] ───────────────
  // P principal · S secondaire · I isolation · T tronc.
  var H_A = [nomDeSeance('haut', 'A'), [['couche', 'P'], ['tirage_vertical', 'S'], ['incline', 'S'], ['rowing', 'S'], ['elev_lat', 'I'],
                        ['triceps', 'I'], ['ecarte', 'I']]];
  var B_A = [nomDeSeance('bas', 'A'), [['squat', 'P'], ['jambes_tendues', 'S'], ['quad_iso', 'I'], ['leg_curl', 'I'], ['mollets', 'I'],
                       ['abdos', 'T']]];
  var H_B = [nomDeSeance('haut', 'B'), [['militaire', 'P'], ['rowing', 'S'], ['couche', 'S'], ['tirage_vertical', 'S'], ['arriere', 'I'],
                        ['elev_lat', 'I'], ['curl', 'I']]];
  var B_B = [nomDeSeance('bas', 'B'), [['charniere', 'P'], ['presse', 'S'], ['hip_thrust', 'S'], ['leg_curl', 'I'], ['mollets', 'I'],
                       ['abdos', 'T']]];
  // Le haut de la semaine de 5 jours : celui de 4 jours, un curl à la place de l'écarté (les pectoraux reviennent en poussée, les biceps seulement au tirage).
  var HAUT_DE_CINQ = H_A[1].map(function (pl) { return pl[0] === 'ecarte' ? ['curl', 'I'] : pl; });
  var POUSSEE_B = [['militaire', 'P'], ['incline', 'S'], ['couche', 'S'], ['elev_lat', 'I'], ['triceps', 'I']];
  var TIRAGE_B = [['rowing', 'P'], ['tirage_vertical', 'S'], ['arriere', 'I'], ['curl', 'I'], ['abdos', 'T']];
  var JAMBES_B = [['charniere', 'P'], ['presse', 'S'], ['hip_thrust', 'S'], ['leg_curl', 'I'], ['mollets', 'I']];
  // Un jour PUR (pousser, tirer, jambes) promet son type : une place ajoutée ensuite n'y va que si elle travaille les muscles que ses places travaillent
  // (`THCibles.poserUnePlace`). La marque est en 3e élément du gabarit et suit chaque ligne (`jourPur`), jamais le nom de la séance.
  // `aussi` : les motifs qu'un jour de ce type accepte en plus de ce que ses places travaillent (le tronc partout ; l'arrière et le côté de l'épaule le jour « tirer », usage
  // courant des coachs, sinon le côté de l'épaule n'a plus qu'un jour par cycle).
  var PUR_POUSSEE = { pur: true, aussi: ['abdos'] }, PUR_TIRAGE = { pur: true, aussi: ['abdos', 'elev_lat'] },
    PUR_JAMBES = { pur: true, aussi: ['abdos'] };
  var GABARITS = {
    // 2 jours (60-6, S1) : le couché dans les DEUX séances (deux principaux « poussée » et un secondaire), les mollets
    // à la place des élévations latérales, plus de triceps en direct.
    2: [[nomDeSeance('corps', 'A'), [['squat', 'P'], ['couche', 'P'], ['rowing', 'S'], ['jambes_tendues', 'S'], ['mollets', 'I'],
                            ['abdos', 'T']]],
        [nomDeSeance('corps', 'B'), [['charniere', 'P'], ['militaire', 'P'], ['tirage_vertical', 'S'], ['presse', 'S'],
                            ['couche', 'S'], ['curl', 'I']]]],
    3: [[nomDeSeance('corps', 'A'), [['squat', 'P'], ['couche', 'P'], ['rowing', 'S'], ['leg_curl', 'I'], ['elev_lat', 'I'],
                            ['abdos', 'T']]],
        [nomDeSeance('corps', 'B'), [['charniere', 'P'], ['militaire', 'P'], ['tirage_vertical', 'S'], ['presse', 'S'],
                            ['curl', 'I'], ['mollets', 'I']]],
        [nomDeSeance('corps', 'C'), [['hip_thrust', 'S'], ['incline', 'S'], ['rowing', 'S'], ['quad_iso', 'I'], ['triceps', 'I'],
                            ['ecarte', 'I']]]],
    4: [H_A, B_A, H_B, B_B],
    // 23/12/2026 (ce que font les coachs tranche) — 5 jours : haut, bas, puis poussée, tirage, jambes. Les trois derniers sont les séances « B » du 6 jours :
    // le développé militaire, le rowing et la charnière y mènent, après le couché et le squat des deux premières. Le débutant garde `GABARITS_DEBUTANT[5]`.
    5: [[NOMS_DE_SEANCE.haut, HAUT_DE_CINQ], [NOMS_DE_SEANCE.bas, B_A[1]], [NOMS_DE_SEANCE.poussee, POUSSEE_B, PUR_POUSSEE], [NOMS_DE_SEANCE.tirage, TIRAGE_B, PUR_TIRAGE],
        [NOMS_DE_SEANCE.jambes, JAMBES_B, PUR_JAMBES]],
    6: [[nomDeSeance('poussee', 'A'), [['couche', 'P'], ['militaire', 'S'], ['incline', 'S'], ['elev_lat', 'I'], ['triceps', 'I']], PUR_POUSSEE],
        [nomDeSeance('tirage', 'A'), [['tirage_vertical', 'P'], ['rowing', 'S'], ['arriere', 'I'], ['curl', 'I'], ['abdos', 'T']], PUR_TIRAGE],
        [nomDeSeance('jambes', 'A'), [['squat', 'P'], ['jambes_tendues', 'S'], ['quad_iso', 'I'], ['leg_curl', 'I'], ['mollets', 'I']], PUR_JAMBES],
        [nomDeSeance('poussee', 'B'), POUSSEE_B, PUR_POUSSEE],
        [nomDeSeance('tirage', 'B'), TIRAGE_B, PUR_TIRAGE],
        [nomDeSeance('jambes', 'B'), JAMBES_B, PUR_JAMBES]]
  };

  var JOURS_MIN = 2, JOURS_MAX = 6, JOURS_DEFAUT = 3;

  // 16/12/2026 (décision d'Aurélien, tableau validé) — le débutant fait des séances plus COURTES quand il en choisit plus : 6 exercices jusqu'à 3 séances, 5 à 4, 5 à 5
  // (4 pour la cinquième, à dominante tirage), 4 à 6 (convention [K] ; coachs : 5-6 exercices, 35-50 min, le même travail en séances plus courtes).
  function placesMaxDuDebutant(jours, i, objectif) {
    if (specialite(objectif).programme.gabarit === 'calisthenie') return CAL_PLACES_MAX;
    var n = bornerJours(jours);
    return n <= 3 ? 6 : n === 4 ? 5 : n === 5 ? (i % 2 === 0 ? 5 : 4) : 4;
  }
  // Les séances du débutant à 4, 5 et 6 jours, écrites à la main (convention [K]) : chaque gros muscle y passe 2 fois par semaine ; 2 et 3 jours gardent GABARITS (6 places).
  var GABARITS_DEBUTANT = {
    // 17/12/2026 (décision d'Aurélien, Q19 : « mêmes exercices d'une séance à l'autre ») : à 3 séances, quatre gros mouvements reviennent deux fois par
    // semaine sur la MÊME machine (presse A/C, développé couché A/C, rowing A/B, tirage vertical B/C), par la clé en 4e élément de la place (le même exercice, jamais une barre liée) ; le reste ne revient pas.
    // Le goblet (maquette v6) prend la deuxième place de jambes de la séance C ; 6 exercices par séance. À 2, 4, 5 et 6 séances (24/12/2026, maquette validée) : la même règle par la même clé, sur ce qui revient déjà ; les séries par muscle ne changent pas.
    3: [[nomDeSeance('corps', 'A'), [['jambes_tronc', 'P', null, 'pr'], ['couche', 'P', null, 'co'], ['rowing', 'S', null, 'ro'], ['leg_curl', 'I'], ['elev_lat', 'I'],
                            ['abdos', 'T']]],
        [nomDeSeance('corps', 'B'), [['charniere', 'P'], ['militaire', 'P'], ['rowing', 'S', null, 'ro'], ['tirage_vertical', 'S', null, 'tv'], ['curl', 'I'],
                            ['mollets', 'I']]],
        [nomDeSeance('corps', 'C'), [['jambes_tronc', 'S', null, 'pr'], ['goblet', 'S'], ['couche', 'S', null, 'co'], ['tirage_vertical', 'S', null, 'tv'],
                            ['hip_thrust', 'S'], ['triceps', 'I']]]],
    4: [[nomDeSeance('haut', 'A'), [['couche', 'P', null, 'couche'], ['incline', 'S'], ['rowing', 'S', null, 'rowing'], ['elev_lat', 'I', null, 'elev_lat'], ['triceps', 'I', null, 'triceps']]],
        [nomDeSeance('bas', 'A'), [['jambes_tronc', 'P', null, 'pr'], ['jambes_tendues', 'S'], ['leg_curl', 'I', null, 'leg_curl'], ['mollets', 'I', null, 'mollets'], ['quad_iso', 'I']]],
        [nomDeSeance('haut', 'B'), [['militaire', 'P'], ['tirage_vertical', 'S', null, 'tirage_vertical'], ['couche', 'S', null, 'couche'], ['arriere', 'I', null, 'arriere'], ['curl', 'I', null, 'curl']]],
        [nomDeSeance('bas', 'B'), [['charniere', 'P'], ['presse', 'S', null, 'pr'], ['hip_thrust', 'S'], ['leg_curl', 'I', null, 'leg_curl'], ['mollets', 'I', null, 'mollets']]]],
    5: [[nomDeSeance('haut', 'A'), [['couche', 'P', null, 'couche'], ['incline', 'S'], ['rowing', 'S', null, 'rowing'], ['elev_lat', 'I', null, 'elev_lat'], ['triceps', 'I', null, 'triceps']]],
        [nomDeSeance('bas', 'A'), [['jambes_tronc', 'P', null, 'pr'], ['jambes_tendues', 'S'], ['leg_curl', 'I', null, 'leg_curl'], ['mollets', 'I', null, 'mollets']]],
        [nomDeSeance('haut', 'B'), [['militaire', 'P'], ['tirage_vertical', 'S', null, 'tirage_vertical'], ['couche', 'S', null, 'couche'], ['arriere', 'I', null, 'arriere'], ['curl', 'I', null, 'curl']]],
        [nomDeSeance('bas', 'B'), [['charniere', 'P'], ['presse', 'S', null, 'pr'], ['leg_curl', 'I', null, 'leg_curl'], ['mollets', 'I', null, 'mollets']]],
        [NOMS_DE_SEANCE.hautDuCorps, [['rowing', 'S', null, 'rowing'], ['tirage_vertical', 'S', null, 'tirage_vertical'], ['incline', 'S'], ['arriere', 'I', null, 'arriere'], ['curl', 'I', null, 'curl']]]],
    6: [['Poussée A', [['couche', 'P', null, 'couche'], ['incline', 'S'], ['elev_lat', 'I', null, 'elev_lat'], ['triceps', 'I', null, 'triceps']]],
        ['Tirage A', [['tirage_vertical', 'P', null, 'tirage_vertical'], ['rowing', 'S', null, 'rowing'], ['arriere', 'I', null, 'arriere'], ['curl', 'I', null, 'curl']]],
        [nomDeSeance('jambes', 'A'), [['jambes_tronc', 'P', null, 'pr'], ['jambes_tendues', 'S'], ['leg_curl', 'I', null, 'leg_curl'], ['mollets', 'I', null, 'mollets']]],
        ['Poussée B', [['militaire', 'P'], ['couche', 'S', null, 'couche'], ['elev_lat', 'I', null, 'elev_lat'], ['triceps', 'I', null, 'triceps']]],
        ['Tirage B', [['rowing', 'P', null, 'rowing'], ['tirage_vertical', 'S', null, 'tirage_vertical'], ['arriere', 'I', null, 'arriere'], ['curl', 'I', null, 'curl']]],
        [nomDeSeance('jambes', 'B'), [['charniere', 'P'], ['presse', 'S', null, 'pr'], ['leg_curl', 'I', null, 'leg_curl'], ['mollets', 'I', null, 'mollets']]]]
  };
  // 16/12/2026 (décision d'Aurélien, maquette v6 : « goblet en parallèle de la presse dès le début ») : à 3 jours le goblet prend la place de
  // l'extension de jambes (séance C, même nombre d'exercices). À 2 jours il n'a pas de place (squat et presse y sont déjà) ; à 4 jours il n'en a pas
  // non plus (essayé : avec le hack squat il est le même mouvement, I311, et ailleurs il pousse les quadriceps ou les ischios au-delà de ce que 5 exercices
  // portent) ; à 5-6 jours, 4 exercices. Rossi 2018, seule étude lue [K].
  // M01b (20/12/2026, Q1 : OUI d'Aurélien) : à 2 séances le débutant n'a AUCUN exercice direct pour l'arrière du bras (le plafond de 6 exercices bloque
  // tout ajout) ; la place « abdos » de la séance A devient « triceps » (l'extension au-dessus de la tête, Maeo 2023), sauf si la zone des abdominaux est
  // en priorité (lue sur `Semaine.zoneDuMuscle`, jamais un nom recopié). Les autres nombres de séances ne changent pas.
  // 24/12/2026 — à 2 séances (gabarit commun modifié), les places du débutant qui portent un tronc : la jambe et le développé couché.
  var TRONC_A_DEUX = { squat: ['jambes_tronc', 'pr'], presse: ['presse', 'pr'], couche: ['couche', 'co'] };
  function gabaritDuDebutant(jours, priorites) {
    var n = bornerJours(jours);
    if (GABARITS_DEBUTANT[n]) return GABARITS_DEBUTANT[n];
    var zoneAbdos = racine.THSemaine.zoneDuMuscle('abdominaux');
    var abdosPrioritaires = !!zoneAbdos && contient(liste(priorites), zoneAbdos.cle);
    var echange = n === 2 && !abdosPrioritaires;
    return GABARITS[n].map(function (rt, i) {
      return [rt[0], rt[1].map(function (pl) {
        if (pl[0] === 'quad_iso') return ['goblet', 'S'];
        if (n === 2 && TRONC_A_DEUX[pl[0]]) return [TRONC_A_DEUX[pl[0]][0], pl[1], null, TRONC_A_DEUX[pl[0]][1]];
        return echange && i === 0 && pl[0] === 'abdos' ? ['triceps', 'I'] : pl;
      })];
    });
  }

  // ── 23/12/2026 — « CHOISIR SON FORMAT DE SEMAINE » (maquette validée par Aurélien, delta 2026-12-23-format-de-semaine) ─────────────────
  // UNE table de données. La fiche du but dit laquelle elle ouvre (`programme.formats`) ; le PREMIER format d'une ligne est le conseillé, celui que
  // le gabarit par défaut construit déjà (il ne s'écrit pas : `profiles.format_semaine` vaut NULL). Une clé qui ne va pas avec le but ou le nombre de
  // séances est ignorée. Le débutant garde son gabarit écrit à la main : pas de choix pour lui dans cette version.
  var HAUT_EN_PLUS = [NOMS_DE_SEANCE.hautDuCorps, [['incline', 'S'], ['rowing', 'S'], ['elev_lat', 'I'], ['ecarte', 'I'], ['curl', 'I'], ['triceps', 'I']]];
  var BAS_C = [nomDeSeance('bas', 'C'), [['squat', 'S'], ['presse', 'S'], ['leg_curl', 'I'], ['mollets', 'I'], ['abdos', 'T']]];
  var POUSSEE_A = [nomDeSeance('poussee', 'A'), GABARITS[6][0][1], PUR_POUSSEE];
  var TIRAGE_A = [nomDeSeance('tirage', 'A'), GABARITS[6][1][1], PUR_TIRAGE];
  var JAMBES_A = [nomDeSeance('jambes', 'A'), GABARITS[6][2][1], PUR_JAMBES];
  // Une seule écriture de la place des épaules, lue par le corps entier et par « Haut ».
  function epaulesDeForme() { return acc('forme_epaules', 'S', 2, 10); }
  function formeHaut(lettre) {
    return [nomDeSeance('haut', lettre), [revient(acc('forme_tirage_vertical', 'S', 3, 10)), revient(acc('forme_tirage', 'S', 3, 10)), revient(acc('forme_poussee', 'S', 3, 10)),
                                          revient(epaulesDeForme()), tenue('forme_gainage', 'T', 2, 30)]];
  }
  function formeBas(lettre) {
    return [nomDeSeance('bas', lettre), [revient(acc('forme_jambes', 'P', 3, 10)), revient(acc('forme_charniere', 'S', 2, 10)), tenue('forme_porte', 'T', 2, 30),
                                         tenue('forme_gainage', 'T', 2, 30)]];
  }
  function format(cle, nom, desc, gabarit) { return { cle: cle, nom: nom, desc: desc, gabarit: gabarit }; }
  var FORMATS = {
    muscle: {
      2: [format('corps_entier_2', 'Corps entier × 2', 'Tout le corps, deux fois.'),
          format('haut_bas_2', 'Haut puis bas', 'Une séance pour le haut, une pour le bas.', function () { return [H_A, B_A]; })],
      3: [format('corps_entier_3', 'Corps entier × 3', 'Tout le corps, trois fois.'),
          format('haut_bas_corps_3', 'Haut · bas · corps entier', 'Un jour haut, un jour bas, un jour tout le corps.', function () { return [H_A, B_A, GABARITS[3][2]]; }),
          format('ppl_3', 'Push · pull · legs', 'Un jour pousser, un jour tirer, un jour jambes.', function () { return [POUSSEE_A, TIRAGE_A, JAMBES_A]; }),
          format('prefere_haut_3', 'Haut · bas · ta préférée : haut', 'La 3e séance refait le haut.', function () { return [H_A, B_A, H_B]; }),
          format('prefere_bas_3', 'Haut · bas · ta préférée : bas', 'La 3e séance refait le bas.', function () { return [H_A, B_A, B_B]; })],
      4: [format('haut_bas_4', 'Haut / bas × 2', 'Deux jours haut, deux jours bas.'),
          format('ppl_haut_4', 'Push · pull · legs + haut', 'Pousser, tirer, jambes, puis un jour haut.', function () { return [POUSSEE_A, TIRAGE_A, JAMBES_A, HAUT_EN_PLUS]; })],
      5: [format('haut_bas_ppl_5', 'Haut · bas · push · pull · legs', 'Haut, bas, puis pousser, tirer, jambes.'),
          format('haut_bas_haut_5', 'Haut / bas × 2 + haut', 'Deux haut, deux bas, un haut de plus.', function () { return [H_A, B_A, H_B, B_B, HAUT_EN_PLUS]; })],
      6: [format('ppl_6', 'Push · pull · legs × 2', 'Pousser, tirer, jambes, deux fois.'),
          format('haut_bas_6', 'Haut / bas × 3', 'Trois jours haut, trois jours bas.', function () { return [H_A, B_A, H_B, B_B, HAUT_EN_PLUS, BAS_C]; })]
    },
    forme: {
      2: [format('forme_corps_2', 'Corps entier × 2', 'Tout le corps, deux fois.'),
          format('forme_haut_bas_2', 'Haut puis bas', 'Une séance pour le haut, une pour le bas.', function () { return [formeHaut('A'), formeBas('A')]; })],
      3: [format('forme_corps_3', 'Corps entier × 3', 'Tout le corps, trois fois.'),
          format('forme_haut_bas_corps_3', 'Haut · bas · corps entier', 'Un jour haut, un jour bas, un jour tout le corps.',
            function () { return [formeHaut('A'), formeBas('A'), forme(nomDeSeance('corps', 'C'), 2)]; }),
          format('forme_prefere_haut_3', 'Haut · bas · ta préférée : haut', 'La 3e séance refait le haut.', function () { return [formeHaut('A'), formeBas('A'), formeHaut('B')]; }),
          format('forme_prefere_bas_3', 'Haut · bas · ta préférée : bas', 'La 3e séance refait le bas.', function () { return [formeHaut('A'), formeBas('A'), formeBas('B')]; })]
    }
  };

  // Les formats ouverts à cette entrée (au moins deux), ou `null`. Le conseillé est le premier.
  function formatsDe(entree) {
    var p = entree || {}, table = FORMATS[specialite(p.objectif).programme.formats];
    if (!table || p.famille === false || racine.THProfil.estDebutant(p)) return null;
    var liste_ = table[bornerJours(p.jours)];
    return liste_ ? liste_.map(function (f, i) {
      return { cle: f.cle, nom: f.nom, desc: f.desc, conseille: i === 0,
        pourquoi: i === 0 ? 'C\u2019est le format le plus courant chez les coachs à ' + bornerJours(p.jours) + ' séances.' : null };
    }) : null;
  }
  function formatChoisi(entree) {
    var ouverts = formatsDe(entree);
    if (!ouverts) return null;
    return ouverts.filter(function (f) { return f.cle === entree.format; })[0] || ouverts[0];
  }
  // Le gabarit d'un format choisi qui n'est pas le conseillé, sinon `null` (le chemin de toujours).
  function gabaritDuFormat(p) {
    var choisi = formatChoisi(p);
    if (!choisi || choisi.conseille) return null;
    var f = FORMATS[specialite(p.objectif).programme.formats][bornerJours(p.jours)].filter(function (x) { return x.cle === choisi.cle; })[0];
    var rts = f.gabarit().map(function (rt) { return [rt[0], rt[1].slice()].concat(rt.slice(2)); });
    if (p.plus65 === true && specialite(p.objectif).programme.formats === 'forme') rts.forEach(function (rt) {
      if (!rt[1].some(function (pl2) { return pl2[0] === 'forme_equilibre'; })) rt[1].push(tenue('forme_equilibre', 'T', 2, 30));
    });
    return rts;
  }

  // ── 197 (MOTEUR §9.36) — « FORME ET SANTÉ » : 2 à 3 séances corps entier, six mouvements (squat ou fente, charnière, poussée,
  // tirage, porté, gainage), 2-3 séries « en gardant 2 à 3 reps » (OMS 2020, ANSES : du renforcement au moins 2 fois par semaine).
  // Pas de figure, pas d'échec. La durée de séance du profil raccourcit comme pour les autres objectifs.
  // 65 ans et plus (`entree.plus65 === true`, lu sur `date_naissance` ; inconnue : rien de deviné) : un exercice d'équilibre en plus.
  var FORME_SEANCES_PLEINES = 3;
  // 24/12/2026 (P06 C2 ; le principe de Q19, « mêmes exercices d'une séance à l'autre ») — la troisième séance refait les mouvements de la première : un geste se refait assez
  // souvent pour s'apprendre et pour voir monter sa charge. Avant : trois squats, trois développés et trois rowings différents, dont un à l'élastique dans une salle équipée.
  // La clé du tronc commun est le motif lui-même ; la deuxième séance (sans clé) prend le mouvement d'après dans la liste. L'`id` lie les places qui reviennent : « Je n'en
  // veux pas » change l'exercice partout où il revient (`lieesDe`).
  function revient(place) { return [place[0], place[1], Object.assign({ id: place[0] }, place[2]), place[0]]; }
  function tenue(motif, role, n, secondes) { return pl(motif, role, { n: n, reps: null, duree: secondes }); }
  // `enB` : les places de la séance A qui reviennent aussi à la deuxième séance (`placesQuiReviennentEnB`).
  function forme(nom, i, enB) {
    // 03/12/2026 (décision 167) — CHAQUE séance porte un tirage horizontal (le rowing) ; le tirage vertical reste aux séances A et C, avant lui.
    // Avant, 3 séries de tirage horizontal pour 6 ou 9 de poussée : 0,50 à 2 séances, 0,33 à 3, sous le seuil de 0,60 de la carte d'équilibre.
    var places = [acc('forme_jambes', 'P', 3, 10)];
    if (i % 2 === 0) places.push(acc('forme_tirage_vertical', 'S', 3, 10));
    places.push(acc('forme_tirage', 'S', 3, 10), acc('forme_poussee', 'S', 3, 10), acc('forme_charniere', 'S', 2, 10));
    // Les épaules vont à la séance sans tirage vertical, après la charnière : deux poussées ne se suivent pas.
    if (i % 2 === 1) places.push(epaulesDeForme());
    places.push(tenue('forme_porte', 'T', 2, 30), tenue('forme_gainage', 'T', 2, 30));
    return [nom, places.map(function (x) { return i % 2 === 0 || (enB || []).indexOf(x[0]) >= 0 ? revient(x) : x; })];
  }
  // 25/12/2026 (oui d'Aurélien, carte de 17 h 14) — À DEUX SÉANCES, LE DÉBUTANT RETROUVE SES JAMBES, SON ROWING ET SA POUSSÉE : sans troisième séance, aucun geste ne revenait et chaque
  // séance demandait cinq nouveaux réglages. À trois séances, la C refait déjà la A. Avant et toujours : l'exercice de jambes seul (débutant, 65 ans et plus sans presse : le goblet
  // plutôt qu'une fente avec haltères).
  function placesQuiReviennentEnB(p, ok, debutant, jours) {
    if (debutant && jours === 2) return ['forme_jambes', 'forme_tirage', 'forme_poussee'];
    return (debutant || p.plus65 === true) && !ok('presse_a_cuisses') ? ['forme_jambes'] : [];
  }
  // 14/12/2026 (décision d'Aurélien du 11/12 : « Forme : recommander 2-3 séances ; au-delà, des séances plus courtes » ; recherche/FORME-ET-SANTE-2026-12-14.md :
  // aucune source ne chiffre un volume de santé, le plancher OMS est 2 jours) : à 4, 5 ou 6 jours, le choix de la personne est GARDÉ et le travail de trois séances
  // (mêmes mouvements, mêmes séries, jamais plus) est RÉPARTI sur N séances plus courtes, comme pour le débutant. Un mouvement n'est jamais deux fois dans la même séance.
  function repartirLaForme(trois, n) {
    var seances = [];
    for (var s = 0; s < n; s++) seances.push([]);
    var motifs = [];
    trois.forEach(function (rt) { rt[1].forEach(function (pl) { if (motifs.indexOf(pl[0]) < 0) motifs.push(pl[0]); }); });
    var k = 0;
    var facultatives = [];
    motifs.forEach(function (m) {
      trois.forEach(function (rt) { rt[1].forEach(function (pl) {
        if (pl[0] !== m) return;
        if (contient(PLACES_FACULTATIVES, m)) facultatives.push(pl); else seances[k++ % n].push(pl);
      }); });
    });
    // Une place facultative va à la séance qui a le moins de séries, avant la tenue de fin.
    var seriesDe = function (s) { return s.reduce(function (t, pl) { return t + (Number(pl[2] && pl[2].n) || 0); }, 0); };
    facultatives.forEach(function (pl) {
      var courte = seances.reduce(function (a, b) { return seriesDe(b) < seriesDe(a) ? b : a; });
      var fin = courte.length && courte[courte.length - 1][1] === 'T' ? courte.length - 1 : courte.length;
      courte.splice(fin, 0, pl);
    });
    var noms = 'ABCDEF'.split('').map(function (l) { return nomDeSeance('seance', l); });
    return seances.map(function (places, i) { return [noms[i], places]; });
  }
  function phraseDeLaSemaineDeForme(entree) {
    var p = entree || {};
    var n = bornerJours(p.jours);
    if (specialite(p.objectif).programme.gabarit !== 'corps_entier' || p.famille === false || n <= FORME_SEANCES_PLEINES) return null;
    return 'Tu en as choisi ' + n + ' : je répartis le même travail sur des séances plus courtes. Ton choix est gardé.';
  }
  function gabaritDeForme(p, ok, debutant) {
    if (specialite(p.objectif).programme.gabarit !== 'corps_entier' || p.famille === false) return null;     // `famille: false` : le gabarit d'avant (les cas de 60-6 le rejouent)
    var n = bornerJours(p.jours);
    var noms = [nomDeSeance('corps', 'A'), nomDeSeance('corps', 'B'), nomDeSeance('corps', 'C')].slice(0, Math.min(n, FORME_SEANCES_PLEINES));
    var enB = placesQuiReviennentEnB(p, ok, debutant, n);
    var trois = noms.map(function (nom, i) { return forme(nom, i, enB); });
    var rts = n > FORME_SEANCES_PLEINES ? repartirLaForme(trois, n) : trois;
    rts.forEach(function (rt, i) {
      if (p.plus65 === true && i < FORME_SEANCES_PLEINES) rt[1].push(tenue('forme_equilibre', 'T', 2, 30));     // la même dose d'équilibre qu'à 3 séances
    });
    return rts;
  }

  // ── 193-2 — LES FAMILLES DE FORCE (Force = powerlifting, Les deux = powerbuilding), 2 à 6 jours ──────────────
  // Le même mouvement revient dans la semaine DANS UNE AUTRE ZONE (l'ondulation, MOTEUR §9.29) : la zone est écrite dans
  // `routine_exercises.zone` de la ligne (193-3). Une place est `[motif, rôle, surcharge]`. Surcharge : `id` / `lie` (deux places
  // liées : la même barre, deux zones, toujours le MÊME exercice), `zone`, `n` (séries), `reps`,
  // `lourd` (une barre lourde : jamais coupée par le raccourci, elle porte la phase). Pur table : aucun calcul.
  // Les buts qui reçoivent les familles : `Modele.specialiteDe(objectif).programme.gabarit === 'familles'` (fiche de spécialité, 26/11/2026).
  function pl(motif, role, o) { return [motif, role, o || {}]; }
  // 18/12/2026 (décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent ») : Les deux écrit des séries ÉGALES en zone
  // Lourd sur les barres, jamais une grosse série suivie de reculs ; les séries plus légères se PROPOSENT (une carte), la personne décide.
  // 18/12/2026 (décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent ») : une barre s'écrit en séries ÉGALES
  // en zone Lourd, jamais en grosse série suivie de reculs ; les séries plus légères se PROPOSENT (une carte), la personne décide.
  function lourde(motif, id, n, reps, lourd) { return pl(motif, 'P', { id: id, zone: 'lourd', n: n, reps: reps, lourd: lourd !== false }); }
  function reprise(lie, zone, n, reps) { return pl(null, 'S', { lie: lie, zone: zone, n: n, reps: reps }); }
  function acc(motif, role, n, reps, zone) { return pl(motif, role, zone ? { n: n, reps: reps, zone: zone } : { n: n, reps: reps }); }
  var SERREE = pl('couche_serre', 'S', { zone: 'hypertrophie', n: 3, reps: 8, variante: true });
  var ROUMAIN = function (n) { return acc('jambes_tendues', 'S', n, 8, 'mix'); };

  // Le sixième jour de « Les deux », troisième jour de jambes de la semaine. 26/12/2026 : ni seconde presse ni hip thrust, les fessiers montaient à 25 séries (le repère est 20,
  // I302) pour 12 de pectoraux, sans que la personne les ait choisis. La place va à ce que les grandes barres touchent mal : devant de la cuisse, ischios, mollets, tronc.
  // « Fessiers et ischios » en priorité garde son hip thrust (`GARANTIS`).
  var BAS_DU_CORPS = [NOMS_DE_SEANCE.basDuCorps, [['presse', 'S'], ['quad_iso', 'I'], ['leg_curl', 'I'], ['mollets', 'I'], ['abdos', 'T']]];

  // 14/12/2026 — FORCE à 5 et 6 jours, entraîné (recherche + contradicteur : recherche/FORCE-5-6-JOURS-*). Aucune source ne demande une exposition de lift de
  // plus [S : à volume égal, la fréquence ne change presque rien à la force, Ralston 2018] et le minimum de 3 à 6 séries lourdes par lift est déjà tenu à 4 jours ;
  // les jours en plus restent donc des jours d'ACCESSOIRES, mais ils se règlent sur la semaine : le couché y revient déjà 3 fois (B, A en reprise, C prise serrée) et
  // le squat lourd ouvre la semaine suivante. Le jour 5 est donc à dominante TIRAGE (pas d'incliné ni d'écarté) ; le jour 6 charge les ischios, les mollets et le tronc,
  // sans presse ni hip thrust (le geste du squat, la veille du squat lourd). Convention [K], dite comme telle ; Les deux garde ses jours (le muscle y est le but).
  var HAUT_DU_CORPS_FORCE = [NOMS_DE_SEANCE.hautDuCorps, [['rowing', 'S'], ['tirage_vertical', 'S'], ['arriere', 'I'], ['elev_lat', 'I'], ['curl', 'I'], ['triceps', 'I']]];
  var BAS_DU_CORPS_FORCE = [NOMS_DE_SEANCE.basDuCorps, [['leg_curl', 'I'], ['leg_curl', 'I'], ['mollets', 'I'], ['abdos', 'T']]];

  var F_QUATRE = [
    ['Jour A', [lourde('squat', 's', 4, 4), reprise('c', 'mix', 4, 6), acc('rowing', 'S', 3, 8), acc('elev_lat', 'I', 2, 15)]],
    ['Jour B', [lourde('couche', 'c', 4, 4), ROUMAIN(3), acc('tirage_vertical', 'S', 3, 7), acc('triceps', 'I', 2, 10)]],
    ['Jour C', [lourde('charniere', 'd', 3, 3), SERREE, acc('arriere', 'I', 2, 15)]],
    ['Jour D', [reprise('s', 'mix', 4, 6), acc('militaire', 'S', 3, 6), acc('rowing', 'S', 3, 10), acc('abdos', 'T', 2, 10)]]
  ];
  // 23/12/2026 (T02 Q34 B, décision d'Aurélien : « un socle, puis des séries jusqu'au temps déclaré » ; P03 C1, trois tours de contradicteur) — LE SOCLE DE « LES DEUX ».
  // Avant, 6 séries de pectoraux et 6 de dos à 3 et 4 jours (moins qu'en Force), et le tirage sous la marche de la poussée (I303) de 3 à 6 jours. Le socle les met à 10 au moins
  // à 3 et 4 jours, avec un accessoire de pectoraux ET un tirage par séance du haut. À 2 jours, un écarté seulement : un exercice de poussée de plus remettrait le tirage sous la marche.
  //   `paire` : ces deux places se groupent en superset QUAND LE TEMPS MANQUE (`Construction.raccourcirLeProgramme`), jamais d'office ;
  //   `debutant` : ses séries à moins d'un an (0 : pas de place). Il ne reçoit que l'équilibre (2 séries de tirage de plus par séance du haut), pas ce volume.
  // Les chiffres sont des conventions [K] (SBS 10-20 séries, PHUL 12-16, Helms 5-20 ; Pelland 2026 : le gain ralentit).
  function socle(motif, role, n, reps, debutant, paire) { return pl(motif, role, Object.assign({ n: n, reps: reps, debutant: debutant }, paire ? { paire: paire } : {})); }
  var D_HAUT_A = [lourde('couche', 'c', 3, 4), reprise('m', 'hypertrophie', 3, 9), acc('tirage_vertical', 'S', 3, 9)];
  var D_BAS_A = [nomDeSeance('bas', 'A'), [lourde('squat', 's', 3, 4), ROUMAIN(3), acc('leg_curl', 'I', 3, 12), acc('mollets', 'I', 3, 15)]];
  var D_HAUT_B = [lourde('militaire', 'm', 3, 4, false), reprise('c', 'hypertrophie', 3, 9), acc('rowing', 'S', 3, 10)];
  var D_BAS_B = [nomDeSeance('bas', 'B'), [lourde('charniere', 'd', 3, 4), reprise('s', 'hypertrophie', 3, 9), acc('presse', 'S', 3, 12), acc('abdos', 'T', 3, 15)]];
  var D_QUATRE = [
    [nomDeSeance('haut', 'A'), D_HAUT_A.concat([socle('incline', 'S', 2, 10, 0, 1), socle('rowing_banc', 'S', 3, 10, 2, 1), socle('elev_lat', 'I', 2, 15, 3)])],
    D_BAS_A,
    [nomDeSeance('haut', 'B'), D_HAUT_B.concat([socle('ecarte', 'S', 2, 12, 0, 1), socle('tirage_vertical', 'S', 3, 10, 2, 1), socle('curl', 'I', 2, 12, 3)])],
    D_BAS_B
  ];
  // À 5 et 6 jours, le jour 5 porte déjà les pectoraux : il ne manque que du tirage.
  var D_CINQ = [
    [nomDeSeance('haut', 'A'), D_HAUT_A.concat([acc('elev_lat', 'I', 3, 15)])],
    D_BAS_A,
    [nomDeSeance('haut', 'B'), D_HAUT_B.concat([acc('tirage_vertical', 'S', 3, 10), acc('curl', 'I', 3, 12)])],
    D_BAS_B,
    [NOMS_DE_SEANCE.hautDuCorps, [['incline', 'S'], acc('rowing', 'S', 4, 9), ['elev_lat', 'I'], ['ecarte', 'I'], ['curl', 'I'], ['triceps', 'I']]]
  ];
  var FAMILLES = {
    force: {
      // 24/12/2026 (P02 C3, B11-2) — à 2 séances, le squat passe deux fois, comme le couché (Clark, Cheung, Baker) : la reprise plus légère APRÈS le soulevé lourd, qui reste
      // frais. Le roumain laisse sa place au leg curl (sinon les ischios tombent sous 4 séries) ; le triceps garde ses séries directes, les abdos viennent avec du temps en plus
      // (`ASSISTANCE`).
      2: [['Jour A', [lourde('squat', 's', 4, 4), reprise('c', 'mix', 4, 6), acc('rowing', 'S', 3, 8), acc('leg_curl', 'I', 3, 12), acc('triceps', 'I', 2, 10)]],
          ['Jour B', [lourde('couche', 'c', 4, 4), lourde('charniere', 'd', 3, 3), reprise('s', 'mix', 3, 6), acc('tirage_vertical', 'S', 3, 7)]]],
      3: [['Jour A', [lourde('squat', 's', 4, 4), reprise('c', 'mix', 4, 6), acc('rowing', 'S', 3, 8), acc('elev_lat', 'I', 2, 15)]],
          ['Jour B', [lourde('couche', 'c', 4, 4), reprise('s', 'mix', 4, 6), ROUMAIN(3), acc('tirage_vertical', 'S', 3, 7)]],
          ['Jour C', [lourde('charniere', 'd', 3, 3), SERREE, acc('arriere', 'I', 2, 15), acc('triceps', 'I', 2, 10)]]],
      4: F_QUATRE,
      5: F_QUATRE.concat([HAUT_DU_CORPS_FORCE]),
      6: F_QUATRE.concat([HAUT_DU_CORPS_FORCE, BAS_DU_CORPS_FORCE])
    },
    les_deux: {
      2: [['Jour A', [lourde('squat', 's', 3, 4), acc('tirage_vertical', 'S', 3, 9), acc('militaire', 'S', 3, 9), acc('leg_curl', 'I', 3, 12)]],
          ['Jour B', [lourde('couche', 'c', 3, 4), lourde('charniere', 'd', 3, 4), acc('rowing', 'S', 3, 10), socle('ecarte', 'I', 3, 12, 0), acc('curl', 'I', 3, 12)]]],
      3: [['Jour A', [lourde('squat', 's', 3, 4), reprise('c', 'hypertrophie', 3, 9), acc('tirage_vertical', 'S', 3, 9), socle('rowing_banc', 'S', 3, 10, 2), socle('elev_lat', 'I', 2, 15, 3)]],
          ['Jour B', [lourde('couche', 'c', 3, 4), reprise('s', 'hypertrophie', 3, 9), ROUMAIN(3), acc('rowing', 'S', 3, 10), socle('incline', 'S', 2, 10, 0)]],
          ['Jour C', [lourde('charniere', 'd', 3, 4), acc('militaire', 'S', 3, 9), socle('ecarte', 'S', 2, 12, 0, 1), socle('rowing_banc', 'S', 3, 10, 0, 1), socle('curl', 'I', 2, 12, 3),
            acc('abdos', 'T', 3, 15)]]],
      4: D_QUATRE,
      5: D_CINQ,
      6: D_CINQ.concat([BAS_DU_CORPS])
    }
  };
  // 24/12/2026 (B11-1, B11-2) — LA TABLE DU DÉBUTANT DE FORCE À 2 SÉANCES, écrite telle qu'elle se joue (elle ne passe pas par `pourDebutant` ; sa zone vient de `avecLaZoneDuDebutant`) : les mêmes barres dans le même
  // ordre d'une séance à l'autre (squat, couché), au lieu du squat en premier un jour et en dernier l'autre, à mêmes reps. Le soulevé vient après elles, en UNE série de 5
  // (Starting Strength, StrongLifts) ; à 3 séances il ouvre la sienne, en 3 × 5.
  function barreDuDebutant(motif, id, n) { return pl(motif, 'P', { id: id, n: n, reps: 5, lourd: true }); }
  function barreReprise(lie) { return pl(null, 'P', { lie: lie, n: 3, reps: 5, lourd: true }); }
  var FAMILLES_DEBUTANT = {
    force: {
      2: [['Jour A', [barreDuDebutant('squat', 's', 3), barreDuDebutant('couche', 'c', 3), acc('rowing', 'S', 3, 8), acc('leg_curl', 'I', 3, 12), acc('triceps', 'I', 2, 10)]],
          ['Jour B', [barreReprise('s'), barreReprise('c'), barreDuDebutant('charniere', 'd', 1), acc('tirage_vertical', 'S', 3, 7)]]]
    }
  };
  // 24/12/2026 (B11-4) — LE TEMPS EN PLUS, EN FORCE : une séance déclarée plus longue que la table reçoit un ou deux exercices d'assistance, dans l'ordre où les coachs de
  // force les ajoutent (haut du dos, triceps, jambes, tronc ; Wendler, Stronger by Science, Baker : accord large sur le dos, faible sur la suite). Les barres ne bougent
  // jamais, et rien ne promet un max plus haut : aucun essai lu ne le montre. Deux au plus par séance [K]. Posés par `THCibles.servirLAssistance`.
  var ASSISTANCE = {
    force: { parSeance: 2, places: [acc('rowing', 'S', 3, 8), acc('triceps', 'I', 3, 10), acc('leg_curl', 'I', 3, 12), acc('quad_iso', 'I', 3, 12), acc('abdos', 'T', 3, 10)] }
  };
  // Ce que ce programme peut recevoir : aucune place pour le débutant (sa table ne grandit pas) ; `null` : un but sans assistance, ou sans barre.
  function assistanceDe(catalogue, entree) {
    var p = entree || {};
    if (!possede(ASSISTANCE, p.objectif) || !familleApplicable(catalogue, p)) return null;
    return racine.THProfil.estDebutant(p) ? { parSeance: 0, places: [] } : ASSISTANCE[p.objectif];
  }
  // Les variantes qui n'ont pas de motif de remplacement dans `MOTIFS` (pour ne pas changer le programme déduit) : la prise serrée,
  // puis Larsen, puis la barre elle-même (la dernière passe de `choisirBrut` la reprend, MOTEUR §9.29).
  var VARIANTES = { couche_serre: ['developpe_couche_prise_serree', 'developpe_couche_larsen', 'developpe_couche_barre'] };
  // 266 (décision d'Aurélien du 07/11/2026) — LA VARIANTE À PAUSE en objectif Force : la place `reprise` (la deuxième exposition de la
  // semaine, « la même barre, une autre zone ») du squat et du couché prend sa version à pause, si elle est faisable, non écartée, pas
  // pour un débutant. Le lourd ne change jamais. Une routine existante n'est jamais touchée.
  var PAUSE = { squat_barre: 'squat_avec_pause_barre', developpe_couche_barre: 'developpe_couche_avec_pause' };
  function estUnePause(slug) { return Object.keys(PAUSE).some(function (k) { return PAUSE[k] === slug; }); }
  function barreDeLaPause(slug) { return Object.keys(PAUSE).filter(function (k) { return PAUSE[k] === slug; })[0] || null; }

  // 190 (décision d'Aurélien du 30/10/2026) — LES EXERCICES QUI DEMANDENT UNE BARRE (de traction, fixe, en hauteur) : une seule
  // définition, celle du profil (`THProfil.demandeUneBarreDeTraction`, lue sur le slug et l'équipement de la fiche du catalogue
  // — il n'y a pas de colonne qui le dise). Elle remplace la liste à la main (`tractions`, `rowing_inverse`) qui laissait passer
  // le relevé de genoux suspendu à la maison (le défaut G-maison-suspendu du bêta-test) et toutes les variantes de tractions.
  function demandeUneBarreFixe(slug, fiche) { return racine.THProfil.demandeUneBarreDeTraction(slug, fiche); }

  // Débutant : la règle du profil (`THProfil.estDebutant`, « Moins d'un an ») — une définition, lue ici (124, audit du
  // 16/10/2026, 01 #14) ; absente ou inconnue : pas débutant.

  // Les deux élastiques passent avant tout au poids du corps (décidé le 08/10/2026, question 3).
  var ELASTIQUES = ['rowing_elastique', 'tirage_vertical_elastique'];

  // ── Les reps visées, par objectif et rôle (principal, secondaire, isolation) ──
  // Sans objectif (ou un objectif que cette table ne connaît pas), celles de « Muscle ».
  // Elles vivent dans la fiche de spécialité (`Modele.SPECIALITES`, `programme.reps`) ; `REPS` n'en est que la VUE exportée.
  function specialite(objectif) { return racine.THModele.specialiteDe(objectif); }
  var REPS = { force: racine.THModele.SPECIALITES.force.programme.reps, les_deux: racine.THModele.SPECIALITES.les_deux.programme.reps,
    muscle: racine.THModele.SPECIALITES.muscle.programme.reps, forme: racine.THModele.SPECIALITES.forme.programme.reps };

  // 26/11/2026 — le principal de Muscle (et « sans réponse ») : 8, plus 7 (QUESTIONNAIRE-COACH-V2 §5 bis, delta 26/11).
  // Une charnière ne dépasse JAMAIS 8 reps : la fatigue défait la technique.
  var CHARNIERE_MAX = 8;

  var ROLES = 'PSIT';

  // La zone d'un exercice sans muscle connu n'est pas rattachée au hasard : elle tombe dans une zone À PART, visible
  // (la règle du radar, semaine.js `ZONE_INCONNUE`).
  var ZONE_INCONNUE = { cle: 'hors-zone', libelle: 'Hors zone' };

  // ── Petits outils ──────────────────────────────────────────────────────────
  function possede(o, cle) { return Object.prototype.hasOwnProperty.call(o || {}, cle); }
  function contient(liste, x) { return (liste || []).indexOf(x) >= 0; }
  function liste(x) { return Object.prototype.toString.call(x) === '[object Array]' ? x : []; }

  function bornerJours(jours) {
    if (jours === null || jours === undefined || jours === '') return JOURS_DEFAUT;
    var n = Math.floor(Number(jours));
    if (!isFinite(n)) return JOURS_DEFAUT;
    return Math.max(JOURS_MIN, Math.min(JOURS_MAX, n));
  }

  // Un tri STABLE (Array.prototype.sort ne l'a pas garanti partout) : à clés égales, l'ordre d'entrée reste.
  function trier(elements, comparer) {
    return elements.map(function (e, i) { return { e: e, i: i }; })
      .sort(function (x, y) { return comparer(x.e, y.e) || x.i - y.i; })
      .map(function (x) { return x.e; });
  }

  function seriesDe(role, objectif) {
    if (role === 'P') return specialite(objectif).programme.seriesPrincipal;
    return role === 'T' ? 2 : 3;
  }

  // ── Ce que le matériel permet ───────────────────────────────────────────────
  // LA TABLE EST CELLE DE 60-1 (`Profil.equipementsDe`) : lue ici, jamais recopiée. `null` : tout le matériel (Salle
  // complète, ou « pas renseigné »).
  // 190 — `barreTraction` : la réponse de Ma salle (`true`, `false`, ou inconnue). « Non » : ni tractions ni exercice suspendu,
  // PARTOUT et même fait avant (une déclaration passe avant l'historique) ; « Oui » : permis même à la maison ; inconnue : la
  // maison minimale n'en a pas, comme avant.
  // La barre de traction manque : la personne l'a dit, ou « Maison, minimum » sans réponse. Lue par `faisable` et par la phrase de la calisthénie.
  function barreDeTractionAbsente(materiel, barreTraction) { return barreTraction === false || (barreTraction !== true && materiel === 'maison_minimal'); }
  function faisable(catalogue, materiel, faits, barreTraction) {
    var autorises = racine.THProfil.equipementsDe(materiel);
    var sansBarre = barreTraction === false;
    var maisonSansBarre = barreDeTractionAbsente(materiel, barreTraction);
    return function (slug) {
      if (!possede(catalogue, slug)) return false;          // absent du catalogue de la personne : la place l'ignore
      var suspendu = demandeUneBarreFixe(slug, catalogue[slug]);
      if (sansBarre && suspendu) return false;
      if (possede(faits, slug)) return true;                // un exercice déjà fait n'est jamais rétrogradé (60-1)
      if (maisonSansBarre && suspendu) return false;
      return autorises === null || contient(autorises, catalogue[slug].equipement);
    };
  }

  // 16/12/2026 — L'ÉCHELLE DU DÉBUTANT (machines, puis haltères, puis barre) : UN rang par matériel, lu par `choisir`. Les machines et les poulies d'abord, le poids du
  // corps, les haltères et le disque ensuite, la Smith, puis la barre. Les clés sont celles de la base (`Profil.EQUIPEMENTS`, toutes : `v2-materiel-connu`).
  var ECHELLE_BARRE = 3;
  var ECHELLE_DU_MATERIEL = { machine: 0, poulie: 0, aucun: 1, elastique: 1, haltere: 1, kettlebell: 1, disque: 1, machine_smith: 2, barre: ECHELLE_BARRE };
  function rangDeLEchelle(equipement) { return possede(ECHELLE_DU_MATERIEL, equipement) ? ECHELLE_DU_MATERIEL[equipement] : 1; }
  // UNE lecture de l'échelle (le gabarit ET la construction par cibles) : null hors débutant, hors Muscle/Forme/sans objectif.
  function echelleDuDebutant(catalogue, p) {
    if (!racine.THProfil.estDebutant(p) || p.famille === false || specialite(p.objectif).programme.gabarit === 'familles') return null;
    return function (x) { return catalogue[x] ? rangDeLEchelle(catalogue[x].equipement) : 1; };
  }

  // ── Une place : l'exercice choisi, ou rien (la place saute) ──────────────────
  // Le motif ; sinon son voisin ; sinon un exercice déjà pris (plutôt qu'un muscle sans travail). Tri : ce qui a été fait ces
  // 4 dernières semaines, puis l'HISTORIQUE (le plus fait d'abord), puis l'élastique d'abord au poids du corps, puis l'ordre du motif.
  //
  // `session` : les exercices DÉJÀ DANS cette séance (60-6, S2/S6). Le repli « un exercice déjà pris » les exclut : le
  // même exercice deux fois dans une séance n'a pas de sens, la place saute plutôt. `qui` (`Profil.quiPourLeCoach`) : on cherche d'abord dans la liste de CETTE personne
  // (`Modele.listePourElle` : ce que le coach ne met pas d'office laisse sa place à ses relais, un exercice déjà fait passe toujours), puis, si rien, dans la liste entière.
  // `depart` (`departDeLaPersonne`) : au poids du corps, le coach choisit l'exercice comme toujours, puis la VERSION que cette personne tient sans doute dès la première séance. Sans lui, rien ne change.
  function choisir(motif, ok, ecartes, pris, faits, materiel, qui, session, allonge, equipementDe, recents, echelle, tirage, depart) {
    var dans = function (refus) { return choisirDansLaListe(motif, ok, refus, pris, faits, materiel, qui, session, allonge, equipementDe, recents, echelle, tirage, depart); };
    var s = dans(ecartes);
    if (!s || !depart) return s;
    var v = depart.version(s, motif, ok, ecartes, session);
    if (v === s || !possede(pris, v)) return v;
    // La version est déjà prise un autre jour : l'exercice suivant du coach d'abord, comme pour tout exercice déjà pris.
    var autre = dans(liste(ecartes).concat(s));
    var w = autre && !possede(pris, autre) ? depart.version(autre, motif, ok, ecartes, session) : null;
    return w && !possede(pris, w) ? w : v;
  }

  // ── LA VERSION DE DÉPART AU POIDS DU CORPS (validée par Aurélien le 26/12/2026, specs/deltas/2026-12-26-table-de-depart-au-poids-du-corps.md) ────────────────
  // Seulement quand le coach met LUI-MÊME l'exercice dans un programme neuf ; ensuite les reps décident. Dans l'ordre : la marche la plus haute déjà faite de ce geste ; sinon le
  // nombre de pompes dit ; sinon moins d'un an ou plus (convention). L'âge ne choisit pas : `Modele.pasDOffice` écarte, le relais prend la place.
  var VERSIONS_DE_DEPART = {
    pousser: { bas: ['pompes_inclinees', 'pompes_genoux'], moyen: ['pompes', 'pompes_declinees'], haut: ['pompes_declinees', 'pompes'] },   // [place des pompes, place de l'incliné]
    epaules: { bas: ['developpe_epaules_elastique'], moyen: ['pompes_pike', 'developpe_epaules_elastique'], haut: ['pompes_pike', 'developpe_epaules_elastique'] },
    jambes: { bas: ['squat_poids_du_corps'], moyen: ['split_squat_bulgare_poids_du_corps', 'squat_poids_du_corps'] }
  };
  var GESTE_DE_DEPART = { pompes: 'pousser', pompes_declinees: 'pousser', pompes_inclinees: 'pousser', pompes_genoux: 'pousser', pompes_pike: 'epaules', squat_poids_du_corps: 'jambes' };
  var GROS_MOUVEMENT_DE_JAMBES = ['squat', 'jambes_tronc'];   // ailleurs (presse, leg extension), le squat sans charge reste un squat
  var POMPES_MOYEN = 8, POMPES_HAUT = 30;
  function niveauDePousser(pompes, debutant) {
    if (typeof pompes !== 'number') return debutant ? 'bas' : 'moyen';
    return pompes < POMPES_MOYEN ? 'bas' : pompes < POMPES_HAUT ? 'moyen' : 'haut';
  }
  function gesteDeDepart(slug, motif) {
    var g = possede(GESTE_DE_DEPART, slug) ? GESTE_DE_DEPART[slug] : null;
    return g === 'jambes' && !contient(GROS_MOUVEMENT_DE_JAMBES, motif) ? null : g;
  }
  // Toutes les versions qu'une place peut porter : `motifDe` reconnaît ainsi l'exercice que la table a mis.
  function versionsDuMotif(motif) {
    var sortie = [];
    liste(MOTIFS[motif]).forEach(function (s) {
      var g = gesteDeDepart(s, motif), v = g ? VERSIONS_DE_DEPART[g] : {};
      Object.keys(v).forEach(function (n) { sortie = sortie.concat(v[n]); });
    });
    return sortie;
  }
  // `{ candidats(libres), version(slug, motif, ok, ecartes, session) }` pour cette personne. `candidats` : en salle, un élastique laisse sa place à une charge du même mouvement, parmi ce qui
  // reste possible (une charge écartée ne chasse pas l'élastique). Une marche n'est acquise que TENUE (`marches_tenues`), comme en calisthénie : un essai raté ne décide pas du départ.
  function departDeLaPersonne(catalogue, p) {
    var cat = catalogue || {}, Mo = racine.THModele, Pr = racine.THProfil, faits = p.faits || {}, qui = Pr.quiPourLeCoach(p), debutant = Pr.estDebutant(p);
    var d = Pr.departCalisthenieValide(p.depart_calisthenie), salle = Pr.enSalle(p.materiel), tenues = p.marches_tenues || faits;
    var fait = function (s) { return faitsDe(faits, s) > 0; };
    return {
      candidats: function (slugs) {
        if (!salle) return slugs;
        var charge = function (s) { return Mo.freresDe(cat, s).some(function (x) { return contient(slugs, x) && contient(Mo.MATERIEL_QUI_CHARGE, cat[x].equipement); }); };
        return slugs.filter(function (s) { return !possede(cat, s) || cat[s].equipement !== 'elastique' || fait(s) || !charge(s); });
      },
      version: function (slug, motif, ok, ecartes, session) {
        var geste = gesteDeDepart(slug, motif);
        if (geste === null || fait(slug)) return slug;
        var libre = function (s) { return ok(s) && !contient(ecartes, s) && !possede(session, s); }, echelle = Mo.echelleDe(cat[slug]);
        var faites = Object.keys(tenues).filter(function (s) { return faitsDe(tenues, s) > 0 && possede(cat, s) && echelle !== null && Mo.echelleDe(cat[s]) === echelle; });
        if (faites.length) return faites.filter(libre).sort(function (a, b) { return Mo.rangDeLEchelle(cat[b]) - Mo.rangDeLEchelle(cat[a]) || (a < b ? -1 : 1); })[0] || slug;
        var versions = VERSIONS_DE_DEPART[geste][geste === 'jambes' ? (debutant ? 'bas' : 'moyen') : niveauDePousser(d ? d.pompes : null, debutant)];
        if (motif === 'incline') versions = versions.slice().reverse();
        return Mo.listePourElle(versions, qui, function () { return false; }).filter(libre)[0] || slug;
      }
    };
  }

  function choisirDansLaListe(motif, ok, ecartes, pris, faits, materiel, qui, session, allonge, equipementDe, recents, echelle, tirage, depart) {
    // La personne a dit combien de tractions elle fait : sa liste décide, avant l'échelle du matériel et le dernier recours du débutant.
    if (tirage && contient(TIRAGES_VERTICAUX, motif)) return choisirBrut(motif, ok, ecartes, pris, faits, materiel, session, allonge, equipementDe, recents, null, tirage, null, depart);
    var pourElle = function (slugs) { return racine.THModele.listePourElle(slugs, qui, function (s) { return possede(faits, s) && Number(faits[s]) > 0; }); };
    // 16/12/2026 (décision d'Aurélien, maquette « départ du débutant » v6) — `echelle` : le départ d'un débutant va des machines aux haltères, la barre après ;
    // une première passe SANS barre (un exercice déjà fait n'est jamais écarté, 60-1), la barre seulement si rien d'autre ne convient.
    if (typeof echelle === 'function') {
      var sansBarre = choisirBrut(motif, function (s) { return ok(s) && (echelle(s) < ECHELLE_BARRE || possede(faits, s)); }, ecartes, pris, faits, materiel, session, allonge, equipementDe, recents, echelle, tirage, pourElle, depart);
      if (sansBarre) return sansBarre;
    }
    return choisirBrut(motif, ok, ecartes, pris, faits, materiel, session, allonge, equipementDe, recents, null, tirage, pourElle, depart) ||
      choisirBrut(motif, ok, ecartes, pris, faits, materiel, session, allonge, equipementDe, recents, null, tirage, null, depart);
  }

  // `tirage` : la liste de tirage vertical de CETTE personne (`tirageDeLaPersonne`), ou `null` : celle de la table.
  function candidatsDe(motif, tirage) {
    if (tirage && contient(TIRAGES_VERTICAUX, motif)) return tirage;
    return liste(possede(MOTIFS, motif) ? MOTIFS[motif] : VARIANTES[motif]);
  }

  // ── COMBIEN DE TRACTIONS (23/12/2026, « Oui, on demande », specs/deltas/2026-12-23-combien-de-tractions.md) ────────────────────────
  // La réponse (`profiles.depart_calisthenie.tractions`, la même que celle de la calisthénie) choisit le tirage vertical, pour tous les buts :
  //   · assez de tractions pour en faire une avec la réserve du coach : les tractions d'abord ;
  //   · pas encore : le tirage à la poulie, puis (à la séance suivante) les tractions assistées, jamais des tractions seules ;
  //     qui a mis les tractions en priorité commence par les assistées ; à la maison, l'élastique, sinon les négatives ;
  //   · 65 ans et plus, pas encore : la poulie et la machine d'abord.
  // Sans réponse : `null`, la liste de la table. L'historique passe toujours devant (le tri de `choisirBrut`).
  var TIRAGES_VERTICAUX = ['tirage_vertical', 'forme_tirage_vertical'];
  function tiragesAides() { return racine.THModele.RELAIS.traction_negative; }   // la même aide partout
  // « Pas encore » se périme : dès que ses séances montrent des tractions sans aide, l'historique parle seul (« zéro traction » dit en janvier ne tient plus en juin).
  function tractionsDites(catalogue, p) {
    var d = racine.THProfil.departCalisthenieValide(p && p.depart_calisthenie), n = d ? d.tractions : null;
    return n !== null && !tientUneTraction(n) && faitDesTractions(catalogue, p.marches_faites || p.faits) ? null : n;
  }
  // Une traction faite avec la réserve d'une série lourde (`PRUDENCE.reserve`) : le nombre d'affilée doit la dépasser.
  function tientUneTraction(n) { return n > racine.THMoteur.PRUDENCE.reserve.zones.lourd; }
  function tirageDeLaPersonne(catalogue, p) {
    var n = tractionsDites(catalogue, p);
    if (n === null) return null;
    var table = MOTIFS.tirage_vertical.filter(function (s) { return s !== 'tractions'; });
    if (p.aideSeule === true) return [aideDesTractions(catalogue, p)].concat(table);   // le temps manque pour la paire
    if (tientUneTraction(n)) return ['tractions'].concat(table);
    var ordre = p.plus65 === true ? table.concat(tiragesAides())
      : contient(p.priorites, 'tractions') ? tiragesAides().concat(table)
      : table.slice(0, 1).concat(tiragesAides(), table.slice(1));
    return ordre.concat('traction_negative');
  }
  // A-t-elle déjà fait des tractions sans aide (la marche « tractions » de l'échelle, ou au-dessus) ? `faits` : `faits.historiqueDesExercices`.
  function faitDesTractions(catalogue, faits) {
    var M = racine.THModele, cat = catalogue || {}, seuil = M.rangDeLEchelle(cat.tractions);
    return seuil !== null && Object.keys(faits || {}).some(function (s) { return M.echelleDe(cat[s]) === M.echelleDe(cat.tractions) && M.rangDeLEchelle(cat[s]) >= seuil; });
  }
  // La phrase de l'aperçu : ce que la réponse a changé dans CE programme ; `null` quand elle n'y a rien mis.
  function phraseDesTractions(catalogue, entree, routines) {
    var n = tractionsDites(catalogue, entree);
    if (n === null || specialite((entree || {}).objectif).programme.gabarit === 'calisthenie') return null;
    var dedans = function (slugs) {
      return liste(routines).some(function (rt) { return liste(rt.exercices).some(function (l) { return contient(slugs, l.exercise_slug); }); });
    };
    var fait = 'Tu fais ' + (n === 0 ? 'zéro traction' : n + (n > 1 ? ' tractions' : ' traction')) + ' d’affilée';
    if (tientUneTraction(n) && (dedans(['tractions']) || !dedans(tiragesAides()))) return dedans(['tractions']) ? fait + ' : je les mets dans ton programme.' : null;
    if (dedans(tiragesAides())) return fait + ' : je pars de tractions avec une aide, que tu baisses peu à peu.';
    if (dedans(['traction_negative'])) return fait + ' : je pars de négatives, tu descends en 3 à 5 secondes depuis le haut.';
    return dedans(MOTIFS.tirage_vertical) ? fait + ' : je pars d’un tirage vertical, dont la charge se règle.' : null;
  }

  function choisirBrut(motif, ok, ecartes, pris, faits, materiel, session, allonge, equipementDe, recents, echelle, tirage, pourElle, depart) {
    function candidats(src, sansPris) {
      var libres = src.filter(function (s) { return !contient(ecartes, s) && ok(s) && !possede(session, s); });
      return (depart ? depart.candidats(libres) : libres).filter(function (s) { return !(sansPris && possede(pris, s)); });
    }
    var listeDe = function (m) { var l = candidatsDe(m, tirage); return pourElle ? pourElle(l) : l; };
    // Un exercice hors de tout motif (une ligne déduite habillée, 66D : `motif` nul) n'a pas de candidat : la place disparaît.
    var src = listeDe(motif);
    var cand = candidats(src, true);
    if (!cand.length && possede(VOISIN, motif)) {
      src = listeDe(VOISIN[motif]);
      cand = candidats(src, true);
    }
    if (!cand.length) {
      src = listeDe(motif);
      cand = candidats(src, false);
    }
    // 197 : le tirage de Forme alterne ; sans tirage vertical au catalogue, la séance verticale reprend l'horizontal (et inversement)
    // plutôt que de perdre sa place. Les autres motifs gardent leur comportement (pas de reprise par le voisin).
    if (!cand.length && /^forme_tirage/.test(motif) && possede(VOISIN, motif)) {
      src = listeDe(VOISIN[motif]);
      cand = candidats(src, false);
    }
    if (!cand.length) return null;
    var corps = materiel === 'poids_du_corps';   // l'élastique d'abord, sauf quand la personne a dit combien de tractions elle fait : sa liste (`tirage`) est déjà dans l'ordre
    // 196 — le muscle ÉTIRÉ (`accent_allonge`) ne DÉPARTAGE que des candidats ÉQUIVALENTS : il ne passe jamais devant une BARRE en tête
    // de liste (le mouvement principal, de compétition ou de la famille : `squat_barre`), et jamais devant une meilleure préférence (zone
    // douce, pratique). Le split squat bulgare, à l'haltère, passait devant `squat_barre` sur le vrai catalogue (sans compte, rien d'autre
    // ne départageait). `allonge` absent : rien ne change.
    function cle(s) {
      // Q47 (02/12/2026) : l'ANCIENNETÉ classe, elle n'exclut pas (60-1 : un exercice déjà fait n'est jamais rétrogradé) — ce qui a été
      // fait ces 4 dernières semaines passe avant le reste de l'historique (`recents` : `faits.recentsDesExercices`) ; sans lui, rien ne change.
      return [recents && !possede(recents, s) ? 1 : 0, -(possede(faits, s) ? Number(faits[s]) || 0 : 0), typeof echelle === 'function' ? echelle(s) : 0, corps && src !== tirage && contient(ELASTIQUES, s) ? 0 : 1, src.indexOf(s)];
    }
    function comparer(x, y) {
      var kx = cle(x), ky = cle(y);
      for (var i = 0; i < kx.length; i++) if (kx[i] !== ky[i]) return kx[i] < ky[i] ? -1 : 1;
      return 0;
    }
    var tries = trier(cand, comparer);
    var tete = tries[0];
    if (typeof allonge === 'function' && !allonge(tete) && typeof equipementDe === 'function' && equipementDe(tete) !== 'barre') {
      var kt = cle(tete);
      for (var j = 1; j < tries.length; j++) {
        var kj = cle(tries[j]);
        if (kj[0] === kt[0] && kj[1] === kt[1] && kj[2] === kt[2] && kj[3] === kt[3] && allonge(tries[j])) return tries[j];
      }
    }
    return tete;
  }

  // ── Une ligne : séries et reps de la place ──────────────────────────────────
  function zoneDe(muscle) { return racine.THSemaine.zoneDuMuscle(muscle); }

  // CE QU'UNE PLACE DOIT À LA CHARNIÈRE — une définition, lue par `ligne()` (le gabarit) et par `habiller` (le programme
  // déduit, 66D) : la charnière est bornée. Des reps inconnues (une ligne déduite sans habitude) restent inconnues.
  function repsDeObjectif(objectif) { return specialite(objectif).programme.reps; }
  function repsDeLaPlace(reps, motif, slug) {
    if (typeof reps !== 'number') return reps;
    if (racine.THModele.estUneNegative(slug)) reps = Math.min(reps, racine.THModele.REPS_D_UNE_NEGATIVE.haut);
    if (motif === 'charniere') reps = Math.min(reps, CHARNIERE_MAX);
    return reps;
  }

  // 31/12/2026 — le maximum que la personne a dit pour CE mouvement (jamais pour une autre version), et ses reps ; `null` : rien de dit.
  function maximumDit(slug, p) {
    var champ = racine.THModele.chiffreDuDepart(slug), d = racine.THProfil.departCalisthenieValide(p.depart_calisthenie), max = champ && d ? d[champ] : null;
    return max > 0 ? max : null;
  }
  function repsDuMaximumDit(slug, p) { var max = maximumDit(slug, p); return max === null ? null : racine.THMoteur.repsDepuisLeMax(max, p.objectif); }
  // Aux autres buts, un plafond : jamais plus que ce que son maximum permet (3 tractions dites, 9 demandées). Un mouvement déjà fait ne lit plus le questionnaire (specs/deltas/2026-12-31-tractions-dites-tous-buts.md).
  function sousLeMaximumDit(reps, slug, p) {
    var n = typeof reps === 'number' && !(faitsDe(p.faits || {}, slug) > 0) ? repsDuMaximumDit(slug, p) : null;
    return n === null ? reps : Math.min(reps, n);
  }

  // Peu de tractions d'affilée : deux séries pour garder le geste, puis les mêmes avec une aide, dans la même séance (la règle des petits maximums, `CORPS_SERIES_DURES`, dès le premier jour).
  // L'aide de cette personne, ou `null` : pas concernée, tractions déjà faites, ou aucune aide possible.
  function aideDesTractions(catalogue, p) {
    if (faitsDe(p.faits || {}, 'tractions') > 0 || !racine.THMoteur.petitMaxDuBut(maximumDit('tractions', p), p.objectif)) return null;
    var ok = faisable(catalogue, p.materiel, p.faits || {}, p.barre_traction), qui = racine.THProfil.quiPourLeCoach(p);
    return tiragesAides().concat('traction_negative').filter(function (x) {
      return possede(catalogue, x) && ok(x) && !contient(p.ecartes, x) && !racine.THModele.pasDOffice(x, qui, catalogue[x], faitsDe(p.faits || {}, x) > 0);
    })[0] || null;
  }
  // `l` : la ligne des tractions, raccourcie ici ; rend la ligne de l'aide, ou `null`.
  function aideDerriere(catalogue, l, p, dejaLa) {
    var aide = l.exercise_slug === 'tractions' ? aideDesTractions(catalogue, p) : null;
    if (aide === null || contient(dejaLa, aide)) return null;
    l.series = Math.min(l.series, racine.THMoteur.CORPS_SERIES_DURES);
    return Object.assign(ligne(catalogue, aide, l.motif, l.role, p), { series: AIDE_SERIES, aideDe: 'tractions' });
  }
  // La paire est UNE place : le temps qui manque ne laisse pas les tractions seules, et ne coupe pas les deux d'un coup. La construction (`construireAvecFaits`) lit cette rupture, et refait la semaine
  // avec l'aide seule (`aideSeule`).
  function paireRompue(catalogue, p, routines) {
    if (!tientUneTraction(tractionsDites(catalogue, p)) || contient(p.ecartes, 'tractions')) return false;   // les tractions n'étaient pas son tirage
    var paires = 0;
    return aideDesTractions(catalogue, p) !== null && (liste(routines).some(function (rt) {
      var suivie = liste(rt.exercices).some(function (l) { return l.aideDe === 'tractions'; }), la = liste(rt.exercices).some(function (l) { return l.exercise_slug === 'tractions'; });
      if (la && suivie) paires++;
      return la && !suivie;
    }) || paires === 0);
  }
  var AIDE_SERIES = 2;   // comme en calisthénie

  // Une ligne : séries et reps du rôle. Les tractions en priorité ajoutent une série ici ; une barre ou une ZONE (les pectoraux, les bras…) se sert
  // APRÈS, sur la semaine entière (`THCibles.servirLesPriorites`, 23/12/2026) : posée place par place, elle se perdait dans 43 programmes sur 100.
  function ligne(catalogue, slug, motif, role, p, spec) {
    var objectif = p.objectif;
    var priorites = liste(p.priorites);
    var r = repsDeObjectif(objectif);
    var fiche = catalogue[slug];
    var barre = fiche.equipement === 'barre';
    // Lourd seulement à la barre : un principal hors barre prend les reps d'un secondaire.
    var reps = (role === 'P' ? (barre ? r[0] : r[1]) : role === 'S' ? r[1] : r[2]) +
      (contient(PETITS, motif) && (role === 'I' || role === 'T') ? 3 : 0);
    var n = seriesDe(role, objectif);
    var prioEx = contient(priorites, slug) || (contient(priorites, 'tractions') && contient(tiragesAides(), slug)) || (barreDeLaPause(slug) !== null && contient(priorites, barreDeLaPause(slug)));   // 266 : la pause suit la priorité de sa barre
    // 26/12/2026 — une BARRE en priorité se sert aussi sur la semaine entière (`THCibles.servirLesPriorites`) : ici, elle passe devant et ne se coupe pas.
    var enPlus = prioEx && !contient(priorites, barreDeLaPause(slug) || (contient(racine.THModele.BARRES, slug) ? slug : null)) ? 1 : 0;
    n += enPlus;
    if (spec) return ligneDeFamille(fiche, slug, motif, role, spec, prioEx, enPlus, p);
    reps = sousLeMaximumDit(repsDeLaPlace(reps, motif, slug), slug, p);
    return { exercise_slug: slug, motif: motif, role: role, series: n, reps: reps,
             prioritaire: prioEx, barre_fixe: demandeUneBarreFixe(slug, fiche) };
  }

  // 193-2 — une place de FAMILLE : séries, reps et zone viennent de la table. Les tractions en priorité ajoutent UNE série.
  function ligneDeFamille(fiche, slug, motif, role, spec, prioEx, enPlus, p) {
    var n = spec.n + enPlus, reps = spec.reps, zone = spec.zone || null;
    reps = sousLeMaximumDit(repsDeLaPlace(reps, motif, slug), slug, p);
    var l = { exercise_slug: slug, motif: motif, role: role, series: n, reps: reps, prioritaire: prioEx,
              barre_fixe: demandeUneBarreFixe(slug, fiche), spec: spec };
    if (zone) l.zone = zone;
    // 197 — une place TENUE (gainage, équilibre) : une durée, pas de reps.
    if (spec.duree && fiche.mesure === 'temps') { l.reps = null; l.duree_s = spec.duree; }
    if (spec.lourd) l.lourd = true;
    if (spec.paire) l.paire = spec.paire;
    if (spec.id || spec.lie) l.lien = spec.id || spec.lie;
    return l;
  }


  // « Au max » disparaît (20/11/2026, MOTEUR §9.30, I251) : le générateur n'écrit plus aucune marque « Au max » (`marquerAuMax` est retiré).

  // ── 193-2 — QUELLE FAMILLE ? ───────────────────────────────────────────────────────────────────────────────────────
  // Force et Les deux, avec une barre à disposition (le squat ET le couché à la barre sont faisables : matériel, catalogue ; un
  // exercice « Je n'en veux pas » ne l'enlève pas, il se remplace) : `FAMILLES[objectif][jours]`. Sinon `null` : le gabarit d'avant,
  // inchangé (Muscle, Forme, sans objectif, maison sans barre). Moins d'un an : la même semaine, mais 3 × 5 (en Lourd pour la Force, voir `pourDebutant`), sans reculs
  // et sans prise serrée (l'apprentissage du geste ; convention de l’app : l’ACSM 2026 ne trouve pas d’effet constant de la périodisation).
  function gabaritDeForce(catalogue, p, ok, debutant) {
    if (p.famille === false || specialite(p.objectif).programme.gabarit !== 'familles') return null;     // `famille: false` : le gabarit d'avant (les cas de 60-6 le rejouent)
    if (!ok('squat_barre') || !ok('developpe_couche_barre')) return null;
    var jours = joursDeForce(p, debutant);
    if (debutant && jours >= DEBUTANT_JOURS_ACCESSOIRES) return debutantEnAccessoires(p.objectif, jours);
    var base = FAMILLES[p.objectif][jours];
    if (!debutant) return base;
    var table = (FAMILLES_DEBUTANT[p.objectif] || {})[jours];
    return table ? avecLaZoneDuDebutant(table, p.objectif) : pourDebutant(base, p.objectif);
  }
  // 14/12/2026, décision d'Aurélien (65 ans et plus, Force et Les deux) : la semaine est bornée, jamais le travail lourd. Moins d'un an : 3 séances
  // (3 × 5 sur les barres, ce que fait déjà `pourDebutant`) ; plus d'expérience : 4 séances au plus, la grosse série gardée. Le plafond de 4 est une
  // CONVENTION [K] (aucune source ne compare des 65 ans et plus entraînés) ; les 2-3 séances par semaine du novice viennent de la revue de 2025 [S].
  // `plus65 === true` seulement : une date de naissance inconnue ne change rien (rien n'est deviné).
  var PLUS65_JOURS_DEBUTANT = 3, PLUS65_JOURS_ENTRAINE = 4;
  function joursDeForce(p, debutant) {
    var jours = bornerJours(p.jours);
    if (p.plus65 !== true) return jours;
    return Math.min(jours, debutant ? PLUS65_JOURS_DEBUTANT : PLUS65_JOURS_ENTRAINE);
  }
  // La phrase du coach (un fait) quand la semaine demandée est plus longue que celle construite à 65 ans et plus ; `null` sinon.
  function phraseDuPlus65(catalogue, entree) {
    var p = entree || {};
    if (p.plus65 !== true || !familleApplicable(catalogue, p)) return null;
    var debutant = racine.THProfil.estDebutant(p);
    if (bornerJours(p.jours) <= joursDeForce(p, debutant)) return null;
    return debutant
      ? 'Pour débuter, ' + PLUS65_JOURS_DEBUTANT + ' séances par semaine suffisent, avec au moins un jour de repos entre deux : ta semaine en compte ' + PLUS65_JOURS_DEBUTANT + '.'
      : 'Ta semaine compte ' + PLUS65_JOURS_ENTRAINE + ' séances au plus, pour laisser du repos entre deux séances de la même barre.';
  }
  // T02 Q35 B (décision d'Aurélien du 16/12/2026) — à 65 ans et plus, une longue séance se remplit comme demandé, et le coach dit que moins peut
  // suffire (Borde 2015 : dose modeste). `entree.dureeMin` : la durée déclarée ; le seuil est une convention [K]. Le conseil, jamais un refus.
  var PLUS65_SEANCE_LONGUE_MIN = 75;
  function phraseDesLonguesSeances65(entree) {
    var p = entree || {};
    if (p.plus65 !== true || !(Number(p.dureeMin) >= PLUS65_SEANCE_LONGUE_MIN)) return null;
    return 'Moins de séries suffisent souvent pour progresser : tu peux choisir une durée plus courte.';
  }
  // 14/12/2026, décision d'Aurélien du 12/12 (15 h 11) : un débutant qui choisit 5 ou 6 jours garde TROIS séances complètes (les lifts en
  // 3 × 5, la semaine à 3 jours) ; les jours en plus sont des séances d'accessoires LÉGERS (2 séries), jamais plus de séries de lifts. Convention de
  // coachs [C] : le novice standard fait 3 jours de corps entier, ≥ 1 jour entier entre deux (Rippetoe, SbS) ; aucune source ne donne 5-6 jours à un novice.
  // Les séances lourdes se glissent entre les légères (jours TYPES : lundi, mercredi, vendredi quand la semaine le permet).
  var DEBUTANT_JOURS_ACCESSOIRES = 5;
  var DEBUTANT_SEANCES_COMPLETES = 3;   // les séances lourdes du débutant qui choisit 5 ou 6 jours : les jours en plus sont des accessoires légers
  // « 2 à 3 séances » : la plage CONSEILLÉE au débutant, lue sur la fiche de reco (`Modele.SEANCES_DEBUTANT`), jamais recopiée dans une phrase.
  function plageDuDebutant() { return racine.THModele.plageDeSeances(racine.THModele.SEANCES_DEBUTANT.cles); }
  var LEGERES = [
    ['Accessoires haut', [acc('incline', 'S', 2, 10), acc('rowing', 'S', 2, 10), acc('elev_lat', 'I', 2, 15), acc('curl', 'I', 2, 12)]],
    ['Accessoires bas', [acc('presse', 'S', 2, 10), acc('leg_curl', 'I', 2, 12), acc('mollets', 'I', 2, 15)]],
    ['Accessoires tronc', [acc('abdos', 'T', 2, 10), acc('arriere', 'I', 2, 15), acc('triceps', 'I', 2, 12)]]
  ];
  function debutantEnAccessoires(objectif, jours) {
    var lourdes = pourDebutant(FAMILLES[objectif][3], objectif), legeres = LEGERES.slice(0, jours - DEBUTANT_SEANCES_COMPLETES);
    // 5 jours : lourde, légère, lourde, lourde, légère · 6 jours : lourde, légère, lourde, légère, lourde, légère.
    var ordre = jours === 5 ? [lourdes[0], legeres[0], lourdes[1], lourdes[2], legeres[1]]
                            : [lourdes[0], legeres[0], lourdes[1], legeres[1], lourdes[2], legeres[2]];
    return ordre;
  }
  // La phrase du coach (un fait, jamais une alerte) quand le débutant a demandé 5 ou 6 jours ; `null` sinon.
  function phraseDuDebutantAccessoires(catalogue, entree) {
    var p = entree || {};
    if (p.plus65 === true || !racine.THProfil.estDebutant(p) || bornerJours(p.jours) < DEBUTANT_JOURS_ACCESSOIRES || !familleApplicable(catalogue, p)) return null;
    return 'Pour débuter, ' + DEBUTANT_SEANCES_COMPLETES + ' séances complètes suffisent : ce sont elles qui te font progresser. Les autres jours sont des accessoires légers, 2 séries par exercice.';
  }
  // 16/12/2026 (décision d'Aurélien) : un débutant qui choisit 4 séances ou plus entend le conseil, jamais un refus : « 2 à 3 séances » ;
  // le travail est réparti sur des séances plus courtes. `null` pour Force, Forme, calisthénie (leurs phrases à eux) et sous 4 séances.
  function phraseDuDebutantSeances(catalogue, entree) {
    var p = entree || {};
    if (!racine.THProfil.estDebutant(p) || bornerJours(p.jours) < 4) return null;
    // 19/12/2026 (audit des branchements, Q3) : Force et Les deux à 4 jours gardent QUATRE séances complètes (le choix est gardé, pas d'accessoires
    // avant 5 jours) ; le coach le DIT, la même recommandation, sans promettre des séances « plus courtes ». À 65 ans et plus la semaine est bornée
    // (`phraseDuPlus65`) ; 5 et 6 jours ont leur phrase (`phraseDuDebutantAccessoires`).
    if (specialite(p.objectif).programme.gabarit === 'familles')
      return p.plus65 !== true && bornerJours(p.jours) === 4 && familleApplicable(catalogue, p)
        ? 'Pour débuter, ' + plageDuDebutant() + ' séances par semaine sont recommandées. Tu en as choisi ' + bornerJours(p.jours) + ' : je garde ' + bornerJours(p.jours) + ' séances complètes. Ton choix est gardé.' : null;
    if (!echelleDuDebutant(catalogue, p) || specialite(p.objectif).programme.gabarit !== 'standard') return null;
    return 'Pour débuter, ' + plageDuDebutant() + ' séances par semaine sont recommandées. Tu en as choisi ' + bornerJours(p.jours) + ' : je répartis le même travail sur des séances plus courtes. Ton choix est gardé.';
  }
  // 24/12/2026 (T02 Q23 B, décision d'Aurélien du 16/12) — quand la fiche du but fait monter le débutant d'un cran par séance (`debutantParSeance`), ses barres en
  // séries de 5 (`pourDebutant`, ou sa table `FAMILLES_DEBUTANT`) portent la zone Lourd, comme toute place à zone (MOTEUR §9.29) : sans elle, la zone se déduisait des reps faites et une séance à 8 reps faisait
  // quitter les séries de 5. Les autres buts gardent la zone lue sur les reps. Aucun nom de but ici.
  function avecLaZoneDuDebutant(gabarit, objectif) {
    if (specialite(objectif).debutantParSeance !== true) return gabarit;
    return gabarit.map(function (rt) {
      return [rt[0], rt[1].map(function (pl) {
        var sp = pl[2];
        return sp && (sp.id || sp.lie) ? [pl[0], pl[1], Object.assign({}, sp, { zone: racine.THMoteur.zoneDe(sp.reps).cle })] : pl;   // une barre de la famille (liée)
      })];
    });
  }
  function pourDebutant(gabarit, objectif) {
    return avecLaZoneDuDebutant(gabarit.map(function (rt) {
      var places = [];
      rt[1].forEach(function (pl) {
        var sp = pl[2];
        if (sp && sp.debutant === 0) return;                       // une place du socle réservée à plus d'un an de pratique
        if (sp && sp.debutant > 0) { places.push([pl[0], pl[1], { n: sp.debutant, reps: sp.reps }]); return; }
        if (!sp || !sp.zone) { places.push(pl); return; }
        if (sp.variante) return;                                   // pas de prise serrée
        var barre = !!(sp.id || sp.lie);                           // une barre de la famille (liée), pas le roumain
        var o = {}; Object.keys(sp).forEach(function (k) { o[k] = sp[k]; });
        delete o.zone;
        if (barre) { o.n = 3; o.reps = 5; }
        places.push([pl[0], pl[1], o]);
      });
      return [rt[0], places];
    }), objectif);
  }
  // Pour les tests et le chemin du profil : la famille s'applique-t-elle à cette entrée ?
  function familleApplicable(catalogue, entree) {
    var p = entree || {};
    var ok = faisable(catalogue, p.materiel, p.faits || {}, p.barre_traction);
    return gabaritDeForce(catalogue, p, ok, racine.THProfil.estDebutant(p)) !== null;
  }

  // ── 199 (MOTEUR §9.37) — HYBRIDE : LES JAMBES LOURDES, LOIN DU CARDIO RÉGULIER ───────────────────────────────────────────────────────
  // Le coach lit les jours de cardio réguliers de la personne dans ses séances (`faits.joursDeCardioReguliers` : rien n'est demandé). Le générateur
  // place le jour de jambes lourdes (un squat ou un soulevé en zone Lourd ou Mix) À DEUX JOURS AU MOINS d'un jour de cardio régulier — ni la
  // veille, ni le lendemain, ni le jour même. Convention de coachs (plans Hyrox, Tactical Barbell), dite comme telle ; la science (Schumann 2022)
  // ne l'exige pas : elle dit seulement que l'explosivité baisse un peu, surtout si les deux sont dans la même séance.
  // Le programme ne connaît pas les jours de la semaine : sauf `entree.joursSeances` (lundi = 0), ses séances tombent sur les jours TYPES ci-dessous
  // (convention : réparties dans la semaine). Impossible de les écarter toutes : l'ordre reste, et le générateur le dit.
  var NOMS_DES_JOURS = racine.THModele.JOURS_DEPUIS_LUNDI;       // lundi = 0 (le formateur, une seule liste)
  var JOURS_TYPES = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
  var HYBRIDE_ECART_MIN = 2;
  var HYBRIDE_SCIENCE = 'En moyenne, courir ne fait perdre ni force maximale ni muscle (43 études, Schumann 2022). Chez les plus entraînés, la force des jambes peut monter un peu moins vite, surtout si les deux sont dans la même séance ; l\u2019explosivité baisse un peu.';
  var HYBRIDE_CONVENTION = 'Éviter les jambes lourdes la veille et le lendemain d\u2019un cardio dur est une convention de coachs (plans Hyrox, Tactical Barbell), pas une règle prouvée.';

  function joursDeCardio(x) {
    var vus = {}, sortie = [];
    liste(x).forEach(function (j) { var n = Number(j); if (n % 1 === 0 && n >= 0 && n <= 6 && !possede(vus, n)) { vus[n] = true; sortie.push(n); } });
    return sortie;
  }
  function ecartDeJours(a, b) { var d = Math.abs(a - b); return Math.min(d, 7 - d); }
  // Une séance de jambes lourdes : un squat ou un soulevé (la place, `motif`) en zone Lourd ou Mix.
  function aDesJambesLourdes(rt) {
    return liste(rt && rt.exercices).some(function (l) { return racine.THMoteur.estZoneForce(l.zone) && contient(['squat', 'charniere'], l.motif); });
  }
  // Les jours DÉCLARÉS de la personne (`joursSeances`, n jours distincts), triés ; `null` sinon.
  function joursDeclares(n, e) {
    var vises = liste(e && e.joursSeances).map(Number).filter(function (j) { return j % 1 === 0 && j >= 0 && j <= 6; });
    return vises.length === n && new Set(vises).size === n ? vises.slice().sort(function (a, b) { return a - b; }) : null;
  }
  function joursDuProgramme(n, e) {
    var declares = joursDeclares(n, e);
    if (declares) return declares;
    return possede(JOURS_TYPES, n) ? JOURS_TYPES[n] : null;
  }
  function permutations(n) {
    var sortie = [];
    (function rec(pref, reste) {
      if (!reste.length) { sortie.push(pref); return; }
      reste.forEach(function (r, i) { rec(pref.concat([r]), reste.slice(0, i).concat(reste.slice(i + 1))); });
    })([], Array.apply(null, Array(n)).map(function (_, i) { return i; }));
    return sortie;
  }
  // Rend les routines dans l'ordre de la semaine (les jours TYPES ou `joursSeances`), chacune de jambes lourdes portant `hybride` :
  // `{ jour, jourAvant, deplace, impossible }`. Sans jour de cardio régulier, sans jambes lourdes ou au-delà de 6 séances : rien ne change.
  function placerLesJambesLourdes(routines, entree) {
    var rts = liste(routines), cardio = joursDeCardio((entree || {}).cardioJours);
    var jours = rts.length >= 1 && rts.length <= 6 ? joursDuProgramme(rts.length, entree) : null;
    if (!cardio.length || !jours) return rts;
    var lourdes = rts.map(aDesJambesLourdes);
    if (!lourdes.some(Boolean)) return rts;
    function proche(jour) { return cardio.some(function (c) { return ecartDeJours(jour, c) < HYBRIDE_ECART_MIN; }); }
    function fautes(perm) {
      var n = 0;
      perm.forEach(function (r, k) { if (lourdes[r] && proche(jours[k])) n++; });
      return n;
    }
    // La meilleure semaine : le moins de jours de jambes lourdes trop près du cardio, puis le moins de séances déplacées (la première en cas d'égalité).
    var meilleure = null, f0 = 99, d0 = 99;
    permutations(rts.length).forEach(function (perm) {
      var f = fautes(perm), d = perm.filter(function (r, k) { return r !== k; }).length;
      if (f < f0 || (f === f0 && d < d0)) { meilleure = perm; f0 = f; d0 = d; }
    });
    return meilleure.map(function (r, k) {
      var rt = Object.assign({}, rts[r]);
      if (lourdes[r]) rt.hybride = { jour: jours[k], jourAvant: jours[r], deplace: r !== k, impossible: proche(jours[k]) };
      return rt;
    });
  }
  // Ce que le coach DIT de la place des jambes lourdes (l'aperçu du programme) : `[]` quand rien ne change et que rien n'est impossible.
  // `entree.cardioSemaines` : `{ jour: nombre de semaines sur 4 }` (le fait de `faits.joursDeCardioReguliers`).
  function phrasesHybrides(routines, entree) {
    var e = entree || {}, cardio = joursDeCardio(e.cardioJours);
    var lourdes = liste(routines).filter(function (rt) { return rt && rt.hybride; });
    if (!cardio.length || !lourdes.length) return [];
    var deplacees = lourdes.filter(function (rt) { return rt.hybride.deplace; });
    var restent = lourdes.filter(function (rt) { return rt.hybride.impossible; });
    var sem = e.cardioSemaines || {};
    var qui = racine.THModele.enumerer(cardio.map(function (j) { return NOMS_DES_JOURS[j] + (sem[j] > 0 ? ' (' + sem[j] + ' des 4 dernières semaines)' : ''); }));
    var mots = e.cardioMots || { faire: 'du cardio', ton: 'ton cardio', dur: 'd\u2019un cardio dur' };   // le sport dit par la personne (`THAutreSport`), sinon ce que ses séances montrent
    var phrases = [];
    // Q46 (02/12/2026) : sans jour déclaré, le programme part de jours TYPES que rien n'écrit sur les routines — « passe au jeudi »
    // promettrait un jour calculé sur des jours qui ne sont pas les siens. Le coach le DIT comme un conseil ; avec des jours déclarés, la phrase reste.
    var conseil = !joursDeclares(liste(routines).length, e);
    deplacees.forEach(function (rt) {
      if (conseil) {
        phrases.push('Tu fais ' + mots.faire + ' le ' + qui + '. Mets plutôt tes jambes lourdes (' + rt.nom + ') le ' + NOMS_DES_JOURS[rt.hybride.jour] +
          ' que le ' + NOMS_DES_JOURS[rt.hybride.jourAvant] + ' : la veille ou le lendemain ' + mots.dur + ', tes jambes sont moins fraîches.');
        return;
      }
      phrases.push('Tu fais ' + mots.faire + ' le ' + qui + '. Ton jour de jambes lourdes (' + rt.nom + ') passe au ' + NOMS_DES_JOURS[rt.hybride.jour] +
        ', pas au ' + NOMS_DES_JOURS[rt.hybride.jourAvant] + ' : la veille ou le lendemain ' + mots.dur + ', tes jambes sont moins fraîches.');
    });
    if (restent.length) {
      phrases.push((deplacees.length ? '' : 'Tu fais ' + mots.faire + ' le ' + qui + '. ') + 'Je n\u2019ai pas pu écarter de ' + mots.ton + ' ' +
        racine.THModele.enumerer(restent.map(function (rt) { return rt.nom; })) + ' : ' + (restent.length > 1 ? 'elles restent' : 'elle reste') + ' à moins de deux jours.');
    }
    return phrases.concat([HYBRIDE_SCIENCE, HYBRIDE_CONVENTION]);
  }

  // ── Le programme ────────────────────────────────────────────────────────────
  // `entree` : { jours, objectif, phase, materiel, anciennete, priorites, ecartes, faits }. Rend des routines
  // { nom, exercices: [{ exercise_slug, motif, role, series, reps, prioritaire, barre_fixe }] }.
  // 23/12/2026 — « DES EXERCICES EN PLUS ? » : les exercices que la personne a choisis (`entree.isolations`, des clés de `Modele.ISOLATIONS_EN_PLUS`)
  // prennent chacun UNE place d'isolation, dans la séance la plus COURTE qui n'a pas déjà cette famille (la même idée que `Equilibres.ajoutPropose` :
  // jamais une séance qui porte déjà le mouvement). Le gabarit n'est jamais modifié sur place (les gabarits sont des constantes partagées).
  function avecIsolations(gabarit, isolations) {
    var table = racine.THModele.ISOLATIONS_EN_PLUS;
    var copie = gabarit.map(function (rt) { return [rt[0], rt[1].slice()].concat(rt.slice(2)); });
    liste(isolations).forEach(function (cle) {
      var d = table.filter(function (x) { return x.cle === cle; })[0];
      if (!d) return;
      var candidates = copie.filter(function (rt) { return !rt[1].some(function (pl) { return pl[0] === d.famille; }); });
      if (!candidates.length) return;
      var courte = candidates.slice().sort(function (a, b) { return a[1].length - b[1].length; })[0];
      courte[1].push([d.famille, 'I']);
    });
    return copie;
  }

  function generer(catalogue, entree) {
    var p = entree || {};
    if (specialite(p.objectif).programme.gabarit === 'calisthenie') return genererCalisthenie(catalogue, p);   // 195-3 : son propre gabarit, sans barre chargée
    var faits = p.faits || {};
    var ecartes = liste(p.ecartes);
    var ok = faisable(catalogue, p.materiel, faits, p.barre_traction);
    var debutant = racine.THProfil.estDebutant(p), qui = racine.THProfil.quiPourLeCoach(p), depart = departDeLaPersonne(catalogue, p);
    var gabarit = gabaritDuFormat(p) || gabaritDeForme(p, ok, debutant) || gabaritDeForce(catalogue, p, ok, debutant) || GABARITS[bornerJours(p.jours)];
    if (echelleDuDebutant(catalogue, p) && gabarit === GABARITS[bornerJours(p.jours)]) gabarit = gabaritDuDebutant(p.jours, p.priorites);
    if (liste(p.isolations).length) gabarit = avecIsolations(gabarit, p.isolations);   // 23/12/2026 : « Des exercices en plus ? »
    // 16/12/2026 — le débutant (Muscle, Forme, sans objectif) part des machines ; Force et « Force et muscle » nomment la barre : leur gabarit ne change pas.
    var echelle = echelleDuDebutant(catalogue, p);
    // 193-2 — les places liées (la même barre, deux zones) : `id` → clé de la place ; une liée prend l'exercice de sa principale.
    var ids = {};
    gabarit.forEach(function (rt, r) {
      rt[1].forEach(function (pl2, j) { if (pl2[2] && pl2[2].id) ids[pl2[2].id] = r + '-' + j; });
    });
    // Les principaux de la semaine d'abord (ils prennent la barre), puis les secondaires, puis le reste ; un exercice
    // n'est pris qu'une fois dans la semaine tant qu'il y a le choix.
    var places = [];
    gabarit.forEach(function (rt, r) {
      rt[1].forEach(function (pl, j) { places.push({ r: r, j: j, motif: pl[0], role: pl[1] }); });
    });
    places = trier(places, function (x, y) {
      return ROLES.indexOf(x.role) - ROLES.indexOf(y.role) || x.r - y.r || x.j - y.j;
    });
    var pris = {}, choix = {}, tronc = {};
    places.forEach(function (pl) {
      var liee = gabarit[pl.r][1][pl.j][2];
      if (liee && liee.lie) {                      // 193-2 : la même barre, une autre zone — jamais un second choix
        var cle = ids[liee.lie];
        if (cle && choix[cle]) {
          choix[pl.r + '-' + pl.j] = choix[cle];
          // 266 — la deuxième exposition d'une barre en Force prend sa version à pause (jamais pour un débutant, jamais si elle est écartée
          // ou hors de la salle) ; sinon la barre.
          if (specialite(p.objectif).programme.pause && !debutant && possede(PAUSE, choix[cle]) && ok(PAUSE[choix[cle]]) && !contient(ecartes, PAUSE[choix[cle]])) {
            choix[pl.r + '-' + pl.j] = PAUSE[choix[cle]];
          }
        }
        return;
      }
      // Les exercices déjà choisis DANS cette séance (les places plus prioritaires) : jamais deux fois le même, ni deux fois le même MOUVEMENT (I311) : leurs frères comptent.
      var session = {};
      gabarit[pl.r][1].forEach(function (autre, jj) {
        var deja = choix[pl.r + '-' + jj];
        if (!deja) return;
        session[deja] = true;
        racine.THModele.freresDe(catalogue, deja).forEach(function (f) { session[f] = true; });
      });
      var allonge = function (x) { return racine.THModele.estAccentAllonge(catalogue[x]); };
      var equipementDe = function (x) { return catalogue[x] ? catalogue[x].equipement : null; };
      // 28/11/2026 — une place LOURDE (la marque d'une barre) prend d'abord une barre, même devant l'historique ; une machine seulement
      // s'il n'en reste aucune (sinon le Hack squat de l'historique prenait la grosse place du jour A).
      var specLourde = gabarit[pl.r][1][pl.j][2];
      // 17/12/2026 (Q19) : une place du tronc commun du débutant reprend l'exercice déjà choisi pour sa clé, s'il est faisable et pas déjà dans la séance.
      // Q19 dit « la même machine » : un mouvement sans matériel ne fige pas l'autre place, qui garde ses candidats (sinon deux squats sans charge, et plus de fessiers).
      // Sauf une place à identité (`id`, posé par `revient`) : la séance entière refait l'autre, pompes et planche comprises.
      var cleTronc = gabarit[pl.r][1][pl.j][3] || null;   // 4e élément d'une place : la clé du tronc commun
      var repris = cleTronc && tronc[cleTronc] && ((specLourde && specLourde.id) || equipementDe(tronc[cleTronc]) !== 'aucun') && ok(tronc[cleTronc]) && !contient(ecartes, tronc[cleTronc]) && !session[tronc[cleTronc]] ? tronc[cleTronc] : null;
      var s = repris ? repris : specLourde && specLourde.lourd && !echelle
        ? choisir(pl.motif, function (x) { return ok(x) && familleDeBarre(x, catalogue) !== null; }, ecartes, pris, faits, p.materiel, qui, session, allonge, equipementDe, p.recents, null, null, depart) : null;
      if (!s) s = choisir(pl.motif, ok, ecartes, pris, faits, p.materiel, qui, session, allonge, equipementDe, p.recents, echelle, tirageDeLaPersonne(catalogue, p), depart);
      if (s) { choix[pl.r + '-' + pl.j] = s; pris[s] = true; if (cleTronc && !tronc[cleTronc]) tronc[cleTronc] = s; }
    });
    var gardees = {};     // 225 — les barres déjà gardées lourdes cette semaine (une grosse série par barre)
    var routines = placerLesJambesLourdes(gabarit.map(function (rt, r) {
      var ex = [];
      rt[1].forEach(function (pl, j) {
        var s = choix[r + '-' + j];
        if (!s) return;
        var motif = pl[0], spec = pl[2];
        if (spec && spec.lie) {                       // le motif de la principale
          var kp = ids[spec.lie].split('-');
          motif = gabarit[Number(kp[0])][1][Number(kp[1])][0];
        }
        if (!spec) spec = specEntretienForce(catalogue, s, motif, pl[1], p, gardees, debutant);
        var l = ligne(catalogue, s, motif, pl[1], p, spec);
        if (rt[2] && rt[2].pur && !p.joursMeles) l.jourPur = rt[2].aussi;
        // 24/12/2026 — les places du tronc commun qui portent le même exercice sont LIÉES : « Je n'en veux pas » le change partout où il revient.
        var commune = gabarit[r][1][j][3];
        if (commune && !l.lien && tronc[commune] === s) l.lien = 'tronc:' + commune;
        ex.push(l);
        var aide = aideDerriere(catalogue, l, p, gabarit[r][1].map(function (x, jj) { return choix[r + '-' + jj]; }));
        if (aide) ex.push(aide);
      });
      // Stable : l'exercice prioritaire d'abord, puis par rôle.
      ex = trier(ex, function (x, y) {
        return (x.prioritaire ? 0 : 1) - (y.prioritaire ? 0 : 1) || ROLES.indexOf(x.role) - ROLES.indexOf(y.role);
      });
      return { nom: rt[0], exercices: liste(ex) };
    }), p);
    return routines.map(function (rt, k, tout) { return avecEntretien(catalogue, rt, k, tout.length, p, ok, ecartes); });
  }

  // ── 225 (MOTEUR §9.38) — LES OBJECTIFS EN ENTRETIEN, au générateur ────────────────────────────────────────────────────────
  // Un objectif entretenu (`THProfil.objectifsDe`, jamais le principal) n'est ni un bloc ni une famille : 1 à 3 séries dures par semaine,
  // l'intensité gardée (Spiering 2021 : l'intensité est la variable clé, le volume peut chuter fortement). Trois effets, rien d'autre —
  //   · FORCE : des séries lourdes ÉGALES (zone Lourd, n × 4, au plus 3) PAR BARRE et par semaine (squat, couché, soulevé), sur la PREMIÈRE place de
  //     chaque barre (18/12/2026 : plus de grosse série ni de reculs posés d'office, ils se proposent). Sans barre à disposition, rien ;
  //     débutant (« moins d'un an ») : rien (le geste d'abord) ; Force et Les deux en principal ont déjà leur famille.
  //   · CALISTHÉNIE : UNE figure de son échelle (195), en tête de la première séance.
  //   · FORME : UNE séance de cardio facile en fin de la dernière séance de la semaine (l'OMS compte le cardio ; le bloc de mobilité
  //     de 194 se propose déjà de lui-même pour les zones raides déclarées).
  // `muscle` en entretien n'ajoute rien : le volume du principal le couvre. Pur : une table et des choix, aucun calcul de charge.
  var ENTRETIEN_BARRES = ['squat', 'couche', 'charniere'];
  var ENTRETIEN_REPS = 4;      // « 1 à 3 séries dures » (Spiering 2021) : le plafond de séries est `Profil.ENTRETIEN_SERIES_MAX`
  // 26/12/2026 — UN SEUL CHOIX D'APPAREIL, pour l'entretien et pour le but Forme : le vélo (le geste le plus simple), puis le rameur. Convention.
  var APPAREILS_DE_CARDIO = [{ slug: 'velo_machine', nom: 'vélo' }, { slug: 'rameur', nom: 'rameur' }];
  var ENTRETIEN_CARDIO_S = 15 * 60;
  function ligneDeCardio(catalogue, motif, secondes, ok, ecartes) {
    var a = APPAREILS_DE_CARDIO.filter(function (x) { return ok(x.slug) && !contient(ecartes, x.slug); })[0];
    return a ? Object.assign(ligneCalisthenie(catalogue, a.slug, motif, 'T', 1, null), { duree_s: secondes, appareil: a.nom }) : null;
  }
  // Le cardio facultatif (la fiche du but : `programme.cardio`), ou `null` : pas dans ce but, personne à qui le proposer (`entree.cardio`, dit par l'app), pas d'appareil.
  // Où il tient : `Construction.placesDuCardio`.
  function cardioDuProgramme(catalogue, entree) {
    var p = entree || {}, dose = specialite(p.objectif).programme.cardio;
    if (!dose || p.cardio !== true) return null;
    var l = ligneDeCardio(catalogue, 'cardio', dose.minutes * 60, faisable(catalogue, p.materiel, p.faits || {}, p.barre_traction), liste(p.ecartes));
    return l && Object.assign(l, { facultatif: true });
  }
  // Dans une séance déjà là, rien ne marque ce cardio : c'est l'appareil et la durée que le coach pose pour ce but. Trente minutes de rameur mises par la personne sont à elle.
  function estLeCardioDuCoach(objectif, slug, secondes) {
    var dose = specialite(objectif).programme.cardio;
    return !!dose && secondes === dose.minutes * 60 && APPAREILS_DE_CARDIO.some(function (a) { return a.slug === slug; });
  }
  function specEntretienForce(catalogue, slug, motif, role, p, gardees, debutant) {
    if (!specialite(p.objectif).programme.entretienForce || debutant) return null;
    if (!contient(racine.THProfil.objectifsDe(p), 'force') || !contient(ENTRETIEN_BARRES, motif) || possede(gardees, motif)) return null;
    var fiche = catalogue[slug];
    if (!fiche || fiche.equipement !== 'barre' || familleDeBarre(slug, catalogue) === null) return null;
    var n = Math.min(seriesDe(role, p.objectif), racine.THProfil.ENTRETIEN_SERIES_MAX);
    if (n < 1) return null;
    gardees[motif] = true;
    return { zone: 'lourd', n: n, reps: ENTRETIEN_REPS, lourd: true, entretien: 'force' };
  }
  function avecEntretien(catalogue, rt, k, total, p, ok, ecartes) {
    var objs = racine.THProfil.objectifsDe(p);
    if (!objs.length || p.famille === false) return rt;
    var ex = liste(rt.exercices).slice();
    if (contient(objs, 'calisthenie') && k === 0 && specialite(p.objectif).programme.gabarit !== 'calisthenie') {
      var figure = figureDeLaPersonne(catalogue, p, ecartes, ok);
      if (figure && !ex.some(function (l) { return l.exercise_slug === figure.slug; })) {
        var lf = ligneCalisthenie(catalogue, figure.slug, 'cal_figure', 'T', 2, null);
        lf.duree_s = dureeDeLaFigure(figure, p.faits || {});
        lf.entretien = 'calisthenie';
        ex.unshift(lf);
      }
    }
    if (contient(objs, 'forme') && k === total - 1 && specialite(p.objectif).programme.gabarit !== 'corps_entier') {
      var lc = ligneDeCardio(catalogue, 'entretien_cardio', ENTRETIEN_CARDIO_S, ok, ecartes);
      if (lc && !ex.some(function (l) { return l.exercise_slug === lc.exercise_slug; })) ex.push(Object.assign(lc, { entretien: 'forme' }));
    }
    return Object.assign({}, rt, { exercices: ex });
  }

  // ── « Je n'en veux pas » ──────────────────────────────────────────────────────
  // SEULE la place touchée change (regénérer tout ferait cascader les choix, mesuré le 08/10/2026). Le suivant du
  // même motif (sinon le voisin, sinon un déjà pris), en évitant ce qui est déjà dans CETTE séance ; les séries
  // restent celles de la place (la personne a pu les changer) ; l'exercice rejoint les écartés. Rien au catalogue : la
  // place disparaît. Rend { routines, ecartes } ; rien n'est modifié en place.
  // 193-2 — LES PLACES LIÉES (la même barre, deux zones) se remplacent ENSEMBLE : toutes les lignes qui portent le même `lien` et le
  // même exercice que la ligne touchée (dans toutes les séances), la ligne touchée comprise. Une ligne sans lien : elle seule.
  function lieesDe(routines, r, k) {
    var rt = liste(routines);
    var vieux = rt[r] && liste(rt[r].exercices)[k];
    if (!vieux) return [];
    var sortie = [[r, k]];
    if (!vieux.lien) return sortie;
    rt.forEach(function (s, i) {
      liste(s.exercices).forEach(function (x, j) {
        if ((i === r && j === k) || x.lien !== vieux.lien) return;
        // 266 — depuis une ligne SANS pause, sa version à pause (même lien) est aussi liée : remplacer la barre emporte sa pause. Depuis la
        // ligne à pause : elle seule.
        if (x.exercise_slug === vieux.exercise_slug || (possede(PAUSE, vieux.exercise_slug) && x.exercise_slug === PAUSE[vieux.exercise_slug])) sortie.push([i, j]);
      });
    });
    return sortie;
  }

  // La ligne neuve d'une place : celle de la FAMILLE (sa table : zone, reps) quand la place en a une, sinon l'ancienne façon.
  // Les séries retouchées de la place restent.
  function ligneNeuve(catalogue, slug, motif, vieux, p) {
    var neuve = ligne(catalogue, slug, motif, vieux.role, p, vieux.spec);
    neuve.series = racine.THModele.seriesDeLaLigne(vieux);   // le nouvel exercice prend toutes les séries de la place, en séries égales
    if (/^tronc:/.test(vieux.lien || '')) neuve.lien = vieux.lien;   // un deuxième « Je n'en veux pas » change encore toutes les places
    if (vieux.raccourcie) neuve.raccourcie = true;
    if (vieux.groupe_superset !== undefined) neuve.groupe_superset = vieux.groupe_superset;
    return neuve;
  }
  // 23/12/2026 (GEN-5) — changer un exercice garde son SUPERSET tant que la paire tient : ni barre lourde, ni muscle principal en commun. Sinon (ou si la place
  // disparaît), les deux redeviennent des séries classiques. Rend le slug du partenaire quand la paire est défaite, `null` sinon.
  function sansPaireInterdite(catalogue, exercices) { accorderLesSupersets(catalogue, exercices); return exercices; }
  function accorderLesSupersets(catalogue, exercices) {
    var groupes = {}, defaite = null;
    exercices.forEach(function (l) {
      var g = l.groupe_superset;
      if (g !== null && g !== undefined) (groupes[g] = groupes[g] || []).push(l);
    });
    Object.keys(groupes).forEach(function (g) {
      var membres = groupes[g], vus = {};
      var tient = membres.length > 1 && membres.every(function (l) {
        if (estBarreLourde(l.exercise_slug, catalogue) || (!l.superset_habituel && chargeLeBasDuDos(l.exercise_slug, catalogue))) return false;
        return liste((ficheDu(catalogue, l.exercise_slug) || {}).muscles_primaires).every(function (m) { if (vus[m]) return false; vus[m] = true; return true; });
      });
      if (tient) return;
      membres.forEach(function (l) { l.groupe_superset = null; delete l.superset_habituel; });
      defaite = membres[membres.length - 1].exercise_slug;
    });
    return defaite;
  }

  function neVeuxPas(catalogue, routines, entree, r, k) {
    var p = entree || {};
    var nouveau = liste(routines).map(function (rt) {
      return { nom: rt.nom, exercices: liste(rt.exercices).map(function (x) {
        var c = {}; Object.keys(x).forEach(function (cle) { c[cle] = x[cle]; }); return c;
      }) };
    });
    var ecartes = liste(p.ecartes).slice();
    var vieux = nouveau[r] && nouveau[r].exercices[k];
    if (!vieux) return { routines: nouveau, ecartes: ecartes, paireDefaite: null };
    if (!contient(ecartes, vieux.exercise_slug)) ecartes.push(vieux.exercise_slug);
    var faits = p.faits || {};
    // 266 — « Je n'en veux pas » sur une pause : la place reprend la barre (faisable, non écartée), la pause rejoint les écartées ; sinon le
    // chemin ordinaire.
    // 24/12/2026 : si la barre a déjà sa place dans la séance, un autre exercice du même geste (jamais deux fois la même barre).
    var barreDePause = barreDeLaPause(vieux.exercise_slug);
    if (barreDePause !== null && !nouveau[r].exercices.some(function (x) { return x.exercise_slug === barreDePause; }) && faisable(catalogue, p.materiel, faits, p.barre_traction)(barreDePause) && !contient(ecartes, barreDePause)) {
      nouveau[r].exercices[k] = ligneNeuve(catalogue, barreDePause, vieux.motif, vieux, p);
      return { routines: nouveau, ecartes: ecartes, paireDefaite: accorderLesSupersets(catalogue, nouveau[r].exercices) };
    }
    if (barreDePause !== null && !vieux.motif) vieux.motif = motifDe(barreDePause);   // une pause n'est dans aucun motif : celui de sa barre
    var pris = {};
    // 27/12/2026 — un exercice hors de tout motif (la presse horizontale) suit celui d'un frère, sans les autres modèles de sa machine : avant, sa place disparaissait.
    if (!vieux.motif) {
      var Mo = racine.THModele, freres = Mo.freresDe(catalogue, vieux.exercise_slug), porte = freres.filter(function (s) { return motifDe(s) !== null; })[0];
      if (porte) {
        vieux.motif = motifDe(porte);
        freres.forEach(function (s) { if (Mo.memePoste(catalogue, s, vieux.exercise_slug)) pris[s] = true; });
      }
    }
    var liees = lieesDe(nouveau, r, k);
    // Les séances des places liées : l'exercice choisi ne doit être dans AUCUNE d'elles.
    liees.forEach(function (c) { nouveau[c[0]].exercices.forEach(function (x) { pris[x.exercise_slug] = true; }); });
    // `pris` = les exercices de CETTE séance : le repli ne les reprend jamais (60-6, S6) ; le débutant reste débutant.
    // 23/12/2026 (GEN-8) — en calisthénie, une place est la MARCHE d'une échelle : le remplaçant est la marche de la personne sans l'exercice refusé, jamais la suivante
    // de la liste (des tractions complètes à qui n'en fait aucune).
    var marche = marcheDeRemplacement(catalogue, vieux.motif, p, ecartes, pris);
    var s = marche !== null ? marche : choisir(vieux.motif, faisable(catalogue, p.materiel, faits, p.barre_traction), ecartes, pris, faits, p.materiel,
                    racine.THProfil.quiPourLeCoach(p), pris, function (x) { return racine.THModele.estAccentAllonge(catalogue[x]); }, function (x) { return catalogue[x] ? catalogue[x].equipement : null; }, p.recents,
                    echelleDuDebutant(catalogue, p), tirageDeLaPersonne(catalogue, p), departDeLaPersonne(catalogue, p));
    if (s === null) {
      // rien au catalogue : la place disparaît (ses places liées avec elle, de la dernière à la première pour garder les rangs)
      liees.slice().sort(function (a, b) { return b[1] - a[1]; }).forEach(function (c) { nouveau[c[0]].exercices.splice(c[1], 1); });
    } else {
      liees.forEach(function (c) {
        var place = nouveau[c[0]].exercices[c[1]];
        nouveau[c[0]].exercices[c[1]] = ligneNeuve(catalogue, s, place.motif, place, p);
      });
    }
    var paireDefaite = null;
    liees.forEach(function (c) { paireDefaite = accorderLesSupersets(catalogue, nouveau[c[0]].exercices) || paireDefaite; });
    return { routines: nouveau, ecartes: ecartes, paireDefaite: paireDefaite };
  }

  // Le remplaçant d'un exercice refusé dans une routine déjà écrite (`presents` : ses exercices) : le même choix que dans l'aperçu. `null` : rien au catalogue.
  function remplacantDuCoach(catalogue, entree, presents, slug) {
    var k = presents.indexOf(slug), seance = { nom: '', exercices: presents.map(function (s) { return habiller(catalogue, { exercise_slug: s, series: 1, reps: 10 }, entree); }) };
    var apres = k < 0 ? [] : neVeuxPas(catalogue, [seance], entree, 0, k).routines[0].exercices;
    return apres.length === presents.length ? apres[k].exercise_slug : null;
  }

  // Le motif d'un exercice : `prefere` s'il en est un candidat, sinon le premier de la table qui le contient, sinon `null`
  // (un exercice hors de tout motif ne charge aucune zone et n'a pas de reps de tronc ou de petit muscle).
  // Lus sans leur place, ces deux-là ont un motif fixe, AVANT la table : le RKC des routines d'avant, et l'élastique des épaules (candidat aussi
  // de `forme_epaules`, qui ne vaut qu'au but Forme).
  var MOTIF_EN_LECTURE = { gainage_rkc: 'forme_gainage', developpe_epaules_elastique: 'militaire' };
  function motifDe(slug, prefere) {
    if (prefere && possede(MOTIFS, prefere) && (contient(MOTIFS[prefere], slug) || contient(versionsDuMotif(prefere), slug))) return prefere;
    if (contient(TIRAGES_VERTICAUX, prefere) && (slug === 'traction_negative' || contient(tiragesAides(), slug))) return prefere;
    if (possede(MOTIF_EN_LECTURE, slug)) return MOTIF_EN_LECTURE[slug];
    var trouve = null;
    Object.keys(MOTIFS).some(function (m) { if (contient(MOTIFS[m], slug)) { trouve = m; return true; } return false; });
    return trouve;
  }

  // LE RANG D'UN REMPLAÇANT JAMAIS FAIT (23/12/2026, delta « remplacer-ordre-du-coach ») : UNE fonction, lue par « Remplacer », « Je n'en veux
  // pas », « Machine prise » et « Changer un accessoire » (`Seance.exercicesProposes`, après l'historique et le matériel de la personne).
  // Dans l'ordre : le poste libre (`poste` : celui de `slug` est PRIS), la préférence de la fiche du but (Force : la barre), le matériel de la
  // même nature (jamais des anneaux, des sangles ou un élastique devant une charge ; l'inverse pour un but au poids du corps),
  // la liste du coach (`MOTIFS`, celle qui construit les programmes ; l'échelle du débutant d'abord), le même exercice avec un autre
  // matériel, puis le matériel. À égalité, `exercicesProposes` départage.
  function rangDuRemplacant(catalogue, slug, profil, poste) {
    var Mo = racine.THModele, cat = catalogue || {}, p = profil || {}, f = cat[slug];
    if (!f) return null;
    var sansCharge = function (x) { return Mo.MATERIEL_QUI_CHARGE.indexOf(x.equipement) < 0; };
    // La liste du coach : celle qui porte l'exercice, sinon la première qui porte un de ses frères ; au poids du corps en calisthénie, une
    // des échelles (`cal_…`) d'abord.
    var auCorps = specialite(p.objectif).programme.gabarit === 'calisthenie' && sansCharge(f);
    var noms = Object.keys(MOTIFS).sort(function (a, b) { return auCorps ? (a.indexOf('cal_') === 0 ? 0 : 1) - (b.indexOf('cal_') === 0 ? 0 : 1) : 0; });
    var qui = function (slugs) { return noms.filter(function (m) { return MOTIFS[m].some(function (s) { return contient(slugs, s); }); })[0]; };
    var duCoach = MOTIFS[qui([slug]) || qui(Mo.freresDe(cat, slug))] || [];
    var duBut = Mo.rangDuMaterielDeRemplacement(cat, slug, p.objectif), echelle = echelleDuDebutant(cat, p);
    var tete = Mo.teteDuNom(f.nom), groupe = Mo.regroupementDe(cat, slug), pourQui = racine.THProfil.quiPourLeCoach(p);
    var place = function (l, v) { var i = l.indexOf(v); return i < 0 ? l.length : i; };
    // Le même poste : la même barre, la même poulie, le même Smith ; pour une machine, une variante de la MÊME machine (la presse pieds hauts).
    // 26/12/2026 — le catalogue ne dit pas la barre de traction ni les barres parallèles (« aucun ») : le même objet est le même poste.
    var Pr = racine.THProfil, barreFixe = Pr.demandeUneBarreDeTraction(slug, f), paralleles = Pr.demandeDesBarresParalleles(f);
    var postePris = function (s, x) {
      return (barreFixe && Pr.demandeUneBarreDeTraction(s, x)) || (paralleles && Pr.demandeDesBarresParalleles(x)) || x.equipement === f.equipement && (contient(Mo.POSTES_PARTAGES, f.equipement) ||
        (f.equipement === 'machine' && !contient(duCoach, s) && Mo.regroupementDe(cat, s) === groupe));
    };
    return function (s) {
      var x = cat[s] || {}, i = Mo.pasDOffice(s, pourQui, x) ? -1 : duCoach.indexOf(s);   // pas d'office : après la liste du coach, jamais caché
      return [poste && postePris(s, x) ? 1 : 0,
              duBut ? duBut(s) : 0,
              sansCharge(f) ? (auCorps && !sansCharge(x) ? 1 : 0) : (sansCharge(x) ? 1 : 0),
              i < 0 ? 1 : 0, echelle ? echelle(s) : 0, i < 0 ? 0 : i,
              Mo.teteDuNom(x.nom) === tete ? 0 : 1, place(Mo.MATERIEL_QUI_CHARGE, x.equipement)]
        .reduce(function (n, v) { return n * 100 + v; }, 0);
    };
  }

  // ── « Remplacer » dans l'aperçu ──────────────────────────────────────────────────
  // La personne choisit elle-même l'exercice (un frère de la feuille, ou le catalogue) : SEULE la place touchée change,
  // comme pour « Je n'en veux pas » — le motif, le rôle et les séries de la place restent, les reps suivent le nouvel
  // exercice (lourd seulement à la barre). Rien ne s'écarte. Rend les routines ; rien n'est modifié en place.
  function remplacePar(catalogue, routines, entree, r, k, slug) {
    var p = entree || {};
    var nouveau = liste(routines).map(function (rt) {
      return { nom: rt.nom, exercices: liste(rt.exercices).map(function (x) {
        var c = {}; Object.keys(x).forEach(function (cle) { c[cle] = x[cle]; }); return c;
      }) };
    });
    var vieux = nouveau[r] && nouveau[r].exercices[k];
    if (!vieux || !possede(catalogue, slug)) return nouveau;
    // Le MOTIF suit l'exercice choisi (pas la place qu'il prend) : celui de la place si l'exercice en est un candidat, sinon le premier motif qui le contient, sinon aucun.
    var motif = motifDe(slug, vieux.motif);
    lieesDe(nouveau, r, k).forEach(function (c) {
      var place = nouveau[c[0]].exercices[c[1]];
      nouveau[c[0]].exercices[c[1]] = ligneNeuve(catalogue, slug, motif, place, p);
      accorderLesSupersets(catalogue, nouveau[c[0]].exercices);
    });
    return nouveau;
  }

  // ── La ligne « pourquoi » ──────────────────────────────────────────────────────
  // Les séries par zone du radar, chaque exercice compté dans la zone de son PREMIER muscle principal, la plus grosse
  // d'abord, à égalité l'ordre du radar : « Poitrine 10 · Dos 6 · Bras 3 · Épaules 3 séries ».
  function pourquoi(catalogue, routine) {
    var zones = racine.THSemaine.ZONES;
    var g = {}, ordre = {};
    zones.forEach(function (z, i) { ordre[z.cle] = i; });
    ordre[ZONE_INCONNUE.cle] = zones.length;
    var libelles = {};
    zones.forEach(function (z) { libelles[z.cle] = z.libelle; });
    libelles[ZONE_INCONNUE.cle] = ZONE_INCONNUE.libelle;
    liste(routine && routine.exercices).forEach(function (x) {
      var fiche = catalogue[x.exercise_slug];
      if (fiche && !liste(fiche.muscles_primaires).length) return;   // 26/12/2026 — le vélo, l'exercice d'équilibre : sans muscle, rien à compter ici
      var z = fiche ? zoneDe(liste(fiche.muscles_primaires)[0]) : null;
      var cle = z ? z.cle : ZONE_INCONNUE.cle;
      g[cle] = (g[cle] || 0) + racine.THModele.seriesDeLaLigne(x);
    });
    var cles = trier(Object.keys(g), function (x, y) { return (g[y] - g[x]) || (ordre[x] - ordre[y]); });
    if (!cles.length) return '';
    return cles.map(function (cle) { return libelles[cle] + ' ' + g[cle]; }).join(' · ') + ' séries';
  }

  // ── Ce que le coach DIT de l'aperçu (QUESTIONNAIRE §5 bis) ───────────────────────
  // Des phrases, pas des décisions : l'écran les pose telles quelles. `nommer(slug)` donne le nom de l'exercice
  // (celui de l'app, `THModele.nommer`) ; `entree` est celle qui a construit le programme.
  // Les salles ont une barre fixe (R3, 60-5) ; ailleurs — maison équipée, maison minimale, poids du corps — rien ne la
  // garantit. La condition est l'EXERCICE présent (`barre_fixe`), jamais l'étiquette du matériel : celle-ci ne fait que
  // dire où la phrase ne se dit pas. Un matériel NON RENSEIGNÉ (`null`, '' ou absent) vaut la salle complète — c'est
  // ainsi que `faisable` le traite (aucune restriction) — donc pas de phrase (60-6, S5).
  var SALLES = ['salle_complete', 'salle_basique'];

  // 190 — « Oui, j'ai une barre de traction » : rien à vérifier, la phrase ne se dit pas.
  function barreFixeAVerifier(materiel, barreTraction) {
    return barreTraction !== true && typeof materiel === 'string' && materiel !== '' && !contient(SALLES, materiel);
  }

  function uniques(noms) {
    var vus = {}, sortie = [];
    noms.forEach(function (n) { if (!possede(vus, n)) { vus[n] = true; sortie.push(n); } });
    return sortie;
  }

  // Sous un exercice : « demande une barre fixe », « zone Lourd (3-5) ». Une liste (parfois les deux).
  var ALLURE_FACILE = 'à une allure où tu peux parler';   // la dose par la parole, jamais un pouls calculé
  function mentionsDeLigne(l, entree) {
    var e = entree || {}, m = [];
    if (l.facultatif) m.push(racine.THModele.majuscule(ALLURE_FACILE) + '. Facultatif\u00a0: touche pour l\u2019enlever.');
    if (l.barre_fixe && barreFixeAVerifier(e.materiel, e.barre_traction)) m.push('demande une barre fixe');
    // 193-2 — la zone du jour que la routine portera (193-3), avec ses reps : « Lourd (3-5) ». Une place sans zone (Automatique) : rien.
    if (l.zone && racine.THMoteur && racine.THMoteur.libelleZoneDeBloc) {
      var zl = racine.THMoteur.libelleZoneDeBloc(l.zone, true);
      if (zl) m.unshift('zone ' + zl);
    }
    return m;
  }

  // 193-2 — ce que dit l'en-tête d'un programme de FAMILLE (Force, Les deux) : combien de fois chaque barre passe dans la semaine, ce
  // que fait la zone de chaque jour, la semaine allégée, et pourquoi la fréquence. Des faits, pas des ordres. Aucune phrase sans lignes
  // à zone (Muscle, Forme, maison sans barre : rien), et aucune au débutant : ses barres restent en Lourd, sans phase ni décharge prévue.
  var MOTIFS_SQUAT = ['squat'], MOTIFS_COUCHE = ['couche', 'couche_serre'], MOTIFS_SOULEVE = ['charniere'];
  function fois(n) { return n + ' fois'; }
  function phrasesDeFamille(lignes, total) {
    var zonees = lignes.filter(function (l) { return !!l.zone; });
    if (!zonees.length) return [];
    var compte = function (motifs, zone) {
      return zonees.filter(function (l) { return contient(motifs, l.motif) && (!zone || l.zone === zone); }).length;
    };
    var sq = compte(MOTIFS_SQUAT), co = compte(MOTIFS_COUCHE), so = compte(MOTIFS_SOULEVE, 'lourd');
    var parts = [];
    if (sq) parts.push('squat ' + fois(sq));
    if (co) parts.push('couché ' + fois(co));
    if (so) parts.push('soulevé ' + fois(so) + ' lourd');
    var phrases = [];
    if (parts.length) phrases.push('Dans la semaine\u00a0: ' + parts.join(', ') + '.');
    phrases.push('Chaque jour a sa zone\u00a0: la même barre passe de Lourd à Mix ou à Hypertrophie.');
    // 266 — la deuxième exposition du squat et du couché se fait avec une pause (retirable : « Je n'en veux pas » rend la barre).
    var pauseSq = zonees.some(function (l) { return l.exercise_slug === PAUSE.squat_barre; });
    var pauseCo = zonees.some(function (l) { return l.exercise_slug === PAUSE.developpe_couche_barre; });
    if (pauseSq || pauseCo) {
      phrases.push('Ta deuxième séance de ' + (pauseSq && pauseCo ? 'squat et de couché' : pauseSq ? 'squat' : 'couché') +
        ' se fait avec une pause\u00a0: marque un temps d’arrêt en bas. Même mouvement, plus de contrôle au point le plus dur\u00a0; retire-la si tu préfères la barre.');
    }
    if (total <= 2 && sq <= 1 && co <= 1) phrases.push('Avec ' + total + ' séances, chaque barre passe une fois.');
    phrases.push('Une décharge toutes les 5 semaines\u00a0: moins de séries, des barres un peu plus légères.');
    // Q47 : dire vrai — le volume ne dépend pas de l'ancienneté, et le coach l'ajuste ensuite (la série de plus, les cartes d'équilibre).
    phrases.push('Même volume à tous les niveaux\u00a0: le coach l\u2019ajuste ensuite.');
    return phrases;
  }

  // Le haut de l'aperçu : « {N} séances par semaine. » et la barre fixe.
  function phrasesDeLApercu(routines, entree, nommer, total) {
    var e = entree || {}, rts = liste(routines);
    var lignes = [];
    rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { lignes.push(l); }); });
    var barre = '';
    if (barreFixeAVerifier(e.materiel, e.barre_traction)) {
      var fixes = uniques(lignes.filter(function (l) { return l.barre_fixe; }).map(function (l) { return nommer(l.exercise_slug); }));
      if (fixes.length) {
        barre = racine.THModele.enumerer(fixes) + (fixes.length > 1 ? ' demandent' : ' demande') +
          ' une barre fixe. Sans barre : touche-le, puis Remplacer.';
      }
    }
    // `total` : le nombre de séances du programme, quand toutes ne sont pas encore à créer (une reprise après panne).
    // 66D : avec un historique, une seule séance est possible (« 1 séance par semaine. »).
    var n = total === undefined ? rts.length : total;
    return { titre: n + (n > 1 ? ' séances' : ' séance') + ' par semaine.', barreFixe: barre,
             famille: racine.THProfil.estDebutant(e) ? [] : phrasesDeFamille(lignes, n), hybride: phrasesHybrides(rts, e) };
  }

  // 188-2 — LES PRIORITÉS NE SE RACCOURCISSENT JAMAIS : parmi des exercices, ceux qu'une priorité désigne (une des quatre barres et
  // ses variantes à la barre, les tractions et leurs frères, ou un exercice dont un muscle principal est dans la zone prioritaire).
  // Le raccourci (`Moteur.raccourcirRoutine`, « J'ai peu de temps » comme le programme construit) les reçoit en exemptés.
  function exemptsDesPriorites(slugs, priorites, cat) {
    var M = racine.THModele, S = racine.THSemaine;
    return liste(slugs).filter(function (sl) {
      return liste(priorites).some(function (p) {
        if (p === 'tractions') return sl === 'tractions' || sl === 'traction_negative' || contient(M.freresDe(cat, 'tractions'), sl);   // la descente n'a pas de `mouvement` au catalogue
        if (BARRES.some(function (b) { return b[0] === p; })) return familleDeBarre(sl, cat) === p;
        var z = S.ZONES.filter(function (x) { return x.cle === p; })[0];
        return !!z && liste((ficheDu(cat, sl) || {}).muscles_primaires).some(function (m) { return contient(z.muscles, m); });
      });
    });
  }

  // Ce qu'une coupe pour tenir la durée ne prend jamais : les exercices des priorités et, pour le couché, les triceps qui le poussent [coachs].
  function protegesDesPriorites(slugs, priorites, cat) {
    var exemptes = exemptsDesPriorites(slugs, priorites, cat);
    var aides = musclesQuiAident(priorites);
    return !aides.length ? exemptes : exemptes.concat(liste(slugs).filter(function (sl) {
      return !contient(exemptes, sl) && liste((ficheDu(cat, sl) || {}).muscles_primaires).some(function (m) { return contient(aides, m); });
    }));
  }
  // L'exercice d'équilibre des 65 ans et plus : sans muscle, une coupe le prenait pour du cardio de fin et l'enlevait le premier. Il reste, à la construction comme le jour où le temps manque.
  function exercicesDEquilibre(slugs) { return liste(slugs).filter(function (s) { return contient(MOTIFS.forme_equilibre, s); }); }
  // Le muscle qu'une barre en priorité ne laisse pas couper (coachs) : une donnée, lue aussi par la construction.
  var AIDE_DE_LA_BARRE = { developpe_couche_barre: 'triceps' };
  function musclesQuiAident(priorites) { return liste(priorites).filter(function (b) { return possede(AIDE_DE_LA_BARRE, b); }).map(function (b) { return AIDE_DE_LA_BARRE[b]; }); }

  // ── La carte « Passer en cycles » ────────────────────────────────────────────────
  // MOTEUR §9.22 (décidée le 08/10/2026, question 4) : Force ou Les deux, 21 jours après la création du dossier et au
  // moins 6 séances faites depuis ses routines, UNE SEULE FOIS, ni en « Juste un carnet », ni si le dossier est déjà
  // un programme. `e` : { objectif, joursDepuisCreation, seancesDuDossier, estProgramme, carnet, dejaVue, debutant }.
  // Un débutant ne la reçoit pas (17/12/2026, Q13 B) : son programme 3 × 5 garde la même zone, il n'a pas de blocs à enchaîner ; la
  // carte arrive quand le niveau le quitte (`Profil.estDebutant` faux), les 21 jours et 6 séances étant alors acquis.
  // 24/12/2026 (delta « le cycle dès la création ») — les 21 jours servaient à connaître la personne : qui a déjà l'historique de ses barres la reçoit
  // après la PREMIÈRE séance de son programme. `barres` : `[{ slug, seances, jours }]`, les barres que le bloc change, avec leurs séances des
  // `CARTE_FENETRE_JOURS` derniers jours et l'étendue entre la première et la dernière. Tous ces seuils sont des conventions, aucune étude ne les donne.
  // Elle se tait aussi quand le coach ne propose jamais du Lourd (`lourdInterdit` : `Moteur.versLourdInterdit`), pendant un retour de coupure
  // (`enRetour`), et tant qu'une semaine de mesure acceptée n'est pas finie (`enMesure`) : le bloc réglerait ses charges sur des séances de test.
  // Un refus, même d'un programme d'avant (`dejaRefusee`), ferme cette voie rapide : il ne reste que les 21 jours d'un programme refait.
  // Et quand un bloc d'un autre dossier tient déjà une de ces barres (`blocAilleurs`), rien : deux blocs, deux décharges.
  var CARTE_JOURS = 21, CARTE_SEANCES = 6;
  var CARTE_FENETRE_JOURS = 42, CARTE_BARRES = 2, CARTE_SEANCES_PAR_BARRE = 4;

  // Les barres que l'historique fait déjà connaître, la plus faite d'abord ; vide sous `CARTE_BARRES` barres.
  function barresConnues(barres) {
    var l = (Array.isArray(barres) ? barres : []).filter(function (b) {
      return !!b && Number(b.seances) >= CARTE_SEANCES_PAR_BARRE && Number(b.jours) >= CARTE_JOURS;
    });
    return l.length >= CARTE_BARRES ? l.slice().sort(function (a, b) { return b.seances - a.seances; }) : [];
  }
  function programmeAssezSuivi(x) { return Number(x.joursDepuisCreation) >= CARTE_JOURS && Number(x.seancesDuDossier) >= CARTE_SEANCES; }

  // Rend `null` (pas de carte), ou `{ barres }` : les barres connues qui l'ouvrent, vide quand c'est le programme suivi qui l'ouvre.
  function carteCycles(e) {
    var x = e || {};
    if (!specialite(x.objectif).programme.cycles || x.estProgramme || x.carnet || x.dejaVue || x.debutant === true) return null;
    if (x.lourdInterdit || x.enRetour || x.enMesure || x.blocAilleurs) return null;
    if (programmeAssezSuivi(x)) return { barres: [] };
    var barres = Number(x.seancesDuDossier) >= 1 && !x.dejaRefusee ? barresConnues(x.barres) : [];
    return barres.length ? { barres: barres } : null;
  }

  // ══ « LE COACH RELIT TA SEMAINE » (66A, QUESTIONNAIRE-COACH-V2 §5 ter) ══════════════
  //
  // Pour qui a des routines, le générateur ne réécrit rien : il RELIT la semaine, dit ce qu'il voit et propose. Une
  // fonction pure, `relireSemaine(entree)`, sous la garde (`GARDEES`) : l'écran (66B) ne calcule rien. Elle ne calcule
  // AUCUN fait, elle les reçoit :
  //   · `volume`   — le fait du coach par muscle (`Moteur.placeDeVolume`, MOTEUR §14.6) : `{ muscle: { moyenne,
  //                  seuil, max, fenetres } | null }` ;
  //   · `barres`   — le fait des barres (`faits.barresDuBilan`, §5 ter.2) ;
  //   · `routines` — les routines du dossier relu, telles qu'en base ; `catalogue` (`muscles_primaires`,
  //                  `muscles_secondaires`, `muscles_stabilisateurs`, `equipement`, `mesure`, `charge`, et `mouvement`
  //                  que seul `Modele.freresDe` lit) ; `profil` (`sexe`, `objectif`, `phase`) ; `priorites` ;
  //                  `aujourdhui` (le jour civil `AAAA-MM-JJ`, ou une date : jamais l'horloge).
  // Elle lit les définitions existantes, elle ne les recopie pas : la série de travail (`Modele.estTravail`), le
  // compte des séries par muscle (`Semaine.sommeDesSeries`), le polyarticulaire (`Moteur.estPolyarticulaire`), ce qui ne porte pas
  // de volume (`Semaine.porteDuVolume`, 133b — plus la sortie), l'accord des muscles (`Moteur.motsDesMuscles`), les nombres (`Modele.nombre`, la face exportée de
  // `nombreTexte`) et les dates (`Modele`), les mois calendaires (`Periode.moisAvant`), les variantes à la barre (les
  // frères à la barre, `Modele.freresDe` : la seule lecture de `mouvement`).
  //
  // La référence est `tests/unit/fixtures/relire66.py` (Claude.ai, 10/10/2026) ; ses dix cas, `cas-66-relire.json`,
  // sont rejoués à l'identique par `tests/unit/v2-relire-semaine.test.js`. Un cas qui semble faux se rapporte.

  // Les quatre barres, dans l'ordre de la spec, et leur nom court : écrits une fois, dans `THModele` (124, audit du
  // 16/10/2026, 06 #16) — `modele.js` se charge avant ce module.
  var BARRES = racine.THModele.BARRES.map(function (b) {
    var n = racine.THModele.NOM_DE_BARRE[b];
    return [b, n.charAt(0).toUpperCase() + n.slice(1)];
  });
  var SQUAT = BARRES[0][0], COUCHE = BARRES[1][0], MILITAIRE = BARRES[3][0];
  // Squat ÷ couché : le repère et sa lecture sont ceux de « Ton parcours » (`THParcours.repereSquatCouche`,
  // carnets de pratiquants ; 76, 12/10/2026 — plus les moyennes de compétition). Aucune table ici.
  // Les buts à repère de ratio : `Modele.specialiteDe(objectif).programme.ratios`.
  var MOIS_PLAT = 12;               // « pas encore dépassé » : un record d'au moins 12 mois (calendaires, `THPeriode.moisAvant`), sur une barre travaillée
  var SECHE_DEPASSEMENT = 1.3;      // en sèche, un muscle à plus de 1,3 × son plus haut volume (N3)
  var PAR_SEANCE = 11;              // ~11 séries d'un muscle par séance (C : consensus de coachs ; aucune source lue ne donne un plafond par séance)
  var PEU_TRAVAILLE = 2;            // Muscle / Forme : sous 2 séries par semaine, même à son plus haut
  var MUSCLES_SUIVIS = ['pectoraux', 'grand_dorsal', 'deltoide_lateral', 'deltoide_posterieur', 'biceps', 'triceps',
                        'quadriceps', 'ischio_jambiers', 'fessiers', 'abdominaux'];
  var TIRAGE = ['grand_dorsal', 'haut_du_dos'];
  // L'ordre dans lequel la sèche traite les muscles : chacun sur la semaine déjà allégée des précédents.
  var MUSCLES = ['pectoraux', 'grand_dorsal', 'haut_du_dos', 'trapezes', 'bas_du_dos', 'deltoide_anterieur',
                 'deltoide_lateral', 'deltoide_posterieur', 'biceps', 'triceps', 'avant_bras', 'quadriceps',
                 'ischio_jambiers', 'fessiers', 'mollets', 'adducteurs', 'abducteurs', 'abdominaux'];
  var TRONC = 'abdominaux';
  var EPS_RELECTURE = 1e-9;

  // ── Tirage, poussée, barres lourdes : UNE définition (66C), lue par la relecture (§5 ter.4) et le complément
  // (§5 quater.3) ─────────────────────────────────────────────────────────────────────────────────────────────
  function ficheDu(cat, slug) { return (cat || {})[slug] || null; }
  // La barre d'un exercice — elle-même, ou une variante à la barre (ses frères à la barre, `Modele.freresDe` : la
  // seule lecture de `mouvement`) — ou `null`.
  function familleDeBarre(slug, cat) {
    var Modele = racine.THModele, f = ficheDu(cat, slug);
    for (var i = 0; i < BARRES.length; i++) {
      var b = BARRES[i][0];
      if (slug === b || (f && f.equipement === 'barre' && contient(Modele.freresDe(cat, b), slug))) return b;
    }
    return null;
  }
  // Une barre lourde (§5 quater.3, C) : une des quatre barres, ou un de ses frères à la barre.
  function estBarreLourde(slug, cat) { return familleDeBarre(slug, cat) !== null; }
  // 25/12/2026 — un gros mouvement à la barre : les quatre barres et leurs frères, et tout autre exercice à la barre qui n'est pas une isolation (développé incliné, rowing, hip thrust).
  // Le coach ne l'enchaîne avec rien : charger, se placer et se relever prennent déjà le temps du repos.
  function grosALaBarre(slug, cat) {
    var f = ficheDu(cat, slug);
    return estBarreLourde(slug, cat) || (!!f && f.equipement === 'barre' && racine.THMoteur.estPolyarticulaire({ slug: slug, prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) }));
  }
  // Une série directe de TIRAGE : un principal grand dorsal ou haut du dos.
  function estTirage(fiche) { return liste(fiche && fiche.muscles_primaires).some(function (m) { return contient(TIRAGE, m); }); }
  // Une série directe de POUSSÉE : un principal pectoraux, ou le militaire et ses variantes (barre, haltères…).
  // 184 (B6) : le militaire AUX HALTÈRES (ou à tout autre matériel) est une poussée comme le militaire à la barre — il
  // partage son `mouvement` (`Modele.freresDe`), quel que soit le matériel ; la relecture l'oubliait.
  function estPoussee(slug, cat) {
    var f = ficheDu(cat, slug);
    return contient(liste(f && f.muscles_primaires), 'pectoraux') || familleDeBarre(slug, cat) === MILITAIRE ||
           slug === MILITAIRE || contient(racine.THModele.freresDe(cat, MILITAIRE), slug);
  }

  // Les définitions des autres modules, lues À L'APPEL (ils se chargent avant celui-ci ; un test charge les siens).
  function relecture() {
    var Modele = racine.THModele, Semaine = racine.THSemaine, Moteur = racine.THMoteur, Profil = racine.THProfil, Periode = racine.THPeriode;

    var ficheDe = ficheDu;
    var primaires = function (f) { return liste(f && f.muscles_primaires); };
    var estPoly = function (f) {
      return Moteur.estPolyarticulaire({ prim: liste(f && f.muscles_primaires), sec: liste(f && f.muscles_secondaires),
                                         stab: liste(f && f.muscles_stabilisateurs) });
    };
    // Ce qui ne porte pas de volume (le cardio, un étirement) : hors des comptes et de l'ordre des routines.
    // 133b (22/10/2026) — la règle du volume (`Semaine.porteDuVolume`), pas la sortie : depuis 133 un étirement n'est
    // plus une sortie, et il ne devient pas pour autant une isolation ni une série de musculation.
    var sansVolume = function (f) { return !!f && !Semaine.porteDuVolume(f); };
    // Le tronc : un exercice dont le seul principal est abdominaux.
    var estTronc = function (f) { var p = primaires(f); return p.length === 1 && p[0] === TRONC; };
    var pl = function (n) { return n >= 2 ? 's' : ''; };
    var mots = function (muscles) {
      return Moteur.motsDesMuscles(muscles.map(function (m) { return { cle: m, libelle: Semaine.libelleMuscle(m) }; }));
    };
    // Le jour civil, en date locale (les formateurs lisent une date, pas une chaîne au fuseau UTC).
    var jourLocal = function (v) { return new Date(Moteur.jourCivil(v) + 'T00:00:00'); };
    var seriesDeTravail = function (x) { return liste(x && x.series).filter(function (s) { return Modele.estTravailPrevuAvecReculs(s); }).length; };
    var familleDe = familleDeBarre;

    // ── §5 ter.3 — Ton historique ────────────────────────────────────────────
    function propositionPriorite(e) {
      var cat = e.catalogue, deplacements = [];
      liste(e.routines).forEach(function (r) {
        var ex = liste(r.exercices).filter(function (x) { return !sansVolume(ficheDe(cat, x.exercise_slug)); });
        var k = -1;
        for (var i = 0; i < ex.length; i++) if (familleDe(ex[i].exercise_slug, cat) === SQUAT) { k = i; break; }
        if (k > 0) deplacements.push({ routine_id: r.id, exercise_slug: ex[k].exercise_slug, avant: ex[0].exercise_slug });
      });
      // 179 (D1, décision d'Aurélien du 28/10/2026) — une proposition, pas un verdict : « En faire une priorité ? ».
      var phrase = 'En faire une priorité ?';
      if (deplacements.length) phrase += ' Le squat passerait en premier dans ses séances.';
      return { type: 'priorite', slug: SQUAT, phrase: phrase, deplacements: deplacements,
               oui: 'En faire ma priorité', non: 'Non merci' };
    }

    function historique(e) {
      var barres = e.barres || {}, prof = e.profil || {}, auj = Moteur.jourCivil(e.aujourdhui);
      var presentes = BARRES.filter(function (b) { return barres[b[0]] && barres[b[0]].record; });
      var plusLourd = 0;
      presentes.forEach(function (b) { plusLourd = Math.max(plusLourd, barres[b[0]].record.charge); });
      var lignes = presentes.map(function (bn) {
        var b = barres[bn[0]], r = b.record, recent = b.recent;
        var travaillee = (b.semaines || 0) > 0;
        var plat = travaillee && Moteur.jourCivil(r.date) <= Periode.moisAvant(auj, MOIS_PLAT);   // MOTEUR §9.51 ter : 12 mois civils
        // Deux dates, deux mots (23/12/2026) : le mois du record, puis la série récente (« septembre 2026 · 100 kg × 6 le 30 nov. » ne disait pas laquelle).
        var detail = ['record en ' + Modele.moisAnnee(jourLocal(r.date)) + (plat ? ', pas encore dépassé' : '')];
        if (recent) detail.push('récemment ' + Modele.chargeFois(recent.charge, recent.reps) + ' ' + Modele.quand(jourLocal(recent.date), jourLocal(auj)));
        if (travaillee) {
          var expo = b.semaines + ' semaine' + pl(b.semaines) + ' sur 26';
          if (b.lourdes) expo += ', ' + b.lourdes + ' série' + pl(b.lourdes) + ' lourde' + pl(b.lourdes);
          if (b.variantes) expo += ' (+ ' + b.variantes + ' en variante)';
          detail.push(expo);
        }
        return { slug: bn[0], nom: bn[1], record: r.charge, detail: detail.join(' · '),
                 jauge: Modele.arrondi(r.charge / plusLourd, 2) };
      });
      var sortie = { barres: lignes, ratio: null, peu_travailles: null };
      // Le rapport squat ÷ couché sous le repère de son sexe (Force, Les deux). 179 (D1) : un FAIT et une proposition, jamais
      // l'étiquette « en retard » (un avancé fort au développé n'est pas en retard sur sa barre la plus lourde).
      var sq = barres[SQUAT] || {}, co = barres[COUCHE] || {}, sexe = prof.sexe;
      if (specialite(prof.objectif).programme.ratios && sq.record && co.record && sq.semaines && co.semaines) {
        var ratio = sq.record.charge / co.record.charge;
        var rp = racine.THParcours.repereSquatCouche(ratio, sexe);
        if (rp.lecture === 'en dessous') {
          var deja = contient(liste(e.priorites), SQUAT);
          // Plus de place (66B, E1) : deux priorités, ou un autre exercice déjà choisi que celui-ci remplacerait sans
          // le dire (26/12/2026). Pas de proposition ; le gris renvoie au profil.
          var pleines = !deja && (liste(e.priorites).length >= Profil.PRIORITES_MAX || liste(e.priorites).some(Profil.estUnExercicePrioritaire));
          var gris = 'Ces repères viennent de carnets d\'entraînement, et ta morphologie peut jouer. Ce qu\'on voit chez toi : ' +
            'le couché ' + co.semaines + ' semaines sur 26, le squat ' + sq.semaines + '.';
          sortie.ratio = {
            phrase: 'Ton squat vaut ' + Modele.nombre(ratio, 2) + ' × ton couché ; repère de pratiquants ' +
              Modele.nombre(rp.repere, 2) + '.',
            gris: gris + (deja ? ' C\'est déjà ta priorité.'
              : (pleines ? ' Tes priorités sont déjà prises : tu peux en changer dans ton profil.' : '')),
            proposition: (deja || pleines) ? null : propositionPriorite(e)
          };
        }
      }
      // Muscle, Forme ou sans réponse : le retard se lit par muscle, pas par barre.
      if (!specialite(prof.objectif).programme.ratios) {
        var vol = e.volume || {};
        var peu = MUSCLES_SUIVIS.filter(function (m) { return vol[m] && vol[m].max < PEU_TRAVAILLE; });
        if (peu.length) {
          var t = mots(peu);
          sortie.peu_travailles = t.texte + ' ' + (t.pluriel ? 'sont' : 'est') + ' presque jamais travaillé' +
            (t.pluriel ? 's' : '') + ' : moins de 2 séries par semaine, même à ton plus haut.';
        }
      }
      return sortie;
    }

    // ── §5 ter.4 — Ta semaine ────────────────────────────────────────────────
    function semaine(e) {
      var cat = e.catalogue, prof = e.profil || {};
      // Une copie de travail : la sèche retire des séries une à une, l'entrée n'est jamais touchée.
      var routines = liste(e.routines).map(function (r) {
        return { id: r.id, nom: r.nom, exercices: liste(r.exercices).map(function (x) {
          return { exercise_slug: x.exercise_slug, n: seriesDeTravail(x),
                   groupe: x.groupe_superset === undefined ? null : x.groupe_superset };
        }) };
      });
      var volumeDe = function (rs) {
        var lignes = [];
        rs.forEach(function (r) {
          r.exercices.forEach(function (x) { lignes.push({ exo: ficheDe(cat, x.exercise_slug), n: x.n }); });
        });
        return Semaine.sommeDesSeries(lignes);
      };
      var total = 0;
      routines.forEach(function (r) {
        r.exercices.forEach(function (x) { if (!sansVolume(ficheDe(cat, x.exercise_slug))) total += x.n; });
      });
      var verifs = [], constats = [];
      // Le lourd en premier : dans chaque routine, la première barre (ou variante à la barre) avant toute isolation.
      var barreQuelquePart = false, lourdOk = true;
      routines.forEach(function (r) {
        var ex = r.exercices.filter(function (x) {
          var f = ficheDe(cat, x.exercise_slug);
          return !sansVolume(f) && !estTronc(f);
        });
        var k = -1;
        for (var i = 0; i < ex.length; i++) if (familleDe(ex[i].exercise_slug, cat)) { k = i; break; }
        if (k < 0) return;
        barreQuelquePart = true;
        var avant = ex.slice(0, k).filter(function (x) { return !estPoly(ficheDe(cat, x.exercise_slug)); });
        if (avant.length) {
          lourdOk = false;
          constats.push('Dans « ' + r.nom + ' », une isolation passe avant la barre.');
        }
      });
      // Le tronc à la fin.
      var troncPresent = false, troncOk = true;
      routines.forEach(function (r) {
        var ex = r.exercices.filter(function (x) { return !sansVolume(ficheDe(cat, x.exercise_slug)); });
        var ks = [];
        ex.forEach(function (x, i) { if (estTronc(ficheDe(cat, x.exercise_slug))) ks.push(i); });
        if (!ks.length) return;
        troncPresent = true;
        if (ks[0] < ex.length - ks.length) troncOk = false;
      });
      if (barreQuelquePart && lourdOk && troncPresent && troncOk) verifs.push('le lourd en premier, le tronc à la fin');
      else if (barreQuelquePart && lourdOk) verifs.push('le lourd en premier');
      else if (troncPresent && troncOk) verifs.push('le tronc à la fin');
      // Les supersets : les groupes, routine par routine.
      var paires = 0;
      routines.forEach(function (r) {
        var groupes = {};
        r.exercices.forEach(function (x) { if (x.groupe !== null) groupes[JSON.stringify(x.groupe)] = true; });
        paires += Object.keys(groupes).length;
      });
      if (paires) verifs.push(paires + ' superset' + pl(paires) + ' dans ta semaine');
      // Par séance (D13) : le plus haut volume d'un muscle dans une routine.
      var pire = 0, ou = null, quel = null;
      routines.forEach(function (r) {
        var v = volumeDe([r]);
        Object.keys(v).forEach(function (m) {
          if (v[m] > pire + EPS_RELECTURE) { pire = v[m]; ou = r.nom; quel = m; }
        });
      });
      if (pire > 0) {
        if (pire <= PAR_SEANCE + EPS_RELECTURE) verifs.push('au plus ' + Modele.nombre(pire, 1) + ' séries d\'un muscle par séance');
        else constats.push(Semaine.libelleMuscle(quel) + ' : ' + Modele.nombre(pire, 1) + ' séries dans « ' + ou +
          ' ». Au-delà d\'environ 11, une série de plus rapporte peu.');
      }
      // Tirage et poussée, en séries directes.
      var tirage = 0, pousse = 0;
      routines.forEach(function (r) {
        r.exercices.forEach(function (x) {
          if (estTirage(ficheDe(cat, x.exercise_slug))) tirage += x.n;
          if (estPoussee(x.exercise_slug, cat)) pousse += x.n;
        });
      });
      if (tirage || pousse) verifs.push(tirage + ' série' + pl(tirage) + ' de tirage pour ' + pousse + ' de poussée');
      // En sèche : un muscle nettement au-dessus de son plus haut volume → retirer des séries d'isolation (N3).
      var propositions = [];
      if (prof.phase === 'seche') {
        var volume = e.volume || {};
        var ordreDesRoutines = routines.map(function (r) { return r.id; });
        MUSCLES.forEach(function (m) {
          var f = volume[m];
          var v = volumeDe(routines);
          if (!f || (v[m] || 0) <= SECHE_DEPASSEMENT * f.max + EPS_RELECTURE) return;
          var avantV = v[m] || 0;
          var lignes = {}, cles = [];
          while ((volumeDe(routines)[m] || 0) > f.max + EPS_RELECTURE) {
            // La plus chargée d'abord ; à égalité, la première routine, puis le premier exercice.
            var choix = null;
            routines.forEach(function (r) {
              r.exercices.forEach(function (x) {
                var fx = ficheDe(cat, x.exercise_slug);
                if (!contient(primaires(fx), m) || estPoly(fx) || x.n < 2) return;
                if (!choix || x.n > choix.x.n) choix = { r: r, x: x };
              });
            });
            if (!choix) break;
            var cle = JSON.stringify([choix.r.id, choix.x.exercise_slug]);
            if (!possede(lignes, cle)) {
              lignes[cle] = { routine_id: choix.r.id, routine: choix.r.nom, exercise_slug: choix.x.exercise_slug,
                              de: choix.x.n, a: null };
              cles.push(cle);
            }
            choix.x.n -= 1;
            lignes[cle].a = choix.x.n;
          }
          if (!cles.length) return;
          var t = mots([m]);
          var retirees = 0;
          cles.forEach(function (c) { retirees += lignes[c].de - lignes[c].a; });
          propositions.push({
            type: 'retirer', muscle: m,
            phrase: 'En sèche, ' + t.texte.charAt(0).toLowerCase() + t.texte.slice(1) + ' ' +
              (t.pluriel ? 'dépassent' : 'dépasse') + ' ton plus haut volume habituel : ' + Modele.nombre(avantV, 1) +
              ' séries par semaine pour ' + Modele.nombre(f.max, 1) + '.',
            question: 'Retirer ' + retirees + ' série' + pl(retirees) + ' ? Tes barres ne bougent pas.',
            lignes: trier(cles.map(function (c) { return lignes[c]; }), function (a, b) {
              var ra = ordreDesRoutines.indexOf(a.routine_id), rb = ordreDesRoutines.indexOf(b.routine_id);
              if (ra !== rb) return ra - rb;
              return a.exercise_slug < b.exercise_slug ? -1 : (a.exercise_slug > b.exercise_slug ? 1 : 0);
            }),
            oui: 'Retirer ces séries', non: 'Non merci'
          });
        });
      }
      return { seances: routines.length, series: total, verifs: verifs, constats: constats, propositions: propositions };
    }

    return {
      relire: function (e) { return { historique: historique(e), semaine: semaine(e) }; }
    };
  }

  function relireSemaine(entree) {
    return relecture().relire(entree || {});
  }

  // LES INVARIANTS DE LA RELECTURE (§5 ter.1) : R1 une proposition de retrait ne fait que retirer, et jamais sous 1
  // série ; R2 aucun retrait hors sèche ; R3 toute proposition porte un « oui » et un « non » — celles de la semaine
  // comme la priorité de « Ton historique » ; R4 pas de repère de ratio hors Force et Les deux. Rend la liste des fautes
  // (vide : la relecture tient).
  function verifierRelecture(entree, sortie) {
    var e = entree || {}, s = sortie || {}, fautes = [];
    var profil = e.profil || {};
    liste(s.semaine && s.semaine.propositions).forEach(function (p) {
      if (p.type === 'retirer') {
        liste(p.lignes).forEach(function (l) {
          if (!(l.a < l.de && l.a >= 1)) fautes.push('R1 une proposition de sèche ajoute ou vide un exercice');
        });
        if (profil.phase !== 'seche') fautes.push('R2 retrait hors sèche');
      }
      if (!p.oui || !p.non) fautes.push('R3 une proposition sans « oui » ni « non »');
    });
    var r = s.historique ? s.historique.ratio : null;
    // R3 couvre aussi la priorité de « Ton historique » (66A bis).
    var q = r ? r.proposition : null;
    if (q && (!q.oui || !q.non)) fautes.push('R3 une proposition sans « oui » ni « non »');
    if (r && profil.objectif !== 'force' && profil.objectif !== 'les_deux') fautes.push('R4 un repère de ratio hors Force / Les deux');
    return fautes;
  }

  // ══ LE GÉNÉRATEUR V2 : LE PROGRAMME DÉDUIT COMPLÉTÉ (66C, QUESTIONNAIRE-COACH-V2 §5 quater.3) ══════════════════
  //
  // Une fonction pure, `completer(entree)`, sous la garde (`GARDEES`). Elle ne calcule AUCUN fait, elle les reçoit :
  //   · `deduit`    — le programme déduit (`faits.programmeDeduit`) : `[{ nom, fois, derniere, cochee, exercices }]` ;
  //   · `volume`    — le fait du coach par muscle (`{ muscle: { seuil, max, … } | null }`), lu jusqu'à la semaine de
  //                   la dernière séance comprise ;
  //   · `habitudes` — `faits.habitudes` ; `fois` — `faits.historiqueDesExercices` (sur la même fenêtre) ;
  //   · `catalogue` (dont `habilete`, v2_071 : absente, elle vaut `false`), `profil` (`phase`), `priorites`.
  //   · 66D — `refus: { muscles, reprises, tirage }` (les « Retirer » de l'aperçu) et `ecartes` (« Je n'en veux pas »).
  // Elle lit les définitions existantes : le compte des séries par muscle (`Semaine.sommeDesSeries`), la zone d'un muscle
  // (`Semaine.zoneDuMuscle`), la barre lourde, le tirage et la poussée de la relecture (ci-dessus), `MUSCLES` et
  // `PAR_SEANCE` de la relecture.
  //
  // La référence est `tests/unit/fixtures/gen66c.py` (Claude.ai, 10/10/2026) ; ses quinze cas,
  // `cas-66c-generateur.json`, sont rejoués à l'identique par `tests/unit/v2-completer.test.js`.
  //
  // Les marques des règles (FICHE-REGLES-GENERATEUR-V2) : S la science (méta-analyses), s un préprint, C la pratique
  // des coachs, K une convention de l'app.
  var ECART = 1;                         // G4 : « sous son habitude » = plus d'une série sous sa cible (K)
  var SERIES_MAX = 5;                    // G4 : une série de plus seulement sous 5 séries (K, D8)
  // G4 : ~11 séries fractionnaires d'un muscle par séance (C : consensus de coachs) — `PAR_SEANCE`.
  var MARGE_SEANCE = 2;                  // G4 : au plus la taille habituelle d'une séance + 2 séries (K)
  var NOUVEAU_MIN = 2, NOUVEAU_MAX = 3;  // G4 : un exercice ajouté prend ses séries habituelles, bornées à 2-3 (K)
  var TOURS = 200;                       // le garde-fou des boucles (jamais atteint sur les cas)
  // L'ÉTAGE d'un muscle (C) : un exercice ajouté va dans une séance du même étage ; le tronc va partout. Les zones sont
  // celles du radar (`Semaine.ZONES`) ; le bas du dos va avec le bas du corps (la chaîne postérieure), pas avec le dos.
  var BAS_DU_DOS = 'bas_du_dos';
  var MESURES_COMBLABLES = ['charge_reps', 'reps'];

  function etageDe(muscle) {
    if (muscle === BAS_DU_DOS) return 'bas';
    var z = racine.THSemaine.zoneDuMuscle(muscle);
    return z ? z.etage : undefined;   // l'étage est dans la table des zones (`Semaine.ZONES`), jamais recopié
  }

  // Un exercice qu'on peut ajouter ou charger d'une série : jamais une habileté (C), jamais une barre lourde (C),
  // seulement mesuré en charge × reps ou en reps.
  function comblable(slug, cat) {
    var f = ficheDu(cat, slug) || {};
    return !f.habilete && !estBarreLourde(slug, cat) && contient(MESURES_COMBLABLES, f.mesure);
  }

  // Le plafond de séries fractionnaires d'un muscle pour un AJOUT du complément (une seule fonction : `completer` et son contrôle V5 la lisent).
  function plafondDeLAjout(m, prio, seche) {
    var z = racine.THSemaine.zoneDuMuscle(m), T = racine.THModele.PLAFONDS_DE_SERIES;
    return z && contient(liste(prio), z.cle) && !seche ? T.priorite : T.semaine;
  }

  // 23/12/2026 — LE NOMBRE CHOISI quand l'historique n'a pas ce nombre de séances types (MOTEUR, delta du même jour). `choisi` : le nombre de l'écran des jours ;
  // `deduites` : les noms de ses séances qui reviennent ; `montrees` : ceux de l'aperçu ; `garder` : la personne garde les siennes. Rend la phrase et le bouton
  // qui change d'avis (`bouton` : libellé, `null` sans choix à faire), ou `null` quand le compte y est.
  // `nouveauBut` (25/12/2026) : son but a changé depuis ses séances ; la phrase le dit, et le même bouton change d'avis.
  // `faites` : combien de séances par semaine elles font, répétitions comprises (`rythmeDe`). Moins de types que de jours, mais assez de séances : elles tournent, on ne dit pas qu'il en manque.
  function nombreDeSeances(choisi, deduites, montrees, garder, nouveauBut, faites) {
    var d = liste(deduites), m = liste(montrees), n = d.length;
    if ((!choisi && !nouveauBut) || !n) return null;
    var seances = function (k) { return k + (k > 1 ? ' séances' : ' séance'); };
    var siennes = n > 1 ? 'mes ' + n + ' séances' : 'ma séance';
    if (nouveauBut) {
      return garder
        ? { phrase: 'Tu gardes ' + (n > 1 ? 'tes ' + n + ' séances' : 'ta séance') + '. ' + (n > 1 ? 'Elles datent' : 'Elle date') + ' d\u2019avant ton nouveau but.', bouton: 'Construire pour mon nouveau but' }
        : { phrase: 'Ton but a changé : je construis ' + seances(m.length) + ' pour lui, au lieu de repartir des tiennes.', bouton: 'Garder ' + siennes };
    }
    var tournent = n > 1 ? 'Tu alternes ' + n + ' séances sur tes ' + choisi + ' jours : je les garde.' : 'Tu refais la même séance sur tes ' + choisi + ' jours : je la garde.';
    if (n < choisi && faites >= choisi) {
      return garder
        ? { phrase: tournent, bouton: 'Construire ' + seances(choisi) }
        : { phrase: (n > 1 ? 'Tu alternes ' + n + ' séances' : 'Tu refais la même séance') + '. Je t\u2019en construis ' + m.length + ' différentes.', bouton: 'Garder ' + siennes };
    }
    if (n < choisi) {
      return garder
        ? { phrase: 'Tu gardes ' + (n > 1 ? 'tes ' + n + ' séances' : 'ta séance') + ', pas les ' + choisi + ' que tu avais choisies.', bouton: 'Construire ' + seances(choisi) }
        : { phrase: 'Tu as choisi ' + seances(choisi) + ' et je n\u2019en lis qu' + (n > 1 ? 'e ' + n + ' qui reviennent' : '\u2019une qui revient') + ' chez toi : j\u2019en construis ' + m.length + '.', bouton: 'Garder ' + siennes };
    }
    var laissees = d.filter(function (x) { return !contient(m, x); });
    var citees = racine.THModele.enumerer(laissees.map(function (x) { return '\u00ab\u00a0' + x + '\u00a0\u00bb'; }));
    var phrase = null;
    if (m.length > choisi && faites > 0 && faites <= choisi) return { phrase: tournent, bouton: null };
    if (m.length > choisi) phrase = 'Tu as choisi ' + seances(choisi) + ', mais ' + m.length + ' reviennent chaque semaine chez toi : je les garde toutes.';
    else if (laissees.length) phrase = 'Tu as choisi ' + seances(choisi) + ' : je laisse de côté ' + citees + '.';
    return phrase ? { phrase: phrase, bouton: null } : null;
  }

  // 25/12/2026 — LE NOMBRE QUE JE NE SAIS PAS CONSTRUIRE : le Profil accepte de 1 à 14 séances, le programme de `JOURS_MIN` à `JOURS_MAX`. L'écart se dit. `declare` : le nombre du Profil ;
  // `montrees` : le nombre de séances de l'aperçu ; `siennes` : elles viennent de son historique. `null` : rien à dire.
  function phraseDuNombreHorsBornes(declare, montrees, siennes) {
    var n = Number(declare);
    if (!(n >= 1) || (n >= JOURS_MIN && n <= JOURS_MAX) || n === montrees) return null;
    var seances = function (k) { return k + (k > 1 ? ' séances' : ' séance'); };
    return 'Tu as choisi ' + seances(n) + ' par semaine, ' + (siennes ? 'mais ' + (montrees > 1 ? seances(montrees) + ' reviennent' : 'une seule revient') + ' chez toi : je pars de là.'
      : 'et je construis de ' + JOURS_MIN + ' à ' + JOURS_MAX + ' : voici ' + seances(montrees) + (n < montrees ? ', à faire à tour de rôle.' : '.'));
  }
  // 25/12/2026 — UN BUT DE FORCE SANS BARRE À DISQUES : le programme n'a ni squat, ni couché, ni soulevé à la barre, et l'aperçu le dit. Lu sur la fiche du but (les familles de force), le
  // matériel (`faisable`) et le programme montré ; `null` dès qu'une de ces barres est possible ou présente.
  function phraseSansBarreADisques(catalogue, entree, routines) {
    var p = entree || {}, ok = faisable(catalogue, p.materiel, p.faits || {}, p.barre_traction);
    if (specialite(p.objectif).programme.gabarit !== 'familles') return null;
    var barres = Object.keys(catalogue || {}).filter(function (s) { return estBarreLourde(s, catalogue); });
    if (!barres.length || barres.some(ok) || liste(routines).some(function (rt) { return liste(rt.exercices).some(function (l) { return contient(barres, l.exercise_slug); }); })) return null;
    return 'Sans barre à disques, pas de squat, de développé couché ni de soulevé de terre à la barre : je construis avec le matériel que tu as.';
  }

  function completer(entree) {
    var Semaine = racine.THSemaine;
    var e = entree || {}, cat = e.catalogue || {}, vol = e.volume || {}, hab = e.habitudes || {}, fois = e.fois || {};
    var seche = (e.profil || {}).phase === 'seche';
    var prio = liste(e.priorites);
    // 66D — les changements que la personne a RETIRÉS dans l'aperçu : retirer ne remplace rien (§5 quater.5).
    // `muscles` : rien n'est ajouté pour eux (G4) ; `reprises` : ces séances ne reviennent pas, et aucune autre ne vient
    // à leur place ; `tirage` : G5 ne joue pas. `ecartes` (« Je n'en veux pas ») : jamais ajoutés. Absents : 66C.
    var refus = e.refus || {};
    var refusMuscles = liste(refus.muscles), refusReprises = liste(refus.reprises), ecartes = liste(e.ecartes);
    var journal = [], total = racine.THModele.seriesDeLaLigne;   // `total` : les séries d'une ligne, reculs compris
    var copieRoutine = function (r) {
      return { nom: r.nom, derniere: r.derniere, exercices: liste(r.exercices).map(function (x) { return Object.assign({}, x); }) };
    };

    // G3 — les séances : les cochées, puis les décochées les plus récentes tant qu'il en manque.
    var deduit = liste(e.deduit);
    var rs = deduit.filter(function (r) { return r.cochee; }).map(copieRoutine);
    var restantes = trier(deduit.filter(function (r) { return !r.cochee; }), function (a, b) {
      return a.derniere < b.derniere ? 1 : (a.derniere > b.derniere ? -1 : 0);
    });
    var sautees = 0;
    for (var i0 = 0; i0 < restantes.length; i0++) {
      if (rs.length + sautees >= hab.seances_par_semaine) break;
      if (contient(refusReprises, restantes[i0].nom)) { sautees += 1; continue; }   // retirée : sa place reste vide
      rs.push(copieRoutine(restantes[i0]));
      journal.push({ type: 'reprise', routine: restantes[i0].nom });
    }

    var volumeSemaine = function () {
      var v = {};
      MUSCLES.forEach(function (m) { v[m] = 0; });
      return Object.assign(v, seriesParMuscle(rs, cat));
    };
    var taille = function (r) { return r.exercices.reduce(function (t, x) { return t + total(x); }, 0); };
    var primaires = function (slug) { return liste((ficheDu(cat, slug) || {}).muscles_primaires); };

    // G2 — la cible : le 3e quartile ; un muscle d'une zone prioritaire, hors sèche : le plus haut.
    var cible = {}, cibles = [];
    MUSCLES.forEach(function (m) {
      var f = vol[m];
      if (!f || contient(refusMuscles, m)) return;
      var z = Semaine.zoneDuMuscle(m);
      cible[m] = (z && contient(prio, z.cle) && !seche) ? f.max : f.seuil;
      cibles.push(m);
    });

    // 13/12/2026 — le PLAFOND (`Modele.PLAFONDS_DE_SERIES`, la même table que la construction par cibles) borne aussi un AJOUT : un muscle
    // d'une zone prioritaire (hors sèche) monte jusqu'au plafond « priorité », les autres jusqu'au plafond de la semaine. Un volume DÉJÀ
    // au-dessus (la personne le fait) n'est jamais retiré (V1) : seul l'ajout est borné.
    var plafondDe = function (m) { return plafondDeLAjout(m, prio, seche); };

    // Ajouter `n` séries de `slug` dans `r` : aucun muscle au-dessus de son plus haut volume (S + K), ni de ~11 dans
    // la séance (s) ; la séance au plus sa taille habituelle + 2 (K).
    var permis = function (slug, n, v, r) {
      var ajout = seriesParMuscle([{ exercices: [{ exercise_slug: slug, series: n }] }], cat), seance = seriesParMuscle([r], cat);
      var deborde = Object.keys(ajout).some(function (m) {
        return (vol[m] && (v[m] || 0) + ajout[m] > Math.min(vol[m].max, plafondDe(m)) + 1e-9) || (seance[m] || 0) + ajout[m] > PAR_SEANCE + 1e-9;
      });
      return !deborde && taille(r) + n <= hab.taille_de_seance + MARGE_SEANCE;
    };

    // Une série de plus là où `m` est principal (moins de 5 séries) : la ligne la moins chargée, puis la première
    // routine, puis le premier exercice.
    var uneSerie = function (m, v, motif) {
      var meilleur = null;
      rs.forEach(function (r) {
        r.exercices.forEach(function (x) {
          var s = x.exercise_slug;
          if (!contient(primaires(s), m)) return;
          if (x.reculs > 0 || x.series >= SERIES_MAX || !comblable(s, cat) || !permis(s, 1, v, r)) return;
          if (!meilleur || x.series < meilleur.x.series) meilleur = { r: r, x: x };
        });
      });
      if (!meilleur) return false;
      journal.push({ type: 'serie', motif: motif, muscle: m, routine: meilleur.r.nom,
                     exercise_slug: meilleur.x.exercise_slug, de: meilleur.x.series, a: meilleur.x.series + 1 });
      meilleur.x.series += 1;
      return true;
    };

    // Son exercice le plus fait pour `m` (principal), absent du programme, dans une séance du même étage, la moins
    // longue puis la première ; ses séries habituelles (2 à 3 ; 2 s'il ne reste que la place) et ses reps habituelles.
    // 23/12/2026 (GEN-10) — `faisable`, comme partout : un exercice suspendu ne s'ajoute pas à qui a dit « pas de barre », même s'il en a fait avant.
    var okMateriel = faisable(cat, e.materiel, fois, e.barre_traction);
    var unExercice = function (m, v, motif) {
      var dedans = {};
      rs.forEach(function (r) { r.exercices.forEach(function (x) { dedans[x.exercise_slug] = true; }); });
      var cands = Object.keys(fois).filter(function (s) {
        return !dedans[s] && !contient(ecartes, s) && okMateriel(s) && comblable(s, cat) && contient(primaires(s), m);
      }).sort(function (a, b) {
        // 196 — à égalité de pratique, l'exercice qui charge le muscle ÉTIRÉ (`accent_allonge`) passe devant.
        var ea = racine.THModele.estAccentAllonge(cat[a]), eb = racine.THModele.estAccentAllonge(cat[b]);
        return (fois[b] - fois[a]) || (ea === eb ? 0 : (ea ? -1 : 1)) || (a < b ? -1 : (a > b ? 1 : 0));
      });
      var seriesHab = hab.series || {}, repsHab = hab.reps || {};
      for (var c = 0; c < cands.length; c++) {
        var s = cands[c];
        // 25/12/2026 — ses reps d'habitude ; hors de ses séances récentes, celles de la dernière fois (`e.repsDerniere`). Aucune : jamais une ligne sans reps, on passe au suivant.
        var reps = possede(repsHab, s) ? repsHab[s] : (typeof e.repsDerniere === 'function' ? e.repsDerniere(s) : null);
        if (!(reps >= 1)) continue;
        var voulu = Math.min(NOUVEAU_MAX, Math.max(NOUVEAU_MIN, possede(seriesHab, s) ? seriesHab[s] : NOUVEAU_MAX));
        var place = null;
        for (var i = 0; i < rs.length; i++) {
          var r = rs[i], n = null;
          for (var k = voulu; k >= NOUVEAU_MIN; k--) if (permis(s, k, v, r)) { n = k; break; }
          if (n === null) continue;
          var etage = etageDe(m);
          var meme = etage === null || r.exercices.some(function (x) {
            return primaires(x.exercise_slug).some(function (mm) { return etageDe(mm) === etage; });
          });
          if (meme && (!place || taille(r) < place.taille)) place = { taille: taille(r), n: n, r: r };
        }
        if (!place) continue;
        // 20/11/2026 (MOTEUR §9.41 delta, I250) — un exercice que le coach ajoute : il en CHOISIT les chauffes (`chauffes_du_coach`), aucune
        // ligne n'est écrite. Une routine déduite garde les siennes (le nombre que la personne a tapé, même 0 : « aucune »).
        place.r.exercices.push({ exercise_slug: s, series: place.n, reps: reps, chauffes: 0, chauffes_du_coach: true });
        journal.push({ type: 'exercice', motif: motif, muscle: m, routine: place.r.nom, exercise_slug: s,
                       series: place.n, reps: reps });
        return true;
      }
      return false;
    };

    // G4 — combler les muscles sous leur cible, le plus grand écart d'abord (à égalité : l'ordre de `MUSCLES`).
    var bloques = {};
    for (var t = 0; t < TOURS; t++) {
      var v = volumeSemaine();
      var manque = cibles.filter(function (m) { return !bloques[m] && v[m] < cible[m] - ECART; });
      if (!manque.length) break;
      manque = trier(manque, function (a, b) {
        var ea = -(cible[a] - v[a]), eb = -(cible[b] - v[b]);
        return ea < eb ? -1 : (ea > eb ? 1 : MUSCLES.indexOf(a) - MUSCLES.indexOf(b));
      });
      var m0 = manque[0];
      if (!(uneSerie(m0, v, 'habitude') || unExercice(m0, v, 'habitude'))) bloques[m0] = true;
    }

    // G5 — au moins autant de tirage que de poussée (séries directes, les définitions de la relecture), par les mêmes
    // gestes, pour le grand dorsal puis le haut du dos (C).
    var tiragePoussee = function () {
      var tp = { tirage: 0, poussee: 0 };
      rs.forEach(function (r) {
        r.exercices.forEach(function (x) {
          if (estTirage(ficheDu(cat, x.exercise_slug))) tp.tirage += total(x);
          if (estPoussee(x.exercise_slug, cat)) tp.poussee += total(x);
        });
      });
      return tp;
    };
    for (var u = 0; u < (refus.tirage ? 0 : TOURS); u++) {
      var tp = tiragePoussee();
      if (tp.tirage >= tp.poussee) break;
      var v2 = volumeSemaine();
      if (!TIRAGE.some(function (m) { return uneSerie(m, v2, 'tirage') || unExercice(m, v2, 'tirage'); })) break;
    }

    var vf = volumeSemaine(), tpf = tiragePoussee();
    // 25/12/2026 — ce qu'une zone en priorité N'A PAS reçu, avec sa cause : `seche` (elle protège, elle n'ajoute pas), `absente` (aucun de ses muscles n'a d'habitude lisible, donc pas de cible),
    // `haut` (déjà à son plus haut volume), `place` (rien ne tenait). Une zone que la personne a elle-même refusée ici (« Retirer ») n'y est pas : elle le sait.
    var prioritesSansAjout = Semaine.ZONES.filter(function (z) {
      return contient(prio, z.cle) && !z.muscles.some(function (m) { return contient(refusMuscles, m) || journal.some(function (j) { return j.muscle === m; }); });
    }).map(function (z) {
      var vises = z.muscles.filter(function (m) { return possede(cible, m); });
      return { zone: z.cle, cause: seche ? 'seche' : !vises.length ? 'absente' : vises.every(function (m) { return vf[m] >= cible[m] - ECART; }) ? 'haut' : 'place' };
    });
    return {
      routines: rs.map(function (r) { return { nom: r.nom, exercices: r.exercices }; }),
      journal: journal,
      priorites: prioritesSansAjout,
      // Un muscle retiré n'a pas de cible : il n'y est pas (66D).
      sous_habitude: MUSCLES.filter(function (m) { return possede(cible, m) && vf[m] < cible[m] - ECART; }),
      tirage: tpf.tirage,
      poussee: tpf.poussee
    };
  }

  // Les séries de chaque muscle dans des séances écrites (`[{ exercices: [{ exercise_slug, series }] }]`), par LE compte de la semaine (`Semaine.sommeDesSeries`) : le même que
  // l'habitude à laquelle on les compare (`volumeDuCoach`). Deux comptes différents feraient croire un muscle déjà plein.
  function seriesParMuscle(routines, cat) {
    return racine.THSemaine.sommeDesSeries([].concat.apply([], routines.map(function (r) {
      return liste(r.exercices).map(function (x) { return { exo: ficheDu(cat, x.exercise_slug), n: racine.THModele.seriesDeLaLigne(x) }; });
    })));
  }

  // UNE SÉANCE DIFFÉRENTE N'EST PAS UNE SÉANCE PAR SEMAINE : A et B alternées trois fois par semaine se font chacune une fois et demie. `par_semaine` : lu dans le carnet
  // (`aUnHistorique`). Rend combien de séances par semaine ses séances reconnues font, répétitions comprises.
  function rythmeDe(deduit) {
    return Math.round(liste(deduit).reduce(function (t, r) { return t + (r.cochee === false ? 0 : Number(r.par_semaine) || 0); }, 0));
  }

  // LES INVARIANTS DU COMPLÉMENT (§5 quater.3) : V1 rien n'est retiré ; V2 aucune habileté ajoutée ; V3 aucune barre
  // lourde ajoutée ; V4 aucune séance au-delà de sa taille habituelle + 2 (sauf si elle l'était déjà) ; V5 aucun muscle
  // poussé au-dessus de son plus haut volume par un ajout ; V6 aucun muscle poussé au-dessus du plafond de séries par un ajout. Rend la liste des fautes (vide : le complément tient).
  function verifierComplement(entree, sortie) {
    var totalDe = racine.THModele.seriesDeLaLigne, e = entree || {}, s = sortie || {}, cat = e.catalogue || {}, vol = e.volume || {}, hab = e.habitudes || {};
    var fautes = [];
    var avant = {};
    liste(e.deduit).forEach(function (r) {
      var a = {};
      liste(r.exercices).forEach(function (x) { a[x.exercise_slug] = totalDe(x); });
      avant[r.nom] = a;
    });
    liste(s.routines).forEach(function (r) {
      var a = possede(avant, r.nom) ? avant[r.nom] : {};
      liste(r.exercices).forEach(function (x) {
        var deja = possede(a, x.exercise_slug);
        if (deja && totalDe(x) < a[x.exercise_slug]) fautes.push('V1 une série retirée');
        if (!deja && (ficheDu(cat, x.exercise_slug) || {}).habilete) fautes.push('V2 une habileté ajoutée');
        if (!deja && estBarreLourde(x.exercise_slug, cat)) fautes.push('V3 une barre lourde ajoutée');
      });
      var total = liste(r.exercices).reduce(function (t, x) { return t + totalDe(x); }, 0);
      var avantTotal = Object.keys(a).reduce(function (t, k) { return t + a[k]; }, 0);
      if (total > Math.max(avantTotal, hab.taille_de_seance + MARGE_SEANCE)) fautes.push('V4 une séance au-delà de sa taille + 2');
    });
    var total = seriesParMuscle(liste(s.routines), cat), total0 = seriesParMuscle(liste(e.deduit).filter(function (r) {
      return r.cochee || liste(s.journal).some(function (j) { return j.type === 'reprise' && j.routine === r.nom; });
    }), cat);
    MUSCLES.forEach(function (m) {
      var f = vol[m], tot = total[m] || 0, tot0 = total0[m] || 0;
      if (f && tot > Math.max(f.max, tot0) + 1e-9) fautes.push('V5 ' + m + ' au-dessus de son plus haut volume');
      // V6 (13/12/2026) — le plafond borne l'AJOUT : jamais plus haut que le plafond, sauf ce que la personne faisait déjà.
      if (f && tot > Math.max(plafondDeLAjout(m, e.priorites, (e.profil || {}).phase === 'seche'), tot0) + 1e-9) fautes.push('V6 ' + m + ' au-dessus du plafond');
    });
    return fautes;
  }

  // ══ LA FIN DU GÉNÉRATEUR (66D, QUESTIONNAIRE-COACH-V2 §5 quater.4-5) ══════════════════════════════════════════
  //
  // Trois fonctions pures à la suite de `completer`, sous la garde (`GARDEES`) : `ranger` (G6, l'ordre), `associer`
  // (G7, les supersets) et `habiller` (une ligne déduite devient une place de l'aperçu) ; puis `changementsDeLApercu`,
  // les lignes de « Ce que j'ai changé ». La référence est `tests/unit/fixtures/gen66d.py` (Claude.ai, 10/10/2026) ;
  // ses seize cas, `cas-66d-generateur.json`, sont rejoués à l'identique par `tests/unit/v2-generateur-fin.test.js`.
  // Elles lisent les définitions existantes : le polyarticulaire et la sortie (`Moteur.estPolyarticulaire`,
  // `Moteur.aDesMuscles`), la durée (`Moteur.dureeEstimee`, le repos du superset `Moteur.DUREE_PAR_DEFAUT`), la barre
  // lourde, le tirage et la poussée (ci-dessus), le motif (`motifDe`), le nom d'un muscle (`Semaine.libelleMuscle`).

  // G6 — LE RANG d'un exercice (NSCA, C) : sa place dans `ROLES` — une barre lourde 0 (P), un polyarticulaire 1 (S),
  // une isolation 2 (I), le tronc 3 (T : seul principal, les abdominaux) ; une sortie (cardio) n'a pas de rang (`null`).
  function rangDe(slug, cat) {
    var Moteur = racine.THMoteur, f = ficheDu(cat, slug) || {};
    var prim = liste(f.muscles_primaires);
    var s = { prim: prim, sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) };
    if (!Moteur.aDesMuscles(s)) return null;
    if (estBarreLourde(slug, cat)) return ROLES.indexOf('P');
    if (prim.length === 1 && prim[0] === TRONC) return ROLES.indexOf('T');
    return ROLES.indexOf(Moteur.estPolyarticulaire(s) ? 'S' : 'I');
  }

  // `ranger(entree)` — `{ routines, journal, catalogue }`. On ne réordonne pas les séances d'une personne : seul un
  // exercice AJOUTÉ (journal `exercice`, dans l'ordre du journal) se place avant le premier exercice, à partir du 2e,
  // de rang strictement plus grand que le sien (une sortie, à partir du 2e, compte comme la fin) ; aucun : à la fin.
  // Le premier exercice de la séance reste le premier. Rend les routines `[{ nom, exercices }]`.
  function ranger(entree) {
    var e = entree || {}, cat = e.catalogue || {};
    var rs = liste(e.routines).map(function (r) {
      return { nom: r.nom, exercices: liste(r.exercices).map(function (x) { return Object.assign({}, x); }) };
    });
    liste(e.journal).forEach(function (j) {
      if (j.type !== 'exercice') return;
      var r = rs.filter(function (x) { return x.nom === j.routine; })[0];
      if (!r) return;
      var k0 = -1;
      for (var k = 0; k < r.exercices.length && k0 < 0; k++) if (r.exercices[k].exercise_slug === j.exercise_slug) k0 = k;
      if (k0 < 0) return;
      var l = r.exercices.splice(k0, 1)[0];
      var mien = rangDe(l.exercise_slug, cat);
      var pos = r.exercices.length;
      for (var k2 = 1; k2 < r.exercices.length; k2++) {
        var autre = rangDe(r.exercices[k2].exercise_slug, cat);
        if (autre === null || autre > mien) { pos = k2; break; }
      }
      r.exercices.splice(pos, 0, l);
    });
    return rs;
  }

  // G7 — LES PAIRES ANTAGONISTES (Zhang, Weakley et al. 2025, S ; les paires du même muscle font baisser le volume) :
  // tirage et poussée (les définitions de la relecture), biceps et triceps, quadriceps et ischio-jambiers, au premier
  // principal.
  var PAIRES = [['tirage', 'poussee'], ['biceps', 'triceps'], ['quadriceps', 'ischios']];
  var ISCHIOS = 'ischio_jambiers', QUADRICEPS = 'quadriceps';

  function familleAntagoniste(slug, cat) {
    var f = ficheDu(cat, slug) || {}, prim = liste(f.muscles_primaires);
    if (estTirage(f)) return 'tirage';
    if (estPoussee(slug, cat)) return 'poussee';
    if (contient(prim, 'biceps')) return 'biceps';
    if (contient(prim, 'triceps')) return 'triceps';
    if (contient(prim, QUADRICEPS) && !contient(prim, ISCHIOS)) return 'quadriceps';
    if (contient(prim, ISCHIOS) && !contient(prim, QUADRICEPS)) return 'ischios';
    return null;
  }
  // Deux exercices à muscles opposés : la SEULE lecture, pour `associer` et pour le raccourci (`Moteur.raccourcirRoutine`, étape 4).
  function opposes(a, b, cat) {
    var fa = familleAntagoniste(a, cat), fb = familleAntagoniste(b, cat);
    return PAIRES.some(function (p) { return (p[0] === fa && p[1] === fb) || (p[0] === fb && p[1] === fa); });
  }

  // 23/12/2026 — jamais dans une paire du coach : un exercice dont la fiche dit qu'il charge le bas du dos (rowing penché, soulevé roumain, split
  // squat…). Le dos y tient la position : enchaîné sans repos, c'est lui qui lâche d'abord. Une prudence de l'app (convention), lue dans les
  // muscles du catalogue, jamais dans un nom ; la personne peut toujours grouper ces exercices elle-même.
  function chargeLeBasDuDos(slug, cat) {
    var f = ficheDu(cat, slug) || {};
    return [f.muscles_primaires, f.muscles_secondaires, f.muscles_stabilisateurs].some(function (l) { return contient(liste(l), BAS_DU_DOS); });
  }

  // 25/12/2026 — les deux places qui ne s'enchaînent jamais, à la barre, aux haltères ou à la machine : le squat et le développé couché, les deux gros mouvements que les coachs lus
  // laissent seuls (contrôle I313, `Construction.valider`, qui lit la même liste).
  var PLACES_SEULES = ['squat', 'couche'];
  // La place, c'est le PREMIER exercice de ce mouvement dans la séance. Un second (le couché aux haltères après le couché à la barre) est un exercice de complément : il peut
  // s'enchaîner. `rang` : où la ligne se tiendrait (absent : là où elle est).
  function tientUnePlaceSeule(lignes, k, rang) {
    var motif = lignes[k].motif, avant = lignes.slice(0, rang === undefined ? k : rang);
    return contient(PLACES_SEULES, motif) && !avant.some(function (l, i) { return i !== k && l.motif === motif; });
  }

  // Q41 (Aurélien, 16/12) — deux postes souvent côte à côte en salle : les poulies. Une convention de salle, jamais une règle d'entraînement : elle
  // départage seulement des paires d'antagonistes d'économie égale, et la personne sépare la paire si sa salle est faite autrement.
  var POSTES_VOISINS = ['poulie'];
  function coteACote(a, b, cat) {
    var ea = (ficheDu(cat, a) || {}).equipement;
    return contient(POSTES_VOISINS, ea) && ea === (ficheDu(cat, b) || {}).equipement;
  }

  // 23/12/2026 — LES PAIRES QUE LE COACH NE POSE JAMAIS : les paires séparées (`profiles.supersets.refus`, `[[a, b, raison?]]`) et les mouvements en priorité. UNE lecture, pour
  // `associer`, le raccourci, « J'ai peu de temps » et l'aperçu du programme.
  // Rend `(a, b) => 'separee' | 'priorite' | 'loin' | null` : 'separee' = la personne a séparé CETTE paire (par ses deux slugs, jamais le nom de la séance) ;
  // 'priorite' (25/12/2026) = l'un des deux est un MOUVEMENT qu'elle met en avant (les tractions, une des quatre barres) : il se fait seul, avec tout son repos. Une priorité de
  // muscle, elle, s'enchaîne avec son opposé ;
  // 'loin' = elle a dit « trop loin » pour une paire qui demande les deux MÊMES types de matériel que celle-ci (le catalogue connaît le type, pas
  // le poste dans la salle). Une raison absente ou « pas envie » n'écarte que la paire elle-même.
  function separationsDesPaires(cat, refus, priorites) {
    var cle = racine.THProfil.clePaire;
    var mouvements = liste(priorites).filter(function (p) { return p === 'tractions' || BARRES.some(function (b) { return b[0] === p; }); });
    var separees = {}, loin = {};
    liste(refus).forEach(function (p) {
      separees[cle(p[0], p[1])] = true;
      if (p[2] === 'trop_loin') {
        var ea = (ficheDu(cat, p[0]) || {}).equipement, eb = (ficheDu(cat, p[1]) || {}).equipement;
        if (ea && eb) loin[cle(ea, eb)] = true;
      }
    });
    return function (a, b) {
      if (separees[cle(a, b)]) return 'separee';
      if (mouvements.length && exemptsDesPriorites([a, b], mouvements, cat).length) return 'priorite';
      var ea = (ficheDu(cat, a) || {}).equipement, eb = (ficheDu(cat, b) || {}).equipement;
      return ea && eb && loin[cle(ea, eb)] ? 'loin' : null;
    };
  }

  // `associer(entree)` — `{ routines, structures, cible_min, catalogue, refus_paires: [[séance, a, b]] }`. Les
  // `structures` sont celles que l'app calcule pour la routine telle qu'elle sera créée : elles se LISENT. Seulement
  // quand le temps manque (`cible_min` non nulle) : tant que l'estimation d'une séance dépasse la cible, la paire
  // permise qui économise le plus (le premier membre perd son repos, `séries × (repos − repos du superset)`), à
  // égalité la plus proche, puis la plus haute ; le second membre remonte juste après le premier. Permise : deux
  // antagonistes de même classe, ni le premier exercice ni le premier polyarticulaire de la séance (son repos de
  // 180 s), ni un gros mouvement à la barre (le développé incliné compris), ni la place du squat ou du couché (`tientUnePlaceSeule`), ni un exercice qui charge le bas du dos (V12), ni une habileté, ni une sortie, mesurés en charge × reps ou en reps, chacun dans une
  // seule paire, aucun des deux dans une paire retirée (dans SA séance). Aucune : la séance reste telle quelle (le
  // raccourci joue ensuite, inchangé). Rend `{ routines (chaque ligne avec `groupe_superset`), journal }`.
  // 23/12/2026 — `supersets: 'oui'` (la personne l'a demandé à la création du programme, `profiles.supersets`) : mêmes paires permises, mais SANS
  // attendre que le temps manque (V7 amendé : un superset demandé est un choix, pas une réponse au manque de temps) ; `'non'` : aucune paire nouvelle
  // (les habituelles se gardent) ; `null` : le manque de temps décide. `refus_stables` : voir `separationsDesPaires`. Le journal dit `aucune_paire`
  // quand « oui » ne trouve rien (jamais forcé).
  function associer(entree) {
    var Moteur = racine.THMoteur;
    var REPOS_SUPERSET = Moteur.DUREE_PAR_DEFAUT.reposSuperset;
    var e = entree || {}, cat = e.catalogue || {}, cible = e.cible_min;
    var sansCible = cible === null || cible === undefined;
    var refuse = {};
    liste(e.refus_paires).forEach(function (p) { liste(p).slice(1).forEach(function (s) { refuse[p[0] + '\u0000' + s] = true; }); });
    // 23/12/2026 — « Enchaîner des exercices ? » (`profiles.supersets`) : `e.supersets` vaut 'oui' (la personne veut des paires : le coach les
    // propose sans attendre que le temps manque), 'non' (aucune paire nouvelle, les habituelles se gardent) ou `null` (pas répondu : le manque de
    // temps décide, comme avant). `e.refus_stables` : les paires séparées, par leurs DEUX slugs (jamais le nom de la séance), avec une raison
    // facultative ; « trop loin » écarte aussi les paires qui demandent les deux MÊMES types de matériel (le catalogue ne connaît pas le poste).
    var explicite = e.supersets === 'oui', ferme = e.supersets === 'non';
    var separation = separationsDesPaires(cat, e.refus_stables, e.priorites);
    var structures = liste(e.structures);
    var sortie = [], journal = [];
    liste(e.routines).forEach(function (r, ir) {
      // 266 — une paire HABITUELLE (`superset_habituel`) garde son groupe : elle n'est pas `apte`, ne compte pas parmi celles du manque
      // de temps, et se défait seulement si la personne l'a refusée (`refus_paires`) ou si elle n'est plus deux lignes contiguës.
      var lignes = liste(r.exercices).map(function (x) {
        return (x.superset_habituel || e.garder) && x.groupe_superset !== null && x.groupe_superset !== undefined ? Object.assign({}, x)
          : Object.assign({}, x, { groupe_superset: null });
      });
      var habituels = {};
      lignes.forEach(function (x, k) { if (x.superset_habituel) (habituels[x.groupe_superset] = habituels[x.groupe_superset] || []).push(k); });
      Object.keys(habituels).forEach(function (g) {
        var ks = habituels[g];
        var tient = ks.length === 2 && ks[1] === ks[0] + 1 && !ks.some(function (k) { return refuse[r.nom + '\u0000' + lignes[k].exercise_slug]; });
        if (tient) return;
        ks.forEach(function (k) { lignes[k].groupe_superset = null; delete lignes[k].superset_habituel; });
      });
      var plusHaut = 0;
      lignes.forEach(function (x) { if (x.groupe_superset > plusHaut) plusHaut = x.groupe_superset; });
      var S = liste(structures[ir]).map(function (x) { return Object.assign({}, x); });
      if ((sansCible && !explicite) || ferme) { sortie.push(Object.assign({}, r, { exercices: lignes })); return; }
      var premier = null;
      for (var p0 = 0; p0 < S.length && premier === null; p0++) if (Moteur.estPolyarticulaire(S[p0])) premier = S[p0].slug;
      var groupe = plusHaut, avant = Moteur.dureeEstimee(S, e.parSerie), aJoue = false;
      var apte = function (k) {
        var x = lignes[k], s = x.exercise_slug, f = ficheDu(cat, s) || {};
        return k !== 0 && s !== premier && !refuse[r.nom + '\u0000' + s] && x.groupe_superset === null &&
          !grosALaBarre(s, cat) && !tientUnePlaceSeule(lignes, k) && !chargeLeBasDuDos(s, cat) && !f.habilete && contient(MESURES_COMBLABLES, f.mesure) && Moteur.aDesMuscles(S[k]) &&
          familleAntagoniste(s, cat) !== null && S[k].repos !== null && S[k].repos !== undefined;
      };
      var ecarteesDeLoin = 0;
      while (explicite || Moteur.dureeEstimee(S, e.parSerie) > cible * 60) {
        var meilleur = null;
        for (var i = 0; i < lignes.length; i++) {
          if (!apte(i)) continue;
          for (var j = i + 1; j < lignes.length; j++) {
            if (!apte(j)) continue;
            if (!opposes(lignes[i].exercise_slug, lignes[j].exercise_slug, cat) || tientUnePlaceSeule(lignes, j, i + 1)) continue;
            if (Moteur.estPolyarticulaire(S[i]) !== Moteur.estPolyarticulaire(S[j])) continue;
            var sep = separation(lignes[i].exercise_slug, lignes[j].exercise_slug);
            if (sep === 'separee' || sep === 'priorite') continue;
            if (sep === 'loin') { ecarteesDeLoin += 1; continue; }
            var gain = (S[i].tr || 0) * (S[i].repos - REPOS_SUPERSET);
            if (gain <= 0) continue;
            // La plus grosse économie, à égalité deux postes souvent côte à côte (Q41), puis la plus proche, puis la plus haute.
            var cote = coteACote(lignes[i].exercise_slug, lignes[j].exercise_slug, cat) ? 1 : 0;
            if (!meilleur || gain > meilleur.gain || (gain === meilleur.gain && (cote > meilleur.cote || (cote === meilleur.cote &&
                (j - i < meilleur.j - meilleur.i || (j - i === meilleur.j - meilleur.i && i < meilleur.i)))))) {
              meilleur = { i: i, j: j, gain: gain, cote: cote };
            }
          }
        }
        if (!meilleur) break;
        var a = meilleur.i, b = meilleur.j;
        groupe += 1;
        var lb = lignes.splice(b, 1)[0], sb = S.splice(b, 1)[0];
        lignes.splice(a + 1, 0, lb); S.splice(a + 1, 0, sb);
        lignes[a].groupe_superset = lignes[a + 1].groupe_superset = groupe;
        S[a].repos = null;
        aJoue = true;
        journal.push({ type: 'superset', routine: r.nom, a: lignes[a].exercise_slug, b: lignes[a + 1].exercise_slug,
                       gain_s: meilleur.gain });
      }
      if (aJoue) journal.push({ type: 'duree', routine: r.nom, de_s: avant, a_s: Moteur.dureeEstimee(S, e.parSerie) });
      // « Oui » sans aucune paire valable : on le DIT (jamais forcé) ; et si « trop loin » en a écarté, on dit que c'est lui.
      if (explicite && !aJoue) journal.push({ type: 'aucune_paire', routine: r.nom, ecartees_trop_loin: ecarteesDeLoin });
      sortie.push(Object.assign({}, r, { exercices: lignes }));
    });
    return { routines: sortie, journal: journal };
  }

  // 266 — I148 : la variante à pause. Une ligne à pause n'existe qu'en objectif Force, jamais pour un débutant, jamais sur une place lourde,
  // toujours avec un `lien` dont la principale est la barre correspondante. Rend les fautes.
  function verifierPauses(entree, routines) {
    var e = entree || {}, fautes = [];
    var rts = liste(routines);
    rts.forEach(function (rt, r) {
      liste(rt.exercices).forEach(function (l) {
        if (!estUnePause(l.exercise_slug)) return;
        var nom = 'I148 ' + (rt.nom || r) + ' : ' + l.exercise_slug;
        if (e.objectif !== 'force') fautes.push(nom + ' hors de l’objectif Force');
        if (racine.THProfil.estDebutant(e)) fautes.push(nom + ' pour un débutant');
        if (l.lourd) fautes.push(nom + ' sur une place lourde');
        var principale = l.lien ? rts.some(function (rt2) {
          return liste(rt2.exercices).some(function (x) { return x !== l && x.lien === l.lien && x.exercise_slug === barreDeLaPause(l.exercise_slug) && !estUnePause(x.exercise_slug); });
        }) : false;
        if (!l.lien || !principale) fautes.push(nom + ' sans sa barre pour principale (lien ' + l.lien + ')');
      });
    });
    return fautes;
  }

  // LES INVARIANTS DES SUPERSETS (§5 quater.4 bis) : V6 aucune ligne changée (exercice, séries, reps) ; V7 une paire
  // est de deux exercices contigus, et aucune sans cible ; V8 jamais un gros mouvement à la barre ; V9 toujours deux antagonistes ;
  // V12 (23/12/2026) jamais un exercice qui charge le bas du dos ; V13 (25/12/2026) jamais un mouvement en priorité.
  // ══ 266 (MOTEUR §9.22 ter, décision d'Aurélien du 07/11/2026 ; Kassiano 2022, 8 études : varier de façon planifiée, pas au hasard) ══
  // UN ACCESSOIRE QUI CHANGE AU DÉBUT D'UN BLOC. Pur. Réglages de l'app (dits comme tels à la personne) : 8 semaines de suite, aucune
  // hausse du record depuis 6 semaines, 2 cartes par bloc.
  var VARIATION_SEMAINES = 8, VARIATION_SANS_RECORD_JOURS = 42, VARIATION_PAR_BLOC = 2;
  // 17/12/2026 (Q-transition, décision d'Aurélien) — LE DÉBUTANT : la MÊME carte, sans bloc. Son unité n'est plus le bloc (il n'en a pas)
  // mais une fenêtre de 28 jours : la réponse se range sous `debutant-N` comme sous l'identifiant d'un bloc, et « Plus tard » revient
  // à la fenêtre suivante. Il la reçoit à n'importe quel jour, seulement pour une marche de plus (un poly-articulaire, au matériel du
  // rang suivant de `ECHELLE_DU_MATERIEL`, jamais une poussée à plat aux haltères) ; 8 semaines de suite, stagnation ou non (la machine
  // sert à capter le geste, décision d'Aurélien du 17/12 ; Schwanbeck 2020 : machines puis haltères à 5 semaines, mêmes gains) : les 6 sans record
  // ne valent que pour les autres.
  var VARIATION_DEBUTANT_JOURS = 28;
  // 26/12/2026 — « CHANGER CET EXERCICE ? » REFUSÉ 4 FOIS (`Moteur.habitudeDesGestes`), quel que soit le moment où le coach l'a demandé (début de bloc, fenêtre du débutant,
  // point des 8 semaines) : il ne le propose plus. L'ordre de ces moments n'est pas écrit : un seul « Changer » suffit à laisser la question ouverte.
  function changementArrete(reponses, slug) {
    var dites = Object.keys(reponses || {}).map(function (w) { return (reponses[w] || {})[slug]; }).filter(Boolean);
    return dites.indexOf('changer') < 0 && racine.THMoteur.habitudeDesGestes(dites.map(function (r) { return r === 'garder' ? '-' : null; })) === 'jamais';
  }
  function changementsArretes(reponses) {
    var vus = {};
    Object.keys(reponses || {}).forEach(function (w) { Object.keys(reponses[w] || {}).forEach(function (s) { vus[s] = true; }); });
    return Object.keys(vus).filter(function (s) { return changementArrete(reponses, s); }).sort();
  }
  function fenetreDuDebutant(jour) {
    return 'debutant-' + Math.floor(Math.round((new Date(jour + 'T12:00:00Z') - new Date('1970-01-01T12:00:00Z')) / 86400000) / VARIATION_DEBUTANT_JOURS);
  }
  var POURQUOI_VARIATION = 'Rien ne montre que changer d’exercice fasse gagner plus de muscle : en 10 semaines, 70 femmes ont progressé pareil, en variant ou non (Kassiano 2025). ' +
    'Huit semaines et six sans record sont des réglages de l’app. Rien ne change sans toi, et « Annuler » défait le changement.';
  var POURQUOI_MARCHE = 'Les deux travaillent les mêmes muscles : c’est la marche suivante, pas un meilleur exercice. ' +
    'Les huit semaines sont un réglage de l’app, et rien ne change sans toi. « Plus tard » me fait te le redire dans quatre semaines.';
  var DETAIL_VARIATION = ' Changer d’accessoire ne fait pas perdre de muscle et redonne parfois de l’envie ; les barres ne changent pas.';

  var POURQUOI_PETITS = 'Changer ne fait ni gagner ni perdre de muscle. Des pratiquants qui changent ont un peu plus envie de s’entraîner ' +
    '(Baz-Valle 2019, une petite étude). « La moitié au plus » est un repère de l’app, pas une règle prouvée.';

  function joursEntre(a, b) {      // jours civils « AAAA-MM-JJ » : b − a
    return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000);
  }
  // Le matériel dit à la personne : l'article et le mot (`Profil.equipementDit`, la table des libellés du matériel).
  function materielDit(fiche) { return racine.THProfil.equipementDit(fiche && fiche.equipement); }

  // `e` : `{ bloc, jour, routines: [{ id, exercices: [{ exercise_slug }] }], catalogue, profil, faits: { slug: { semaines, derniereHausse,
  // faitDans12Mois } }, reponses (`cartes_semaine.variation`), petits (`cartes_semaine.petits_exercices`), carnet }`.
  // Pour le débutant : le matériel de la variante est le rang SUIVANT de l'échelle (jamais de côté, jamais deux marches), et ce n'est pas
  // une poussée sur le pectoral aux haltères (les installer seul, couché, est le risque ; la machine protégeait l'échec).
  // Une marche de plus : le matériel d'un cran au-dessus, OU la première marche d'une échelle de figures quand l'exercice n'en est pas
  // une (le tirage à la poulie → la traction assistée, machine ou élastique : même geste, le poids du corps en plus, une aide qui se règle).
  // La carte mène de la machine à la charge libre (décision du 17/12/2026) et s'arrête là : ni la Smith après les haltères, ni la barre.
  var MARCHE_LA_PLUS_HAUTE = ECHELLE_DU_MATERIEL.haltere;
  function marcheDePlus(f, g, frere) {
    var Modele = racine.THModele;
    var premiereMarche = frere === true && Modele.rangDeLEchelle(f) === null && Modele.rangDeLEchelle(g) === 1;
    if (Modele.rangDeLEchelle(g) !== null && !premiereMarche) return false;   // une marche plus haute d'une échelle de figures n'est jamais « le matériel d'un cran au-dessus »
    if (!premiereMarche && (rangDeLEchelle(g.equipement) !== rangDeLEchelle(f.equipement) + 1 || rangDeLEchelle(g.equipement) > MARCHE_LA_PLUS_HAUTE)) return false;
    return !(g.equipement === 'haltere' && contient(liste(g.muscles_primaires), 'pectoraux'));
  }

  // L'EXERCICE QUI PREND LA PLACE au changement de bloc, parmi `slugs` : l'ordre de « Remplacer » (T02 Q28 A, X08, UNE fonction), le plus
  // récemment fait puis le rang du coach. Lu par « Changer un accessoire » et « Changer des petits exercices ». `faits[slug]` : `{ faitDans12Mois, derniere }`.
  // 24/12/2026 (écart 7.3) — un exercice qui charge le muscle étiré ne se change d'office que pour un autre qui le fait aussi ; sans lui, rien n'est proposé (« Remplacer »,
  // que la personne ouvre, montre toujours tout).
  function premierRemplacant(cat, slug, profil, faits, candidats) {
    var connus = {}, M = racine.THModele;
    var slugs = M.estAccentAllonge(cat[slug]) ? candidats.filter(function (v) { return M.estAccentAllonge(cat[v]); }) : candidats;
    slugs.forEach(function (v) { if (faits[v] && faits[v].faitDans12Mois) connus[v] = { date: faits[v].derniere }; });
    var tete = racine.THSeance.exercicesProposes(slugs, cat, connus, null, null, null, rangDuRemplacant(cat, slug, profil))[0];
    return tete ? tete.slug : null;
  }
  // Un exercice que le coach met dans ses programmes : il figure dans une de ses listes (`MOTIFS`).
  function estAuProgrammeDuCoach(slug) {
    return Object.keys(MOTIFS).some(function (m) { return contient(MOTIFS[m], slug); });
  }

  // 25/12/2026 (specs/deltas/2026-12-25-programme-de-ceux-qui-s-entrainent.md) — CE QUE LE COACH PEUT METTRE D'OFFICE à la place d'un exercice : un exercice que la personne a fait dans les 12 mois ou que le
  // coach met dans ses programmes (ses listes, ou une marche de ses échelles), jamais un exercice qu'elle vient de quitter (sinon la carte la ramène d'un bloc à l'autre). « Remplacer », qu'elle ouvre elle-même, montre toujours tout.
  // `reponses` : `cartes_semaine.variation` ; `petits` : `cartes_semaine.petits_exercices`.
  function exercicesQuittes(reponses, petits) {
    var quittes = {};
    Object.keys(reponses || {}).forEach(function (w) {
      Object.keys(reponses[w] || {}).forEach(function (slug) { if (reponses[w][slug] === 'changer') quittes[slug] = true; });
    });
    Object.keys(petits || {}).forEach(function (w) { liste(petits[w]).forEach(function (slug) { quittes[slug] = true; }); });
    return quittes;
  }
  // 26/12/2026 — `qui` : jamais ce que le coach ne met pas d'office pour cette personne (`Modele.pasDOffice`), sauf déjà fait.
  function proposableDOffice(cat, v, faits, quittes, qui) {
    var fait = !!(faits && faits[v] && faits[v].faitDans12Mois);
    return !possede(quittes, v) && !racine.THModele.pasDOffice(v, qui, ficheDu(cat, v), fait) && (fait || estAuProgrammeDuCoach(v) || racine.THModele.rangDeLEchelle(ficheDu(cat, v)) !== null);
  }
  // Ce qui est déjà joué dans ce bloc (ou cette fenêtre) : les places prises et les muscles servis. Une réponse compte, « Garder » comprise ; sinon chaque réponse ouvre une carte de plus. Le débutant
  // garde aussi ses changements de la fenêtre d'avant : les 28 jours sont fixes, deux marches la veille et deux le lendemain en feraient quatre d'un coup.
  // Les petits exercices changés à la fin du bloc d'avant sont rangés sous CE bloc : ils entrent dans le nouveau, ils y prennent leurs places.
  function dejaJouees(e, fenetre, debutant) {
    var toutes = e.reponses || {}, ici = Object.keys(toutes[fenetre] || {}), avant = debutant ? toutes[fenetreDuDebutant(racine.THMoteur.ajouterJours(e.jour, -VARIATION_DEBUTANT_JOURS))] || {} : {};
    var slugs = ici.concat(Object.keys(avant).filter(function (s) { return avant[s] === 'changer' && ici.indexOf(s) < 0; })), muscles = {};
    liste((e.petits || {})[e.bloc && e.bloc.precedent]).forEach(function (s) { if (slugs.indexOf(s) < 0) slugs.push(s); });
    slugs.forEach(function (s) { var m = liste((ficheDu(e.catalogue || {}, s) || {}).muscles_primaires)[0]; if (m) muscles[m] = true; });
    return { places: Math.max(0, VARIATION_PAR_BLOC - slugs.length), muscles: muscles };
  }

  // UN ACCESSOIRE ET CE QUI PREND SA PLACE, la règle commune de la carte du bloc et du point des 8 semaines : jamais une barre lourde, un exercice du bloc, une priorité ni un geste
  // d'habileté ; un frère d'un AUTRE matériel, sinon un cousin ; même mesure, faisable, hors du dossier. `x` : l'entrée de `variationsDuBloc` ; `admisEnPlus(slug, v)` : une condition
  // de plus sur le remplaçant. Rend une fonction `slug -> { vers, muscle }` ou `null`.
  function remplacantDUnAccessoire(x, admisEnPlus) {
    var Modele = racine.THModele, Profil = racine.THProfil, cat = x.catalogue || {}, profil = x.profil || {}, faits = x.faits || {}, bloc = x.bloc;
    var priorites = Profil.prioritesDe(profil), ecartes = Profil.ecartesDe(profil), quittes = exercicesQuittes(x.reponses, x.petits), qui = Profil.quiPourLeCoach(profil, x.jour ? new Date(x.jour + 'T00:00:00') : null);
    var permis = faisable(cat, profil.materiel, {}, Profil.barreTractionDe(profil)), dansLeDossier = {};
    liste(x.routines).forEach(function (rt) { liste(rt.exercices).forEach(function (l) { dansLeDossier[l.exercise_slug] = true; }); });
    return function (slug) {
      var f = ficheDu(cat, slug) || {}, muscle = liste(f.muscles_primaires)[0];
      if (estBarreLourde(slug, cat) || contient(liste(bloc && bloc.exercices), slug) || contient(priorites, slug)) return null;
      if (f.habilete || f.mesure !== 'charge_reps' || !muscle) return null;
      var admis = function (v) {
        var g = ficheDu(cat, v) || {};
        if (admisEnPlus && !admisEnPlus(slug, v)) return false;
        return g.mesure === f.mesure && !g.habilete && permis(v) && !contient(ecartes, v) && !possede(dansLeDossier, v) && proposableDOffice(cat, v, faits, quittes, qui);
      };
      var freres = Modele.freresDe(cat, slug).filter(function (v) { return (ficheDu(cat, v) || {}).equipement !== f.equipement && admis(v); });
      var vers = premierRemplacant(cat, slug, profil, faits, freres.length ? freres : Modele.cousinsDe(cat, slug).filter(admis));
      return vers ? { vers: vers, muscle: muscle } : null;
    };
  }

  // 25/12/2026 (delta « le point des huit semaines ») — LE CHANGEMENT PROPOSÉ AU POINT : le premier candidat (`THPoint.relire`, le plus longtemps à plat d'abord) qui a un remplaçant.
  // `retour` : l'exercice d'avant, quand le changement du dernier point n'a rien donné ; il revient tel quel s'il est encore faisable. Rend `{ slug, vers, routines, retour }` ou `null`.
  function changementAuPoint(e) {
    var Profil = racine.THProfil, x = e || {}, cat = x.catalogue || {}, profil = x.profil || {}, rts = liste(x.routines);
    var pour = remplacantDUnAccessoire(x), permis = faisable(cat, profil.materiel, {}, Profil.barreTractionDe(profil));
    var ou = function (slug) { return rts.filter(function (rt) { return liste(rt.exercices).some(function (l) { return l.exercise_slug === slug; }); }).map(function (rt) { return rt.id; }); };
    var cs = liste(x.candidats);
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], ici = ou(c.slug);
      if (!ici.length || changementArrete(x.reponses, c.slug)) continue;
      if (c.retour && permis(c.retour) && !contient(Profil.ecartesDe(profil), c.retour) && !ou(c.retour).length) return { slug: c.slug, vers: c.retour, routines: ici, retour: true };
      var r = pour(c.slug);
      if (r) return { slug: c.slug, vers: r.vers, routines: ici, retour: false };
    }
    return null;
  }

  function variationsDuBloc(e) {
    var Modele = racine.THModele, Profil = racine.THProfil, Moteur = racine.THMoteur;
    var x = e || {}, cat = x.catalogue || {}, profil = x.profil || {}, bloc = x.bloc, faits = x.faits || {};
    var rts = liste(x.routines);
    var debutant = Profil.estDebutant(profil);
    if (x.carnet || (!bloc && !debutant)) return [];
    if (!debutant) {
      var k = Moteur.semaineDuBloc(bloc, x.jour);
      if (k === null || k > 1) return [];
    }
    var fenetre = debutant ? fenetreDuDebutant(x.jour) : bloc.id;
    var reponses = x.reponses && x.reponses[fenetre] ? x.reponses[fenetre] : {};
    var jouees = dejaJouees(x, fenetre, debutant);
    if (!jouees.places) return [];
    // Le débutant : une marche de force seulement.
    var remplacant = remplacantDUnAccessoire(x, debutant ? function (slug, v) { return marcheDePlus(ficheDu(cat, slug) || {}, ficheDu(cat, v) || {}, contient(Modele.freresDe(cat, slug), v)); } : null);
    var dansLeDossier = {}, uniques = [];
    rts.forEach(function (rt) {
      liste(rt.exercices).forEach(function (l) {
        if (!possede(dansLeDossier, l.exercise_slug)) { dansLeDossier[l.exercise_slug] = []; uniques.push(l.exercise_slug); }
        if (dansLeDossier[l.exercise_slug].indexOf(rt.id) < 0) dansLeDossier[l.exercise_slug].push(rt.id);
      });
    });
    var candidats = [];
    uniques.forEach(function (slug) {
      var f = ficheDu(cat, slug) || {};
      if (debutant && (f.echelle || !Moteur.estPolyarticulaire({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) }))) return;   // une marche de force : ni une figure, ni une isolation
      var fait = faits[slug];
      if (!fait || !(fait.semaines >= VARIATION_SEMAINES)) return;
      if (!debutant && fait.derniereHausse && !(joursEntre(fait.derniereHausse, x.jour) > VARIATION_SANS_RECORD_JOURS)) return;
      if (possede(reponses, slug)) return;
      if (changementArrete(x.reponses, slug)) return;
      var r = remplacant(slug), vers = r && r.vers, muscle = r && r.muscle;
      if (!r || possede(jouees.muscles, muscle)) return;
      candidats.push({ slug: slug, vers: vers, muscle: muscle, semaines: fait.semaines, derniereHausse: fait.derniereHausse || null });
    });
    // Un par muscle principal, deux au plus, la plus longue série d'abord.
    candidats.sort(function (a, b) { return b.semaines - a.semaines || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0); });
    var pris = {}, sortie = [];
    candidats.forEach(function (c) {
      if (sortie.length >= jouees.places || possede(pris, c.muscle)) return;
      pris[c.muscle] = true;
      var f = ficheDu(cat, c.slug) || {}, v = ficheDu(cat, c.vers) || {};
      var base = Modele.nomCourt(f.nom), baseV = Modele.nomCourt(v.nom);
      var record = c.derniereHausse ? 'sans record depuis ' + Math.floor(joursEntre(c.derniereHausse, x.jour) / 7) + ' semaines' : 'sans record';
      var titre, garder, sur;
      if (base !== '' && base === baseV) {
        var m1 = materielDit(f), m2 = materielDit(v);
        titre = base.charAt(0).toUpperCase() + base.slice(1) + ' : ' + m1[1] + ' → ' + m2[1] + ' ?';
        garder = 'Garder ' + m1[0] + (m1[0] === 'l’' ? '' : ' ') + m1[1];
        sur = m1[0] + (m1[0] === 'l’' ? '' : ' ') + m1[1];
      } else {
        titre = Modele.nomParle(f.nom) + ' → ' + baseV + ' ?';
        garder = 'Garder ' + base;
        sur = base;
      }
      if (debutant) {
        sortie.push({ slug: c.slug, vers: c.vers, muscle: c.muscle, semaines: c.semaines, etiquette: 'UNE MARCHE DE PLUS',
          titre: 'Tu fais ' + Modele.nomParle(f.nom) + ' depuis ' + c.semaines + ' semaines.',
          detail: 'Je te propose ' + Modele.nomParle(v.nom) + (v.charge === 'assistance' ? '. Tu règles l’aide, puis tu la baisses peu à peu.' : '. La charge sera à retrouver.'),
          changer: 'Essayer', garder: 'Plus tard', pourquoi: POURQUOI_MARCHE, routines: dansLeDossier[c.slug].slice() });
        return;
      }
      sortie.push({ slug: c.slug, vers: c.vers, muscle: c.muscle, semaines: c.semaines, etiquette: 'NOUVEAU BLOC', titre: titre,
        detail: c.semaines + ' semaines sur ' + sur + ', ' + record + '.' + DETAIL_VARIATION,
        changer: 'Changer', garder: garder, pourquoi: POURQUOI_VARIATION, routines: dansLeDossier[c.slug].slice() });
    });
    return sortie;
  }

  // ══ CHANGER DES PETITS EXERCICES (23/12/2026, T02 Q29, maquette validée ; delta 2026-12-23-changer-des-petits-exercices) ══
  // À la fin d'un bloc, la personne échange les isolations dont elle a envie : rien n'est coché, rien ne s'impose. Baz-Valle 2019 : varier ne
  // change pas le muscle et entretient l'envie. « La moitié au plus » et « une fois par bloc » sont des conventions de l'app (garder des repères).
  // Pur. `e` : `{ bloc, routines: [{ id, exercices }], catalogue, profil, faits (comme `variationsDuBloc`), refus (paires séparées), reponses et petits (ce que la personne a quitté), deja }`.
  // Rend `null` quand il n'y a rien à changer (le lien ne s'affiche pas), sinon `{ exercices: [{ slug, vers, nom, versNom, routines }], max }` et ses mots.
  function memesMuscles(f, g) {
    return liste(f.muscles_primaires).slice().sort().join() === liste(g.muscles_primaires).slice().sort().join();
  }
  function petitsExercicesAChanger(e) {
    var Modele = racine.THModele, Profil = racine.THProfil, Moteur = racine.THMoteur;
    var x = e || {}, cat = x.catalogue || {}, profil = x.profil || {}, bloc = x.bloc, faits = x.faits || {}, rts = liste(x.routines);
    if (!bloc || x.deja || Profil.estDebutant(profil)) return null;
    var priorites = Profil.prioritesDe(profil), ecartes = Profil.ecartesDe(profil);
    var permis = faisable(cat, profil.materiel, {}, Profil.barreTractionDe(profil)), separation = separationsDesPaires(cat, x.refus), quittes = exercicesQuittes(x.reponses, x.petits),
      qui = Profil.quiPourLeCoach(profil, x.jour ? new Date(x.jour + 'T00:00:00') : null);
    var isolation = function (f) {
      return Moteur.estIsolation({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) });
    };
    var ou = {}, ordre = [], pris = {};
    rts.forEach(function (rt) {
      liste(rt.exercices).forEach(function (l) {
        if (!possede(ou, l.exercise_slug)) { ou[l.exercise_slug] = []; ordre.push(l.exercise_slug); }
        if (!contient(ou[l.exercise_slug], rt.id)) ou[l.exercise_slug].push(rt.id);
      });
    });
    // La place garde ce qui l'entoure : le superset (la règle de la création, plus les paires que la personne a séparées) et la dégressive.
    var gardeSaPlace = function (slug, v) {
      return rts.every(function (rt) {
        var lignes = liste(rt.exercices).map(function (l) {
          return { exercise_slug: l.exercise_slug === slug ? v : l.exercise_slug, groupe_superset: l.groupe_superset, change: l.exercise_slug === slug, series: l.series };
        });
        var separee = lignes.some(function (a) {
          return a.change && a.groupe_superset !== null && a.groupe_superset !== undefined && lignes.some(function (b) {
            return b !== a && b.groupe_superset === a.groupe_superset && separation(v, b.exercise_slug) !== null;
          });
        });
        var avant = lignes.map(function (l) { return l.groupe_superset; });
        accorderLesSupersets(cat, lignes);
        return !separee && lignes.every(function (l, i) {
          if (!l.change) return true;
          var degressive = liste(l.series).some(function (se) { return se.type_serie === 'degressive'; });
          return l.groupe_superset === avant[i] && !(degressive && !contient(Modele.MATERIEL_QUI_CHARGE, (ficheDu(cat, v) || {}).equipement));
        });
      });
    };
    var exercices = [];
    ordre.forEach(function (slug) {
      var f = ficheDu(cat, slug) || {};
      if (f.mesure !== 'charge_reps' || f.habilete || !isolation(f) || estBarreLourde(slug, cat)) return;
      if (contient(liste(bloc.exercices), slug) || contient(priorites, slug)) return;
      // Les frères et la famille ensemble, rangés par la règle unique ; ce que la personne n'a jamais fait vient des listes du coach.
      var voisins = Modele.freresDe(cat, slug).concat(Modele.cousinsDe(cat, slug));
      var vers = premierRemplacant(cat, slug, profil, faits, voisins.filter(function (v) {
        var g = ficheDu(cat, v) || {};
        return proposableDOffice(cat, v, faits, quittes, qui) && g.mesure === f.mesure && !g.habilete && isolation(g) && memesMuscles(f, g) && permis(v) && !contient(ecartes, v) &&
          !possede(ou, v) && !possede(pris, v) && gardeSaPlace(slug, v);
      }));
      if (!vers) return;
      pris[vers] = true;
      exercices.push({ slug: slug, vers: vers, nom: Modele.nommer(cat, slug), versNom: Modele.nommer(cat, vers), routines: ou[slug].slice() });
    });
    if (!exercices.length) return null;
    var max = Math.max(1, Math.floor(exercices.length / 2));
    return { exercices: exercices, max: max, lien: 'Changer des petits exercices', titre: 'Changer des petits exercices',
      aide: (exercices.length > 1 ? 'La moitié au plus, pour garder des repères. ' : '') + 'Même muscle, même nombre de séries. La nouvelle charge se trouve à la première séance.',
      garder: 'Garder', changer: 'Changer', valider: 'Changer', toutGarder: 'Garder tout', pourquoi: POURQUOI_PETITS };
  }
  // Le compte sous la liste, dit à chaque toucher.
  function compteDesPetits(n, max) {
    return n + (n > 1 ? ' changements' : ' changement') + ' sur ' + max + (max > 1 ? ' possibles.' : ' possible.');
  }

  // I145 — jamais une barre lourde, un exercice du bloc ou une priorité ; au plus un par muscle et `VARIATION_PAR_BLOC` au total, ceux déjà répondus compris ; la
  // variante est un frère ou un cousin, de même mesure, faisable, hors du dossier ; aucune carte après la 1re semaine du bloc.
  // I146 — aucune carte pour un exercice déjà répondu dans CE bloc, aucune en carnet ni pour un débutant. Rend les fautes.
  function verifierVariations(entree, sortie) {
    var Modele = racine.THModele, Profil = racine.THProfil, Moteur = racine.THMoteur;
    var x = entree || {}, cat = x.catalogue || {}, profil = x.profil || {}, bloc = x.bloc, vs = liste(sortie), fautes = [];
    if (!vs.length) return fautes;
    var rts = liste(x.routines), dossier = {};
    rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { dossier[l.exercise_slug] = true; }); });
    var permis = faisable(cat, profil.materiel, {}, Profil.barreTractionDe(profil));
    var priorites = Profil.prioritesDe(profil), muscles = {};
    var debutant = Profil.estDebutant(profil), fenetre = debutant ? fenetreDuDebutant(x.jour) : (bloc && bloc.id);
    var reponses = fenetre && x.reponses && x.reponses[fenetre] ? x.reponses[fenetre] : {};
    var jouees = dejaJouees(x, fenetre, debutant), quittes = exercicesQuittes(x.reponses, x.petits);
    if (vs.length > jouees.places) fautes.push('I145 plus de ' + VARIATION_PAR_BLOC + ' variations dans un bloc, réponses comprises');
    if (bloc && !debutant) {
      var k = Moteur.semaineDuBloc(bloc, x.jour);
      if (k === null || k > 1) fautes.push('I145 une variation hors de la 1re semaine du bloc');
    }
    if (x.carnet) fautes.push('I146 une variation en « Juste un carnet »');
    vs.forEach(function (v) {
      var nom = v.slug + ' → ' + v.vers;
      if (estBarreLourde(v.slug, cat)) fautes.push('I145 ' + nom + ' : une barre lourde');
      if (bloc && contient(liste(bloc.exercices), v.slug)) fautes.push('I145 ' + nom + ' : un exercice du bloc');
      if (contient(priorites, v.slug)) fautes.push('I145 ' + nom + ' : une priorité');
      if (possede(muscles, v.muscle) || possede(jouees.muscles, v.muscle)) fautes.push('I145 ' + nom + ' : deux variations pour ' + v.muscle);
      muscles[v.muscle] = true;
      var f = ficheDu(cat, v.slug) || {}, g = ficheDu(cat, v.vers) || {};
      if (!contient(Modele.freresDe(cat, v.slug), v.vers) && !contient(Modele.cousinsDe(cat, v.slug), v.vers)) fautes.push('I145 ' + nom + ' : ni un frère ni un cousin');
      if (g.mesure !== f.mesure) fautes.push('I145 ' + nom + ' : une autre mesure');
      if (debutant && !marcheDePlus(f, g, contient(Modele.freresDe(cat, v.slug), v.vers))) fautes.push('I146 ' + nom + ' : pas une marche de plus pour un débutant');
      if (!permis(v.vers)) fautes.push('I145 ' + nom + ' : hors de Ma salle');
      if (possede(dossier, v.vers)) fautes.push('I145 ' + nom + ' : déjà dans le dossier');
      if (!proposableDOffice(cat, v.vers, x.faits, quittes, Profil.quiPourLeCoach(x.profil, x.jour ? new Date(x.jour + 'T00:00:00') : null))) fautes.push('I145 ' + nom + ' : un exercice quitté, ou hors des programmes du coach et jamais fait');
      if (possede(reponses, v.slug)) fautes.push('I146 ' + nom + ' : déjà répondu dans ce bloc');
    });
    return fautes;
  }

  // 266 (QUESTIONNAIRE §5 quater.5) — LES PHRASES DU SUPERSET HABITUEL : le titre et le détail de la carte du coach sous la paire.
  // Le VRAI compte (`n` séances sur les `m` dernières où les deux paraissent), jamais arrondi : « 4 fois sur tes 7 dernières séances ».
  function phrasesDuSupersetHabituel(n, m) {
    var fois = n === 1 ? '1 fois' : n + ' fois';
    var sur = m === 1 ? 'ta dernière séance' : 'tes ' + m + ' dernières séances';
    return ['En superset, comme tu les fais d\u2019habitude.', 'Tu les as enchaînées ' + fois + ' sur ' + sur + '.'];
  }

  function verifierAssociation(entree, sortie) {
    var e = entree || {}, s = sortie || {}, cat = e.catalogue || {};
    var fautes = [];
    var cles = function (r) {
      return liste(r && r.exercices).map(function (x) { return JSON.stringify([x.exercise_slug, x.series, x.reps]); }).sort();
    };
    var avant = liste(e.routines), apres = liste(s.routines);
    for (var ir = 0; ir < Math.min(avant.length, apres.length); ir++) {
      var r = apres[ir];
      if (JSON.stringify(cles(avant[ir])) !== JSON.stringify(cles(r))) fautes.push('V6 une ligne changée');
      var g = {}, ordre = [], habituelles = 0;
      liste(r.exercices).forEach(function (x, k) {
        var gs = x.groupe_superset;
        if (gs === null || gs === undefined) return;
        if (!possede(g, gs)) { g[gs] = []; ordre.push(gs); }
        g[gs].push(k);
      });
      ordre.forEach(function (gs) {
        var ks = g[gs];
        if (ks.length !== 2 || ks[1] !== ks[0] + 1) { fautes.push('V7 une paire non contiguë'); return; }
        var a = r.exercices[ks[0]].exercise_slug, b = r.exercices[ks[1]].exercise_slug;
        // 266 — V10 : une paire HABITUELLE (V7 « sans cible » et V9 ne s'y appliquent pas) : deux isolations sans principal commun,
        // contiguës (ci-dessus), enchaînées dans n >= 4 séances et dans plus de la moitié des m dernières.
        var ha = r.exercices[ks[0]].superset_habituel, hb = r.exercices[ks[1]].superset_habituel;
        if (ha || hb) {
          habituelles += 1;
          var Mo = racine.THMoteur, fa = ficheDu(cat, a) || {}, fb = ficheDu(cat, b) || {};
          var iso = function (f) { return Mo.estIsolation({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) }); };
          var commun = liste(fa.muscles_primaires).some(function (m) { return contient(liste(fb.muscles_primaires), m); });
          if (!ha || !hb || ha.n !== hb.n || ha.m !== hb.m || !iso(fa) || !iso(fb) || commun ||
              !(ha.n >= ((racine.THRoutines && racine.THRoutines.DEDUIT.seancesMin) || 4)) || !(2 * ha.n > ha.m)) fautes.push('V10 un superset habituel qui ne tient pas');
          return;
        }
        if (grosALaBarre(a, cat) || grosALaBarre(b, cat)) fautes.push('V8 un gros mouvement à la barre en superset');
        if (chargeLeBasDuDos(a, cat) || chargeLeBasDuDos(b, cat)) fautes.push('V12 un exercice qui charge le bas du dos en superset');
        if (!opposes(a, b, cat)) fautes.push('V9 une paire non antagoniste');
      });
      // V7 amendé (23/12/2026) : « Oui » à « Enchaîner des exercices ? » est un choix, pas une réponse au manque de temps.
      if ((e.cible_min === null || e.cible_min === undefined) && e.supersets !== 'oui' && ordre.length > habituelles) fautes.push('V7 un superset sans manque de temps');
      // V11 (23/12/2026) : « Non », ou une paire que la personne a séparée : le coach n'en pose aucune (les habituelles se gardent).
      if (e.supersets === 'non' && ordre.length > habituelles) fautes.push('V11 un superset alors que la personne a dit non');
      // V13 (25/12/2026) : un mouvement en priorité n'est dans aucune paire du coach.
      var sepV = separationsDesPaires(cat, e.refus_stables, e.priorites);
      ordre.forEach(function (gs) {
        var ks = g[gs];
        if (ks.length !== 2 || r.exercices[ks[0]].superset_habituel) return;
        var raison = sepV(r.exercices[ks[0]].exercise_slug, r.exercices[ks[1]].exercise_slug);
        if (raison) fautes.push(raison === 'priorite' ? 'V13 un mouvement en priorité dans une paire' : 'V11 une paire que la personne a séparée');
      });
    }
    return fautes;
  }

  // `habiller(catalogue, ligne, entree)` — une ligne du programme déduit devient une place de l'aperçu (§5 quater.5),
  // comme celles du gabarit (`ligne()`) : `motif` = `motifDe`, `role` d'après le rang (une sortie : `null`), `barre_fixe`,
  // la charnière bornée — par les MÊMES définitions que `ligne()`. Ses séries et ses chauffes habituelles restent les siennes. Rien n'est modifié en place.
  function habiller(catalogue, l, entree) {
    var p = entree || {}, x = l || {}, slug = x.exercise_slug;
    var motif = motifDe(slug), rang = rangDe(slug, catalogue || {});
    var o = { exercise_slug: slug, motif: motif, role: rang === null ? null : ROLES.charAt(rang), series: x.series,
             reps: repsDeLaPlace(x.reps, motif), prioritaire: contient(liste(p.priorites), slug),
             barre_fixe: demandeUneBarreFixe(slug, (catalogue || {})[slug]), chauffes: x.chauffes || 0 };
    if (x.reculs > 0) { o.reculs = x.reculs; o.reps_recul = repsDeLaPlace(x.reps_recul, motif); }      // 24/12/2026 (écart 1.17) : les séries plus légères que la personne fait déjà
    // Le plafond de la charnière a ramené les deux aux mêmes reps (« 1 × 8 et 1 recul × 8 ») : ce ne sont plus des séries plus longues, ce sont des séries égales.
    if (o.reculs > 0 && !(o.reps_recul > o.reps)) { o.series += o.reculs; delete o.reculs; delete o.reps_recul; }
    if (x.chauffes_du_coach === true) o.chauffes_du_coach = true;      // 23/12/2026 (GEN-4) : un exercice que le coach ajoute garde sa marque
    // 266 — le superset que la personne fait déjà (`Routines.supersetsHabituels`) traverse l'habillage : son groupe et son compte.
    if (x.superset_habituel) {
      o.groupe_superset = x.groupe_superset === undefined ? null : x.groupe_superset;
      o.superset_habituel = { n: x.superset_habituel.n, m: x.superset_habituel.m };
    }
    return o;
  }

  // 25/12/2026 — LES PAIRES POSÉES PAR LE COACH, lues sur les séances FINIES (`[{ routine, a, b }]`) : celles d'`associer`, de la table et du raccourci, sans distinguer d'où elles
  // viennent. Pas une paire habituelle (la personne la fait déjà, elle a sa propre carte).
  function pairesDuCoach(routines) {
    var paires = [];
    liste(routines).forEach(function (rt) {
      liste(rt.exercices).forEach(function (b, k, tous) {
        var a = tous[k - 1];
        if (a && enchaines(a, b) && !b.superset_habituel) paires.push({ routine: rt.nom, a: a.exercise_slug, b: b.exercise_slug });
      });
    });
    return paires;
  }
  function groupeDe(l) { return l && l.groupe_superset !== null && l.groupe_superset !== undefined ? l.groupe_superset : null; }
  function enchaines(a, b) { return groupeDe(a) !== null && groupeDe(a) === groupeDe(b); }

  // Les paires du coach suivent les séparations de la personne, SUR les séances affichées (ses retouches restent) : une paire de `paires` séparée se défait, une paire qui ne
  // l'est plus se refait, le second exercice juste après le premier (comme `associer`). `separation` : `separationsDesPaires`. Rend des routines neuves.
  function accorderAuxSeparations(routines, paires, separation) {
    return liste(routines).map(function (rt) {
      var ex = liste(rt.exercices).map(function (l) { return Object.assign({}, l); });
      liste(paires).forEach(function (p) {
        var a = ex.filter(function (l) { return l.exercise_slug === p.a; })[0], b = ex.filter(function (l) { return l.exercise_slug === p.b; })[0];
        if (p.routine !== rt.nom || !a || !b) return;
        if (separation(p.a, p.b)) { if (enchaines(a, b)) a.groupe_superset = b.groupe_superset = null; return; }
        if (groupeDe(a) !== null || groupeDe(b) !== null) return;
        ex.splice(ex.indexOf(b), 1);
        ex.splice(ex.indexOf(a) + 1, 0, b);
        a.groupe_superset = b.groupe_superset = Math.max.apply(null, ex.map(function (l) { return Number(groupeDe(l)) || 0; })) + 1;
      });
      return Object.assign({}, rt, { exercices: ex });
    });
  }

  // 02/01/2027 — LES SUPERSETS DE L'APERÇU, CHACUN DANS SA SÉANCE (delta `2027-01-02-supersets-dans-leur-seance.md`) : l'écran lit ce qui suit, il ne décide rien.
  // `e` : `{ choix, paires (`pairesDuCoach`, et celles que la personne vient de défaire, `defaite: true`), cartes (les routines telles qu'affichées), separees: [[a, b, raison?]],
  // derniere: [a, b, séance] | null (le dernier geste), nommer, gainDe }`. Rend `{ phrase, paires }` ; `phrase` : pour le haut de l'écran, ou `null`. Une entrée de `paires` :
  // `{ id, routine, k, etat, titre, detail, boutons, question }`, où `k` est un rang dans la séance :
  // 'ensemble' : deux lignes voisines enchaînées, la première en `k` ; 'separes' : deux lignes encore voisines, la première en `k`, et le même cadre, éteint ;
  // 'note' : séparées et plus voisines (ou l'une est partie avec la limite de temps) : une ligne sous l'exercice `k`.
  // « Non » : rien. Une paire séparée autrefois et absente du programme ne se dit pas ici (elle s'efface dans « Ce que le coach a retenu »).
  function supersetsDeLApercu(e) {
    var x = e || {}, nom = x.nommer || function (s) { return s; }, cle = racine.THProfil.clePaire;
    if (x.choix === 'non') return { phrase: null, paires: [] };
    var bas = function (t) { t = String(t); return t.charAt(0).toLowerCase() + t.slice(1); };
    var raisons = { pas_envie: 'pas envie', trop_loin: 'trop loin' };
    var sorties = [], ensemble = 0, prises = {};
    var exercicesDe = function (seance) { return liste((liste(x.cartes).filter(function (r) { return r && r.nom === seance; })[0] || {}).exercices); };
    var rangDans = function (ex, slug) { return ex.map(function (l) { return l.exercise_slug; }).indexOf(slug); };
    liste(x.paires).forEach(function (p) {
      var ex = exercicesDe(p.routine), k = rangDans(ex, p.a);
      if (k < 0 || !ex[k + 1] || ex[k + 1].exercise_slug !== p.b || !enchaines(ex[k], ex[k + 1])) return;
      ensemble += 1;
      // Les minutes sont celles de la séance TELLE QU'AFFICHÉE (`x.gainDe`, la même estimation que partout), arrondies vers le bas ; sous la minute, on ne les dit pas.
      var mn = Math.floor((typeof x.gainDe === 'function' ? Number(x.gainDe(p.routine, p.a, p.b)) || 0 : 0) / 60);
      sorties.push({ id: p.routine + ':' + cle(p.a, p.b), routine: p.routine, k: k, etat: 'ensemble', titre: 'Superset', detail: mn >= 1 ? '≈ ' + mn + ' min de moins' : null,
                     boutons: [{ cle: 'separer:' + p.routine + ':' + p.a + ':' + p.b, libelle: 'Les séparer' }], question: null });
    });
    liste(x.separees).forEach(function (p) {
      var c = cle(p[0], p[1]), seances = [];
      liste(x.paires).forEach(function (q) { var ex = exercicesDe(q.routine);
        if (cle(q.a, q.b) === c && seances.indexOf(q.routine) < 0 && ex.length && (q.defaite || rangDans(ex, q.a) >= 0 && rangDans(ex, q.b) >= 0)) seances.push(q.routine);
      });
      // Séparée avant ce programme : la première séance qui porte les deux, celle où « Remettre » la referait.
      if (!seances.length) {
        var la = liste(x.cartes).filter(function (r) { var ex = liste(r && r.exercices); return rangDans(ex, p[0]) >= 0 && rangDans(ex, p[1]) >= 0; })[0];
        if (la) seances.push(la.nom);
      }
      seances.forEach(function (seance) {
        var ex = exercicesDe(seance), ka = rangDans(ex, p[0]), kb = rangDans(ex, p[1]), haut = Math.min(ka, kb), d = x.derniere;
        var s = { id: seance + ':' + c, routine: seance, k: haut, etat: 'separes', titre: 'Séparés', detail: null, boutons: [{ cle: 'remettre:' + p[0] + ':' + p[1], libelle: 'Remettre' }],
                  question: raisons[p[2]] ? { texte: 'C’est noté : ' + raisons[p[2]] + '.', boutons: [] }
                    : d && d[2] === seance && cle(d[0], d[1]) === c ? { texte: 'Pourquoi ? (facultatif)',
                      boutons: [{ cle: 'raison:pas_envie', libelle: 'Pas envie' }, { cle: 'raison:trop_loin', libelle: 'Trop loin' }] } : null };
        var voisins = ka >= 0 && kb >= 0 && Math.abs(ka - kb) === 1 && groupeDe(ex[ka]) === null && groupeDe(ex[kb]) === null;
        if (voisins && !prises[seance + ':' + ka] && !prises[seance + ':' + kb]) prises[seance + ':' + ka] = prises[seance + ':' + kb] = true;
        else {
          s.etat = 'note';
          s.titre = nom(p[0]) + ' et ' + bas(nom(p[1])) + ' : séparés';
          s.k = ka >= 0 && kb >= 0 ? Math.max(ka, kb) : ex.length - 1;
          if (ex[s.k + 1] && enchaines(ex[s.k], ex[s.k + 1])) s.k += 1;      // jamais entre les deux lignes d'une autre paire
        }
        sorties.push(s);
      });
    });
    // « Oui » et aucune paire : on le dit, jamais forcé. Une paire que la personne fait déjà (266) se voit dans sa séance, une paire séparée aussi : pas de « aucune paire » à côté.
    var phrases = [];
    if (x.choix === 'oui' && ensemble === 0) {
      if (liste(x.cartes).some(function (r) { return liste(r && r.exercices).some(function (l) { return !!l.superset_habituel; }); })) phrases.push('Je garde les paires que tu fais déjà. Je n’en ai pas d’autre à te proposer.');
      else if (!sorties.length) phrases.push('Je n’ai trouvé aucune paire qui convienne à tes séances : elles restent comme elles sont.');
      if (liste(x.separees).some(function (p) { return p[2] === 'trop_loin'; })) phrases.push('Les paires qui demandent les mêmes types de matériel que ta réponse « trop loin » sont écartées.');
    }
    return { phrase: phrases.join(' ') || null, paires: sorties };
  }

  // « CE QUE J'AI CHANGÉ » (§5 quater.5) — des faits, sans « parce que » (VOIX). `journalCompl` : celui de
  // `completer` ; `refus` : `{ muscles, reprises, tirage, paires: [[séance, a, b]] }` (`paires` : les paires HABITUELLES séparées ; celles
  // du coach se disent dans leur séance, `supersetsDeLApercu`) ; `nommer(slug)`. Rend `[{ cle, texte, retire }]` : les changements dans l'ordre des journaux (les séries de
  // plus d'un même exercice, pour une même clé et une même séance, en une ligne : `de` le premier, `a` le dernier),
  // puis chaque clé refusée en une ligne `retire` — muscles, reprises, tirage, paires. Clés : `muscle:<muscle>`,
  // `tirage`, `reprise:<séance>`, `paire:<séance>:<a>:<b>`. Le second nom d'une phrase prend sa minuscule (maquette v2).
  //
  // 66D bis — `cartes` : les routines que montrent les cartes (après le raccourci de la durée et les voisins fondus).
  // LES NOMBRES D'UNE LIGNE SONT CEUX DE LA CARTE (VOIX : un libellé ne contredit jamais son chiffre) : un ajout dit
  // ses séries restantes, une série de plus `{de} → {séries restantes}` ; un changement que le raccourci a entièrement
  // repris (l'ajout absent de la carte, plus aucune série au-delà de `de`) ne se dit pas. Sans `cartes`, les nombres du journal.
  function changementsDeLApercu(journalCompl, refus, nommer, cartes) {
    var Semaine = racine.THSemaine;
    var rf = refus || {}, nom = nommer || function (s) { return s; };
    var avecCartes = cartes !== undefined && cartes !== null;
    var carteDe = function (seance) { return liste(cartes).filter(function (r) { return r && r.nom === seance; })[0] || null; };
    // Les séries d'un exercice dans la carte de sa séance (0 : il n'y est plus).
    var seriesDansLaCarte = function (seance, slug) {
      return liste((carteDe(seance) || {}).exercices).reduce(function (t, x) {
        return t + (x.exercise_slug === slug ? (Number(x.series) || 0) : 0);
      }, 0);
    };
    var bas = function (t) { t = String(t); return t.charAt(0).toLowerCase() + t.slice(1); };
    var cleDe = function (j) { return j.motif === 'tirage' ? 'tirage' : 'muscle:' + j.muscle; };
    var lignes = [], series = {};
    liste(journalCompl).forEach(function (j) {
      if (j.type === 'reprise') {
        lignes.push({ cle: 'reprise:' + j.routine, texte: j.routine + ' revient.', retire: false });
      } else if (j.type === 'serie') {
        var id = JSON.stringify([cleDe(j), j.routine, j.exercise_slug]);
        if (possede(series, id)) { series[id].a = j.a; return; }
        series[id] = { cle: cleDe(j), j: j, de: j.de, a: j.a };
        lignes.push(series[id]);
      } else if (j.type === 'exercice') {
        var n = avecCartes ? seriesDansLaCarte(j.routine, j.exercise_slug) : j.series;
        if (n <= 0) return;                                  // le raccourci l'a repris : rien à dire, rien à retirer
        var combien = j.reps === null || j.reps === undefined ? n + ' séries' : n + ' × ' + j.reps;
        lignes.push({ cle: cleDe(j), texte: nom(j.exercise_slug) + ' ' + combien + ' dans ' + j.routine + '.', retire: false });
      }
    });
    lignes = lignes.filter(function (l) {
      if (!l.j || !avecCartes) return true;
      l.a = seriesDansLaCarte(l.j.routine, l.j.exercise_slug);
      return l.a > l.de;                                      // plus aucune série au-delà de `de` : rien à dire
    }).map(function (l) {
      if (!l.j) return l;
      return { cle: l.cle, texte: nom(l.j.exercise_slug) + ' : ' + l.de + ' → ' + l.a + ' séries dans ' + l.j.routine + '.',
               retire: false };
    });
    liste(rf.muscles).forEach(function (m) {
      lignes.push({ cle: 'muscle:' + m, texte: Semaine.libelleMuscle(m) + ' : rien d\u2019ajouté.', retire: true });
    });
    liste(rf.reprises).forEach(function (n) {
      lignes.push({ cle: 'reprise:' + n, texte: n + ' ne revient pas.', retire: true });
    });
    if (rf.tirage) lignes.push({ cle: 'tirage', texte: 'Tirage : rien d\u2019ajouté.', retire: true });
    liste(rf.paires).forEach(function (p) {
      lignes.push({ cle: 'paire:' + p[0] + ':' + p[1] + ':' + p[2],
                    texte: nom(p[1]) + ' et ' + bas(nom(p[2])) + ' en séries classiques.', retire: true });
    });
    return lignes;
  }

  // ── 195-2 — LE DÉPART DE LA CALISTHÉNIE ───────────────────────────────────────────────────────────────────────────
  // Les quatre chiffres du questionnaire (`profiles.depart_calisthenie`) -> les marches où l'on commence. Table pure, la
  // maquette (31/10) : aucun calcul, aucune décision de séance (le générateur et le plan la lisent). Un chiffre inconnu
  // (`null`, « Je ne sais pas ») -> une marche prudente, ajustée en deux séances par le moteur. Les slugs sont ceux du catalogue.
  // 26/12/2026 (table validée par Aurélien, elle remplace celle du 31/10) : zéro ou pas de réponse aux tractions et aux dips part AVEC une aide, la descente seule quand aucune aide n'est
  // possible ; les pompes suivent la même table que les autres buts (`VERSIONS_DE_DEPART`).
  // `e` : `{ qui, ok, faits, ecartes, debutant }`. Ce que le coach ne met pas d'office laisse sa place à son relais, le premier faisable (65 ans et plus : une aide, jamais la descente seule).
  // Une réponse (le squat sur une jambe, un nombre de tractions) est un choix : elle passe toujours.
  function departDeCalisthenie(d, e) {
    var x = d || {}, o = e || {}, M = racine.THModele;
    var n = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null; };
    var t = n(x.tractions), di = n(x.dips);
    var possible = function (s) { return !contient(o.ecartes, s) && (typeof o.ok !== 'function' || o.ok(s)); };
    var relaisDe = function (s) { return liste(M.RELAIS[s]).filter(possible)[0] || null; };
    var aide = function (s) { return faitsDe(o.faits, s) > 0 ? s : relaisDe(s) || s; };
    var departs = {
      tractions: t === null || t === 0 ? [aide('traction_negative'), 'rowing_inverse']
        : t <= 4 ? ['tractions', aide('traction_negative')]
        : t <= 11 ? ['tractions'] : ['tractions_leste'],
      pompes: VERSIONS_DE_DEPART.pousser[niveauDePousser(n(x.pompes), o.debutant === true)].slice(0, 1),
      dips: di === null || di === 0 ? [aide('dips_negatif')] : di <= 14 ? ['dips_torse'] : ['dips_torse_lestes'],
      jambes: x.pistol === true ? ['pistol_squat'] : ['split_squat_bulgare_poids_du_corps']
    };
    Object.keys(departs).forEach(function (k) {
      departs[k] = departs[k].map(function (s) {
        if (!M.pasDOffice(s, o.qui, null, (s === 'pistol_squat') || faitsDe(o.faits, s) > 0)) return s;
        return relaisDe(s);
      }).filter(function (s) { return s !== null; });
    });
    return departs;
  }

  // ── 195-3 — LE PROGRAMME DE CALISTHÉNIE ──────────────────────────────────────────────────────────────────────────────
  // Trois supersets — tirage + jambes, poussée + charnière, tirage + poussée — et, en tête, UNE figure (tête fraîche) sur au plus trois séances
  // (bras tendus : tendons du biceps et du coude, jamais plus de 3 jours par semaine). Chaque exercice est la MARCHE de la personne sur son échelle
  // (le catalogue : `echelle`, `echelle_rang`) : le plus haut rang déjà fait, sinon la marche de départ (`departDeCalisthenie`) ; jamais une
  // décision de charge (le plan décide). La forme de la semaine : `semaineDeCalisthenie`.
  var CAL_PAIRES = [
    [['cal_tirage', 'tractions'], ['cal_jambes', 'squat_poids_du_corps']],
    [['cal_poussee', 'dips_torse'], ['cal_charniere', 'pont_fessier']],
    [['cal_rowing', 'rowing_inverse'], ['cal_pompes', 'pompes']]
  ];
  var CAL_TRONC = ['cal_tronc', 'releves_suspendus'];
  // La Recommended Routine donne neuf exercices par séance, débutants compris : la limite du débutant de Muscle (4 à 6) ne vaut pas ici.
  var CAL_PLACES_MAX = 9;
  var CAL_SERIES = 3, CAL_REPS = 8, CAL_REPS_DEPART = 5, CAL_FIGURE_JOURS = 3, CAL_SEANCES_MAX = 6, CAL_SEANCES_SANS_ACCES = 4, CAL_FIGURE_SECONDES = 10, CAL_FIGURE_DEPART_S = 5, CAL_REPS_FIGURE = 3;
  var CAL_FIGURE_PAR_DEFAUT = 'front_lever', CAL_FIGURE_SANS_BASE = 'l_sit';
  var PHRASE_SANS_BARRE = 'Pour progresser en tirage, il te faut une barre ou des anneaux.';
  function marchesDeLEchelle(catalogue, echelle) {
    return racine.THModele.marchesTriees(catalogue || {}, echelle);
  }
  function faitsDe(faits, s) { return possede(faits, s) ? Number(faits[s]) || 0 : 0; }
  // La marche d'une échelle : `{ slug, depart }` ou `null`. Un exercice écarté ou impossible (barre) descend d'un rang.
  // 16/11/2026 (« Essayer la marche ») — `tenues` (`faits.marchesTenues`, l'entrée `marches_tenues`) : une marche n'est ACQUISE
  // que tenue (`Moteur.marcheTenue`) ; un essai raté ne fait pas monter le programme. Sans l'entrée (un appelant d'avant) : les faits.
  function marcheDeLaPersonne(catalogue, echelle, faits, departs, ecartes, ok, tenues, pris, qui) {
    var Mo = racine.THModele;
    var rungs = marchesDeLEchelle(catalogue, echelle);
    var libre = function (s) { return !contient(ecartes, s) && !possede(pris, s) && ok(s); };
    var acquises = tenues && typeof tenues === 'object' ? tenues : faits;
    var tienne = rungs.filter(function (f) { return faitsDe(acquises, f.slug) > 0 && libre(f.slug); })
      .sort(function (a, b) { return Mo.rangDeLEchelle(b) - Mo.rangDeLEchelle(a) || faitsDe(faits, b.slug) - faitsDe(faits, a.slug); })[0];
    if (tienne) return { slug: tienne.slug, depart: false };
    var d = liste(departs).filter(function (s) { return possede(catalogue, s) && libre(s); })[0];
    if (d) return { slug: d, depart: true };
    // la marche de départ écartée ou impossible : la plus facile qui reste sur l'échelle
    var reste = rungs.filter(function (f) { return libre(f.slug); });
    // 26/12/2026 : la plus facile n'est pas mise d'office à cette personne ; jamais une marche plus haute à la place (des dips complets au lieu de leur descente), l'appelant cherche ailleurs.
    var r = reste.filter(function (f) { return Mo.rangDeLEchelle(f) === Mo.rangDeLEchelle(reste[0]) && !Mo.pasDOffice(f.slug, qui, null, faitsDe(faits, f.slug) > 0); })[0];
    return r ? { slug: r.slug, depart: true } : null;
  }
  // 23/12/2026 — OÙ EN EST LA PERSONNE POUR UNE FIGURE, vu du programme : `Modele.ouEnEstPourFigure`, LA lecture du chat, avec les faits de tout l'historique
  // (`marches_faites`, `faits.faitsDesMarches`) et les chiffres du questionnaire. Sans `marches_faites` (un appelant d'avant), les séances de la fenêtre.
  function cheminDeLaFigure(catalogue, figure, p, libre) {
    var faits = p.faits || {}, tenues = p.marches_tenues && typeof p.marches_tenues === 'object' ? p.marches_tenues : faits;
    var lire = p.marches_faites ? function (s) { return possede(p.marches_faites, s) ? p.marches_faites[s] : null; }
      : function (s) { return faitsDe(faits, s) > 0 ? { date: null, reps: null, duree: null, tenue: faitsDe(tenues, s) > 0, meilleure: null } : null; };
    var vue = racine.THModele.ouEnEstPourFigure(catalogue, figure, lire, { depart: p.depart_calisthenie, libre: libre });
    return vue ? vue.chemins[0] : null;
  }
  function baseManquante(chemin) { return chemin ? chemin.colonnes.filter(function (c) { return !c.socle.acquise; }) : []; }
  // 14/12/2026 — les marches de la figure visée où la personne en est : `[fiches]`, une par jour de figure à tour de rôle, ou `[]` (rien de visé, figure
  // inconnue, rien de faisable, ou la base n'est pas encore là). 23/12/2026 (T02 Q38 B, décision d'Aurélien ; coachs : la Recommended Routine, Low) : LE SOCLE
  // D'ABORD. Une colonne sans sa base ne donne pas de marche : ses tractions, ses dips sont déjà dans chaque séance ; le programme le DIT (`phraseDeLaBase`).
  //   · une échelle à deux colonnes (le muscle-up) : l'étape de chaque colonne prête, puis le tronc ; au sommet, le sommet ;
  //   · une échelle à une colonne : la base là, la marche TENUE la plus haute, sinon la plus facile.
  function marchesViseesDe(catalogue, p, ecartes, ok) {
    var figure = p.figure_visee, Mo = racine.THModele;
    if (typeof figure !== 'string' || !figure) return [];
    var libre = function (s) { return ok(s) && !contient(ecartes, s); };
    var chemin = cheminDeLaFigure(catalogue, figure, p, libre);
    if (!chemin) return [];
    if (chemin.colonnes.some(function (c) { return c.marches.length > 0; })) {
      var etapes = chemin.etapes.filter(function (e) { return !e.socle; });
      if (!chemin.etapes.length && chemin.sommet) etapes = [chemin.sommet];
      // au choix (le négatif ou la transition) : la première ; à deux colonnes : les deux, à tour de rôle
      if (etapes.length && etapes[0].colonne === null) etapes = etapes.slice(0, 1);
      return etapes.map(function (e) { return catalogue[e.slug]; });
    }
    if (baseManquante(chemin).length) return [];
    // Le DÉPART sans donnée (14/12/2026) : `etapes` nomme les marches les plus faciles, en reps sans matériel d'abord ; pour des tenues, celles qui ont un SEUIL (la grenouille n'en a pas : la carte
    // « marche suivante » ne viendrait jamais ; la planche penchée, 20 s). Une marche tenue gagne toujours.
    var depart = chemin.etapes.filter(function (e) { return libre(e.slug); }).sort(function (a, b) {
      var ordre = function (e) { var x = catalogue[e.slug]; return (x.mesure === 'temps' ? 2 : 0) + (!x.equipement || x.equipement === 'aucun' ? 0 : 1); };
      return ordre(a) - ordre(b);
    }).map(function (e) { return e.slug; });
    var mc = marcheDeLaPersonne(catalogue, Mo.echelleDe(catalogue[(chemin.etapes[0] || chemin.sommet || {}).slug]), p.faits || {}, depart, ecartes, ok, p.marches_tenues);
    return mc && possede(catalogue, mc.slug) ? [catalogue[mc.slug]] : [];
  }
  // La phrase du programme quand la figure visée attend sa base ; `null` sinon. Elle ne cite que ce que le programme contient vraiment (`routines`).
  function phraseDeLaBase(catalogue, p, routines) {
    if (!p.figure_visee || p.plus65 === true || p.menager_prudent === true) return null;
    var chemin = cheminDeLaFigure(catalogue || {}, p.figure_visee, p);
    var posee = function (echelle) { return liste(routines).some(function (rt) { return liste(rt.exercices).some(function (l) { return racine.THModele.echelleDe((catalogue || {})[l.exercise_slug]) === echelle; }); }); };
    var manque = baseManquante(chemin).filter(function (c) { return posee(c.socle.echelle); });
    if (!manque.length) return null;
    var def = racine.THModele.LIENS_DE_FIGURES[p.figure_visee];
    return 'Tu vises ' + def.le + ' : on construit d\u2019abord la base, ' + racine.THModele.enumerer(manque.map(function (c) { return c.titre.toLowerCase(); })) + '.';
  }
  // 15/12/2026 — une échelle de SOUPLESSE (grand écart, `nature = 'mobilite'`, v2_162) a des marches en secondes comme une figure, mais ce n'est jamais la
  // figure du programme : une personne qui a fait « Grand Écart Facial » ne le voit pas prendre la place du front lever. Lu sur la fiche, aucun slug.
  // 23/12/2026 (T02 Q38, tranché) — LA FIGURE PAR DÉFAUT demande sa base elle aussi : sans les tractions du front lever (`LIENS_DE_FIGURES`), le L-sit.
  function figureDeLaPersonne(catalogue, p, ecartes, ok) {
    var faits = p.faits || {};
    var Mo = racine.THModele;
    var figs = Object.keys(catalogue || {}).map(function (s) { return catalogue[s]; })
      .filter(function (f) { return f && f.mesure === 'temps' && f.nature !== 'mobilite' && Mo.echelleDe(f) !== null && !Mo.estUneTenueDeForce(catalogue, f.slug) && ok(f.slug) && !contient(ecartes, f.slug); });
    var faite = figs.filter(function (f) { return faitsDe(faits, f.slug) > 0; })
      .sort(function (a, b) { return faitsDe(faits, b.slug) - faitsDe(faits, a.slug) || Mo.rangDeLEchelle(b) - Mo.rangDeLEchelle(a); })[0];
    if (faite) return faite;
    var premiere = function (echelle) {
      return Mo.marchesTriees(catalogue, echelle).filter(function (f) { return f.mesure === 'temps' && ok(f.slug) && !contient(ecartes, f.slug); })[0] || null;
    };
    var sansBase = baseManquante(cheminDeLaFigure(catalogue, CAL_FIGURE_PAR_DEFAUT, p)).length > 0;
    return (sansBase && premiere(CAL_FIGURE_SANS_BASE)) || premiere(CAL_FIGURE_PAR_DEFAUT);
  }
  // 23/12/2026 — le seuil d'une marche est son ARRIVÉE (20 s de front lever groupé), pas son départ : une figure jamais tenue commence court (une tenue se travaille sous son
  // maximum, Steven Low), puis le coach suit l'historique. Déjà faite : le seuil.
  function dureeDeLaFigure(figure, faits) {
    var seuil = figure.echelle_seuil_s || CAL_FIGURE_SECONDES;
    return faitsDe(faits, figure.slug) > 0 ? seuil : Math.min(seuil, CAL_FIGURE_DEPART_S);
  }
  function ligneCalisthenie(catalogue, slug, motif, role, series, reps) {
    return { exercise_slug: slug, motif: motif, role: role, series: series, reps: reps, prioritaire: false,
             barre_fixe: demandeUneBarreFixe(slug, catalogue[slug]), groupe_superset: null };
  }
  // 24/12/2026 — LA SEMAINE SELON LE NOMBRE DE SÉANCES (specs/deltas/2026-12-24-calisthenie-semaine-par-seances.md ; programmes de coachs lus, aucune étude) :
  // une séance de plus RÉPARTIT le travail, elle n'en retire pas. Tirage et poussée restent vers 18 séries par semaine de 3 à 6 séances (convention [K]).
  //   · 2 et 3 séances : le corps entier, 3 séries partout (la Recommended Routine) ;
  //   · 4 sans accès (débutant, 65 ans et plus, « Me ménager ») ou sans tirage faisable : le corps entier encore, la paire de tête à 3 séries, les autres à 2 ;
  //   · 4 à 6 avec accès : haut et bas (`CAL_HAUT_BAS`), la figure aux séances 1 et 3 seulement, jamais consécutives.
  // Le tronc ne se met que les jours sans figure : elle le travaille déjà. Chaque bloc de deux lignes est un superset.
  var CAL_BAS = [[['cal_jambes', 5], ['cal_charniere', 4]], [['mollets', 3], ['cal_tronc', 3]]];
  var CAL_VOLUME_HAUT = { nom: NOMS_DE_SEANCE.volumeHaut, blocs: [[['cal_rowing', 4], ['cal_pike', 4]], [['arriere', 3]], [['curl', 3]], [['cal_tronc', 3]]] };
  var CAL_BAS_LEGER = { nom: NOMS_DE_SEANCE.basLeger, blocs: [[['cal_jambes', 3], ['cal_charniere', 3]], [['mollets', 3]]] };
  function hautBasDeCalisthenie(premier, second) {
    var tractions = [['cal_tirage', premier], ['cal_poussee', premier]], rangs = [['cal_rowing', second], ['cal_pompes', second]];
    return [{ nom: nomDeSeance('haut', 'A'), figure: true, blocs: [tractions, rangs] }, { nom: nomDeSeance('bas', 'A'), blocs: CAL_BAS },
            { nom: nomDeSeance('haut', 'B'), figure: true, blocs: [rangs, tractions] }, { nom: nomDeSeance('bas', 'B'), blocs: CAL_BAS }];
  }
  var CAL_HAUT_BAS = { 4: hautBasDeCalisthenie(5, 4), 5: hautBasDeCalisthenie(4, 3).concat(CAL_VOLUME_HAUT), 6: hautBasDeCalisthenie(4, 3).concat(CAL_VOLUME_HAUT, CAL_BAS_LEGER) };
  // `[{ nom, figure, blocs: [[[motif, séries], …], …] }]`. `entier` : le corps entier quel que soit le nombre de séances.
  function semaineDeCalisthenie(n, entier) {
    if (!entier && CAL_HAUT_BAS[n]) return CAL_HAUT_BAS[n];
    var seances = [];
    for (var k = 0; k < n; k++) {
      var blocs = CAL_PAIRES.map(function (_, i) {
        return CAL_PAIRES[(i + k) % CAL_PAIRES.length].map(function (m) { return [m[0], n > 3 && i > 0 ? CAL_SERIES - 1 : CAL_SERIES]; });
      });
      var figure = k % 2 === 0;   // jamais deux séances de suite ; les jours exacts de la personne ne sont pas connus : l'ordre des séances est ce qui se lit
      seances.push({ nom: nomDeSeance('corps', 'ABCD'.charAt(k)), figure: figure, blocs: figure ? blocs : blocs.concat([[[CAL_TRONC[0], CAL_SERIES]]]) });
    }
    return seances;
  }
  function sansAccesEnCalisthenie(p) { return racine.THProfil.estDebutant(p) || p.plus65 === true || p.menager_prudent === true; }
  // Combien de séances la calisthénie construit : ce que la personne demande, borné ; 4 au plus sans accès (débutant, 65 ans et plus, « Me ménager »).
  function seancesDeCalisthenie(p) {
    var demande = Math.max(2, Math.min(CAL_SEANCES_MAX, bornerJours(p.jours)));
    return sansAccesEnCalisthenie(p) ? Math.min(demande, CAL_SEANCES_SANS_ACCES) : demande;
  }
  // La phrase du coach (un fait) quand la semaine demandée est plus longue que celle construite ; `null` sinon.
  // `baties` : le nombre de séances réellement construites (sans aucun tirage faisable, la semaine longue redescend à 4).
  function phraseDeLaSemaineDeCalisthenie(entree, baties) {
    var p = entree || {};
    if (specialite(p.objectif).programme.gabarit === 'calisthenie' && baties > 0 && baties < seancesDeCalisthenie(p)) {
      return 'Ta semaine compte ' + baties + ' séances : sans aucun exercice de tirage, une de plus n\u2019ajouterait que de la poussée.';
    }
    if (specialite(p.objectif).programme.gabarit !== 'calisthenie' || bornerJours(p.jours) <= seancesDeCalisthenie(p)) return null;
    return 'Ta semaine compte ' + seancesDeCalisthenie(p) + ' séances : ' + (CAL_SEANCES_SANS_ACCES + 1) + ' ou ' + CAL_SEANCES_MAX + ' viennent avec plus d’un an de pratique, sans « Me ménager » et avant ' + racine.THMoteur.PRUDENCE.agePlafondBas + ' ans.';
  }
  // Les marches de départ d'une échelle, d'après les quatre chiffres du questionnaire.
  // 30/12/2026 — jamais la marche d'une AUTRE échelle : le rowing inversé, dit avec les tractions sur « Où tu en es », a sa propre place (`cal_rowing`). Rangé dans celle des tractions, il laissait
  // deux rowings dans la séance (specs/deltas/2026-12-30-calisthenie-un-seul-rowing.md).
  function departsDeLEchelle(catalogue, echelle, departs) {
    return departsDites(echelle, departs).filter(function (s) {
      var sienne = racine.THModele.echelleDe((catalogue || {})[s]);
      return sienne === null || sienne === echelle;
    });
  }
  function departsDites(echelle, departs) {
    return echelle === 'tractions' ? departs.tractions : echelle === 'pompes' ? departs.pompes : echelle === 'dips_torse' ? departs.dips
      : echelle === 'squat_poids_du_corps' ? departs.jambes : echelle === CAL_TRONC[1] ? MOTIFS.cal_tronc.slice(0, 1) : [];
  }
  function echelleDuMotif(motif) {
    var m = [].concat.apply([CAL_TRONC], CAL_PAIRES).filter(function (x) { return x[0] === motif; })[0];
    return m ? m[1] : null;
  }
  // 23/12/2026 — sans barre de traction, AUCUNE marche de tirage n'est faisable : la semaine n'avait aucun tirage. La place prend alors le tirage de salle ou de maison du même
  // sens (élastique, haltère), jamais rien.
  // Sans barres parallèles, la poussée passe par le motif des épaules (pompes pike).
  // Jamais une barre chargée : la calisthénie n'en suppose aucune.
  var CAL_SANS_BARRE = { cal_tirage: 'tirage_vertical', cal_rowing: 'rowing', cal_poussee: 'militaire' };
  // 23/12/2026 — LA PLACE DE POUSSÉE PAR UNE AUTRE ÉCHELLE : les pompes pike (les épaules, au poids du corps). Deux raisons : aucun dip n'est faisable, ou la base de la figure
  // visée passe par elles (le drapeau). Une pompe pike demande au moins une pompe complète : à qui part des genoux ou des mains surélevées, rien n'est mis.
  var CAL_POUSSEE_HAUTE = 'pompes_pike', CAL_POMPE_COMPLETE = 'pompes';
  function marcheDePousseeHaute(catalogue, echelle, p, departs, ecartes, ok, pris) {
    var Mo = racine.THModele, faits = p.faits || {};
    var tient = function (s) { return possede(catalogue, s) && Mo.rangDeLEchelle(catalogue[s]) >= Mo.rangDeLEchelle(catalogue[CAL_POMPE_COMPLETE]); };
    var d = racine.THProfil.departCalisthenieValide(p.depart_calisthenie);
    var pompes = marcheDeLaPersonne(catalogue, 'pompes', faits, departs.pompes, [], ok, p.marches_tenues, {});
    // 26/12/2026 — des pompes au sol SUPPOSÉES (ni faites ni dites) n'ouvrent pas la poussée haute.
    if (pompes && pompes.depart && (!d || typeof d.pompes !== 'number')) pompes = null;
    var mc = marcheDeLaPersonne(catalogue, echelle, faits, [], ecartes, ok, p.marches_tenues, pris, racine.THProfil.quiPourLeCoach(p));
    return mc && (!mc.depart || (pompes && tient(pompes.slug))) ? mc : null;
  }
  // 31/12/2026 — ni barres parallèles, ni charge, et les pompes piquées pas encore à sa portée : ce que la personne fait déjà des deux ; sinon le développé à l'élastique si elle a un élastique (noté dans « Ma
  // salle », ou déjà servi), sinon les dips sur un banc ou une chaise, qui ne demandent rien. Jamais une deuxième pompe (I311), jamais ce que le coach ne met pas d'office (`Modele.pasDOffice`).
  // Sans cette place, la semaine avait deux fois moins de poussée que de tirage (specs/deltas/2026-12-31-cibles-de-calisthenie.md).
  var CAL_POUSSEE_SANS_RIEN = 'dips_banc';
  function aUnElastique(catalogue, p) {
    return p.elastiques === true || Object.keys(p.faits || {}).some(function (s) { return p.faits[s] > 0 && (catalogue[s] || {}).equipement === 'elastique'; });
  }
  function pousseeSansBarres(catalogue, p, ok, ecartes, pris) {
    var bas = VERSIONS_DE_DEPART.epaules.bas, qui = racine.THProfil.quiPourLeCoach(p);
    var fait = function (s) { return faitsDe(p.faits || {}, s); };
    var libres = (aUnElastique(catalogue, p) ? bas.concat(CAL_POUSSEE_SANS_RIEN) : [CAL_POUSSEE_SANS_RIEN].concat(bas)).filter(function (s) {
      return possede(catalogue, s) && ok(s) && !contient(ecartes, s) && !possede(pris, s) && !racine.THModele.pasDOffice(s, qui, catalogue[s], fait(s) > 0);
    });
    var slug = trier(libres, function (x, y) { return fait(y) - fait(x); })[0];
    return slug ? { slug: slug, depart: !(fait(slug) > 0) } : null;
  }
  // L'échelle que la base de la figure visée ajoute à la poussée, ou `null` : une colonne « pousser » pas encore acquise, qu'aucune place du programme ne travaille déjà.
  function pousseeDeLaBase(catalogue, p) {
    if (!p.figure_visee || p.plus65 === true || p.menager_prudent === true) return null;
    var dejaLa = [].concat.apply([], CAL_PAIRES).map(function (m) { return m[1]; });
    var c = baseManquante(cheminDeLaFigure(catalogue, p.figure_visee, p)).filter(function (x) { return x.voie === 'pousser' && !contient(dejaLa, x.socle.echelle); })[0];
    return c ? c.socle.echelle : null;
  }
  // 23/12/2026 — ce que la calisthénie peut proposer : le matériel (`faisable`), et les dips seulement avec des barres parallèles. Une salle en a ; ailleurs, la personne
  // l'a dit en donnant son nombre de dips (« Où tu en es », zéro ne dit rien des barres), ou elle en a déjà fait. Sinon rien n'est supposé.
  function faisableEnCalisthenie(catalogue, p) {
    var faits = p.faits || {}, ok = faisable(catalogue, p.materiel, faits, p.barre_traction), d = racine.THProfil.departCalisthenieValide(p.depart_calisthenie);
    var sansBarres = racine.THProfil.sansBarresParalleles(p.materiel, d, Object.keys(faits).map(function (s) { return catalogue[s]; }));
    return function (slug) { return ok(slug) && !(sansBarres && racine.THProfil.demandeDesBarresParalleles(catalogue[slug])); };
  }
  function departsDe(catalogue, p) {
    return departDeCalisthenie(p.depart_calisthenie, { qui: racine.THProfil.quiPourLeCoach(p), ok: faisableEnCalisthenie(catalogue, p), faits: p.faits, ecartes: p.ecartes, debutant: racine.THProfil.estDebutant(p) });
  }
  // 31/12/2026 — les reps d'une marche de départ de la calisthénie : d'après le maximum dit pour CE mouvement.
  // 01/01/2027 (specs/deltas/2027-01-01-depart-de-la-version-voisine.md) — sinon d'après le maximum dit pour une VERSION VOISINE (40 pompes au sol, pieds surélevés au programme) ; rien de dit : `CAL_REPS_DEPART`.
  // Une version plus facile que celle qui a été dite ne part jamais plus bas que ce départ sans réponse.
  function repsDuDepart(catalogue, slug, p) {
    var n = repsDuMaximumDit(slug, p);
    if (n !== null) return n;
    var v = maximumDUneVoisine(catalogue, slug, p);
    if (v === null) return CAL_REPS_DEPART;
    n = racine.THMoteur.repsDepuisLeMax(v.max, p.objectif);
    return v.plusFacile ? Math.max(CAL_REPS_DEPART, n) : n;
  }
  // Un tirage plus facile que celui dont la personne a dit le nombre, sur une autre échelle et sans part du corps connue : elle en tient au moins autant.
  var PLUS_FACILE_QUE = { rowing_inverse: 'tractions' };
  // `{ max, plusFacile }` ou `null`. Sur la même échelle, les deux parts du corps doivent différer : une archer porte la même part qu'une pompe au sol, sa difficulté est ailleurs et rien ne s'en déduit ;
  // le lest et l'aide aussi, leur charge se cherche en séance.
  function maximumDUneVoisine(catalogue, slug, p) {
    var Mo = racine.THModele, cat = catalogue || {};
    // Cette version, ou celle dont elle a dit le nombre, déjà essayée sans la tenir : ses séances contredisent le nombre dit, rien ne s'en déduit.
    var tenues = p.marches_tenues || p.faits || {}, contredit = function (s) { return faitsDe(p.faits || {}, s) > 0 && !(faitsDe(tenues, s) > 0); };
    if (contredit(slug)) return null;
    if (possede(PLUS_FACILE_QUE, slug)) { if (contredit(PLUS_FACILE_QUE[slug])) return null; var autant = maximumDit(PLUS_FACILE_QUE[slug], p); return autant === null ? null : { max: autant, plusFacile: true }; }
    var echelle = Mo.echelleDe(cat[slug]), part = Mo.partDuCorps(cat[slug]);
    var dite = echelle === null ? null : marchesDeLEchelle(cat, echelle).filter(function (f) { return f.slug !== slug && maximumDit(f.slug, p) !== null; })[0];
    if (!dite || contredit(dite.slug)) return null;
    var partDite = Mo.partDuCorps(dite), max = racine.THMoteur.maxALaPart(maximumDit(dite.slug, p), partDite, part);
    return max === null ? null : { max: max, plusFacile: part < partDite };
  }
  function marcheDeRemplacement(catalogue, motif, p, ecartes, pris) {
    var echelle = echelleDuMotif(motif);
    if (echelle === null) return null;
    var faits = p.faits || {};
    var mc = marcheDeLaPersonne(catalogue, echelle, faits, departsDeLEchelle(catalogue, echelle, departsDe(catalogue, p)), ecartes,
      faisableEnCalisthenie(catalogue, p), p.marches_tenues, pris, racine.THProfil.quiPourLeCoach(p));
    return mc ? mc.slug : null;
  }
  function genererCalisthenie(catalogue, entree) {
    var p = entree || {}, n = seancesDeCalisthenie(p);
    var faits = p.faits || {}, ecartes = liste(p.ecartes);
    var ok = faisableEnCalisthenie(catalogue, p);
    var departs = departsDe(catalogue, p);
    // 14/12/2026 — LA FIGURE VISÉE (`profiles.figure_visee`, décision d'Aurélien, MOTEUR « Delta du 14/12/2026 ») : la marche où la personne en est sur
    // l'échelle visée prend la place de la figure STATIQUE d'habitude (UNE figure à la fois ; les tractions, dips et le reste du programme ne changent pas : le bloc s'AJOUTE à eux), aux MÊMES jours (une séance sur deux, 3 au plus, jamais de suite, donc au
    // plus 2 par semaine avec 4 séances) ; en tête de séance, 3 séries. Muette pour 65 ans et plus et « Me ménager ». Aucune marche n'est inventée : `marcheDeLaPersonne` (la marche tenue, sinon la plus facile libre).
    // 23/12/2026 : deux colonnes à travailler (tirer, pousser) = deux marches, à tour de rôle sur les jours de figure ; la base manque = la figure par défaut.
    var visees = p.plus65 === true || p.menager_prudent === true ? [] : marchesViseesDe(catalogue, p, ecartes, ok);
    var figures = visees.length ? visees : [figureDeLaPersonne(catalogue, p, ecartes, ok)].filter(Boolean);
    var joursDeFigure = 0, qui = racine.THProfil.quiPourLeCoach(p), depart = departDeLaPersonne(catalogue, p);
    var marches = {}, complements = [], prises = {};
    // Le remplaçant d'une place n'est jamais une marche d'échelle : seule `marcheDeLaPersonne` en choisit une (sinon, des tractions strictes à qui n'en tient aucune).
    var horsEchelle = function (slug) { return ok(slug) && !(catalogue[slug] || {}).echelle && catalogue[slug].equipement !== 'barre'; };
    // … et du même sens : sans tirage vertical possible, `choisir` passe au rowing (`VOISIN`), que `cal_rowing` place déjà.
    var memeSens = function (motif) { return function (slug) { return horsEchelle(slug) && !contient(MOTIFS[VOISIN[motif]], slug); }; };
    var base = pousseeDeLaBase(catalogue, p);
    CAL_PAIRES.forEach(function (paire) {
      paire.forEach(function (m) {
        var echelle = m[1];
        var dep = departsDeLEchelle(catalogue, echelle, departs);
        var mc = m[0] === 'cal_poussee' && base ? marcheDePousseeHaute(catalogue, base, p, departs, ecartes, ok, prises) : null;
        if (!mc) mc = marcheDeLaPersonne(catalogue, echelle, faits, dep, ecartes, ok, p.marches_tenues, prises, qui);
        if (!mc && m[0] === 'cal_poussee') mc = marcheDePousseeHaute(catalogue, CAL_POUSSEE_HAUTE, p, departs, ecartes, ok, prises);
        if (!mc && possede(CAL_SANS_BARRE, m[0])) {
          var autre = choisir(CAL_SANS_BARRE[m[0]], memeSens(CAL_SANS_BARRE[m[0]]), ecartes, prises, faits, p.materiel, qui, prises, null, null, p.recents, null, null, depart);
          // 31/12/2026 — une charge possible garde la place ; sinon (rien, ou l'élastique), la poussée sans barres : ce qu'elle fait déjà y départage l'élastique et les dips sur banc.
          var charge = autre && !(m[0] === 'cal_poussee' && catalogue[autre].equipement === 'elastique');
          mc = charge ? { slug: autre, depart: false } : m[0] === 'cal_poussee' ? pousseeSansBarres(catalogue, p, ok, ecartes, prises) : null;
        }
        // Rien d'autre : la place ne reste pas vide. Sauf le tirage, qui a déjà le rowing : jamais la descente seule à qui le coach ne la met pas d'office (65 ans et plus).
        if (!mc && m[0] !== 'cal_tirage') mc = marcheDeLaPersonne(catalogue, echelle, faits, dep, ecartes, ok, p.marches_tenues, prises);
        if (mc) { marches[m[0]] = mc; prises[mc.slug] = true; }
        // « tractions 3 × 3-5 plus des négatives » : la marche de départ qui en porte deux, la seconde en complément
        if (mc && mc.depart && dep.length > 1 && dep[0] === mc.slug) {
          var b = dep[1];
          if (possede(catalogue, b) && ok(b) && !contient(ecartes, b) && b !== (marches.cal_rowing || {}).slug) complements.push({ motif: m[0], slug: b });
        }
      });
    });
    // Sans aucun tirage faisable, un jour « haut » ne serait que de la poussée : le corps entier, et quatre séances au plus.
    var entier = sansAccesEnCalisthenie(p) || !(marches.cal_tirage || marches.cal_rowing);
    var semaine = semaineDeCalisthenie(entier ? Math.min(n, CAL_SEANCES_SANS_ACCES) : n, entier);
    marches.cal_tronc = marcheDeLaPersonne(catalogue, CAL_TRONC[1], faits, departsDeLEchelle(catalogue, CAL_TRONC[1], departs), ecartes, ok, p.marches_tenues, prises);
    if (marches.cal_tronc) prises[marches.cal_tronc.slug] = true;
    // La poussée est déjà une pompe pike (sans barres, ou pour la base d'une figure) : la place du volume reprend les pompes, jamais la marche suivante du pike, pas encore gagnée.
    var dejaPike = !!marches.cal_poussee && racine.THModele.echelleDe(catalogue[marches.cal_poussee.slug]) === racine.THModele.echelleDe(catalogue[CAL_POUSSEE_HAUTE]);
    marches.cal_pike = (!dejaPike && marcheDePousseeHaute(catalogue, CAL_POUSSEE_HAUTE, p, departs, ecartes, ok, prises)) || marches.cal_pompes || null;
    // 26/12/2026 — LES VERSIONS QUE LA PERSONNE A CHOISIES restent quand on refait le programme. `programme_actuel` : les exercices de chaque séance d'avant ;
    // `versions_gardees` : celles d'un « Oui » de fin de séance, encore là. La plus dure des deux versions d'avant, ou celle gardée, passe devant la version que les
    // séances montrent ; une plus facile, dans une séance qui n'a pas l'autre, garde un jour sur deux (« un jour lourd, un jour avec plus de reps »).
    var avant = liste(p.programme_actuel), fois = {}, plusDure = racine.THModele.versionPlusDure;
    var ailleursQue = function (slug) {
      return [].concat.apply([], avant.filter(function (r) { return !contient(r, slug); })).filter(function (s) { return s && !contient(ecartes, s) && ok(s); });
    };
    var versionDuJour = function (motif, slug) {
      var haute = [].concat.apply([], avant).filter(function (s) {
        return s && !contient(ecartes, s) && ok(s) && plusDure(catalogue, slug, s) && (contient(p.versions_gardees, s) || contient(ailleursQue(s), slug));
      }).sort(function (x, y) { return plusDure(catalogue, x, y) ? 1 : -1; })[0] || slug;
      var basse = avant.some(function (r) { return contient(r, haute); }) ? ailleursQue(haute).filter(function (s) { return plusDure(catalogue, s, haute); })[0] : null;
      fois[motif] = (fois[motif] || 0) + 1;
      return fois[motif] % 2 === 0 && basse ? basse : haute;
    };
    // Une place hors échelle (mollets, arrière d'épaule, biceps) : le choix ordinaire du générateur, jamais une barre chargée ; rien de faisable : la place reste vide.
    var ligneDuBloc = function (motif, series) {
      if (!possede(marches, motif)) {
        if (motif.indexOf('cal_') === 0) return null;
        var slug = choisir(motif, horsEchelle, ecartes, {}, faits, p.materiel, qui, {}, null, null, p.recents, null, null, depart);
        return slug ? Object.assign(ligne(catalogue, slug, motif, 'I', p), { series: series }) : null;
      }
      var mc = marches[motif];
      if (!mc) return null;
      var version = versionDuJour(motif, mc.slug);
      return ligneCalisthenie(catalogue, version, motif === 'cal_pike' ? (mc === marches.cal_pompes ? 'cal_pompes' : 'cal_poussee') : motif, 'S', series, mc.depart && motif !== CAL_TRONC[0] ? repsDuDepart(catalogue, version, p) : CAL_REPS);
    };
    return semaine.map(function (jour) {
      var ex = [], groupe = 0;
      if (figures.length && jour.figure) {
        var figure = figures[joursDeFigure++ % figures.length];
        // une tenue en secondes : `duree_cible_s`, jamais `reps` ; une marche en répétitions (la figure visée, muscle-up) : 3 reps explosives
        var enTemps = figure.mesure === 'temps';
        var lf = ligneCalisthenie(catalogue, figure.slug, 'cal_figure', 'T', CAL_SERIES, enTemps ? null : CAL_REPS_FIGURE);
        if (enTemps) lf.duree_s = dureeDeLaFigure(figure, faits);
        ex.push(lf);
      }
      jour.blocs.forEach(function (bloc) {
        var lignes = bloc.map(function (m) { return ligneDuBloc(m[0], m[1]); }).filter(Boolean);
        if (lignes.length === 2) { groupe += 1; lignes[0].groupe_superset = lignes[1].groupe_superset = groupe; }
        lignes.forEach(function (l) { ex.push(l); });
      });
      // Le complément suit sa place, chaque jour où elle est là ; il prend celle du tronc (les deux ensemble ne tiennent plus en 45 minutes).
      complements.forEach(function (c) {
        if (!ex.some(function (l) { return l.motif === c.motif; }) || ex.some(function (l) { return l.exercise_slug === c.slug; })) return;
        ex = ex.filter(function (l) { return l.motif !== CAL_TRONC[0]; });
        ex.push(Object.assign(ligneCalisthenie(catalogue, c.slug, c.motif, 'T', AIDE_SERIES, 3), { aideDe: marches[c.motif].slug }));
      });
      return { nom: jour.nom, exercices: ex };
    });
  }
  // Ce que le coach dit en tête de l'aperçu du programme de calisthénie : sans barre de traction, il le dit (la promesse d'honnêteté de
  // la maquette). `[]` ailleurs. Lue par l'aperçu, jamais recalculée.
  // 23/12/2026 : et, quand la figure visée attend sa base, il dit laquelle.
  function avertissementsCalisthenie(entree, catalogue, routines) {
    var p = entree || {};
    if (specialite(p.objectif).programme.gabarit !== 'calisthenie') return [];
    return [barreDeTractionAbsente(p.materiel, p.barre_traction) ? PHRASE_SANS_BARRE : null, phraseDeLaBase(catalogue, p, routines)].filter(Boolean);
  }
  // I101 et I103 (195-3 ; I102 retiré le 18/12/2026 avec la zone à ménager) — le programme de calisthénie : au plus 3 séances avec une figure
  // (bras tendus) ; aucun exercice qui demande une barre de traction quand la personne dit qu'elle n'en a pas.
  function verifierCalisthenie(entree, routines) {
    var p = entree || {}, cat = p.catalogue || {}, fautes = [];
    var estFigure = function (l) { var f = cat[l.exercise_slug]; return l.motif === 'cal_figure' || (!!f && f.mesure === 'temps' && racine.THModele.echelleDe(f) !== null && !racine.THModele.estUneTenueDeForce(cat, l.exercise_slug)); };
    var avecFigure = liste(routines).filter(function (rt) { return liste(rt.exercices).some(estFigure); });
    if (avecFigure.length > CAL_FIGURE_JOURS) fautes.push('I101 ' + avecFigure.length + ' séances avec une figure (au plus ' + CAL_FIGURE_JOURS + ')');
    for (var i = 1; i < liste(routines).length; i++) {
      if (liste(routines[i - 1].exercices).some(estFigure) && liste(routines[i].exercices).some(estFigure)) {
        fautes.push('I101 deux séances de suite avec une figure (' + (i) + ' et ' + (i + 1) + ')');
      }
    }
    if (p.barre_traction === false) {
      liste(routines).forEach(function (rt) {
        liste(rt.exercices).forEach(function (l) {
          if (demandeUneBarreFixe(l.exercise_slug, cat[l.exercise_slug])) fautes.push('I103 ' + l.exercise_slug + ' demande une barre de traction, déclarée absente');
        });
      });
    }
    return fautes;
  }

  var api = {
    genererCalisthenie: genererCalisthenie,
    seancesDeCalisthenie: seancesDeCalisthenie,
    phraseDeLaSemaineDeCalisthenie: phraseDeLaSemaineDeCalisthenie,
    phraseDeLaSemaineDeForme: phraseDeLaSemaineDeForme,
    verifierCalisthenie: verifierCalisthenie,
    PHRASE_SANS_BARRE: PHRASE_SANS_BARRE,
    avertissementsCalisthenie: avertissementsCalisthenie,
    departDeCalisthenie: departDeCalisthenie, departDeLaPersonne: departDeLaPersonne,
    barreDeTractionAbsente: barreDeTractionAbsente,
    // 188-1 — tirage et poussée : UNE définition, lue par les cartes d'équilibre de la semaine (`equilibres.js`).
    estTirage: estTirage,
    estPoussee: estPoussee,
    familleDeBarre: familleDeBarre,
    MOTIFS: MOTIFS, PLACES_FACULTATIVES: PLACES_FACULTATIVES,
    GABARITS: GABARITS,
    FAMILLES: FAMILLES,
    familleApplicable: familleApplicable, assistanceDe: assistanceDe, cardioDuProgramme: cardioDuProgramme, estLeCardioDuCoach: estLeCardioDuCoach, ALLURE_FACILE: ALLURE_FACILE, rangDe: rangDe, ROLES: ROLES, chargeLeBasDuDos: chargeLeBasDuDos,
    VOISIN: VOISIN,
    demandeUneBarreFixe: demandeUneBarreFixe,
    REPS: REPS,
    CHARNIERE_MAX: CHARNIERE_MAX,
    JOURS_MIN: JOURS_MIN,
    JOURS_MAX: JOURS_MAX,
    CARTE_JOURS: CARTE_JOURS,
    CARTE_SEANCES: CARTE_SEANCES,
    bornerJours: bornerJours,
    phraseDuDebutantAccessoires: phraseDuDebutantAccessoires,
    phraseDuDebutantSeances: phraseDuDebutantSeances, tirageDeLaPersonne: tirageDeLaPersonne, phraseDesTractions: phraseDesTractions, faitDesTractions: faitDesTractions, barreDeTractionAbsente: barreDeTractionAbsente,
    phraseDuPlus65: phraseDuPlus65,
    phraseDesLonguesSeances65: phraseDesLonguesSeances65,
    choisir: choisir, ligne: ligne, sousLeMaximumDit: sousLeMaximumDit, paireRompue: paireRompue,   // PR 4b : lus par construction-par-cibles.js (une place ajoutée se choisit comme les autres)
    generer: generer,
    neVeuxPas: neVeuxPas, remplacantDuCoach: remplacantDuCoach,
    lieesDe: lieesDe,
    remplacePar: remplacePar,
    pourquoi: pourquoi,
    mentionsDeLigne: mentionsDeLigne,
    FORME_SEANCES_PLEINES: FORME_SEANCES_PLEINES, joursDuProgramme: joursDuProgramme, placesMaxDuDebutant: placesMaxDuDebutant, echelleDuDebutant: echelleDuDebutant, rangDuRemplacant: rangDuRemplacant, aDesJambesLourdes: aDesJambesLourdes, ecartDeJours: ecartDeJours,
    placerLesJambesLourdes: placerLesJambesLourdes, phrasesHybrides: phrasesHybrides, NOMS_DES_JOURS: NOMS_DES_JOURS, NOMS_DE_SEANCE: NOMS_DE_SEANCE, nomDeSeance: nomDeSeance, estNomDuCoach: estNomDuCoach, nomAvecAccent: nomAvecAccent,
    phrasesDeLApercu: phrasesDeLApercu,
    exemptsDesPriorites: exemptsDesPriorites,
    protegesDesPriorites: protegesDesPriorites, exercicesDEquilibre: exercicesDEquilibre, musclesQuiAident: musclesQuiAident,
    barreDeLaPause: barreDeLaPause,
    sansPaireInterdite: sansPaireInterdite,
    carteCycles: carteCycles, CARTE_FENETRE_JOURS: CARTE_FENETRE_JOURS,
    FORMATS: FORMATS,
    formatsDe: formatsDe,
    formatChoisi: formatChoisi,
    // 66A — la relecture de la semaine (QUESTIONNAIRE-COACH-V2 §5 ter)
    BARRES: BARRES, tientUnePlaceSeule: tientUnePlaceSeule,
    // 108 (MOTEUR §10 bis) — la barre lourde, lue par « Ma salle » : une barre olympique n'est pas une barre fixe.
    estBarreLourde: estBarreLourde,
    SECHE_DEPASSEMENT: SECHE_DEPASSEMENT,
    PAR_SEANCE: PAR_SEANCE,
    PEU_TRAVAILLE: PEU_TRAVAILLE,
    MUSCLES_SUIVIS: MUSCLES_SUIVIS,
    MUSCLES: MUSCLES,
    relireSemaine: relireSemaine,
    verifierRelecture: verifierRelecture,
    verifierPauses: verifierPauses,
    faisable: faisable,
    petitsExercicesAChanger: petitsExercicesAChanger, compteDesPetits: compteDesPetits,
    changementAuPoint: changementAuPoint,
    variationsDuBloc: variationsDuBloc, verifierVariations: verifierVariations, fenetreDuDebutant: fenetreDuDebutant, changementsArretes: changementsArretes,
    VARIATION_SEMAINES: VARIATION_SEMAINES, VARIATION_SANS_RECORD_JOURS: VARIATION_SANS_RECORD_JOURS, VARIATION_PAR_BLOC: VARIATION_PAR_BLOC,
    phrasesDuSupersetHabituel: phrasesDuSupersetHabituel, PAUSE: PAUSE,
    // 66C — le programme déduit complété (QUESTIONNAIRE-COACH-V2 §5 quater.3)
    ECART: ECART,
    SERIES_MAX: SERIES_MAX,
    MARGE_SEANCE: MARGE_SEANCE,
    completer: completer, nombreDeSeances: nombreDeSeances, rythmeDe: rythmeDe, phraseDuNombreHorsBornes: phraseDuNombreHorsBornes, phraseSansBarreADisques: phraseSansBarreADisques,
    verifierComplement: verifierComplement,
    // 66D — la fin : l'ordre, les supersets, l'aperçu (QUESTIONNAIRE-COACH-V2 §5 quater.4-5)
    ranger: ranger,
    associer: associer, separationsDesPaires: separationsDesPaires, opposes: opposes, pairesDuCoach: pairesDuCoach, accorderAuxSeparations: accorderAuxSeparations,
    verifierAssociation: verifierAssociation,
    habiller: habiller,
    supersetsDeLApercu: supersetsDeLApercu,
    changementsDeLApercu: changementsDeLApercu
  };

  racine.THGenerateur = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

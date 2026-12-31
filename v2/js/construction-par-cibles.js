// v2/js/construction-par-cibles.js — le VOLUME PAR MUSCLE d'un programme construit, côté PUR : les cibles (`ciblesPour`), le remplissage de la semaine
// (`remplir`) et les priorités (`servirLesPriorites`). Appelé par `construction.js`, jamais par un écran. Rien d'écrit, aucun DOM, aucun réseau.
//
// POURQUOI. `generer` choisit une table écrite à la main (`GABARITS`) sans compter les séries par muscle : chaque règle ajoutée
// après coup redéplace un autre muscle (fessiers 16,5 contre quadriceps 10,5 en Muscle 4 j). Ici le volume par muscle est la
// CIBLE, et les places viennent la remplir (PR 4b).
//
// ÉTIQUETAGE (aucune étiquette de source pour une règle C ou K) :
//   · K — TOUTES les plages ci-dessous sont des CONVENTIONS de TrainBase. Les chiffres viennent de blogs d'entraîneurs
//         (Renaissance Periodization, 2020 : MEV, début et fin de la zone « MAV »), qui varient selon la source : aucune étude
//         ne les fixe. Les trois réglages « léger · standard · chargé » (un nombre de séries par muscle, léger, standard ou chargé) sont
//         une décision d'Aurélien (11/12), à mesurer.
//   · C — le plafond de 11 séries d'un muscle par SÉANCE (`Generateur.PAR_SEANCE`) est un consensus de coachs, sans source lue.
//   · HYPOTHÈSE de l'agent, aucune source lue : les plages des fessiers (4-14) et des abdominaux (0-12) — elles viennent de la
//         mesure du gabarit actuel (MESURE-3-REGLAGES : fessiers ≤ 14) et non d'un blog ; à valider par Aurélien.
//
// COMPTAGE : séries FRACTIONNAIRES (`Semaine.musclesDeComptage` : 1, ½), jamais recopié ici ; une cible porte sur un GROUPE de
// muscles comptés ensemble (le « dos » = grand dorsal + haut du dos).
//
// PÉRIMÈTRE : la fiche de spécialité le dit (`programme.volume`, 23/12/2026), jamais un but nommé ici :
//   · 'cibles' : chaque groupe est amené dans sa plage, à la hausse comme à la baisse ;
//   · 'socle'  : la table du générateur est un plancher ; le temps DÉCLARÉ se remplit par-dessus, une ligne du socle ne descend jamais (T02 Q34 B) ;
//   · absent   : aucune cible, la table du générateur telle quelle.
// Débutant : jamais plus de 12 séries par muscle ('cibles'), son socle tel quel ('socle'). 65 ans et plus : les plafonds de tous (aucune source chiffrée lue).
(function (racine) {
  'use strict';

  // ── Les plages (K) : { groupe : { muscles, lo, hi, gros } } ───────────────────────────────────────────────────────────────
  //   lo = début de la plage utile (MEV), hi = fin de la zone usuelle (haut de la MAV). Les gros muscles (pectoraux, dos,
  //   quadriceps) suivent les trois réglages FIXES ci-dessous ; les autres coupent [lo, hi] en trois tiers (léger, standard,
  //   chargé), au demi-série près.
  var PLAGES = {
    pectoraux:         { muscles: ['pectoraux'],                      lo: 10, hi: 20, gros: true },
    dos:               { muscles: ['grand_dorsal', 'haut_du_dos'],    lo: 10, hi: 22, gros: true },
    quadriceps:        { muscles: ['quadriceps'],                     lo: 8,  hi: 18, gros: true },
    ischio_jambiers:   { muscles: ['ischio_jambiers'],                lo: 6,  hi: 14 },      // 13/12/2026 : haut 16 → 14 (RP, séries directes)
    fessiers:          { muscles: ['fessiers'],                       lo: 6,  hi: 14 },      // 13/12/2026 : plancher 4 → 6 (RP, séries directes) ; le haut reste une HYPOTHÈSE (voir l'en-tête)
    biceps:            { muscles: ['biceps'],                         lo: 8,  hi: 20, direct: 2 },  // 23/12/2026 (Q26 B) : un petit plancher de séries directes, une isolation de 2 séries [K]
    // `direct` : un plancher de séries DIRECTES (le muscle est le principal de la ligne) : la partie biarticulaire oubliée par les développés (le chef long du triceps, Brandão 2020, Maeo 2023) ne grossit que par une isolation ; 4 = deux isolations de 2 séries [K, M01b].
    triceps:           { muscles: ['triceps'],                        lo: 6,  hi: 14, direct: 4 },
    deltoide_lateral:  { muscles: ['deltoide_lateral'],               lo: 8,  hi: 20 },      // 13/12/2026 : haut 12 → 20 (RP : 16 à 20 en haut de plage, séries directes) ; 2 à 3 fois par semaine
    deltoide_posterieur: { muscles: ['deltoide_posterieur'],          lo: 4,  hi: 12, direct: 2 },      // 0 possible si le dos est travaillé en prises serrées
    mollets:           { muscles: ['mollets'],                        lo: 8,  hi: 16 },
    abdominaux:        { muscles: ['abdominaux'],                     lo: 0,  hi: 12 }       // HYPOTHÈSE (voir l'en-tête)
  };
  // Le deltoïde antérieur n'a AUCUNE cible propre : le pressing le travaille assez (RP : 0 à 8 séries). Il se COMPTE, sans objectif.
  var SANS_CIBLE = ['deltoide_anterieur'];

  var REGLAGES = ['leger', 'standard', 'charge'];
  var REGLAGE_DES_GROS = { leger: [8, 10], standard: [11, 13], charge: [14, 18] };   // K, décision d'Aurélien (11/12)
  var PLAFOND = racine.THModele.PLAFONDS_DE_SERIES.semaine;        // K : séries fractionnaires par muscle et par semaine (`Modele.PLAFONDS_DE_SERIES`)
  var PLAFOND_CHARGE = racine.THModele.PLAFONDS_DE_SERIES.charge;       // K : « chargé » ne dépasse jamais 18, priorité comprise (décision d'Aurélien, 11/12)
  // (Le plafond de 26 de la spécialisation est reporté à la PR 5 : il reste un fait AFFICHÉ, jamais bloquant.)

  function liste(x) { return Array.isArray(x) ? x : []; }
  function demi(x) { return Math.round(x * 2) / 2; }

  // Le tiers d'une plage pour un réglage : [lo, hi] coupé en trois, au demi près, sans trou entre les réglages.
  function tiers(lo, hi, reglage) {
    var i = REGLAGES.indexOf(reglage), pas = (hi - lo) / 3;
    var a = i === 0 ? lo : demi(lo + pas * i), b = i === 2 ? hi : demi(lo + pas * (i + 1));
    return [a, Math.max(a, b)];
  }

  // `entree` : { objectif, reglage ('leger'|'standard'|'charge', défaut 'standard'), anciennete, jours }.
  // Rend `null` quand la spécialité n'a pas de volume à régler, sinon :
  //   { mode, reglage, plafond, parSeance, groupes: { groupe: { muscles, min, max, cible, plafond, direct } }, sansCible }
  //   min..max : la plage du réglage ; cible : où la construction VISE (le milieu) ; plafond : jamais au-delà (20 · 18 en « chargé »).
  // Une PRIORITÉ ne change pas les cibles (23/12/2026) : elle se sert après, sur la semaine bâtie (`servirLesPriorites`).
  function ciblesPour(entree) {
    var e = entree || {};
    var mode = racine.THModele.specialiteDe(e.objectif).programme.volume;
    if (!mode) return null;
    // 16/12/2026 (décision d'Aurélien) — le débutant ne choisit pas son volume : réglage « léger » et jamais plus de 12 séries par muscle et par semaine (convention [K]),
    // pour que le volume n'explose pas quand il choisit 6 séances.
    var debutant = racine.THProfil.estDebutant(e);
    var reglage = mode === 'socle' ? 'standard' : debutant ? (racine.THGenerateur.bornerJours(e.jours) >= 4 ? 'standard' : 'leger') : REGLAGES.indexOf(e.reglage) >= 0 ? e.reglage : 'standard';
    var groupes = {};
    Object.keys(PLAGES).forEach(function (g) {
      var p = PLAGES[g];
      var bande = p.gros ? REGLAGE_DES_GROS[reglage].slice() : tiers(p.lo, p.hi, reglage);
      var plafond = debutant ? racine.THModele.PLAFONDS_DE_SERIES.debutant : reglage === 'charge' ? PLAFOND_CHARGE : PLAFOND;
      var max = Math.min(bande[1], plafond), min = Math.min(bande[0], max);
      var cible = demi((min + max) / 2);
      groupes[g] = { muscles: p.muscles.slice(), min: min, max: max, cible: cible, plafond: plafond, direct: p.direct || 0 };
    });
    // 24/12/2026 (écart 1.1) — la table du débutant d'un socle ne se remplit pas (`sansRemplissage`), mais son repère bas et ses séries directes (triceps, biceps, arrière d'épaule)
    // sont ceux de la fiche, comme pour tous.
    return { mode: mode, sansRemplissage: mode === 'socle' && debutant, reglage: reglage, plafond: PLAFOND, parSeance: racine.THGenerateur.PAR_SEANCE, groupes: groupes, sansCible: SANS_CIBLE.slice() };
  }

  // ── LE REMPLISSAGE ─────────────────────────────────────────────────────────────────────────────────────────────────────
  // Le SQUELETTE d'une semaine = les PLACES de `GABARITS` (motif, rôle), sans compte de séries : la table ne dit plus combien, seulement
  // où. `remplir` prend les routines que `Generateur.generer` bâtit sur ce squelette (le choix des exercices, le matériel,
  // les priorités d'exercice restent ceux du générateur : rien n'est recopié) et RÈGLE LES SÉRIES de chaque ligne pour que
  // chaque groupe de muscles tombe dans sa plage, puis ajoute une place quand aucune ligne ne peut le porter. Un groupe resté hors de sa plage est rendu dans
  // `ecarts` avec sa cause, jamais caché.
  var DUREE_DEFAUT_MIN = 60, MARGE_DUREE = 0.10;   // K : l'écran TEMPS n'existe pas dans le module ; défaut 60 min, tolérance de 10 %
  var TOLERANCE_EXCES = 0.5;              // K : voir `remplir` (réduire un groupe en excès)
  var TOLERANCE = 0.5;                    // K : un groupe peut tomber d'une demi-série sous sa plage pour en rendre une autre
  var ECHANGE = 2;                        // K : ce qu'un muscle dans sa plage peut rendre à un muscle sous le repère bas (`servirLeRepereBas`)
  var SERIES_MIN = 2, SERIES_MAX = 4;     // K : une ligne de travail tient entre 2 et 4 séries (3 de base). 12/12 : 5 → 4. Aucune source lue ne fixe un plafond par exercice (Schoenfeld 2016, Pelland 2024 et Henselmans, lus en résumé : rien par exercice) ; 5×10 de mollets a été toléré (Frontiers 2023, n=14) ; au-delà de 4 on AJOUTE une place (mesure : 102 lignes à 5 séries sur 688 → 0, 30 places de plus, 6 écarts de plage de plus sur 330 groupes)

  // Les séries par muscle d'UNE séance : la somme unique `Semaine.sommeDesSeries` (composés compris, jamais un poids recopié).
  function volumeDeLaSeance(rt, cat) {
    return racine.THSemaine.sommeDesSeries(liste(rt.exercices).map(function (l) { return { exo: cat[l.exercise_slug], n: racine.THModele.seriesDeLaLigne(l) }; }));
  }
  function volumeDeLaSemaine(routines, cat) {
    var tot = {};
    routines.forEach(function (rt) {
      var v = volumeDeLaSeance(rt, cat);
      Object.keys(v).forEach(function (m) { tot[m] = (tot[m] || 0) + v[m]; });
    });
    return tot;
  }
  // Un groupe de muscles (le « dos » : grand dorsal + haut du dos) se COMPTE par son muscle le plus travaillé : un rowing est UNE série de
  // dos, pas deux (aucune série n'est comptée deux fois). Pour un groupe d'un seul muscle, c'est ce muscle.
  function totalDuGroupe(vol, g) { return g.muscles.reduce(function (a, m) { return Math.max(a, vol[m] || 0); }, 0); }
  // Le plus de séries d'une ligne réglable : le débutant qui vient 4 fois ou plus reste à 3 (16/12/2026), les autres à SERIES_MAX.
  function seriesMaxParLigne(e) { return racine.THProfil.estDebutant(e) && racine.THGenerateur.bornerJours(e.jours) >= 4 ? 3 : SERIES_MAX; }
  // Une ligne dont les séries se règlent : ni famille (reculs, zone lourde), ni durée (cardio, tenue), ni exercice sans reps, ni ANCRE (rôle P : ses séries restent celles du rôle).
  function reglable(l) { return l.role !== 'P' && !l.reculs && !l.zone && !l.duree_s && !l.entretien && Number(l.series) > 0; }

  // 23/12/2026 — CE QU'UNE COUPE ABÎME, la même règle pour les deux endroits qui coupent (le budget de `remplir`, le raccourci du programme). Mettre la ligne `l` à `n` séries et `rec` reculs
  // (0 : retirée) rend 0 quand la semaine reste en ordre ; 1 quand un groupe dont elle est le muscle principal finit sous le plancher (le détail attendra une semaine plus
  // longue) ; 2 quand un rapport s'aggrave (tirage et poussée, chaîne et quadriceps) ou qu'une priorité est touchée. On coupe toujours dans cet ordre. Lit les routines vivantes.
  // 31/12/2026 — les grands muscles de la semaine : une limite de temps leur laisse le repère bas (`Construction.resserrerLaSemaine`).
  var PRINCIPAUX = ['pectoraux', 'dos', 'quadriceps', 'ischio_jambiers'];
  function manqueDesRapports(rts, cat) {
    return racine.THEquilibres.rapportsSousLaMarche(rts, cat).reduce(function (a, x) { return a + 1 + Math.max(0, x.seuil * x.b - (x.a - racine.THEquilibres.MARGE_DU_COACH)); }, 0);
  }
  function degatDeLaCoupe(rts, cat, exemptes) {
    return function (l, n, rec) {
      if (liste(exemptes).indexOf(l.exercise_slug) >= 0) return 2;
      var w = poidsDe(l, cat), avant = Number(l.series), reculs = l.reculs, manque = manqueDesRapports(rts, cat);
      l.series = n; if (rec !== undefined) l.reculs = rec;
      var vol = volumeDeLaSemaine(rts, cat), pire = manqueDesRapports(rts, cat) > manque + 1e-9;
      l.series = avant; l.reculs = reculs;
      return pire ? 2 : Object.keys(PLAGES).every(function (g) {
        return !PLAGES[g].muscles.some(function (m) { return w[m] >= 1; }) || totalDuGroupe(vol, PLAGES[g]) >= racine.THModele.PLANCHER_DE_SERIES - 1e-9;
      }) ? 0 : 1;
    };
  }

  // Poids d'UNE série de la ligne sur chaque muscle (mesuré par la même somme : `Semaine.sommeDesSeries`).
  var POIDS = new WeakMap();   // par catalogue : slug → poids d'une série (la somme unique, mesurée une fois)
  function poidsDe(l, cat) {
    var m = POIDS.get(cat); if (!m) { m = {}; POIDS.set(cat, m); }
    if (!m[l.exercise_slug]) m[l.exercise_slug] = racine.THSemaine.sommeDesSeries([{ exo: cat[l.exercise_slug], n: 1 }]);
    return m[l.exercise_slug];
  }

  // La séance `rang` de la semaine qu'on coupe, pour `Moteur.raccourcirRoutine` : `degat` juge une coupe sur la semaine vivante, `noter` l'y écrit. Une fonction pour les
  // deux coupes : le programme qu'on construit et la séance du jour (« J'ai peu de temps », le temps restant).
  function gardienDeLaSemaine(rts, rang, cat, exemptes) {
    var degat = degatDeLaCoupe(rts, cat, exemptes), ligne = function (i) { return rts[rang].exercices[i]; };
    return { degat: function (i, n, rec) { return ligne(i) ? degat(ligne(i), n, rec) : 0; }, noter: function (i, n, rec) { if (ligne(i)) { ligne(i).series = n; ligne(i).reculs = rec; } } };
  }
  // Une séance de l'app (`Moteur.structureDeRoutine`) en lignes de la semaine : le même rang ; les séries `faites` (`[{ slug, n }]`) en lignes à part, qu'une coupe ne
  // retire pas.
  function lignesDeLaStructure(structure, faites) {
    return { exercices: structure.map(function (e) { return { exercise_slug: e.slug, series: Number(e.tr) || 0, reculs: Number(e.rec) || 0 }; })
      .concat(liste(faites).filter(function (x) { return x.n > 0; }).map(function (x) { return { exercise_slug: x.slug, series: x.n }; })) };
  }
  // Les groupes qu'une coupe fait passer sous le repère bas de la semaine (`Modele.PLANCHER_DE_SERIES`), chaque routine comptée une fois ; ceux qui y étaient déjà n'y
  // sont pas. `structures` : toutes les routines du programme ; `apres` : la structure de la séance `rang` après la coupe.
  function groupesSousLePlancher(structures, rang, apres, cat) {
    var plancher = racine.THModele.PLANCHER_DE_SERIES - 1e-9;
    var volume = function (l) { return volumeDeLaSemaine(l.map(function (x) { return lignesDeLaStructure(x); }), cat); };
    var avant = volume(structures), ensuite = volume(structures.map(function (x, i) { return i === rang ? apres : x; }));
    return Object.keys(PLAGES).filter(function (g) { return totalDuGroupe(avant, PLAGES[g]) >= plancher && totalDuGroupe(ensuite, PLAGES[g]) < plancher; });
  }
  // « le dos et les mollets »
  function avecArticle(groupes) {
    return racine.THModele.enumerer(groupes.map(function (g) { return g === 'dos' ? 'le dos' : racine.THSemaine.muscleAvecArticle(g); }));
  }
  // « Avec cette coupe, ta semaine compte moins de 4 séries pour les mollets et les biceps. » ; `null` : aucun muscle n'y passe. Un fait, dit avant le choix.
  function phraseDeLaCoupe(groupes) {
    if (!liste(groupes).length) return null;
    return 'Avec cette coupe, ta semaine compte moins de ' + racine.THModele.PLANCHER_DE_SERIES + ' séries pour ' + avecArticle(groupes) + '.';
  }

  // Les motifs (de `MOTIFS`) qui portent un groupe, du plus utile au moins utile : une place AJOUTÉE se choisit par le même
  // `Generateur.choisir` que les places du gabarit (matériel, historique, exercice écarté).
  var MOTIFS_DU_GROUPE = {
    pectoraux: ['incline', 'ecarte'], dos: ['rowing', 'tirage_vertical'], quadriceps: ['quad_iso', 'presse'],
    ischio_jambiers: ['leg_curl'], fessiers: ['hip_thrust'], biceps: ['curl'], triceps: ['triceps'],
    deltoide_lateral: ['elev_lat'], deltoide_posterieur: ['arriere'], mollets: ['mollets', 'mollets_repli'], abdominaux: ['abdos']
  };

  // Un groupe porte le nom de son muscle (`Semaine`) ; « dos » en réunit plusieurs.
  function nomDuGroupe(g) { if (g === 'dos') return g; var nom = racine.THSemaine.libelleMuscle(g); return nom.charAt(0).toLowerCase() + nom.slice(1); }

  var CLASSE_DU_RAPPORT = { 'tp-horizontal': 'tirH', 'tp-vertical': 'tirV', 'chaine': 'post' };
  var MOTIFS_DU_RAPPORT = { 'tp-horizontal': ['rowing'], 'tp-vertical': ['tirage_vertical'], 'chaine': ['leg_curl', 'jambes_tendues', 'hip_thrust'] };

  // UNE PLACE DE PLUS, pour le remplissage comme pour une priorité : le premier motif qui donne un exercice, dans la séance la moins remplie dont l'étage est le même
  // (jamais des mollets dans une séance du haut tant qu'une séance du bas peut les recevoir), par le même `Generateur.choisir` que les places du gabarit.
  // `accepte(r, ligne, poids)` : les règles de l'appelant (plafonds, durée). Pose la ligne (SERIES_MIN séries) et la rend, ou `null`.
  // `ctx.place` : la place d'une table du générateur (son rôle, ses séries, ses reps) au lieu d'une isolation de 2 séries ; `ctx.permis(r, slug)` : un exercice que cette
  // séance ne prend pas.
  function poserUnePlace(rts, motifs, ctx, accepte) {
    var G = racine.THGenerateur, S = racine.THSemaine, M = racine.THModele, cat = ctx.catalogue, e = ctx.entree || {};
    var debutant = racine.THProfil.estDebutant(e), ok = G.faisable(cat, e.materiel, e.faits || {}, e.barre_traction);
    var allonge = function (x) { return M.estAccentAllonge(cat[x]); }, equipementDe = function (x) { return cat[x] ? cat[x].equipement : null; };
    var etagesDe = function (slug) { return liste((cat[slug] || {}).muscles_primaires).map(function (m) { var z = S.zoneDuMuscle(m); return z ? z.etage : null; }); };
    var semaine = {};
    rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { semaine[l.exercise_slug] = true; }); });
    // Le jour travaille-t-il cette partie du corps ? Oui quand une de ses lignes y a la plupart de ses muscles principaux : un soulevé de terre compte pour les jambes, il ne
    // fait pas d'un jour de jambes un jour du haut.
    var memeEtage = function (rt, slug) {
      var voulus = etagesDe(slug);
      return voulus.indexOf(null) >= 0 || liste(rt.exercices).some(function (l) { var siens = etagesDe(l.exercise_slug); return siens.filter(function (x) { return voulus.indexOf(x) >= 0; }).length * 2 > siens.length; });
    };
    var dejaServi = function (rt, slug) {
      var ms = liste((cat[slug] || {}).muscles_primaires);
      return liste(rt.exercices).some(function (l) { return liste((cat[l.exercise_slug] || {}).muscles_primaires).some(function (x) { return ms.indexOf(x) >= 0; }); });
    };
    // 0 : le bon étage, un muscle que la séance ne travaille pas encore ; 1 : le bon étage ; 2 : un jour qui ne travaille pas cette partie du corps, seulement quand la
    // semaine n'a aucun jour pour elle (23/12/2026 : des curls dans un jour de jambes parce que les jours du haut étaient pleins).
    // Un jour pur : la plupart des muscles principaux de l'ajout doivent être de ceux de ses places (jamais un rowing le jour « pousser »).
    var horsDuJour = function (rt, slug) {
      var siens = [], ms = liste((cat[slug] || {}).muscles_primaires);
      if (liste(rt.exercices).some(function (l) { return liste(l.jourPur).some(function (m) { return (G.MOTIFS[m] || []).indexOf(slug) >= 0; }); })) return false;
      liste(rt.exercices).forEach(function (l) { if (l.jourPur) siens = siens.concat(liste((cat[l.exercise_slug] || {}).muscles_primaires)); });
      return siens.length > 0 && ms.filter(function (m) { return siens.indexOf(m) >= 0; }).length * 2 <= ms.length;
    };
    var rangDe = function (rt, slug) { return !memeEtage(rt, slug) || horsDuJour(rt, slug) ? 2 : dejaServi(rt, slug) ? 1 : 0; };
    // 24/12/2026 — la séance la plus COURTE en minutes, jamais celle qui a le moins d'exercices : quatre barres lourdes durent plus que six petits exercices.
    var tailles = rts.map(function (rt) { return typeof ctx.dureeDe === 'function' ? ctx.dureeDe(rt) : liste(rt.exercices).length; });
    var ordre = rts.map(function (rt, r) { return r; }).sort(function (x, y) { return tailles[x] - tailles[y] || x - y; });
    // Un ajout qui charge le bas du dos (rowing penché, roumain…) n'entre pas dans une séance qui le charge déjà deux fois, ni le jour du soulevé lourd : le dos y tient déjà la
    // position. Une prudence de l'app (convention), lue dans le catalogue ; un rowing appuyé ou à la poulie prend sa place.
    var dosPris = rts.map(function (rt) {
      return liste(rt.exercices).some(function (l) { return l.lourd && l.motif === 'charniere'; }) || liste(rt.exercices).filter(function (l) { return G.chargeLeBasDuDos(l.exercise_slug, cat); }).length >= 2;
    });
    var permis = function (r) { return function (x) { return ok(x) && !(dosPris[r] && G.chargeLeBasDuDos(x, cat)) && (typeof ctx.permis !== 'function' || ctx.permis(r, x)); }; };
    for (var m = 0; m < motifs.length; m++) for (var passe = 0; passe < 3; passe++) for (var k = 0; k < ordre.length; k++) {
      var r = ordre[k], session = {};
      if (debutant && rts[r].exercices.length >= G.placesMaxDuDebutant(e.jours, r, e.objectif)) continue;   // 16/12 : le débutant garde des séances courtes
      liste(rts[r].exercices).forEach(function (l) { session[l.exercise_slug] = true; });
      var slug = G.choisir(motifs[m], permis(r), liste(e.ecartes), semaine, e.faits || {}, e.materiel, racine.THProfil.quiPourLeCoach(e), session, allonge, equipementDe, e.recents, G.echelleDuDebutant(cat, e), G.tirageDeLaPersonne(cat, e), G.departDeLaPersonne(cat, e));
      if (!slug || session[slug] || !cat[slug] || rangDe(rts[r], slug) !== passe) continue;
      if (passe === 2 && rts.some(function (rt) { return rangDe(rt, slug) < 2; })) continue;
      // I311 : jamais deux gestes du même mouvement dans une séance.
      if (M.freresDe(cat, slug).some(function (f) { return session[f]; })) continue;
      var l = ctx.place ? G.ligne(cat, slug, motifs[m], ctx.place[1], e, ctx.place[2]) : G.ligne(cat, slug, motifs[m], 'I', e);
      if (!ctx.place) l.series = SERIES_MIN;
      var w = poidsDe(l, cat), vs = volumeDeLaSeance(rts[r], cat), n = l.series;
      if (Object.keys(w).some(function (mu) { return (vs[mu] || 0) + w[mu] * n > G.PAR_SEANCE + 1e-9; })) continue;
      if (!accepte(r, l, w)) continue;
      rts[r].exercices.push(l);
      return l;
    }
    return null;
  }

  // 24/12/2026 (écart 3.3) — L'ORDRE D'UNE SÉANCE CONSTRUITE se pose une fois, à la fin : les ancres (rôle P), les gros mouvements, les petits, le tronc (`Generateur.rangDe`, le
  // rang que suit déjà un exercice ajouté à tes séances), chacun dans l'ordre où la table et les ajouts les ont mis. L'exercice placé en premier progresse le plus en force
  // (Nunes 2021) ; pour le muscle, l'ordre ne change rien de mesurable. Un superset bouge entier, au rang de son premier exercice. Un but qui place lui-même ses priorités en
  // tête (`prioriteEnTete`) garde son ordre.
  function ordonnerLesSeances(rts, ctx) {
    var G = racine.THGenerateur;
    if (racine.THModele.specialiteDe((ctx.entree || {}).objectif).programme.prioriteEnTete) return rts;
    // Un muscle qui porte un plancher de séries directes (`PLAGES[g].direct`) est un petit muscle : son exercice est un petit exercice, même quand le dos l'aide (tirage vers visage).
    var directs = [].concat.apply([], Object.keys(PLAGES).filter(function (g) { return PLAGES[g].direct > 0; }).map(function (g) { return PLAGES[g].muscles; }));
    var petit = function (slug) { var ms = liste((ctx.catalogue[slug] || {}).muscles_primaires); return ms.length > 0 && ms.every(function (m) { return directs.indexOf(m) >= 0; }); };
    var rang = function (l) {
      return l.role === 'P' ? 0 : l.role === 'T' ? G.ROLES.indexOf('T') : Math.max(petit(l.exercise_slug) ? G.ROLES.indexOf('I') : 1, G.rangDe(l.exercise_slug, ctx.catalogue) || 0);
    };
    rts.forEach(function (rt) {
      var blocs = [];
      liste(rt.exercices).forEach(function (l) {
        var b = l.groupe_superset == null ? null : blocs.filter(function (x) { return x[0].groupe_superset === l.groupe_superset; })[0];
        if (b) b.push(l); else blocs.push([l]);
      });
      rt.exercices = [].concat.apply([], G.ROLES.split('').map(function (role, r) { return [].concat.apply([], blocs.filter(function (b) { return rang(b[0]) === r; })); }));
    });
    return rts;
  }

  // Un de ces motifs a-t-il un exercice que cette personne peut faire (matériel, exercices écartés) ? Dit seulement s'il existe, jamais s'il tient dans la semaine.
  function unExerciceExiste(motifs, cat, e) {
    var G = racine.THGenerateur, peut = G.faisable(cat, e.materiel, e.faits || {}, e.barre_traction);
    return motifs.some(function (m) { return liste(G.MOTIFS[m]).some(function (slug) { return peut(slug) && !contientSlug(e.ecartes, slug); }); });
  }

  // 24/12/2026 — une zone déjà à son plafond ne reçoit pas de série : elle passe EN TÊTE de ses séances (l'exercice placé en premier progresse le plus en force, Nunes 2021),
  // après la figure et les ancres (rôle P). Seulement quand la fiche du but le dit (`prioriteEnTete`, la calisthénie) : ailleurs, un tirage avancé fatiguerait le dos avant une barre.
  // Un superset bouge entier, l'exercice de la zone devant. Modifie `rts` en place.
  function mettreEnTete(rts, z, cat) {
    var direct = function (l) { return liste((cat[l.exercise_slug] || {}).muscles_primaires).some(function (m) { return z.muscles.indexOf(m) >= 0; }); };
    rts.forEach(function (rt) {
      var ex = liste(rt.exercices), debut = 0;
      while (debut < ex.length && (ex[debut].role === 'P' || ex[debut].duree_s)) debut++;
      var premier = ex.slice(debut).filter(direct)[0];
      if (!premier) return;
      var bloc = ex.filter(function (l) { return l === premier || (premier.groupe_superset != null && l.groupe_superset === premier.groupe_superset && l.role !== 'P'); })
        .sort(function (x, y) { return (y === premier ? 1 : 0) - (x === premier ? 1 : 0); });
      rt.exercices = ex.slice(0, debut).concat(bloc, ex.slice(debut).filter(function (l) { return bloc.indexOf(l) < 0; }));
    });
  }
  // Les séries directes d'un groupe affiché, telles que la personne les compte dans sa semaine.
  function seriesDirectes(rts, cle, cat) {
    return rts.reduce(function (a, rt) { return liste(rt.exercices).reduce(function (b, l) { return b + (travaille(l.exercise_slug, cle, cat) ? Number(l.series) || 0 : 0); }, a); }, 0);
  }
  // Cet exercice sert-il cette priorité ? Une zone : elle est son muscle principal ; une barre ou les tractions : la liste de `Generateur.exemptsDesPriorites` (31/12/2026 : les tractions ne comptaient jamais).
  function travaille(slug, cle, cat) {
    var z = racine.THSemaine.ZONES.filter(function (x) { return x.cle === cle; })[0];
    return z ? liste((cat[slug] || {}).muscles_primaires).some(function (m) { return z.muscles.indexOf(m) >= 0; }) : racine.THGenerateur.exemptsDesPriorites([slug], [cle], cat).length > 0;
  }

  // ── L'ASSISTANCE (24/12/2026, B11-4) ──────────────────────────────────────────────────────────────────────────────────────
  // Le temps déclaré au-delà de la table de Force : les places de `Generateur.assistanceDe`, dans leur ordre, chacune une fois par semaine, là où une séance a le temps. APRÈS
  // les priorités (la personne les a choisies, elles se servent d'abord). Rien d'autre ne bouge : ni une barre, ni une série de la table. Une place se refuse quand la
  // séance dépasserait le temps, en a déjà reçu `parSeance`, travaille déjà ce mouvement, ou quand un muscle dépasserait le haut de sa plage. Un muscle en priorité passe devant, garde son supplément au-dessus de sa plage et, sans place libre, monte sur l'exercice
  // que la priorité a déjà posé : le choisir ne donne jamais moins que ne rien choisir.
  // Rend { routines, groupes: [les groupes servis, dans l'ordre] } ; `groupes` nul : un but sans assistance.
  function servirLAssistance(routines, ctx) {
    var G = racine.THGenerateur, cat = ctx.catalogue, A = G.assistanceDe(cat, ctx.entree), rts = racine.THModele.copieProfonde(routines), groupes = [];
    if (!A) return { routines: rts, groupes: null };
    var ajoutees = rts.map(function () { return 0; }), zones = choisisPar(ctx.entree);
    // Le couché en priorité : les triceps qui le poussent se posent d'abord, et les séries de plus du couché ne leur prennent pas leur place.
    var aides = racine.THGenerateur.musclesQuiAident((ctx.entree || {}).priorites), choisi = function (g) { return zones(g) || aides.indexOf(g) >= 0; };
    var groupeDe = function (place) { return Object.keys(MOTIFS_DU_GROUPE).filter(function (g) { return MOTIFS_DU_GROUPE[g].indexOf(place[0]) >= 0; })[0]; };
    // `n` séries de plus d'une ligne de poids `w` : aucun muscle ne passe le haut de sa plage.
    var dansLesPlages = function (w, n) {
      var vol = volumeDeLaSemaine(rts, cat);
      return Object.keys(PLAGES).every(function (g) {
        var a = PLAGES[g].muscles.reduce(function (m, x) { return Math.max(m, w[x] || 0); }, 0);
        return a === 0 || totalDuGroupe(vol, PLAGES[g]) + a * n <= PLAGES[g].hi + (choisi(g) ? PRIORITE_PAR_SEMAINE : 0) + 1e-9;
      });
    };
    var aLeTemps = function (r) { return ctx.dureeDe(rts[r]) <= ctx.budgetS; };
    var monter = function (motif) {
      return rts.some(function (rt, r) {
        return rt.exercices.some(function (l) {
          var w = poidsDe(l, cat), n = Number(l.series);
          if (l.motif !== motif || !reglable(l)) return false;
          while (Number(l.series) < SERIES_MAX + PRIORITE_PAR_LIGNE && dansLesPlages(w, 1)) {
            l.series = Number(l.series) + 1;
            var vs = volumeDeLaSeance(rt, cat);
            if (aLeTemps(r) && Object.keys(vs).every(function (m) { return vs[m] <= G.PAR_SEANCE + 1e-9; })) continue;
            l.series = Number(l.series) - 1;
            break;
          }
          return Number(l.series) > n;
        });
      });
    };
    var devant = A.places.filter(function (x) { return choisi(groupeDe(x)); });
    devant.concat(A.places.filter(function (x) { return devant.indexOf(x) < 0; })).forEach(function (place) {
      var g = groupeDe(place);
      var l = poserUnePlace(rts, [place[0]], { catalogue: cat, entree: ctx.entree, dureeDe: ctx.dureeDe, place: place }, function (r, ligne, w) {
        if (ajoutees[r] >= A.parSeance || rts[r].exercices.some(function (x) { return x.motif === place[0]; }) || !dansLesPlages(w, ligne.series)) return false;
        rts[r].exercices.push(ligne); var tient = aLeTemps(r); rts[r].exercices.pop();
        return tient;
      });
      if (!l && !(choisi(g) && monter(place[0]))) return;
      if (groupes.indexOf(g) < 0) groupes.push(g);
      if (!l) return;
      // À sa place dans la séance : un tirage ajouté passe avant les isolations, le reste de l'ordre ne bouge pas.
      var r = rts.map(function (rt) { return rt.exercices.indexOf(l) >= 0; }).indexOf(true), ex = rts[r].exercices, rang = function (x) { return G.ROLES.indexOf(x.role); };
      ajoutees[r] += 1;
      ex.pop();
      var i = ex.map(function (x) { return rang(x) > rang(l); }).indexOf(true);
      ex.splice(i < 0 ? ex.length : i, 0, l);
    });
    return { routines: rts, groupes: groupes };
  }

  // ── LES PRIORITÉS (23/12/2026, T02 Q25/Q31, simulation des 13 500 programmes) ─────────────────────────────────────────────
  // UNE règle, pour tous les buts : le programme se bâtit SANS les priorités de zone, puis chacune est servie sur la semaine. Avant, le générateur ajoutait sa série place par
  // place : elle se perdait au plafond de la ligne ou au réglage par cibles dans 43 programmes sur 100, et rien ne le disait.
  //   · combien : une série de plus par séance qui travaille la zone, deux au plus par semaine, une au moins (décision 163, P01 C10) [K] ;
  //   · où : une série DIRECTE (la zone est le muscle principal), sur une isolation avant un composé, sur le muscle le moins servi de la zone, jamais sur une barre
  //     de la famille ni une ancre ; à défaut une place de plus ;
  //   · un exercice garanti (`GARANTIS`) : fessiers et ischios gardent toujours leur hip thrust ;
  //   · jamais un tirage qui passe sous la marche de la poussée : une série de poussée appelle sa série de tirage (I303).
  // En sèche, une priorité PROTÈGE ses séries (`exemptsDesPriorites`), elle n'en ajoute pas (P04) ; une zone que rien ne travaille reçoit quand même sa place (24/12/2026) :
  // il n'y a rien à protéger, et « je garde toutes tes séries » serait faux. Rend { routines, servies: { zone: séries ajoutées }, manques: [{ zone, cause }] }.
  var PRIORITE_PAR_SEMAINE = 2;
  var PRIORITE_PAR_LIGNE = 1;   // K : ce qu'un exercice d'une zone choisie peut porter en plus de `SERIES_MAX`
  // Les groupes de `PLAGES` que la personne a mis en priorité. En sèche, une priorité protège, elle n'ajoute rien : aucun.
  function choisisPar(e) {
    var zones = e.phase === 'seche' ? [] : racine.THSemaine.ZONES.filter(function (z) { return liste(e.priorites).indexOf(z.cle) >= 0; });
    return function (g) { return zones.some(function (z) { return PLAGES[g].muscles.some(function (m) { return z.muscles.indexOf(m) >= 0; }); }); };
  }
  var GARANTIS = { fessiers_ischios: 'hip_thrust' };
  // 25/12/2026 — ce que CETTE ligne doit à une priorité, écrit au moment où elle le reçoit : `pour: { base, zones: { bras: 1 } }` (`base` : ses séries d'avant ; 0, une place neuve).
  // Le programme créé en tire le journal de « Ta priorité » (`Priorite.journalDuProgramme`) : « Arrêter » rend ce qui a été ajouté, sans reconstruire.
  function marquer(l, zone, base, n) {
    var p = l.pour || { base: base, zones: {} }, zones = Object.assign({}, p.zones);
    zones[zone] = (zones[zone] || 0) + n;
    l.pour = { base: p.base, zones: zones };
  }
  // 26/12/2026 — UNE BARRE EN PRIORITÉ (delta `2026-12-26-ma-priorite.md`). Une série de plus sur sa séance lourde, une sur son deuxième passage (la pause, ou la même barre plus
  // légère) ; le soulevé, une seule. Pour les buts qui le portent (`programme.barreEnPriorite`), sortis du débutant, hors sèche [K : la dose ; coachs : plus de travail sur la barre visée].
  // La même marque `pour` que les zones, donc le même journal : « Arrêter » rend ces séries.
  var PASSAGES_DE_BARRE = 2, SOULEVE = 'souleve_de_terre_barre';
  // Dans l'ordre où elles se servent : les barres, puis les zones.
  function clesServies(priorites) {
    return racine.THModele.BARRES.concat(racine.THSemaine.ZONES.map(function (z) { return z.cle; })).filter(function (c) { return liste(priorites).indexOf(c) >= 0; });
  }
  // Ce qui empêche une barre de recevoir une série, avant même de lire la semaine ; `null` : rien.
  function refusDeLaBarre(e) {
    if (!racine.THModele.specialiteDe(e.objectif).programme.barreEnPriorite) return 'but';
    return racine.THProfil.estDebutant(e) ? 'debutant' : e.phase === 'seche' ? 'seche' : null;
  }
  // Les passages de cette barre dans la semaine, le plus lourd d'abord : `[{ r, l }]`.
  function passagesDeLaBarre(rts, barre) {
    var sortie = [];
    rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l) {
      if (l.exercise_slug === barre || racine.THGenerateur.barreDeLaPause(l.exercise_slug) === barre) sortie.push({ r: r, l: l, cle: [l.exercise_slug === barre ? 0 : 1, Number(l.reps) || 99, r] });
    }); });
    return sortie.sort(function (a, b) { return a.cle[0] - b.cle[0] || a.cle[1] - b.cle[1] || a.cle[2] - b.cle[2]; });
  }
  function servirLesPriorites(routines, ctx) {
    var G = racine.THGenerateur, S = racine.THSemaine, E = racine.THEquilibres, M = racine.THModele, cat = ctx.catalogue, e = ctx.entree || {};
    var zones = S.ZONES.filter(function (z) { return liste(e.priorites).indexOf(z.cle) >= 0; }), barres = M.BARRES.filter(function (b) { return liste(e.priorites).indexOf(b) >= 0; });
    var sortie = { routines: routines, servies: {}, manques: [] };
    if (!zones.length && !barres.length) return sortie;
    var rts = sortie.routines = M.copieProfonde(routines);
    var debutant = racine.THProfil.estDebutant(e), fiche = M.specialiteDe(e.objectif).programme;
    var P = M.PLAFONDS_DE_SERIES, plafond = debutant && !fiche.debutantSansPlafond ? P.debutant + PRIORITE_PAR_SEMAINE : fiche.volume === 'cibles' && e.reglage === 'charge' ? P.charge : P.priorite;   // « chargé » : jamais plus de 18, priorité comprise (11/12)
    // Une ligne que la table pose déjà au-delà de `SERIES_MAX` (les cinq séries de la calisthénie en haut et bas) peut encore porter le supplément d'une priorité.
    var posees = new Map();
    rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { posees.set(l.exercise_slug, Math.max(posees.get(l.exercise_slug) || 0, Number(l.series) || 0)); }); });
    var serieMaxDe = function (l) { var n = posees.get(l.exercise_slug) || 0; return n > SERIES_MAX ? n + PRIORITE_PAR_LIGNE : SERIES_MAX; };
    // Une spécialité sans matériel de salle (la calisthénie) n'ajoute que ce qui se fait au poids du corps ; la barre de traction reste celle du matériel déclaré.
    var ctxPlace = { catalogue: cat, dureeDe: ctx.dureeDe, entree: fiche.gabarit === 'calisthenie' ? Object.assign({}, e, { materiel: 'poids_du_corps', barre_traction: G.barreDeTractionAbsente(e.materiel, e.barre_traction) ? false : e.barre_traction }) : e };
    var direct = function (l, z) { return liste((cat[l.exercise_slug] || {}).muscles_primaires).filter(function (m) { return z.muscles.indexOf(m) >= 0; }); };
    var estIsolee = function (slug) {
      var f = cat[slug] || {};
      return racine.THMoteur.estIsolation({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) });
    };
    var sousLaMarche = function () { return E.rapportsSousLaMarche(rts, cat); };
    var tient = function (r, l) {
      var vs = volumeDeLaSeance(rts[r], cat), v = volumeDeLaSemaine(rts, cat), w = poidsDe(l, cat);
      return Object.keys(w).every(function (m) { return (vs[m] || 0) <= G.PAR_SEANCE + 1e-9 && (w[m] < 1 || (v[m] || 0) <= plafond + 1e-9); });
    };
    // Le tirage (ou la chaîne) qui manque après la série ajoutée : une série de plus à une ligne qui le porte, sinon une place.
    // Ce qui manque au côté faible, rapport par rapport ; un rapport DÉJÀ sous la marche ne doit pas non plus s'aggraver (il ne bloque la série que s'il est neuf).
    var reequilibrer = function (avant, manqueAvant) {
      for (var tour = 0; tour < 2; tour++) {
        var sous = sousLaMarche();
        if (manqueDesRapports(rts, cat) <= manqueAvant + 1e-9) return true;
        var cle = sous.slice().sort(function (x, y) { return (y.seuil * y.b - y.a) - (x.seuil * x.b - x.a); })[0].cle, classe = CLASSE_DU_RAPPORT[cle], fait = false;
        rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l) {
          if (fait || !reglable(l) || Number(l.series) >= serieMaxDe(l) || !E.classesDe(l.exercise_slug, cat)[classe]) return;
          l.series = Number(l.series) + 1;
          if (tient(r, l)) fait = true; else l.series = Number(l.series) - 1;
        }); });
        if (!fait && !poserUnePlace(rts, MOTIFS_DU_RAPPORT[cle], ctxPlace, function (r, l) { return !!E.classesDe(l.exercise_slug, cat)[classe]; })) break;
      }
      return sousLaMarche().length <= avant;
    };
    // Essaie un geste ; s'il casse un rapport que rien ne répare, la semaine d'avant revient. Rend les séries ajoutées.
    var essai = function (geste) {
      var photo = JSON.stringify(rts), sousAvant = sousLaMarche().length, manqueAvant = manqueDesRapports(rts, cat);
      var n = geste();
      if (n > 0 && reequilibrer(sousAvant, manqueAvant)) return n;
      var rendues = JSON.parse(photo);
      rts.forEach(function (rt, i) { rt.exercices = rendues[i].exercices; });
      return 0;
    };
    barres.forEach(function (b) {
      var passages = passagesDeLaBarre(rts, b), refus = refusDeLaBarre(e) || (passages.length ? null : 'absente'), vues = {}, ajoutees = 0;
      if (refus) { sortie.manques.push({ zone: b, cause: refus }); return; }
      passages.forEach(function (p) {
        if (vues[p.r] || ajoutees >= (b === SOULEVE ? 1 : PASSAGES_DE_BARRE)) return;
        ajoutees += essai(function () {
          var l = rts[p.r].exercices.filter(function (x) { return x.exercise_slug === p.l.exercise_slug; })[0];   // relue : un essai raté rend des lignes neuves
          l.series = Number(l.series) + 1;
          if (!tient(p.r, l)) return 0;
          l.prioritaire = true; vues[p.r] = true; marquer(l, b, l.series - 1, 1);
          return 1;
        });
      });
      if (ajoutees > 0) sortie.servies[b] = ajoutees; else sortie.manques.push({ zone: b, cause: 'plein' });
    });
    zones.forEach(function (z) {
      // `montes` : une zone à plusieurs muscles sert chacun à son tour (24/12/2026, écart 1.9 : les deux séries de « Fessiers et ischios » allaient aux seuls ischios).
      var touchees = {}, montes = {}, ajoutees = 0, seche = e.phase === 'seche', combien = function () { return rts.filter(function (rt) { return liste(rt.exercices).some(function (l) { return direct(l, z).length; }); }).length; };
      if (seche && combien()) { sortie.manques.push({ zone: z.cle, cause: 'seche' }); return; }
      var essayer = function (geste) { var n = essai(geste); ajoutees += n; return n > 0; };
      var poser = function (motifs) {
        return essayer(function () {
          var l = poserUnePlace(rts, motifs, ctxPlace, function (r, ligne, w) {
            if (!direct(ligne, z).length) return false;
            var v = volumeDeLaSemaine(rts, cat);
            return Object.keys(w).every(function (m) { return w[m] < 1 || (v[m] || 0) + SERIES_MIN <= plafond + 1e-9; });
          });
          if (!l) return 0;
          l.prioritaire = true; marquer(l, z.cle, 0, SERIES_MIN);
          return SERIES_MIN;
        });
      };
      // `parmi` : les seuls muscles qu'on renforce (au-delà du compte, seulement ceux restés sous le plancher).
      var monter = function (parmi) {
        var v = volumeDeLaSemaine(rts, cat), cands = [];
        rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l, i) {
          var ms = direct(l, z);
          if (!ms.length || !reglable(l) || Number(l.series) >= serieMaxDe(l) || (parmi && !ms.some(function (m) { return parmi.indexOf(m) >= 0; }))) return;
          var iso = estIsolee(l.exercise_slug);
          cands.push({ r: r, i: i, ms: ms, cle: [Math.min.apply(null, ms.map(function (m) { return montes[m] || 0; })), touchees[r] ? 1 : 0, iso ? 0 : 1, Math.min.apply(null, ms.map(function (m) { return v[m] || 0; })), Number(l.series), r, i] });
        }); });
        cands.sort(function (a, b) { for (var k = 0; k < a.cle.length; k++) if (a.cle[k] !== b.cle[k]) return a.cle[k] - b.cle[k]; return 0; });
        return cands.some(function (c) {
          return essayer(function () {
            var l = rts[c.r].exercices[c.i];
            l.series = Number(l.series) + 1;
            if (!tient(c.r, l)) return 0;
            l.prioritaire = true; touchees[c.r] = true; marquer(l, z.cle, l.series - 1, 1);
            c.ms.forEach(function (m) { montes[m] = (montes[m] || 0) + 1; });
            return 1;
          });
        });
      };
      var motifs = [].concat.apply([], Object.keys(PLAGES).filter(function (g) { return PLAGES[g].muscles.some(function (m) { return z.muscles.indexOf(m) >= 0; }); })
        .map(function (g) { return MOTIFS_DU_GROUPE[g]; }));
      var garanti = GARANTIS[z.cle];
      if (garanti && !rts.some(function (rt) { return liste(rt.exercices).some(function (l) { return l.motif === garanti || contientSlug(G.MOTIFS[garanti], l.exercise_slug); }); })) poser([garanti]);
      var seances = combien();
      var but = seche ? 1 : Math.min(PRIORITE_PAR_SEMAINE, Math.max(1, seances));
      // Un muscle de la zone que la semaine travaille reste au moins au plancher : deux séries d'élévation ne servent pas une priorité « épaules ».
      var sousLePlancher = function () {
        var v = volumeDeLaSemaine(rts, cat);
        return z.muscles.filter(function (m) { return v[m] < M.PLANCHER_DE_SERIES - 1e-9 && rts.some(function (rt) { return liste(rt.exercices).some(function (l) { return direct(l, z).indexOf(m) >= 0; }); }); });
      };
      while (ajoutees < but && (monter() || (ajoutees === 0 && poser(motifs)))) { /* chaque tour ajoute au moins une série */ }
      for (var bas = sousLePlancher(); ajoutees > 0 && bas.length && monter(bas); bas = sousLePlancher()) { /* le muscle de la zone resté sous le plancher, lui seul */ }
      if (ajoutees > 0) sortie.servies[z.cle] = ajoutees;
      else {
        var v = volumeDeLaSemaine(rts, cat), plein = z.muscles.some(function (m) { return v[m] > 0 && v[m] + 1 > plafond; });
        // Aucune séance ne travaille la zone : ou bien aucun exercice n'est faisable, ou bien il y en a un et c'est la place qui manque (les séances courtes du débutant).
        var existe = unExerciceExiste(motifs, cat, ctxPlace.entree);
        var complet = debutant && rts.every(function (rt, r) { return rt.exercices.length >= G.placesMaxDuDebutant(e.jours, r, e.objectif); });
        if (plein && fiche.prioriteEnTete) mettreEnTete(rts, z, cat);
        sortie.manques.push({ zone: z.cle, cause: !seances && !existe ? 'materiel' : !seances && complet ? 'complet' : plein ? 'plein' : 'equilibre', enTete: plein && !!fiche.prioriteEnTete });
      }
    });
    return sortie;
  }
  function contientSlug(l, s) { return liste(l).indexOf(s) >= 0; }

  // `routines` : la sortie de `Generateur.generer` ; `cibles` : `ciblesPour(...)` ; `ctx` : { catalogue, entree }.
  // Rend { routines, ecarts: [{ groupe, valeur, min, max, cause }], volume }.
  function remplir(routines, cibles, ctx) {
    var G = racine.THGenerateur, cat = ctx.catalogue, e = ctx.entree || {}, PS = cibles.parSeance;
    var rts = racine.THModele.copieProfonde(routines), noms = Object.keys(cibles.groupes);
    // 'socle' : ce que la table a posé est un PLANCHER, ligne par ligne ; seul ce que le remplissage ajoute se retire.
    var socle = cibles.mode === 'socle', plancher = new Map();
    if (socle) rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { plancher.set(l, Number(l.series) || 0); }); });
    var plancherDe = function (l) { return Math.max(SERIES_MIN, plancher.get(l) || 0); };
    var apport = function (w, g) { return cibles.groupes[g].muscles.reduce(function (a, m) { return Math.max(a, w[m] || 0); }, 0); };
    var lignesDe = function () {
      var out = [];
      rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l, i) { if (reglable(l)) out.push({ r: r, i: i, l: l, w: poidsDe(l, cat) }); }); });
      return out;
    };
    // M01b : les séries DIRECTES d'un groupe (ses lignes où il est le muscle principal, poids 1) ; un groupe qui porte un plancher `direct` ne le perd jamais
    // (`reduit` et `retire` s'arrêtent dessus), ne compte pas « en excès » à ce plancher (son surplus vient des demi-séries des développés), et passe en tête
    // quand il n'a AUCUNE série directe.
    var directs = function (g) { var t = 0; rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { if (apport(poidsDe(l, cat), g) >= 1) t += Number(l.series) || 0; }); }); return t; };
    var sousPlancher = function (w, n) { return noms.some(function (g) { return cibles.groupes[g].direct > 0 && apport(w, g) >= 1 && directs(g) - n < cibles.groupes[g].direct; }); };
    var ajouts = 0, journal = [];   // « pourquoi ce programme » : chaque ajout, retrait et réglage de séries, avec son groupe
    // 4d-2 — LE TEMPS EST UNE CONTRAINTE : budget = `ctx.dureeMin` (60 par défaut) + 10 % ; le repos de chaque ligne est le repos CONSEILLÉ de
    // base (la même source que les routines créées : `Moteur.reposConseilleDeBase`), jamais les 75 s par défaut de `dureeExercice`.
    var Mo = racine.THMoteur, budget = (Number(ctx.dureeMin) > 0 ? Number(ctx.dureeMin) : DUREE_DEFAUT_MIN) * 60 * (1 + (socle ? 0 : MARGE_DUREE));   // un socle ne remplit QUE le temps déclaré
    var reposDe = function (l) {
      var f = cat[l.exercise_slug] || {};
      var r = Mo.reposConseilleDeBase({ famille: Mo.familleDeRepos({ prim: f.muscles_primaires || [], sec: f.muscles_secondaires || [], stab: f.muscles_stabilisateurs || [], equipement: f.equipement }),
        reps: Number(l.reps) || null, garde: 2 });
      return r ? r.s : null;
    };
    // La MÊME estimation que l'aperçu quand l'app la fournit (`ctx.structureDe` : la structure telle qu'elle sera CRÉÉE, chauffes et repos des routines
    // compris, celle que lit `lectureDuProgramme`) ; sans elle (tests, module seul), l'estimation de base ci-dessous.
    var dureeDe = function (rt) {
      if (typeof ctx.structureDe === 'function') return Mo.dureeEstimee(ctx.structureDe(rt), ctx.parSerie);
      return Mo.dureeEstimee(liste(rt.exercices).map(function (l) {
        var f = cat[l.exercise_slug] || {};
        return { slug: l.exercise_slug, mesure: null, repos: reposDe(l), ch: 0, tr: Number(l.series) || 0, deg: 0, rec: Number(l.reculs) || 0, duree: null,
          prim: f.muscles_primaires || [], sec: f.muscles_secondaires || [], stab: f.muscles_stabilisateurs || [], equipement: f.equipement || null, groupe: null };
      }));
    };
    var note = function (action, slug, g, de, vers) { journal.push({ action: action, exercise_slug: slug, groupe: g, de: de, vers: vers }); };

    // Un pas de `delta` (+1 ou −1) sur une ligne : bornes de la ligne, ≤ PAR_SEANCE par muscle et par séance, aucun groupe au-delà de son
    // plafond (en montée) ni sous son minimum (en descente).
    // 16/12/2026 — le débutant : 4 séries au plus à 2-3 séances, 3 à 4-6 (décision d'Aurélien) ; les autres, SERIES_MAX.
    var serieMax = seriesMaxParLigne(e);
    var memoR = null;
    function rapportsSous() { return racine.THEquilibres.rapportsSousLaMarche(rts, cat).length; }
    function rapportsSousMemo() { if (memoR === null) memoR = rapportsSous(); return memoR; }
    var excesDe = false;   // vrai quand le groupe qu'on réduit dépasse son maximum de plus d'une série : un autre groupe peut alors descendre d'une demi-série sous son minimum
    function permis(L, delta, vol) {
      var n = Number(L.l.series) + delta;
      if (delta < 0 ? n < plancherDe(L.l) : n > serieMax) return false;
      if (delta < 0 && sousPlancher(L.w, 1)) return false;
      if (delta > 0) {
        var vs = volumeDeLaSeance(rts[L.r], cat);
        if (Object.keys(L.w).some(function (m) { return (vs[m] || 0) + L.w[m] > PS + 1e-9; })) return false;
        if (noms.some(function (g) { var a = apport(L.w, g); return a > 0 && totalDuGroupe(vol, cibles.groupes[g]) + a > cibles.groupes[g].plafond + 1e-9; })) return false;
        // 16/12/2026 (décision d'Aurélien : le muscle principal décide) : une montée qui ferait dépasser à un groupe, dont cette ligne est le muscle principal
        // (poids 1), le seuil où la boucle le redescend (maximum + 0,5, le même test que la baisse) est refusée ; les secondaires (0,5) ne bloquent jamais.
        // Sans elle, la montée (cible) et la baisse (maximum) se défaisaient l'une l'autre jusqu'aux 400 tours.
        if (noms.some(function (g) { var a = apport(L.w, g); return a >= 1 && totalDuGroupe(vol, cibles.groupes[g]) + a > cibles.groupes[g].max + 0.5 - 1e-9; })) return false;
        L.l.series = n; var d = dureeDe(rts[L.r]); L.l.series = n - 1;
        if (d > budget) return false;
      } else if (noms.some(function (g) { var a = apport(L.w, g); return a > 0 && totalDuGroupe(vol, cibles.groupes[g]) - a < cibles.groupes[g].min - (excesDe ? TOLERANCE_EXCES : 0) - 1e-9; })) return false;
      return true;
    }
    function meilleure(lignes, g, delta, vol) {
      var cands = [];
      excesDe = delta < 0 && totalDuGroupe(vol, cibles.groupes[g]) > cibles.groupes[g].max + 1;
      lignes.forEach(function (L) {
        var a = apport(L.w, g);
        if (a < 1 || !permis(L, delta, vol)) return;   // monter OU baisser un groupe : seulement par les lignes dont il est le muscle principal (20/12/2026 : la baisse par une ligne secondaire défaisait la montée du groupe dont elle est le principal : 380 va-et-vient, 6 séances, priorité épaules)
        cands.push({ L: L, score: a * 100 - Number(L.l.series) * delta + (delta > 0 && L.l.prioritaire ? 10 : 0) });
      });
      cands.sort(function (x, y) { return y.score - x.score; });
      for (var i = 0; i < cands.length; i++) {
        // jamais bouger une ligne si un rapport (tirage/poussée, chaîne) passe sous la marge à cause d'elle
        var L1 = cands[i].L, v0 = L1.l.series, ref = rapportsSousMemo();
        L1.l.series = v0 + delta;
        var pire = rapportsSous() > ref;
        L1.l.series = v0;
        if (!pire) return L1;
      }
      return null;
    }
    // Une place de plus pour un groupe en manque : la séance la moins chargée où l'exercice choisi tient (≤ PAR_SEANCE, jamais deux fois le même).
    // 24/12/2026 (écart 1.6) — un exercice que ce remplissage a retiré ne se repose pas : ajouté, retiré, ajouté, la boucle ne finissait qu'à sa limite.
    var sortis = {}, ctxAjout = Object.assign({}, ctx, { dureeDe: dureeDe, permis: function (r, slug) { return !sortis[slug]; } });
    function ajouter(g, vol, motifsDe, accepte) {
      return poserUnePlace(rts, motifsDe || MOTIFS_DU_GROUPE[g] || [], ctxAjout, function (r, l, w) {
        if (accepte ? !accepte(w, l.exercise_slug) : apport(w, g) <= 0) return false;
        if (noms.some(function (h) { var a = apport(w, h) * SERIES_MIN; return a > 0 && totalDuGroupe(vol, cibles.groupes[h]) + a > cibles.groupes[h].plafond + 1e-9; })) return false;
        rts[r].exercices.push(l);
        var long = dureeDe(rts[r]) > budget;
        rts[r].exercices.pop();
        if (long) return false;
        ajouts++; note('ajoute', l.exercise_slug, g || (motifsDe ? 'rapport' : null), 0, SERIES_MIN);
        return true;
      }) !== null;
    }
    // Une place de moins pour un groupe en excès : une ligne non principale, déjà au minimum, dont le retrait ne vide aucun autre groupe.
    // 24/12/2026 (écart 7.5) — à apport égal, l'exercice que la personne n'a jamais fait sort d'abord.
    function retirer(g, vol) {
      var best = null, dejaFait = function (slug) { var f = (e.faits || {})[slug]; return !!f && !!f.faitDans12Mois; };
      rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l, i) {
        if (!reglable(l) || l.prioritaire || plancher.has(l) || Number(l.series) > SERIES_MIN) return;
        var w = poidsDe(l, cat), a = apport(w, g);
        if (a <= 0) return;
        if (sousPlancher(w, Number(l.series))) return;
        if (noms.some(function (h) { var b = apport(w, h) * Number(l.series); return h !== g && b > 0 && totalDuGroupe(vol, cibles.groupes[h]) - b < cibles.groupes[h].min - (totalDuGroupe(vol, cibles.groupes[g]) > cibles.groupes[g].max + 1 ? TOLERANCE_EXCES : 0) - 1e-9; })) return;
        var connu = dejaFait(l.exercise_slug);
        if (!best || a > best.a || (a === best.a && best.connu && !connu)) best = { r: r, i: i, a: a, connu: connu };
      }); });
      if (!best) return false;
      var avantR = rapportsSous(), sorti = rts[best.r].exercices.splice(best.i, 1)[0];
      if (racine.THEquilibres.rapportsSousLaMarche(rts, cat).length > avantR) { rts[best.r].exercices.splice(best.i, 0, sorti); return false; }
      note('retire', sorti.exercise_slug, g, sorti.series, 0);
      sortis[sorti.exercise_slug] = true;
      return true;
    }

    // 23/12/2026 (specs/deltas/2026-12-23-series-quand-peu-de-seances.md) — LE REPÈRE BAS D'ABORD : quand le temps ne laisse pas chaque muscle dans sa plage, chacun passe
    // avant tout au repère bas (`Modele.PLANCHER_DE_SERIES`) ; ensuite seulement, le plus loin de sa cible.
    var repere = function (g) { return Math.min(racine.THModele.PLANCHER_DE_SERIES, cibles.groupes[g].max); };
    function sousLeRepere(g, vol) { return totalDuGroupe(vol, cibles.groupes[g]) < repere(g) - 1e-9; }

    for (var tour = 0; tour < 400; tour++) {
      memoR = null;
      var vol = volumeDeLaSemaine(rts, cat), lignes = lignesDe(), agi = false;
      var hauts = noms.filter(function (g) { return !(cibles.groupes[g].direct > 0 && directs(g) <= cibles.groupes[g].direct) && totalDuGroupe(vol, cibles.groupes[g]) > cibles.groupes[g].max + 0.5 - 1e-9; });
      for (var a = 0; a < hauts.length && !agi; a++) {
        var Lb = meilleure(lignes, hauts[a], -1, vol);
        if (Lb) { note('reduit', Lb.l.exercise_slug, hauts[a], Lb.l.series, Number(Lb.l.series) - 1); Lb.l.series = Number(Lb.l.series) - 1; agi = true; } else if (retirer(hauts[a], vol)) agi = true;
      }
      if (agi) continue;
      // 1 bis. Tirage/poussée et chaîne/quadriceps tenus avec la marge du coach (I303, la fonction de « Je corrige ») : le côté en manque monte.
      var sous = racine.THEquilibres.rapportsSousLaMarche(rts, cat);
      for (var q = 0; q < sous.length && !agi; q++) {
        var cl = CLASSE_DU_RAPPORT[sous[q].cle], lc = lignes.filter(function (L) { return racine.THEquilibres.classesDe(L.l.exercise_slug, cat)[cl]; });
        var best = null;
        lc.forEach(function (L) { if (permis(L, 1, vol) && (!best || Number(L.l.series) < Number(best.l.series))) best = L; });
        if (best) { note('monte', best.l.exercise_slug, sous[q].cle, best.l.series, Number(best.l.series) + 1); best.l.series = Number(best.l.series) + 1; agi = true; }
        else if (ajouter(null, vol, MOTIFS_DU_RAPPORT[sous[q].cle], function (w, slug) { return racine.THEquilibres.classesDe(slug, cat)[cl]; })) agi = true;
      }
      if (agi) continue;
      var sansDirect = function (g) { return cibles.groupes[g].direct > 0 && directs(g) === 0; };
      var bas = noms.map(function (g) { return { g: g, manque: cibles.groupes[g].cible - totalDuGroupe(vol, cibles.groupes[g]), cible: cibles.groupes[g].cible }; })
        .filter(function (x) { return x.manque > 0.25; }).sort(function (x, y) { return (sansDirect(x.g) ? 0 : 1) - (sansDirect(y.g) ? 0 : 1) || (sousLeRepere(x.g, vol) ? 0 : 1) - (sousLeRepere(y.g, vol) ? 0 : 1) || y.manque / y.cible - x.manque / x.cible; });   // le groupe le plus loin de SA cible : le dos à 6 sur 12 passe avant les mollets à 4 sur 10
      for (var b = 0; b < bas.length && !agi; b++) {
        if (sansDirect(bas[b].g) && totalDuGroupe(vol, cibles.groupes[bas[b].g]) < cibles.groupes[bas[b].g].min - 0.5 && ajouter(bas[b].g, vol)) { agi = true; break; }
        var Lh = meilleure(lignes, bas[b].g, 1, vol);
        if (Lh) { note('monte', Lh.l.exercise_slug, bas[b].g, Lh.l.series, Number(Lh.l.series) + 1); Lh.l.series = Number(Lh.l.series) + 1; agi = true; }
        else if (totalDuGroupe(vol, cibles.groupes[bas[b].g]) < cibles.groupes[bas[b].g].min - 0.5 && ajouter(bas[b].g, vol)) agi = true;
      }
      if (!agi) break;
    }
    // 4d-2 — le budget de durée : une séance au-delà de durée + 10 % perd d'abord des séries de ses lignes S (jusqu'à 2), puis de ses isolations,
    // puis une isolation, puis une ligne S (il en reste toujours une, et toujours une ligne P) ; jamais une ancre P. Chaque pas est journalisé.
    // Un socle n'est jamais coupé ici : ce que le remplissage lui ajoute tient déjà dans le temps, et le reste passe par le raccourci du programme.
    // Une coupe qui abîme la semaine passe en dernier (`degatDeLaCoupe`) : jamais les mollets à zéro tant que le dos a dix séries.
    var degat = degatDeLaCoupe(rts, cat, G.exemptsDesPriorites(Object.keys(cat).filter(function (x) { return rts.some(function (rt) { return liste(rt.exercices).some(function (l) { return l.exercise_slug === x; }); }); }), e.priorites, cat));
    if (!socle) rts.forEach(function (rt) {
      for (var k = 0; k < 60 && dureeDe(rt) > budget; k++) {
        var ex = liste(rt.exercices), choix = null;
        var nbS = ex.filter(function (l) { return l.role === 'S'; }).length;
        [0, 1, 2].forEach(function (niveau) {
          [[false, true], [false, false], [true, false], [true, true]].forEach(function (pas) {     // [retirer ?, une ligne S ?]
            for (var i = ex.length - 1; i >= 0 && !choix; i--) {
              var l = ex[i];
              if (!reglable(l) || (l.role === 'S') !== pas[1] || (pas[0] ? pas[1] && nbS <= 1 : Number(l.series) <= SERIES_MIN)) continue;
              if (niveau < 2 && degat(l, pas[0] ? 0 : Number(l.series) - 1) > niveau) continue;
              choix = { i: i, retire: pas[0] };
            }
          });
        });
        if (!choix) break;
        var cible = ex[choix.i];
        if (choix.retire) { note('retire', cible.exercise_slug, 'duree', cible.series, 0); ex.splice(choix.i, 1); }
        else { note('reduit', cible.exercise_slug, 'duree', cible.series, Number(cible.series) - 1); cible.series = Number(cible.series) - 1; }
      }
    });
    return { routines: rts, ecarts: ecartsDe(rts, cibles, cat), volume: volumeDeLaSemaine(rts, cat), ajouts: ajouts, journal: journal, durees: rts.map(dureeDe), budgetS: budget };
  }

  // Les groupes hors de leur plage, lus sur la semaine TELLE QU'ELLE EST : `remplir` les rend sur la sienne, la chaîne de construction les relit sur la semaine finie
  // (après les priorités, le raccourci et l'équilibre) : l'aperçu ne cite jamais un compte d'avant.
  // 23/12/2026 — « Changer de format » : par groupe de cible, les séries de la semaine (comptées comme partout) et le nombre de séances où il est principal.
  function tableauDeLaSemaine(rts, cibles, cat) {
    var fin = volumeDeLaSemaine(rts, cat);
    return Object.keys(cibles.groupes).map(function (g) {
      var Gr = cibles.groupes[g];
      var fois = rts.filter(function (rt) {
        return liste(rt.exercices).some(function (l) { var w = poidsDe(l, cat); return Gr.muscles.some(function (m) { return w[m] >= 1; }); });
      }).length;
      return { cle: g, nom: nomDuGroupe(g), series: totalDuGroupe(fin, Gr), fois: fois };
    });
  }

  // Les séries de la semaine par groupe de `cibles`, toutes (`ecartsDe` ne rend que ce qui sort de sa plage).
  function seriesParGroupe(rts, cibles, cat) {
    var v = volumeDeLaSemaine(rts, cat), sortie = {};
    Object.keys(cibles.groupes).forEach(function (g) { sortie[g] = totalDuGroupe(v, cibles.groupes[g]); });
    return sortie;
  }
  function ecartsDe(rts, cibles, cat) {
    var ecarts = [], fin = volumeDeLaSemaine(rts, cat), lignes = rts.reduce(function (t, rt) { return t.concat(liste(rt.exercices)); }, []);
    Object.keys(cibles.groupes).forEach(function (g) {
      var Gr = cibles.groupes[g], v = totalDuGroupe(fin, Gr);
      if (v >= Gr.min - TOLERANCE - 1e-9 && v <= Gr.max + TOLERANCE + 1e-9) return;
      var porte = lignes.some(function (l) { var w = poidsDe(l, cat); return Gr.muscles.some(function (m) { return w[m] > 0; }); });
      ecarts.push({ groupe: g, valeur: v, min: Gr.min, max: Gr.max, porte: porte,
        cause: !porte ? 'aucun exercice faisable ne porte ce groupe (matériel ou exercices écartés)' :
          v < Gr.min ? 'séries au plafond de ligne, de séance ou d\'un autre groupe' : 'séries au minimum de ligne, ou nécessaires à un autre groupe' });
    });
    return ecarts;
  }

  // Le repère par muscle et par séance (`Generateur.PAR_SEANCE`, I301), après les replis du matériel : une séance qui le dépasse rend une série, d'abord sur une ligne où ce
  // muscle n'est que secondaire, puis sur la ligne qui en porte le plus. Jamais une ancre ni une priorité, jamais sous SERIES_MIN. Modifie `rts` en place.
  function tenirLeRepereParSeance(rts, cat) {
    rts.forEach(function (rt) {
      for (var tour = 0; tour < 8; tour++) {
        var v = volumeDeLaSeance(rt, cat), trop = Object.keys(v).filter(function (m) { return v[m] > racine.THGenerateur.PAR_SEANCE + 1e-9; })[0];
        if (!trop) return;
        var l = liste(rt.exercices).filter(function (x) { return reglable(x) && !x.prioritaire && Number(x.series) > SERIES_MIN && poidsDe(x, cat)[trop] > 0; })
          .sort(function (x, y) { return poidsDe(x, cat)[trop] - poidsDe(y, cat)[trop] || Number(y.series) - Number(x.series); })[0];
        if (!l) return;
        l.series = Number(l.series) - 1;
      }
    });
  }

  // LE REPÈRE BAS, SUR LA SEMAINE FINIE (23/12/2026, specs/deltas/2026-12-23-series-quand-peu-de-seances.md) : après les priorités et les coupes, un muscle sous le repère bas
  // (`Modele.PLANCHER_DE_SERIES`) prend des séries, dans la même séance, à des muscles qui restent dans leur plage (à `ECHANGE` séries près), ou qui
  // restent mieux servis que lui par rapport à leur plage, et jamais sous le repère. Un échange entier ou rien : jamais une
  // ancre, une priorité ni une série du socle, jamais une séance plus longue, jamais un rapport aggravé, jamais un autre muscle passé sous le repère.
  // `ctx` : celui d'`equilibrerLaSemaine`, plus `cibles` (`ciblesPour`). Modifie `rts` en place et le rend.
  function servirLeRepereBas(rts, ctx) {
    var G = racine.THGenerateur, cat = ctx.catalogue, e = ctx.entree || {}, cibles = ctx.cibles.groupes, noms = Object.keys(cibles), serieMax = seriesMaxParLigne(e);
    var repere = function (g) { return Math.min(racine.THModele.PLANCHER_DE_SERIES, cibles[g].max); };
    var apport = function (w, g) { return cibles[g].muscles.reduce(function (a, m) { return Math.max(a, w[m] || 0); }, 0); };
    var totaux = function () { var v = volumeDeLaSemaine(rts, cat), t = {}; noms.forEach(function (g) { t[g] = totalDuGroupe(v, cibles[g]); }); return t; };
    // Un muscle d'une zone prioritaire garde son supplément au-dessus de sa plage, quand la semaine est finie : les coupes et les jours pleins ne le lui reprennent pas.
    var choisi = choisisPar(e);
    var but = function (g) { return choisi(g) ? Math.min(cibles[g].plafond, Math.max(repere(g), cibles[g].min + PRIORITE_PAR_SEMAINE)) : repere(g); };
    var manqueA = function (t, g) { return Math.max(0, but(g) - t[g]); };
    // Deux muscles choisis se partagent la place (biceps et triceps) : l'un peut rendre une demi-série à l'autre quand, ensemble, il leur en manque moins.
    var manqueDesChoisis = function (t) { return noms.filter(choisi).reduce(function (a, g) { return a + manqueA(t, g); }, 0); };
    var direct = function (g) { return rts.reduce(function (a, rt) { return liste(rt.exercices).reduce(function (b, l) { return b + (apport(poidsDe(l, cat), g) >= 1 ? Number(l.series) || 0 : 0); }, a); }, 0); };
    // Un groupe qui porte un plancher de séries directes (`PLAGES[g].direct` : triceps, biceps, arrière d'épaule) et n'en a AUCUNE : les séries des gros mouvements ne le
    // remplacent pas. Il prend une petite place dans un jour qui travaille cette partie du corps.
    var nu = function (g) { return cibles[g].direct > 0 && direct(g) === 0; };
    // Le socle ne donne rien, sauf à une priorité : ses exercices secondaires, jamais une barre.
    // Le dernier gros mouvement de son genre ne part jamais pour servir un autre muscle. Le genre se lit dans `Equilibres.classesDe` : tirer et pousser, à l'horizontale et à la
    // verticale, la chaîne postérieure, les quadriceps. Des tractions restent même avec un rowing ; un développé incliné peut partir quand le couché reste.
    var gros = function (l) { return l.role !== 'I' && l.role !== 'T'; }, genres = function (l) { return racine.THEquilibres.classesDe(l.exercise_slug, cat); };
    var dernierGros = function (l) {
      return Number(l.series) <= SERIES_MIN && gros(l) && Object.keys(genres(l)).some(function (c) {
        return !rts.some(function (rt) { return liste(rt.exercices).some(function (x) { return x !== l && gros(x) && genres(x)[c]; }); });
      });
    };
    var cede = function (l, g) {
      if (dernierGros(l)) return false;
      if (!reglable(l) || l.prioritaire || liste(ctx.exemptes).indexOf(l.exercise_slug) >= 0) return false;
      if (ctx.cibles.mode === 'socle' && l.role !== 'I' && !(choisi(g) && (cat[l.exercise_slug] || {}).equipement !== 'barre')) return false;
      return Number(l.series) > SERIES_MIN || l.role === 'I' || (choisi(g) && (cat[l.exercise_slug] || {}).equipement !== 'barre');
    };
    // Jusqu'où un muscle `h` peut descendre pour servir `g`. Une priorité sous sa plage : jusqu'au repère bas. Son supplément : près de sa plage. Sinon, près de sa plage, ou mieux servi (par rapport à elle) que `g` au repère.
    var plancherDuDon = function (h, g, valeur) {
      if (choisi(g)) return valeur < cibles[g].min - 1e-9 ? repere(h) : Math.max(repere(h), cibles[h].min - ECHANGE);
      return Math.min(cibles[h].min - ECHANGE, Math.max(repere(h), cibles[h].min * repere(g) / cibles[g].min));
    };
    // Une série ; une ligne déjà au minimum ne se coupe pas en deux : elle rend sa place.
    var rend = function (l) { return Number(l.series) > SERIES_MIN ? 1 : Number(l.series); };
    // Un échange dans la séance `r` pour le groupe `g` : jusqu'à quatre séries rendues, puis une série de plus (ou une place). Rend `true` si la semaine y gagne.
    var essayer = function (g, r, avant) {
      var rt = rts[r], duree = ctx.budgetS === null ? null : Math.max(ctx.budgetS, ctx.dureeDe(rt)), rapports = manqueDesRapports(rts, cat);
      // 25/12/2026 — `ctx.enchainer(rt)` : quand les paires du coach se posent après les échanges (une priorité servie d'abord), la séance tient aussi avec celles qu'elle permet, et les prend.
      var dansLeTemps = function (x) { return duree === null || ctx.dureeDe(x) <= duree + 1e-9; };
      var tient = function () {
        var t = totaux(), vs = volumeDeLaSeance(rt, cat);
        return t[g] > avant[g] + 1e-9 && noms.every(function (h) { return t[h] <= Math.max(cibles[h].plafond, avant[h]) + 1e-9 && (manqueA(t, h) <= manqueA(avant, h) + 1e-9 || (choisi(g) && choisi(h) && t[h] >= (avant[h] < cibles[h].min ? repere(h) : cibles[h].min) - 1e-9)); }) &&
          (!choisi(g) || manqueDesChoisis(t) < manqueDesChoisis(avant) - 1e-9) &&
          Object.keys(vs).every(function (m) { return vs[m] <= G.PAR_SEANCE + 1e-9; }) && manqueDesRapports(rts, cat) <= rapports + 1e-9 && (dansLeTemps(rt) || (!!ctx.enchainer && dansLeTemps(ctx.enchainer(rt))));
      };
      // L'échange tient : chaque série donnée pour rien revient à son exercice.
      var dons = [];
      var garder = function () {
        dons.forEach(function (l) {
          if (rt.exercices.indexOf(l) < 0) return;
          l.series = Number(l.series) + 1;
          if (!tient()) l.series = Number(l.series) - 1;
        });
        if (!dansLeTemps(rt)) rt.exercices = ctx.enchainer(rt).exercices;
        return true;
      };
      var monter = function (max) {
        return liste(rt.exercices).filter(function (l) { return reglable(l) && Number(l.series) < max && apport(poidsDe(l, cat), g) >= 1; }).some(function (l) {
          l.series = Number(l.series) + 1;
          if (tient()) return true;
          l.series = Number(l.series) - 1;
          return false;
        });
      };
      for (var k = 0; k <= 4; k++) {
        if (monter(serieMax)) return garder();
        if (!liste(rt.exercices).some(function (l) { return reglable(l) && Number(l.series) < serieMax && apport(poidsDe(l, cat), g) >= 1; })) {
          var posee = poserUnePlace(rts, MOTIFS_DU_GROUPE[g] || [], { catalogue: cat, entree: e, dureeDe: ctx.dureeDe }, function (q, l, w) {
            if (q !== r || apport(w, g) < 1) return false;
            rt.exercices.push(l); var bon = tient(); rt.exercices.pop();
            return bon;
          });
          if (posee) return garder();
          // Un muscle choisi dont les exercices sont au plus haut, et sans autre exercice possible ce jour-là : une série de plus (`PRIORITE_PAR_LIGNE`), pas un autre jour.
          if (choisi(g) && monter(serieMax + PRIORITE_PAR_LIGNE)) return garder();
        }
        var t = totaux(), donneur = null;
        rt.exercices.slice().forEach(function (l) {
          var w = poidsDe(l, cat);
          if (!cede(l, g) || apport(w, g) >= (choisi(g) ? 1 : 1e-9)) return;   // pour un muscle choisi, une demi-série se rend contre une série directe
          var n = rend(l);
          var marge = Math.min.apply(null, noms.map(function (h) {
            var a = apport(w, h);
            if (a >= 1 && cibles[h].direct > 0 && direct(h) - n < cibles[h].direct) return -1;
            return a > 0 ? t[h] - a * n - plancherDuDon(h, g, avant[g]) : Infinity;
          }));
          if (marge < -1e-9) return;
          // D'abord un don qui ne dérègle pas tirage et poussée, puis le plus petit, puis celui du muscle le mieux servi.
          var place = rt.exercices.indexOf(l), series = l.series, avantDon = manqueDesRapports(rts, cat);
          if (n > 1) rt.exercices.splice(place, 1); else l.series = Number(series) - 1;
          var d = { l: l, marge: marge, n: n, trop: manqueDesRapports(rts, cat) > avantDon + 1e-9 ? 1 : 0 };
          if (n > 1) rt.exercices.splice(place, 0, l);
          l.series = series;
          if (!donneur || (d.trop - donneur.trop || d.n - donneur.n || donneur.marge - d.marge) < 0) donneur = d;
        });
        if (!donneur) return false;
        if (donneur.n > 1) {
          rt.exercices.splice(rt.exercices.indexOf(donneur.l), 1);
          // Le partenaire d'un exercice parti ne s'enchaîne plus avec personne.
          var reste = donneur.l.groupe_superset == null ? [] : rt.exercices.filter(function (x) { return x.groupe_superset === donneur.l.groupe_superset; });
          if (reste.length === 1) { reste[0].groupe_superset = null; delete reste[0].superset_habituel; }
        } else { donneur.l.series = Number(donneur.l.series) - 1; dons.push(donneur.l); }
      }
      return false;
    };
    // Dans l'ordre : chaque muscle au repère bas (les choisis d'abord), une série directe à qui n'en a aucune, puis ceux dont la plage part de zéro (les abdominaux : l'extension
    // de triceps passe devant quand la séance est limitée, décision du 16/12/2026), puis le supplément des choisis.
    var rangDuService = function (t, g) { return t[g] < repere(g) - 1e-9 && (choisi(g) || PLAGES[g].lo > 0) ? (choisi(g) ? 0 : 1) : nu(g) ? 2 : t[g] < repere(g) - 1e-9 ? 3 : 4; };
    for (var tour = 0; tour < 24; tour++) {
      var avant = totaux();
      var fait = noms.filter(function (g) { return manqueA(avant, g) > 1e-9 || nu(g); }).sort(function (x, y) { return rangDuService(avant, x) - rangDuService(avant, y) || avant[x] - avant[y]; }).some(function (g) {
        // 24/12/2026 (écart 1.3) — d'abord monter une ligne qui peut l'être, puis un jour qui ne travaille pas encore ce muscle ; un second exercice du même muscle le même jour
        // vient en dernier.
        var rangDuJour = function (rt) {
          var siennes = liste(rt.exercices).filter(function (l) { return apport(poidsDe(l, cat), g) >= 1; });
          return !siennes.length ? 1 : siennes.some(function (l) { return reglable(l) && Number(l.series) < serieMax; }) ? 0 : 2;
        };
        return rts.map(function (rt, r) { return r; }).sort(function (x, y) { return rangDuJour(rts[x]) - rangDuJour(rts[y]) || x - y; }).some(function (r) {
          var rt = rts[r], photo = racine.THModele.copieProfonde(rt.exercices);
          if (essayer(g, r, avant)) return true;
          rt.exercices = photo;
          return false;
        });
      });
      if (!fait) break;
    }
    return rts;
  }

  // LE DERNIER REGARD SUR LA SEMAINE (23/12/2026, I303) : quand la spécialité tient l'équilibre (`programme.equilibre`), une semaine construite ne sort pas avec trop peu de
  // tirage pour sa poussée (ou de chaîne pour ses quadriceps), quels que soient la table, le matériel et le temps. À chaque tour, UN geste qui réduit le manque, le moins
  // coûteux d'abord : une série de plus au côté faible si la séance a la place ; la même série prise au côté fort (dans la séance, sinon ailleurs) ; une série de moins au côté
  // fort. Jamais une ancre (rôle P) ni une priorité, jamais un muscle fait passer sous le plancher, jamais une séance au-delà de sa durée. Sans geste possible (aucun exercice
  // de tirage avec ce matériel), la semaine reste telle quelle et le validateur le dit.
  // `ctx` : { catalogue, entree, dureeDe(rt) → secondes, budgetS (null : aucun), exemptes }.
  function equilibrerLaSemaine(routines, ctx) {
    var M = racine.THModele, G = racine.THGenerateur, E = racine.THEquilibres, cat = ctx.catalogue, e = ctx.entree || {};
    var rts = M.copieProfonde(routines);
    tenirLeRepereParSeance(rts, cat);
    if (!M.specialiteDe(e.objectif).programme.equilibre) return rts;
    var serieMax = seriesMaxParLigne(e);
    var libre = function (l) { return reglable(l) && !l.prioritaire && liste(ctx.exemptes).indexOf(l.exercise_slug) < 0; };
    var sousLePlancher = function () {
      var v = volumeDeLaSemaine(rts, cat);
      return Object.keys(PLAGES).filter(function (g) { return totalDuGroupe(v, PLAGES[g]) < M.PLANCHER_DE_SERIES - 1e-9; }).length;
    };
    var tropPleine = function (r) {
      var v = volumeDeLaSeance(rts[r], cat);
      return Object.keys(v).some(function (m) { return v[m] > G.PAR_SEANCE + 1e-9; });
    };
    // 24/12/2026 — une semaine à jours purs ne peut pas loger un tirage le jour « pousser » : l'équilibre ne se paie pas en faisant sortir un muscle de sa plage.
    var cibles = ctx.cibles && rts.some(function (rt) { return liste(rt.exercices).some(function (l) { return l.jourPur; }); }) ? ctx.cibles.groupes : {};
    var horsPlage = function () {
      var v = volumeDeLaSemaine(rts, cat);
      return Object.keys(cibles).filter(function (g) { return totalDuGroupe(v, cibles[g]) < cibles[g].min - 1e-9; }).length;
    };
    for (var tour = 0; tour < 12; tour++) {
      var sous = E.rapportsSousLaMarche(rts, cat), meilleur = null, manque = manqueDesRapports(rts, cat), planchers = sousLePlancher(), plages = horsPlage();
      if (!sous.length) break;
      var durees = ctx.budgetS === null ? [] : rts.map(ctx.dureeDe);
      sous.forEach(function (x) {
        var R = E.RAPPORTS.filter(function (y) { return y.cle === x.cle; })[0], faibles = [null], forts = [null];
        rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l) {
          var c = E.classesDe(l.exercise_slug, cat);
          if (reglable(l) && c[R.a] && !c[R.b] && Number(l.series) < serieMax) faibles.push({ r: r, l: l, de: 1 });
          // Une reprise du socle (`zone`) peut rendre une série, jamais sa place, et seulement quand aucune autre ligne ne suffit.
          if (l.zone && l.role !== 'P' && !l.reculs && !l.entretien && !l.duree_s && !l.prioritaire && liste(ctx.exemptes).indexOf(l.exercise_slug) < 0 && c[R.b] && !c[R.a] && Number(l.series) > SERIES_MIN) {
            forts.push({ r: r, l: l, de: -1, reprise: true });
          } else if (libre(l) && c[R.b] && !c[R.a]) {
            if (Number(l.series) > SERIES_MIN) forts.push({ r: r, l: l, de: -1 });
            else if (rt.exercices.length > 3) forts.push({ r: r, l: l, de: -Number(l.series) });
          }
        }); });
        faibles.forEach(function (f) { forts.forEach(function (g) {
          if (!f && !g) return;
          var gestes = [f, g].filter(Boolean);
          gestes.forEach(function (x2) { x2.l.series = Number(x2.l.series) + x2.de; });
          var reste = manqueDesRapports(rts, cat);
          var tient = reste < manque - 1e-9 && sousLePlancher() <= planchers && horsPlage() <= plages && !(f && tropPleine(f.r)) &&
            (ctx.budgetS === null || !f || ctx.dureeDe(rts[f.r]) <= Math.max(ctx.budgetS, durees[f.r]) + 1e-9);
          gestes.forEach(function (x2) { x2.l.series = Number(x2.l.series) - x2.de; });
          if (!tient) return;
          var cout = [g && g.reprise ? 1 : 0, f && !g ? 0 : f && f.r === g.r ? 1 : f ? 2 : 3, g && g.de < -1 ? 1 : 0, reste];
          var mieux = !meilleur || cout.some(function (n, i) { return n < meilleur.cout[i] - 1e-9 && cout.slice(0, i).every(function (m2, j) { return Math.abs(m2 - meilleur.cout[j]) < 1e-9; }); });
          if (mieux) meilleur = { cout: cout, gestes: gestes };
        }); });
      });
      if (!meilleur) {
        // Aucune ligne à régler : une place de plus au côté faible ; si la séance n'a pas le temps, elle prend celle d'une ligne du côté fort (la dernière).
        var posee = sous.some(function (x4) {
          var classe = CLASSE_DU_RAPPORT[x4.cle], R4 = E.RAPPORTS.filter(function (y) { return y.cle === x4.cle; })[0], essayees = [];
          for (;;) {
            var r4 = -1, l4 = poserUnePlace(rts, MOTIFS_DU_RAPPORT[x4.cle], { catalogue: cat, entree: e, dureeDe: ctx.dureeDe }, function (r, l) {
              if (essayees.indexOf(r) >= 0 || !E.classesDe(l.exercise_slug, cat)[classe]) return false;
              r4 = r; return true;
            });
            if (!l4) return false;
            essayees.push(r4);
            var avant = rts[r4].exercices.filter(function (l) { return l !== l4; });
            var gagne = function () { return manqueDesRapports(rts, cat) < manque - 1e-9 && sousLePlancher() <= planchers && (ctx.budgetS === null || ctx.dureeDe(rts[r4]) <= Math.max(ctx.budgetS, durees[r4]) + 1e-9); };
            if (gagne()) return true;
            var cedee = avant.filter(function (l) { var c = E.classesDe(l.exercise_slug, cat); return libre(l) && c[R4.b] && !c[classe]; }).pop();
            if (cedee) { rts[r4].exercices = avant.map(function (l) { return l === cedee ? l4 : l; }); if (gagne()) return true; }
            rts[r4].exercices = avant;
          }
        });
        if (posee) continue;
        break;
      }
      meilleur.gestes.forEach(function (x3) { x3.l.series = Number(x3.l.series) + x3.de; });
      rts.forEach(function (rt) { rt.exercices = liste(rt.exercices).filter(function (l) { return Number(l.series) > 0; }); });
    }
    return rts;
  }

  var api = {
    ciblesPour: ciblesPour,
    equilibrerLaSemaine: equilibrerLaSemaine,
    servirLeRepereBas: servirLeRepereBas, ordonnerLesSeances: ordonnerLesSeances,
    remplir: remplir,
    servirLesPriorites: servirLesPriorites, clesServies: clesServies, refusDeLaBarre: refusDeLaBarre, travaille: travaille, servirLAssistance: servirLAssistance, choisisPar: choisisPar,
    unExerciceExiste: unExerciceExiste, manqueDesRapports: manqueDesRapports, seriesDirectes: seriesDirectes,
    degatDeLaCoupe: degatDeLaCoupe,
    ecartsDe: ecartsDe, seriesParGroupe: seriesParGroupe,
    tableauDeLaSemaine: tableauDeLaSemaine,
    PRIORITE_PAR_SEMAINE: PRIORITE_PAR_SEMAINE,
    nomDuGroupe: nomDuGroupe,
    PRINCIPAUX: PRINCIPAUX, gardienDeLaSemaine: gardienDeLaSemaine, lignesDeLaStructure: lignesDeLaStructure, groupesSousLePlancher: groupesSousLePlancher, phraseDeLaCoupe: phraseDeLaCoupe, avecArticle: avecArticle, motifsDuGroupe: function (g) { return liste(MOTIFS_DU_GROUPE[g]); },
    TOLERANCE: TOLERANCE,
    DUREE_DEFAUT_MIN: DUREE_DEFAUT_MIN,
    SERIES_MIN: SERIES_MIN,
    SERIES_MAX: SERIES_MAX,
    PLAGES: PLAGES,
    REGLAGES: REGLAGES,
    REGLAGE_DES_GROS: REGLAGE_DES_GROS,
    PLAFOND: PLAFOND,
    PLAFOND_CHARGE: PLAFOND_CHARGE,
    SANS_CIBLE: SANS_CIBLE
  };

  racine.THCibles = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

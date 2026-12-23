// v2/js/construction-par-cibles.js — la construction PILOTÉE PAR DES CIBLES DE VOLUME PAR MUSCLE (Muscle seulement), côté PUR.
//
// PR 4a « création de programme » (11/12/2026) : `ciblesPour(entree)`. NON APPELÉ par app.js ni par `generer` : une lecture,
// mesurée, en attendant l'accord d'Aurélien (le branchement est une autre PR). Rien d'écrit, aucun DOM, aucun réseau.
//
// POURQUOI. `generer` choisit une table écrite à la main (`GABARITS`) sans compter les séries par muscle : chaque règle ajoutée
// après coup redéplace un autre muscle (fessiers 16,5 contre quadriceps 10,5 en Muscle 4 j). Ici le volume par muscle est la
// CIBLE, et les places viennent la remplir (PR 4b).
//
// ÉTIQUETAGE (aucune étiquette de source pour une règle C ou K) :
//   · K — TOUTES les plages ci-dessous sont des CONVENTIONS de Trainbase. Les chiffres viennent de blogs d'entraîneurs
//         (Renaissance Periodization, 2020 : MEV, début et fin de la zone « MAV »), qui varient selon la source : aucune étude
//         ne les fixe. Les trois réglages « léger · standard · chargé » (un nombre de séries par muscle, léger, standard ou chargé) sont
//         une décision d'Aurélien (11/12), à mesurer.
//   · C — le plafond de 11 séries d'un muscle par SÉANCE (`Generateur.PAR_SEANCE`) est un consensus de coachs, sans source lue.
//   · HYPOTHÈSE de l'agent, aucune source lue : les plages des fessiers (4-14) et des abdominaux (0-12) — elles viennent de la
//         mesure du gabarit actuel (MESURE-3-REGLAGES : fessiers ≤ 14) et non d'un blog ; à valider par Aurélien.
//
// COMPTAGE : séries FRACTIONNAIRES (`Semaine.musclesPonderes` : 1, ½, ¼), jamais recopié ici ; une cible porte sur un GROUPE de
// muscles comptés ensemble (le « dos » = grand dorsal + haut du dos).
//
// PÉRIMÈTRE : le but `muscle` SEULEMENT. Force, Les deux, Forme, calisthénie et `sans_reponse` (menu « force », pas une demande de
// volume) rendent `null` : leur construction est intacte. Débutant et 65 ans et plus : le plafond de 20 s'applique ; AUCUN plafond
// « plus bas » n'est inventé (les sources disent « plus bas » sans chiffre) — exclusion documentée, à décider.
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
  var PLAFOND_PRIORITE = racine.THModele.PLAFONDS_DE_SERIES.priorite;   // K : un muscle en priorité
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

  // Les muscles que les priorités désignent : les muscles des ZONES prioritaires (`Semaine.ZONES`, comme `exemptsDesPriorites`).
  // Une priorité qui n'est pas une zone (une barre, les tractions) ne change pas les cibles : elle choisit des exercices.
  function musclesPrioritaires(priorites) {
    var out = {};
    racine.THSemaine.ZONES.forEach(function (z) {
      if (liste(priorites).indexOf(z.cle) >= 0) z.muscles.forEach(function (m) { out[m] = true; });
    });
    return out;
  }

  // `entree` : { objectif, reglage ('leger'|'standard'|'charge', défaut 'standard'), priorites }.
  // Rend `null` hors du but `muscle`, sinon :
  //   { reglage, plafond, parSeance, groupes: { groupe: { muscles, min, max, cible, plafond, prioritaire } }, sansCible }
  //   min..max : la plage du réglage ; cible : où la construction VISE (le milieu, le haut pour une priorité) ;
  //   plafond : jamais au-delà (20 · 22 avec une priorité · 18 en « chargé »).
  function ciblesPour(entree) {
    var e = entree || {};
    if (e.objectif !== 'muscle') return null;          // PÉRIMÈTRE : Muscle seulement (voir l'en-tête)
    // 16/12/2026 (décision d'Aurélien) — le débutant ne choisit pas son volume : réglage « léger » et jamais plus de 12 séries par muscle et par semaine (convention [K]),
    // pour que le volume n'explose pas quand il choisit 6 séances.
    var debutant = racine.THProfil.estDebutant(e);
    var reglage = debutant ? (racine.THGenerateur.bornerJours(e.jours) >= 4 ? 'standard' : 'leger') : REGLAGES.indexOf(e.reglage) >= 0 ? e.reglage : 'standard';
    var prio = musclesPrioritaires(e.priorites);
    var groupes = {};
    Object.keys(PLAGES).forEach(function (g) {
      var p = PLAGES[g];
      var bande = p.gros ? REGLAGE_DES_GROS[reglage].slice() : tiers(p.lo, p.hi, reglage);
      var prioritaire = p.muscles.some(function (m) { return prio[m]; });
      var plafond = debutant ? racine.THModele.PLAFONDS_DE_SERIES.debutant : reglage === 'charge' ? PLAFOND_CHARGE : prioritaire ? PLAFOND_PRIORITE : PLAFOND;
      var max = Math.min(bande[1], plafond), min = Math.min(bande[0], max);
      // Une priorité vise le HAUT de la plage ; sinon le milieu.
      var cible = prioritaire ? max : demi((min + max) / 2);
      groupes[g] = { muscles: p.muscles.slice(), min: min, max: max, cible: cible, plafond: plafond, prioritaire: prioritaire, direct: p.direct || 0 };
    });
    return { reglage: reglage, plafond: PLAFOND, parSeance: racine.THGenerateur.PAR_SEANCE, groupes: groupes, sansCible: SANS_CIBLE.slice() };
  }

  // ── PR 4b — LES SQUELETTES ET LE REMPLISSAGE (lecture seule, non branché) ─────────────────────────────────────────────────
  // Le SQUELETTE d'une semaine = les PLACES de `GABARITS` (motif, rôle), sans compte de séries : la table ne dit plus combien, seulement
  // où. `remplir` prend les routines que `Generateur.generer` bâtit sur ce squelette (le choix des exercices, le matériel, les zones à
  // ménager, les priorités d'exercice restent ceux du générateur : rien n'est recopié) et RÈGLE LES SÉRIES de chaque ligne pour que
  // chaque groupe de muscles tombe dans sa plage. Il n'AJOUTE PAS de place (limite de la PR 4b, notée) : un groupe sans place capable
  // de le porter est rendu dans `ecarts` avec sa cause, jamais caché.
  var DUREE_DEFAUT_MIN = 60, MARGE_DUREE = 0.10;   // K : l'écran TEMPS n'existe pas dans le module ; défaut 60 min, tolérance de 10 %
  var TOLERANCE_EXCES = 0.5;              // K : voir `remplir` (réduire un groupe en excès)
  var TOLERANCE = 0.5;                    // K : un groupe peut tomber d'une demi-série sous sa plage pour en rendre une autre
  var SERIES_MIN = 2, SERIES_MAX = 4;     // K : une ligne de travail tient entre 2 et 4 séries (3 de base). 12/12 : 5 → 4. Aucune source lue ne fixe un plafond par exercice (Schoenfeld 2016, Pelland 2024 et Henselmans, lus en résumé : rien par exercice) ; 5×10 de mollets a été toléré (Frontiers 2023, n=14) ; au-delà de 4 on AJOUTE une place (mesure : 102 lignes à 5 séries sur 688 → 0, 30 places de plus, 6 écarts de plage de plus sur 330 groupes)

  // Les séries par muscle d'UNE séance : la somme unique `Semaine.sommeDesSeries` en comptage de composés (`{ compose: true }`, jamais un poids recopié).
  function volumeDeLaSeance(rt, cat) {
    return racine.THSemaine.sommeDesSeries(liste(rt.exercices).map(function (l) { return { exo: cat[l.exercise_slug], n: Number(l.series) || 0 }; }), { compose: true });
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
  // Une ligne dont les séries se règlent : ni famille (reculs, zone lourde), ni durée (cardio, tenue), ni exercice sans reps, ni ANCRE (rôle P : ses séries restent celles du rôle).
  function reglable(l) { return l.role !== 'P' && !l.reculs && !l.zone && !l.duree_s && !l.entretien && Number(l.series) > 0; }

  // Poids d'UNE série de la ligne sur chaque muscle (mesuré par la même somme : `Semaine.sommeDesSeries`).
  var POIDS = new WeakMap();   // par catalogue : slug → poids d'une série (la somme unique, mesurée une fois)
  function poidsDe(l, cat) {
    var m = POIDS.get(cat); if (!m) { m = {}; POIDS.set(cat, m); }
    if (!m[l.exercise_slug]) m[l.exercise_slug] = racine.THSemaine.sommeDesSeries([{ exo: cat[l.exercise_slug], n: 1 }], { compose: true });
    return m[l.exercise_slug];
  }

  // Les motifs (de `MOTIFS`) qui portent un groupe, du plus utile au moins utile : une place AJOUTÉE se choisit par le même
  // `Generateur.choisir` que les places du gabarit (matériel, historique, exercice écarté).
  var MOTIFS_DU_GROUPE = {
    pectoraux: ['incline', 'ecarte'], dos: ['rowing', 'tirage_vertical'], quadriceps: ['quad_iso', 'presse'],
    ischio_jambiers: ['leg_curl'], fessiers: ['hip_thrust'], biceps: ['curl'], triceps: ['triceps'],
    deltoide_lateral: ['elev_lat'], deltoide_posterieur: ['arriere'], mollets: ['mollets', 'mollets_repli'], abdominaux: ['abdos']
  };

  var NOMS_DES_GROUPES = { pectoraux: 'pectoraux', dos: 'dos', quadriceps: 'quadriceps', ischio_jambiers: 'ischio-jambiers', fessiers: 'fessiers', biceps: 'biceps',
    triceps: 'triceps', deltoide_lateral: 'deltoïdes latéraux', deltoide_posterieur: 'deltoïdes postérieurs', mollets: 'mollets', abdominaux: 'abdominaux' };
  function nomDuGroupe(g) { return NOMS_DES_GROUPES[g] || g; }
  var SINGULIERS = ['dos'];   // « Ton dos monte », jamais « tes dos montent »
  function nombre1(x) { return racine.THModele.nombre ? String(racine.THModele.nombre(x, 1)) : String(x); }

  var CLASSE_DU_RAPPORT = { 'tp-horizontal': 'tirH', 'tp-vertical': 'tirV', 'chaine': 'post' };
  var MOTIFS_DU_RAPPORT = { 'tp-horizontal': ['rowing'], 'tp-vertical': ['tirage_vertical'], 'chaine': ['leg_curl', 'jambes_tendues'] };

  // `routines` : la sortie de `Generateur.generer` ; `cibles` : `ciblesPour(...)` ; `ctx` : { catalogue, entree }.
  // Rend { routines, ecarts: [{ groupe, valeur, min, max, cause }], volume }.
  function remplir(routines, cibles, ctx) {
    var G = racine.THGenerateur, S = racine.THSemaine, cat = ctx.catalogue, e = ctx.entree || {}, PS = cibles.parSeance;
    var rts = racine.THModele.copieProfonde(routines), noms = Object.keys(cibles.groupes);
    var zones = S.ZONES.map(function (z) { return z.cle; });
    var pLigne = Object.assign({}, e, { priorites: liste(e.priorites).filter(function (x) { return zones.indexOf(x) < 0; }) });
    var ok = G.faisable(cat, e.materiel, e.faits || {}, e.barre_traction);
    var allonge = function (x) { return racine.THModele.estAccentAllonge(cat[x]); };
    var equipementDe = function (x) { return cat[x] ? cat[x].equipement : null; };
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
    var Mo = racine.THMoteur, budget = (Number(ctx.dureeMin) > 0 ? Number(ctx.dureeMin) : DUREE_DEFAUT_MIN) * 60 * (1 + MARGE_DUREE);
    var reposDe = function (l) {
      var f = cat[l.exercise_slug] || {};
      var r = Mo.reposConseilleDeBase({ famille: Mo.familleDeRepos({ prim: f.muscles_primaires || [], sec: f.muscles_secondaires || [], stab: f.muscles_stabilisateurs || [], equipement: f.equipement }),
        reps: Number(l.reps) || null, garde: 2 });
      return r ? r.s : null;
    };
    // La MÊME estimation que l'aperçu quand l'app la fournit (`ctx.structureDe` : la structure telle qu'elle sera CRÉÉE, chauffes et repos des routines
    // compris, celle que lit `lectureDuProgramme`) ; sans elle (tests, module seul), l'estimation de base ci-dessous.
    var dureeDe = function (rt) {
      if (typeof ctx.structureDe === 'function') return Mo.dureeEstimee(ctx.structureDe(rt));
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
    var serieMax = racine.THProfil.estDebutant(e) ? (G.bornerJours(e.jours) >= 4 ? 3 : 4) : SERIES_MAX;
    var debutantLong = racine.THProfil.estDebutant(e);
    var memoR = null;
    function rapportsSous() { return racine.THEquilibres.rapportsSousLaMarche(rts, cat).length; }
    function rapportsSousMemo() { if (memoR === null) memoR = rapportsSous(); return memoR; }
    var excesDe = false;   // vrai quand le groupe qu'on réduit dépasse son maximum de plus d'une série : un autre groupe peut alors descendre d'une demi-série sous son minimum
    function permis(L, delta, vol) {
      var n = Number(L.l.series) + delta;
      if (n < SERIES_MIN || n > serieMax) return false;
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
    function ajouter(g, vol, motifsDe, accepte) {
      var semaine = {};
      rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { semaine[l.exercise_slug] = true; }); });
      var ordre = rts.map(function (rt, r) { return r; }).sort(function (x, y) { return rts[x].exercices.length - rts[y].exercices.length || x - y; });
      var motifs = motifsDe || MOTIFS_DU_GROUPE[g] || [];
      for (var m = 0; m < motifs.length; m++) for (var k = 0; k < ordre.length; k++) {
        var r = ordre[k], session = {};
        if (debutantLong && liste(rts[r].exercices).length >= G.placesMaxDuDebutant(e.jours, r)) continue;   // 16/12 : le débutant garde des séances courtes
        liste(rts[r].exercices).forEach(function (l) { session[l.exercise_slug] = true; });
        var slug = G.choisir(motifs[m], ok, liste(e.ecartes), semaine, e.faits || {}, e.materiel, debutantLong, session, allonge, equipementDe, e.recents, G.echelleDuDebutant(cat, e));   // 20/12/2026 : un `[]` resté de l'ancien paramètre « zone à ménager » (retiré le 18/12) décalait tout le reste : l'historique, le muscle étiré et l'échelle n'étaient pas lus
        if (!slug || session[slug] || !cat[slug]) continue;
        // I311 : jamais deux gestes du même mouvement dans une séance (la zone à ménager n'existe plus : décision du 11/12).
        if (racine.THModele.freresDe(cat, slug).some(function (f) { return session[f]; })) continue;
        var l = G.ligne(cat, slug, motifs[m], 'I', pLigne, {}, null, { semaine: {}, seance: {} });
        l.series = SERIES_MIN;
        var w = poidsDe(l, cat), vs = volumeDeLaSeance(rts[r], cat);
        if (accepte ? !accepte(w, slug) : apport(w, g) <= 0) continue;
        if (Object.keys(w).some(function (mu) { return (vs[mu] || 0) + w[mu] * SERIES_MIN > PS + 1e-9; })) continue;
        if (noms.some(function (h) { var a = apport(w, h) * SERIES_MIN; return a > 0 && totalDuGroupe(vol, cibles.groupes[h]) + a > cibles.groupes[h].plafond + 1e-9; })) continue;
        rts[r].exercices.push(l);
        if (dureeDe(rts[r]) > budget) { rts[r].exercices.pop(); continue; }
        ajouts++; note('ajoute', slug, g || (motifsDe ? 'rapport' : null), 0, SERIES_MIN);
        return true;
      }
      return false;
    }
    // Une place de moins pour un groupe en excès : une ligne non principale, déjà au minimum, dont le retrait ne vide aucun autre groupe.
    function retirer(g, vol) {
      var best = null;
      rts.forEach(function (rt, r) { liste(rt.exercices).forEach(function (l, i) {
        if (!reglable(l) || l.prioritaire || Number(l.series) > SERIES_MIN) return;
        var w = poidsDe(l, cat), a = apport(w, g);
        if (a <= 0) return;
        if (sousPlancher(w, Number(l.series))) return;
        if (noms.some(function (h) { var b = apport(w, h) * Number(l.series); return h !== g && b > 0 && totalDuGroupe(vol, cibles.groupes[h]) - b < cibles.groupes[h].min - (totalDuGroupe(vol, cibles.groupes[g]) > cibles.groupes[g].max + 1 ? TOLERANCE_EXCES : 0) - 1e-9; })) return;
        if (!best || a > best.a) best = { r: r, i: i, a: a };
      }); });
      if (!best) return false;
      var avantR = rapportsSous(), sorti = rts[best.r].exercices.splice(best.i, 1)[0];
      if (racine.THEquilibres.rapportsSousLaMarche(rts, cat).length > avantR) { rts[best.r].exercices.splice(best.i, 0, sorti); return false; }
      note('retire', sorti.exercise_slug, g, sorti.series, 0);
      return true;
    }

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
      var bas = noms.map(function (g) { return { g: g, manque: cibles.groupes[g].cible - totalDuGroupe(vol, cibles.groupes[g]) }; })
        .filter(function (x) { return x.manque > 0.25; }).sort(function (x, y) { return (sansDirect(x.g) ? 0 : 1) - (sansDirect(y.g) ? 0 : 1) || y.manque - x.manque; });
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
    var avantBudget = volumeDeLaSemaine(rts, cat);
    rts.forEach(function (rt) {
      for (var k = 0; k < 60 && dureeDe(rt) > budget; k++) {
        var ex = liste(rt.exercices), choix = null, i;
        for (i = ex.length - 1; i >= 0 && !choix; i--) if (reglable(ex[i]) && ex[i].role === 'S' && Number(ex[i].series) > SERIES_MIN) choix = { i: i, retire: false };
        for (i = ex.length - 1; i >= 0 && !choix; i--) if (reglable(ex[i]) && ex[i].role !== 'S' && Number(ex[i].series) > SERIES_MIN) choix = { i: i, retire: false };
        for (i = ex.length - 1; i >= 0 && !choix; i--) if (reglable(ex[i]) && ex[i].role !== 'S') choix = { i: i, retire: true };
        var nbS = ex.filter(function (l) { return l.role === 'S'; }).length;
        for (i = ex.length - 1; i >= 0 && !choix; i--) if (reglable(ex[i]) && ex[i].role === 'S' && nbS > 1) choix = { i: i, retire: true };
        if (!choix) break;
        var cible = ex[choix.i];
        if (choix.retire) { note('retire', cible.exercise_slug, 'duree', cible.series, 0); ex.splice(choix.i, 1); }
        else { note('reduit', cible.exercise_slug, 'duree', cible.series, Number(cible.series) - 1); cible.series = Number(cible.series) - 1; }
      }
    });
    var fin = volumeDeLaSemaine(rts, cat), lignesFin = lignesDe(), ecarts = [], reduites = [];
    noms.forEach(function (g) {
      var Gr = cibles.groupes[g], v = totalDuGroupe(fin, Gr);
      if (v >= Gr.min - TOLERANCE - 1e-9 && v <= Gr.max + TOLERANCE + 1e-9) return;
      var porte = lignesFin.some(function (L) { return apport(L.w, g) > 0; });
      var sous = v < Gr.min - TOLERANCE - 1e-9;
      ecarts.push({ groupe: g, valeur: v, min: Gr.min, max: Gr.max,
        // Un FAIT à afficher (voix du coach), jamais une alerte : ce que la semaine porte, ce qui était visé, et la façon d'y arriver (une séance de plus).
        texte: sous ? (SINGULIERS.indexOf(g) >= 0 ? 'Ton ' : 'Tes ') + nomDuGroupe(g) + (SINGULIERS.indexOf(g) >= 0 ? ' est à ' : ' sont à ') + nombre1(v) + ' séries (visé ' + nombre1(Gr.min) + ' à ' + nombre1(Gr.max) + ') : ' + rts.length + ' séances ne le permettent pas.' : null,
        alternative: sous && rts.length < 6 ? (rts.length + 1) + ' séances' : null,
        cause: !porte ? 'aucun exercice faisable ne porte ce groupe (matériel ou exercices écartés)' :
          v < Gr.min ? 'séries au plafond de ligne, de séance ou d\'un autre groupe' : 'séries au minimum de ligne, ou nécessaires à un autre groupe' });
    });
    // Les cibles qui baissent à cause du temps : un FAIT affiché (voix du coach), jamais une alerte, jamais silencieux ; l'alternative « plus de séances » est proposée.
    var seances = rts.length, dureesFin = rts.map(dureeDe);
    noms.forEach(function (g) {
      var G2 = cibles.groupes[g], apres = totalDuGroupe(fin, G2), avant = totalDuGroupe(avantBudget, G2);
      if (avant < G2.min - TOLERANCE - 1e-9 || apres >= G2.min - TOLERANCE - 1e-9) return;   // le temps seul a fait passer ce groupe sous sa plage
      reduites.push({ groupe: g, vise: G2.min, tenu: apres, seances: seances,
        texte: (SINGULIERS.indexOf(g) >= 0 ? 'Ton ' : 'Tes ') + nomDuGroupe(g) + (SINGULIERS.indexOf(g) >= 0 ? ' monte à ' : ' montent à ') + nombre1(apres) + ' séries (pas ' + nombre1(G2.min) + ') : ' + seances + ' séances de ' + Math.round(budget / (60 * (1 + MARGE_DUREE))) + ' min.',
        alternative: seances < 6 ? (seances + 1) + ' séances' : null });
    });
    return { routines: rts, ecarts: ecarts, volume: fin, ajouts: ajouts, journal: journal, reduites: reduites, durees: dureesFin, budgetS: budget };
  }

  var api = {
    ciblesPour: ciblesPour,
    remplir: remplir,
    nomDuGroupe: nomDuGroupe,
    TOLERANCE: TOLERANCE,
    SERIES_MIN: SERIES_MIN,
    SERIES_MAX: SERIES_MAX,
    PLAGES: PLAGES,
    REGLAGES: REGLAGES,
    REGLAGE_DES_GROS: REGLAGE_DES_GROS,
    PLAFOND: PLAFOND,
    PLAFOND_PRIORITE: PLAFOND_PRIORITE,
    PLAFOND_CHARGE: PLAFOND_CHARGE,
    SANS_CIBLE: SANS_CIBLE
  };

  racine.THCibles = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

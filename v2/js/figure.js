// UNE FIGURE EN PRIORITÉ (26/12/2026, v2-atelier/specs/deltas/2026-12-26-figure-en-priorite.md, maquette validée par Aurélien).
//
// Module PUR : ce qu'une figure visée (muscle-up, front lever…) met dans les séances, et quand passer à la suite. Où en est la personne se lit dans `Modele.ouEnEstPourFigure`, la
// lecture du chat et du programme de calisthénie ; ce qui est écrit, et comment on le rend : `journal-seances.js`, comme les muscles et les barres.
//   · `recette(chemin, f)` : `{ manque }`, ou `{ manque: null, lignes: [{ slug, voie, reps | duree, zone }], tractions: le seuil à atteindre | null, etapes: [clés] }` ;
//   · `changements(routines, chemin, f)` : ce que « oui » change, séance par séance ;
//   · `suite(etapes, chemin, f)` : les étapes passées, ou `null`.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Priorite() { return racine.THPriorite; }
  function Routines() { return racine.THRoutines; }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function contient(l, x) { return liste(l).indexOf(x) >= 0; }

  // LA DOSE : court, frais, loin de l'échec (coachs lus : Bathurst, Low). Les nombres exacts sont des CONVENTIONS.
  var SERIES = 3, SERIES_EN_SECHE = 2, REPS = 3, SECONDES = 5, REPOS_S = 150;
  var SEANCES_TENUES = 2;   // une étape se quitte après deux séances tenues, jamais sur un bon jour
  // Au-delà, une série de plus en remplace une autre du même muscle : la semaine, et la séance (repères, `trainbase-construire-un-programme`).
  var SEMAINE_MAX = 22, SEANCE_MAX = 11;
  // Commencer sans la base, de l'aide ou une descente ; jamais le geste complet. Une figure qui se tient commence déjà par sa version la plus facile.
  var AIDEES = { muscle_up: ['muscle_up_elastique', 'muscle_up_assiste', 'muscle_up_negatif'] };
  var SOMMET = 'muscle_up', ANNEAUX = 'muscle_up_anneaux';

  // Celles qu'on propose, dans l'ordre de la maquette. Les anneaux viennent après un premier muscle-up ; le grand écart est de la souplesse (`sansViser`).
  function proposables(index, faite) {
    return Modele().figuresVisables(index).filter(function (f) { return !Modele().LIENS_DE_FIGURES[f].sansViser && (f !== ANNEAUX || faite(SOMMET)); });
  }
  function estUneFigure(cle) { return typeof cle === 'string' && Object.prototype.hasOwnProperty.call(Modele().LIENS_DE_FIGURES, cle); }
  function nom(cle) { return Modele().LIENS_DE_FIGURES[cle].nom; }

  // ── La recette ───────────────────────────────────────────────────────────
  // Le nom d'une étape : la marche, ou la base qu'il faut d'abord. Sans une rep complète, c'est une autre étape : la première réussie change les séances.
  function cleDe(e, chemin, f) {
    if (!e.socle) return e.slug;
    var s = chemin.colonnes[e.colonne].socle;
    return 'base:' + s.echelle + ':' + ((s.echelle === 'tractions' ? f.n : s.reps) >= 1 ? 'reps' : 'aide');
  }
  function voieDe(e, chemin) { return e.colonne === null || !chemin.colonnes[e.colonne] ? null : chemin.colonnes[e.colonne].voie; }
  // Les étapes à travailler : une par colonne, puis une seule du tronc ; au sommet, la figure elle-même.
  function etapesDe(chemin) {
    if (!chemin.etapes.length) return chemin.sommet ? [{ slug: chemin.sommet.slug, colonne: null, socle: false, connu: true }] : [];
    return chemin.etapes[0].colonne === null ? chemin.etapes.slice(0, 1) : chemin.etapes;
  }
  // `f.quandMeme` : la base manque et la personne commence avec de l'aide : la version aidée ou en descente, jamais le geste complet.
  function versionAidee(chemin, f) {
    var tronc = liste(f.aidees).filter(f.possible);
    return tronc.length ? [{ slug: tronc[0], colonne: null, socle: false, connu: true }] : null;
  }
  function recette(chemin, f) {
    if (!chemin) return { manque: 'figure' };
    if (chemin.colonnes.some(function (c) { return c.voie === 'tirer'; }) && f.barre === false) return { manque: 'barre' };
    var inconnues = chemin.colonnes.filter(function (c) { return !c.socle.connu && !!c.socle.depart; });
    if (inconnues.length) return { manque: 'demande', demande: inconnues.map(function (c) { return { cle: c.socle.depart, titre: c.titre, seuil: c.socle.seuil }; }) };
    var etapes = (f.quandMeme && versionAidee(chemin, f)) || etapesDe(chemin), lignes = [], tractions = null;
    etapes.forEach(function (e) {
      var s = e.socle ? chemin.colonnes[e.colonne].socle : null, voie = voieDe(e, chemin);
      if (s && s.echelle === 'tractions') { tractions = s.seuil; return; }
      var fiche = f.catalogue[e.slug];
      if (!fiche || !f.possible(e.slug)) return;
      if (fiche.mesure === 'temps') lignes.push({ slug: e.slug, voie: voie, duree: SECONDES, zone: null });
      // La base en reps : environ la moitié du meilleur ; une descente ou une version aidée, la dose courte.
      else if (s && s.reps >= 1) lignes.push({ slug: e.slug, voie: voie, reps: Math.ceil(s.reps / 2), zone: null });
      else lignes.push({ slug: e.slug, voie: voie, reps: REPS, zone: s ? null : 'lourd' });
    });
    if (!lignes.length && tractions === null) return { manque: 'materiel' };
    return { manque: null, lignes: lignes, tractions: tractions, etapes: etapes.map(function (e) { return cleDe(e, chemin, f); }), base: etapes.some(function (e) { return e.socle; }) };
  }

  // ── Dans les séances ─────────────────────────────────────────────────────
  function deTravail(e) { return liste(e && e.series).filter(function (s) { return Modele().estTravail(s); }); }
  function ligneDe(l, fiche, seche) {
    var P = Priorite(), x = P.ligneNeuve(l.slug, P.autant(seche ? SERIES_EN_SECHE : SERIES, l.reps || 1), REPOS_S, fiche);
    return Object.assign(x, { zone: l.zone, series: l.duree ? x.series.map(function (s) { return Object.assign({}, s, { reps: null, duree_s: l.duree }); }) : x.series });
  }
  // Tirer va où le dos travaille ; pousser, où les pectoraux et les épaules travaillent.
  function pousse(slug, cat) { return Priorite().touche(slug, cat, ['poitrine', 'epaules']); }
  function changements(routines, chemin, f) {
    var P = Priorite(), rec = recette(chemin, f), rts = liste(routines);
    if (rec.manque) return Object.assign({ seances: [], fois: 0 }, rec);
    var cat = f.catalogue, tirent = rec.lignes.filter(function (l) { return l.voie !== 'pousser'; }), poussent = rec.lignes.filter(function (l) { return l.voie === 'pousser'; });
    var figureQuiPousse = !chemin.colonnes.some(function (c) { return c.voie === 'tirer'; }), seances = [], fois;
    if (rec.tractions !== null) {
      var t = P.changements(rts, Object.assign({}, f, { fin: rec.tractions, limiteS: null }));
      if (t.manque) return Object.assign({ seances: [], fois: 0 }, rec, { manque: t.manque });
      seances = t.seances; fois = t.fois;
    }
    var jours = P.seancesDuChemin(rts, cat, figureQuiPousse || (!tirent.length && rec.tractions === null) ? function (s) { return pousse(s, cat); } : null);
    if (!jours.length) return Object.assign({ seances: [], fois: 0 }, rec, { manque: 'seances' });
    fois = fois || jours.length;
    // Deux colonnes : le tirage les deux jours, la poussée un jour, le second. Une seule colonne : les deux jours.
    var deux = tirent.length > 0 || rec.tractions !== null;
    jours.forEach(function (i, k) {
      var ici = figureQuiPousse ? rec.lignes : tirent.concat(!deux || k === jours.length - 1 ? poussent : []);
      if (!ici.length) return;
      var s = seances.filter(function (x) { return x.routine_id === rts[i].id; })[0];
      if (!s) seances.push(s = { routine_id: rts[i].id, voulues: liste(rts[i].exercices).slice(), op: { r: rts[i].id, o: f.rang || 0, plus: [], avant: [], moins: [] }, separes: [] });
      s.voulues = poser(s, ici, rec.tractions !== null, f);
    });
    var rang = function (s) { return rts.findIndex(function (r) { return r.id === s.routine_id; }); };
    seances.sort(function (a, b) { return rang(a) - rang(b); });
    remplacer(seances, rts, f);
    P.tenirLaDuree(seances, rts, f);
    seances = seances.filter(function (s) { return Routines().signatureDesExercices(s.voulues) !== Routines().signatureDesExercices(rts[rang(s)].exercices); });
    return Object.assign({}, rec, { seances: seances, fois: fois });
  }
  // En tête, frais (après la barre lourde en Force, après les tractions du chemin) ; un exercice déjà là prend la dose et la place de la figure.
  function poser(s, lignes, apresLesTractions, f) {
    var P = Priorite(), ex = s.voulues.map(function (e) { return Object.assign({}, e, { series: liste(e.series).slice() }); });
    lignes.forEach(function (l) { var i = ex.findIndex(function (e) { return e.exercise_slug === l.slug; }); if (i >= 0) racine.THJournalSeances.retirerUneLigne(ex, i, s.op); });
    var debut = P.enTete(ex, f);
    if (apresLesTractions) ex.forEach(function (e, i) { if (e.exercise_slug === P.TRACTIONS && contient(s.op.plus, P.TRACTIONS)) debut = i + 1; });
    var liens = Routines().liens(ex);
    while (debut > 0 && debut < ex.length && liens[debut - 1]) debut++;
    lignes.forEach(function (l) { s.op.plus.push(l.slug); });
    ex.splice.apply(ex, [debut, 0].concat(lignes.map(function (l) { return ligneDe(l, f.catalogue[l.slug], f.seche === true); })));
    return Routines().renumeroter(ex);
  }
  // UNE SÉRIE DE FIGURE EN REMPLACE UNE du même muscle : toujours en sèche (où la figure n'a que deux séries) ; sinon quand la semaine ou la séance déborde. D'abord la dernière isolation, jamais sous deux séries,
  // jamais un gros mouvement (`Priorite.enleverUneSerie`).
  function remplacer(seances, routines, f) {
    var P = Priorite(), cat = f.catalogue, S = racine.THSemaine;
    seances.forEach(function (s) {
      var posees = s.op.plus.slice(), zones = S.ZONES.filter(function (z) { return posees.some(function (p) { return P.touche(p, cat, [z.cle]); }); }).map(function (z) { return z.cle; });
      zones.forEach(function (z) {
        var enlevees = {};
        var compte = function (ex) { return P.seriesDuMuscle([{ exercices: ex }], z, cat); };
        var avant = routines.filter(function (r) { return r.id === s.routine_id; })[0].exercices, base = compte(avant);
        for (var tour = 0; tour < 12; tour++) {
          var ici = compte(s.voulues), semaine = routines.reduce(function (t, r) { var x = seances.filter(function (y) { return y.routine_id === r.id; })[0]; return t + compte(x ? x.voulues : r.exercices); }, 0);
          var trop = ici > base && (f.seche === true || ici > SEANCE_MAX || semaine > SEMAINE_MAX);
          if (!trop || !P.enleverUneSerie(s, z, posees, f, enlevees)) return;
        }
      });
    });
  }

  // ── La suite ─────────────────────────────────────────────────────────────
  // `etapes` : celles que les séances portent (le journal) ; `f.tenues(slug)` : le nombre de séances qui l'ont tenue. Rend `{ passees, etapes }` ou `null` : rien de neuf, ou une étape
  // quittée sur une seule bonne séance.
  function suite(etapes, chemin, f) {
    var rec = recette(chemin, f);
    if (rec.manque || !liste(etapes).length) return null;
    var passees = etapes.filter(function (e) { return !contient(rec.etapes, e); });
    if (!passees.length || !passees.every(function (e) { return e.indexOf('base:') === 0 || f.tenues(e) >= SEANCES_TENUES; })) return null;
    return { passees: passees, etapes: rec.etapes };
  }

  var api = { SERIES: SERIES, REPS: REPS, SECONDES: SECONDES, SEANCES_TENUES: SEANCES_TENUES, AIDEES: AIDEES, proposables: proposables, estUneFigure: estUneFigure, nom: nom, recette: recette, changements: changements, suite: suite };
  racine.THFigure = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

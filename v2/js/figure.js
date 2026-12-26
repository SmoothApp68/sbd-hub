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
    return Modele().figuresVisables(index).filter(function (f) { return Modele().figureAViser(f) && (f !== ANNEAUX || faite(SOMMET)); });
  }
  function nom(cle) { return Modele().LIENS_DE_FIGURES[cle].nom; }

  // ── La recette ───────────────────────────────────────────────────────────
  // Le nom d'une étape : la marche, ou la base qu'il faut d'abord. Sans une rep complète, c'est une autre étape : la première réussie change les séances.
  function cleDe(e, chemin) {
    if (!e.socle) return e.slug;
    var s = chemin.colonnes[e.colonne].socle;
    return 'base:' + s.echelle + ':' + (s.reps >= 1 ? 'reps' : 'aide');
  }
  function voieDe(e, chemin) { return e.colonne === null || !chemin.colonnes[e.colonne] ? null : chemin.colonnes[e.colonne].voie; }
  // Les étapes à travailler : une par colonne, puis une seule du tronc ; au sommet, la figure elle-même.
  function etapesDe(chemin) {
    if (!chemin.etapes.length) return chemin.sommet ? [{ slug: chemin.sommet.slug, colonne: null, socle: false, connu: true }] : [];
    return chemin.etapes[0].colonne === null ? chemin.etapes.slice(0, 1) : chemin.etapes;
  }
  // `f.quandMeme` : la base manque et la personne commence quand même : la version aidée ou en descente, sinon la plus facile du chemin ; jamais le geste complet. `null` : rien à proposer.
  function versionAidee(chemin, f) {
    var slug = liste(f.aidees).filter(f.possible)[0] || (chemin.tronc.length > 1 && f.possible(chemin.tronc[0].marches[0].slug) ? chemin.tronc[0].marches[0].slug : null);
    return slug ? [{ slug: slug, colonne: null, socle: false, connu: true }] : null;
  }
  function baseManquante(chemin) { return chemin.colonnes.filter(function (c) { return !c.socle.acquise; }); }
  function recette(chemin, f) {
    if (!chemin) return { manque: 'figure' };
    if (chemin.colonnes.some(function (c) { return c.voie === 'tirer'; }) && f.barre === false) return { manque: 'barre' };
    var inconnues = chemin.colonnes.filter(function (c) { return !c.socle.connu && !!c.socle.depart; });
    if (inconnues.length) return { manque: 'demande', demande: inconnues.map(function (c) { return { cle: c.socle.depart, titre: c.titre, seuil: c.socle.seuil }; }) };
    var manquante = baseManquante(chemin), aidee = manquante.length ? versionAidee(chemin, f) : null;
    var etapes = (f.quandMeme && aidee) || etapesDe(chemin), lignes = [], tractions = null, servies = [];
    etapes.forEach(function (e) {
      var s = e.socle ? chemin.colonnes[e.colonne].socle : null, voie = voieDe(e, chemin);
      if (s && s.echelle === 'tractions') { tractions = s; servies.push(e); return; }
      var fiche = f.catalogue[e.slug];
      if (!fiche || !f.possible(e.slug)) return;
      servies.push(e);
      if (fiche.mesure === 'temps') lignes.push({ slug: e.slug, voie: voie, duree: SECONDES, zone: null });
      // La base en reps : environ la moitié du meilleur ; une descente ou une version aidée, la dose courte.
      else if (s && s.reps >= 1) lignes.push({ slug: e.slug, voie: voie, reps: Math.ceil(s.reps / 2), zone: null });
      else lignes.push({ slug: e.slug, voie: voie, reps: REPS, zone: s ? null : 'lourd' });
    });
    if (!lignes.length && tractions === null) return { manque: 'materiel' };
    return { manque: null, lignes: lignes, tractions: tractions, etapes: servies.map(function (e) { return cleDe(e, chemin); }), base: servies.some(function (e) { return e.socle; }), aidee: aidee !== null };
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
      // Les tractions faites d'affilée, le même nombre que la base : « là » ne se dit pas deux fois.
      var t = P.changements(rts, Object.assign({}, f, { n: rec.tractions.reps, lestees: false, fin: rec.tractions.seuil, doseDeSeche: f.seche === true ? SERIES_EN_SECHE : null, limiteS: null }));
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
    // Ses séances le font déjà : rien ne change, et la figure les suit quand même (un changement vide au journal), sinon la suite ne viendrait jamais.
    if (!seances.length) seances = jours.map(function (i) { return { routine_id: rts[i].id, voulues: rts[i].exercices, op: racine.THJournalSeances.nouvelOp(rts[i].id, f.rang || 0), separes: [] }; });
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
  // `etapes` : celles que les séances portent (le journal) ; `f.tenues(slug)` : le nombre de séances qui l'ont tenue. Rend `{ passees, etapes, neuves }`, ou `null` : aucune étape neuve,
  // ou une étape quittée sans l'avoir passée. `passees` : ce qui l'a fait passer, elle-même ou plus haut qu'elle.
  function suite(etapes, chemin, f) {
    var rec = recette(chemin, f);
    if (rec.manque || !liste(etapes).length) return null;
    var neuves = rec.etapes.filter(function (e) { return !contient(etapes, e); }), quittees = etapes.filter(function (e) { return !contient(rec.etapes, e); });
    if (!neuves.length || !quittees.length) return null;
    var passees = quittees.map(function (e) { return ceQuiLaPasse(e, chemin, f, neuves); });
    if (passees.some(function (e) { return e === null; })) return null;
    return { passees: passees.filter(function (e, i) { return passees.indexOf(e) === i; }), etapes: rec.etapes, neuves: neuves };
  }
  function ceQuiLaPasse(e, chemin, f, neuves) {
    var tenue = function (s) { return f.tenues(s) >= SEANCES_TENUES; };
    if (e.indexOf('base:') === 0) {
      var c = chemin.colonnes.filter(function (x) { return e.indexOf('base:' + x.socle.echelle + ':') === 0; })[0];
      return c && (c.socle.acquise || (/:aide$/.test(e) && contient(neuves, 'base:' + c.socle.echelle + ':reps'))) ? e : null;
    }
    if (tenue(e)) return e;
    var ici = false, dessus = [], slugs = function (l) { return l.map(function (m) { return m.slug; }); };
    chemin.colonnes.forEach(function (c) { var l = slugs(c.marches), i = l.indexOf(e); if (i >= 0) { ici = true; dessus = l.slice(i + 1); } });
    chemin.tronc.forEach(function (r) { var l = slugs(r.marches); if (ici) dessus = dessus.concat(l); else if (contient(l, e)) ici = true; });
    var haute = dessus.filter(tenue).pop();
    // Commencée sans la base : elle est là, le chemin ordinaire prend la suite.
    return haute || (f.quandMeme && !baseManquante(chemin).length ? 'base' : null);
  }

  // Combien de séances ont tenu cette étape : son seuil en secondes, ou les reps d'une marche acquise (`Moteur.marcheTenue`). `groupes` : ses séances.
  function tenues(groupes, fiche) {
    var seuil = fiche && fiche.mesure === 'temps' ? Modele().seuilDeLaMarche(fiche) : null;
    return liste(groupes).filter(function (g) {
      return fiche && fiche.mesure === 'temps' ? deTravail(g).some(function (s) { return Number(s.duree_s) >= (seuil || SECONDES); }) : racine.THMoteur.marcheTenue({ series: g.series, bas: null });
    }).length;
  }
  // Les exercices de la figure, pour compter ses séances : ses marches, et la base tant qu'elle se travaille.
  function exercicesDe(chemin, etapes) {
    var l = [];
    chemin.colonnes.forEach(function (c) {
      if (liste(etapes).some(function (e) { return e.indexOf('base:' + c.socle.echelle + ':') === 0; })) l = l.concat(c.socle.slug, c.socle.dessous ? c.socle.dessous.slug : [], c.socle.echelle === 'tractions' ? Priorite().AIDES : []);
      l = l.concat(c.marches.map(function (m) { return m.slug; }));
    });
    chemin.tronc.forEach(function (r) { r.marches.forEach(function (m) { l.push(m.slug); }); });
    return l.concat(liste(etapes).filter(function (e) { return e.indexOf('base') !== 0; })).filter(function (s, i, t) { return t.indexOf(s) === i; });
  }
  // Le seuil que ses tractions doivent atteindre, ou `null` : elles ne sont pas l'étape du moment.
  function seuilDesTractions(cle, etapes) {
    if (!liste(etapes).some(function (e) { return e.indexOf('base:tractions:') === 0; })) return null;
    var l = Modele().LIENS_DE_FIGURES[cle].liens.filter(function (x) { return x.echelle === 'tractions'; })[0];
    return l ? Modele().seuilDuLien(l) : null;
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  function bas(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  var DEJA_LA = 'Tes séances le font déjà\u00a0: elles ne changent pas.';
  var PHRASE_A_REFAIRE = 'C’est noté. Ton programme de calisthénie est construit autour d’une figure\u00a0: refais-le, et je le construis autour de celle-ci. D’ici là, tes séances ne changent pas.';
  function mon(cle) { return Modele().LIENS_DE_FIGURES[cle].le.replace(/^le /, 'mon ').replace(/^la /, 'ma '); }
  function ton(cle) { return mon(cle).replace(/^m/, 't'); }
  // « 8 tractions », « 1 pompe pike ».
  function combien(n, titre) { return n + ' ' + (n === 1 ? bas(titre).replace(/s\b/g, '') : bas(titre)); }
  // La tête de l'avant / après : où elle en est, et par quoi on commence. Les nombres sont des repères de coachs (« environ »).
  function phraseDuDepart(chemin) {
    var M = Modele(), manquent = baseManquante(chemin), nom = function (c) { return bas(c.titre); };
    var fait = function (c) { return combien(c.socle.reps, c.titre); };
    var connues = (manquent.length ? manquent : chemin.colonnes).filter(function (c) { return c.socle.reps > 0; }), tu = connues.length ? 'Tu fais ' + M.enumerer(connues.map(fait)) : null;
    if (!chemin.colonnes.length) return null;
    if (!manquent.length) return (connues.length === chemin.colonnes.length ? tu : 'Tu as la base') + '\u00a0: tu peux commencer.';
    var faut = manquent.length === 1 && tu ? 'Il en faut environ ' + manquent[0].socle.seuil : 'Il faut environ ' + M.enumerer(manquent.map(function (c) { return c.socle.seuil + ' ' + nom(c); })) + ' d’affilée';
    return (tu ? tu + ' d’affilée. ' : '') + faut + ' pour commencer\u00a0: je travaille d’abord ' + M.enumerer(manquent.map(function (c) { return 'tes ' + nom(c); })) + '.';
  }
  // Une tenue jamais faite : la première série est une tenue max (`Moteur.tenueMaxDue`), les suivantes en découlent. Les secondes écrites dans la séance ne sont que le départ.
  function phraseDuPremierJour(etapes, cat, faite) {
    var neuves = liste(etapes).filter(function (e) { return cat[e] && cat[e].mesure === 'temps' && !faite(e); }).map(function (e) { return cat[e].nom; });
    return neuves.length ? Modele().enumerer(neuves) + '\u00a0: le premier jour, tu tiens autant que tu peux, proprement, et je règle la suite dessus.' : null;
  }
  function nomDeLEtape(cle, cat) { return cat[cle] ? cat[cle].nom.toLowerCase() : null; }
  // La carte de l'accueil : ce qui est passé, puis la suite. `s` : `suite(…)`.
  function faitDeLaSuite(cle, s, chemin, cat) {
    var M = Modele(), neuves = s.neuves.filter(function (e) { return e.indexOf('base:') !== 0; }).map(function (e) { return nomDeLEtape(e, cat); }).filter(Boolean);
    var base = s.passees.filter(function (e) { return e.indexOf('base') === 0; }), tenues = s.passees.filter(function (e) { return e.indexOf('base') !== 0; });
    var faits = [];
    if (base.length) {
      var cols = chemin.colonnes.filter(function (c) { return base.indexOf('base') >= 0 || base.some(function (e) { return e.indexOf('base:' + c.socle.echelle + ':') === 0; }); }).filter(function (c) { return c.socle.reps > 0; });
      if (cols.length) faits.push('Tu fais ' + M.enumerer(cols.map(function (c) { return combien(c.socle.reps, c.titre); })) + ' d’affilée.');
    }
    tenues.forEach(function (e) {
      var x = cat[e], seuil = x && x.mesure === 'temps' ? M.seuilDeLaMarche(x) : null;
      if (x) faits.push(x.nom + '\u00a0: ' + (x.mesure === 'temps' ? (seuil || SECONDES) + ' secondes tenues' : racine.THMoteur.seuilDeTenueDeMarche(null) + ' reps à chaque série') + ', sur deux séances.');
    });
    return faits.concat('La suite pour ' + ton(cle) + '\u00a0: ' + (neuves.length ? M.enumerer(neuves) : M.enumerer(chemin.colonnes.filter(function (c) { return s.neuves.some(function (e) { return e.indexOf('base:' + c.socle.echelle + ':') === 0; }); }).map(function (c) { return 'tes ' + bas(c.titre); }))) + '.').join(' ');
  }
  // Le point des 8 semaines. `c` : `{ reussie, faits: [« tractions d'affilée : 8, puis 9 »], seances }`.
  function pointDeLaFigure(cle, c, semaines) {
    if (c.reussie) return 'C’est fait\u00a0: ' + ton(cle) + ' est là' + (c.date ? ', depuis le ' + c.date : '') + '.';
    return semaines + ' semaines avec ' + ton(cle) + ' en priorité\u00a0: ' + (c.faits.length ? c.faits.join(', ') : c.seances + (c.seances > 1 ? ' séances faites' : ' séance faite') + ', et tu travailles toujours la même étape') + '.';
  }

  var api = { DEJA_LA: DEJA_LA, PHRASE_A_REFAIRE: PHRASE_A_REFAIRE, tenues: tenues, exercicesDe: exercicesDe, seuilDesTractions: seuilDesTractions, mon: mon, ton: ton, phraseDuDepart: phraseDuDepart, phraseDuPremierJour: phraseDuPremierJour, faitDeLaSuite: faitDeLaSuite, pointDeLaFigure: pointDeLaFigure,
    SERIES: SERIES, REPS: REPS, SECONDES: SECONDES, SEANCES_TENUES: SEANCES_TENUES, AIDEES: AIDEES, proposables: proposables, nom: nom, recette: recette, changements: changements, suite: suite };
  racine.THFigure = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

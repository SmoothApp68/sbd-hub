// « TA PRIORITÉ » (25/12/2026, v2-atelier/specs/deltas/2026-12-25-ta-priorite.md).
//
// Module PUR : ce qu'une priorité change dans les séances de la personne, comment on le défait, où elle en est, et les mots. Aujourd'hui : les tractions.
// L'app lui donne les routines en service et des faits ; elle montre l'avant / après et écrit (`ecrireDesRoutines`). Rien n'est écrit ici.
//   · `changements(routines, faits)` : ce que « oui » change, séance par séance (`{ seances: [{ routine_id, voulues, op }], fois, manque }`) ;
//   · `retour(routine, op)` : l'inverse, sur la routine d'AUJOURD'HUI ; ce que la personne a changé depuis reste ;
//   · `comparer(avant, apres)` : les lignes de l'avant / après, la même lecture pour « Changer » et pour « Arrêter ».
// Voix : « tu » est la personne, « le coach » le coach.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Routines() { return racine.THRoutines; }
  function Semaine() { return racine.THSemaine; }

  var TRACTIONS = 'tractions', NEGATIVE = 'traction_negative';
  var AIDES = ['traction_assistee', 'tractions_elastique'];   // la machine d'abord : son aide se règle en kilos
  var CARTE = 'ta_priorite';
  // LA DOSE (coachs : séries d'une rep loin du maximum, puis de l'aide pour faire des reps). Les nombres exacts sont des CONVENTIONS : aucune étude ne les donne.
  var SERIES = 3, REPS_AIDE = 8, REPOS_S = 150, DESCENTES = { series: 2, reps: 3 };
  // Les étapes montrées ; la dernière est la fin du chemin : au-delà, les tractions sont un exercice comme les autres.
  var ETAPES = [1, 3, 6], FIN = 6;
  var JOURS_DU_MEILLEUR = 84;      // douze semaines : un meilleur plus ancien ne dit plus où la personne en est
  var SERIES_COURTES_MIN = 2;      // une série courte retirée pour tenir la durée : jamais sous deux

  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  function indexDe(exercices, slug) {
    for (var i = 0; i < exercices.length; i++) if (exercices[i] && exercices[i].exercise_slug === slug) return i;
    return -1;
  }
  function deTravail(e) { return liste(e && e.series).filter(function (s) { return Modele().estTravail(s); }); }

  // ── Où en est la personne ────────────────────────────────────────────────
  // Le meilleur FAIT d'affilée : la meilleure série de tractions sans aide des douze dernières semaines ; sans série, le nombre qu'elle a déclaré ; `null` : on ne sait pas.
  // `groupes` : `faits.seancesDeLExercice('tractions')`, `{ seance: { debut }, series }`.
  // `lire(serie)` rend les reps d'une série : celles faites, ou celles qu'elle suppose (`tient`).
  function seriesFaites(groupes, depuis, avant, lire) {
    var sortie = [];
    liste(groupes).forEach(function (g) {
      var d = new Date(g.seance.debut);
      if (!(d >= depuis && d < avant)) return;
      liste(g.series).forEach(function (s) { if (Modele().estTravail(s) && !(Number(s.charge_kg) < 0) && Number(s.reps) > 0) sortie.push(lire(s)); });
    });
    return sortie;
  }
  function leMeilleur(groupes, maintenant, declare, lire) {
    var depuis = new Date(maintenant); depuis.setDate(depuis.getDate() - JOURS_DU_MEILLEUR);
    var vues = seriesFaites(groupes, depuis, new Date(maintenant), lire);
    return vues.length ? Math.max.apply(null, vues) : typeof declare === 'number' ? declare : null;
  }
  function meilleur(groupes, maintenant, declare) { return leMeilleur(groupes, maintenant, declare, function (s) { return Number(s.reps); }); }
  // Ce qu'elle TIENDRAIT d'affilée : les reps faites plus la réserve notée, la lecture du moteur (`lectureDuCorps`). 5 reps avec 3 en réserve : 8, donc hors du chemin.
  // Jamais plus du double de ce qui a été vu : « 1 rep, 5 en réserve » ne dit pas qu'on en tient six (convention). Le chemin décide là-dessus ; l'écran montre ce qui est FAIT.
  function tient(groupes, maintenant, declare) {
    return leMeilleur(groupes, maintenant, declare, function (s) { var r = Number(s.reps); return Math.min(2 * r, r + (racine.THPalier.reserveDeSerie(s) || 0)); });
  }
  // Un exercice lesté de la famille (sa charge s'ajoute au corps) : qui en fait n'a plus besoin du chemin, et le chemin ne le remplace jamais.
  function estLeste(slug, cat) { return Modele().natureDeCharge(cat[slug]) === 'lest'; }
  function lestees(cat) { return Modele().freresDe(cat, TRACTIONS).filter(function (s) { return estLeste(s, cat); }); }
  // A-t-elle réussi une traction sous les yeux du coach ? La carte ne se pose que sur ce fait.
  function vuEnSeance(groupes, maintenant) { return (meilleur(groupes, maintenant, null) || 0) >= 1; }
  function prochaineEtape(n) { return ETAPES.filter(function (e) { return e > (n || 0); })[0] || null; }

  // LES REPS DE CHAQUE SÉRIE, écrites par le chemin (la règle générale « petit max » ne sait pas donner deux nombres) : la première porte la moitié du meilleur, arrondie
  // vers le haut et dite « ou plus », les suivantes la moitié arrondie vers le bas, une au moins. Une reprise repart d'une rep. `null` : hors du chemin.
  function repsDuJour(n, series, reprise) {
    if (!(n >= 1) || n >= FIN) return null;
    var tete = reprise ? 1 : Math.ceil(n / 2), suite = reprise ? 1 : Math.max(1, Math.floor(n / 2));
    return Array.from({ length: Math.max(1, series) }, function (_, i) { return i === 0 ? tete : suite; });
  }

  // ── La recette ───────────────────────────────────────────────────────────
  // `f` : `{ n, lestees, protegee, plus65, barre, possible(slug) }`, `n` = `tient`. `manque` : ce qui empêche de choisir les tractions, dit à la personne.
  // Les protégés (65 ans et plus, moins d'un an, but Forme) gardent deux reps en réserve à chaque série : une traction seule est leur maximum, ils n'ont que l'aide.
  function recette(f) {
    if (f.barre === false) return { manque: 'barre' };
    if (f.lestees === true) return { manque: 'lestees' };
    if ((f.n || 0) >= FIN) return { manque: 'fini' };
    var aide = AIDES.filter(f.possible)[0] || null, protegee = f.protegee === true;
    var descentes = !protegee && f.plus65 !== true && f.possible(NEGATIVE);
    if (!aide && protegee) return { manque: 'aide' };
    return { entieres: !protegee && f.n >= 1 ? repsDuJour(f.n, SERIES, false) : null, aide: aide,
             descentes: descentes && !(f.n >= 1) || (descentes && !aide) };
  }

  // ── Ce que ça change dans les séances ────────────────────────────────────
  function tireALaVerticale(slug, cat) { return slug === NEGATIVE || slug === TRACTIONS || Modele().freresDe(cat, TRACTIONS).indexOf(slug) >= 0; }
  function touche(slug, cat, zones) {
    var prim = liste((cat[slug] || {}).muscles_primaires);
    return Semaine().ZONES.some(function (z) { return zones.indexOf(z.cle) >= 0 && z.muscles.some(function (m) { return prim.indexOf(m) >= 0; }); });
  }
  function uneDe(rt, test) { return liste(rt.exercices).some(function (e) { return !!e && test(e.exercise_slug); }); }
  // Deux séances, le plus loin possible l'une de l'autre dans la semaine : d'abord celles qui tirent à la verticale ; s'il n'y en a qu'une, une autre séance du haut.
  function seancesDuChemin(routines, cat) {
    var n = routines.length;
    var tirent = routines.map(function (rt, i) { return uneDe(rt, function (s) { return tireALaVerticale(s, cat); }) ? i : -1; }).filter(function (i) { return i >= 0; });
    var haut = routines.map(function (rt, i) { return tirent.indexOf(i) < 0 && uneDe(rt, function (s) { return touche(s, cat, ['dos', 'poitrine', 'epaules']); }) ? i : -1; })
      .filter(function (i) { return i >= 0; });
    var ecart = function (a, b) { var d = Math.abs(a - b); return Math.min(d, n - d); };
    var premiere = tirent.length ? tirent : haut;
    if (!premiere.length) return [];
    var paires = [];
    premiere.forEach(function (a) { (tirent.length > 1 ? tirent : haut).forEach(function (b) { if (a !== b) paires.push([a, b]); }); });
    // Le tri de paires est stable : à écart égal, la première de la semaine.
    paires = paires.map(function (p) { return p[0] < p[1] || tirent.length === 1 ? p : [p[1], p[0]]; });
    if (!paires.length) return [premiere[0]];
    return paires.slice().sort(function (x, y) { return ecart(y[0], y[1]) - ecart(x[0], x[1]); })[0];
  }

  function serie(reps) { return Routines().enSaisie({ type_serie: 'travail', reps_visees: reps }); }
  // Sans repos repris d'un exercice remplacé : le repos conseillé, celui de toute routine créée (sinon aucun minuteur en séance).
  function ligneNeuve(slug, reps, repos, fiche) {
    var c = fiche || {};
    return { exercise_slug: slug, series: reps.map(serie), repos_cible_s: repos || Routines().reposParDefaut({ prim: liste(c.muscles_primaires), sec: liste(c.muscles_secondaires), stab: liste(c.muscles_stabilisateurs), equipement: c.equipement },
        reps.map(function (r) { return { type_serie: 'travail', reps_visees: r }; })), groupe_superset: null, note: null, zone: null };
  }
  function autant(n, reps) { return Array.from({ length: n }, function () { return reps; }); }
  // Une ligne telle qu'on la rendra : sans identifiant (la base en donne un neuf), sans champ vide (l'état reste petit).
  function sansVide(o) {
    var out = {};
    Object.keys(o).forEach(function (c) { if (c !== 'id' && c !== 'routine_id' && c !== 'rang' && c !== 'series' && c !== 'routine_sets' && o[c] !== null && o[c] !== undefined) out[c] = o[c]; });
    return out;
  }
  function garder(e) { return Object.assign(sansVide(e), { series: liste(e.series).map(sansVide) }); }
  function rendreLaSerie(s) { return Object.assign(Routines().enSaisie({ type_serie: s.type_serie }), s); }
  function rendre(g) {
    return Object.assign({ repos_cible_s: null, groupe_superset: null, note: null, zone: null }, g, { groupe_superset: null,
      series: g.series.map(rendreLaSerie) });
  }

  // UNE séance : `principale` porte aussi l'aide quand elle n'avait aucun tirage vertical ; `derniere`, les descentes. Rend `{ voulues, op }`.
  // `op` : `{ r, plus: [slugs posés], avant: [{ e: la ligne d'avant, apres: le slug qu'elle suivait, n: ses jumelles restées, liens: [au précédent, au suivant], suivi: le slug
  // d'après }], moins: [{ s, de, a, series: [{ i: son rang, e: la série enlevée }] }] }`. `separes` : les exercices qui étaient enchaînés aux tractions et ne le sont plus.
  function poserDans(rt, rec, principale, derniere, f) {
    var cat = f.catalogue, ex = liste(rt.exercices).map(function (e) { return Object.assign({}, e, { series: liste(e.series).slice() }); });
    var op = { r: rt.id, plus: [], avant: [], moins: [] }, separes = [];
    var retirer = function (i) {
      var l = Routines().liens(ex), lie = [i > 0 && !!l[i - 1], !!l[i]], a = { e: garder(ex[i]), apres: i > 0 ? ex[i - 1].exercise_slug : null };
      var n = ex.filter(function (x) { return x.exercise_slug === ex[i].exercise_slug; }).length - 1;
      if (n) a.n = n;
      if (lie[0] || lie[1]) { a.liens = lie; a.suivi = lie[1] ? ex[i + 1].exercise_slug : null; }
      op.avant.push(a);
      return ex.splice(i, 1)[0];
    };
    // Les tractions entières déjà là prennent la dose du chemin ; leurs séries en trop passent à l'aide.
    var iT = indexDe(ex, TRACTIONS), avantT = null, placeT = null;
    if (iT >= 0 && rec.entieres) { avantT = deTravail(ex[iT]).length; retirer(iT); placeT = iT; }
    var a0 = op.avant[0];
    if (a0 && a0.liens) separes = [a0.liens[0] ? a0.apres : null, a0.liens[1] ? a0.suivi : null].filter(Boolean);
    var aide = ex.some(function (e) { return AIDES.indexOf(e.exercise_slug) >= 0; });
    var aPoser = [];
    if (!aide && (rec.aide || rec.descentes)) {
      var iV = -1;
      ex.forEach(function (e, i) { if (iV < 0 && e.exercise_slug !== NEGATIVE && !estLeste(e.exercise_slug, cat) && tireALaVerticale(e.exercise_slug, cat)) iV = i; });
      if (rec.aide && iV >= 0) {
        var v = retirer(iV);
        ex.splice(iV, 0, Object.assign(ligneNeuve(rec.aide, autant(Math.max(SERIES, deTravail(v).length), REPS_AIDE), v.repos_cible_s, cat[rec.aide]), { groupe_superset: v.groupe_superset }));   // l'aide garde le superset de l'exercice qu'elle remplace
        op.plus.push(rec.aide);
      } else if (rec.aide && (principale || avantT !== null || !rec.entieres)) {
        aPoser.push(ligneNeuve(rec.aide, autant(Math.max(SERIES, avantT || 0), REPS_AIDE), null, cat[rec.aide]));
      }
    }
    if (rec.descentes && (derniere || !rec.aide) && indexDe(ex, NEGATIVE) < 0) aPoser.push(ligneNeuve(NEGATIVE, autant(DESCENTES.series, DESCENTES.reps), null, cat[NEGATIVE]));
    if (rec.entieres) aPoser.unshift(ligneNeuve(TRACTIONS, rec.entieres, REPOS_S));
    // En premier ; en but Force ou Force et muscle, juste après la barre lourde qui ouvre la séance. Un échauffement écrit en tête reste devant.
    var debut = 0;
    while (debut < ex.length && !(cat[ex[debut].exercise_slug] && Semaine().porteDuVolume(cat[ex[debut].exercise_slug]))) debut++;
    if (debut >= ex.length) debut = 0;
    if (f.barreDevant === true && ex[debut] && (cat[ex[debut].exercise_slug] || {}).equipement === 'barre') debut++;
    // Jamais au milieu d'un superset.
    var liens = Routines().liens(ex);
    while (debut > 0 && debut < ex.length && liens[debut - 1]) debut++;
    // Sans traction entière, l'aide se pose à la place des tractions d'avant, sinon en tête elle aussi.
    aPoser.forEach(function (l) { op.plus.push(l.exercise_slug); });
    ex.splice.apply(ex, [rec.entieres || placeT === null ? debut : placeT, 0].concat(aPoser));
    return { voulues: Routines().renumeroter(ex), op: op, separes: separes };
  }

  // La séance déborde du temps de la personne : des séries courtes en moins (isolations), une par une, là où la semaine en souffre le moins ; jamais sous deux séries, jamais
  // un muscle sous le repère bas, jamais sa priorité ni le dos. `f.dureeDe(exercices)` en secondes, `f.limiteS` ou `null`.
  function tenirLaDuree(seances, routines, f) {
    if (!(f.limiteS > 0) || typeof f.dureeDe !== 'function') return;
    var semaine = routines.map(function (rt) {
      var s = seances.filter(function (x) { return x.routine_id === rt.id; })[0];
      return { exercices: liste(s ? s.voulues : rt.exercices).map(function (e) { return { exercise_slug: e.exercise_slug, series: deTravail(e).length }; }) };
    });
    var exemptes = racine.THGenerateur.exemptsDesPriorites(Object.keys(f.catalogue), f.priorites, f.catalogue).concat(AIDES, [TRACTIONS, NEGATIVE]);
    seances.forEach(function (s) {
      var rt = routines.filter(function (r) { return r.id === s.routine_id; })[0], rang = routines.indexOf(rt);
      // Une séance qui débordait déjà ne se répare pas ici : elle ne doit pas grandir.
      var limite = Math.max(f.limiteS, f.dureeDe(rt.exercices)), enlevees = {};
      var degat = racine.THCibles.degatDeLaCoupe(semaine, f.catalogue, exemptes);
      for (var tour = 0; tour < 12 && f.dureeDe(s.voulues) > limite; tour++) {
        var choix = null;
        semaine[rang].exercices.forEach(function (l, i) {
          var fiche = f.catalogue[l.exercise_slug] || {};
          var courte = racine.THMoteur.estIsolation({ prim: liste(fiche.muscles_primaires), sec: liste(fiche.muscles_secondaires), stab: liste(fiche.muscles_stabilisateurs) });
          if (!courte || touche(l.exercise_slug, f.catalogue, ['dos']) || l.series <= SERIES_COURTES_MIN || degat(l, l.series - 1) !== 0) return;
          if (choix === null || l.series >= semaine[rang].exercices[choix].series) choix = i;
        });
        if (choix === null) return;
        var ici = semaine[rang].exercices[choix], ligne = s.voulues[choix];
        var reduite = Routines().retraitDeSeries({ exercices: [ligne] }, [{ exercise_slug: ici.exercise_slug, de: ici.series, a: ici.series - 1 }]);
        if (!reduite) return;
        // La série enlevée se garde telle quelle, avec son rang : « Arrêter » rend 12, 10, 8, 6 et non 12, 10, 8, 8.
        var i = ligne.series.findIndex(function (x) { return reduite[0].series.indexOf(x) < 0; });
        var moins = enlevees[choix];
        if (!moins) { moins = enlevees[choix] = { s: ici.exercise_slug, de: ici.series, a: ici.series, series: [] }; s.op.moins.push(moins); }
        ici.series -= 1; moins.a = ici.series; moins.series.push({ i: i, e: sansVide(ligne.series[i]) });
        s.voulues = s.voulues.map(function (e, k) { return k === choix ? reduite[0] : e; });
      }
    });
  }

  // `f` : `{ n, protegee, plus65, barre, possible, catalogue, priorites, barreDevant, limiteS, dureeDe }`.
  function changements(routines, f) {
    var rec = recette(f), rts = liste(routines);
    if (rec.manque) return { manque: rec.manque, seances: [], fois: 0 };
    var choisies = seancesDuChemin(rts, f.catalogue);
    if (!choisies.length) return { manque: 'seances', seances: [], fois: 0 };
    var seances = choisies.map(function (i, k) {
      var p = poserDans(rts[i], rec, k === 0, k === choisies.length - 1, f);
      return { routine_id: rts[i].id, voulues: p.voulues, op: p.op, separes: p.separes };
    });
    var rang = function (s) { return rts.findIndex(function (r) { return r.id === s.routine_id; }); };
    seances.sort(function (a, b) { return rang(a) - rang(b); });   // l'ordre du programme, celui de l'avant / après
    tenirLaDuree(seances, rts, f);
    // Déjà telle quelle (un second « oui », une séance qui porte déjà le chemin) : rien à écrire.
    seances = seances.filter(function (s) {
      var rt = rts.filter(function (r) { return r.id === s.routine_id; })[0];
      return Routines().signatureDesExercices(s.voulues) !== Routines().signatureDesExercices(rt.exercices);
    });
    return { manque: null, seances: seances, fois: choisies.length };
  }

  // ── « Arrêter » ──────────────────────────────────────────────────────────
  // L'inverse de `op` sur la routine d'aujourd'hui : ce que le chemin a posé part, ce qu'il avait pris revient à sa place, une série retirée revient si personne n'a touché ce
  // compte depuis. Le reste de la routine ne bouge pas. `null` : il n'y a rien à rendre.
  function retour(routine, op) {
    if (!routine || !op) return null;
    var ex = liste(routine.exercices).slice();
    liste(op.plus).forEach(function (s) { var i = indexDe(ex, s); if (i >= 0) ex.splice(i, 1); });   // UNE ligne posée, une ligne reprise : une jumelle de la personne reste
    liste(op.avant).slice().reverse().forEach(function (a) {
      if (!a || !a.e || ex.filter(function (e) { return e.exercise_slug === a.e.exercise_slug; }).length > (a.n || 0)) return;
      var i = a.apres === null ? -1 : indexDe(ex, a.apres);
      var ici = a.apres !== null && i < 0 ? ex.length : i + 1, l = Routines().liens(ex);
      ex.splice(ici, 0, rendre(a.e));
      // Ses supersets reviennent avec elle, si ses voisins sont encore là.
      var avantLui = i >= 0 && !!a.liens && a.liens[0], apresLui = !!a.liens && a.liens[1] && !!ex[ici + 1] && ex[ici + 1].exercise_slug === a.suivi;
      if (ici > 0) l.splice(ici - 1, 1, avantLui, apresLui); else l.unshift(apresLui);
      ex = Routines().appliquerLiens(ex, l);
    });
    ex = Routines().renumeroter(ex);
    liste(op.moins).forEach(function (m) {
      var i = ex.findIndex(function (e) { return e.exercise_slug === m.s && deTravail(e).length === m.a; });
      if (i < 0) return;
      var series = liste(ex[i].series).slice();
      liste(m.series).slice().reverse().forEach(function (x) { series.splice(Math.min(x.i, series.length), 0, rendreLaSerie(x.e)); });
      ex[i] = Object.assign({}, ex[i], { series: series });
    });
    return Routines().signatureDesExercices(ex) === Routines().signatureDesExercices(routine.exercices) ? null : ex;
  }
  // Toutes les séances d'un chemin : `{ seances: [{ routine_id, voulues }] }`, la même forme que `changements`.
  function retours(routines, ops) {
    var parRoutine = {};
    // Le journal peut porter deux étapes d'une même séance (l'aide d'abord, les tractions après la première réussie) : la dernière se défait en premier.
    liste(ops).slice().reverse().forEach(function (op) {
      var rt = liste(routines).filter(function (r) { return r.id === op.r; })[0];
      if (!rt) return;
      var v = retour(parRoutine[op.r] ? Object.assign({}, rt, { exercices: parRoutine[op.r] }) : rt, op);
      if (v) parRoutine[op.r] = v;
    });
    return liste(routines).filter(function (r) { return parRoutine[r.id]; }).map(function (r) { return { routine_id: r.id, voulues: parRoutine[r.id] }; });
  }

  // ── L'avant / après ──────────────────────────────────────────────────────
  // `[{ slug, fois, sens: 'plus' | 'moins', premier }]` : les lignes neuves ou changées, puis celles qui partent, à leur place. « 3 × 1 » lit le nombre de séries et la plus
  // grande des reps ; des reps différentes se disent « 2, 1, 1 ».
  function fois(e) {
    var s = deTravail(e), reps = s.map(function (x) { return x.reps; }).filter(function (r) { return r > 0; });
    if (!s.length || !reps.length) return s.length + (s.length > 1 ? ' séries' : ' série');
    return reps.every(function (r) { return r === reps[0]; }) ? s.length + '\u00a0\u00d7\u00a0' + reps[0] : reps.join(', ');
  }
  function comparer(avant, apres) {
    var a = liste(avant), b = liste(apres), sortie = [];
    b.forEach(function (e, i) {
      var j = indexDe(a, e.exercise_slug), change = j < 0 || fois(a[j]) !== fois(e);
      if (change) sortie.push({ slug: e.exercise_slug, fois: fois(e), avant: j < 0 ? null : fois(a[j]), sens: 'plus', premier: i === 0 });
    });
    a.forEach(function (e) { if (indexDe(b, e.exercise_slug) < 0) sortie.push({ slug: e.exercise_slug, fois: fois(e), avant: null, sens: 'moins', premier: false }); });
    return sortie;
  }

  // ── L'état ───────────────────────────────────────────────────────────────
  // `cartes_semaine.ta_priorite` : `{ r: 'oui', cle, le, n, ops, cedees: [priorités dont les tractions ont pris la place] }` ou `{ r: 'tard', le }`. Le chemin est en service tant que la priorité est cochée et qu'une séance changée est
  // encore dans le programme : un programme refait l'arrête de lui-même, sans écrire.
  function reponse(cartes) { return possede(cartes, CARTE) && cartes[CARTE] ? cartes[CARTE] : null; }
  function enCours(cartes, priorites, routines) {
    var e = reponse(cartes);
    if (!e || e.r !== 'oui' || e.cle !== TRACTIONS || liste(priorites).indexOf(TRACTIONS) < 0) return null;
    var ids = {};
    liste(e.ops).forEach(function (o) { ids[o.r] = true; });
    var siennes = liste(routines).filter(function (r) { return ids[r.id] && uneDe(r, function (s) { return s === TRACTIONS || s === NEGATIVE || AIDES.indexOf(s) >= 0; }); });
    return siennes.length ? Object.assign({}, e, { dossier: Routines().dossierPropre(siennes[0].dossier) }) : null;
  }

  // Ce qui a bougé depuis `le` (AAAA-MM-JJ) : `parExercice`, `[{ slug, groupes }]`. `aide` : la plus petite aide en kilos de la première et de la dernière séance aidée à la
  // machine (un élastique n'a pas de kilos sûrs) ; `seances` : les séances différentes qui portent un exercice du chemin.
  function suivi(parExercice, le) {
    var vues = {}, aides = [];
    liste(parExercice).forEach(function (x) {
      liste(x.groupes).forEach(function (g) {
        if (racine.THMoteur.jourCivil(g.seance.debut) < le || !deTravail(g).length) return;
        vues[g.seance.id] = true;
        var kg = x.slug === AIDES[0] ? deTravail(g).map(function (s) { return Number(s.charge_kg); }).filter(function (k) { return k < 0; }) : [];
        if (kg.length) aides.push({ debut: String(g.seance.debut), kg: Math.min.apply(null, kg.map(Math.abs)) });
      });
    });
    aides.sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
    return { seances: Object.keys(vues).length, aide: aides.length ? { debut: aides[0].kg, fin: aides[aides.length - 1].kg } : null };
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  var PHRASE_DU_FAIT = { un: 'Tu sais faire une traction. Tu veux en enchaîner plusieurs\u00a0?', plusieurs: 'Tu enchaînes %n tractions. Tu veux aller plus loin\u00a0?' };
  function faitDeLaCarte(n) { return n === 1 ? PHRASE_DU_FAIT.un : PHRASE_DU_FAIT.plusieurs.replace('%n', String(n)); }
  var MANQUES = {
    barre: 'Il faut une barre de traction. Tu peux dire que tu en as une dans Profil, «\u00a0Matériel\u00a0».',
    aide: 'Il faut une machine à tractions assistées ou un élastique pour commencer.',
    lestees: 'Tu fais déjà des tractions lestées\u00a0: elles avancent comme tes autres exercices.',
    seances: 'Il faut d’abord une séance du haut du corps dans ton programme.',
    fini: 'Tu peux déjà en enchaîner environ six\u00a0: tes tractions avancent comme tes autres exercices.'
  };
  // Ce que la feuille dit du temps : `avant` et `apres`, la plus longue séance touchée, en minutes ; `declaree`, la durée que la personne a donnée (ou `null`).
  function phraseDuTemps(c) {
    var M = Modele(), plus = Math.round(c.apres - c.avant);
    var tete = c.nombre > 1 ? 'Deux séances changent.' : 'Une séance change.';
    if (c.fois === 1) tete += ' Une seule fois par semaine\u00a0: le coach n’a pas trouvé de deuxième séance du haut.';
    var temps = plus >= 1 ? ' Compte environ ' + M.dureeEnMinutes(plus) + ' de plus.' : plus <= -1 ? ' Compte environ ' + M.dureeEnMinutes(-plus) + ' de moins.' : '';
    if (c.coupees) temps += ' Le coach enlève aussi des séries courtes pour gagner du temps.';
    if (c.declaree && c.apres > c.declaree + 0.5) temps += ' La plus longue ferait environ ' + M.dureeEnMinutes(Math.round(c.apres)) + ', pour ' + M.dureeEnMinutes(c.declaree) + ' prévues.';
    else if (c.declaree) temps += ' Tu restes dans tes ' + M.dureeEnMinutes(c.declaree) + '.';
    return tete + temps;
  }
  function ligneDuProgramme(n) {
    var e = prochaineEtape(n);
    return e === null ? '6 d’affilée, c’est fait' : e === 1 ? 'vers ta première' : 'vers ' + e + ' d’affilée';
  }
  // Les étapes de la page : `{ titre, sous, etat: 'faite' | 'ici' | 'apres' }`.
  function etapes(n) {
    var ici = prochaineEtape(n);
    return ETAPES.map(function (e) {
      var fait = (n || 0) >= e;
      return { titre: e === 1 ? '1 traction' : e + ' d’affilée', etat: fait ? 'faite' : e === ici ? 'ici' : 'apres',
               sous: fait ? 'Fait' : e === ici ? 'Tu y travailles' : e === FIN ? 'Ensuite, un exercice comme les autres' : 'Ensuite' };
    });
  }

  var api = {
    CARTE: CARTE, TRACTIONS: TRACTIONS, NEGATIVE: NEGATIVE, AIDES: AIDES, FIN: FIN, MANQUES: MANQUES,
    meilleur: meilleur, tient: tient, lestees: lestees, vuEnSeance: vuEnSeance, prochaineEtape: prochaineEtape, repsDuJour: repsDuJour, recette: recette,
    changements: changements, retour: retour, retours: retours, comparer: comparer, reponse: reponse, enCours: enCours, suivi: suivi,
    faitDeLaCarte: faitDeLaCarte, phraseDuTemps: phraseDuTemps, ligneDuProgramme: ligneDuProgramme, etapes: etapes
  };
  racine.THPriorite = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

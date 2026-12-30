// LE JOURNAL DES SÉANCES CHANGÉES (26/12/2026, v2-atelier/specs/deltas/2026-12-26-un-seul-journal.md).
//
// Module PUR. Un « oui » qui change des séances y écrit ce qu'il a fait ; « Arrêter » le défait ; ce qui a été changé après reste, à sa nouvelle place. Les priorités (`priorite.js`)
// le sport principal (`autre-sport.js`) et l'essai de « Où ça lâche ? » (`ou-ca-lache.js`) décident QUOI changer ; comment on l'écrit et comment on le rend ne vit qu'ici.
//   · `lire(cartes, qui)`, `poser(cartes, qui, ops)` : les changements d'un propriétaire (`qui` : 'tractions', 'muscle:dos', 'sport', 'piste:squat_barre') ;
//   · `arreter(routines, cartes, qui)` : ses changements sont rendus, ceux de TOUS les autres suivent ;
//   · `rangSuivant(cartes)`, `sansLesSeances(cartes, ids)`, `reporter(cartes, changees)` ;
//   · `touche(cartes, routineId, slug)` : un « oui » en cours a posé ou changé cet exercice dans cette séance ;
//   · `defaire(routines, ops, autres)` : le calcul, sans les cartes.
// Un changement (`op`) : `{ r: la routine, o: son rang parmi les « oui », plus: [exercices posés], avant: [lignes prises], monte, moins: [comptes de séries], reps }`.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Routines() { return racine.THRoutines; }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  function indexDe(exercices, slug) {
    for (var i = 0; i < exercices.length; i++) if (exercices[i] && exercices[i].exercise_slug === slug) return i;
    return -1;
  }
  function deTravail(e) { return liste(e && e.series).filter(function (s) { return Modele().estTravail(s); }); }

  // ── Où chacun écrit ──────────────────────────────────────────────────────
  // Les réponses vivent dans `profiles.cartes_semaine`, chaque propriétaire sous sa carte, dans `ops`. LE SEUL endroit qui le sache : un propriétaire de plus s'ajoute ICI, et l'ordre des
  // « oui », le décalage quand un autre s'arrête et la sortie d'une séance réécrite le suivent. `qui` : la carte en porte un ; `par` : elle en porte un par clé (un par muscle), qui
  // s'efface quand il n'a plus de séance, sauf si elle porte aussi une réponse à garder (`reponse`).
  var REGISTRE = [{ carte: 'ta_priorite', qui: 'tractions' }, { carte: 'ta_priorite_muscles', par: 'muscle:' }, { carte: 'autre_sport', qui: 'sport' }, { carte: 'pistes', par: 'piste:', reponse: true }];
  function lieu(qui) {
    var x = REGISTRE.filter(function (r) { return r.par ? qui.indexOf(r.par) === 0 : r.qui === qui; })[0];
    return { carte: x.carte, cle: x.par ? qui.slice(x.par.length) : null, reponse: x.reponse === true };
  }
  function contenu(cartes, l) {
    var c = possede(cartes, l.carte) ? cartes[l.carte] : null;
    return l.cle === null ? c : possede(c, l.cle) ? c[l.cle] : null;
  }
  function lire(cartes, qui) { return liste((contenu(cartes, lieu(qui)) || {}).ops); }
  // Rend des cartes neuves, où `qui` a ces changements ; le reste de sa réponse ne bouge pas.
  function poser(cartes, qui, ops) {
    var l = lieu(qui), x = Object.assign({}, contenu(cartes, l), { ops: ops }), sortie = Object.assign({}, cartes);
    if (l.cle !== null) { var dedans = Object.assign({}, sortie[l.carte]); dedans[l.cle] = x; x = dedans; }
    sortie[l.carte] = x;
    return sortie;
  }
  // Tous ceux qui ont changé une séance : `[qui]`.
  function proprietaires(cartes) {
    var tous = [].concat.apply([], REGISTRE.map(function (r) { return r.par ? Object.keys((possede(cartes, r.carte) && cartes[r.carte]) || {}).map(function (c) { return r.par + c; }) : [r.qui]; }));
    return tous.filter(function (q) { return lire(cartes, q).length > 0; });
  }
  // `cartes` telles qu'elles sont au moment d'écrire, avec les cartes du journal prises dans `changees` : une réponse donnée ailleurs entre-temps n'est pas perdue.
  function reporter(cartes, changees) {
    var sortie = Object.assign({}, cartes);
    REGISTRE.forEach(function (r) { if (possede(changees, r.carte)) sortie[r.carte] = changees[r.carte]; });
    return sortie;
  }
  // Une séance changée par `qui` est encore là : il court toujours.
  function enService(cartes, qui, routines) { return lire(cartes, qui).filter(function (o) { return liste(routines).some(function (r) { return r.id === o.r; }); }); }

  function touche(cartes, routineId, slug) {
    return proprietaires(cartes).some(function (q) {
      return lire(cartes, q).some(function (o) { return o.r === routineId && (liste(o.plus).indexOf(slug) >= 0 || comptes(o).concat(liste(o.reps)).some(function (x) { return x.s === slug; })); });
    });
  }

  // ARRÊTER `qui` : ses changements sont rendus, ceux des autres restent, à leur nouvelle place. Rend `{ routines, cartes }`, `cartes` avec `qui` vidé ; l'appelant y pose sa réponse.
  function arreter(routines, cartes, qui) {
    var autres = proprietaires(cartes).filter(function (q) { return q !== qui; }), k = 0, sortie = cartes;
    var d = defaire(routines, lire(cartes, qui), [].concat.apply([], autres.map(function (q) { return lire(cartes, q); })));
    autres.forEach(function (q) { var n = lire(cartes, q).length; sortie = poser(sortie, q, d.autres.slice(k, k + n)); k += n; });
    return { routines: d.routines, cartes: contenu(cartes, lieu(qui)) ? poser(sortie, qui, []) : sortie };
  }
  // Le numéro du prochain « oui » : après tous ceux qui sont écrits.
  function rangSuivant(cartes) {
    return [].concat.apply([], proprietaires(cartes).map(function (q) { return lire(cartes, q); })).reduce(function (m, o) { return Math.max(m, numero(o)); }, 0) + 1;
  }
  // Ces séances ont été réécrites entières (`ids`), ou le programme refait (`null` : toutes) : leurs changements décrivent des lignes qui n'y sont plus. Rend `cartes` telle quelle si rien ne sort.
  function sansLesSeances(cartes, ids) {
    return proprietaires(cartes).reduce(function (c, q) {
      var ops = lire(c, q), restent = ops.filter(function (o) { return ids !== null && ids.indexOf(o.r) < 0; }), l = lieu(q);
      if (restent.length === ops.length) return c;
      var sortie = poser(c, q, restent);
      if (l.cle !== null && !l.reponse && !restent.length) delete sortie[l.carte][l.cle];
      return sortie;
    }, cartes);
  }

  // Un programme neuf vide les journaux ; si celui d'avant doit pouvoir revenir entier, la réponse de chacun se retient (`{ qui: sa réponse entière }`, sauf `sauf`)
  // et se remet entière : son début et ses étapes avec ses changements. Ceux faits entre-temps dans le programme neuf restent au journal.
  function retenir(cartes, sauf) {
    return proprietaires(cartes).filter(function (q) { return q !== sauf; }).reduce(function (s, q) { s[q] = contenu(cartes, lieu(q)); return s; }, {});
  }
  function remettre(cartes, retenus) {
    return Object.keys(retenus || {}).reduce(function (c, q) {
      var l = lieu(q), ops = lire(c, q), sortie = Object.assign({}, c), siens = Object.assign({}, l.cle === null ? null : sortie[l.carte]);
      if (l.cle === null) siens = retenus[q]; else siens[l.cle] = retenus[q];
      sortie[l.carte] = siens;
      return poser(sortie, q, ops.concat(liste((retenus[q] || {}).ops)));
    }, cartes);
  }

  // ── Écrire un changement ─────────────────────────────────────────────────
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

  // Une ligne sort de la séance (`ex`, changé sur place) et se garde dans `op.avant`, avec sa place et ses supersets.
  function retirerUneLigne(ex, i, op) {
    var l = Routines().liens(ex), lie = [i > 0 && !!l[i - 1], !!l[i]], k = i - 1;
    while (k >= 0 && liste(op.plus).indexOf(ex[k].exercise_slug) >= 0) k--;   // une ligne que ce même geste vient de poser ne sera plus là au retour
    if (k !== i - 1) lie[0] = false;
    var a = { e: garder(ex[i]), apres: k >= 0 ? ex[k].exercise_slug : null };
    var n = ex.filter(function (x) { return x.exercise_slug === ex[i].exercise_slug; }).length - 1;
    if (n) a.n = n;
    if (lie[0] || lie[1]) { a.liens = lie; a.suivi = lie[1] ? ex[i + 1].exercise_slug : null; }
    op.avant.push(a);
    return ex.splice(i, 1)[0];
  }
  function nouvelOp(routineId, rang) { return { r: routineId, o: rang || 0, plus: [], avant: [], reps: [], moins: [] }; }
  // Les séries de travail d'un exercice passent à `cible` reps, jamais plus qu'avant ; les séries plus légères qui suivent restent. Une ligne qui porte sa zone en change aussi : elle
  // passe avant les reps (`Moteur.zoneRetenue`). `op.reps` : `[{ s, a: les nouvelles reps, avant: [celles de chaque série, `null` si elle n'a pas bougé], t: les rangs des séries de travail dans `avant`, z: la zone d'avant, za: la nouvelle }]`.
  function visees(e) { return liste(e.series).map(function (s) { return Modele().estTravailHorsRecul(s) && s.reps > 0 ? s.reps : null; }); }
  function baisserLesReps(e, cible, op) {
    var avant = visees(e).map(function (r) { return r !== null && r > cible ? r : null; });
    if (!avant.some(function (r) { return r !== null; })) return e;
    var rangs = liste(e.series).map(function (s, i) { return Modele().estTravailHorsRecul(s) ? i : -1; }).filter(function (i) { return i >= 0; });
    var x = { s: e.exercise_slug, a: cible, avant: avant, t: rangs }, z = e.zone ? racine.THMoteur.zoneDe(cible) : null, neuve = Object.assign({}, e, { series: e.series.map(function (s, i) { return avant[i] === null ? s : Object.assign({}, s, { reps: cible }); }) });
    if (z && z.cle !== e.zone) { x.z = e.zone; x.za = z.cle; neuve.zone = z.cle; }
    op.reps.push(x);
    return neuve;
  }
  // L'inverse, sur la ligne d'aujourd'hui : une série encore à ces reps retrouve les siennes (une série ajoutée depuis, celles de la dernière) ; ce que la personne a changé reste.
  function rendreLesReps(e, x) {
    var derniere = x.avant.filter(function (r) { return r !== null; }).pop(), change = false;
    // La première série de travail d'aujourd'hui répond à la première d'alors : une chauffe retirée ou ajoutée depuis ne décale rien.
    var avant = x.t ? x.t.map(function (i) { return x.avant[i]; }) : null, n = 0;
    if (!avant) { avant = x.avant.slice(); while (avant.length && avant[0] === null) avant.shift(); n = liste(e.series).length === x.avant.length ? null : 0; }   // un journal d'avant le 30/12/2026
    var series = liste(e.series).map(function (s, i) {
      if (!Modele().estTravailHorsRecul(s)) return s;
      var k = n === null ? i - (x.avant.length - avant.length) : n++;
      var r = k < 0 ? null : k < avant.length ? avant[k] : derniere;
      if (r === null || s.reps !== x.a) return s;
      change = true;
      return Object.assign({}, s, { reps: r });
    });
    if (!change) return e;
    return Object.assign({}, e, { series: series }, x.za && e.zone === x.za ? { zone: x.z } : {});
  }

  // ── Rendre ───────────────────────────────────────────────────────────────
  // Ce que `op` a changé aux COMPTES de séries, dans l'ordre où il l'a fait : `monte` (la série de plus d'un muscle), puis `moins` (la durée). `{ s, de, a }`.
  function comptes(op) { return liste(op.monte).concat(liste(op.moins)); }
  // L'inverse de `op` sur la routine d'aujourd'hui : ce que le chemin a posé part, ce qu'il avait pris revient à sa place, une série ajoutée part, une série retirée revient, si
  // personne n'a touché ce compte depuis. Le reste de la routine ne bouge pas. `null` : il n'y a rien à rendre.
  // `suivants` : les changements d'une AUTRE priorité posés après celui-ci et qui restent. Ils disent le compte attendu, et se décalent (écrits sur place : une copie, `defaire`).
  function retour(routine, op, suivants) {
    if (!routine || !op) return null;
    var ex = liste(routine.exercices).slice(), apres = liste(suivants);
    var gardees = [].concat.apply([], apres.map(function (o) { return liste(o.avant); }));   // les lignes qu'une priorité suivante a prises, et qu'elle rendra
    liste(op.plus).forEach(function (s) {   // UNE ligne posée, une ligne reprise : une jumelle de la personne reste
      var i = indexDe(ex, s);
      if (i >= 0) {
        ex.splice(i, 1);
        gardees.forEach(function (a) { if (a.apres === s) a.apres = i > 0 ? ex[i - 1].exercise_slug : null; });   // une ligne prise juste après lui revient après celui d'avant
      }
      else apres.forEach(function (o) { o.avant = liste(o.avant).filter(function (a) { return a.e.exercise_slug !== s; }); });
    });
    liste(op.avant).slice().reverse().forEach(function (a) {
      // Une priorité posée après avait remis cet exercice : la ligne d'avant reprend sa place, et l'autre n'a plus rien à retirer (sinon la ligne se perdrait à son arrêt).
      var remise = a && a.e ? apres.filter(function (o) { return liste(o.plus).indexOf(a.e.exercise_slug) >= 0; })[0] : null, ou = remise ? indexDe(ex, a.e.exercise_slug) : -1;
      if (ou >= 0) {
        ex.splice(ou, 1);
        remise.plus = remise.plus.filter(function (s) { return s !== a.e.exercise_slug; });
        oublierLaLigne(apres.slice(apres.indexOf(remise)), a.e.exercise_slug);
      }
      if (!a || !a.e || ex.filter(function (e) { return e.exercise_slug === a.e.exercise_slug; }).length > (a.n || 0)) return;
      // L'exercice qui le précédait est chez un changement suivant : celui d'avant lui, et ainsi de suite.
      var voisin = a.apres, vus = [], pris = function (g) { return g.e.exercise_slug === voisin; };
      while (voisin !== null && indexDe(ex, voisin) < 0 && vus.indexOf(voisin) < 0 && gardees.some(pris)) { vus.push(voisin); voisin = gardees.filter(pris)[0].apres; }
      var i = voisin === null ? -1 : indexDe(ex, voisin);
      var ici = voisin !== null && i < 0 ? ex.length : i + 1, l = Routines().liens(ex);
      // Ses supersets reviennent avec elle, si ses voisins sont encore là.
      var avantLui = i >= 0 && !!a.liens && a.liens[0], apresLui = !!a.liens && a.liens[1] && !!ex[ici] && ex[ici].exercise_slug === a.suivi;
      // Un superset fait depuis, à sa place : elle revient après lui, jamais au milieu.
      if (ici > 0 && l[ici - 1] && !(avantLui && apresLui)) { while (l[ici - 1]) ici++; avantLui = apresLui = false; voisin = ex[ici - 1].exercise_slug; }
      gardees.forEach(function (g) { if (g.apres === voisin && vus.indexOf(g.e.exercise_slug) < 0) g.apres = a.e.exercise_slug; });   // prise en son absence : elle le suivait
      ex.splice(ici, 0, rendre(a.e));
      if (ici > 0) l.splice(ici - 1, 1, avantLui, apresLui); else l.unshift(apresLui);
      ex = Routines().appliquerLiens(ex, l);
    });
    ex = Routines().renumeroter(ex);
    comptes(op).reverse().forEach(function (m) {
      // Un changement suivant a pris cette ligne : c'est elle qui se défait, telle qu'il la rendra, jamais celle qu'il a posée à sa place.
      var prise = apres.findIndex(function (o) { return liste(o.avant).some(function (a) { return a.e.exercise_slug === m.s; }); });
      var plusTard = [].concat.apply([], (prise < 0 ? apres : apres.slice(0, prise + 1)).map(comptes)).filter(function (x) { return x.s === m.s; });
      var attendu = plusTard.length ? plusTard[plusTard.length - 1].a : m.a;
      var i = prise >= 0 ? -1 : ex.findIndex(function (e) { return e.exercise_slug === m.s && deTravail(e).length === attendu; });
      var g = i >= 0 ? null : gardees.filter(function (x) { return x.e.exercise_slug === m.s && deTravail(x.e).length === attendu; })[0];
      if (i < 0 && !g) return;
      var restent = decaler(m, plusTard, i >= 0 ? ex[i] : g.e);
      if (g) g.e = defaireUnCompte(g.e, m, restent, function (x) { return x; });
      else ex[i] = defaireUnCompte(ex[i], m, restent, rendreLaSerie);
    });
    liste(op.reps).forEach(function (x) {
      var i = ex.findIndex(function (e) { return e.exercise_slug === x.s && rendreLesReps(e, x) !== e; });   // une ligne changée, une ligne rendue
      if (i >= 0) ex[i] = rendreLesReps(ex[i], x);
      gardees.forEach(function (g) { if (g.e.exercise_slug === x.s) g.e = garder(rendreLesReps(g.e, x)); });
    });
    return Routines().signatureDesExercices(ex) === Routines().signatureDesExercices(routine.exercices) ? null : ex;
  }
  // La ligne posée est partie : les séries et les reps que les journaux y avaient changées partent avec elle, elles ne disent rien de celle qui revient.
  function oublierLaLigne(journaux, slug) {
    var autres = function (x) { return x.s !== slug; };
    journaux.forEach(function (o) { ['monte', 'moins', 'reps'].forEach(function (c) { if (o[c]) o[c] = liste(o[c]).filter(autres); }); });
  }
  // `m` se défait sous des changements suivants (`plusTard`, écrits sur place) : leurs comptes se décalent, et la place des séries qu'ils gardent. Une série que `m` avait ajoutée et qu'un
  // suivant a déjà retirée sort de ce qu'il garde, jamais de la ligne. Rend le nombre de séries ajoutées encore sur la ligne.
  function decaler(m, plusTard, e) {
    var chauffes = liste(e.series).length - deTravail(e).length, n = Math.max(0, m.a - m.de), debut = chauffes + Math.min(m.a, m.de), rendues = Math.max(0, m.de - m.a);
    plusTard.forEach(function (x) {
      var fin = debut + n, gardees = liste(x.series), siennes = gardees.filter(function (s) { return s.i < debut || s.i >= fin; });
      x.de += rendues - n;
      if (x.series) x.series = siennes.map(function (s) { return s.i < debut ? s : Object.assign({}, s, { i: s.i + rendues - n }); });
      n -= gardees.length - siennes.length;
      x.a += rendues - n;
    });
    return n;
  }
  // Un compte de séries revient à ce qu'il était : les séries ajoutées partent (`restent` : celles que personne n'a retirées depuis), les séries retirées reviennent à leur place.
  // `poser` : la forme d'une série rendue (en service, ou gardée au journal).
  function defaireUnCompte(e, m, restent, poser) {
    if (m.a > m.de) return sansLesDernieres(e, restent);
    var series = liste(e.series).slice();
    liste(m.series).slice().reverse().forEach(function (x) { series.splice(Math.min(x.i, series.length), 0, poser(x.e)); });
    return Object.assign({}, e, { series: series });
  }
  function sansLesDernieres(e, n) {
    if (!n) return e;
    var a = deTravail(e).length, r = a > n ? Routines().retraitDeSeries({ exercices: [e] }, [{ exercise_slug: e.exercise_slug, de: a, a: a - n }]) : null;
    return r ? Object.assign({}, e, { series: r[0].series }) : e;
  }
  function numero(op) { return op.o || 0; }   // l'ordre des « oui », toutes priorités confondues ; un journal d'avant les muscles n'en a pas : il est le premier
  // Une priorité entière se défait : `{ routines, autres }`. `autres` : les changements des autres priorités, décalés quand un compte de séries a bougé sous eux.
  // Le journal peut porter deux étapes d'une même séance (l'aide d'abord, les tractions après la première réussie) : la dernière se défait en premier.
  function defaire(routines, ops, autres) {
    var gardes = Modele().copieProfonde(liste(autres)), ordre = gardes.slice().sort(function (x, y) { return numero(x) - numero(y); });
    var rts = liste(routines).slice();
    liste(ops).slice().sort(function (x, y) { return numero(x) - numero(y); }).reverse().forEach(function (op) {
      var i = rts.findIndex(function (r) { return r.id === op.r; });
      if (i < 0) return;
      var v = retour(rts[i], op, ordre.filter(function (o) { return o.r === op.r && numero(o) > numero(op); }));
      if (v) rts[i] = Object.assign({}, rts[i], { exercices: v });
    });
    return { routines: rts, autres: gardes };
  }
  // Les séances qui ne sont plus les mêmes : `[{ routine_id, voulues }]`, la forme de `changements`.
  function changees(avant, apres) {
    return liste(avant).map(function (r) { return { r: r, n: liste(apres).filter(function (x) { return x.id === r.id; })[0] }; }).filter(function (x) {
      return !!x.n && Routines().signatureDesExercices(x.n.exercices) !== Routines().signatureDesExercices(x.r.exercices);
    }).map(function (x) { return { routine_id: x.r.id, avant: x.r.exercices, voulues: x.n.exercices }; });
  }

  // Arrêter sans rien à rendre : la personne a changé ses séances depuis, ou elles n'avaient pas bougé (une figure qu'elles travaillaient déjà).
  var RIEN_A_RENDRE = 'Tes séances restent comme elles sont.';

  var api = {
    RIEN_A_RENDRE: RIEN_A_RENDRE,
    lire: lire, poser: poser, reporter: reporter, enService: enService, touche: touche, arreter: arreter, rangSuivant: rangSuivant, sansLesSeances: sansLesSeances,
    nouvelOp: nouvelOp, retirerUneLigne: retirerUneLigne, baisserLesReps: baisserLesReps, sansVide: sansVide,
    defaire: defaire, changees: changees, retenir: retenir, remettre: remettre
  };
  racine.THJournalSeances = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

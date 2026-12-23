// Le pouls d'une séance finie, relié à ses séries (23/12/2026, maquette validée). Pur : des mesures et des heures en entrée, des pics en sortie.
//
// Une série se coche APRÈS l'effort, et le pouls peut encore monter juste après la dernière rep : le pic se cherche autour de la coche, dans
// la courbe, jamais « à » la coche. Des séries cochées d'un coup n'ont plus leur heure : leurs pics se rangent dans l'ordre et se disent
// PROBABLES (décision d'Aurélien) ; s'il y a moins de pics nets que de séries, on n'en donne aucun. Rien n'est deviné dans un trou de mesure.
// Les nombres sont des conventions de lecture, pas de la physiologie. Des faits : aucune zone, aucun verdict.
(function (racine) {
  'use strict';
  var D_UN_COUP_S = 20;     // deux séries ne se font pas en moins : elles ont été cochées ensemble
  var RELIEF_BPM = 5;       // monter puis redescendre d'autant : un pic, pas une hésitation du capteur
  var AVANT_S = 120;        // une série cochée en retard : son pic est derrière
  var APRES_S = 30;         // le pouls qui monte encore après la dernière rep
  var DECALAGE_S = 10;      // juste après une série, la courbe est encore la sienne
  var PRES_AVANT_S = 20, PRES_APRES_S = 15;   // sans pic net (un superset enchaîné) : le plus haut tout près de la coche

  // Les sommets de la courbe : des points plus hauts que ce qui les entoure d'au moins RELIEF_BPM, des deux côtés. Un trou, la fin de la
  // courbe ferment le sommet en cours.
  function sommets(points, trouS) {
    var sortie = [], haut = null, bas = null, monte = true, precedent = null;
    function garder() { if (haut && haut.bpm - bas.bpm >= RELIEF_BPM) sortie.push(haut); }
    points.forEach(function (p) {
      if (!precedent || p.t - precedent.t > trouS) { if (monte) garder(); haut = bas = p; monte = true; }
      else if (monte) {
        if (p.bpm > haut.bpm) haut = p;
        else if (haut.bpm - p.bpm >= RELIEF_BPM) { garder(); bas = p; monte = false; }
      } else if (p.bpm < bas.bpm) bas = p;
      else if (p.bpm - bas.bpm >= RELIEF_BPM) { haut = p; monte = true; }
      precedent = p;
    });
    if (monte) garder();
    return sortie;
  }
  function plusHaut(liste) { return liste.reduce(function (a, p) { return !a || p.bpm > a.bpm ? p : a; }, null); }
  function entre(liste, a, b) { return liste.filter(function (p) { return p.t >= a && p.t <= b; }); }

  // `series` : [{ t, … }], secondes depuis le début, dans n'importe quel ordre. Rend des copies, dans l'ordre du temps, avec `pic`
  // ({ t, bpm } ou null), `probable`, `ensemble` (cochée d'un coup avec d'autres).
  function relier(points, series, trouS) {
    var faites = series.map(function (s, i) { return { s: Object.assign({}, s), i: i }; })
      .sort(function (a, b) { return a.s.t - b.s.t || a.i - b.i; }).map(function (x) { return x.s; });
    var groupes = [];
    faites.forEach(function (s) {
      var g = groupes[groupes.length - 1];
      if (g && s.t - g[g.length - 1].t < D_UN_COUP_S) g.push(s); else groupes.push([s]);
    });
    var tous = sommets(points, trouS), pris = [];
    groupes.forEach(function (g, i) {
      var n = g.length, debut = g[0].t, fin = g[n - 1].t, avant = groupes[i - 1], apres = groupes[i + 1];
      var a = Math.max(avant ? avant[avant.length - 1].t + DECALAGE_S : 0, debut - AVANT_S * n), b = Math.min(fin + APRES_S, apres ? apres[0].t - 1 : Infinity);
      var libres = entre(tous, a, b).filter(function (p) { return pris.indexOf(p) < 0; });
      var choisis;
      if (n === 1) choisis = [plusHaut(libres) || plusHaut(entre(points, Math.max(a, debut - PRES_AVANT_S), Math.min(b, debut + PRES_APRES_S)))];
      else {
        choisis = libres.slice().sort(function (x, y) { return y.bpm - x.bpm; }).slice(0, n).sort(function (x, y) { return x.t - y.t; });
        if (choisis.length < n) choisis = [];
      }
      pris = pris.concat(choisis);
      g.forEach(function (s, k) { s.ensemble = n > 1; s.pic = choisis[k] ? { t: choisis[k].t, bpm: choisis[k].bpm } : null; s.probable = n > 1 && !!s.pic; });
    });
    return faites;
  }

  // Les passages d'un exercice à l'autre, dans l'ordre du temps : { bloc, debut, fin }. Un exercice quitté puis repris en a deux.
  function passages(faites, dureeS) {
    var l = [];
    faites.forEach(function (s) {
      var d = l[l.length - 1], a = s.pic ? Math.min(s.t, s.pic.t) : s.t, b = s.pic ? Math.max(s.t, s.pic.t) : s.t;
      if (d && d.bloc === s.bloc) d.fin = Math.max(d.fin, b);
      else l.push({ bloc: s.bloc, debut: d ? Math.max(a, d.fin) : a, fin: b });
    });
    // Le milieu sépare deux exercices : la place entre eux va aux deux.
    return l.map(function (p, i) {
      var avant = l[i - 1], apres = l[i + 1];
      return { bloc: p.bloc, debut: avant ? (avant.fin + p.debut) / 2 : Math.max(0, p.debut - 60), fin: apres ? (p.fin + apres.debut) / 2 : Math.min(dureeS, p.fin + 60) };
    });
  }

  // Les trous de mesure pendant la séance : { debut, fin }.
  function trous(points, trouS, finS) {
    var l = [], avant = 0;
    points.concat([{ t: finS }]).forEach(function (p) {
      if (p.t > finS) return;
      if (p.t - avant > trouS) l.push({ debut: avant, fin: p.t });
      avant = p.t;
    });
    return l;
  }

  // Ce que l'écran dessine. `blocs` : [{ nom, series: [{ t, chauffe, rang, valeur }] }], dans l'ordre de la séance.
  function raconter(points, blocs, trouS) {
    var series = [];
    blocs.forEach(function (b, i) { b.series.forEach(function (s) { series.push(Object.assign({}, s, { bloc: i })); }); });
    var faites = relier(points, series, trouS), duree = Math.max(points[points.length - 1].t, faites.length ? faites[faites.length - 1].t : 0);
    return {
      duree: duree, passages: passages(faites, duree), trous: trous(points, trouS, duree),
      blocs: blocs.map(function (b, i) {
        var miennes = faites.filter(function (s) { return s.bloc === i; }), travail = miennes.filter(function (s) { return !s.chauffe; });
        var pics = (travail.length ? travail : miennes).filter(function (s) { return s.pic; }).map(function (s) { return s.pic.bpm; });
        return { nom: b.nom, series: miennes, travail: travail.length,
          bas: pics.length ? Math.min.apply(null, pics) : null, haut: pics.length ? Math.max.apply(null, pics) : null,
          ensemble: miennes.some(function (s) { return s.ensemble; }), manque: miennes.some(function (s) { return !s.pic; }) };
      }),
      sommet: faites.reduce(function (a, s) { return s.pic && (!a || s.pic.bpm > a.pic.bpm) ? s : a; }, null)
    };
  }

  var api = { D_UN_COUP_S: D_UN_COUP_S, sommets: sommets, relier: relier, passages: passages, trous: trous, raconter: raconter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THPoulsFin = api;
})(typeof window !== 'undefined' ? window : globalThis);

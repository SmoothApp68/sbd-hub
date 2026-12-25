// v2/js/traces.js — « Sur ses traces » (SOCIAL-V1, delta du 23/12/2026) : deux carnets calés sur le même NIVEAU, pas sur la même date.
//
// Module PUR : ni écran, ni réseau, ni horloge (`maintenant` est donné). Les deux personnes passent par les MÊMES fonctions.
// Un CARNET : `{ seances: [[id, debut], …], exercices: { slug: [[n° de séance, charge_kg, reps, duree_s, elastique, fois], …] } }`, la forme de
// `social_series_communes` (v2_190) pour un ami, de `faits.carnetPartage` pour moi. Jamais une séance privée, un poids, une note.
//
// CE QUE CE MODULE NE DIT JAMAIS : qui est devant, un score, un rang, une absence, un conseil.
//
// CE QUI SE COMPARE : la même barre, les mêmes haltères, le même mouvement au poids du corps, ou une marche de la même échelle. Jamais une machine ni une
// poulie (60 kg sur deux machines ne sont pas la même charge), jamais des reps à des secondes, jamais deux exercices différents d'une même marche.
(function (racine) {
  'use strict';
  function M() { return racine.THModele; }
  var SEMAINE = 7 * 86400000;
  var MOIS_DES_PLUS_FAITS = 6; // « ce que chacun fait le plus » : la fenêtre de `social_exercices_ami`, la même pour les deux
  var MOIS_DU_NIVEAU = 3;      // « tu es à » : ta meilleure série de ces mois-ci
  var SEMAINES_DE_SUITE = 52;  // la suite montrée : l'année qui vient après le même niveau
  var SEMAINES_AVANT = 16;     // la montée jusqu'au même niveau, au plus ; jamais plus de la moitié en plus de la suite, sinon elle l'écrase
  var PISTES_MAX = 8;
  var APPAREILS = { machine: 1, machine_smith: 1, poulie: 1 };
  var FAMILLES_SANS_NIVEAU = { etirement: 1, mobilite: 1, cardio: 1 };   // tenir un étirement plus longtemps n'est pas « un niveau »

  function nombre(v) { return v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v); }
  function comparable(x) {
    if (!x || APPAREILS[x.equipement] || x.charge === 'elastique') return false;
    var m = x.mesure || 'charge_reps';
    if (m !== 'charge_reps' && m !== 'reps' && m !== 'temps') return false;
    return M().echelleDe(x) !== null || !FAMILLES_SANS_NIVEAU[x.famille];
  }
  // Une charge notée telle quelle (la barre, un haltère) ; le lest, l'aide et le poids du corps ont leur propre lecture.
  function aLaCharge(x) { return (x.mesure || 'charge_reps') === 'charge_reps' && x.charge !== 'ajoutee' && x.charge !== 'assistance' && x.charge !== 'aucune'; }
  function enSecondes(x) { return x.mesure === 'temps'; }

  // Les exercices à demander pour un ami : les miens qui se comparent, et toutes les marches de mes échelles.
  function exercicesADemander(index, carnet) {
    var out = {};
    Object.keys((carnet && carnet.exercices) || {}).forEach(function (s) {
      var x = index[s], e = M().echelleDe(x);
      if (e !== null) M().marchesTriees(index, e).forEach(function (y) { out[y.slug] = true; });
      else if (comparable(x)) out[s] = true;
    });
    return Object.keys(out).sort();
  }

  // ── UNE SÉRIE LUE : `{ slug, c, r, d, el, n, t, id }` ; `null` quand elle ne dit aucun niveau. L'aide se lit sans son signe (−25 ou 25 : 25 kg d'aide).
  function lireSerie(x, l, seance) {
    var s = { slug: x.slug, c: nombre(l[1]), r: nombre(l[2]), d: nombre(l[3]), el: l[4] || null, n: nombre(l[5]) || 1, id: seance[0], t: Date.parse(seance[1]) };
    if (isNaN(s.t)) return null;
    if (enSecondes(x)) return s.d > 0 ? s : null;
    if (!(s.r > 0)) return null;
    if (aLaCharge(x)) return s.c > 0 ? s : null;
    if (x.charge === 'ajoutee') { s.c = s.c > 0 ? s.c : null; return s; }
    if (x.charge === 'assistance') { s.c = s.c === null ? null : Math.abs(s.c); return s.c !== null || s.el !== null ? s : null; }
    s.c = null;
    return s;
  }
  function seriesDe(index, carnet, slugs) {
    var out = [];
    slugs.forEach(function (slug) {
      var lignes = carnet && carnet.exercices && Object.prototype.hasOwnProperty.call(carnet.exercices, slug) ? carnet.exercices[slug] : [];
      lignes.forEach(function (l) {
        var seance = carnet.seances[l[0]], s = seance ? lireSerie(index[slug], l, seance) : null;
        if (s) out.push(s);
      });
    });
    return out.sort(function (a, b) { return a.t - b.t; });
  }

  // La force d'une série DANS SON EXERCICE, un nombre qui sert à ranger et à dessiner, jamais affiché. À la barre et aux haltères : le max estimé (la
  // formule unique), pour qu'une série lourde et une série longue se rangent sur la même échelle. Au lest : le lest, puis les reps. À l'aide : moins d'aide d'abord.
  function force(x, s) {
    if (enSecondes(x)) return s.d;
    if (aLaCharge(x)) return racine.THMoteur.unRMEpley(s.c, s.r);
    var reps = s.r / (s.r + 30) / 4;   // toujours moins d'un quart de kilo
    if (x.charge === 'ajoutee') return (s.c || 0) + reps;
    if (x.charge === 'assistance') return -(s.c === null ? 0 : s.c) + reps;
    return s.r;
  }
  function rang(index, s) { var r = M().rangDeLEchelle(index[s.slug]); return r === null ? 0 : r; }
  function memeAide(x, a, b) { return x.charge !== 'assistance' || (a.c !== null && b.c !== null) || (a.c === null && b.c === null && a.el === b.el); }
  // `a` est-elle au-dessus de `b` ? Deux exercices différents d'une même marche, deux élastiques qu'on ne sait pas ranger : non, dans aucun sens.
  function auDessus(index, a, b) {
    var ra = rang(index, a), rb = rang(index, b);
    if (ra !== rb) return ra > rb;
    if (a.slug !== b.slug || !memeAide(index[a.slug], a, b)) return false;
    return force(index[a.slug], a) > force(index[b.slug], b);
  }
  // La série `s` montre-t-elle le niveau `n` ? Le même exercice : au moins la charge ET au moins les reps (jamais une estimation). Un autre : une marche plus haute.
  function atteint(index, s, n) {
    if (s.slug !== n.slug) return rang(index, s) > rang(index, n);
    var x = index[s.slug];
    if (enSecondes(x)) return s.d >= n.d;
    if (!memeAide(x, s, n) || s.r < n.r) return false;
    if (x.charge === 'assistance') return s.c === null || s.c <= n.c;
    return (s.c || 0) >= (n.c || 0);
  }
  // Le niveau d'une personne depuis `debut` : sa série la plus haute ; à marche égale entre deux exercices, le plus récent.
  function niveau(index, series, debut, fin) {
    return series.reduce(function (m, s) {
      if (s.t < debut || (fin && s.t >= fin)) return m;
      if (!m || auDessus(index, s, m)) return s;
      return s.slug !== m.slug && rang(index, s) === rang(index, m) ? s : m;
    }, null);
  }

  // ── LES PISTES : ce que les deux carnets ont en commun. Une échelle donne une piste en reps et une en secondes ; le reste, une par exercice.
  function pistes(index, moi, lui) {
    var out = {};
    [moi, lui].forEach(function (c, i) {
      Object.keys((c && c.exercices) || {}).forEach(function (slug) {
        var x = index[slug];
        if (!comparable(x)) return;
        var e = M().echelleDe(x), cle = e === null ? slug : e + (enSecondes(x) ? '|s' : '|r');
        var p = out[cle] || (out[cle] = { cle: cle, echelle: e, slugs: [], qui: [{}, {}] });
        if (p.slugs.indexOf(slug) < 0) p.slugs.push(slug);
        c.exercices[slug].forEach(function (l) { p.qui[i][l[0]] = true; });
      });
    });
    return Object.keys(out).map(function (k) {
      var p = out[k];
      p.seances = Math.min(Object.keys(p.qui[0]).length, Object.keys(p.qui[1]).length);
      p.moi = seriesDe(index, moi, p.slugs); p.lui = seriesDe(index, lui, p.slugs);
      // le nom de la piste : la marche qui porte le nom de l'échelle, sinon l'exercice le plus haut des deux carnets
      p.slug = p.echelle !== null && index[p.echelle] ? p.echelle
        : p.slugs.slice().sort(function (a, b) { return rang(index, { slug: b }) - rang(index, { slug: a }) || (a < b ? -1 : 1); })[0];
      delete p.qui;
      return p;
    }).filter(function (p) { return p.moi.length && p.lui.length; })
      .sort(function (a, b) { return b.seances - a.seances || (a.cle < b.cle ? -1 : 1); });
  }

  // ── LE CROISEMENT : où en est celui qui suit, quel jour l'autre y était, et ce qu'il a fait ensuite.
  // `null` : pas de niveau récent, l'autre n'y est pas passé, ou il était DÉJÀ plus loin à sa première séance notée (on n'invente aucune date).
  function parSeance(series) {
    var out = [], d = null;
    series.forEach(function (s) { if (!d || d.id !== s.id) out.push(d = { id: s.id, t: s.t, series: [] }); d.series.push(s); });
    return out;
  }
  // La hauteur d'une série sur le dessin. Un exercice seul : sa force. Une échelle : la marche, puis la place de la série entre la plus faible et la plus
  // forte notées sur cette marche (des reps, des secondes et un lest ne se mesurent pas ensemble : seul l'ordre est vrai).
  function dessinateur(index, series, uneEchelle) {
    var bornes = {};
    series.forEach(function (s) {
      var f = force(index[s.slug], s), b = bornes[s.slug] || (bornes[s.slug] = [f, f]);
      b[0] = Math.min(b[0], f); b[1] = Math.max(b[1], f);
    });
    return function (s) {
      var f = force(index[s.slug], s), b = bornes[s.slug];
      return uneEchelle ? rang(index, s) + 0.8 * (f - b[0]) / ((b[1] - b[0]) || 1) : f;
    };
  }
  function montee(seances, yn, zero, haut, semaines) {
    var debut = zero - semaines * SEMAINE, y = null, points = [];
    seances.forEach(function (g) {
      if (g.t < debut || g.t >= zero) return;
      g.series.forEach(function (s) {
        var h = Math.min(yn, haut(s));
        if (y === null || h > y) { y = h; points.push({ x: (g.t - zero) / SEMAINE, y: h }); }
      });
    });
    points.push({ x: 0, y: yn });
    return points;
  }
  function croisement(index, piste, suiveur, meneur, maintenant) {
    var P = racine.THPeriode, fin = maintenant.getTime();
    var debut = P.debutDeJournee(P.debutDeFenetreDeMois(racine.THMoteur.jourCivil(maintenant), MOIS_DU_NIVEAU)).getTime();
    var n = niveau(index, suiveur, debut);
    if (!n) return null;
    // Une échelle à deux colonnes (le muscle-up : tirer, pousser) : on reste dans la colonne de la personne, puis le tronc.
    var voie = M().voieDe(index[n.slug]);
    var garde = function (s) { var v = M().voieDe(index[s.slug]); return voie === null || v === null || v === voie; };
    var seances = parSeance(meneur.filter(garde)), k = -1;
    for (var i = 0; i < seances.length && k < 0; i++) if (seances[i].series.some(function (s) { return atteint(index, s, n); })) k = i;
    // Déjà au-dessus à sa première séance notée, même avec d'autres reps (140 kg × 3 quand le niveau est 100 kg × 8) : aucune date n'est inventée.
    if (k < 1 || seances[0].series.some(function (s) { return auDessus(index, s, n); })) return null;
    var zero = seances[k].t, dernier = n, vues = [], jalons = [];
    seances.slice(0, k + 1).forEach(function (g) { vues = vues.concat(g.series); });
    seances.slice(k + 1).forEach(function (g) {
      var s = g.series.reduce(function (m, x) {
        return auDessus(index, x, m || dernier) && !vues.some(function (v) { return atteint(index, v, x); }) ? x : m;
      }, null);
      vues = vues.concat(g.series);
      if (!s) return;
      dernier = s;
      var sem = Math.max(1, Math.round((g.t - zero) / SEMAINE)), j = { semaine: sem, serie: s, id: g.id, t: g.t };
      if (jalons.length && jalons[jalons.length - 1].semaine === sem) jalons[jalons.length - 1] = j; else jalons.push(j);
    });
    var suite = jalons.filter(function (j) { return j.semaine <= SEMAINES_DE_SUITE; });
    if (!suite.length) suite = jalons.slice(0, 1);
    if (!suite.length) return null;
    var haut = dessinateur(index, suiveur.concat(meneur), piste.echelle !== null), yn = haut(n), bout = suite[suite.length - 1], avant = Math.min(SEMAINES_AVANT, Math.max(4, Math.ceil(1.5 * bout.semaine)));
    var entre = seances.slice(k + 1).filter(function (g) { return g.t <= bout.t; });
    return { piste: piste.cle, slug: piste.slug, niveau: n, quand: zero, seance: seances[k].id, charge: aLaCharge(index[n.slug]),
             suit: montee(parSeance(suiveur.filter(garde)), yn, fin, haut, avant), avant: montee(seances, yn, zero, haut, avant),
             suite: suite.map(function (j) { return { semaine: j.semaine, y: haut(j.serie), serie: j.serie, seance: j.id, quand: j.t }; }),
             entre: { seances: entre.length, habituel: habituel(index, entre, enSecondes(index[n.slug])) } };
  }
  // « le plus souvent des séries de 6 à 8 » : la moitié du milieu des séries faites.
  function habituel(index, seances, secondes) {
    var l = [];
    seances.forEach(function (g) { g.series.forEach(function (s) { for (var i = 0; i < s.n; i++) l.push(secondes ? s.d : s.r); }); });
    if (!l.length) return null;
    l.sort(function (a, b) { return a - b; });
    return { de: l[Math.floor((l.length - 1) / 4)], a: l[Math.ceil((l.length - 1) * 3 / 4)], secondes: secondes };
  }

  // ── LES ÉCHELLES EN COMMUN : la marche la plus haute de chacun ces 3 derniers mois, côte à côte. Rien de plus.
  function marcheRecente(index, carnet, echelle, debut) {
    var l = {};
    M().marchesTriees(index, echelle).forEach(function (x) {
      ((carnet.exercices || {})[x.slug] || []).forEach(function (s) {
        var j = carnet.seances[s[0]];
        if (j && Date.parse(j[1]) >= debut && !(l[x.slug] > j[1])) l[x.slug] = j[1];
      });
    });
    return M().marcheLaPlusHaute(index, Object.keys(l), function (s) { return l[s]; });
  }
  function echellesCommunes(index, moi, lui, debut) {
    var vues = {}, out = [];
    Object.keys(moi.exercices || {}).forEach(function (slug) {
      var e = M().echelleDe(index[slug]);
      if (e === null || vues[e]) return;
      vues[e] = true;
      var a = marcheRecente(index, moi, e, debut), b = marcheRecente(index, lui, e, debut);
      if (!a || !b) return;
      var rangs = [];
      M().marchesTriees(index, e).forEach(function (x) { var r = M().rangDeLEchelle(x); if (rangs.indexOf(r) < 0) rangs.push(r); });
      var ra = rangs.indexOf(M().rangDeLEchelle(index[a])) + 1, rb = rangs.indexOf(M().rangDeLEchelle(index[b])) + 1;
      // Même marche mais deux exercices, ou deux colonnes : la place ne suffit pas à le dire, chacun est nommé.
      out.push({ echelle: e, slug: index[e] ? e : a, sur: rangs.length, moi: ra, lui: rb, slugMoi: a, slugLui: b,
                 nommer: a !== b && (ra === rb || M().voieDe(index[a]) !== M().voieDe(index[b])) });
    });
    return out.sort(function (a, b) { return a.echelle < b.echelle ? -1 : 1; });
  }

  // ── « DEPUIS 3 MOIS, CHACUN FACE À SON DÉPART » : la meilleure série des 3 mois d'avant, puis celle de ces 3 mois. Seulement quand les deux ont monté :
  // montrer une seule des deux personnes dirait que l'autre n'a pas bougé.
  function departs(index, ps, debut, avant) {
    var de = function (series) {
      var a = niveau(index, series, avant, debut), b = niveau(index, series, debut);
      return a && b && auDessus(index, b, a) ? { de: a, a: b } : null;
    };
    return ps.map(function (p) { return { slug: p.slug, moi: de(p.moi), lui: de(p.lui) }; }).filter(function (x) { return x.moi && x.lui; }).slice(0, 3);
  }

  // ── TOUT L'ÉCRAN : `{ lui: [croisements sur ses traces], moi: [sur les tiennes], egaux: [slugs], communs, echelles, departs }`.
  function lire(index, moi, lui, maintenant) {
    var P = racine.THPeriode, jour = racine.THMoteur.jourCivil(maintenant);
    var debut = P.debutDeJournee(P.debutDeFenetreDeMois(jour, MOIS_DU_NIVEAU)).getTime();
    var avant = P.debutDeJournee(P.debutDeFenetreDeMois(jour, 2 * MOIS_DU_NIVEAU)).getTime();
    var ps = pistes(index, moi, lui), sens = function (a, b) {
      return ps.map(function (p) { return croisement(index, p, p[a], p[b], maintenant); }).filter(Boolean).slice(0, PISTES_MAX);
    };
    return { lui: sens('moi', 'lui'), moi: sens('lui', 'moi'), communs: ps.length,
             egaux: ps.filter(function (p) {
               var a = niveau(index, p.moi, debut), b = niveau(index, p.lui, debut);
               return a && b && atteint(index, a, b) && atteint(index, b, a);
             }).map(function (p) { return p.slug; }),
             echelles: echellesCommunes(index, moi, lui, debut), departs: departs(index, ps, debut, avant) };
  }
  // « Ce que chacun fait le plus » : les exercices par nombre de séances, sur la même fenêtre que ceux de l'ami.
  function plusFaits(carnet, maintenant, n) {
    var P = racine.THPeriode, debut = P.debutDeJournee(P.debutDeFenetreDeMois(racine.THMoteur.jourCivil(maintenant), MOIS_DES_PLUS_FAITS)).getTime();
    return Object.keys(carnet.exercices || {}).map(function (slug) {
      var s = {};
      carnet.exercices[slug].forEach(function (l) { var j = carnet.seances[l[0]]; if (j && Date.parse(j[1]) >= debut) s[l[0]] = true; });
      return { slug: slug, seances: Object.keys(s).length };
    }).filter(function (x) { return x.seances; }).sort(function (a, b) { return b.seances - a.seances || (a.slug < b.slug ? -1 : 1); }).slice(0, n);
  }
  // Aucune piste : la vraie raison. Des exercices partagés que rien ne permet de comparer ne sont pas « aucun exercice en commun ».
  function pourquoiRien(index, moi, slugsDeLui) {
    var communs = slugsDeLui.filter(function (s) { return Object.prototype.hasOwnProperty.call(moi.exercices || {}, s); });
    if (!communs.length) return 'Pas encore d’exercice en commun.';
    var appareils = communs.every(function (s) { return index[s] && APPAREILS[index[s].equipement]; });
    return 'Rien qui se compare pour l’instant' + (appareils ? ' : d’une machine à l’autre, le même poids ne veut pas dire la même charge.' : '.');
  }
  // ── LES MOTS. « 9 tractions », « 100 kg × 5 », « Front lever groupé, 18 s ». `slug` : l'exercice que l'écran nomme déjà ; un autre se nomme.
  function texteSerie(index, s, slug) {
    var x = index[s.slug], nom = M().nomParle(x.nom || s.slug), reps = s.c === null && s.d === null && s.el === null;
    if (reps && s.r > 1 && /s$/.test(nom.split(' ')[0])) return s.r + '\u00a0' + nom.toLowerCase();
    var t = M().formatMesure({ charge_kg: x.charge === 'assistance' && s.c !== null ? -s.c : s.c, reps: s.r, duree_s: enSecondes(x) ? s.d : null, elastique: s.el }, s.slug);
    return s.slug === slug ? t : nom + ', ' + t;
  }
  // « y était en août », « en octobre 2025 », « le 3 déc. » ce mois-ci.
  function texteQuand(t, maintenant) {
    var d = new Date(t), mois = M().moisAnnee(d), ceMois = M().moisAnnee(maintenant);
    if (mois === ceMois) return 'le ' + M().jourCourt(racine.THMoteur.jourCivil(d));
    return 'en ' + (d.getFullYear() === maintenant.getFullYear() ? mois.split(' ')[0] : mois);
  }
  function texteEntre(e) {
    var n = e.seances, t = n + (n > 1 ? ' séances' : ' séance') + ' entre-temps', h = e.habituel;
    if (!h || n < 4) return t + '.';   // « le plus souvent » ne se dit pas de deux ou trois séances
    var f = function (v) { return h.secondes ? M().formatDuree(v) : String(v); };
    return t + ', le plus souvent des ' + (h.secondes ? 'tenues' : 'séries') + ' de ' + (h.de === h.a ? f(h.de) : f(h.de) + ' à ' + f(h.a)) + (h.secondes ? '.' : h.a > 1 ? ' reps.' : ' rep.');
  }
  // La hauteur d'une courbe (points `{ x, y }` rangés) à une semaine donnée.
  function hauteurA(points, x) {
    for (var i = 1; i < points.length; i++) {
      if (x <= points[i].x) { var a = points[i - 1], b = points[i]; return a.y + (b.y - a.y) * (x - a.x) / ((b.x - a.x) || 1); }
    }
    return points[points.length - 1].y;
  }

  var api = { exercicesADemander: exercicesADemander, lire: lire, pourquoiRien: pourquoiRien, plusFaits: plusFaits, hauteurA: hauteurA,
              texteSerie: texteSerie, texteQuand: texteQuand, texteEntre: texteEntre };
  racine.THTraces = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

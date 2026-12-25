// LE MONTAGE : des scènes à part posées au milieu d'un film (film.js ou masse.js), sans que l'un connaisse l'autre. Deux aujourd'hui : L'ESCALE (escale.js, le cardio) et LA MONTÉE DES
// TRACTIONS (ascension.js), qui sait aussi faire à elle seule tout le film d'une année au poids du corps. Le canevas montré les assemble, un seul dessine à la fois, sauf pendant les fondus.
// Le film autour ne perd pas une image : son heure s'arrête à la coupe, et repart de là. `Film` et `Son` deviennent l'ensemble : le lecteur n'en sait rien.
var Film, Son;
(function () {
  var A = Film, sonA = Son, FONDU = .5, SEULE = !A, regard = { x: 0, y: 0 }, W = 2, H = 2, toile, g, cA;
  // une pose : la scène, son son, où elle coupe le film, et `partage` quand elle dessine avec la carte graphique du film (un contexte 3D de moins ; une scène `PLATE` n'en demande pas)
  var POSES = [];
  if (A && typeof Escale !== 'undefined') POSES.push({ film: Escale, son: SonEscale, cle: 'escale', nom: Escale.CHAPITRES[0].nom, coupe: A.COUPE_ESCALE, partage: !Escale.PLATE });
  if (typeof Ascension !== 'undefined') POSES.push({ film: Ascension, son: SonAscension, cle: 'montee', nom: 'Tes tractions', coupe: A ? A.COUPE : 0 });
  POSES.sort(function (a, b) { return a.coupe - b.coupe; });
  var decale = 0; POSES.forEach(function (p) { var h = p.film.HEURES; p.duree = h[h.length - 1][0]; p.de = p.coupe + decale; p.a = p.de + p.duree; p.avant = decale; decale += p.duree; });
  var DUREE = (A ? A.DUREE : 0) + decale, PREMIER = A || POSES[0].film, K = Object.create(PREMIER.K);

  // l'heure dans une scène : elle saute ce que l'année n'a pas
  function saut(h, i) { return h[i + 1][1] - h[i][1] > 1.5 * (h[i + 1][0] - h[i][0]); }
  function dedans(p, x) { var h = p.film.HEURES; for (var i = 0; i < h.length - 2 && x > h[i + 1][0]; i++); var a = h[i], b = h[i + 1]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); }
  function dehors(p, t) { var h = p.film.HEURES; for (var i = 0; i < h.length - 2 && t > h[i + 1][1]; i++); var a = h[i], b = h[i + 1]; return p.de + a[0] + (t - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); }
  function apres(t, fin) { return POSES.reduce(function (x, p) { return t > p.coupe || t === p.coupe && !fin ? x + p.duree : x; }, t); }

  function poser(film, c, t, alpha) { film.regard.x = regard.x; film.regard.y = regard.y; film.dessiner(t); K.R = film.K.R || K.R; g.globalAlpha = alpha; g.drawImage(c, 0, 0, W, H); g.globalAlpha = 1; }
  function dessiner(t) {
    if (SEULE) return poser(POSES[0].film, POSES[0].c, dedans(POSES[0], t), 1);
    var retard = 0, p = null; POSES.forEach(function (x) { if (t > x.de) p = x; if (t >= x.a) retard = x.avant + x.duree; });
    if (!p || t >= p.a + FONDU) return poser(A, cA, t - retard, 1);
    var x = dedans(p, t - p.de);
    if (t < p.de + FONDU) { poser(A, cA, t - p.avant, 1); return poser(p.film, p.c, x, (t - p.de) / FONDU); }
    poser(p.film, p.c, x, 1); if (t >= p.a) poser(A, cA, t - retard, (t - p.a) / FONDU);
  }
  function taille(w, h) { W = Math.round(w / 2) * 2; H = Math.round(h / 2) * 2; if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; } if (A) A.taille(W, H); POSES.forEach(function (p) { p.film.taille(W, H); }); }
  // une carte graphique perdue, dans l'un ou l'autre : le lecteur écoute le canevas montré
  function canevas() { var c = document.createElement('canvas'); c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); toile.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); }); return c; }
  function creer(C, dire) {
    toile = C; g = C.getContext('2d', { alpha: false }); var films = (A ? [{ film: A }] : []).concat(POSES), n = films.length;
    return films.reduce(function (suite, p, i) { return suite.then(function () { p.c = p.partage ? cA : canevas(); if (p.film === A) cA = p.c; return p.film.creer(p.c, function (x) { dire((i + x) / n); }, p.partage ? A.K.R : null); }); }, Promise.resolve());
  }

  var CHAPITRES;
  if (SEULE) CHAPITRES = POSES[0].film.CHAPITRES.map(function (c) { var d = dehors.bind(null, POSES[0]); return Object.assign({}, c, { de: d(c.de), a: d(c.a), photo: d(c.photo) }); });
  else {
    CHAPITRES = A.CHAPITRES.map(function (c) { return Object.assign({}, c, { de: apres(c.de), a: apres(c.a, true), photo: apres(c.photo) }); });
    // le chapitre d'une scène : celui que le film autour lui a gardé (masse.js), sinon un chapitre neuf à la coupe (film.js)
    POSES.forEach(function (p) { var sien = CHAPITRES.filter(function (c) { return c.cle === p.cle; })[0]; if (!sien) { sien = { cle: p.cle, nom: p.nom, de: p.de, a: p.a }; CHAPITRES.push(sien); } sien.de = Math.min(sien.de, p.de); sien.photo = p.a - (p.film.PHOTO || 1); });
    CHAPITRES.sort(function (x, y) { return x.de - y.de; });
  }
  CHAPITRES.forEach(function (c, i) { if (i) CHAPITRES[i - 1].a = c.de; });
  var CHOCS = (A ? A.CHOCS : []).map(function (c) { return [apres(c[0])].concat(c.slice(1)); });
  POSES.forEach(function (p) { var h = p.film.HEURES; CHOCS = CHOCS.concat(p.film.CHOCS.filter(function (c) { return c[0] >= h[0][1] && c[0] < h[h.length - 1][1]; }).map(function (c) { return [dehors(p, c[0])].concat(c.slice(1)); })); });
  CHOCS.sort(function (x, y) { return x[0] - y[0]; });
  var ESSAI = SEULE ? POSES[0].film.ESSAI.map(dehors.bind(null, POSES[0])) : POSES.reduce(function (l, p) { return l.concat((p.film.MOMENTS || [3, 8, 14]).map(function (x) { return p.de + x; })); }, A.ESSAI.map(apres));

  // le reste (`F`, `K`…) est lu par les scènes du film autour, pendant qu'il se dessine
  Film = Object.assign({}, PREMIER, { DUREE: DUREE, CHAPITRES: CHAPITRES, CHOCS: CHOCS, ESSAI: ESSAI, creer: creer, dessiner: dessiner, taille: taille, regard: regard, K: K,
    alleger: function () { if (A) A.alleger(); POSES.forEach(function (p) { p.film.alleger(); }); }, L: function () { return [W, H]; } });

  // ── LE SON ──   les bandes, coupées aux mêmes heures que l'image, en fondu
  var piste = null;
  function coller(vers, de, a, b, ou, hz) {   // les secondes `a` à `b` de `de`, posées à `ou` ; une entrée et une sortie de FONDU autour, sauf aux bords du film
    var n = Math.round((b - a) * hz), i0 = Math.round(a * hz), o0 = Math.round(ou * hz), f = .5 * hz;
    for (var c = 0; c < 2; c++) { var x = de.getChannelData(c), y = vers.getChannelData(c); for (var i = 0; i < n && o0 + i < y.length && i0 + i < x.length; i++) y[o0 + i] += x[i0 + i] * Math.min(1, ou ? i / f : 1, b < de.duration - .01 ? (n - i) / f : 1); }
  }
  function fabriquer() {
    if (piste) return piste;
    var p = null, creee = function (b) { if (!p) p = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil(DUREE * b.sampleRate), sampleRate: b.sampleRate }); return b.sampleRate; }, fondu = SEULE ? 0 : FONDU;
    // toutes les bandes à la fois : le téléphone a plusieurs cœurs, une bande n'en occupe qu'un. Une panne se lit dans la suite, une seule fois
    var bandes = POSES.map(function (x) { var b = x.son.fabriquer(); b.catch(function () {}); return b; }), suite = !A ? Promise.resolve() : sonA.fabriquer().then(function (a) {
      var hz = creee(a), de = 0; POSES.forEach(function (x) { coller(p, a, de, x.coupe + FONDU, de ? de + x.avant : 0, hz); de = x.coupe; }); coller(p, a, de, A.DUREE, de + decale, hz); });
    POSES.forEach(function (x, k) { suite = suite.then(function () { return bandes[k]; }).then(function (b) {
      var hz = creee(b), h = x.film.HEURES; for (var i = 0; i < h.length - 1; i++) if (!saut(h, i)) coller(p, b, h[i][1], h[i + 1][1] + (i < h.length - 2 ? h[i + 2][0] - h[i + 1][0] : fondu), x.de + h[i][0], hz); }); });
    return piste = suite.then(function () { return p; });
  }
  Son = { fabriquer: fabriquer };
})();

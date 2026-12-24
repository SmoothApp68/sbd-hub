// LE MONTAGE. Deux usages, un seul code : LA MONTÉE DES TRACTIONS (ascension.js) posée au milieu d'un autre film (film.js ou masse.js), sans que l'un connaisse l'autre ; ou l'ascension
// seule, tout le film d'une année au poids du corps. Chacun garde son propre canevas ; le canevas montré les assemble, un seul dessine à la fois, sauf pendant les deux fondus. Le film
// autour ne perd pas une image : son heure s'arrête à `COUPE`, et repart de là. `Film` et `Son` deviennent l'ensemble : le lecteur n'en sait rien.
var Film, Son;
(function () {
  var A = Film, B = Ascension, sonA = Son, sonB = SonAscension, COUPE = A ? A.COUPE : 0, FONDU = A ? .5 : 0;
  // l'heure dans l'ascension : elle saute ce que l'année n'a pas (ou, au milieu d'un film, va des nuages droit au dernier barreau)
  var HEURES = B.HEURES, DUREE = HEURES[HEURES.length - 1][0], FIN = COUPE + DUREE, SAUT = function (i) { return HEURES[i + 1][1] - HEURES[i][1] > 1.5 * (HEURES[i + 1][0] - HEURES[i][0]); };
  function dedans(x) { for (var i = 0; i < HEURES.length - 2 && x > HEURES[i + 1][0]; i++); var a = HEURES[i], b = HEURES[i + 1]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); }
  function dehors(t) { for (var i = 0; i < HEURES.length - 2 && t > HEURES[i + 1][1]; i++); var a = HEURES[i], b = HEURES[i + 1]; return COUPE + a[0] + (t - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); }
  function apres(t) { return t >= COUPE ? t + DUREE : t; }
  var toile, g, cA, cB, W = 2, H = 2, K = Object.create((A || B).K), regard = { x: 0, y: 0 };

  function poser(film, c, t, alpha) { film.regard.x = regard.x; film.regard.y = regard.y; film.dessiner(t); K.R = film.K.R; g.globalAlpha = alpha; g.drawImage(c, 0, 0, W, H); g.globalAlpha = 1; }
  function dessiner(t) {
    if (!A) return poser(B, cB, dedans(t), 1);
    if (t <= COUPE) return poser(A, cA, t, 1);
    if (t >= FIN + FONDU) return poser(A, cA, t - DUREE, 1);
    if (t < COUPE + FONDU) { poser(A, cA, t, 1); return poser(B, cB, dedans(t - COUPE), (t - COUPE) / FONDU); }
    if (t < FIN) return poser(B, cB, dedans(t - COUPE), 1);
    poser(B, cB, dedans(t - COUPE), 1); poser(A, cA, t - DUREE, (t - FIN) / FONDU);
  }
  function taille(w, h) { W = Math.round(w / 2) * 2; H = Math.round(h / 2) * 2; if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; } if (A) A.taille(W, H); B.taille(W, H); }
  // une carte graphique perdue, dans l'un ou l'autre : le lecteur écoute le canevas montré
  function canevas() { var c = document.createElement('canvas'); c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); toile.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); }); return c; }
  function creer(C, dire) { toile = C; g = C.getContext('2d', { alpha: false }); cB = canevas(); if (!A) return B.creer(cB, dire); cA = canevas(); return A.creer(cA, function (p) { dire(p * .6); }).then(function () { return B.creer(cB, function (p) { dire(.6 + p * .4); }); }); }

  var CHAPITRES = !A ? B.CHAPITRES.map(function (c) { return Object.assign({}, c, { de: dehors(c.de), a: dehors(c.a), photo: dehors(c.photo) }); }) : A.CHAPITRES.map(function (c) { return Object.assign({}, c, { de: apres(c.de), a: apres(c.a), photo: apres(c.photo) }); });
  // le chapitre de la montée : celui que le film autour lui a gardé (masse.js), sinon un chapitre neuf à la coupe (film.js)
  if (A) { var sien = CHAPITRES.filter(function (c) { return c.cle === 'montee'; })[0]; if (!sien) { sien = { cle: 'montee', nom: 'Tes tractions', de: COUPE, a: FIN }; CHAPITRES.push(sien); CHAPITRES.sort(function (x, y) { return x.de - y.de; }); } sien.photo = COUPE + DUREE - 1; }
  CHAPITRES.forEach(function (c, i) { if (i) CHAPITRES[i - 1].a = c.de; });
  var CHOCS = (A ? A.CHOCS : []).map(function (c) { return [apres(c[0])].concat(c.slice(1)); }).concat(B.CHOCS.filter(function (c) { return c[0] >= HEURES[0][1] && c[0] < HEURES[HEURES.length - 1][1]; }).map(function (c) { return [dehors(c[0])].concat(c.slice(1)); })).sort(function (x, y) { return x[0] - y[0]; });

  // le reste (`F`, `K`…) est lu par les scènes du film autour, pendant qu'il se dessine
  Film = Object.assign({}, A || B, { DUREE: (A ? A.DUREE : 0) + DUREE, CHAPITRES: CHAPITRES, CHOCS: CHOCS, ESSAI: A ? A.ESSAI.map(apres).concat([COUPE + 3, COUPE + 8, COUPE + 14]) : B.ESSAI.map(dehors), creer: creer, dessiner: dessiner, taille: taille, regard: regard, K: K,
    alleger: function () { if (A) A.alleger(); B.alleger(); }, L: function () { return [W, H]; } });

  // ── LE SON ──   les deux bandes, coupées aux mêmes heures que l'image, en fondu
  var piste = null;
  function coller(vers, de, a, b, ou, hz) {   // les secondes `a` à `b` de `de`, posées à `ou` ; une entrée et une sortie de FONDU autour, sauf aux bords du film
    var n = Math.round((b - a) * hz), i0 = Math.round(a * hz), o0 = Math.round(ou * hz), f = .5 * hz;
    for (var c = 0; c < 2; c++) { var x = de.getChannelData(c), y = vers.getChannelData(c); for (var i = 0; i < n && o0 + i < y.length && i0 + i < x.length; i++) y[o0 + i] += x[i0 + i] * Math.min(1, ou ? i / f : 1, b < de.duration - .01 ? (n - i) / f : 1); }
  }
  function fabriquer() {
    return piste || (piste = (A ? sonA.fabriquer() : Promise.resolve(null)).then(function (a) { return sonB.fabriquer().then(function (b) {
      var hz = b.sampleRate, p = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil(Film.DUREE * hz), sampleRate: hz });
      if (A) coller(p, a, 0, COUPE + FONDU, 0, hz);
      for (var i = 0; i < HEURES.length - 1; i++) if (!SAUT(i)) coller(p, b, HEURES[i][1], HEURES[i + 1][1] + (i < HEURES.length - 2 ? HEURES[i + 2][0] - HEURES[i + 1][0] : FONDU), COUPE + HEURES[i][0], hz);
      if (A) coller(p, a, COUPE, A.DUREE, FIN, hz); return p; }); }));
  }
  Son = { fabriquer: fabriquer };
})();

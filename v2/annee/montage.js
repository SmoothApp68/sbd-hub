// LE MONTAGE : LA MONTÉE DES TRACTIONS (ascension.js) posée au milieu d'un autre film (film.js ou masse.js), sans que l'un connaisse l'autre. Chacun garde son propre canevas ; le canevas
// montré les assemble, un seul dessine à la fois, sauf pendant les deux fondus. Le film autour ne perd pas une image : son heure s'arrête à `COUPE`, et repart de là.
// `Film` et `Son` deviennent l'ensemble : le lecteur n'en sait rien.
(function () {
  var A = FAITS.montee && Film, B = A && Ascension, sonA = A && Son, sonB = A && SonAscension; if (!A) return;
  var COUPE = A.COUPE, FONDU = .5;
  // l'heure dans la montée : le départ de l'échelle, les lieux dépassés, puis, dans les nuages, droit au dernier barreau
  var HEURES = [[0, 6.1], [10.1, 16.2], [11, 38.5], [16, 43.5]], DUREE = HEURES[HEURES.length - 1][0], FIN = COUPE + DUREE;
  function dedans(x) { for (var i = 0; i < HEURES.length - 2 && x > HEURES[i + 1][0]; i++); var a = HEURES[i], b = HEURES[i + 1]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); }
  function dehors(t) { for (var i = 0; i < HEURES.length - 2 && t > HEURES[i + 1][1]; i++); var a = HEURES[i], b = HEURES[i + 1]; return COUPE + a[0] + (t - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); }
  function apres(t) { return t >= COUPE ? t + DUREE : t; }
  var toile, g, cA, cB, W = 2, H = 2, K = Object.create(A.K), regard = { x: 0, y: 0 };

  function poser(film, c, t, alpha) { film.regard.x = regard.x; film.regard.y = regard.y; film.dessiner(t); K.R = film.K.R; g.globalAlpha = alpha; g.drawImage(c, 0, 0, W, H); g.globalAlpha = 1; }
  function dessiner(t) {
    if (t <= COUPE) return poser(A, cA, t, 1);
    if (t >= FIN + FONDU) return poser(A, cA, t - DUREE, 1);
    if (t < COUPE + FONDU) { poser(A, cA, t, 1); return poser(B, cB, dedans(t - COUPE), (t - COUPE) / FONDU); }
    if (t < FIN) return poser(B, cB, dedans(t - COUPE), 1);
    poser(B, cB, dedans(t - COUPE), 1); poser(A, cA, t - DUREE, (t - FIN) / FONDU);
  }
  function taille(w, h) { W = Math.round(w / 2) * 2; H = Math.round(h / 2) * 2; if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; } A.taille(W, H); B.taille(W, H); }
  // une carte graphique perdue, dans l'un ou l'autre : le lecteur écoute le canevas montré
  function canevas() { var c = document.createElement('canvas'); c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); toile.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); }); return c; }
  function creer(C, dire) { toile = C; g = C.getContext('2d', { alpha: false }); cA = canevas(); cB = canevas(); return A.creer(cA, function (p) { dire(p * .6); }).then(function () { return B.creer(cB, function (p) { dire(.6 + p * .4); }); }); }

  var CHAPITRES = A.CHAPITRES.map(function (c) { return Object.assign({}, c, { de: apres(c.de), a: apres(c.a), photo: apres(c.photo) }); });
  // le chapitre de la montée : celui que le film autour lui a gardé (masse.js), sinon un chapitre neuf à la coupe (film.js)
  var sien = CHAPITRES.filter(function (c) { return c.cle === 'montee'; })[0]; if (!sien) { sien = { cle: 'montee', nom: 'Tes tractions', de: COUPE, a: FIN }; CHAPITRES.push(sien); CHAPITRES.sort(function (x, y) { return x.de - y.de; }); } sien.photo = COUPE + 15;
  CHAPITRES.forEach(function (c, i) { if (i) CHAPITRES[i - 1].a = c.de; });
  var CHOCS = A.CHOCS.map(function (c) { return [apres(c[0])].concat(c.slice(1)); }).concat(B.CHOCS.filter(function (c) { return c[0] > HEURES[0][1] && (c[0] < 16.2 || c[0] > 38.5) && c[0] < 43.5; }).map(function (c) { return [dehors(c[0])].concat(c.slice(1)); })).sort(function (x, y) { return x[0] - y[0]; });

  // le reste (`F`, `K`…) est lu par les scènes du film autour, pendant qu'il se dessine
  Film = Object.assign({}, A, { DUREE: A.DUREE + DUREE, CHAPITRES: CHAPITRES, CHOCS: CHOCS, ESSAI: A.ESSAI.map(apres).concat([COUPE + 3, COUPE + 8, COUPE + 14]), COUPE: COUPE, MONTEE: DUREE, creer: creer, dessiner: dessiner, taille: taille, regard: regard, K: K,
    alleger: function () { A.alleger(); B.alleger(); }, L: function () { return [W, H]; } });

  // ── LE SON ──   les deux bandes, coupées aux mêmes heures que l'image, en fondu
  var piste = null;
  function coller(vers, de, a, b, ou, hz) {   // les secondes `a` à `b` de `de`, posées à `ou` ; une entrée et une sortie de FONDU autour, sauf aux bords du film
    var n = Math.round((b - a) * hz), i0 = Math.round(a * hz), o0 = Math.round(ou * hz), f = Math.round(FONDU * hz);
    for (var c = 0; c < 2; c++) { var x = de.getChannelData(c), y = vers.getChannelData(c); for (var i = 0; i < n && o0 + i < y.length && i0 + i < x.length; i++) y[o0 + i] += x[i0 + i] * Math.min(1, ou ? i / f : 1, b < de.duration - .01 ? (n - i) / f : 1); }
  }
  function fabriquer() {
    return piste || (piste = sonA.fabriquer().then(function (a) { return sonB.fabriquer().then(function (b) {
      var hz = a.sampleRate, p = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil((A.DUREE + DUREE) * hz), sampleRate: hz });
      coller(p, a, 0, COUPE + FONDU, 0, hz); for (var i = 0; i < HEURES.length - 1; i++) if (i !== 1) coller(p, b, HEURES[i][1], HEURES[i + 1][1] + (i ? FONDU : HEURES[2][0] - HEURES[1][0]), COUPE + HEURES[i][0], hz); coller(p, a, COUPE, A.DUREE, FIN, hz); return p; }); }));
  }
  Son = { fabriquer: fabriquer };
})();

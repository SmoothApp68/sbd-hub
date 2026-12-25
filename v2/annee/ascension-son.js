// LA BANDE SON : fabriquée par le téléphone à partir des temps du film (aucun fichier, aucune musique d'un autre). Le vent suit la vitesse de la caméra ; chaque barreau a sa note. La même part dans la vidéo.
var SonAscension = (function () {
  var piste = null, HZ = 24000;   // la moitié de la finesse d'un disque, et bien assez pour ces sons : quatre fois moins de calcul
  function fabriquer() {
    if (piste) return piste;
    var D = Ascension.DUREE, K = Ascension.K, O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(D * HZ), HZ), sortie = O.createDynamicsCompressor(); sortie.threshold.value = -15; sortie.ratio.value = 4;
    var G = O.createGain(); G.gain.setValueAtTime(.95, 0); G.gain.setValueAtTime(.95, D - 1.2); G.gain.linearRampToValueAtTime(0, D); sortie.connect(G); G.connect(O.destination);
    var bruit = O.createBuffer(1, HZ * 3, HZ), b = bruit.getChannelData(0), g = 9, i, t; for (i = 0; i < b.length; i++) { g = (g * 16807) % 2147483647; b[i] = g / 1073741823 - 1; }
    // l'air libre : un long écho clair, qui s'ouvre
    var rv = O.createBuffer(2, HZ * 3.4, HZ); for (var c = 0; c < 2; c++) { var r = rv.getChannelData(c); for (i = 0; i < r.length; i++) { g = (g * 16807) % 2147483647; r[i] = (g / 1073741823 - 1) * Math.pow(1 - i / r.length, 2.4) * Math.min(1, i / 1800); } }
    var salle = O.createConvolver(); salle.buffer = rv; var gs = O.createGain(); gs.gain.value = .42; salle.connect(gs); gs.connect(sortie);
    function vers(n, v) { n.connect(sortie); if (v) { var s = O.createGain(); s.gain.value = v; n.connect(s); s.connect(salle); } }
    function env(a, d, h, p) { var e = O.createGain(); e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(h, a + d); e.gain.exponentialRampToValueAtTime(.0001, a + p); return e; }
    // les notes ne se posent qu'à l'approche de leur heure (par tranches de deux secondes) : posées toutes d'avance, elles se calculent pendant tout le morceau, même muettes
    var FILE = []; function poser(b) { while (FILE.length && FILE[0][0] < b) FILE.shift()[1](); }
    function note(f, a, p, h, type, d, v) { if (a >= D - .1) return; var L = [], q = {}; ['setValueAtTime', 'exponentialRampToValueAtTime', 'linearRampToValueAtTime'].forEach(function (m) { q[m] = function (x, y) { L.push([m, x, y]); }; }); FILE.push([a, function () { var o = jouer(f, a, p, h, type, d, v); L.forEach(function (l) { o.frequency[l[0]](l[1], l[2]); }); }]); return { frequency: q }; }
    function jouer(f, a, p, h, type, d, v) { var o = O.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; var e = env(a, d || .02, h, p); o.connect(e); vers(e, v === undefined ? .6 : v); o.start(a); o.stop(Math.min(D, a + p + .05)); return o; }
    function souffle(a, p, h, f, q, type, v) { if (a < D - .1) FILE.push([a, function () { souffler(a, p, h, f, q, type, v); }]); }
    function souffler(a, p, h, f, q, type, v) { var s = O.createBufferSource(), k = O.createBiquadFilter(), e = env(a, Math.min(.02, p / 4), h, p); s.buffer = bruit; s.loop = true; k.type = type || 'bandpass'; k.frequency.value = f; k.Q.value = q || .8; s.connect(k); k.connect(e); vers(e, v === undefined ? .3 : v); s.start(a, (a * 7) % 2.5); s.stop(Math.min(D, a + p + .05)); return k; }
    var RE = 146.83, st = function (n) { return RE * Math.pow(2, n / 12); };
    // la mer, au départ : deux vagues ; puis le vent, qui suit la vitesse de la montée
    [[.2, 3.6], [3.4, 4.2]].forEach(function (v) { FILE.push([v[0], function () { var s = O.createBufferSource(), f = O.createBiquadFilter(), e = O.createGain(); s.buffer = bruit; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(300, v[0]); f.frequency.linearRampToValueAtTime(900, v[0] + v[1] * .4); f.frequency.linearRampToValueAtTime(260, v[0] + v[1]); e.gain.setValueAtTime(0, v[0]); e.gain.linearRampToValueAtTime(.055, v[0] + v[1] * .45); e.gain.linearRampToValueAtTime(0, v[0] + v[1]); s.connect(f); f.connect(e); vers(e, .2); s.start(v[0]); s.stop(v[0] + v[1] + .1); }]); });
    [[420, .7, -.5], [980, 1.1, .5]].forEach(function (v, k) { var s = O.createBufferSource(), f = O.createBiquadFilter(), e = O.createGain(), p = O.createStereoPanner ? O.createStereoPanner() : null; s.buffer = bruit; s.loop = true; f.type = 'bandpass'; f.Q.value = v[1]; e.gain.setValueAtTime(0, 0);
      for (t = 0; t <= D; t += .25) { var vit = Math.abs(Ascension.alt(Math.min(D, t + .05)) - Ascension.alt(Math.max(0, t - .05))) / .1 / Math.max(120, K.HT * .08), x = Math.min(1, vit), ha = Ascension.alt(t) / K.HT; f.frequency.linearRampToValueAtTime(v[0] * (.7 + 1.5 * x + .25 * Math.sin(t * 1.3 + k)), t); e.gain.linearRampToValueAtTime((.006 + .012 * ha + .085 * Math.pow(x, .8)) * (k ? .6 : 1), t); }
      s.connect(f); f.connect(e); if (p) { p.pan.value = v[2]; e.connect(p); vers(p, .3); } else vers(e, .3); s.start(0, k); });
    // la nappe : un accord par moment, de la nuit au plein soleil
    var ACC = [[-12, 0, 7, 15], [-16, 3, 8, 15], [-9, 3, 10, 19], [-12, 0, 7, 14], [-7, 5, 12, 21], [-5, 7, 14, 23], [-12, 4, 7, 14, 19, 28]], T = [0, 5.6, 9.8, 20.6, 28.8, 34, 41.4, D];
    ACC.forEach(function (a, k) { FILE.push([Math.max(0, T[k] - .6), function () { a.forEach(function (n, j) { [-6, 5].forEach(function (cents) { var o = O.createOscillator(), f = O.createBiquadFilter(), e = O.createGain(), de = Math.max(0, T[k] - .6), fin = Math.min(D, T[k + 1] + .9); o.type = 'sawtooth'; o.frequency.value = st(n); o.detune.value = cents + (j % 2) * 2;
      f.type = 'lowpass'; f.Q.value = .5; f.frequency.setValueAtTime(260 + 70 * k, de); f.frequency.linearRampToValueAtTime(520 + 330 * k, (de + fin) / 2 + .5); f.frequency.linearRampToValueAtTime(320 + 160 * k, fin); e.gain.setValueAtTime(0, de); e.gain.linearRampToValueAtTime((k === 6 ? .034 : .026) / (1 + j * .22), de + (k === 6 ? .5 : k ? 1.6 : .3)); e.gain.setValueAtTime((k === 6 ? .034 : .026) / (1 + j * .22), Math.max(de + 1.7, fin - 1.5)); e.gain.linearRampToValueAtTime(0, fin); o.connect(f); f.connect(e); vers(e, .5); o.start(de); o.stop(fin + .05); }); }); }]); });
    // les premiers barreaux : une note chacun ; puis l'échelle file
    // la première image a sa note : la musique s'entend dès le départ
    [-12, 0, 7, 14, 19].forEach(function (n, j) { note(st(n), .02 + j * .05, 3.6, .15 / (1 + j * .3), 'triangle', .008, 1); });
    var GAMME = [0, 2, 3, 7, 10, 12, 14, 15, 19, 22, 24]; note(st(0), 1, 2.4, .16, 'triangle', .004, .9); note(st(12), 1, 1.6, .06, 'sine', .004, .9); souffle(1, .5, .05, 3200, .7);
    for (i = 0; i < 9; i++) { var h = 2.4 + 3.2 * (i + .6) / 9; note(st(GAMME[i]), h, 1.3, .085, 'triangle', .003, .9); note(st(GAMME[i] + 24), h, .35, .02, 'sine', .002, .9); }
    for (i = 0; i < 46; i++) { var u = i / 46; h = 5.8 + 2.9 * Math.pow(u, .62); note(st(GAMME[i % 11] + 12 * Math.min(2, Math.floor(i / 16))), h, .5, .040, 'triangle', .002, .8); }
    // un repère tous les cent barreaux, puis chaque lieu dépassé
    for (t = 9.8; t < 19; t += .02) if (Math.floor(Ascension.alt(t) / 50) !== Math.floor(Ascension.alt(t - .02) / 50)) { note(st(-12), t, .3, .10, 'sine', .004, .2); souffle(t, .12, .02, 2600, 1.2); }
    K.passes.forEach(function (p) { souffle(p.t - .1, 1.1, .05, 900, .6); [0, 7, 12].forEach(function (n, k) { note(st(n + 12), p.t + k * .07, 1.9, .05, 'triangle', .004, 1); }); });
    // la figure : une seconde, un battement ; elle se verrouille, elle tient
    if (FAITS.figure) { var F = FAITS.figure, sec = F.a - F.de; for (i = 1; i <= sec; i++) { var q = i / sec, lo = 0, hi = 1; for (var z = 0; z < 24; z++) { var m = (lo + hi) / 2; if (m * m * (3 - 2 * m) < q) lo = m; else hi = m; } note(st(12 + (i === sec ? 12 : 0)), 24.2 + 2.8 * lo, i === sec ? 2.2 : .16, i === sec ? .10 : .035, 'triangle', .002, .8); } }
    // la suite, un barreau gagné à la fois ; les records, une bouffée de craie et sa note
    (K.clics || []).forEach(function (h, k) { note(st(GAMME[(k + 3) % 11] + 12), h, .9, .10, 'triangle', .002, .8); note(st(GAMME[(k + 3) % 11] + 24), h, .4, .03, 'sine', .002, .8); });
    var P5 = [0, 2, 5, 7, 9]; (K.frappes || []).forEach(function (h, k) { souffle(h, .16, .030, 2100 + (k * 977 % 1600), .8, 'bandpass', .3); if (k % 2 === 0) note(st(12 + P5[(k * 3) % 5] + 12 * (k * 7 % 2)), h, .7, .024, 'triangle', .003, 1); });
    // les appuis : un grave rond, sans métal
    Ascension.CHOCS.forEach(function (C, k) { var o = note(70, C[0], 1.6, .30 + C[1] * .6, 'sine', .006, .5); if (o) { o.frequency.setValueAtTime(118, C[0]); o.frequency.exponentialRampToValueAtTime(38, C[0] + .4); } });
    [0, 7, 12, 16, 19, 24].forEach(function (n, k) { note(st(n), 41.75 + k * .06, 5, .075 / (1 + k * .22), 'triangle', .01, 1); });
    FILE.sort(function (x, y) { return x[0] - y[0]; }); if (O.suspend) { poser(2.1); for (var z = 2; z < D - .2; z += 2) tranche(z); } else poser(D);
    function tranche(z) { O.suspend(z).then(function () { poser(z + 2.1); O.resume(); }); }
    piste = O.startRendering(); return piste;
  }
  return { fabriquer: fabriquer };
})();

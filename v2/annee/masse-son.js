// LA BANDE SON : fabriquée par le téléphone à partir des temps du film (aucun fichier, aucune musique d'un autre). La fonte qui claque, la nuée qui se pose, puis la grande levée. La même part dans la vidéo.
var Son = (function () {
  var FILM = Film, piste = null, HZ = 24000;   // la moitié de la finesse d'un disque, et bien assez pour ces sons : deux fois moins de calcul
  function fabriquer() {
    if (piste) return piste;
    var D = FILM.DUREE, K = FILM.K, Q = K.T, O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(D * HZ), HZ), sortie = O.createDynamicsCompressor(); sortie.threshold.value = -15; sortie.ratio.value = 4;
    var G = O.createGain(); G.gain.setValueAtTime(.95, 0); G.gain.setValueAtTime(.95, D - 1); G.gain.linearRampToValueAtTime(0, D); sortie.connect(G); G.connect(O.destination);
    var bruit = O.createBuffer(1, HZ * 3, HZ), b = bruit.getChannelData(0), g = 9, i, t; for (i = 0; i < b.length; i++) { g = (g * 16807) % 2147483647; b[i] = g / 1073741823 - 1; }
    // l'écho d'une grande salle
    var rv = O.createBuffer(2, HZ * 2.8, HZ); for (var c = 0; c < 2; c++) { var r = rv.getChannelData(c); for (i = 0; i < r.length; i++) { g = (g * 16807) % 2147483647; r[i] = (g / 1073741823 - 1) * Math.pow(1 - i / r.length, 2.8); } }
    var salle = O.createConvolver(); salle.buffer = rv; var gs = O.createGain(); gs.gain.value = .4; salle.connect(gs); gs.connect(sortie);
    function vers(n, v) { n.connect(sortie); if (v) { var s = O.createGain(); s.gain.value = v; n.connect(s); s.connect(salle); } }
    function env(a, d, h, p) { var e = O.createGain(); e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(h, a + d); e.gain.exponentialRampToValueAtTime(.0001, a + p); return e; }
    // les notes ne se posent qu'à l'approche de leur heure, par tranches de deux secondes
    var FILE = []; function poser(b) { while (FILE.length && FILE[0][0] < b) FILE.shift()[1](); }
    function note(f, a, p, h, type, d, v, f2) { if (a < D - .1) FILE.push([a, function () { var o = O.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; if (f2) { o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f2, a + p * .4); } var e = env(a, d || .02, h, p); o.connect(e); vers(e, v === undefined ? .6 : v); o.start(a); o.stop(Math.min(D, a + p + .05)); }]); }
    function souffle(a, p, h, f, q, type, v) { if (a < D - .1) FILE.push([a, function () { var s = O.createBufferSource(), k = O.createBiquadFilter(), e = env(a, Math.min(.02, p / 4), h, p); s.buffer = bruit; s.loop = true; k.type = type || 'bandpass'; k.frequency.value = f; k.Q.value = q || .8; s.connect(k); k.connect(e); vers(e, v === undefined ? .3 : v); s.start(a, (a * 7) % 2.5); s.stop(Math.min(D, a + p + .05)); }]); }
    // la fonte qui se pose : des partiels qui ne s'accordent pas, plus un coup sourd
    function fonte(a, h, f) { [1, 2.32, 4.25, 6.63].forEach(function (k, j) { note(f * k, a, .5 / (1 + j * .5), h / (1 + j * 1.1), 'sine', .001, .8); }); souffle(a, .05, h * .7, 2600, .7); note(120, a, .22, h * 1.3, 'sine', .002, .3, 52); }
    var LA = 110, st = function (n) { return LA * Math.pow(2, n / 12); };
    var MI = Q.S1 + Q.bandes * Q.DS / 2, S = Q.S2;   // le milieu et la fin des tiroirs
    // la nappe : elle est là dès la première image, monte avec la masse, s'ouvre à la levée
    [[0, 5.2, [-12, 0, 7, 12], 300, 900, .05], [4.6, 9.9, [-16, -4, 8, 12, 15], 500, 1700, .04], [9.4, 12.6, [-10, 2, 9, 14, 17], 700, 2600, .042], [12.3, 15.6, [-12, 0, 7, 12, 16, 19], 2600, 700, .05], [14.9, MI + .3, [-15, -3, 4, 9, 12], 500, 1300, .042], [MI - .1, S + .24, [-17, -5, 7, 11, 14, 19], 900, 2400, .04]].concat(
      Q.avance ? [[Q.TA - .5, Q.TA + 6.7, [-12, 0, 7, 12], 500, 1000, .04]] : [], Q.heures ? [[Q.TC - .1, Q.TC + 5.5, [-16, -4, 3, 8, 12], 600, 1900, .04]] : [], Q.med ? [[Q.TM - .1, Q.TM + 5.4, [-7, 5, 9, 12, 17], 900, 2200, .038]] : [],
      [[Q.TF - .2, Q.F2 + .1, [-5, 2, 7, 11, 14, 19], 700, 3000, .042], [Q.F2 - .1, D, [-12, 0, 7, 12, 16, 19, 24], 3200, 900, .05]]).forEach(function (s, k) { s[2].forEach(function (n, j) { [-6, 5].forEach(function (cents) { var o = O.createOscillator(), f = O.createBiquadFilter(), e = O.createGain(), h = s[5] / (1 + j * .22); o.type = 'sawtooth'; o.frequency.value = st(n); o.detune.value = cents; f.type = 'lowpass'; f.frequency.setValueAtTime(s[3], s[0]); f.frequency.linearRampToValueAtTime(s[4], s[1]); e.gain.setValueAtTime(0, s[0]); e.gain.linearRampToValueAtTime(h, s[0] + (k === 0 ? .15 : k === 3 || s[1] === D ? .1 : .7)); e.gain.setValueAtTime(h, Math.max(s[0] + .8, s[1] - .6)); e.gain.linearRampToValueAtTime(0, s[1]); o.connect(f); f.connect(e); vers(e, .4); o.start(s[0]); o.stop(s[1] + .02); }); }); });
    [0, 7, 12, 16].forEach(function (n, j) { note(st(n + 12), .02 + j * .05, 2.6, .10 / (1 + j * .3), 'triangle', .006, .8); });
    // la première machine : la pile monte, claque, remonte
    souffle(.12, .7, .05, 700, .6); fonte(1.25, .22, 205); souffle(1.5, .9, .05, 800, .6);
    // un battement, de plus en plus serré
    for (t = 2.3, i = 0; t < Q.T2 - .1; t += .5, i++) { note(105, t, .34, .26 + .012 * i, 'sine', .003, .15, 44); if (i > 3) souffle(t + .25, .05, .03, 6500, .8, 'highpass', .15); if (i > 7) note(90, t + .25, .2, .13, 'sine', .003, .1, 46); }
    // chaque paquet de plaques qui se pose tinte ; plus la masse est haute, plus c'est aigu
    var der = 0, pas = K.n / 130, AR = [0, 3, 7, 10, 12, 15, 19, 22, 24], S0; for (t = Q.T1; t < Q.T2 + .1; t += .005) { var q = Math.floor(K.compte(t) / pas); if (q > der) { der = q; var y = q / 130; note(st(AR[(q * 5) % 5 + Math.floor(y * 4)] + 24), t, .28, .036, 'triangle', .001, .7); souffle(t, .025, .035, 3200 + 1800 * y, 1.4); if (q % 9 === 0) fonte(t, .05, 260 + 160 * y); } }
    // l'air que la nuée déplace
    [[2.6, 3.4, 500], [5.2, 3.6, 900]].forEach(function (s) { souffle(s[0], s[1], .05, s[2], .4, 'bandpass', .5); });
    fonte(Q.T2, .16, 150);
    // la grande levée : le câble se tend, un grondement monte, tout reste en l'air, puis tout se pose
    note(46, Q.L1, 2.8, .30, 'sawtooth', .9, .3, 74); souffle(Q.L1, 2.5, .10, 240, .7, 'lowpass', .5); for (i = 0; i < 6; i++) note(st([2, 5, 9, 14, 17, 21][i] + 12), Q.L1 + .25 + i * .19, 1.6, .055, 'triangle', .006, .9);
    fonte(Q.P2, .28, 98); fonte(Q.P2 + .09, .10, 170); note(70, Q.P2, 1.5, .5, 'sine', .002, .4, 32); souffle(Q.P2, 1.1, .16, 500, .4, 'lowpass', .8); [0, 7, 12, 16, 19, 24].forEach(function (n, j) { note(st(n + 12), Q.P2 + .06 + j * .045, 2.4, .10 / (1 + j * .2), 'triangle', .006, 1); });
    // la suite : le battement reprend, puis chaque scène a son bruit
    for (t = S0 = 15.1, i = 0; t < Q.F1 - 1; t += .5, i++) { var fort = Q.avance && t > Q.TA - .1 && t < Q.TA + 6.3 ? .16 : .24; note(105, t, .3, fort, 'sine', .003, .15, 44); if (i > 7) souffle(t + .25, .045, .022, 6500, .8, 'highpass', .15); }
    for (i = 0; i < Q.bandes; i++) { t = Q.S1 + i * Q.DS; souffle(t - .1, .4, .09, 380 + 60 * i, .7, 'bandpass', .4); fonte(t + .12, .09, 130 + 16 * i); note(st([0, 3, 7, 10, 12, 15, 19, 24][i] + 12), t + .08, 1.1, .075, 'triangle', .004, .8); }
    souffle(S - .16, 1.9, .06, 420, .5, 'bandpass', .5);
    if (Q.avance) { souffle(Q.G1 - .2, .15, .06, 2400, 2); for (i = 1; i <= Q.crans; i++) { t = Q.G1 + (Q.G2 - Q.G1) * i / Q.crans; note(620 + 60 * i, t, .1, .1, 'square', .001, .4); souffle(t, .03, .10, 3400, 1.5); } fonte(Q.G2 + .12, .15, 170); souffle(Q.G2 + .4, 1.3, .06, 700, .6); fonte(Q.G2 + 3.2, .16, 150); note(st(19), Q.G2 + .3, 1.8, .08, 'triangle', .006, .9); }
    // le cardio, avec le bruit de ce qui se voit : la bande et les pas du tapis, l'air de la roue du vélo, la seconde du chrono. Partout, un tintement par heure
    if (Q.cardio === 'tapis') { souffle(Q.TC - .3, 6, .05, 210, .5, 'lowpass', .2); for (t = Q.TC + .3, i = 0; t < Q.TC + 5; t += .36, i++) { note(i % 2 ? 92 : 84, t, .12, .13, 'sine', .002, .1, 50); souffle(t, .06, .05, 480, .8, 'bandpass', .15); } }
    if (Q.cardio === 'neutre') for (t = Q.TC + .3, i = 0; t < Q.TC + 5; t += .25, i++) { note(i % 2 ? 1480 : 1760, t, .04, .03, 'square', .001, .3); souffle(t, .02, .03, 4200, 1.6); }
    if (Q.cardio === 'velo') { souffle(Q.TC - .3, 6, .09, 520, .5, 'bandpass', .3); for (t = Q.TC + .3; t < Q.TC + 5.5; t += .19) souffle(t, .13, .045, 900, .8, 'bandpass', .2); }
    for (i = 0; i < Q.heures; i += Math.ceil(Q.heures / 45)) { var u = (i + .5) / Q.heures, z0 = .5 - Math.sin(Math.asin(1 - 2 * u) / 3); note(st(24 + [0, 3, 7, 10][i % 4] + 12 * Math.floor(3 * u) / 3), Q.C1 + (Q.C2 - Q.C1) * z0, .16, .035, 'triangle', .001, .6); }
    // les médailles : une cloche chacune, puis l'envol et le couronnement
    for (i = 0; i < Q.med; i++) { t = Q.O1 + (Q.O2 - Q.O1) * i / Math.max(1, Q.med - 1); note(st([0, 4, 7, 12, 16][i % 5] + 24 + 5 * Math.floor(2 * i / Q.med)), t, .6, .05, 'sine', .001, .9); note(st([0, 4, 7, 12, 16][i % 5] + 43), t, .3, .012, 'sine', .001, .9); if (i % 2 === 0) note(st(36 + [0, 4, 7][i / 2 % 3]), Q.E1 + .9 * i / Q.med + 1.35, .25, .022, 'triangle', .001, .8); }
    if (Q.med) souffle(Q.E1, 2, .11, 700, .5, 'bandpass', .6); note(90, Q.E1, 2.2, .10, 'sawtooth', .6, .4, 220);
    // la dernière levée : l'année s'allume, le câble tire, et tout reste en l'air
    for (i = 0; i < 4; i++) note(st([7, 11, 14, 19][i] + 12), Q.TF + 1.9 + i * .35, 1.6, .08, 'triangle', .005, .9); note(46, Q.F1, 2.6, .28, 'sawtooth', .9, .3, 82); souffle(Q.F1, 2.5, .11, 260, .7, 'lowpass', .5);
    note(70, Q.F2, 1.8, .45, 'sine', .002, .4, 34); souffle(Q.F2, 1.4, .12, 600, .4, 'lowpass', .8); [0, 7, 12, 16, 19, 24, 28].forEach(function (n, j) { note(st(n + 12), Q.F2 + .05 + j * .06, 2.9, .09 / (1 + j * .2), 'triangle', .006, 1); });
    FILE.sort(function (x, y) { return x[0] - y[0]; }); if (O.suspend) { poser(2.1); for (var z = 2; z < D - .2; z += 2) tranche(z); } else poser(D);
    function tranche(z) { O.suspend(z).then(function () { poser(z + 2.1); O.resume(); }); }
    piste = O.startRendering(); return piste;
  }
  return { fabriquer: fabriquer };
})();

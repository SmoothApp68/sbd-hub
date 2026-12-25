// LA BANDE SON DE L'ESCALE : fabriquée par le téléphone à partir des temps de la scène (aucun fichier). Le vent, une note plus haute à chaque sortie, l'accord qui s'ouvre à
// l'arrivée. La même part dans la vidéo.
var SonEscale = (function () {
  var E = Escale, HZ = 24000, piste = null;
  function fabriquer() {
    if (piste) return piste;
    var D = E.DUREE + .6, O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(D * HZ), HZ), sortie = O.createDynamicsCompressor(), G = O.createGain(), g = 7, i, t; sortie.threshold.value = -15; sortie.ratio.value = 4; G.gain.value = .9; sortie.connect(G); G.connect(O.destination);
    function h() { g = g * 16807 % 2147483647; return g / 2147483647; }
    var bruit = O.createBuffer(1, HZ * 3, HZ), b = bruit.getChannelData(0); for (i = 0; i < b.length; i++) b[i] = h() * 2 - 1;
    var rv = O.createBuffer(2, HZ * 2.4, HZ); for (var c = 0; c < 2; c++) { var r = rv.getChannelData(c); for (i = 0; i < r.length; i++) r[i] = (h() * 2 - 1) * Math.pow(1 - i / r.length, 2.6); }
    var loin = O.createConvolver(), gl = O.createGain(); loin.buffer = rv; gl.gain.value = .4; loin.connect(gl); gl.connect(sortie);
    function vers(n, v) { n.connect(sortie); var s = O.createGain(); s.gain.value = v; n.connect(s); s.connect(loin); }
    function env(a, d, v, p) { var e = O.createGain(); e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(v, a + d); e.gain.exponentialRampToValueAtTime(.0001, a + p); return e; }
    // chaque son ne se pose qu'à l'approche de son heure, par tranches de deux secondes
    var FILE = []; function poser(b) { while (FILE.length && FILE[0][0] < b) FILE.shift()[1](); }
    function note(n, a, p, v, type, d) { FILE.push([a, function () { var o = O.createOscillator(), e = env(a, d || .006, v, p); o.type = type; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); o.connect(e); vers(e, .8); o.start(a); o.stop(a + p + .05); }]); }
    function souffle(a, p, v, f, type, d) { FILE.push([a, function () { var s = O.createBufferSource(), k = O.createBiquadFilter(), e = env(a, d || .01, v, p); s.buffer = bruit; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = .7; s.connect(k); k.connect(e); vers(e, .3); s.start(a, a * 7 % 2.5); s.stop(a + p + .05); }]); }
    function sourd(a, v, f) { FILE.push([a, function () { var o = O.createOscillator(), e = env(a, .003, v, .4); o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * .4, a + .2); o.connect(e); vers(e, .3); o.start(a); o.stop(a + .5); }]); }
    function nappe(a, z, notes, v, f0, f1) { FILE.push([a, function () { notes.forEach(function (n, j) { [-5, 5].forEach(function (x) { var o = O.createOscillator(), f = O.createBiquadFilter(), e = O.createGain(); o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); o.detune.value = x; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, a); f.frequency.linearRampToValueAtTime(f1, z); e.gain.setValueAtTime(.0001, a); e.gain.linearRampToValueAtTime(v / (1 + j * .15), a + .7); e.gain.setValueAtTime(v / (1 + j * .15), Math.max(a + .7, z - .8)); e.gain.linearRampToValueAtTime(.0001, z); o.connect(f); f.connect(e); vers(e, .5); o.start(a); o.stop(z); }); }); }]); }
    for (t = 0; t < D - 2; t += 1.5) souffle(t, 3, .06 * (.7 + .6 * h()), 300 + 400 * h(), 'bandpass', 1.3);
    nappe(0, E.ARRIVE + .3, [38, 50, 57, 62], .042, 400, 1900); nappe(E.ARRIVE - .1, D, [38, 50, 57, 62, 66, 69], .055, 2600, 1500);
    // une sortie, une note plus haute que la précédente ; trop serrées, elles n'en font qu'une
    var gamme = [62, 64, 66, 69, 71], dernier = -1, l = E.coups(); l.forEach(function (x, k) { if (x - dernier < .07 && k < l.length - 1) return; dernier = x; var m = Math.round(k / Math.max(1, l.length - 1) * 14), n = gamme[m % 5] + 12 * Math.floor(m / 5); note(n, x, 1.5, .09, 'triangle'); note(n + 12, x, .7, .03, 'sine'); souffle(x, .12, .06, 3200, 'bandpass'); });
    sourd(E.ARRIVE, .25, 90); souffle(E.ARRIVE - .8, 3, .07, 1600, 'lowpass', 1); [74, 78, 81, 86, 90].forEach(function (n, k) { note(n, E.ARRIVE + .11 * k, 2.4, .07, 'triangle'); });
    FILE.sort(function (x, y) { return x[0] - y[0]; }); if (O.suspend) { poser(2.1); for (var z = 2; z < D - .2; z += 2) tranche(z); } else poser(D);
    function tranche(z) { O.suspend(z).then(function () { poser(z + 2.1); O.resume(); }); }
    piste = O.startRendering(); return piste;
  }
  return { fabriquer: fabriquer };
})();

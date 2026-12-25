// LA BANDE SON DU WINTER ARC : fabriquée par le téléphone à partir des temps du film (aucun fichier, aucune musique d'un autre). Le vent, la fonte brûlante, chaque rep, le givre qui
// saute, puis l'accord qui s'ouvre à l'aube. La même part dans la vidéo.
var Son = (function () {
  var F = Film, piste = null, HZ = 24000;   // la moitié de la finesse d'un disque, et bien assez pour ces sons
  function fabriquer() {
    if (piste) return piste;
    var D = F.DUREE, O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(D * HZ), HZ), sortie = O.createDynamicsCompressor(), G = O.createGain(), i, t, g = 5; sortie.threshold.value = -14; sortie.ratio.value = 5;
    G.gain.setValueAtTime(.92, 0); G.gain.setValueAtTime(.92, D - .9); G.gain.linearRampToValueAtTime(0, D); sortie.connect(G); G.connect(O.destination);
    function h() { g = (g * 16807) % 2147483647; return g / 2147483647; }
    var bruit = O.createBuffer(1, HZ * 3, HZ), b = bruit.getChannelData(0); for (i = 0; i < b.length; i++) b[i] = h() * 2 - 1;
    // dehors, la nuit : un écho long et doux
    var rv = O.createBuffer(2, HZ * 2.6, HZ); for (var c = 0; c < 2; c++) { var r = rv.getChannelData(c); for (i = 0; i < r.length; i++) r[i] = (h() * 2 - 1) * Math.pow(1 - i / r.length, 3); }
    var loin = O.createConvolver(), gl = O.createGain(); loin.buffer = rv; gl.gain.value = .38; loin.connect(gl); gl.connect(sortie);
    function vers(n, v) { n.connect(sortie); if (v) { var s = O.createGain(); s.gain.value = v; n.connect(s); s.connect(loin); } }
    // les sons ne se posent qu'à l'approche de leur heure, par tranches de deux secondes
    var FILE = []; function poser(x) { while (FILE.length && FILE[0][0] < x) FILE.shift()[1](); }
    function env(a, d, v, p) { var e = O.createGain(); e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(v, a + d); e.gain.exponentialRampToValueAtTime(.0001, a + p); return e; }
    function note(f, a, p, v, type, d, rev, f2) { a = Math.max(0, a); if (a < D - .1) FILE.push([a, function () { var o = O.createOscillator(), e = env(a, d || .02, v, p); o.type = type || 'sine'; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + p * .4); o.connect(e); vers(e, rev === undefined ? .6 : rev); o.start(a); o.stop(Math.min(D, a + p + .05)); }]); }
    function souffle(a, p, v, f, q, type, rev, montee) { a = Math.max(0, a); if (a < D - .1) FILE.push([a, function () { var s = O.createBufferSource(), k = O.createBiquadFilter(), e = env(a, montee || Math.min(.02, p / 4), v, p); s.buffer = bruit; s.loop = true; k.type = type || 'bandpass'; k.frequency.value = f; k.Q.value = q || .8; s.connect(k); k.connect(e); vers(e, rev === undefined ? .3 : rev); s.start(a, (a * 7) % 2.5); s.stop(Math.min(D, a + p + .05)); }]); }
    function metal(a, v, f, p) { [1, 1.51, 2.32, 2.98, 4.17].forEach(function (k, j) { note(f * k, a, (p || .8) / (1 + j * .5), v / (1 + j * .6), 'sine', .001, .8); }); }
    function sourd(a, v, f, f2, p) { note(f, a, p || .5, v, 'sine', .002, .3, f2); }
    function glace(a, n, duree, v) { for (var k = 0; k < n; k++) note(1800 + 5200 * h(), a + Math.pow(h(), 1.7) * duree, .1 + .1 * h(), v * (.3 + .7 * h()), 'sine', .001, .8); }
    var note12 = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
    function nappe(a, z, notes, v, clair) { if (z - a < .5) return; FILE.push([Math.max(0, a), function () { notes.forEach(function (n, j) { [-6, 5].forEach(function (cents) { var o = O.createOscillator(), f = O.createBiquadFilter(), e = O.createGain(), x = v / (1 + j * .15), a0 = Math.max(0, a), z1 = Math.min(D, z); o.type = 'sawtooth'; o.frequency.value = note12(n); o.detune.value = cents; f.type = 'lowpass'; f.frequency.setValueAtTime(clair * .5, a0); f.frequency.linearRampToValueAtTime(clair, z1); e.gain.setValueAtTime(0, a0); e.gain.linearRampToValueAtTime(x, a0 + Math.min(.9, (z1 - a0) * .3)); e.gain.setValueAtTime(x, z1 - Math.min(.8, (z1 - a0) * .3)); e.gain.linearRampToValueAtTime(0, z1); o.connect(f); f.connect(e); vers(e, .5); o.start(a0); o.stop(z1); }); }); }]); }

    // le vent, d'un bout à l'autre, plus doux à l'aube
    for (t = 0; t < D - 1; t += 1.7) souffle(t, 3.4, (t > F.AUBE ? .035 : .07) * (.7 + .6 * h()), 260 + 320 * h(), .5, 'bandpass', .2, 1.5);
    // la nuit en ré mineur, un accord par mouvement ; à l'aube, ré majeur
    nappe(0, F.M[0].de + .3, [38, 50, 57, 62], .045, 700);
    F.M.forEach(function (m, k) {
      var tenue = [[38, 50, 57, 65], [36, 48, 55, 64], [34, 46, 58, 65], [31, 43, 55, 62]][k % 4]; nappe(m.de, m.saute + .1, tenue, .045, 1100); nappe(m.saute, m.a + .4, [34, 46, 58, 62, 65], .05, 2200);
      // un pouls, de plus en plus fort jusqu'au moment où tout saute
      var i2 = 0; for (t = m.de + .4; t < m.saute - .1; t += .5, i2++) sourd(t, (i2 % 2 ? .13 : .24) * (.55 + .45 * (t - m.de) / (m.saute - m.de)), 95, 46, .3);
      m.coups.forEach(function (x, j) { souffle(x - .95, 1.05, .16, 700, .5, 'bandpass', .3, .85); sourd(x, .5, 150, 52, .5); metal(x, .10, 410 + 90 * j, 1.2); souffle(x, .1, .2, 3000, .6); });
      if (m.coups.length) { souffle(m.coups[0], 3.6, .05, 5200, .7, 'highpass', .2); souffle(m.leve - .1, 1.1, .16, 420, .5, 'bandpass', .3, .5); }
      m.heures.forEach(function (x, j) { if (j === m.heures.length - 1) return; sourd(x, .30, 120, 58, .4); metal(x, .035, 470, .35); glace(x, 4, .25, .022); });
      if (!m.coups.length) souffle(m.saute - 1.3, 1.35, .22, 230, .7, 'lowpass', .3, 1.25);
      sourd(m.saute, .62, 140, 36, 1.5); souffle(m.saute, 1.1, .22, 3600, .4, 'bandpass', .6); metal(m.saute, .07, 392, 1.5); glace(m.saute, 60, 1.8, .035);
      if (m.tombe) { sourd(m.choc, .75, 120, 33, 1.7); souffle(m.choc, .9, .3, 420, .5, 'lowpass', .5); metal(m.choc, .11, 235, 1.6); glace(m.choc + .05, 20, 1, .025); }
    });
    nappe(F.AUBE + .2, F.AUBE + 3.6, [31, 43, 55, 62, 67], .045, 1500); nappe(F.AUBE + 3, D, [38, 50, 57, 62, 66, 69], .055, 2600);
    // les notes claires : au départ, puis quand le soleil passe l'horizon
    [[.2, 74], [.6, 69], [1, 77], [1.8, 74], [2.7, 81]].concat([[2.9, 74], [3.2, 78], [3.5, 81], [3.9, 86], [4.6, 81], [5.2, 90], [6, 86]].map(function (x) { return [F.AUBE + x[0], x[1]]; })).forEach(function (x) { note(note12(x[1]), x[0], 2.4, .075, 'triangle', .005, 1); });
    FILE.sort(function (x, y) { return x[0] - y[0]; }); if (O.suspend) { poser(2.1); for (var z = 2; z < D - .2; z += 2) tranche(z); } else poser(D);
    function tranche(z) { O.suspend(z).then(function () { poser(z + 2.1); O.resume(); }); }
    piste = O.startRendering(); return piste;
  }
  return { fabriquer: fabriquer };
})();

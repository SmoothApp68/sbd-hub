// LA BANDE SON : fabriquée par le téléphone à partir des temps du film (aucun fichier, aucune musique d'un autre). La même part dans la vidéo.
var Son = (function () {
  var piste = null, HZ = 24000;   // la moitié de la finesse d'un disque, et bien assez pour ces sons : deux fois moins de calcul
  function fabriquer() {
    if (piste) return piste;
    var D = Film.DUREE, O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(D * HZ), HZ), sortie = O.createDynamicsCompressor(); sortie.threshold.value = -14; sortie.ratio.value = 4;
    var G = O.createGain(); G.gain.value = .85; sortie.connect(G); G.connect(O.destination);
    var bruit = O.createBuffer(1, HZ * 2, HZ), b = bruit.getChannelData(0), g = 9; for (var i = 0; i < b.length; i++) { g = (g * 16807) % 2147483647; b[i] = g / 1073741823 - 1; }
    // une salle : l'écho d'un grand hangar
    var rv = O.createBuffer(2, HZ * 2.6, HZ); for (var c = 0; c < 2; c++) { var r = rv.getChannelData(c); for (i = 0; i < r.length; i++) { g = (g * 16807) % 2147483647; r[i] = (g / 1073741823 - 1) * Math.pow(1 - i / r.length, 2.8); } }
    var salle = O.createConvolver(); salle.buffer = rv; var gs = O.createGain(); gs.gain.value = .32; salle.connect(gs); gs.connect(sortie);
    // le fond (la nappe, le pouls, les passages) se tait pendant la respiration qui précède un gros choc
    var fond = O.createGain(), fondSalle = O.createGain(), auFond = true; fond.connect(sortie); fondSalle.connect(salle);
    Film.CHOCS.forEach(function (C) { if (!C[3]) return; [fond, fondSalle].forEach(function (n) { var a = Math.max(0, C[0] - C[3]); n.gain.setValueAtTime(1, a); n.gain.linearRampToValueAtTime(.07, a + C[3] * .5); n.gain.setValueAtTime(.07, C[0]); n.gain.linearRampToValueAtTime(1, C[0] + .5); }); });
    function vers(n, v) { n.connect(auFond ? fond : sortie); if (v) { var s = O.createGain(); s.gain.value = v; n.connect(s); s.connect(auFond ? fondSalle : salle); } }
    function env(a, d, h, p) { var e = O.createGain(); e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(h, a + d); e.gain.exponentialRampToValueAtTime(.0001, a + p); return e; }
    // les notes ne se posent qu'à l'approche de leur heure (par tranches de deux secondes) : posées toutes d'avance, elles se calculent pendant tout le morceau, même muettes
    var FILE = []; function poser(b) { while (FILE.length && FILE[0][0] < b) FILE.shift()[1](); }
    function note(f, a, p, h, type, d, v) { if (a >= D - .1) return; var bus = auFond, L = [], q = {}; ['setValueAtTime', 'exponentialRampToValueAtTime', 'linearRampToValueAtTime'].forEach(function (m) { q[m] = function (x, y) { L.push([m, x, y]); }; }); FILE.push([a, function () { var av = auFond; auFond = bus; var o = jouer(f, a, p, h, type, d, v); L.forEach(function (l) { o.frequency[l[0]](l[1], l[2]); }); auFond = av; }]); return { frequency: q }; }
    function jouer(f, a, p, h, type, d, v) { var o = O.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; var e = env(a, d || .02, h, p); o.connect(e); vers(e, v === undefined ? .6 : v); o.start(a); o.stop(Math.min(D, a + p + .05)); return o; }
    // la nappe : un accord par chapitre
    var ACC = [[0, 7, 14, 15], [-4, 3, 10, 15], [3, 10, 15, 19], [-2, 5, 14, 17], [-4, 3, 12, 15], [0, 7, 12, 15], [5, 12, 17, 21], [0, 7, 12, 19]], T = [0, 4.9, 9.3, 14.1, 21.8, 28.7, 36, 43.3, D];
    ACC.forEach(function (a, k) { a.forEach(function (n, j) { [-5, 6].forEach(function (cents) { var o = O.createOscillator(), f = O.createBiquadFilter(), e = O.createGain(), de = Math.max(0, T[k] - .5), fin = Math.min(D, T[k + 1] + .7); o.type = 'sawtooth'; o.frequency.value = 73.42 * Math.pow(2, n / 12); o.detune.value = cents;
      f.type = 'lowpass'; f.frequency.setValueAtTime(240, de); f.frequency.linearRampToValueAtTime(k === 0 || k === 7 ? 700 : 1300, (de + fin) / 2); f.frequency.linearRampToValueAtTime(260, fin); e.gain.setValueAtTime(0, de); e.gain.linearRampToValueAtTime(.032 / (1 + j * .25), de + (k ? 1.2 : .3)); e.gain.setValueAtTime(.032 / (1 + j * .25), Math.max(de + 1.2, fin - 1.2)); e.gain.linearRampToValueAtTime(0, fin); o.connect(f); f.connect(e); vers(e, .5); o.start(de); o.stop(fin); }); }); });
    // le pouls, qui porte le film du compteur à la dernière barre
    for (var t = 5.7; t < 42.6; t += .5) { var fort = Math.round((t - 5.7) / .5) % 4 === 3, o = note(fort ? 58 : 52, t, .28, fort ? .26 : .13, 'sine', .006, .1); o.frequency.setValueAtTime(fort ? 120 : 90, t); o.frequency.exponentialRampToValueAtTime(46, t + .09); }
    // un souffle à chaque passage de la nuée
    Film.PASSAGES.forEach(function (P) { var s = O.createBufferSource(), f = O.createBiquadFilter(), e = O.createGain(), m = (P[2] + P[3]) / 2; s.buffer = bruit; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(260, P[2]); f.frequency.exponentialRampToValueAtTime(2600, m); f.frequency.exponentialRampToValueAtTime(320, P[3] + .3); e.gain.setValueAtTime(.0001, P[2]); e.gain.exponentialRampToValueAtTime(.2, m); e.gain.exponentialRampToValueAtTime(.0001, P[3] + .3); s.connect(f); f.connect(e); vers(e, .5); s.start(P[2]); s.stop(Math.min(D, P[3] + .35)); });
    auFond = false;
    // la première image a sa note : la musique s'entend dès le départ
    [-12, 0, 7, 14, 19].forEach(function (n, j) { note(146.84 * Math.pow(2, n / 12), .02 + j * .05, 3.6, .15 / (1 + j * .3), 'triangle', .008, 1); });
    // la respiration : une inspiration qui monte et se coupe net, juste avant le choc
    Film.CHOCS.forEach(function (C) { if (!C[3]) return; var a = Math.max(0, C[0] - C[3] * .75), b = C[0] - .07, s = O.createBufferSource(), f = O.createBiquadFilter(), e = O.createGain(); s.buffer = bruit; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(420, a); f.frequency.exponentialRampToValueAtTime(1500, b);
      e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(.085, b - .05); e.gain.linearRampToValueAtTime(0, b); s.connect(f); f.connect(e); vers(e, .25); s.start(a); s.stop(b + .01); });
    // les chocs : le grave du sol, le métal du disque
    Film.CHOCS.forEach(function (C) { var a = C[0], h = Math.min(.95, .45 + C[1]), o = note(70, a, 1.1, h, 'sine', .004, .5); o.frequency.setValueAtTime(150, a); o.frequency.exponentialRampToValueAtTime(34, a + .35); [410, 663, 1130, 1717, 2340].forEach(function (f, k) { note(f, a, .9 - k * .12, .075 * h / (1 + k * .5), 'triangle', .002, .9); }); var s = O.createBufferSource(), e = env(a, .002, .35 * h, .16), f = O.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900; s.buffer = bruit; s.connect(f); f.connect(e); vers(e, .5); s.start(a); s.stop(a + .2); });
    // les compteurs, et les médailles qui tintent
    for (i = 0; i < 26; i++) { var u = i / 25, q = 5.95 + 1.45 * (u < .5 ? Math.sqrt(u / 2) : 1 - Math.sqrt((1 - u) / 2)); note(880 + u * 660, q, .07, .035, 'square', .002, .3); }
    var GAMME = [0, 3, 5, 7, 10]; (Film.K.frappes || []).forEach(function (h, k) { note(587.33 * Math.pow(2, (GAMME[k % 5] + 12 * Math.min(2, Math.floor(k / 10))) / 12), h, k ? .7 : 1.6, k ? .035 : .09, 'triangle', .003, 1); });
    // le collier qui claque, et la barre qui grince en quittant le rack
    (Film.K.clics || []).forEach(function (h) { [1900, 2780, 4100].forEach(function (f, k) { note(f, h, .12 - k * .03, .07, 'square', .001, .7); }); note(240, h, .1, .3, 'triangle', .001, .5); });
    if (Film.K.grince) [61, 92.5, 137].forEach(function (f, k) { var o = note(f, Film.K.grince, 1.5, .10 / (1 + k * .6), 'sawtooth', .25, .8); o.frequency.setValueAtTime(f, Film.K.grince); o.frequency.linearRampToValueAtTime(f * .84, Film.K.grince + 1.4); });
    var m = O.createBufferSource(), fm = O.createBiquadFilter(), em = O.createGain(); m.buffer = bruit; m.loop = true; fm.type = 'highpass'; fm.frequency.setValueAtTime(400, 42.9); fm.frequency.exponentialRampToValueAtTime(5000, 44.6); em.gain.setValueAtTime(.0001, 42.9); em.gain.exponentialRampToValueAtTime(.24, 44.55); em.gain.linearRampToValueAtTime(0, 44.66); m.connect(fm); fm.connect(em); vers(em, .5); m.start(42.9); m.stop(44.7);
    [0, 7, 12, 19, 24].forEach(function (n, k) { note(146.83 * Math.pow(2, n / 12), 45.7 + k * .05, 4.4, .09 / (1 + k * .3), 'triangle', .02, 1); });
    FILE.sort(function (x, y) { return x[0] - y[0]; }); if (O.suspend) { poser(2.1); for (var z = 2; z < D - .2; z += 2) tranche(z); } else poser(D);
    function tranche(z) { O.suspend(z).then(function () { poser(z + 2.1); O.resume(); }); }
    piste = O.startRendering(); return piste;
  }
  // les encodeurs des téléphones veulent la finesse d'un disque
  function pourLaVideo() { return fabriquer().then(function (p) { var O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(p.duration * 44100), 44100), s = O.createBufferSource(); s.buffer = p; s.connect(O.destination); s.start(); return O.startRendering(); }); }
  return { fabriquer: fabriquer, pourLaVideo: pourLaVideo };
})();

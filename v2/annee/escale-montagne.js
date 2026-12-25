// LA MONTAGNE (le cardio qui grimpe) : une montagne connue, vue en entier depuis la mer, et l'année qui la gravit sortie par sortie. L'image est calculée une fois pour tout le monde
// (sommet-<cle>.webp, v2-atelier/outils/sommets/) : une hauteur dans l'image est une altitude, 0 m en bas, le sommet toujours à la même place. Tout le reste se trace en direct, d'après
// `FAITS.escale` : le chemin (sommets.js), un camp par étape, ce qu'elle ajoute, le total. Chaque étape se trace, s'arrête, puis se lit ; jamais deux grands textes, jamais un chiffre pendant
// que ça bouge. Une image plate et des points : aucune carte graphique à partager. Même visage qu'escale.js ; tout est fonction du temps.
var Escale = (function () {
  var S = FAITS.escale, HAUT = S.sommet.h || S.total, ROUTE = SOMMETS[S.sommet.cle], ALLUME = 2.2, K = {}, W = 2, H = 2, C, g, fond, etoiles = [], points = [], halo, grain, froid, tente, regard = { x: 0, y: 0 };
  // la place du 0 et du sommet dans l'image, en parts d'une page de 1080 × 1920 ; l'image a la même largeur et monte plus haut
  var MER = .075, CIME = .615;
  var part = function (t, a, b) { t = (t - a) / (b - a); return t < 0 ? 0 : t > 1 ? 1 : t; }, doux = function (x) { return x * x * (3 - 2 * x); }, marche = function (a, b, x) { return doux(part(x, a, b)); };
  var gr = 11; function h() { return (gr = gr * 16807 % 2147483647) / 2147483647; }

  // ── les étapes ── les trois premières et la plus grande ont le temps d'être lues ; les autres suivent, plus vite. `f` : la hauteur, en montagnes (1,2 = le sommet, puis on repart du pied)
  var TEMPS = 12, MONTRE = 3, grande = 0, E = [], ARRIVE, DUREE;
  S.etapes.forEach(function (e, i) { if (e.v > S.etapes[grande].v) grande = i; });
  (function () {
    var n = S.etapes.length, d = S.etapes.map(function (e, i) { return i < MONTRE || i === grande || i === n - 1 || n <= 6 ? [.8, .8] : [.4, .36]; }), somme = d.reduce(function (s, x) { return s + x[0] + x[1]; }, 0), k = Math.min(1, TEMPS / somme), t = ALLUME, v = 0;
    S.etapes.forEach(function (e, i) { var de = v; v += e.v; E.push({ dit: e.dit, de: de / HAUT, a: v / HAUT, part: t, camp: t + d[i][0] * k, fin: t + (d[i][0] + d[i][1]) * k }); t = E[i].fin; });
    ARRIVE = t + .5; DUREE = ARRIVE + 4.6;
  })();
  var TOURS = S.sommet.tours ? Math.floor(E[E.length - 1].a) : 0, FIN = E[E.length - 1].a;
  function tour(f) { return Math.min(TOURS, Math.floor(f + 1e-9)); }
  function avancee(t) { for (var i = E.length - 1; i >= 0; i--) if (t >= E[i].part) return E[i].de + (E[i].a - E[i].de) * marche(E[i].part, E[i].camp, t); return 0; }

  // ── le chemin ── en unités d'une page de 1080 de large ; au-dessus du sommet (un peu plus haut que lui), la ligne monte tout droit dans le ciel
  function xDe(f) { if (f >= 1) return ROUTE[ROUTE.length - 1] * 1.08; var x = f * (ROUTE.length - 1), i = Math.floor(x); return (ROUTE[i] + (ROUTE[i + 1] - ROUTE[i]) * (x - i)) * 1.08; }
  function yDe(f) { return -(MER + CIME * f) * 1920; }
  function semer() {
    var PAS = 11, f, r, x0, y0, reste, haut = Math.max(1, FIN - TOURS);
    for (r = 0; r <= TOURS; r++) for (f = 0, x0 = xDe(0), y0 = yDe(0), reste = 0; f < (r < TOURS ? 1 : haut); f += .0005) {
      var x = xDe(f), y = yDe(f); reste += Math.hypot(x - x0, y - y0); x0 = x; y0 = y; if (reste < PAS) continue;
      reste = 0; points.push({ f: r + f, tour: r, x: x + (h() - .5) * 2.4, y: y + (h() - .5) * 2.4, l: .55 + .45 * h() });
    }
  }
  function toileDe(l, ht, dessin) { var c = document.createElement('canvas'); c.width = l; c.height = ht; dessin(c.getContext('2d')); return c; }
  function rond(couleurs) { return toileDe(64, 64, function (x) { var q = x.createRadialGradient(32, 32, 0, 32, 32, 32); couleurs.forEach(function (c) { q.addColorStop(c[0], c[1]); }); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }); }
  function tentes() {
    return toileDe(176, 72, function (x) { [[42, .75], [130, .68], [84, 1]].forEach(function (d) {
      var k = d[1] * 5.6, a = d[0], tri = function (p, c) { x.fillStyle = c; x.beginPath(); p.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](a + q[0] * k, 66 + q[1] * k); }); x.fill(); };
      tri([[-9, 0], [-1, -10.5], [9, 0]], '#ffa83e'); tri([[-1, -10.5], [9, 0], [3.2, 0]], '#d6681a'); tri([[-4.4, 0], [-1.2, -7], [1.2, 0]], '#fff0c0'); }); });
  }

  // ── les notes ── une par camp, du côté où le chemin n'est pas ; celles qui se toucheraient ne restent pas affichées après leur tour
  var PETITE = 37, GRANDE = 62;
  // les grands textes de l'arrivée : le total ; sous lui, le reste, puis ce que fait la montagne
  var GRANDS = [{ dit: S.dit, y: 335, taille: 216, police: '800 $px "Barlow Condensed"', quand: ARRIVE }, { dit: S.suite, y: 404, taille: 46, police: '500 $px Barlow', quand: ARRIVE + .9 }, { dit: S.sommet.dit, y: S.suite ? 474 : 414, taille: 50, police: '600 $px Barlow', quand: ARRIVE + 1.8, couleur: '#ffe3b0' }];
  function ranger() {
    // la place des grands textes de l'arrivée, dans la page la plus courte (1920), et 30 de plus : la caméra respire encore un peu
    var prises = []; GRANDS.forEach(function (x) { if (!x.dit) return; g.font = x.police.replace('$', x.taille); var l = Math.min(950, g.measureText(x.dit).width) / 2; prises.push([540 - l, x.y - x.taille - 1920, 540 + l, x.y + x.taille * .3 + 30 - 1920, TOURS]); });
    g.font = '600 ' + PETITE + 'px Barlow';
    E.forEach(function (e) {
      e.t = tour(e.a - 1e-6); var f = e.a - e.t, l = g.measureText(e.dit).width; e.x = xDe(f); e.y = yDe(f); var v = xDe(Math.max(0, f - .01)) < e.x ? -1 : 1;
      [v, -v].some(function (s) {
        var x = e.x + s * 34, b = [s > 0 ? x : x - l, e.y - 30, s > 0 ? x + l : x, e.y + 14, e.t]; e.s = e.s || s;
        if (b[0] < 30 || b[2] > 1050) return false;
        if (prises.some(function (q) { return q[4] === b[4] && b[0] < q[2] + 12 && b[2] > q[0] - 12 && b[1] < q[3] && b[3] > q[1]; })) return false;
        if (E.some(function (o) { return o !== e && tour(o.a - 1e-6) === e.t && xDe(o.a - e.t) > b[0] - 26 && xDe(o.a - e.t) < b[2] + 26 && Math.abs(yDe(o.a - e.t) - e.y) < 26; })) return false;
        e.s = s; e.reste = true; prises.push(b); return true;
      });
      if (e.x + e.s * 34 + e.s * l * GRANDE / PETITE > 1050 || e.x + e.s * 34 + e.s * l * GRANDE / PETITE < 30) e.s = -e.s, e.reste = false;
    });
  }
  function mot(texte, x, y, taille, police, alpha, ou, couleur) {
    if (!texte || alpha < .004) return; g.globalAlpha = alpha; g.textAlign = ou || 'center'; g.font = police.replace('$', taille); if (!ou) { var l = g.measureText(texte).width; if (l > 950) g.font = police.replace('$', taille * 950 / l); }
    g.fillStyle = couleur || '#fff'; g.shadowColor = 'rgba(4,8,20,.75)'; g.shadowBlur = Math.max(couleur ? 20 : 9, taille * .12) * W / 1080; g.fillText(texte, x, y); g.shadowBlur = 0;
  }

  // ── l'image ──
  function charger(src) { return new Promise(function (ok, non) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { non(new Error(src)); }; i.src = src; }); }
  function creer(canvas, dire, R) {
    C = canvas; g = C.getContext('2d', { alpha: false }); K.R = R; semer(); for (var i = 0; i < 110; i++) etoiles.push([h() * 1080, h(), .8 + 1.5 * h() * h(), h() * 6.3]);
    halo = rond([[0, 'rgba(255,214,150,1)'], [.16, 'rgba(255,150,60,.55)'], [1, 'rgba(255,100,20,0)']]); grain = rond([[0, '#fff0d4'], [.6, '#ffe2b4'], [1, 'rgba(255,190,110,0)']]); froid = rond([[0, '#d5deff'], [.6, '#b8c8ff'], [1, 'rgba(150,175,255,0)']]); tente = tentes();
    return Promise.all([charger('/annee/sommet-' + S.sommet.cle + '.webp'), document.fonts.load('500 40px Barlow'), document.fonts.load('600 40px Barlow'), document.fonts.load('800 40px "Barlow Condensed"')]).then(function (l) { fond = l[0]; ranger(); if (dire) dire(1); });
  }
  function taille(w, h2) { w = Math.round(w / 2) * 2; h2 = Math.round(h2 / 2) * 2; W = w; H = h2; if (C.width !== w || C.height !== h2) { C.width = w; C.height = h2; } }
  function dessiner(t) {
    t = Math.max(0, Math.min(DUREE, t)); var u = W / 1080, page = H / u, p = avancee(t), ici = tour(p), nuit = 1 - marche(ALLUME, ARRIVE + .4, t), z = 1 + .05 * (1 - doux(t / DUREE)), i;
    // la montagne : de la nuit à l'aube ; la caméra ne fait que respirer
    g.setTransform(u * z, 0, 0, u * z, W / 2 - 540 * u * z, H); g.globalAlpha = 1; var ht = fond.height * 1080 / fond.width; g.drawImage(fond, 0, -ht, 1080, ht); if (page > ht) g.drawImage(fond, 0, 0, fond.width, 1, 0, -page - 1, 1080, page - ht + 2);
    if (nuit > .003) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(' + [58, 74, 132].map(function (c) { return Math.round(255 + (c - 255) * nuit); }) + ')'; g.fillRect(-60, -page - 60, 1200, page + 120); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#dfe8ff'; var bas = -yDe(1.09); etoiles.forEach(function (e) { g.globalAlpha = Math.pow(nuit, 1.5) * (.5 + .3 * Math.sin(t * 1.7 + e[3])); g.fillRect(e[0], -bas - e[1] * (page - bas), e[2], e[2]); }); }
    // le chemin : chaude, la part gravie ; bleue, à la fin, ce qui mène au sommet
    g.globalCompositeOperation = 'lighter'; var suite = .8 * marche(ARRIVE + 1.6, ARRIVE + 2.4, t);
    points.forEach(function (q) {
      var vif = q.f <= p, a = vif ? q.tour < ici ? .22 : 1 : suite && q.f > p && q.tour === ici && !TOURS && S.sommet.h ? suite * .6 : 0; if (!a) return;
      if (vif) { var neuf = Math.exp(-(p - q.f) * 60) * (t < ARRIVE ? 1 : 0), r = 10 + 7 * neuf; g.globalAlpha = a * (.45 + .4 * neuf) * q.l; g.drawImage(halo, q.x - r, q.y - r, 2 * r, 2 * r); }
      g.globalAlpha = a * q.l; g.drawImage(vif ? grain : froid, q.x - 2.4, q.y - 2.4, 4.8, 4.8);
    });
    E.forEach(function (e) { var k = part(t, e.camp - .02, e.camp + .3); if (!k || e.t < ici) return; var r = 46 + 60 * Math.pow(1 - part(t, e.camp, e.camp + .7), 2); g.globalAlpha = .85 * k; g.drawImage(halo, e.x - r, e.y - 6 - r, 2 * r, 2 * r); });
    if (t > ALLUME && p < FIN - 1e-6) { var f = p - ici; g.globalAlpha = .9; g.drawImage(halo, xDe(f) - 34, yDe(f) - 34, 68, 68); }
    g.globalCompositeOperation = 'source-over';
    // une tente par camp ; au-dessus du sommet il n'y a que le ciel, donc une lumière
    E.forEach(function (e) { var k = part(t, e.camp - .02, e.camp + .3); if (!k || e.t < ici || e.a - e.t > 1.005) return; k = 1 - Math.pow(1 - k, 3); g.globalAlpha = 1; g.drawImage(tente, e.x - 22 * k, e.y - 15 * k, 44 * k, 18 * k); });
    // ce que chaque étape ajoute : en grand pendant l'arrêt, puis en petit à sa place
    E.forEach(function (e, n) {
      if (e.t < ici) return; var der = n === E.length - 1, gros = part(t, e.camp - .05, e.camp + .12) * (1 - part(t, der ? ARRIVE - .5 : e.fin - .05, der ? ARRIVE - .2 : e.fin + .15)), x = e.x + e.s * 34, ou = e.s > 0 ? 'left' : 'right';
      mot(e.dit, x, e.y + 8, GRANDE, '600 $px Barlow', gros, ou); if (e.reste) { var voisin = E.some(function (o) { return o !== e && t > o.part && t < (o === E[E.length - 1] ? ARRIVE - .2 : o.fin) && o.t === e.t && Math.abs(o.y - e.y) < 60; }); mot(e.dit, x, e.y + 4, PETITE, '600 $px Barlow', part(t, e.fin, e.fin + .3) * (voisin ? .12 : .55 + .4 * marche(ARRIVE - .3, ARRIVE + .3, t)), ou); }
    });
    // les grands textes, un à la fois : combien de fois, puis ceux de l'arrivée
    g.setTransform(u, 0, 0, u, 0, 0); var haut = Math.min(120, (page - 1920) * .35), dit = function (texte, y, tl, police, de, a, c) { mot(texte, 540, y + haut, tl, police, marche(de, de + .6, t) * (1 - marche(a, a + .5, t)), '', c); };
    dit(S.debut, 330, 128, '800 $px "Barlow Condensed"', .45, ALLUME - .3); GRANDS.forEach(function (x) { dit(x.dit, x.y, x.taille, x.police, x.quand, 99, x.couleur); });
    g.globalAlpha = 1;
  }
  var MOMENTS = [1.4, E[Math.floor(E.length / 2)].camp + .15, ARRIVE + 3];
  return { DUREE: DUREE, ARRIVE: ARRIVE, ALLUME: ALLUME, HEURES: [[0, 0], [DUREE, DUREE]], CHAPITRES: [{ cle: 'escale', nom: S.nom, de: 0, a: DUREE, photo: DUREE - .6 }], CHOCS: [], ESSAI: MOMENTS, MOMENTS: MOMENTS, PHOTO: .7, PLATE: true,
    coups: function () { return E.map(function (e) { return e.camp; }); }, creer: creer, dessiner: dessiner, taille: taille, alleger: function () {}, regard: regard, K: K, L: function () { return [W, H]; } };
})();

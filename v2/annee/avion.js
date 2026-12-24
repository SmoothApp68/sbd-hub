// LE BOEING 747 EN DISQUES : un plan d'assemblage, à l'échelle 1 = rayon du fuselage, nez vers +z, ailes le long de x.
// Le fuselage est une pile enfilée face contre face ; ailes, empennage et dérive sont des écailles (chaque rang passe sous celui de devant) ; un réacteur est une petite pile.
ASSEMBLAGES.avion = (function () {
  var EP = .3, L = 19;   // épaisseur d'un disque de rayon 1 ; longueur du fuselage
  function pas(x, a, b) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  // le profil, u = distance depuis le nez : nez rond, bosse du pont supérieur, ventre plat, queue qui s'effile vers le haut
  function profil(u) {
    var nez = u < 2.4 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - (u + .16) / 2.56, 2))) : 1, b = pas(u, .9, 2.6) * (1 - pas(u, 5.8, 8)), q = Math.max(0, (u - 13) / (L - 13));
    var r = nez * (1 + .10 * b) * (1 - .74 * Math.pow(q, 1.25));
    return [r, .52 * b - .22 * (1 - nez) + .74 * Math.pow(q, 1.25) * .78];
  }
  function pile(ech) { var o = [], u = 0; while (o.length < 400) { var p = profil(u), r = p[0] * ech, s = profil(u + EP * r)[0] * ech; if (u + EP * r / 2 > L) break; o.push([0, p[1], L / 2 - u, r, 0, 0, 1, 'fuselage', u / L]); u += EP * (r + s) / 2 * 1.005; } return o; }
  // une voilure : des rangs parallèles au bord d'attaque. A : pied du bord d'attaque, d : sa direction, v : la normale, w : vers l'arrière, dans le plan
  function voilure(A, d, v, w, long, r0, r1, rangs, genre) {
    var o = [], ray = function (s) { return r0 + (r1 - r0) * Math.max(0, Math.min(1, s / long)); }, inc = .235, c = Math.sqrt(1 - inc * inc);
    for (var k = 0; k < rangs; k++) { var s = 0, r;
      // chaque rang part au ras du fuselage et s'arrête à la corde du saumon
      while (true) { r = ray(s); var a = r * (1 + 1.42 * k), x = d[0] * s + w[0] * a, y = d[1] * s + w[1] * a, z = d[2] * s + w[2] * a, portee = genre === 'derive' ? y : x;
        if (portee < r * 1.02) { s += .02; continue; } var fin = (genre === 'derive' ? d[1] : d[0]) * long; if (portee > fin || o.length > 200) break;
        o.push([A[0] + x, A[1] + y, A[2] + z, r, v[0] * c - w[0] * inc, v[1] * c - w[1] * inc, v[2] * c - w[2] * inc, genre, portee / fin]);
        s += r + ray(s + 2 * r) + .02; } }
    return o;
  }
  function miroir(l) { return l.concat(l.map(function (p) { var q = p.slice(); q[0] = -q[0]; q[4] = -q[4]; return q; })); }
  function norme(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  // le plan complet, en exactement D disques : [x, y, z, rayon, normale, pièce, avancée 0-1]
  function construire(D) {
    var T = L / 2, d = norme([1, .12, -.80]), h = norme([-.12, 1, 0]), w = croix(h, d), aile = voilure([1, -.5, T - 5.7], d, h, w, 12.4, 1.1, .46, 3, 'aile'), i;
    var reacteurs = []; [[3.9, 0], [7, 1]].forEach(function (e) { for (i = 0; i < 4; i++) reacteurs.push([e[0], -.72 + .12 * (e[0] - 1), T - 5.7 - .8 * (e[0] - 1) + 1.25 - i * .19, [.60, .62, .60, .54][i], 0, 0, 1, 'reacteur', i / 3]); });
    var dq = norme([1, .1, -.8]), hq = norme([-.1, 1, 0]), queue = voilure([.62, .6, T - 15.4], dq, hq, croix(hq, dq), 4, .62, .34, 2, 'queue');
    var dd = norme([0, 1, -.92]), derive = voilure([0, .95, T - 13.6], dd, [1, 0, 0], croix(dd, [1, 0, 0]), 4.9, .74, .46, 2, 'derive');
    var reste = miroir(aile).concat(miroir(reacteurs), derive, miroir(queue)), F = Math.max(20, D - reste.length), a = .4, b = 2.5, f;
    // l'épaisseur suit le rayon : on règle le rayon pour que la pile tombe juste
    for (i = 0; i < 30; i++) { var m = (a + b) / 2; f = pile(m); if (f.length > F) a = m; else b = m; }
    f = pile(b); var tout = f.concat(reste); while (tout.length < D) tout.push(f[tout.length % f.length]); tout.length = D; tout.rayon = b; tout.pieces = [f.length, reste.length]; return tout;
  }
  // la flotte, en quinconce jusqu'à l'horizon
  var RANGS = [1, 2, 1, 2, 3, 2, 3, 2, 3, 4, 3, 4, 3, 4, 5, 4, 5, 4, 5];
  function ranger(n) {
    var o = [], r = 0; while (o.length < n) { var l = RANGS[Math.min(r, RANGS.length - 1)], m = Math.min(l, n - o.length); for (var k = 0; k < m; k++) o.push([(k - (m - 1) / 2) * 12 + r * .9, r ? 1.3 * Math.sin(r * 2.3 + k * 1.7) - .6 : 0, -r * 8.6]); r++; }
    return o;
  }
  // [couleur, lueur] d'un disque du plan ; u : son hasard, de 0 à 1
  function peindre(p, u) {
    var F = Formes, G = p[7], x = p[8];
    if (G === 'fuselage') return [x > .125 && x < .15 ? F.NOIR : x > .69 && x < .72 ? F.OR : F.mel([.44, .44, .47], [.56, .55, .55], u), 0];
    if (G === 'derive') return [F.OR, .035]; if (G === 'reacteur') return x === 0 ? [F.OR, .04] : [[.10, .105, .12], 0];
    return [F.mel([.36, .37, .41], [.50, .50, .52], u), 0];
  }
  // l'avion n°n, rangé en P, à l'heure t : son inclinaison (écrite dans E) et sa place ; il avance, respire et s'incline à son rythme
  function bouger(P, n, t, E, serre) {
    var s = n * 1.7; E.set(.2 + .015 * Math.sin(t * .8 + s), .2 + .02 * Math.sin(t * .5 + s), .16 + .035 * Math.sin(t * .7 + s));
    return [P[0] + .12 * Math.sin(t * .45 + s), P[1] + .16 * Math.sin(t * .9 + s), P[2] * serre + .35 * (t - 12)];
  }
  return { echelle: .42, construire: construire, ranger: ranger, peindre: peindre, bouger: bouger,
    prises: [[9.7, 3, .5, 15, 0, 1.6, -1, 56], [10.9, -4.4, 1.7, 5, .4, .5, -6, 54], [11.6, -3, 2.9, 6.2, .5, .1, -6, 54], [12.8, -2, 7.8, 15.4, .2, 1, -5, 52], [14.1, -1.8, 10.4, 19.5, .9, 3, -5, 50]] };
})();

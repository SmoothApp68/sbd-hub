// LA RAME DE TGV EN DISQUES : un plan d'assemblage, à l'échelle 1 = un mètre, le rail à y = 0, le nez vers +z. Le long nez, puis la caisse à deux étages, tout en écailles.
ASSEMBLAGES.tgv = (function () {
  var L = 46, NEZ = 8.5, R = .52, BAS = -3.9;
  function pas(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  // la section : deux flancs droits, deux coins ronds, un toit ; ouverte dessous
  function forme(u, a) {
    var z = -u * L, v = Math.min(1, -z / NEZ), w = .62 + .88 * Math.pow(Math.sin(v * Math.PI / 2), .8), haut = 1.7 + 2.6 * pas(v * .95 + .02), bas = .55, r = w * .55;
    var f = haut - r - bas, c = Math.PI / 2 * r, l = 2 * f + 2 * c + 2 * (w - r), x = a * l, g = 1, p; if (x > l / 2) { x = l - x; g = -1; }
    if (x < f) p = [w, bas + x]; else if (x < f + c) p = [w - r + r * Math.cos((x - f) / r), haut - r + r * Math.sin((x - f) / r)]; else p = [w - r - (x - f - c), haut];
    return [g * p[0], p[1], z + L / 2];
  }
  function piece(u, a) {
    var z = u * L, b = Math.abs(a - .5);   // b : 0 au milieu du toit, 0,5 au bas du flanc
    if (z > 4.6 && z < 7.4 && b < .28) return 'vitre'; if (z > NEZ + 1 && b > .22 && b < .34) return 'vitre'; if (z > 1.4 && b > .33 && b < .43) return 'bande'; return b < .2 ? 'toit' : 'caisse';
  }
  function plan(rangs, tours) {
    var o = Formes.ecailles(forme, rangs, tours, piece, 1.18, -.30);
    [-1, 1].forEach(function (c) { for (var z = 6; z < L - 2; z += 9) [0, 2.4].forEach(function (d) { o.push([c * 1.2, .5, L / 2 - z - d, .5, c, 0, 0, 'roue', 0]); }); o.push([c * .62, 1.22, L / 2 - .1, .2, c * .3, .1, 1, 'phare', 0]); });
    return o;
  }
  // une rame commencée montre son nez : les disques se rangent de l'avant vers l'arrière
  function construire(D) {
    var tours = D < 300 ? 7 : 9, r = 8; while (plan(r + 1, tours).length <= D) r++; var o = plan(r, tours), n = D - o.length; for (var i = 0; i < n; i++) o.push([0, 4.45, L / 2 - 14 - 1.6 * i, .4, 0, 1, 0, 'toit', 0]);   // ce qui reste : les blocs du toit
    return o.sort(function (a, b) { return b[2] - a[2]; });
  }
  // une rame par voie : la deuxième à gauche, les autres en escalier vers la droite ; toutes les têtes se voient
  var VOIES = [-.4, -4], LOIN = [-14.4, -20.9]; for (var i = 0; i < 9; i++) { VOIES.push(3.2 + 3.6 * i); LOIN.push(-21.4 - 5.7 * Math.min(i, 3) - 2.6 * Math.max(0, i - 3)); }
  var RECUL = Math.max(0, Math.min(3, FAITS.objet.n - 7));   // à partir de huit rames, la caméra s'écarte pour les garder toutes
  function ranger(n) { var o = []; for (var i = 0; i < n; i++) o.push([VOIES[i % 11], BAS, LOIN[i % 11] - 34 * Math.floor(i / 11)]); return o; }
  function peindre(p, u) {
    var F = Formes, G = p[7]; if (G === 'bande') return [F.OR, .05]; if (G === 'vitre') return [[.012, .015, .022], 0]; if (G === 'phare') return [[1, .86, .6], 1.8]; if (G === 'roue') return [[.4, .4, .43], 0]; if (G === 'toit') return [[.30, .31, .35], 0];
    return [F.mel([.46, .47, .50], [.56, .56, .58], u), 0];
  }
  function bouger(P, n, t, E, serre) { E.set(.001 * Math.sin(t * 7 + n), 0, .004 * Math.sin(t * 4.3 + n * 2)); return [P[0], P[1] + .01 * Math.sin(t * 9 + n * 1.3), P[2] * serre + 1.4 * (t - 13.5)]; }
  return { echelle: R, construire: construire, ranger: ranger, peindre: peindre, bouger: bouger, voies: { x: VOIES, y: BAS, vitesse: 9, dore: [-18, -66], mat: .62 },
    ordre: function (n, k, p) { return n * 20 - p[2]; },   // le nez d'abord, puis la rame s'allonge
    brume: { n: 44, large: 60, haut: -4.6, epais: 2.6, taille: 7, vitesse: -.09, force: .85 },
    lumieres: [[10.8, .98, 1, .80, .66, 3.6, -8, 6.5, 5, 6, .5, .7, 0, .2, 12], [14.1, 1, 1, .80, .66, 3.6, -8, 6.5, 5, 6, .5, .7, 0, .2, 17]],
    creux: [0, -.08, -.12],
    prises: [[9.7, 3, .5, 15, 0, 1.6, -1, 56], [10.9, -4.6, -1.8, 9.5, .3, -1.6, -6, 54], [11.8, -5.6, 1.2, 12.6, .8, -1.8, -8, 52], [13.2, -7, 7.4 + RECUL * 1.2, 17.4 + RECUL * 2, 1.9 + RECUL * .7, -2.4 + RECUL * .9, -10, 50], [14.1, -7.4, 9.4 + RECUL * 1.2, 19.4 + RECUL * 2, 2.2 + RECUL * .7, -2 + RECUL * .9, -10, 50]] };
})();

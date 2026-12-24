// LA LOCOMOTIVE DIESEL EN DISQUES : un plan d'assemblage, à l'échelle 1 = un mètre, le rail à y = 0, l'avant vers +z.
// La caisse est couverte d'écailles (chaque disque passe sous celui de devant), les pare-brise sont deux grands disques noirs, et les roues sont de vrais disques debout.
ASSEMBLAGES.locomotive = (function () {
  var L = 9.1, X = 1.48;   // demi-longueur et demi-largeur de la caisse
  function norme(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  // m : pas des écailles le long de la caisse ; rangs : combien d'écailles sur la hauteur d'un flanc
  function plan(m, rangs) {
    var o = [], n = Math.max(6, Math.round(2 * L / m)), p = 2 * L / n, i, k, s, h = 2.34 / rangs, r = h * .66, a = Math.min(.6, .31 * r / p);   // a : l'inclinaison qui fait passer chaque écaille juste sous la suivante
    function mettre(x, y, z, r, v, genre, u) { v = norme(v); o.push([x, y, z, r, v[0], v[1], v[2], genre, u]); }
    [1, -1].forEach(function (c) {
      for (i = 0; i < n; i++) { var z = -L + (i + .5) * p, bout = Math.min(z + L, L - z);
        for (k = 0; k < rangs; k++) mettre(c * X, 1.52 + h * k, z, r, [c, .24, a], k === rangs - 1 ? (bout < 2 ? 'vitre' : 'haut') : k === Math.floor((rangs - 1) / 2) ? 'bande' : 'bas', i / n);
        mettre(c * (X - .33), 3.86, z, .46, [c * .62, .8, a], 'pan', i / n); }
      // le longeron, sous la caisse
      var q = Math.round(n * .9); for (i = 0; i < q; i++) mettre(c * (X - .02), 1.08, -L + .3 + (i + .5) * (2 * L - .6) / q, .22, [c, 0, 0], 'longeron', i / q);
      // les roues : deux bogies de trois essieux ; un disque dehors, un boudin plus grand dedans, une boîte d'essieu
      [-1, 1].forEach(function (b) { for (k = -1; k < 2; k++) { var zz = b * 5.9 + k * 1.62; mettre(c * 1.26, .60, zz, .62, [c, 0, 0], 'roue', k); mettre(c * 1.04, .62, zz, .72, [c, 0, 0], 'boudin', k); mettre(c * 1.42, .60, zz, .22, [c, 0, 0], 'boite', k); } });
      for (i = 0; i < 4; i++) mettre(c * 1.0, .66, (i - 1.5) * .98, .5, [c, 0, .18], 'reservoir', i / 4);
    });
    // le toit : les ventilateurs, de grands disques couchés
    var t = Math.round(2 * L / 1.5); for (i = 0; i < t; i++) mettre(0, 4.08, -L + .1 + (i + .5) * (2 * L - .2) / t, .82, [0, 1, .18], 'toit', i / t);
    // les deux faces, à peine inclinées : tablier, bande, un bandeau de vitres noires qui rejoint celles des flancs, la visière ; puis phares et tampons
    [1, -1].forEach(function (b) { var Z = L + .10; function rang(n, y, z, r, v, genre, l) { for (var i = 0; i < n; i++) mettre((i - (n - 1) / 2) * l / (n - 1), y, b * z, r, [.21, v, b], genre, b); }
      rang(3, 1.52, Z + .30, .54, .16, 'bas', 2.0); rang(4, 2.24, Z + .22, .50, .18, 'bande', 2.24); rang(4, 3.02, Z + .04, .50, .34, 'parebrise', 2.24); rang(3, 3.72, Z - .30, .50, 1.5, 'visiere', 1.7);
      [-1, 1].forEach(function (c) { mettre(c * 1.02, 1.74, b * (Z + .50), .20, [0, 0, b], 'phare', b); for (k = 0; k < 3; k++) mettre(c * .92, .98, b * (Z + .26 + k * .15), [.2, .2, .36][k], [0, 0, b], 'tampon', k); });
      mettre(0, 3.62, b * (Z + .16), .20, [0, .1, b], 'phare', b); mettre(0, .98, b * (Z + .34), .24, [0, 0, b], 'longeron', 0); });
    return o;
  }
  function construire(D) {
    var rangs = D < 270 ? 2 : 3, a = .3, b = 4, i, o; for (i = 0; i < 40; i++) { var m = (a + b) / 2; if (plan(m, rangs).length > D) a = m; else b = m; }
    o = plan(b, rangs); var n = D - o.length; for (i = 0; i < n; i++) o.push([i % 2 ? .36 : -.36, 4.24 + .075 * (i >> 1), -2.2, .24, 0, 1, 0, 'cheminee', 0]);   // ce qui reste : les cheminées
    o.pas = b; return o;
  }
  var BAS = -3.9, PLACES = [[.5, -2.4], [4.8, -13], [.5, -16], [9.1, -26], [4.8, -28]];   // trois voies parallèles ; [x, z]
  function ranger(n) {
    var o = [], i, reste = Formes.N / FAITS.objet.disques % 1; for (i = 0; i < n; i++) { var p = PLACES[i] || [4.3 * (i % 3) + .5, -30 - 12 * (i / 3 | 0)]; o.push([p[0], BAS, p[1]]); }
    // les disques en trop commencent la suivante : trop peu pour une cabine, ils voyagent dans la caisse vide de la troisième
    if (reste && reste < .3 && n > 3) o[n - 1] = [o[2][0] - .4, BAS + .05, o[2][2] - .2]; return o;
  }
  function peindre(p, u) {
    var F = Formes, G = p[7], g = F.mel([.055, .065, .085], [.10, .115, .14], u);
    if (G === 'bande') return [F.OR, .05]; if (G === 'vitre' || G === 'parebrise') return [[.012, .015, .022], 0]; if (G === 'phare') return p[8] > 0 ? [[1, .86, .6], 1.8] : [[1, .1, .05], .5];
    if (G === 'roue') return [F.mel([.42, .43, .46], [.50, .50, .53], u), 0]; if (G === 'boite') return [F.OR, .04]; if (G === 'boudin' || G === 'reservoir' || G === 'longeron') return [[.07, .075, .09], 0];
    if (G === 'haut' || G === 'pan') return [F.mel([.20, .225, .27], [.28, .30, .35], u), 0]; if (G === 'visiere') return [[.20, .225, .27], 0]; if (G === 'toit') return [[.13, .14, .16], 0];
    return [g, 0];
  }
  var VITESSE = 1, VOIE = 4.6, R = .52;   // ce qu'une locomotive avance dans l'image, ce que la voie recule, l'échelle
  function bouger(P, n, t, E, serre) { E.set(.003 * Math.sin(t * 7 + n), 0, .007 * Math.sin(t * 4.3 + n * 2)); return [P[0], P[1] + .012 * Math.sin(t * 9 + n * 1.3), P[2] * serre + VITESSE * (t - 12.4)]; }
  // les trois voies : des rails d'acier et leurs traverses, qui sortent des nuages (un seul appel de dessin)
  var voie = null;
  function decor(K) {
    var T = 110, n = 6 + 3 * T, M = new THREE.Matrix4(), i, k; voie = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ metalness: .7, roughness: .3, transparent: true }), n); voie.frustumCulled = false; voie.receiveShadow = true; voie.renderOrder = 1;
    var c = new THREE.Color(), j = 0; for (k = 0; k < 3; k++) { var x = .5 + 4.3 * k;
      [-1, 1].forEach(function (s) { M.makeScale(.075, .10, 88); M.setPosition(x + s * 1.18 * R, BAS - .06, -29.5); voie.setMatrixAt(j, M); voie.setColorAt(j++, c.setRGB(.34, .31, .30)); });
      for (i = 0; i < T; i++) { var f = Math.min(1, Math.max(0, (i - 40) / 60)); M.makeScale(3.5 * R, .08, .20); M.setPosition(x, BAS - .15, 14 - i * .8); voie.setMatrixAt(j, M); voie.setColorAt(j++, c.setRGB(.10 + .55 * f, .07 + .36 * f, .055 + .26 * f)); } }
    voie.visible = false; K.scene.add(voie);
  }
  function animer(t, K) { var v = K.doux(K.part(t, 9.9, 11.2)) * (1 - K.doux(K.part(t, 14.1, 15))); voie.visible = v > .003; if (!v) return; voie.material.opacity = v; voie.position.set(0, 0, -(VOIE * t % .8)); }
  return { echelle: R, construire: construire, ranger: ranger, peindre: peindre, bouger: bouger, decor: decor, animer: animer,
    ordre: function (n, k, p) { return p[1] + n * .1; },   // les roues d'abord, puis la caisse, puis le toit
    tourne: function (p) { return p[7] === 'roue' || p[7] === 'boite' ? Math.sign(p[4]) : 0; }, roule: function (t) { return (VOIE + VITESSE) / (.62 * R) * t; },
    brume: { n: 44, large: 44, haut: -4.4, epais: 2.6, taille: 7, vitesse: -.055, force: .85 },
    lumieres: [[10.8, .98, 1, .80, .66, 3.6, -8, 6.5, 5, 6, .5, .7, 0, .2, 12], [14.1, 1, 1, .80, .66, 3.6, -8, 6.5, 5, 6, .5, .7, 0, .2, 17]],
    prises: [[9.7, 3, .5, 15, 0, 1.6, -1, 56], [10.9, -3.6, -2.4, 12.6, .3, -.8, -4, 54], [11.8, -4, -1, 14, .6, -.7, -5, 52], [13, -4, 1.7, 16, .9, -1.1, -5, 50], [14.1, -2.6, 7, 19.4, .9, -.4, -5, 50]] };
})();

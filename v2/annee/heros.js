// LE DISQUE SUIVI : celui qui tombe à la première image. Il ne revient que là où il sert : il porte la statue, devient la première médaille, et c'est autour de lui que les
// tonnes de l'année fondent. Une seule pièce ; elle ne disparaît que hors du cadre, dans une frappe ou dans la coulée.
(function () {
  var D = null, VOLS = [], O = [0, 0, 0], CHAUD = [43.7, 44.45], FIN = 44.75;
  // un point de l'image (x, y de -1 à 1, à telle distance) à l'heure t, dans le monde
  function vu(K, t, x, y, d) {
    var p = K.prise(t), a = new THREE.Vector3(p[0], p[1], p[2]), z = new THREE.Vector3(p[3], p[4], p[5]).sub(a).normalize(), dr = new THREE.Vector3().crossVectors(z, new THREE.Vector3(0, 1, 0)).normalize(), h = new THREE.Vector3().crossVectors(dr, z), k = Math.tan(p[6] * Math.PI / 360) * d;
    return a.addScaledVector(z, d).addScaledVector(dr, x * k * .462).addScaledVector(h, y * k).toArray();
  }
  // chaque ligne : heure, place [x, y, z], taille, tour sur lui-même, cap, bascule
  function ligne(t, p, s, tour, cap, bascule) { return [t, p[0], p[1], p[2], s, tour, cap, bascule]; }
  function chemins(K) {
    var L, t, a, S = K.socle, R = K.reine, PI = Math.PI;
    // 1. il arrive par le bas de l'image et se pose sous la statue
    var but = S.but(15.25), cap = S.tour(15.25) - 1.1; L = [ligne(14.2, vu(K, 14.2, -.30, -1.7, 12), .75, -4, cap, 1.0), ligne(14.6, vu(K, 14.6, -.30, -.42, 14), .75, -1.6, cap + .5, 1.4), ligne(15.25, but, S.taille, 0, S.tour(15.25), PI / 2)]; VOLS.push(L);
    // 2. la statue s'en va : il tombe hors de l'image
    but = S.but(21.72); a = S.tour(21.72); L = [ligne(21.72, but, S.taille, 0, a, PI / 2), ligne(22.0, vu(K, 22.0, .12, -.62, 13), .9, -1, a + .3, 1.2), ligne(22.35, vu(K, 22.35, .2, -1.8, 11), .8, -3, a + .7, .8)]; VOLS.push(L);
    // 3. la barre s'envole : il tombe d'elle, traverse la nuée, remonte, et c'est lui que l'on frappe
    var h = R.t - .55, haut = [R.c[0] + R.o[0], R.c[1] + R.o[1], R.c[2] + R.o[2]], s = R.r / 2.25 * 1.1;
    L = [ligne(28.65, vu(K, 28.65, -.1, 1.7, 9), .7, 0, 1.2, .3), ligne(29.05, vu(K, 29.05, -.28, .42, 7.5), .7, -3, 1.7, .5), ligne(29.45, vu(K, 29.45, .15, -.20, 6), .6, -6, 2.4, .9), ligne(29.85, vu(K, 29.85, .85, .35, 5.5), .5, -9, 3.0, .6), ligne(h, haut, s, -12, 3.6, .2)];
    for (t = h + .05; t < R.t + .001; t += .05) { var v = (t - h) / .55; L.push(ligne(t, haut.map(function (x, i) { return R.c[i] + R.o[i] * (1.02 - v * v) + (i === 2 ? .14 : 0); }), s, -12 - 1.2 * v, 3.6 + 1.112 * v, .2 * (1 - v))); } VOLS.push(L);
    // 4. la grande médaille redevient fonte et tombe
    L = [ligne(36.02, R.c, s, 0, 1.571, 0), ligne(36.3, vu(K, 36.3, .04, -.40, 8), .5, -1.5, 1.3, .3), ligne(36.7, vu(K, 36.7, .1, -1.9, 7), .5, -4, .9, .6)]; VOLS.push(L);
    function face(t) { var c = K.tourDeLaPiece(t) + PI / 2; return c + PI * Math.round((1.4 - c) / PI); }   // à plat dans la pièce qui se forme
    // 5. la dernière barre monte : il en tombe, se place au milieu, et l'année fond autour de lui
    L = [ligne(43.05, vu(K, 43.05, .15, 1.7, 10), .85, 0, .6, .5), ligne(43.4, vu(K, 43.4, -.12, .42, 8.5), .9, -3, 1.0, .3), ligne(43.85, [0, 2.75, .9], 1.0, -5.2, 1.35, .1), ligne(44.3, [0, 2.35, .1], .9, -2 * PI, face(44.3), 0), ligne(FIN, [0, 2.35, 0], .86, -2 * PI, face(FIN), 0)]; VOLS.push(L);
  }
Film.ecran({
  cle: 'heros',
  creer: function (K) { D = K.heros; D.rotation.order = 'YZX'; chemins(K); D.children[0].material.emissiveMap = D.children[0].material.map; },
  animer: function (t, K) {
    var S = K.socle, m = D.children[0].material, c = K.doux(K.part(t, CHAUD[0], CHAUD[1])); m.emissive.setRGB(c * 2.6, c * .75, c * .12);
    if (t < 3.4) return;   // l'ouverture le tient encore
    if (t > 15.25 && t < 21.72) { var b = S.but(t); D.visible = true; D.position.set(b[0], b[1], b[2]); D.scale.setScalar(S.taille); D.rotation.set(0, S.tour(t), Math.PI / 2); return; }
    var L = VOLS.find(function (v) { return t >= v[0][0] && t <= v[v.length - 1][0]; }); D.visible = !!L; if (!L) return;
    var p = K.courbe(L, t, 8); D.position.set(p[0], p[1], p[2]); D.scale.set(p[3] * (t > 30.1 && t < 31 ? 1.7 : 1), p[3], p[3]); D.rotation.set(p[4], p[5], p[6]);   // épais comme le flan que l'on va frapper
  }
});
})();

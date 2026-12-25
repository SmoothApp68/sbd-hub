// TA CHARGE LA PLUS LOURDE : la barre au rack, vue d'en bas ; le dernier disque claque, elle sort des crochets
(function () {
  if (FAITS.charge.genre !== 'barre') return;
  var C = FAITS.charge, S = Barres.S, DE = 35.9, RETRAIT = 38.5, VIDE = C.avant.length > C.garde ? RETRAIT + .3 : 99, LIRE = VIDE < 99 ? 37.55 : 37.8, POSE = Barres.heureDuChoc(C, 39.2, RETRAIT), SERRE = POSE + .4, SORT = 41.25, ROULIS = -1.2, FIN = 44.62;
  var CAP = -2.15, ux = Math.cos(CAP), uz = -Math.sin(CAP), AXE = [ux, 0, uz], HAUT = S + 10.6, BOUT = [1.4, HAUT, 24], P0 = [BOUT[0] - ux * 7.6, HAUT, BOUT[2] - uz * 7.6], MONTANT = 5.7;

  function etat(t, K) {
    var d = t - POSE, v = d > 0 ? Math.exp(-4 * d) * Math.sin(d * 27) : 0, p = K.doux(K.part(t, SORT, SORT + .55)), l = K.doux(K.part(t, SORT + .2, SORT + 1.7));
    var tremble = p * (1 - K.part(t, 43.6, 44.4)) * .05 * Math.sin((t - SORT) * 7.5) * Math.exp(-.9 * Math.max(0, t - SORT - .4));
    return { pos: [P0[0], P0[1] + l * 2.3, P0[2]], cap: CAP, roulis: ROULIS, flexion: .10 + v * .07 + p * .55 + tremble, appui: K.lerp(MONTANT, 2.6, p), pose: POSE, retrait: RETRAIT, serre: SERRE };
  }
  // le rack : deux cadres de tube percé, leurs crochets, les barres de sécurité
  function rack() {
    var b = Objets.boite, L = [], noir = 0x2a2b2f, h = 14.6, y0 = S - HAUT;
    [1, -1].forEach(function (c) { var x = c * MONTANT;
      [.62, 7.2].forEach(function (z) { L.push([b(.74, h, .74, x, y0 + h / 2, z), noir]); });
      L.push([b(.74, .74, 7.2, x, y0 + h - .4, 3.9), noir], [b(.74, .74, 7.4, x, y0 + .4, 3.9), noir], [b(.5, .5, 6.6, x, -3.6, 3.9), noir]);
      L.push([b(.5, .95, .2, x, .1, .18), 0x8d9096], [b(.5, .2, .62, x, -.25, -.12), 0x8d9096], [b(.5, .5, .14, x, -.05, -.42), 0xd98a1e]);
    });
    [y0 + h - .4].forEach(function (y) { [.62, 7.2].forEach(function (z) { L.push([b(MONTANT * 2, .74, .74, 0, y, z), noir]); }); });
    var m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .42 });
    // les trous de réglage, percés au pixel
    m.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vN;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat tr=0.;{float ax=abs(vL.x);if(ax>' + (MONTANT - .38).toFixed(2) + '&&ax<' + (MONTANT + .38).toFixed(2) + '&&(vL.z<1.05&&vL.z>.2||vL.z>6.8)&&abs(vN.y)<.5){float u=abs(vN.x)>.5?(vL.z<2.?vL.z-.62:vL.z-7.2):ax-' + MONTANT.toFixed(2) + ';float w=(fract(vL.y)-.5);float r=length(vec2(u,w));tr=1.-smoothstep(.13,.15,r);diffuseColor.rgb=mix(diffuseColor.rgb*(1.+.9*smoothstep(.21,.17,r)),vec3(.004),tr);}}'); };
    var g = Objets.ombres(new THREE.Mesh(Objets.fondre(L), m)); g.frustumCulled = false; g.position.set(P0[0], P0[1], P0[2]); g.rotation.y = CAP; return g;
  }

Film.ecran({
  cle: 'charge', nom: 'Ta plus lourde', de: 36.4, a: 43.2, photo: 42.4,
  prises: [
    [37.7, -1.2, 1.6, 41, 1.6, 8.9, 24, 48], [POSE, .4, 2.6, 38, 1.7, 9.2, 24, 48], [42.9, 1.9, .9, 38.4, 1.75, 10.1, 24, 48]],
  fonds: [
    [37.4, 0x0f0504, 0x080303, 0xd8380f, .15, -.35, .48, 0], [43, 0x0f0504, 0x080303, 0xd8380f, .15, -.35, .48, 0]],
  lumieres: [[37.6, 1.05, 1, .84, .70, 5, -8, 9, 1.5, 3, .5, .7, 0, .42, 11], [42.8, 1.05, 1, .84, .70, 5, -8, 9, 1.5, 3, .5, .7, 0, .42, 11]],
  nuee: [[37.6, .5, .48], [42.8, .5, .48]],
  passages: [['tournesol', 'arene', 36, 37.7, .5, 1.2]], chocs: [[POSE, .2, -200, 1.25]],
  creer: function (K) { this.B = Barres.creer(K, C, false); this.rack = rack(); K.scene.add(this.rack); this.P = Barres.magnesie(K); (K.clics = K.clics || []).push(SERRE); K.grince = SORT;
    var o = this.ombres = []; [this.rack].concat(this.B.lots || []).forEach(function (m) { o.push(m); }); },
  animer: function (t, K) {
    var part = K.part, o = t > DE && t < FIN ? etat(t, K) : null; Barres.placer(this.B, t, o); this.rack.visible = !!o; this.ombres.forEach(function (m) { m.castShadow = t > 36.7; });   // le rack monte pendant l'écran d'avant : pas d'ombre sur les médailles
    if (t >= 32) Barres.eclairerHangar(t, part(t, 36, 37.4) * (1 - part(t, 43.3, 44.3)), .013, 0x220a06, 0xff5a2e, 1);
    if (o) Barres.souffler(this.P, t, POSE, Barres.point(o, this.B.contact), Barres.point(o, -this.B.contact), AXE, .8, 0xd8b7a8); else this.P.visible = false;
    if (t > POSE && t < POSE + 1) K.eclair += .04 * Math.exp(-11 * (t - POSE));
  },
  mots: function (t, dit, K) { dit(LIRE - .4, 43, .1, 42, 'Ta charge la plus lourde', K.DOUX, 'Barlow', 500); dit(LIRE - .3, 43, .147, 78, C.titre); if (t < POSE) dit(LIRE, Math.min(POSE + .3, VIDE), .235, 226, Objets.nombre(C.de) + '\u00a0kg'); else dit(VIDE < 99 ? POSE : LIRE, 43, .235, 226, Objets.nombre(C.a) + '\u00a0kg'); dit(LIRE + .1, Math.min(POSE + .1, VIDE), .285, 46, C.quand, K.DOUX, 'Barlow', 500); if (C.vie) dit(POSE + .9, 43, .285, 56, C.vie, K.OCRE); }
});
})();

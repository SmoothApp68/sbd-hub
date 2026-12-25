// CE QUI A LE PLUS AVANCÉ : la barre roule dans l'allée, un disque de plus s'enfile et claque, elle décolle. Quand ses gros disques changent, elle attend sur deux cales, sans rouler.
(function () {
  if (FAITS.avance.genre !== 'barre') return;
  var A = FAITS.avance, S = Barres.S, DE = 22.45, RETRAIT = 24.4, VIDE = A.avant.length > A.garde ? RETRAIT + .3 : 99, POSE = Barres.heureDuChoc(A, 25.2, RETRAIT), SERRE = POSE + .4, LEVE = 28.35;
  var CAP = -1.92, BOUT = [-.5, 0, 0], ux = Math.cos(CAP), uz = -Math.sin(CAP);   // l'axe de la barre : un bout vers nous, l'autre au fond de l'allée
  var AXE = [ux, 0, uz], C = [BOUT[0] - ux * 7.6, 0, BOUT[2] - uz * 7.6];

  // où est la barre à l'instant t : elle roule (l'angle suit la distance), s'arrête avec un léger retour, puis se soulève par le milieu
  function etat(t, K) {
    var a = K.part(t, DE, 24.05), x = A.cales ? 0 : 15 * Math.pow(1 - a, 2.6) - .16 * Math.sin(Math.PI * K.part(t, 23.75, 24.7)) * (1 - K.part(t, 23.75, 24.7)), d = t - POSE, v = d > 0 ? Math.exp(-5 * d) * Math.sin(d * 34) : 0;
    var l = K.part(t, LEVE, 29.35), prend = K.doux(K.part(t, LEVE - .25, LEVE + .2));
    return { pos: [C[0] - uz * x, 13.5 * l * l * (1 + l) * .5, C[2] + ux * x], cap: CAP, roulis: -x / S, flexion: v * .035 + prend * .30 * (1 - .4 * l), appui: 8, pose: POSE, retrait: RETRAIT, serre: SERRE };
  }

  // les cales et leur reflet
  function cales(K) {
    var g = Objets.cales(-S), m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .42 });
    return [1, -1].map(function (s) { var o = new THREE.Mesh(g, s > 0 ? m : Object.assign(m.clone(), { side: THREE.BackSide })); if (s > 0) Objets.ombres(o); o.frustumCulled = false; o.position.set(C[0], s > 0 ? 0 : 2 * S, C[2]); o.scale.y = s; o.rotation.y = CAP; K.scene.add(o); return o; });
  }

Film.ecran({
  cle: 'avance', nom: 'Ce qui a avancé', de: 22.2, a: 29.2, photo: 28,
  prises: [
    [23.4, 1.5, 1.9, 11.4, .5, .9, 0, 46], [POSE, .7, 2.6, 10, -.1, .8, 0, 46], [28.3, -.8, 4.1, 12.4, .3, 1.5, 0, 46]],
  fonds: [
    [23.4, 0x10161e, 0x07090c, 0xb9c6d6, 0, .30, .5, 0], [28.6, 0x10161e, 0x07090c, 0xb9c6d6, 0, .30, .5, 0]],
  lumieres: [[23.4, 1.05, 1, .95, .88, 4.3, -7, 9, 7, 2.5, .65, .6, 0, .42, 9], [28.5, 1.05, 1, .95, .88, 4.3, -7, 9, 7, 2.5, .65, .6, 0, .42, 9]],
  nuee: [[23.4, .5, .48], [28.5, .5, .48]],
  passages: [['corps', 'arene', 21.6, 23.3, .5, 1.2]], chocs: [[POSE, .16, -200, 1.15]],
  formes: { arene: Barres.arene }, tours: { arene: function () { return [0, 0, 0]; } },
  creer: function (K) { Barres.hangar(K); this.B = Barres.creer(K, A, true); if (A.cales) { this.C = cales(K); } this.P = Barres.magnesie(K); (K.clics = K.clics || []).push(SERRE); },
  animer: function (t, K) {
    var part = K.part, o = t > DE && t < 30.2 ? etat(t, K) : null; Barres.placer(this.B, t, o); if (this.C) this.C.forEach(function (g) { g.visible = !!o; });
    if (t < 32) Barres.eclairerHangar(t, part(t, 22, 23.3) * (1 - part(t, 28.9, 29.9)), .021, 0x131a22, 0xffe2b8, 1);
    if (o) Barres.souffler(this.P, t, POSE, Barres.point(o, this.B.contact), Barres.point(o, -this.B.contact), AXE, .7, 0xcfd3d8); else this.P.visible = false;
    if (t > POSE && t < POSE + 1) K.eclair += .04 * Math.exp(-11 * (t - POSE));
  },
  mots: function (t, dit, K) { dit(23, 29, .1, 42, 'Ce qui a le plus avancé', K.DOUX, 'Barlow', 500); dit(23.1, 29, .147, 78, A.titre); if (t < POSE) dit(23.4, Math.min(POSE + .3, VIDE), .235, 216, Objets.nombre(A.de) + '\u00a0kg'); else dit(VIDE < 99 ? POSE : 23.4, 29, .235, 216, Objets.nombre(A.a) + '\u00a0kg'); dit(23.7, Math.min(POSE + .1, VIDE), .285, 60, A.reps, K.DOUX); dit(POSE + .2, 29, .285, 60, A.reps + '   ' + A.gain, K.OCRE); dit(POSE + .8, 29, .925, 44, A.dates, K.DOUX, 'Barlow', 500); }
});
})();

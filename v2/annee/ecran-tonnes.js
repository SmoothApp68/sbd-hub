// TES TONNES : un disque par tonne. Ils montent en tornade, puis la tornade se défait et construit l'objet qui dit autant.
(function () {
  var hasard = Formes.hasard, mel = Formes.mel, N = Formes.N, OR = Formes.OR, ACIER = Formes.ACIER, NOIR = Formes.NOIR, BRONZE = Formes.BRONZE;
  var Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  // l'ordre de départ d'un disque est tiré au sort par le cœur (aR.x) : on range les places dans ce même ordre, la tornade se bâtit donc par le pied et les avions l'un après l'autre
  var ordre = null, seuils = null;
  function preparer() {
    if (ordre) return; var a = Formes.aleas(); ordre = []; for (var i = 0; i < N; i++) ordre.push(i);
    ordre.sort(function (x, y) { return a[4 * x] - a[4 * y]; }); seuils = ordre.map(function (i) { return a[4 * i]; });
  }

  // ── la tornade : quatre nappes en rubans hélicoïdaux, chacune à sa vitesse. Dans une nappe, deux voisins sont à plus d'un diamètre ; deux nappes sont écartées d'autant : seuls une cinquantaine de disques, au pied serré, s'effleurent encore. ──
  //  part du rayon de l'entonnoir, rubans, rangs par ruban, taille, part couverte, vitesse, relevé des disques
  var BAS = -6.4, HAUT = 8.4, NAPPES = [
    { r: .34, rubans: 1, rangs: 2, t: .85, plein: .62, w: 3.4, leve: .2 },
    { r: .68, rubans: 2, rangs: 2, t: .95, plein: .72, w: 2.2, leve: .5 },
    { r: 1, rubans: 1, rangs: 4, t: 1.05, plein: .66, w: 1.4, leve: .8 },
    { r: 1.5, rubans: 1, rangs: 2, t: 1.7, plein: .24, w: .8, leve: 1.6 }];
  function entonnoir(y) { var h = (y - BAS) / (HAUT - BAS); return .95 + 6.6 * Math.pow(Math.max(0, h), 1.7) + .9 * Math.exp(-h * 16); }
  function ruban(n, k, ech, o) {
    var A = NAPPES[k], ph = n * 6.2832 / A.rubans + k * 1.3;
    for (var j = 0; j < A.rangs; j++) { var y = BAS + (k === 3 ? 3 : 0), a = ph;
      while (y < HAUT) { var h = (y - BAS) / (HAUT - BAS), r = entonnoir(y) * A.r, s = ech * A.t * (.62 + .62 * h), p = 2.07 * s;
        var si = Math.min(.8, A.rubans * A.rangs * p / (A.plein * 6.2832 * r)), co = Math.sqrt(1 - si * si), dy = j * p / co;
        if (y + dy < HAUT) o.push([y + dy, entonnoir(y + dy) * A.r, a, s, k]);
        y += si * p; a -= co * p / r; } }
  }
  function places(ech) { var o = []; NAPPES.forEach(function (A, k) { for (var n = 0; n < A.rubans; n++) ruban(n, k, ech, o); }); return o; }
  var T = null;
  function tornade() {
    preparer(); var f = Formes.vide(), a = .08, b = 1.6, i, L;
    for (i = 0; i < 22; i++) { var m = (a + b) / 2; if (places(m).length > N) a = m; else b = m; } L = places(a); L.sort(function (x, y) { return x[0] - y[0]; });
    T = { y: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N), w: new Float32Array(N), q: new Float32Array(N * 4) };
    for (var g = 0; g < N; g++) { i = ordre[g]; var p = L[Math.floor(g * L.length / N)], A = NAPPES[p[4]], u = hasard(), z = hasard();
      T.y[i] = p[0]; T.r[i] = p[1]; T.a[i] = p[2]; T.w[i] = A.w;
      var c = p[4] === 0 ? mel(BRONZE, OR, .35 + u * .65) : u > .93 ? OR : mel(NOIR, ACIER, .25 + .75 * z);
      Formes.poser(f, i, 0, p[0], 0, p[3], 1, A.leve + (z - .5) * .35, (u - .5) * .4, c, p[4] === 0 ? .04 + .5 * Math.pow(z, 4) : 0);
      for (var j = 0; j < 4; j++) T.q[4 * i + j] = f.q[4 * i + j]; }
    tourner(f, 9.3); return f;
  }
  // l'axe de l'entonnoir ondule, chaque nappe tourne à sa vitesse
  function tourner(f, t) {
    var p = f.p, q = f.q, b = T.q;
    for (var i = 0; i < N; i++) { var y = T.y[i], a = T.a[i] + T.w[i] * (t - 5), r = T.r[i], m = 1.9 * (y - BAS) / 16, k = 4 * i, s = Math.sin(-a / 2), c = Math.cos(-a / 2);
      p[k] = Math.cos(a) * r + m * Math.sin(y * .33 - t * .9); p[k + 2] = Math.sin(a) * r + m * Math.cos(y * .29 - t * .7);
      var x0 = b[k], y0 = b[k + 1], z0 = b[k + 2], w0 = b[k + 3]; q[k] = c * x0 + s * z0; q[k + 1] = c * y0 + s * w0; q[k + 2] = c * z0 - s * x0; q[k + 3] = c * w0 - s * y0; }
  }

  // ── l'assemblage : FAITS.objet.n objets de FAITS.objet.disques disques (avions, tours, locomotives) ; ce qui reste commence le suivant, tout au fond.
  //    Chaque genre d'objet a son fichier (avion.js, locomotive.js, tgv.js, ariane.js) et s'inscrit dans ASSEMBLAGES : son plan, sa peinture, où chacun se place, comment il bouge.
  //    Facultatif : ordre(n, k, p) (les places se remplissent par ordre croissant de cette valeur ; sans elle, un objet après l'autre), brume (les lambeaux de nuage ; brume.cartes(places) rend ceux que l'on place soi-même : [x, y, départ 0-1, taille]), lumieres (à partir de t = 10,8), tourne(p) (0, 1 ou -1 : le disque tourne sur son axe) et roule(t) (de combien), creux ([x, y, z] : l'objet est creux ; moins d'une moitié d'objet en trop ne compte pas dans la phrase et voyage dans le premier, à ce décalage), voies (des rails), decor(K, places) et animer(t, K) (des pièces en plus).
  var OBJET = ASSEMBLAGES[FAITS.objet.genre], V = null, BR = Object.assign({ n: 28, large: 46, haut: -3.4, epais: 3.5, taille: 8, vitesse: .085, force: .6 }, OBJET.brume);
  // les voies de ce qui roule : des rails d'acier et leurs traverses, qui sortent des nuages (un seul appel de dessin). `voies` : { x (une par voie), y, vitesse, dore (de quel z à quel z elles prennent la lumière du ciel), mat (facultatif : leur rugosité) }
  var voie = null;
  function poserLesVoies(K, v, R) {
    var T = 110, X = v.x, n = X.length * (2 + T), M = new THREE.Matrix4(), c = new THREE.Color(), j = 0;
    voie = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ metalness: .7, roughness: v.mat || .3, transparent: true }), n); voie.frustumCulled = false; voie.receiveShadow = true; voie.renderOrder = 1;
    X.forEach(function (x) {
      [-1, 1].forEach(function (s) { M.makeScale(.075, .10, 88); M.setPosition(x + s * 1.18 * R, v.y - .06, -29.5); voie.setMatrixAt(j, M); voie.setColorAt(j++, c.setRGB(.34, .31, .30)); });
      for (var i = 0; i < T; i++) { var z = 14 - i * .8, f = Math.min(1, Math.max(0, (z - v.dore[0]) / (v.dore[1] - v.dore[0]))); M.makeScale(3.5 * R, .08, .20); M.setPosition(x, v.y - .15, z); voie.setMatrixAt(j, M); voie.setColorAt(j++, c.setRGB(.10 + .55 * f, .07 + .36 * f, .055 + .26 * f)); } });
    voie.visible = false; K.scene.add(voie);
  }
  function roulerLesVoies(t, K, v) { var x = K.doux(K.part(t, 9.9, 11.2)) * (1 - K.doux(K.part(t, 14.1, 15))); voie.visible = x > .003; if (!x) return; voie.material.opacity = x; voie.position.set(0, 0, -(v.vitesse * t % .8)); }
  // qui va où : la place g (objet après objet) revient au disque n° placer(D)[g]
  function placer(D, plan) {
    if (!OBJET.ordre) return ordre; var c = new Float32Array(N), r = [], o = new Array(N), g; for (g = 0; g < N; g++) { c[g] = OBJET.ordre(Math.floor(g / D), g % D, plan[g % D]); r.push(g); }
    r.sort(function (a, b) { return c[a] - c[b] || a - b; }); r.forEach(function (a, j) { o[a] = ordre[j]; }); return o;
  }
  function assembler() {
    preparer(); var f = Formes.vide(), D = FAITS.objet.disques, R = OBJET.echelle, plan = OBJET.construire(D), g = 0, n = Math.ceil(N / D), k, j, i;
    V = { P: OBJET.ranger(n), n: n, D: D, l: new Float32Array(N * 3), q: new Float32Array(N * 4), i: placer(D, plan), roues: [], dans: -1 };
    var trop = N / D % 1; if (OBJET.creux && trop && trop < .5 && n > 1) { V.dans = n - 1; V.P[n - 1] = V.P[0].map(function (x, i) { return x + OBJET.creux[i]; }); }
    for (n = 0; n < V.n; n++) for (k = 0; k < D && g < N; k++, g++) { i = V.i[g]; var p = plan[k], c = OBJET.peindre(p, hasard(), n);
      Formes.poser(f, i, 0, 0, 0, p[3] * R, p[4], p[5], p[6], c[0], c[1]);
      for (j = 0; j < 3; j++) V.l[3 * i + j] = p[j] * R; for (j = 0; j < 4; j++) V.q[4 * i + j] = f.q[4 * i + j]; if (OBJET.tourne && (j = OBJET.tourne(p))) V.roues.push(i, j); }
    bouger(f, 12); return f;
  }
  // chaque objet se déplace d'un bloc
  function bouger(f, t) {
    var p = f.p, q = f.q, D = V.D, g = 0, e = Math.max(0, Math.min(1, (t - 14.1) / 1.3)), serre = 1 - .62 * e * e * (3 - 2 * e);   // au départ pour l'écran suivant, la flotte se resserre : personne ne vient du bout du monde
    for (var n = 0; n < V.n; n++) { var P = OBJET.bouger(V.P[n], n === V.dans ? 0 : n, t, E, serre); Q.setFromEuler(E);
      var X = Q.x, Yy = Q.y, Z = Q.z, W = Q.w, px = P[0], py = P[1], pz = P[2];
      for (var k = 0; k < D && g < N; k++, g++) { var i = V.i[g], a = 4 * i, l = 3 * i, x = V.l[l], y = V.l[l + 1], z = V.l[l + 2], tx = 2 * (Yy * z - Z * y), ty = 2 * (Z * x - X * z), tz = 2 * (X * y - Yy * x);
        p[a] = px + x + W * tx + Yy * tz - Z * ty; p[a + 1] = py + y + W * ty + Z * tx - X * tz; p[a + 2] = pz + z + W * tz + X * ty - Yy * tx;
        var x0 = V.q[a], y0 = V.q[a + 1], z0 = V.q[a + 2], w0 = V.q[a + 3];
        q[a] = W * x0 + X * w0 + Yy * z0 - Z * y0; q[a + 1] = W * y0 - X * z0 + Yy * w0 + Z * x0; q[a + 2] = W * z0 + X * y0 - Yy * x0 + Z * w0; q[a + 3] = W * w0 - X * x0 - Yy * y0 - Z * z0; } }
    if (V.roues.length) { var h = OBJET.roule(t) / 2, sr = Math.sin(h), cr = Math.cos(h); for (n = 0; n < V.roues.length; n += 2) { a = 4 * V.roues[n]; var se = sr * V.roues[n + 1]; x0 = q[a]; y0 = q[a + 1]; z0 = q[a + 2]; w0 = q[a + 3]; q[a] = x0 * cr - z0 * se; q[a + 1] = y0 * cr + w0 * se; q[a + 2] = z0 * cr + x0 * se; q[a + 3] = w0 * cr - y0 * se; } }
  }
  function envoyer(f) { f.ap.needsUpdate = f.aq.needsUpdate = true; }

  // le compteur dit combien de disques ont fait les trois quarts du chemin vers la tornade : il compte ceux qu'on voit arriver, un par un
  function arrives(t, K) { var x = (K.part(t, 4.9, 8) - .36) / .42, a = 0, b = N; while (a < b) { var m = (a + b) >> 1; if (seuils[m] <= x) a = m + 1; else b = m; } return a; }

Film.ecran({
  cle: 'tonnes', nom: FAITS.tete.nom, de: 5.2, a: 14.2, photo: 13.5,
  prises: [
    [7, -3, -5.7, 17, 0, -.4, 0, 56], [8.8, 5.8, -4.8, 17.2, 0, -.2, 0, 56]].concat(OBJET.prises),
  fonds: [
    [5.2, 0x07080c, 0x040404, 0xc06a1c, 0, .05, .5, 0], [6.8, 0x07090d, 0x040405, 0xa8713c, 0, -.62, .4, 0], [9.2, 0x0b1018, 0x050608, 0xa8835c, 0, -.45, .45, 0], [10.5, 0x1b3f86, 0xf6a06c, 0xffb067, .32, .1, 1.2, 1], [14.1, 0x1b3f86, 0xf6a06c, 0xffb067, .3, .1, 1.1, 1]],
  lumieres: [[7, 1, 1, .95, .88, 3.6, -7, 9, 5, 3, .55, 1, 0, .4, 13], [9.3, 1, 1, .95, .88, 3.4, -7, 9, 5, 3, .55, 1, 0, .4, 13]].concat(OBJET.lumieres || [[10.8, .95, 1, .70, .42, 6.5, 6, 6.4, -9, 2.4, .5, .7, 0, .2, 12], [14.1, .98, 1, .72, .44, 6.5, 6, 6.4, -9, 2.4, .5, .7, 0, .2, 17]]),
  nuee: [[7, .45, .5], [9.6, .45, .5], [10.8, .32, .4], [14.1, .32, .4]],
  passages: [['an', 'tornade', 4.9, 8, 2.2, 1.6], ['tornade', 'objets', 9.3, 11.6, 1.6, 1.4]],
  formes: { tornade: tornade, objets: assembler },
  creer: function (K) {
    // la lumière du ciel : le bleu d'en haut, le rose que renvoient les nuages (éteinte ailleurs)
    this.ciel = new THREE.HemisphereLight(0x86a8ff, 0xc08a80, 0); K.scene.add(this.ciel);
    // le souffle au cœur de la tornade et sa flaque de lumière au sol
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), im = g.createImageData(64, 64);
    for (var i = 0; i < 4096; i++) { var x = (i % 64 - 31.5) / 32, y = ((i >> 6) - 31.5) / 32, r = Math.min(1, x * x + y * y), e = 255 * Math.pow(1 - r, 3); im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = e; im.data[4 * i + 3] = 255; } g.putImageData(im, 0, 0); var tache = new THREE.CanvasTexture(c);
    var m = function () { return new THREE.MeshBasicMaterial({ map: tache, color: 0xff9a3a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); };
    this.souffle = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m()); this.souffle.renderOrder = 4; this.flaque = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m()); this.flaque.rotation.x = -Math.PI / 2; this.flaque.renderOrder = 3; K.scene.add(this.souffle, this.flaque);
    // des lambeaux de nuage défilent entre la caméra et la flotte : c'est eux qui disent la vitesse (BR.n cartes, un appel)
    var q = new THREE.InstancedBufferGeometry(), n = BR.n, a = new Float32Array(4 * n); q.setAttribute('position', new THREE.PlaneGeometry(1, 1).attributes.position); q.setIndex([0, 2, 1, 2, 3, 1]);
    Formes.semer(77); for (i = 0; i < n; i++) { a[4 * i] = (hasard() - .5) * BR.large; a[4 * i + 1] = BR.haut - hasard() * BR.epais; a[4 * i + 2] = hasard(); a[4 * i + 3] = BR.taille + hasard() * 9; } if (BR.cartes) BR.cartes(V.P).forEach(function (x, j) { a.set(x, 4 * j); }); q.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); q.instanceCount = n;
    this.brume = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, f: { value: 0 }, n: { value: K.bruit } },
      vertexShader: 'attribute vec4 a;uniform float t;varying vec2 u;varying float e,h;void main(){float s=fract(a.z-t*' + BR.vitesse + ');vec3 c=vec3(a.x,a.y,16.-s*76.);u=position.xy*2.;h=a.z;vec4 m=viewMatrix*vec4(c,1.);e=smoothstep(0.,.12,s)*(1.-smoothstep(.75,1.,s))*smoothstep(3.,9.,-m.z);m.xy+=position.xy*vec2(a.w*1.7,a.w*.62);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform sampler2D n;uniform float f;varying vec2 u;varying float e,h;void main(){float r=1.-dot(u,u);if(r<=0.)discard;vec2 p=u*vec2(.030,.014)+h*7.;float b=texture2D(n,p).r*.55+texture2D(n,p*2.1).r*.3+texture2D(n,p*4.3).r*.15;float k=smoothstep(.32,.72,b*(.45+r*.75))*r;gl_FragColor=vec4(mix(vec3(.52,.36,.42),vec3(1.05,.72,.5),clamp(b*.8+u.y*.45,0.,1.)),k*e*f*' + BR.force + ');}' }));
    this.brume.frustumCulled = false; this.brume.renderOrder = 5; K.scene.add(this.brume); if (OBJET.voies) poserLesVoies(K, OBJET.voies, OBJET.echelle); if (OBJET.decor) OBJET.decor(K, V);
  },
  animer: function (t, K) {
    if (voie) roulerLesVoies(t, K, OBJET.voies); if (OBJET.animer) OBJET.animer(t, K);
    var jour = K.doux(K.part(t, 9.5, 10.8)) * (1 - K.part(t, 14.2, 15.8)), v = K.part(t, 5.8, 7.2) * (1 - K.part(t, 9.2, 10)); this.ciel.intensity = 1.15 * jour;
    this.souffle.visible = this.flaque.visible = v > .003; this.souffle.position.set(0, .5, 0); this.souffle.scale.set(7.5, 22, 1); this.souffle.rotation.y = Math.atan2(K.cam.position.x, K.cam.position.z); this.souffle.material.opacity = .32 * v * (1 + .12 * Math.sin(t * 9) * Math.sin(t * 5.3));
    var br = K.doux(K.part(t, 10, 11)) * (1 - K.part(t, 14.1, 14.9)); this.brume.visible = br > .003; this.brume.material.uniforms.t.value = t; this.brume.material.uniforms.f.value = br;
    this.flaque.position.set(0, -6.7, 0); this.flaque.scale.setScalar(20); this.flaque.material.opacity = .4 * v;
    var F = Film.F; if (!F.objets || !F.objets.ap) return;
    if (t > 4.8 && t < 11.6) { tourner(F.tornade, t); envoyer(F.tornade); }
    if (t > 9.2 && t < 16.6) { bouger(F.objets, t); envoyer(F.objets); } },
  sol: function (t, K) { return t > 5 && t < 10 ? [-6.75, K.part(t, 5.6, 6.8) * (1 - K.part(t, 9.2, 9.8))] : null; },
  mots: function (t, dit, K) { var O = FAITS.objet, n = arrives(t, K); dit(5.4, 14.2, .1, 42, FAITS.tete.dit, K.DOUX, 'Barlow', 500); dit(5.6, 14.2, .185, 236, n >= N ? FAITS.tete.texte : K.fr(Math.min(FAITS.tete.valeur, Math.round(n * FAITS.par))) + '\u00a0' + FAITS.tete.unite);
    dit(6.1, 10, .925, 46, FAITS.disque, K.BLANC, 'Barlow', 600); dit(10.6, 14.2, .247, 70, O.texte); dit(11.9, 14.2, .925, 42, O.note, K.DOUX, 'Barlow', 500); }
});
})();

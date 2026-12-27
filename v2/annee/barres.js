// LES BARRES ET LE HANGAR, partagés par « Ce qui a avancé » et « Ta plus lourde » : la barre olympique chargée, la magnésie, et le lieu où l'année est rangée
var Barres = (function () {
  // le plus grand rayon d'une barre, avant ou après la recharge ; et le sol : la première barre y repose sur ses disques, ou juste au-dessus, sur ses cales
  function rayon(d) { return Math.max.apply(null, d.avant.concat(d.plus).map(function (kg) { return (Objets.TAILLE[kg] || Objets.TAILLE[5])[0]; })); }
  var CALE = .22, S = FAITS.avance.avant ? -rayon(FAITS.avance) - (FAITS.avance.cales ? CALE : 0) : -2.25;
  var N = Formes.N, hasard = Formes.hasard, poser = Formes.poser, mel = Formes.mel, NOIR = Formes.NOIR, ACIER = Formes.ACIER, OR = Formes.OR;

  // ── LE RANGEMENT ──   une allée, deux râteliers, des piles au sol, un mur au fond. Les places les plus en vue se remplissent d'abord.
  var ALLEE = 7.1, PAS_Z = 5.2, ETAGE = 2.92, R = 1.16, EP = .3, AVANT = 6, LAMPES = -2.8, TRAVEES = 15, FOND = AVANT - TRAVEES * PAS_Z + .5;
  function rangees() {
    var G = [], k, c, e, z, x;
    // les piles à plat, au pied des râteliers
    for (k = 0; k < 24; k++) { c = k & 1 ? 1 : -1; z = (c < 0 ? -4 : -18) - Math.floor(k / 2) * 4.4 - hasard(); G.push({ genre: 'pile', x: c * (4.7 + hasard() * .3), z: z, n: 5 + Math.floor(hasard() * 9), rang: 4 - z * .4 }); }   // l'allée reste libre là où la barre se pose
    // les râteliers : des disques debout, serrés comme des livres
    for (k = 0; k < TRAVEES; k++) for (c = -1; c < 2; c += 2) for (e = 0; e < 7; e++) { z = AVANT - k * PAS_Z; G.push({ genre: 'rangee', x: c * ALLEE, z: z, etage: e, n: hasard() > .82 ? 8 + Math.floor(hasard() * 3) : 12, rang: Math.abs(z + 6) * .55 + e * 2.2 }); }
    // le mur du fond : des broches, trois disques chacune
    for (e = 0; e < 8; e++) for (k = 0; k < 10; k++) { x = (k - 4.5) * 2.62; G.push({ genre: 'broche', x: x, etage: e, z: FOND, n: 3, rang: 16 + e * 1.5 + Math.abs(x) * .4 }); }
    G.sort(function (a, b) { return a.rang - b.rang; });
    // plus de disques que de places : le hangar s'allonge
    for (k = 0, c = 0; k < G.length; k++) c += G[k].n; for (k = 0; c < N; k++) { var n = 12; G.push({ genre: 'rangee', x: (k & 1 ? 1 : -1) * (ALLEE + 3 * (1 + (k >> 8))), z: AVANT - (k >> 1) % TRAVEES * PAS_Z, etage: Math.floor((k >> 1) / TRAVEES) % 9, n: n, rang: 99 }); c += n; }
    return G;
  }
  function arene() {
    var f = Formes.vide(), G = rangees(), i = 0, g, j, q; Barres.G = G;
    for (q = 0; q < G.length && i < N; q++) { g = G[q]; var tt = hasard(), t = tt > .90 ? mel(NOIR, OR, .42) : mel(NOIR, ACIER, .30 + .5 * hasard()), r = g.genre === 'pile' ? 1.25 : tt > .6 ? R : tt > .3 ? 1.06 : 1.12, pen = (hasard() - .5) * .05, y;
      for (j = 0; j < g.n && i < N; j++, i++) { var u = mel(t, NOIR, hasard() * .25);
        if (g.genre === 'pile') poser(f, i, g.x + (hasard() - .5) * .10, S + r * EP * (j + .5), g.z + (hasard() - .5) * .10, r, 0, 1, 0, u, 0);
        else if (g.genre === 'rangee') poser(f, i, g.x, S + .62 + g.etage * ETAGE + r, g.z + 2.0 - j * (r * EP + .012), r, 0, pen, 1, u, 0);
        else poser(f, i, g.x, S + 1.5 + g.etage * 2.62 + (r - R), g.z + (2 - j) * r * EP, r, 0, .03, 1, u, 0); } }
    return f;
  }

  // ── LE DÉCOR ──   la charpente des râteliers, le sol de béton, les lampes et leur lumière dans la poussière
  function hangar(K) {
    if (Barres.H) return;
    var H = Barres.H = {}, L = [], c, e, k, o = new THREE.Object3D(), long = TRAVEES * PAS_Z, zc = AVANT + 2.6 - long / 2;
    for (c = -1; c < 2; c += 2) {
      for (e = 0; e < 7; e++) [-.62, .62].forEach(function (d) { L.push([.14, .2, long, c * ALLEE + d, S + .62 + e * ETAGE + .16, zc]); });
      for (k = 0; k <= TRAVEES; k++) [-1.25, 1.25].forEach(function (d) { L.push([.26, 7 * ETAGE + .6, .34, c * ALLEE + d, S + (7 * ETAGE + .6) / 2, AVANT + 2.62 - k * PAS_Z]); });
    }
    for (k = 0; k < 14; k++) L.push([26, .7, .4, 0, S + 27, 42 - k * 9]);   // les poutres du toit
    L.push([30, 26, .3, 0, S + 12, FOND - 1.4]);
    H.bois = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: .4, roughness: .6, transparent: true }), L.length);
    L.forEach(function (b, i) { o.position.set(b[3], b[4], b[5]); o.scale.set(b[0], b[1], b[2]); o.updateMatrix(); H.bois.setMatrixAt(i, o.matrix); }); H.bois.material.reflet = .5; H.bois.receiveShadow = true;
    // le béton : taches, joints, ligne peinte, flaques de lumière sous les lampes
    var ms = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, metalness: 0, roughness: .42, transparent: true, depthWrite: false }); ms.reflet = .22; H.un = { uBr: { value: Objets.bruit() }, uLampe: { value: new THREE.Color() } };
    ms.onBeforeCompile = function (s) { s.uniforms.uBr = H.un.uBr; s.uniforms.uLampe = H.un.uLampe;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBr;uniform vec3 uLampe;varying vec2 vM;')
        .replace('#include <color_fragment>', 'float t1=texture2D(uBr,vM*.035).r,t2=texture2D(uBr,vM*.21).r,t3=texture2D(uBr,vM*1.1).r;vec2 jo=abs(fract(vM/vec2(9.,9.)+.5)-.5)*9.;float jt=1.-smoothstep(.03,.09,min(jo.x,jo.y));' +
          'diffuseColor.rgb*=(.55+.9*t1*t2*2.)*(1.-.6*jt);float li=smoothstep(.16,.12,abs(abs(vM.x)-2.9))*smoothstep(.30,.46,t2*.6+t3*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.24,.05),li*.8);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+(t2-.5)*.5,.12,1.);')
        .replace('#include <emissivemap_fragment>', 'float zl=(fract((vM.y+4.5+4.5)/9.)-.5)*9.;float fl=exp(-((vM.x+2.8)*(vM.x+2.8)+zl*zl)*.16);totalEmissiveRadiance+=uLampe*fl*(diffuseColor.rgb*3.+.004);'); };
    H.sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 130), ms); H.sol.rotation.x = -Math.PI / 2; H.sol.position.set(0, S, -20); H.sol.renderOrder = 2; H.sol.receiveShadow = true;
    // les lampes : une cloche, une ampoule vive, un cône de lumière
    var cl = Objets.tourner([[.12, .9], [.2, .62], [.95, 0], [1.0, -.06]], 20), am = new THREE.CircleGeometry(.72, 20).rotateX(Math.PI / 2), co = new THREE.CylinderGeometry(.75, 5.2, 21, 24, 1, true).translate(0, -10.6, 0), n = 9;
    var bx = new THREE.MeshStandardMaterial({ color: 0x16181b, metalness: .5, roughness: .5, side: THREE.DoubleSide }); H.cloche = new THREE.InstancedMesh(cl, bx, n); H.ampoule = new THREE.InstancedMesh(am, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
    H.cone = new THREE.InstancedMesh(co, new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, b: H.un.uBr, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 n,v;varying float h;varying vec3 w;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;h=uv.y;w=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 n,v;varying float h;varying vec3 w;uniform vec3 c;uniform sampler2D b;uniform float t;void main(){float f=abs(dot(normalize(n),normalize(v)));float fu=.55+.9*texture2D(b,vec2(w.x*.05+w.z*.03,w.y*.04+t*.012)).r;gl_FragColor=vec4(c*f*f*pow(max(h,0.),1.7)*fu*smoothstep(4.,16.,length(v)),1.);}' }), n);
    for (k = 0; k < n; k++) { o.scale.set(1, 1, 1); o.position.set(LAMPES, S + 21.5, 27 - k * 9); o.updateMatrix(); H.cloche.setMatrixAt(k, o.matrix); H.ampoule.setMatrixAt(k, o.matrix); H.cone.setMatrixAt(k, o.matrix); }
    H.cone.renderOrder = 4; H.tout = [H.bois, H.sol, H.cloche, H.ampoule, H.cone]; H.tout.forEach(function (m) { m.frustumCulled = false; K.scene.add(m); });
    K.scene.fog = new THREE.FogExp2(0x000000, 0); H.lampe = new THREE.Color();
  }
  // present : 0 à 1 ; brume : densité ; couleurs de la brume et des lampes
  function eclairerHangar(t, present, densite, brume, lampe, force) {
    var H = Barres.H, v = present > .004; H.tout.forEach(function (m) { m.visible = v; }); Film.K.scene.fog.density = v ? densite * present : 0; if (!v) return; Film.K.scene.fog.color.set(brume);
    H.lampe.set(lampe); H.un.uLampe.value.copy(H.lampe).multiplyScalar(force * 1.6 * present); H.ampoule.material.color.copy(H.lampe).multiplyScalar(force * 3.2 * present); H.cone.material.uniforms.c.value.copy(H.lampe).multiplyScalar(force * .11 * present); H.cone.material.uniforms.t.value = t;
    H.bois.material.opacity = present; H.sol.material.opacity = .84 * present; H.cloche.visible = present > .6;
  }

  // ── LA BARRE CHARGÉE ──   axe x, centrée. Chaque sorte de disque est un seul dessin ; ce qu'on pose de neuf est peint en ocre.
  //    d : { avant, garde, plus, revient } (depart.js, `recharger`). Ce qu'on retire sort d'abord, du bout vers la butée ; puis le reste s'enfile, du plus gros au plus petit.
  function creer(K, d, reflet) {
    var B = { flexion: { value: new THREE.Vector2(0, 8) }, lots: [], plus: [] }, x = Objets.MANCHON + .004, x0 = x, sortes = {}, na = d.avant.length;
    d.avant.concat(d.plus).forEach(function (kg, i) { var t = Objets.TAILLE[kg] || Objets.TAILLE[5], pose = i - na, neuf = pose >= 0 && !d.revient[pose], cle = kg + (neuf ? 'p' : ''), s = sortes[cle] || (sortes[cle] = { kg: kg, neuf: neuf, places: [] });
      if (i === d.garde) x0 = x; if (!pose) x = B.contact = i === d.garde ? x : x0;
      [1, -1].forEach(function (c) { s.places.push({ x: c * (x + t[1] / 2), cote: c, rang: pose, sort: i >= d.garde && pose < 0 ? na - 1 - i : -1 }); }); x += t[1] + .004; });
    B.bout = x; if (B.contact === undefined) B.contact = x; B.nPlus = d.plus.length; B.nSort = d.avant.length - d.garde; B.rayon = rayon(d);
    function monter(leger) { var g = new THREE.Group(), m = new THREE.Mesh(Objets.corpsDeBarre(leger), Objets.acierTourne(B.flexion)); g.add(m);
      Object.keys(sortes).forEach(function (k) { var s = sortes[k], I = new THREE.InstancedMesh(Objets.corpsDe(s.kg, leger), Objets.fonteMoulee(s.kg, s.neuf), s.places.length); I.places = s.places; g.add(I); B.lots.push(I); });
      if (!leger) { B.colliers = new THREE.InstancedMesh(Objets.collier(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .38 }), 2); g.add(B.colliers); }
      g.traverse(function (o) { o.frustumCulled = false; }); return g; }
    B.g = Objets.ombres(monter(false)); K.scene.add(B.g); B.tout = [B.g];
    if (reflet) { B.r = monter(true); B.miroir = new THREE.Group(); B.miroir.scale.y = -1; B.miroir.add(B.r); K.scene.add(B.miroir); B.tout.push(B.miroir); }
    return B;
  }
  var O = new THREE.Object3D(), A = new THREE.Matrix4().makeRotationZ(-Math.PI / 2), M = new THREE.Matrix4();
  function hermite(a, va, b, vb, h, s) { var s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * h * va + (3 * s2 - 2 * s3) * b + (s3 - s2) * h * vb; }
  // le disque de plus : il arrive, se présente au bout du manchon, file dessus et claque. Rend [écart le long de la barre, hauteur, bascule, tour]
  function enfiler(t, pose, contact) {
    var bout = Objets.BOUT + .45 - contact, d = t - pose; if (d >= 0) return [.045 * Math.exp(-9 * d) * Math.abs(Math.sin(d * 24)), 0, 0, 0];
    if (d > -.5) { var s = 1 + d / .5; return [hermite(bout, -3.2, 0, -16, .5, s), 0, 0, -.5 * (1 - s) * (1 - s)]; }
    var k = Math.max(0, 1 + (d + .5) / .8); return [hermite(bout + 13, -30, bout, -3.2, .8, k), -2.6 * Math.pow(1 - k, 2), .5 * Math.pow(1 - k, 2), -.5 - 2.6 * (1 - k)];
  }
  // le disque qu'on retire : il glisse au bout du manchon, puis descend vers le sol, hors du chemin de ceux qui arrivent
  function retirer(t, depart, contact) {
    var bout = Objets.BOUT + .45 - contact, d = t - depart; if (d <= 0) return [0, 0, 0, 0];
    if (d < .45) { var s = d / .45; return [hermite(0, 0, bout, 7, .45, s), 0, 0, .5 * s]; }
    var k = Math.min(1, (d - .45) / .5); return k < 1 ? [bout + 3.5 * k + 5 * k * k, -9 * k * k, -.9 * k, .5 + k] : null;
  }
  // beaucoup de disques se suivent de plus près : l'échange garde la même durée, et le collier est serré avant que la barre parte
  var DUREE_RETRAIT = .95; function pasDe(n, pas) { return n > 1 ? Math.min(pas, 2 * pas / (n - 1)) : pas; } function pasRetrait(n) { return pasDe(n, .14); } function pasPose(n) { return pasDe(n, .17); }
  // l'heure du dernier choc : plus tard quand il faut d'abord retirer. `depart` : quand le premier disque sort
  function heureDuChoc(d, sans, depart) { var n = d.avant.length - d.garde; return n ? Math.max(sans, depart + DUREE_RETRAIT + pasRetrait(n) * (n - 1) + .55 + pasPose(d.plus.length) * (d.plus.length - 1)) : sans; }
  //  o : pos [x, y, z], cap (sens de l'axe), roulis, flexion, appui (où la barre est tenue), pose (heure du choc), retrait (quand le premier disque sort), serre (heure du collier)
  function placer(B, t, o) {
    B.tout.forEach(function (g) { g.visible = !!o; }); if (!o) return;
    var F = B.flexion.value.set(o.flexion || 0, o.appui || 8), pli = function (x) { return F.x * (F.y * F.y - x * x) / 81; };
    [B.g, B.r].forEach(function (g) { if (!g) return; g.position.set(o.pos[0], o.pos[1], o.pos[2]); g.rotation.set(0, o.cap, 0); }); if (B.r) B.miroir.position.y = 2 * S;
    function mettre(x, h, bascule, tour, i, I) { O.position.set(x, pli(x) + h, 0); O.rotation.set(0, 0, Math.atan(-2 * F.x * x / 81) + bascule); O.scale.set(1, 1, 1); O.updateMatrix(); M.makeRotationX(tour); O.matrix.multiply(M); if (I !== B.colliers) O.matrix.multiply(A); I.setMatrixAt(i, O.matrix); }
    B.lots.forEach(function (I) { I.places.forEach(function (p, i) { var e = p.sort >= 0 ? retirer(t, o.retrait + pasRetrait(B.nSort) * p.sort, Math.abs(p.x)) || [0, -400, 0, 0] : p.rang < 0 ? [0, 0, 0, 0] : enfiler(t, o.pose - pasPose(B.nPlus) * (B.nPlus - 1 - p.rang), Math.abs(p.x)); mettre(p.x + p.cote * e[0], e[1], e[2] * p.cote, Math.PI / 2 + (o.roulis || 0) + e[3], i, I); }); I.instanceMatrix.needsUpdate = true; });
    [1, -1].forEach(function (c, i) { var e = enfiler(t, o.serre, B.bout + .2); mettre(c * (B.bout + .2 + e[0]), e[1], e[2] * c, (o.roulis || 0) + e[3] - .5, i, B.colliers); }); B.colliers.instanceMatrix.needsUpdate = true; B.colliers.visible = t > o.serre - 1.6;
  }
  // LE SUPPORT : deux cadres de tube percé, leurs crochets, les barres de sécurité. `centre` : le milieu de la barre posée dessus ; `cap` : le sens de son axe
  var HAUTEUR = 10.6, MONTANT = 5.7;   // du sol à la barre, et du milieu au montant
  function support(K, centre, cap) {
    var b = Objets.boite, L = [], noir = 0x2a2b2f, h = 14.6, y0 = -HAUTEUR;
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
    var g = Objets.ombres(new THREE.Mesh(Objets.fondre(L), m)); g.frustumCulled = false; g.position.set(centre[0], centre[1], centre[2]); g.rotation.y = cap; K.scene.add(g); return g;
  }
  // deux cales au sol et leur reflet, sous une barre qui change de gros disques
  function cales(K, centre, cap) {
    var g = Objets.cales(centre[1] - S), m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .42 });
    return [1, -1].map(function (s) { var o = new THREE.Mesh(g, s > 0 ? m : Object.assign(m.clone(), { side: THREE.BackSide })); if (s > 0) Objets.ombres(o); o.frustumCulled = false; o.position.set(centre[0], s > 0 ? centre[1] : 2 * S - centre[1], centre[2]); o.scale.y = s; o.rotation.y = cap; K.scene.add(o); return o; });
  }
  // OÙ LA BARRE ATTEND, d'après le geste (`auSol`, annee-film.js) : au sol sur ses disques, sur deux cales quand ses gros disques changent, ou sur les crochets d'un support
  function hauteur(d) { return !d.auSol ? S + HAUTEUR : S + rayon(d) + (d.cales ? CALE : 0); }
  function attente(K, d, centre, cap) { return !d.auSol ? [support(K, centre, cap)] : d.cales ? cales(K, centre, cap) : []; }
  // un point de la barre, dans le monde
  function point(o, x) { return [o.pos[0] + Math.cos(o.cap) * x, o.pos[1], o.pos[2] - Math.sin(o.cap) * x]; }

  // ── LA MAGNÉSIE ──   une bouffée blanche au point de contact : des grains qui filent, un voile qui traîne
  function magnesie(K) {
    var n = 340, d = new Float32Array(n * 4), e = new Float32Array(n * 3), g = new THREE.BufferGeometry(), i; Formes.semer(77);
    for (i = 0; i < n; i++) { var voile = i % 5 === 0 ? 1 : 0; d.set([hasard() * 6.283, Math.pow(hasard(), 1.6), hasard(), voile], i * 4); e.set([i & 1, (hasard() - .5) * 2, hasard()], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(e, 3)); g.setAttribute('d', new THREE.BufferAttribute(d, 4));
    var P = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, x: { value: new THREE.Vector3() }, h: { value: 1 }, r: { value: 1 }, c: { value: new THREE.Color() }, m: { value: Objets.bruit() } },
      vertexShader: 'attribute vec4 d;uniform float t,h,r;uniform vec3 a,b,x;varying float o,vo,s;void main(){vec3 k=mix(a,b,position.x),e=normalize(cross(x,vec3(0.,1.,0.)));vec3 q=e*cos(d.x)+vec3(0.,1.,0.)*sin(d.x);vo=d.w;s=d.z*7.;' +
        'float f=1.-exp(-t*mix(5.5,2.4,vo));vec3 p=k+q*(r*(.55+.45*d.z)+f*mix(3.4,1.5,vo)*(.2+d.y))+x*(position.x>.5?-1.:1.)*position.y*f*mix(1.5,.8,vo);p.y+=f*.35*vo+t*.18*vo-(1.-vo)*t*t*.75;p.x+=sin(t*1.3+s)*.12*f;' +
        'o=exp(-t*mix(2.6,1.5,vo))*smoothstep(0.,.05,t)*mix(.75,.10,vo);vec4 w=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*w;gl_PointSize=min(h*mix(.018+.03*position.z*position.z,.8+1.7*f,vo)/-w.z,400.);}',
      fragmentShader: 'uniform vec3 c;uniform sampler2D m;varying float o,vo,s;void main(){vec2 q=gl_PointCoord-.5;float k=smoothstep(.5,.0,length(q));k*=mix(1.,smoothstep(.25,.75,texture2D(m,q*.35+s).r)*1.3,vo);gl_FragColor=vec4(c,o*k);}' }));
    P.frustumCulled = false; P.renderOrder = 5; K.scene.add(P); return P;
  }
  function souffler(P, t, choc, a, b, axe, rayon, couleur) { var d = t - choc, u = P.material.uniforms; P.visible = d > 0 && d < 3.2; if (!P.visible) return; u.t.value = d; u.a.value.fromArray(a); u.b.value.fromArray(b); u.x.value.fromArray(axe); u.r.value = rayon; u.h.value = Film.L()[1] * 1.1; u.c.value.set(couleur).multiplyScalar(1.1); }
  return { S: S, arene: arene, hangar: hangar, eclairerHangar: eclairerHangar, creer: creer, placer: placer, hauteur: hauteur, attente: attente, MONTANT: MONTANT, point: point, heureDuChoc: heureDuChoc, magnesie: magnesie, souffler: souffler };
})();

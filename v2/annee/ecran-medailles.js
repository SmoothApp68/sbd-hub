// TES MÉDAILLES : une grande pièce frappée devant nous, puis les autres en ondes autour d'elle ; le reste de l'année, en fonte, fait la paroi et les piles.
// Les disques arrivent bruts, se posent un à un de plus en plus vite, et la frappe en fait des médailles. Le compteur compte les frappes.
(function () {
  var vide = Formes.vide, poser = Formes.poser, mel = Formes.mel, hasard = Formes.hasard, N = Formes.N, ACIER = Formes.ACIER, NOIR = Formes.NOIR;
  var A = 28.3, B = 32, T0 = 30.7, T1 = 33.3, DEPART = 36;   // vol de la nuée, première et dernière frappe, départ vers l'écran suivant

  // une seule sorte de médaille : en or. `TETE` : le type qu'elle compte le plus, { n, quoi, titre, dit }, écrit par l'app ; rien si égalité ou trop peu
  var OR = [1, .63, .20], M = FAITS.medailles.total, TETE = FAITS.medailles.tete || null;
  // l'heure de la k-ième frappe : lente d'abord, puis une averse
  function heure(k) { return M < 2 ? T0 : T0 + (T1 - T0) * Math.pow(Math.log(1 + k) / Math.log(M), 1.15); }
  function posees(t) { var a = 0, b = M; while (a < b) { var m = (a + b) >> 1; if (heure(m) <= t) a = m + 1; else b = m; } return a; }

  // ── la coquille : une paroi creuse ; la plus belle devant, les autres en ondes autour d'elle, un groupe après l'autre ; la fonte continue les ondes ──
  var CHEF = .88, CY = .62, LARGE = 2.62, LOIN = 6.1, R = 3.1, FOND = -1.1;   // rayon de la reine, hauteur du centre des ondes, demi-largeur des médailles, dernière onde, creux de la paroi
  // un point de la paroi : u le long du mur, h la hauteur ; elle se referme sur les côtés et se couche un peu vers le haut, face à la lumière
  function paroi(u, h, s) { var a = u / R, v = -.02 * h * h, d = -.04 * h, l = Math.hypot(1, d); return { x: Math.sin(a) * R, y: h, z: FOND + R * (1 - Math.cos(a)) + v, s: s, n: [-Math.sin(a) / l, -d / l, Math.cos(a) / l] }; }
  function onde(j, s) { return CHEF * 1.07 + 1.3 * s + j * 2.07 * s; }
  function ouvre(r, s, large) { return r <= large ? 1.5708 + Math.asin(Math.max(-1, Math.min(1, (CY - s * 1.1) / r))) : Math.asin(large / r); }
  // les ondes sont complètes : on serre ou on desserre un peu
  function ranger(s) {
    var o = [], j = 0, n = M - 1, l = [], tot = 0, reste = n; if (n < 1) return o;
      while (tot < n) { var r = onde(j, s), c = Math.max(1, Math.floor(2 * ouvre(r, s, LARGE) * r / (2.14 * s)) + 1); l.push([c, 2 * ouvre(r, s, LARGE)]); tot += c; j++; }
      var d = l[l.length - 1][0]; if (l.length > 1 && n - (tot - d) < d * .3) { tot -= d; l.pop(); j--; }
      l.forEach(function (c, q) { var m = q === l.length - 1 ? reste : Math.round(c[0] * n / tot); reste -= m; o.push([m, c[1] / Math.max(1, (l.length > 1 || n > c[0] * .7 ? m : c[0]) - 1)]); });
    return o;
  }
  var plan;
  function coquille() {
    if (plan) return plan; var a = .03, b = .3, k, s; for (k = 0; k < 20; k++) { s = (a + b) / 2; if (onde(ranger(s).length - 1, s) <= LOIN) a = s; else b = s; } s = a;
    var L = ranger(s), J = L.length, P = [], F = [], reste = N - M, j, i, ici = function (r, a, t) { return paroi(Math.sin(a) * r, CY + Math.cos(a) * r, t); };
    var r = onde(0, s), t = s; for (j = 0; j < J || (reste > 0 && r < 11); j++) { var fer = j >= J, bord = 0, pas, m, p;
      if (!fer) { m = L[j][0]; pas = L[j][1]; bord = m * pas / 2 + pas * .5; for (i = 0; i < m; i++) P.push([0, j, ici(r, (i - (m - 1) / 2) * pas, s)]); }
      // la fonte prend la suite de l'onde, à gauche et à droite, puis toutes les ondes du dehors
      var fin = ouvre(r, t, 4.1); pas = 2.14 * t / r; for (i = fer ? (j & 1) * .5 * pas : bord; i <= fin && reste > 0; i += pas) [-1, 1].forEach(function (c) { if ((i === 0 && c > 0) || reste < 1) return; reste--; p = ici(r, c * i, t); p.fond = fer ? .3 + (j - J) * .10 : .3; p.x += p.n[0] * t * .15; p.y += p.n[1] * t * .15; p.z += p.n[2] * t * .15; F.push(p); });
      if (j + 1 >= J && t < .5) { r += 1.03 * t; t *= 1.09; r += 1.04 * t; } else r += 2.07 * t; }
    // ce qui déborde attend en piles sur le sol, de chaque côté : le premier plan
    var tas = []; for (j = 0; j < 40; j++) for (i = 0; i < 7; i++) [-1, 1].forEach(function (c) { var x = 1.95 + (i + (j & 1) * .5) * .92, z = 7.4 - j * .8; if (z > .6 || x > 4.6) tas.push([Math.abs(z - 5) + x * 1.5, c * (x + hasard() * .1), z + hasard() * .1, 3 + Math.floor(hasard() * 4 + Math.max(0, x - 2.2) * 7)]); });
    tas.sort(function (a, b) { return a[0] - b[0]; }).some(function (p, q) { var n = q === tas.length - 1 ? reste : Math.min(reste, p[3]); for (i = 0; i < n; i++) F.push({ x: p[1] + (hasard() - .5) * .03, y: .063 + i * .126, z: p[2] + (hasard() - .5) * .03, s: .42, n: [0, 1, 0], fond: .5 }); reste -= n; return reste < 1; });
    // l'ordre des poses : de la première onde à la dernière, mais jamais au cordeau
    P.forEach(function (p) { p[0] = p[1] + hasard() * 1.7; }); var Q = P.slice(0, M - 1).sort(function (a, b) { return a[0] - b[0]; });
    plan = { P: [{ x: 0, y: 0, z: 0, s: CHEF, n: [0, .1, 1] }].concat(Q.map(function (p) { return p[2]; })), F: F, s: s }; return plan;
  }

  // la forme de la nuée : la fonte fait les colonnes ; les disques des médailles s'y réduisent à rien, car la frappe les reprend (voir creer)
  var DISQUE = [], GRAIN = [];   // le disque de la nuée qui devient la k-ième médaille, et son grain de hasard
  function tournesol() {
    var al = Formes.aleas(), i, k, j; Formes.semer(11); var f = vide(), G = coquille(), ordre = Array.from({ length: N }, function (x, i) { return i; }).sort(function (a, b) { return al[4 * a] - al[4 * b]; });
    // chaque médaille prend un disque qui arrive juste avant son heure
    var libre = new Uint8Array(N).fill(1), m = Math.min(M, N); j = 0;
    for (k = 0; k < m; k++) { var r = ((heure(k) - .6 - A) / (B - A) - .58) / .42; while (j < N - (m - k) && al[4 * ordre[j]] < r) j++; DISQUE[k] = ordre[j]; libre[ordre[j]] = 0; j++; var p = G.P[k]; var o = attente(DISQUE[k], al, GRAIN[k] = hasard()); poser(f, ordre[j - 1], p.x + o[0], p.y + o[1], p.z + o[2], .002, 0, .4, 1, ACIER, 0); }
    // la fonte : les piles du premier plan, puis les ondes du dehors, l'une après l'autre
    var fer = ordre.filter(function (i) { return libre[i]; }), F = G.F.filter(function (c) { return c.n[1] === 1; }).concat(G.F.filter(function (c) { return c.n[1] !== 1; }));
    F.forEach(function (c, n) { var i = fer[n]; if (i !== undefined) poser(f, i, c.x, c.y, c.z, c.s, c.n[0] + (hasard() - .5) * .03, c.n[1] + (hasard() - .5) * .03, c.n[2] + .001, mel(mel(NOIR, ACIER, .15 + hasard() * .6), [.006, .006, .008], Math.min(.95, c.fond)), 0); });
    return f;
  }

  // ── le coin de frappe : couronne de laurier, barre chargée, année, listel perlé ──  rouge et vert : pente ; bleu : relief ; alpha : creux
  function coin() {
    var T = 1024, c = document.createElement('canvas'); c.width = c.height = T; var g = c.getContext('2d', { willReadFrequently: true }), i, k;
    g.fillStyle = '#000'; g.fillRect(0, 0, T, T); g.translate(T / 2, T / 2); g.globalCompositeOperation = 'lighten'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var gris = function (v) { v = Math.round(v * 255); return 'rgb(' + v + ',' + v + ',' + v + ')'; };
    // un volume en biseau : la même forme, de plus en plus étroite et de plus en plus haute
    var biseau = function (haut, large, trace) { for (var k = 0; k <= 9; k++) { var u = k / 9; g.fillStyle = g.strokeStyle = gris(haut * Math.sin(u * 1.5708)); g.lineWidth = Math.max(.01, large * (1 - u)); trace(); } };
    biseau(1, 26, function () { g.beginPath(); g.arc(0, 0, 484, 0, 7); g.lineWidth += 14; g.stroke(); });
    for (i = 0; i < 84; i++) { var a = i / 84 * 6.28318, r = 440; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); for (k = 0; k < 6; k++) { g.fillStyle = gris(.62 * Math.sqrt(1 - Math.pow(1 - (k + 1) / 6, 2))); g.beginPath(); g.arc(0, 0, 11 * (1 - k / 6), 0, 7); g.fill(); } g.restore(); }
    // le laurier : deux branches qui montent du bas, feuilles par paires
    [-1, 1].forEach(function (c) { var R = 330;
      biseau(.4, 9, function () { g.beginPath(); g.arc(0, 0, R, 1.5708 - c * .1, 1.5708 - c * 2.45, c > 0); g.lineWidth += 5; g.stroke(); });
      for (var n = 0; n < 13; n++) [-1, 1].forEach(function (d) { var a = 1.5708 - c * (.2 + n * .178), L = 74 - n * 2, l = 21 - n * .4; g.save(); g.translate(Math.cos(a) * R, Math.sin(a) * R); g.rotate(a - c * (1.5708 + d * .52)); g.translate(L * .52, 0);
        for (var k = 0; k < 8; k++) { var u = k / 7, e = 1 - u * .96; g.fillStyle = gris(.22 + .6 * Math.sqrt(1 - e * e)); g.beginPath(); g.moveTo(-L * .5 * e, 0); g.quadraticCurveTo(-L * .05, -l * 1.5 * e, L * .56 * e, 0); g.quadraticCurveTo(-L * .05, l * 1.5 * e, -L * .5 * e, 0); g.fill(); }
        g.globalCompositeOperation = 'source-over'; g.strokeStyle = gris(.42); g.lineWidth = 3; g.beginPath(); g.moveTo(-L * .42, 0); g.lineTo(L * .42, 0); g.stroke(); g.globalCompositeOperation = 'lighten'; g.restore(); }); });
    // la barre, vue de face, et l'année dessous
    var bloc = function (x, y, l, h, z, b) { biseau(z, b, function () { g.beginPath(); g.rect(x - l / 2, y - h / 2, l, h); g.stroke(); g.fill(); }); };
    bloc(0, -46, 430, 15, .55, 10); [-1, 1].forEach(function (c) { bloc(c * 122, -46, 30, 196, 1, 16); bloc(c * 160, -46, 24, 150, .9, 14); bloc(c * 190, -46, 16, 98, .8, 12); });
    g.font = '800 150px "Barlow Condensed"'; biseau(.95, 12, function () { g.strokeText(FAITS.an, 0, 142); g.fillText(FAITS.an, 0, 142); });
    var d = g.getImageData(0, 0, T, T).data, h = new Float32Array(T * T), tmp = new Float32Array(T * T); for (i = 0; i < T * T; i++) h[i] = d[4 * i] / 255;
    // flou en moyenne glissante, dans un sens puis dans l'autre
    function flou(s, o, r, pas, ligne) { var q = 1 / (2 * r + 1); for (var y = 0; y < T; y++) { var b = y * ligne, v = 0, x; for (x = -r; x <= r; x++) v += s[b + Math.max(0, Math.min(T - 1, x)) * pas]; for (x = 0; x < T; x++) { o[b + x * pas] = v * q; v += s[b + Math.min(T - 1, x + r + 1) * pas] - s[b + Math.max(0, x - r) * pas]; } } }
    flou(h, tmp, 2, 1, T); flou(tmp, h, 2, T, 1); flou(h, tmp, 1, 1, T); flou(tmp, h, 1, T, 1);
    var large = new Float32Array(T * T); flou(h, tmp, 13, 1, T); flou(tmp, large, 13, T, 1);
    var o = new Uint8Array(T * T * 4); for (var y = 0; y < T; y++) for (var x = 0; x < T; x++) { i = y * T + x; var gx = h[y * T + Math.min(T - 1, x + 1)] - h[y * T + Math.max(0, x - 1)], gy = h[Math.max(0, y - 1) * T + x] - h[Math.min(T - 1, y + 1) * T + x], j = 4 * ((T - 1 - y) * T + x);
      o[j] = 127.5 + Math.max(-1, Math.min(1, gx * 6)) * 127; o[j + 1] = 127.5 + Math.max(-1, Math.min(1, gy * 6)) * 127; o[j + 2] = h[i] * 255; o[j + 3] = Math.max(0, Math.min(1, .5 + (h[i] - large[i]) * 1.3)) * 255; }
    var t = new THREE.DataTexture(o, T, T); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
  }

  // ── les médailles : la même trajectoire que la nuée (son propre code), puis la chute, la pose et la frappe ──
  var EP = .1, US = { uSens: { value: 0 }, uCoin: { value: null }, uTri: { value: 0 }, uSeuil: { value: 99 } };
  function piece(seg) {
    var h = EP, pr = [[0, h], [.965, h], [1, h * .66], [1, -h * .66], [.965, -h], [0, -h]].reverse().map(function (p) { return new THREE.Vector2(p[0], p[1]); }), l = new THREE.LatheGeometry(pr, seg).toNonIndexed(), g = new THREE.InstancedBufferGeometry(), p = l.attributes.position, o = [];
    for (var i = 0; i < p.count; i += 3) { var a = [0, 1, 2].map(function (k) { return new THREE.Vector3().fromBufferAttribute(p, i + k); }); if (new THREE.Triangle(a[0], a[1], a[2]).getArea() > 1e-7) a.forEach(function (v) { o.push(v.x, v.y, v.z); }); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o), 3)); return g;
  }
  var SOMMET = 'attribute vec4 aM,aF;uniform float uSens,uTri,uSeuil;varying vec3 vL,vU,vV,vA,vM,vFer;varying float vFr,vGr;' +
    'void medaille(){placer();float mq=uSens<.5?pp:1.-pp,dt=uT-aM.w,av=1.-uSens;' +
    // la chute (accélérée), puis un petit rebond
    'float u=clamp(dt/.55+1.,0.,1.),b=max(dt,0.);pi-=vec3((aF.w-.5)*3.,7.+2.*aR.z,3.+2.*aR.y)*mix(1.-smoothstep(0.,.5,pp),u*u,av);' +
    'pi.z+=av*step(0.,dt)*aP1.w*.5*abs(sin(b*13.))*exp(-b*8.);' +
    'vFr=clamp(dt/.34,0.,1.)*(1.-uSens*smoothstep(.12,.7,pp));vM=aM.rgb*(1.-.88*uTri*step(uSeuil,aM.w));vFer=aF.rgb;' +
    // la grande médaille repart vers nous, par-dessus la paroi, au lieu de la traverser
    'pi+=uSens*step(.6,aP0.w)*vec3(0.,12.,24.)*4.*pp*(1.-pp);vGr=aF.w;' +
    'gros=ec*mix(.72,1.,smoothstep(0.,.12,mq));ep=mix(1.55,1.,mq*mq);}';
  function brancher(s, K) {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '@');
    K.nuee.customDepthMaterial.onBeforeCompile(s); Object.keys(US).forEach(function (k) { s.uniforms[k] = US[k]; });
    s.vertexShader = s.vertexShader.replace('void main() {', 'float gros,ep;' + SOMMET + 'void main() {');
  }
  function metal(K) {
    var m = new THREE.MeshStandardMaterial({ metalness: 1, roughness: .3 }); m.reflet = 1.25;
    m.onBeforeCompile = function (s) { brancher(s, K);
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'medaille();vL=position;vA=normalMatrix*tourne(vec3(0.,1.,0.));vU=normalMatrix*tourne(vec3(1.,0.,0.));vV=normalMatrix*tourne(vec3(0.,0.,1.));vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('@', 'vec3 transformed=pi+tourne(position*vec3(1.,ep,1.))*gros;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCoin;varying vec3 vL,vU,vV,vA,vM,vFer;varying float vFr,vGr;')
        .replace('#include <color_fragment>', 'float ry=length(vL.xz),cote=vL.y>=0.?1.:-1.;bool plat=abs(vL.y)>.0661;vec4 co=texture2D(uCoin,vec2(vL.x*cote,-vL.z)*.5+.5);float px=max(fwidth(vL.x),fwidth(vL.z)),loin=smoothstep(.02,.10,px);' +
          'if(!plat)co=vec4(.5,.5,.6,.62);float fr=smoothstep(0.,.22,vFr*1.25-ry),chaud=fr*(1.-fr)*4.;' +
          'float creux=smoothstep(.22,.60,co.a);vec3 noble=vM*(.93+.14*vGr)*mix(vec3(.20,.15,.12),vec3(1.),creux);diffuseColor.rgb=mix(vFer*.45+.012,noble,fr);')
        // le champ est poli, le relief est satiné, comme une frappe de concours
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.52,mix(.17,.36,smoothstep(.05,.4,co.b))+.08*loin+.05*(vGr-.5),fr);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(.6,1.,fr);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec2 dr=vL.xz/max(ry,1e-3);vec3 rad=vU*dr.x+vV*dr.y,X=vU*cote,Y=-vV;rad/=max(length(rad),1e-4);vec2 pe=(co.rg*2.-1.)*mix(.25,1.,fr);' +
          'vec3 normal;if(plat)normal=normalize(vA*cote-(X*pe.x+Y*pe.y)*1.5+rad*(.10*ry*ry+smoothstep(.955,.985,ry)));else normal=normalize(rad+vA*vL.y*4.+cross(vA,rad)*.35*sin(atan(vL.z,vL.x)*120.)*(1.-loin));vec3 nonPerturbedNormal=normal;')
        // l'éclat garde la couleur de son métal, jamais un blanc brûlé
        .replace('#include <aomap_fragment>', 'reflectedLight.directSpecular=min(reflectedLight.directSpecular,diffuseColor.rgb*1.8);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=mix(vM,vec3(1.,.62,.25),.5)*chaud*1.6;');
    };
    var d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    d.onBeforeCompile = function (s) { brancher(s, K); s.vertexShader = s.vertexShader.replace('@', 'medaille();vec3 transformed=pi+tourne(position*vec3(1.,ep,1.))*gros;'); };
    m.ombre = d; return m;
  }
  // la face vers n, le motif toujours droit
  var bX = new THREE.Vector3(), bZ = new THREE.Vector3(), bM = new THREE.Matrix4();
  function debout(q, n) { bZ.set(0, -1, 0).addScaledVector(n, n.y).normalize(); bX.crossVectors(n, bZ); return q.setFromRotationMatrix(bM.makeBasis(bX, n, bZ)); }
  function creer(K) {
    this.mur = mur(K); if (TETE) US.uSeuil.value = heure(TETE.n) - 1e-4;
    K.frappes = []; for (var f = 0, pas = 1; f < M && K.frappes.length < 28; f += pas, pas *= 1.17) K.frappes.push(heure(Math.floor(f)));
    US.uCoin.value = coin(); var G = coquille(), al = Formes.aleas(); K.reine = { t: T0, r: G.P[0].s, c: [0, G.P[0].s * G.P[0].n[2] / Math.hypot(G.P[0].n[0], G.P[0].n[1], G.P[0].n[2]), 0], o: attente(DISQUE[0], al, GRAIN[0]) };
    var ar = Film.F.arene, mat = metal(K), E = this.pieces = [], q = new THREE.Quaternion(), v = new THREE.Vector3(); Formes.semer(77);
    var pres = Math.min(M, 24), seg = Math.max(10, Math.min(26, Math.floor(40000 / (8 * M))));
    [[0, pres, 56], [pres, M, seg], [0, 1, 56]].forEach(function (l, miroir) { miroir = miroir === 2; var n = l[1] - l[0]; if (n <= 0) return; var g = piece(l[2]), D = {}; ['P', 'Q', 'p', 'q', 'aR', 'aM', 'aF'].forEach(function (c) { D[c] = new Float32Array(n * 4); });
      for (var i = 0; i < n; i++) { var k = i + l[0], d = DISQUE[k % DISQUE.length], c = G.P[k], m = OR, e = 4 * i, z, gr = GRAIN[k % DISQUE.length], o = attente(d, al, gr);
        // plaquée à la paroi, chacune à peine de travers : c'est ce qui fait courir les éclats
        v.set(c.n[0] + (k ? (hasard() - .5) * .1 : 0), c.n[1] + (k ? (hasard() - .5) * .08 : 0), c.n[2]).normalize(); debout(q, v);
        D.P.set(k ? [c.x + c.n[0] * c.s * .13, c.y + c.n[1] * c.s * .13, c.z + c.n[2] * c.s * .13, c.s] : [0, c.s * v.z + .004, 0, c.s], e); for (z = 0; z < 3; z++) D.P[e + z] += o[z]; D.Q.set([q.x, q.y, q.z, q.w], e);
        for (z = 0; z < 4; z++) { D.p[e + z] = ar.p[4 * d + z]; D.q[e + z] = ar.q[4 * d + z]; D.aR[e + z] = al[4 * d + z]; }
        D.aM.set([m[0], m[1], m[2], heure(k)], e); D.aF.set([ar.c[4 * d], ar.c[4 * d + 1], ar.c[4 * d + 2], gr], e); }
      Object.keys(D).forEach(function (c) { D[c] = new THREE.InstancedBufferAttribute(D[c], 4); }); ['aR', 'aM', 'aF'].forEach(function (c) { g.setAttribute(c, D[c]); }); g.instanceCount = n;
      var o = new THREE.Mesh(g, mat); o.customDepthMaterial = mat.ombre; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.D = D; o.sens = -1; if (miroir) { o.scale.y = -1; o.position.y = -.03; o.castShadow = o.receiveShadow = false; } K.scene.add(o); E.push(o); });
  }
  // avant sa chute, chaque disque attend au-dessus du cadre : la même place pour la nuée et pour la médaille
  function attente(d, al, g) { return [(g - .5) * 3, 7 + 2 * al[4 * d + 2], 3 + 2 * al[4 * d + 1]]; }
  function mur(K) {
    var g = new THREE.PlaneGeometry(1, 1, 40, 24), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var c = paroi(p.getX(i) * 9.2, (p.getY(i) + .5) * 14 - .03, 1); p.setXYZ(i, c.x, c.y - .06, c.z - .10); g.attributes.uv.setXY(i, .5 + p.getX(i) / 6.4, .5 + (c.y - CY) / 6.4); } g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x121316, metalness: .6, roughness: .5, side: THREE.DoubleSide, transparent: true, emissive: 0xff8a2a, emissiveMap: K.rond })); m.receiveShadow = true; K.scene.add(m); return m;
  }
  function animer(t, K) {
    var g = this.mur, q = K.doux(K.part(t, 29.5, 30.5)) * (1 - K.doux(K.part(t, 36.1, 37))); g.visible = q > .001; g.material.opacity = q;
    // la fonte n'est plus qu'un décor : ses moyeux et ses lettres s'éteignent pendant que les médailles s'allument
    if (q > 0) { var z = K.part(t, 31, 32.6) * (1 - K.part(t, 36, 36.8)); K.U.uAcier.value = 1 - .8 * z; K.U.uLet.value = 1 - .6 * z; }
    // la paroi rougeoie derrière la reine : un coup à sa frappe, puis une braise
    g.material.emissiveIntensity = t < T0 ? .02 + .12 * K.doux(K.part(t, 30.42, 30.66)) : .5 * Math.exp(-3 * (t - T0)) + .14 * Math.exp(-3 * (t - T0)) + .17 * K.doux(K.part(t, T0, 33.5));
    US.uTri.value = TETE ? K.doux(K.part(t, 34.1, 34.7)) * (1 - K.part(t, 36, 36.4)) : 0;
    var part = t >= DEPART ? 1 : 0; US.uSens.value = part;
    this.pieces.forEach(function (o) { o.visible = t > A && t < 37.7; if (o.scale.y < 0) o.position.y = -.03 - 4 * K.doux(K.part(t, 35.97, 36.15)); if (o.sens === part) return; o.sens = part; var g = o.geometry, D = o.D;
      g.setAttribute('aP0', part ? D.P : D.p); g.setAttribute('aQ0', part ? D.Q : D.q); g.setAttribute('aP1', part ? D.p : D.P); g.setAttribute('aQ1', part ? D.q : D.Q); });
  }
Film.ecran({
  cle: 'medailles', nom: 'Tes médailles', de: 29.2, a: 36.4, photo: 35.6,
  prises: [
    [29.8, .3, 2.1, 6.4, 0, 1.6, -1, 44], [30.7, -.7, 1.2, 4.9, 0, 1.0, 0, 42], [31.5, .5, 1.6, 5.8, 0, 1.05, 0, 42], [33.7, 1.1, 4.5, 15, 0, 3.55, -1, 42], [35.8, -.5, 4.9, 15.7, 0, 3.75, -1, 42]],
  fonds: [
    [30.6, 0x07080b, 0x030304, 0xc9772a, 0, .3, .45, 0], [36, 0x07080b, 0x030304, 0xc9772a, 0, .3, .45, 0]],
  // la clé passe de gauche à droite : le reflet court sur toute la coquille
  lumieres: [[30.4, 1, 1, .93, .82, 3.2, -7, 8, 7, 2.4, .8, .7, 0, .5, 4.5], [33.5, 1, 1, .93, .82, 3.2, -9, 6, 5, 2.4, .85, .45, 0, .3, 7], [35.8, 1, 1, .93, .82, 3.2, 3.5, 5, 9, 2.4, .85, .45, 0, .3, 7]],
  nuee: [[30.4, .5, .48], [35.8, .5, .48]],
  passages: [['arene', 'tournesol', A, B, .7, 1.1]],
  sol: function (t, K) { return [-.015, K.part(t, 30, 30.6) * (1 - K.part(t, 36, 36.6))]; },
  formes: { tournesol: tournesol }, tours: { tournesol: function () { return [0, 0, 0]; } },
  creer: creer, animer: animer,
  mots: function (t, dit, K) {
    dit(30.5, 36.3, .1, 42, 'Tes médailles', K.DOUX, 'Barlow', 500); dit(T0, 36.3, .188, 236, K.fr(posees(t))); dit(32.1, TETE ? 34 : 36.3, .905, 50, FAITS.medailles.titre + ' ' + FAITS.au, K.BLANC, 'Barlow', 600);
    if (TETE) { dit(34.2, 36.3, .868, 46, TETE.quoi, K.BLANC, 'Barlow', 600); dit(34.5, 36.3, .908, 84, TETE.titre, K.OCRE); dit(34.7, 36.3, .94, 46, TETE.dit, K.BLANC, 'Barlow', 500); } }
});

})();

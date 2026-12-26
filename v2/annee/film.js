// LE FILM : tout est une fonction du temps. dessiner(t) rend l'image de l'instant t, en direct comme à l'export : la vidéo est l'écran, image par image.
// Le cœur tient ce qui est commun (la nuée, le ciel, le sol, la caméra, l'image). Chaque écran vit dans ecrans/<cle>.js et s'inscrit par Film.ecran({...}).
var Film = (function () {
  var DUREE = 54, ECRANS = [], CHAPITRES = [], CHOCS = [], PASSAGES = [], FONDS = [], PRISES = [], LUMIERES = [], NUEE = [];
  var F = {}, R, scene, cam, U, nuee, geo, cle, contre, courant = -1, W = 2, H = 2, regard = { x: 0, y: 0 }, K = {};
  var lerp = function (a, b, t) { return a + (b - a) * t; }, borne = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var part = function (t, a, b) { return borne((t - a) / (b - a)); };
  var doux = function (x) { return x * x * (3 - 2 * x); }, sortie = function (x) { return 1 - Math.pow(1 - x, 3); }, entree = function (x) { return x * x * x; };
  var ES = 'precision highp float;';
  function fr(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f'); }

  // ── les écrans : chacun apporte ses formes, sa part de caméra, de ciel, de lumière, ses mots et ses objets ──
  function ecran(e) {
    ECRANS.push(e); if (e.nom) CHAPITRES.push({ cle: e.cle, nom: e.nom, de: e.de, a: e.a, photo: e.photo });
    [[CHOCS, 'chocs'], [PASSAGES, 'passages'], [FONDS, 'fonds'], [PRISES, 'prises'], [LUMIERES, 'lumieres'], [NUEE, 'nuee']].forEach(function (x) { (e[x[1]] || []).forEach(function (l) { x[0].push(l); }); x[0].sort(function (a, b) { var i = x[1] === 'passages' ? 2 : 0; return a[i] - b[i]; }); });
  }
  // une courbe sans à-coup ni dépassement, qui passe par toutes les lignes [t, v1, v2, …], d'un écran à l'autre
  function courbe(L, t, n) {
    var i = 0, m = L.length; while (i < m - 2 && t > L[i + 1][0]) i++; var a = L[i], b = L[i + 1], z = L[Math.max(0, i - 1)], c = L[Math.min(m - 1, i + 2)], h = b[0] - a[0], s = borne((t - a[0]) / h), o = [];
    for (var k = 1; k < n; k++) { var ma = i ? (b[k] - z[k]) / (b[0] - z[0]) : 0, mb = i < m - 2 ? (c[k] - a[k]) / (c[0] - a[0]) : 0, d = (b[k] - a[k]) / h; if (d * ma <= 0) ma = 0; if (d * mb <= 0) mb = 0; ma = Math.sign(ma) * Math.min(Math.abs(ma), 3 * Math.abs(d)); mb = Math.sign(mb) * Math.min(Math.abs(mb), 3 * Math.abs(d));
      var s2 = s * s, s3 = s2 * s; o.push((2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * h * ma + (-2 * s3 + 3 * s2) * b[k] + (s3 - s2) * h * mb); }
    return o;
  }

  // ── la nuée : une géométrie simple, et le relief (moyeu, creux, rebord, gorge) calculé au pixel ──
  var EP = .15;   // demi-épaisseur d'un disque de rayon 1 : un vrai disque de 45 cm fait 6 à 7 cm
  function facettes(leger) {
    var h = EP, pr = [[.125, h], [.955, h], [1, h * .62], [1, -h * .62], [.955, -h], [.125, -h], [.125, h]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var b = new THREE.LatheGeometry(pr.reverse(), leger ? 12 : 24).toNonIndexed(); geo.setAttribute('position', b.attributes.position);
  }
  var NUEE_COMMUN = 'attribute vec4 aP0,aP1,aQ0,aQ1,aC0,aC1,aR;attribute float aG;uniform float uP,uT,uTour,uDes,uVie,uRemplit,uFonte;uniform vec2 uGarde;uniform vec4 uQA,uQB;uniform vec3 uCam,uAxe;' +
    'vec3 tq(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}' +
    'float ec,pp;vec3 pi;vec3 ax;float an;' +
    'vec3 rot(vec3 v){v=v*cos(an)+cross(ax,v)*sin(an)+ax*dot(ax,v)*(1.-cos(an));return v;}' +
    'vec3 tourne(vec3 v){return rot(mix(tq(uQA,tq(aQ0,v)),tq(uQB,tq(aQ1,v)),pp));}' +
    'void placer(){float d=aR.x*.42;float p=clamp((uP-d)/.58,0.,1.);p=p*p*p*(p*(p*6.-15.)+10.);pp=p;float m=4.*p*(1.-p);' +
    'vec3 pa=tq(uQA,aP0.xyz),pb=tq(uQB,aP1.xyz);pi=mix(pa,pb,p);' +
    'float w=uTour*(.55+aR.y*.9)*m;pi.xz=mat2(cos(w),sin(w),-sin(w),cos(w))*pi.xz;' +
    'pi+=uDes*m*vec3(sin(pi.y*.7+aR.z*6.28+uT),cos(pi.x*.6+aR.w*6.28+uT*.8),sin(pi.x*.5+pi.y*.4+aR.y*6.28))*(.4+aR.z*1.2);' +
    'pi.y+=uVie*sin(uT*1.6+pi.x*.32+pi.z*.21)*.22;' +
    'ec=mix(aP0.w,aP1.w,p)*step(aR.w,uRemplit);if(uFonte>0.){float fo=smoothstep(0.,1.,uFonte*1.6-aR.z*.6)*(1.-(abs(aG)<.5?uGarde.x:abs(aG-1.)<.5?uGarde.y:0.));ec*=1.-fo;}ax=normalize(aR.yzw-.5+.001);an=6.28318*floor(1.+aR.x*2.99)*p;' +
    // en vol, personne ne passe devant l'objectif : la nuée s'écarte autour de lui, comme un tunnel
    'vec3 dc=pi-uCam;float zc=dot(dc,uAxe);vec3 sc=dc-uAxe*zc;float ls=dot(sc,sc)+1e-6,be=(ec*1.3+max(zc,0.)*.17)*(1.-smoothstep(4.,13.,zc/max(ec,.05)))*smoothstep(0.,.12,m);pi+=sc*(sqrt(1.+be*be/ls)-1.);}';
  // la gravure commune des disques de la nuée : TRAINBASE en haut, 20 KG en bas, moulés entre le moyeu et la jante
  function gravure() {
    var c = document.createElement('canvas'); c.width = c.height = 512; var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 66px "Barlow Condensed"'; Objets.texteCourbe(g, 'TRAINBASE', 142, 0, true); g.font = '800 84px "Barlow Condensed"'; g.font = '800 ' + (FAITS.gravure.length > 5 ? 72 : 84) + 'px "Barlow Condensed"'; Objets.texteCourbe(g, FAITS.gravure, 142, 0, false);
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function creerNuee() {
    geo = new THREE.InstancedBufferGeometry(); facettes(false);
    geo.instanceCount = Formes.N; geo.setAttribute('aR', new THREE.InstancedBufferAttribute(Formes.aleas(), 4)); geo.setAttribute('aG', new THREE.InstancedBufferAttribute(Formes.groupes, 1));
    Object.keys(F).forEach(function (k) { var f = F[k]; f.ap = new THREE.InstancedBufferAttribute(f.p, 4); f.aq = new THREE.InstancedBufferAttribute(f.q, 4); f.ac = new THREE.InstancedBufferAttribute(f.c, 4); });
    U = K.U = { uP: { value: 0 }, uT: { value: 0 }, uTour: { value: 0 }, uDes: { value: 0 }, uQA: { value: new THREE.Vector4(0, 0, 0, 1) }, uQB: { value: new THREE.Vector4(0, 0, 0, 1) }, uG: { value: new Float32Array(8) }, uCorps: { value: 0 }, uVie: { value: 0 }, uRemplit: { value: 1 }, uFonte: { value: 0 }, uGarde: { value: new THREE.Vector2() }, uMR: { value: new THREE.Vector2(.45, .5) }, uLet: { value: 1 }, uAcier: { value: 1 }, uCoule: { value: 0 }, uGrav: { value: gravure() }, uCam: { value: new THREE.Vector3() }, uAxe: { value: new THREE.Vector3(0, 0, -1) } };
    var m = new THREE.MeshStandardMaterial({ metalness: .82, roughness: .34 });
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + NUEE_COMMUN + 'uniform float uCorps;uniform float uG[8];varying vec4 vC;varying vec3 vL,vA,vU,vV;varying float vH;')
        .replace('#include <beginnormal_vertex>',
          'placer();vec4 col=mix(aC0,aC1,pp);float g=1.;if(aG>-.5){int k=int(aG+.5);for(int i=0;i<8;i++)if(i==k)g=uG[i];}' +
          'col.rgb*=mix(1.,.35+.65*g,uCorps*step(-.5,aG));col.a*=mix(1.,g*g*2.2,uCorps*step(-.5,aG));vC=col;vL=position;vH=aR.w;' +
          'vA=normalize(normalMatrix*(tourne(vec3(0.,1.,0.))+1e-5));vU=normalMatrix*tourne(vec3(1.,0.,0.));vV=normalMatrix*tourne(vec3(0.,0.,1.));vec3 objectNormal=tourne(vec3(0.,1.,0.))+1e-5;')
        .replace('#include <begin_vertex>', 'vec3 transformed=pi+tourne(position)*ec;');
      // le relief se calcule au pixel : voile creusé, jante, moyeu d'acier, lettres moulées
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uMR;uniform sampler2D uGrav;varying vec4 vC;varying vec3 vL,vA,vU,vV;varying float vH;' +
        'float bosse(float r,float a,float b,float l){return smoothstep(a-l,a+l,r)*(1.-smoothstep(b-l,b+l,r));}')
        .replace('#include <color_fragment>', 'float ry=length(vL.xz),fl=max(fwidth(ry),.010),loin=1.-smoothstep(.10,.32,fl);float cote=vL.y>=0.?1.:-1.;bool plat=abs(vL.y)>' + (.62 * .15 + .001).toFixed(4) + '&&ry>.126;' +
          'vec2 gu=vec2(vL.x*cote,-vL.z)*.5+.5;float px=1./512.;float gr=0.,gx=0.,gz=0.;if(plat){gr=texture2D(uGrav,gu).r;gx=texture2D(uGrav,gu+vec2(px*2.,0.)).r-texture2D(uGrav,gu-vec2(px*2.,0.)).r;gz=texture2D(uGrav,gu+vec2(0.,px*2.)).r-texture2D(uGrav,gu-vec2(0.,px*2.)).r;}' +
          'float creux=bosse(ry,.31,.80,fl)*float(plat),moyeu=(1.-smoothstep(.235-fl,.235+fl,ry));if(!plat)moyeu=ry<.2?1.:0.;' +
          'float coin=bosse(ry,.27,.345,fl)+bosse(ry,.745,.81,fl);' +
          'vec3 fonte=vC.rgb*(.88+.24*vH);fonte*=mix(1.,.62,creux)*(1.-.45*coin*float(plat)*loin);fonte=mix(fonte,min(vC.rgb*2.6+vec3(.05,.045,.035),vec3(1.)),gr*uLet*loin);' +
          'diffuseColor.rgb=mix(fonte,vec3(.62,.64,.67),moyeu*uAcier);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(uMR.y+(vH-.5)*.12+.10*creux-.10*gr*uLet,.08,1.),.26,moyeu*uAcier);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(uMR.x,1.,moyeu*uAcier);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec2 dr=vL.xz/max(ry,1e-3);vec3 rad=vU*dr.x+vV*dr.y;rad/=max(length(rad),1e-4);' +
          'float pente=(bosse(ry,.30,.35,fl)*.75-bosse(ry,.76,.81,fl)*.75-bosse(ry,.215,.245,fl)*-.6+bosse(ry,.0,.15,fl)*-.7)*loin;' +
          'vec3 normal;if(plat){float jante=smoothstep(.90,1.0,ry);normal=normalize(vA*cote+rad*(pente+jante*1.0)-(vU*gx*cote-vV*gz)*1.6*uLet*loin);}else normal=ry<.2?-rad:normalize(rad+vA*vL.y*' + (1.0 / .15 * .55).toFixed(3) + ');vec3 nonPerturbedNormal=normal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=mix(vC.rgb,mix(vec3(1.,.10,.01),vec3(1.,.42,.07),smoothstep(.05,.5,vC.a)),uCoule)*vC.a*3.*(1.-.35*creux)*mix(1.,mix(1.5,.16,smoothstep(.15,.98,ry)),uCoule)*(1.-moyeu*uAcier);')
        .replace('uniform vec2 uMR;', 'uniform vec2 uMR;uniform float uLet,uAcier,uCoule;');
    };
    nuee = K.nuee = new THREE.Mesh(geo, m); nuee.frustumCulled = false; nuee.castShadow = nuee.receiveShadow = true;
    var d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = function (s) { Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + NUEE_COMMUN).replace('#include <begin_vertex>', 'placer();vec3 transformed=pi+tourne(position)*ec;'); };
    nuee.customDepthMaterial = d; scene.add(nuee);
  }
  function brancher(i) {
    if (i === courant) return; courant = i; var a = F[PASSAGES[i][0]], b = F[PASSAGES[i][1]];
    geo.setAttribute('aP0', a.ap); geo.setAttribute('aQ0', a.aq); geo.setAttribute('aC0', a.ac); geo.setAttribute('aP1', b.ap); geo.setAttribute('aQ1', b.aq); geo.setAttribute('aC1', b.ac);
  }
  var E3 = new THREE.Euler(), Q3 = new THREE.Quaternion(), TOURS = {};
  function tourDe(forme, t, cible) { var a = TOURS[forme] ? TOURS[forme](t) : [0, 0, 0]; Q3.setFromEuler(E3.set(a[0], a[1], a[2])); cible.set(Q3.x, Q3.y, Q3.z, Q3.w); }

  // ── le ciel et le fond ──   fonds : t, haut, bas, lueur, (x, y) de la lueur, force, nuages
  var fond, UF;
  function bruit() {
    var n = 128, d = new Uint8Array(n * n * 4), g = 5, h = function () { g = (g * 16807) % 2147483647; return g / 2147483647; };
    for (var i = 0; i < n * n * 4; i++) d[i] = h() * 255;
    var t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  function creerFond(tx) {
    UF = { h: { value: new THREE.Color() }, b: { value: new THREE.Color() }, l: { value: new THREE.Color() }, o: { value: new THREE.Vector4() }, n: { value: tx }, t: { value: 0 }, asp: { value: 1 }, inv: { value: new THREE.Matrix4() }, cp: { value: new THREE.Vector3() } };
    fond = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: UF,
      vertexShader: 'varying vec2 u;varying vec3 d;uniform mat4 inv;uniform vec3 cp;void main(){u=position.xy;vec4 w=inv*vec4(position.xy,1.,1.);d=w.xyz/w.w-cp;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: ES + 'varying vec2 u;varying vec3 d;uniform vec3 h,b,l,cp;uniform vec4 o;uniform sampler2D n;uniform float t,asp;' +
        'float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*texture2D(n,p).r;p=p*2.03+.17;a*=.5;}return s;}' +
        'void main(){vec2 q=vec2(u.x*asp,u.y);float r=length((q-vec2(o.x*asp,o.y))*vec2(1.,.8));vec3 c=mix(b,h,smoothstep(-1.,1.,u.y));' +
        'float ray=.75+.5*fb(vec2(atan(q.x-o.x*asp,1.9-u.y)*.13+t*.002,.3));c+=l*o.z*(exp(-r*r*3.2)*.42+exp(-r*1.6)*.12)*ray;' +
        'if(o.w>.003){vec3 D=normalize(d);float y=D.y;vec3 S=normalize(vec3(.42,.07,-1.));float so=max(0.,dot(D,S));' +
        'vec3 s=mix(b*1.05,h,smoothstep(-.02,.55,y));s+=l*(pow(so,900.)*22.+pow(so,60.)*1.1+pow(so,7.)*.45);' +
        'float ci=smoothstep(.5,.78,fb(D.xz/(abs(y)+.12)*.018+t*.0006));s=mix(s,mix(b,vec3(1.,.9,.8),.55),ci*.5*smoothstep(.02,.25,y));' +
        'if(y<.0){float k=6./(-y+.012);vec2 p=(cp.xz+D.xz*k*1.6)*.0021+vec2(0.,-t*.012);float f=fb(p),g=fb(p+S.xz*vec2(.006,-.006));float v=smoothstep(.30,.68,f);' +
        'vec3 nu=mix(vec3(.17,.22,.36),vec3(1.,.70,.47),clamp(.42+(f-g)*4.2,0.,1.));nu=mix(vec3(.13,.17,.30),nu*1.15,v);nu+=l*pow(so,5.)*.5;float br=1.-exp(-k*.0075);nu*=.62;s=mix(nu,s,clamp(br,0.,1.));}' +
        'c=mix(c,s,o.w);}gl_FragColor=vec4(c,1.);}' }));
    fond.frustumCulled = false; fond.renderOrder = -10; scene.add(fond);
  }  var cA = new THREE.Color(), cB = new THREE.Color();
  function peindreFond(t) {
    var i = 0; while (i < FONDS.length - 2 && t > FONDS[i + 1][0]) i++; var a = FONDS[i], b = FONDS[i + 1], k = doux(part(t, a[0], b[0]));
    [['h', 1], ['b', 2], ['l', 3]].forEach(function (x) { UF[x[0]].value.copy(cA.set(a[x[1]])).lerp(cB.set(b[x[1]]), k); });
    UF.o.value.set(lerp(a[4], b[4], k), lerp(a[5], b[5], k), lerp(a[6], b[6], k), lerp(a[7], b[7], k)); UF.t.value = t; UF.asp.value = W / H;
  }

  // ── la lumière ──
  //  lumieres : t, exposition, clé (r, v, b, force), clé vient de (x, y, z), contre-jour (force), studio (force des reflets), halo, [mise au point : écart à la cible, flou 0-1], demi-champ des ombres
  function eclairer(t) {
    var l = courbe(LUMIERES, t, 15); MF.uniforms.ex.value = l[0]; cle.color.setRGB(l[1], l[2], l[3]); cle.intensity = l[4]; cle.position.set(l[5], l[6], l[7]).normalize().multiplyScalar(30); cle.position.add(cible3); cle.target.position.copy(cible3); cle.target.updateMatrixWorld();
    contre.color.copy(UF.l.value).lerp(cB.set(0xffffff), .25); contre.intensity = l[8]; U.env = l[9]; scene.traverse(regler); MF.uniforms.ha.value = l[10]; MF.uniforms.mise.value.set(cam.position.distanceTo(cible3) + l[11], l[12]);
    var c = cle.shadow.camera, q = l[13]; if (Math.abs(c.right - q) > .01) { c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); }
  }
  function regler(o) { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = U.env * (o.material.reflet || 1); }

  var sol, solTex, onde, poussiere, cible3 = new THREE.Vector3();
  function creerCommun() {
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), d = g.createRadialGradient(128, 128, 0, 128, 128, 128); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.45, 'rgba(255,255,255,.8)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = d; g.fillRect(0, 0, 256, 256);
    solTex = K.rond = new THREE.CanvasTexture(c);
    // un sol de laque : le reflet est une copie renversée des objets, vue au travers
    sol = K.sol = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, depthWrite: false })); sol.material.alphaMap = solTex; sol.rotation.x = -Math.PI / 2; sol.renderOrder = 2; scene.add(sol);
    onde = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 128), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); onde.rotation.x = -Math.PI / 2; onde.renderOrder = 3; scene.add(onde);
    var n = 420, p = new Float32Array(n * 3); for (var i = 0; i < n; i++) { p[3 * i] = ((i * 37 % 101) / 101 - .5) * 22; p[3 * i + 1] = ((i * 53 % 97) / 97 - .5) * 20; p[3 * i + 2] = ((i * 71 % 89) / 89 - .5) * 20 + 3; }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); poussiere = K.poussiere = new THREE.Points(pg, new THREE.PointsMaterial({ alphaMap: solTex, size: .06, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffd9a0 })); scene.add(poussiere);
  }

  // ── la caméra : un seul plan ──   prises : t · position · cible · focale
  function viser(t) {
    var p = courbe(PRISES, t, 8), dx = p[0] - p[3], dy = p[1] - p[4], dz = p[2] - p[5], r = Math.hypot(dx, dz), a = Math.atan2(dx, dz) + regard.x, y = dy + regard.y * r * .6;
    var asp = W / H, tr = 0; CHOCS.forEach(function (c) { if (t > c[0]) tr += c[1] * Math.exp(-6 * (t - c[0])); });
    // un écran plus large ou plus étroit que 9/19,5 : la largeur utile reste la même
    var recul = Math.max(1, .46 / asp); cam.aspect = asp; cam.fov = p[6]; cam.near = .3; cam.far = 160;
    cam.position.set(p[3] + Math.sin(a) * r * recul + tr * Math.sin(t * 71) * .5, p[4] + y * recul + tr * Math.sin(t * 83) * .6, p[5] + Math.cos(a) * r * recul); cible3.set(p[3], p[4], p[5]); cam.lookAt(cible3); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    UF.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); UF.cp.value.copy(cam.position);
  }

  // ── les mots, posés dans l'image (la photo et la vidéo les ont donc aussi) ──
  var toile = document.createElement('canvas'), gt = toile.getContext('2d'), texTexte, dernier = '';
  var OCRE = '#ffb545', BLANC = '#fff', DOUX = 'rgba(255,255,255,.78)';
  function mots(t) {
    var o = [], dit = function (a, b, y, taille, texte, coul, police, poids) { var e = sortie(part(t, a, a + .55)), s = 1 - part(t, b - .35, b); if (e * s > .004) o.push([texte, y, taille, coul || BLANC, +(e * s).toFixed(2), +((1 - e) * 34).toFixed(1), police || 'Barlow Condensed', poids || 800]); };
    ECRANS.forEach(function (e) { if (e.mots) e.mots(t, dit, K); }); return o;
  }
  function ecrire(t) {
    var m = mots(t), f = 0, k; ECRANS.forEach(function (e) { if (e.signe) f = Signature.arrive(t, e.signe); }); k = W + 'x' + H + Signature.partage + f + JSON.stringify(m); if (k === dernier) return; dernier = k; var u = Math.min(W / 1080, H / 1920); gt.clearRect(0, 0, W, H); Signature.grande(gt, W, H, f); gt.textAlign = 'center'; gt.textBaseline = 'alphabetic';
    var h = Math.max(H, 2200 * u), yy = function (y) { return Signature.bas(y < .5 ? y * h : H - (1 - y) * h, H); };   // sur un cadre court (la vidéo), les lignes gardent leur écart
    Signature.fond(gt, W, H, m.reduce(function (a, x) { return x[1] > .9 ? Math.max(a, x[4]) : a; }, 0));
    m.forEach(function (x) { gt.globalAlpha = x[4]; var s = x[2] * u; gt.font = x[7] + ' ' + s + 'px "' + x[6] + '"'; var l = gt.measureText(x[0]).width; if (l > W * .88) { s *= W * .88 / l; gt.font = x[7] + ' ' + s + 'px "' + x[6] + '"'; } gt.shadowColor = 'rgba(0,0,0,.55)'; gt.shadowBlur = 18 * u; gt.fillStyle = x[3]; gt.fillText(x[0], W / 2, yy(x[1]) + x[5] * u); gt.shadowBlur = 5 * u; gt.fillText(x[0], W / 2, yy(x[1]) + x[5] * u); });
    gt.globalAlpha = 1; texTexte.needsUpdate = true;
  }

  // ── l'image : lumière diffuse autour des éclats, contraste, grain ──
  var ecran, quad, qs, qc, cibles = {}, MP, MC, MF, MD;
  // pur() : un pixel sans valeur (NaN) ou infini, donné par certaines cartes, ne se propage pas dans le halo
  function creerImage() {
    qs = new THREE.Scene(); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    var V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = function (f, un) { return new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: ES + 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false }); };
    MP = M('uniform sampler2D a;uniform vec2 p;vec3 pur(vec3 v){return v.r+v.g+v.b>=0.?min(v,vec3(60.)):vec3(0.);}void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(pur(texture2D(a,u+(vec2(float(x),float(y))-.5)*p*2.).rgb),vec3(9.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.4,l),1.);}', { a: { value: null }, p: { value: new THREE.Vector2() } });
    MC = M('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+p*1.385).rgb+texture2D(a,u-p*1.385).rgb)*.316;c+=(texture2D(a,u+p*3.23).rgb+texture2D(a,u-p*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { a: { value: null }, p: { value: new THREE.Vector2() } });
    // la finition : profondeur de champ (net sur le sujet, doux derrière), halo, courbe de film, grain
    MF = M('uniform sampler2D a,b,c,f,z,x;uniform float fl,t,ex,ha;uniform vec2 mise;vec3 pur(vec3 v){return v.r+v.g+v.b>=0.?min(v,vec3(60.)):vec3(0.);}vec3 ac(vec3 v){return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}' +
      'float prof(vec2 q){float d=texture2D(z,q).r*2.-1.;return 2.*.3*160./(160.3-d*159.7);}' +
      'void main(){vec2 q=u-.5;float d=prof(u),co=mise.y*clamp(abs(d-mise.x)/max(d,1.)*2.6-.12,0.,1.);' +
      'vec3 s=pur(texture2D(a,u).rgb);s.r=pur(texture2D(a,u+q*.0016).rgb).r;s.b=pur(texture2D(a,u-q*.0016).rgb).b;s=mix(s,texture2D(f,u).rgb,smoothstep(0.,.55,co));' +
      's+=(texture2D(b,u).rgb*.42+texture2D(c,u).rgb*.60)*ha;s*=1.-dot(q,q)*.85;s*=1.-.62*smoothstep(.60,.84,u.y);s*=1.-.6*smoothstep(.15,.05,u.y);s+=fl*vec3(1.,.72,.4)*(.25+1.1*exp(-dot(q*vec2(1.,1.9),q*vec2(1.,1.9))*5.));s*=ex;' +
      // derrière les mots, rien ne brûle
      's*=min(1.,mix(9.,.72,smoothstep(.70,.84,u.y))/max(1e-3,max(s.r,max(s.g,s.b))));' +
      // au-delà du blanc, la couleur pâlit doucement au lieu de se couper
      'float l=max(s.r,max(s.g,s.b));s=mix(s,vec3(dot(s,vec3(.3,.5,.2))),smoothstep(1.4,9.,l)*.45);s=pow(ac(s*.82),vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453);s+=(g-.5)*.02;vec4 w=texture2D(x,u);s=mix(s,w.rgb,w.a);gl_FragColor=vec4(s,1.);}',
      { a: { value: null }, b: { value: null }, c: { value: null }, f: { value: null }, z: { value: null }, x: { value: null }, fl: { value: 0 }, t: { value: 0 }, ex: { value: 1 }, ha: { value: 1 }, mise: { value: new THREE.Vector2(10, 0) } });
    MD = M('uniform sampler2D a;uniform vec2 p;vec3 pur(vec3 v){return v.r+v.g+v.b>=0.?min(v,vec3(60.)):vec3(0.);}void main(){vec3 c=vec3(0.);float n=0.;for(int i=0;i<16;i++){float k=float(i),r=sqrt((k+.5)/16.),h=k*2.39996;vec3 v=min(pur(texture2D(a,u+vec2(cos(h),sin(h))*r*p).rgb),vec3(12.));float w=1.+max(v.r,max(v.g,v.b))*.6;c+=v*w;n+=w;}gl_FragColor=vec4(c/n,1.);}', { a: { value: null }, p: { value: new THREE.Vector2() } });
    texTexte = new THREE.CanvasTexture(toile); texTexte.premultiplyAlpha = false; texTexte.generateMipmaps = false; texTexte.minFilter = THREE.LinearFilter; MF.uniforms.x.value = texTexte;
  }
  var lissage = 4;
  function alleger() { lissage = 2; facettes(true); cle.shadow.mapSize.set(512, 512); if (cle.shadow.map) { cle.shadow.map.dispose(); cle.shadow.map = null; } var w = W, h = H; W = 0; taille(w, h); }
  function taille(w, h) {
    w = Math.round(w / 2) * 2; h = Math.round(h / 2) * 2; if (w === W && h === H) return; W = w; H = h; R.setPixelRatio(1); R.setSize(w, h, false); Object.keys(cibles).forEach(function (k) { if (cibles[k].depthTexture) cibles[k].depthTexture.dispose(); cibles[k].dispose(); });
    var c = function (d, s) { return new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), { type: THREE.HalfFloatType, samples: s || 0, depthBuffer: !!s }); };
    cibles = { i: c(1, lissage), a: c(4), b: c(4), c: c(12), d: c(12), f: c(2), g: c(2) }; cibles.i.depthTexture = new THREE.DepthTexture(cibles.i.width, cibles.i.height, THREE.UnsignedIntType); toile.width = w; toile.height = h; texTexte.dispose(); dernier = '';
  }
  function passe(m, vers) { quad.material = m; R.setRenderTarget(vers); R.render(qs, qc); }
  function flou(de, tmp, r) { MC.uniforms.a.value = de.texture; MC.uniforms.p.value.set(r / de.width, 0); passe(MC, tmp); MC.uniforms.a.value = tmp.texture; MC.uniforms.p.value.set(0, r / tmp.height); passe(MC, de); }

  // LA RESPIRATION : juste avant un gros choc, la scène ralentit et l'image s'assombrit à peine, puis tout se rattrape et tombe à l'heure dite. La caméra, elle, ne s'arrête pas.
  // Un choc qui respire porte une 4e valeur : la durée du souffle. Rend l'heure de la scène ; K.souffle (0 à 1) dit combien on retient.
  function respirer(t) {
    K.souffle = 0; for (var i = 0; i < CHOCS.length; i++) { var c = CHOCS[i], d = c[3]; if (!d || t <= c[0] - d || t >= c[0]) continue; var s = 1 - (c[0] - t) / d, r = 1 - s; K.souffle = doux(borne(s / .45)) * doux(borne(r / .12)); return c[0] - d + d * (s - s * s * r * (1.3 + 1.9 * r)); }
    return t;
  }
  function dessiner(x) {
    x = Math.max(0, Math.min(DUREE, x)); var t = respirer(x), i = 0; while (i < PASSAGES.length - 1 && t >= PASSAGES[i + 1][2]) i++; brancher(i); var P = PASSAGES[i], n = courbe(NUEE, t, 3);
    U.uP.value = part(t, P[2], P[3]); U.uT.value = t; U.uTour.value = P[4]; U.uDes.value = P[5]; tourDe(P[0], t, U.uQA.value); tourDe(P[1], t, U.uQB.value); U.uMR.value.set(n[0], n[1]);
    U.uVie.value = U.uCorps.value = 0; U.uRemplit.value = U.uLet.value = U.uAcier.value = 1; for (var g = 0; g < 8; g++) U.uG.value[g] = .45; nuee.visible = true; K.eclair = 0;
    peindreFond(t); viser(x); poussiere.position.y = (t * .12) % 2 - 1; poussiere.rotation.y = t * .01; poussiere.material.opacity = .45 * (1 - UF.o.value.w);
    // le sol : la plus présente des demandes des écrans gagne
    var fs = -5.45, fo = 0; ECRANS.forEach(function (e) { if (e.animer) e.animer(t, K); if (e.sol) { var s = e.sol(t, K); if (s && s[1] > fo) { fs = s[0]; fo = s[1]; } } }); sol.visible = fo > .01; sol.position.y = fs; sol.material.opacity = .86 * fo;
    var o = null; CHOCS.forEach(function (c) { if (t > c[0] && t < c[0] + 1.3) o = c; }); onde.visible = !!o; if (o) { var z = part(t, o[0], o[0] + 1.3), y = o[2] === undefined ? fs : o[2]; onde.position.set(0, y + .02, 0); onde.scale.setScalar(1 + 15 * sortie(z)); onde.material.color.setRGB(2.4 * o[1] * 2 * (1 - z), 1.4 * o[1] * 2 * (1 - z), .5 * o[1] * 2 * (1 - z)); }
    cam.getWorldDirection(U.uAxe.value); U.uCam.value.copy(cam.position).sub(nuee.position).divide(nuee.scale);
    eclairer(t); MF.uniforms.ex.value *= 1 - .3 * K.souffle; ecrire(x); MF.uniforms.fl.value = K.eclair; MF.uniforms.t.value = t;
    R.setRenderTarget(cibles.i); R.render(scene, cam); MP.uniforms.a.value = cibles.i.texture; MP.uniforms.p.value.set(1 / W, 1 / H); passe(MP, cibles.a); flou(cibles.a, cibles.b, 1.2);
    MC.uniforms.a.value = cibles.a.texture; MC.uniforms.p.value.set(1.5 / cibles.a.width, 0); passe(MC, cibles.c); flou(cibles.c, cibles.d, 1.3); flou(cibles.c, cibles.d, 2.4);
    if (MF.uniforms.mise.value.y > .01) { var rf = .016 * MF.uniforms.mise.value.y; MD.uniforms.a.value = cibles.i.texture; MD.uniforms.p.value.set(rf, rf * W / H); passe(MD, cibles.g); MD.uniforms.a.value = cibles.g.texture; MD.uniforms.p.value.set(rf * .45, rf * .45 * W / H); passe(MD, cibles.f); }
    MF.uniforms.a.value = cibles.i.texture; MF.uniforms.b.value = cibles.a.texture; MF.uniforms.c.value = cibles.c.texture; MF.uniforms.f.value = cibles.f.texture; MF.uniforms.z.value = cibles.i.depthTexture; passe(MF, null);
  }
  function creer(canvas, etape) {
    R = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(42, .5, .3, 160);
    // le studio : de longues boîtes à lumière, dont chaque disque prend un éclat en tournant
    var st = new THREE.Scene(), boite = function (x, y, z, l, h, c, i) { var m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    st.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: 0x090b0f, side: THREE.BackSide })));
    boite(0, 14, 5, 16, 5, 0xfff2df, 9); boite(-14, 4, 5, 2.2, 18, 0xffffff, 10); boite(14, 3, 2, 1.6, 18, 0xffc98a, 11); boite(5, 5, -15, 12, 2, 0x9fc4ff, 9); boite(-4, 2, 15, 1.2, 12, 0xffffff, 5); boite(0, -13, 2, 18, 6, 0x34404f, 1.4);
    var pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(st, .012).texture;
    cle = new THREE.DirectionalLight(0xfff1dc, 2.4); cle.castShadow = true; cle.shadow.mapSize.set(1024, 1024); cle.shadow.bias = -.0012; cle.shadow.normalBias = .02; cle.shadow.radius = 2.2; cle.shadow.camera.near = 1; cle.shadow.camera.far = 70;
    contre = new THREE.DirectionalLight(0xffffff, 2.2); contre.position.set(6, 4, -9); scene.add(cle, cle.target, contre);
    Object.assign(K, { scene: scene, cam: cam, R: R, cle: cle, contre: contre, part: part, doux: doux, sortie: sortie, entree: entree, lerp: lerp, borne: borne, fr: fr, OCRE: OCRE, BLANC: BLANC, DOUX: DOUX, regard: regard, courbe: courbe, prise: function (t) { return courbe(PRISES, t, 8); }, studio: scene.environment, bruit: null });
    creerImage(); K.bruit = bruit(); creerFond(K.bruit); creerCommun();
    var faire = []; ECRANS.forEach(function (e) { Object.keys(e.formes || {}).forEach(function (n) { faire.push(function () { Formes.semer(e.graine || 11); F[n] = e.formes[n](); }); }); Object.keys(e.tours || {}).forEach(function (n) { TOURS[n] = e.tours[n]; }); });
    ECRANS.forEach(function (e) { if (e.creer) faire.push(function () { e.creer(K); }); });
    return faire.reduce(function (p, f, i) { return p.then(function () { f(); if (etape) etape((i + 1) / (faire.length + 2)); return new Promise(function (r) { setTimeout(r, 0); }); }); }, Promise.resolve()).then(function () { creerNuee(); taille(360, 780);
      // une image de chaque chapitre, sans la montrer : tout est déjà prêt quand le film part
      CHAPITRES.forEach(function (c) { dessiner(c.photo); }); if (etape) etape(1); });
  }
  return { DUREE: DUREE, COUPE: 36.4, COUPE_ESCALE: 22.1, ESSAI: [8.4, 12.6, 17.4, 26.8, 33.4, 41.8], CHAPITRES: CHAPITRES, CHOCS: CHOCS, PASSAGES: PASSAGES, ecran: ecran, creer: creer, dessiner: dessiner, taille: taille, alleger: alleger, regard: regard, F: F, K: K, infos: function () { return R.info.render; }, L: function () { return [W, H]; } };
})();

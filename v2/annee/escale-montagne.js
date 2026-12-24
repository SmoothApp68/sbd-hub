// LA MONTAGNE de l'escale : la randonnée, le trail, le ski. Trois temps : le sentier dans la forêt, à hauteur de marcheur ; une seule montée, droite et douce, sans jamais tourner la tête ;
// l'arrêt, à la hauteur de l'année, au-dessus des nuages. Rien ne file au ras du relief : c'est la hauteur gagnée que l'on voit. La montagne d'en face est à sa vraie taille : le sommet dépassé
// (`S.repere`), sinon une montagne haute comme le mont Blanc, que l'on n'atteint pas. Les arbres sont des images (foret.webp), éclairées une fois par le soleil du film.
(function () {
  var X = Escale.X, V3 = THREE.Vector3, S = X.S, marche = X.marche, part = X.part, bruit = X.bruit, cretes = X.cretes, U = X.U, TOP = 75;
  // `LOIN` : assez loin pour que le sommet reste dans l'image du début à la fin, dépassé ou non.
  // Une unité = `M` mètres : la montagne d'en face mesure toujours TOP unités
  var REP = S.repere, M = (REP ? REP.h : 4807) / TOP, HAUT = S.mesure === 'denivele' ? S.total / M : 620 / M, LOIN = Math.max(TOP * 2.1, (HAUT - TOP) * 3.6, (TOP - HAUT) * 4.3), OEIL = 1.75 / M;
  var MER = Math.min(3200 / M, HAUT * .5), ECH = Math.max(.3, Math.min(1, MER / 26)), PIC = null;
  var V = { hm: { value: 0 }, m: { value: M }, ech: { value: .1 }, tA: { value: null }, tF: { value: null }, tN: { value: null } };

  // ── les reliefs ──
  function massif(x, z) {
    var wx = x + 14 * (bruit(x * .05, z * .05) - .5), wz = z + 14 * (bruit(x * .05 + 40, z * .05 + 9) - .5), r = Math.sqrt(wx * wx * .42 + wz * wz + 14), k = Math.max(0, 1 - r / 104), y = TOP * Math.pow(k, 1.9), a = Math.atan2(wz, wx * .65);
    // des arêtes qui descendent du sommet, et entre elles des couloirs ; puis des crêtes de plus en plus fines
    var c = 1 - Math.abs(2 * bruit(a * 1.9 + 31, r * .022 + 5) - 1), n = cretes(x * .024 + 3.3, z * .024 + 7.7, 8) - .42; y += (c * c - .42) * 20 * marche(4, 40, r) * (1 - .8 * marche(46, 96, r)) + n * 19 * marche(2, 36, r) * (1 - .55 * marche(46, 90, r)) + n * 4;
    return PIC ? y * TOP / PIC[1] : y;
  }
  function trouverLePic() { var p = [0, -1, 0]; for (var x = -24; x < 24; x += .5) for (var z = -24; z < 24; z += .5) { var y = massif(x, z); if (y > p[1]) p = [x, y, z]; } PIC = p; }
  // la vallée et ses contreforts, entre nous et la montagne : de plus en plus hauts, de la forêt puis du rocher
  function vallee(x, z) {
    var d = -z / LOIN, r = Math.hypot(x, z), n = cretes(x * .024 + 60, z * .024 + 21, 5), c = Math.abs(x + 7 * Math.sin(z * .045)) / 40, h = 2 + 26 * marche(.1, .62, d) + 13 * Math.min(1.6, c);
    // aucun contrefort ne crève la mer de nuages, une fois en haut : il n'y reste que les vrais sommets
    var y = -5 * marche(2, 16, r) + (n - .30) * h * 1.1 * marche(3, 26, r) + 9 * marche(.3, .8, d), m = MER * .5; return y < m ? y : m + (MER * .3) * (1 - Math.exp(-(y - m) / (MER * .3)));
  }
  function lacet(z) { return 1.1 * Math.sin(z * .055 + .4) * marche(4, 26, -z) + 9 * marche(26, 90, -z); }   // l'axe du sentier, en mètres
  function sol(x, z) {   // en mètres, autour de nous
    var r = Math.hypot(x, z), b = (bruit(x * .16 + 7, z * .16 + 3) - .5) * .9 + (bruit(x * .03 + 70, z * .03) - .5) * 7 * marche(8, 60, r), p = marche(.5, 3.2, Math.abs(x - lacet(z))), y = b * (.12 + .88 * p) + .22 * p + .035 * -z * marche(6, 60, -z);
    return y + (vallee(x / M, z / M) * M - y) * marche(130, 420, r);
  }

  // un éventail devant nous : serré au centre et de près, lâche au bord et au loin
  function eventail(r0, r1, na, nr, haut, large) {
    var P = [], I = [], i, j; for (j = 0; j <= nr; j++) for (i = 0; i <= na; i++) { var R = r0 * Math.pow(r1 / r0, j / nr), f = i / na * 2 - 1, a = large * (.4 * f + .6 * f * f * f), x = Math.sin(a) * R, z = -Math.cos(a) * R; P.push(x, haut ? haut(x, z) : 0, z); if (j && i) { var k = j * (na + 1) + i; I.push(k, k - na - 1, k - 1, k - 1, k - na - 1, k - na - 2); } }
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); if (haut) G.computeVertexNormals(); return G;
  }
  function matiere(o) { return new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({ tB: U.tB, T: U.T }, V, o.u || {}), vertexShader: o.v, fragmentShader: X.CIEL + X.GRAIN + AIR + o.f }, o.m || {})); }
  // `de`, `a` : les hauteurs, en mètres, entre lesquelles l'objet se voit ; le reste du temps, il ne coûte rien
  var VUS = [];
  function poser(G, m, ordre, de, a) { var o = new THREE.Mesh(G, m); o.frustumCulled = false; o.renderOrder = ordre || 0; X.K.scene.add(o); VUS.push([o, de || 0, a || 1e9]); return o; }
  // l'air du soir : plus épais en bas, doré du côté du soleil ; `hm` est le dessus de la mer de nuages
  var AIR = 'uniform float hm,m,ech,T;vec3 lointain(vec3 v){float s=max(dot(v,vec3(-.90,.1,-.42)),0.);return mix(ciel(normalize(vec3(v.x,.05+max(v.y,0.)*.5,v.z)))*.72,vec3(.33,.27,.43)+vec3(.55,.26,.10)*s*s,smoothstep(.20,-.10,v.y)*.85);}vec3 air(vec3 c,vec3 w,float k){vec3 v=w-cameraPosition;float D=length(v);v/=D;float b=exp(-max(0.,min(w.y,cameraPosition.y)-hm*.6)/24.);return mix(c,lointain(v),1.-exp(-D*(.0010+.0017*b)*k));}';

  // ── LE TERRAIN ──   la lumière cuite, l'air, et le bas noyé dans la mer de nuages
  function terrain(G, tex, dz, fin) {
    poser(G, matiere({ u: { t: { value: tex }, dz: { value: dz } }, v: 'uniform float dz;varying vec3 w;varying vec2 u;void main(){w=position;w.z+=dz;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      f: 'varying vec3 w;varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;c*=c*2.3;' + (fin ? 'float g=fb(vec2((w.x-w.z*.4)*5.,w.y*1.1)),g3=fb(vec2(w.x+w.z*.6,w.y)*17.);float d=smoothstep(.28,.68,g*.7+g3*.3);c*=mix(mix(.52,1.32,d),mix(.82,1.1,d),smoothstep(.25,.7,min(c.g,c.b)*2.));' : '') + 'c=air(c,w,1.);if(w.y<hm+12.*ech){float n=fb(w.xz*.12+vec2(T*.03,0.));vec3 v=normalize(w-cameraPosition);float so=max(dot(v,vec3(-.90,.1,-.42)),0.);' +
        'float D=distance(w,cameraPosition);c=mix(c,mix(vec3(.30,.24,.36),vec3(.98,.60,.45),.25+.6*n)*(.85+.4*so)*mix(vec3(.45,.46,.58),vec3(1.),smoothstep(-3.,16.,hm)),smoothstep(hm+7.*ech,hm-2.*ech,w.y-9.*ech*(n-.5))*.96*smoothstep(3.,14.,D));}gl_FragColor=vec4(c,1.);}' }));
  }

  // ── LE SOL DE LA FORÊT ──   des aiguilles, de la mousse, et le sentier, tacheté de soleil
  function leSol() {
    var g = eventail(.6, 520, 100, 130, sol, 1.05), p = g.attributes.position; g.setAttribute('aM', p.clone()); for (var i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) / M, p.getY(i) / M, p.getZ(i) / M);
    poser(g, matiere({ m: { side: THREE.DoubleSide }, v: 'attribute vec3 aM;varying vec3 w,q,n;void main(){w=position;q=aM;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      f: 'varying vec3 w,q,n;float mz(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}void main(){float ax=1.1*sin(q.z*.055+.4)*mz(4.,26.,-q.z)+9.*mz(26.,90.,-q.z);vec2 p=q.xz;float a=fb(p*2.1),b=fb(p*9.),c0=fb(p*34.),d=abs(q.x-ax)+(a-.5)*.9,pi=smoothstep(.95,.55,d);' +
        'vec2 e=vec2(.06,0.);vec3 N=normalize(normalize(n)+vec3(b-fb((p+e)*9.),0.,b-fb((p+e.yx)*9.))*2.6);vec3 al=mix(vec3(.040,.030,.016),vec3(.075,.085,.022),smoothstep(.35,.62,a))*(.5+.9*b);al=mix(al,vec3(.34,.225,.14)*(.45+.7*b+.35*c0),pi);' +
        'float r=length(q.xz),ta=smoothstep(.50,.62,fb(vec2(q.x*.55+q.z*.10,q.z*.22)+4.)),so=mix(.16+1.3*ta,.9,smoothstep(120.,320.,r));vec3 c=al*(vec3(1.9,.86,.38)*so*(.45+1.2*max(dot(N,normalize(vec3(-.90,.27,.12))),0.))+vec3(.10,.12,.20)*1.3);c=mix(c,vec3(.022,.032,.016)*(.7+b),smoothstep(60.,200.,r)*(1.-pi));gl_FragColor=vec4(air(c,w,1.+7./(1.+cameraPosition.y*3.)),1.);}' }), 0, 0, 900);
  }

  // ── LES ARBRES ──   des images toujours de face : la caméra ne tourne jamais. Quatre sapins, une touffe d'herbe, le poteau du départ
  var CASES = [[0, 0, .1875, 1, 9.75, 26], [.1875, 0, .1875, 1, 9.75, 26], [.375, 0, .1875, 1, 9.75, 26], [.5625, 0, .1875, 1, 9.75, 26], [.75, .5, .25, .5, 2.6, 2.6], [.75, 0, .25, .5, 2.6, 2.6]];
  function foret() {
    var L = [], h = X.h, i; function un(c, x, z, t, lum, miroir) { L.push([c, x, sol(x, z) - .06 * t, z, t, lum, miroir ? -1 : 1, Math.hypot(x, z)]); }
    // l'allée de grands arbres, puis la forêt, de plus en plus serrée dans l'axe du regard
    [[-3.4, -7.5, 0, 1.02], [3.9, -10, 3, 1.05], [-4.6, -15, 3, 1.1], [4.3, -19, 1, .95], [-3.6, -25, 1, .9], [6.2, -28, 0, 1.1], [-6.8, -33, 2, 1.15], [3.6, -36, 2, .8]].forEach(function (a, k) { un(a[2], a[0] + lacet(a[1]), a[1], a[3], .8, k % 2); });
    for (i = 0; i < 9000 && L.length < 2300; i++) { var r = 14 + 780 * Math.pow(h(), 1.75), f = h() * 2 - 1, a = 1.0 * (.35 * f + .65 * f * f * f), x = Math.sin(a) * r, z = -Math.cos(a) * r, e = Math.abs(x - lacet(z)); if (e < 3.4 + (r < 90 ? 1.5 * h() : 0)) continue; un(h() * 4 | 0, x, z, .55 + .62 * h(), .55 + .5 * h(), h() < .5); }
    for (i = 0; i < 700; i++) { z = -1.7 - 40 * Math.pow(h(), 1.35); var s = h() < .5 ? -1 : 1; x = lacet(z) + s * (.85 + 6 * Math.pow(h(), 1.4)); un(4, x, z, .2 + .24 * h() + .01 * -z, .35 + .75 * h() * h(), h() < .5); }
    un(5, .86, -7, 1, 1, false);
    L.sort(function (a, b) { return a[7] - b[7]; });
    var A = [], B = [], C = []; L.forEach(function (l) { var c = CASES[l[0]]; A.push(l[1] / M, l[2] / M, l[3] / M, l[5]); B.push(c[0], c[1], c[2], c[3]); C.push(c[4] * l[4] / M * l[6], c[5] * l[4] / M, l[0]); });
    var q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), G = new THREE.InstancedBufferGeometry(); G.index = q.index; G.setAttribute('position', q.attributes.position); G.setAttribute('uv', q.attributes.uv); G.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); G.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); G.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); G.instanceCount = L.length;
    poser(G, matiere({ m: { side: THREE.DoubleSide, alphaToCoverage: true }, v: 'attribute vec4 iA,iB;attribute vec3 iC;uniform float T;varying vec2 u;varying vec3 w;varying float l,y,k;void main(){y=position.y;l=iA.w;k=iC.z;u=iB.xy+uv*iB.zw;w=iA.xyz+vec3(position.x*iC.x,position.y*iC.y,0.);w.x+=iC.y*(k>3.5&&k<4.5?.03:.004)*y*y*sin(T*1.3+iA.x*90.+iA.z*40.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      f: 'uniform sampler2D tF;varying vec2 u;varying vec3 w;varying float l,y,k;void main(){vec4 c=texture2D(tF,u);float a=(c.a-.45)/max(fwidth(c.a),.0001)+.5;if(a<.05)discard;vec3 o=c.rgb*c.rgb*2.;if(k>3.5&&k<4.5)a*=smoothstep(.01,.03+.16*fract(sin(floor(u.x*900.)*12.9)*437.),y);if(k<3.5)o*=mix(.42,1.25,smoothstep(.05,.8,y));o*=l;gl_FragColor=vec4(air(o,w,1.+7./(1.+cameraPosition.y*3.)),clamp(a,0.,1.));}' }), -1, 0, 900);
  }
  // le soleil entre les troncs : de longs traits de brume, qui s'effacent dès que l'on sort de la forêt
  function rayons() {
    var P = [], Q = [], I = [], h = X.h; for (var i = 0; i < 13; i++) { var z = -9 - 44 * h(), x = -7 + 13 * h() - z * -.02, l = .5 + 1.5 * h(), b = i * 4, s = h(); [[x - 13, 15, 0, 1], [x - 13 + l * 1.6, 15, 1, 1], [x, -.5, 0, 0], [x + l * 1.6, -.5, 1, 0]].forEach(function (p) { P.push(p[0] / M, p[1] / M, z / M); Q.push(p[2], p[3], s); }); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); G.setIndex(I);
    poser(G, matiere({ m: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, v: 'attribute vec3 aQ;varying vec3 q;varying vec3 w;void main(){q=aQ;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      f: 'varying vec3 q,w;void main(){float a=sin(q.x*3.1416);a*=a*smoothstep(0.,.25,q.y)*smoothstep(1.,.6,q.y)*(.5+.9*fb(vec2(q.x*14.+q.z*90.,q.y*3.+T*.25)));gl_FragColor=vec4(vec3(1.,.56,.24)*a*(.10+.14*q.z)*exp(-cameraPosition.y*m*.03),1.);}' }), 5, 0, 130);
  }

  // ── LA MER DE NUAGES ──   elle dort au fond de la vallée et monte avec nous, toujours en dessous : la montagne reste lisible tout le long
  var MERS = 'uniform sampler2D tN;float relief(vec2 p){p=p*m/ech*.42;float a=texture2D(tN,p/5200.).r,b=texture2D(tN,p.yx/1650.+.31).r,c=texture2D(tN,p/470.+.77).r;return (a*a*190.+b*(26.+a*74.)+c*(4.+b*13.)-114.)*ech*1.35/m;}';
  function mer() {
    var G = eventail(.4, 1500, 120, 120, null, 1.15);
    poser(G, matiere({ m: { side: THREE.DoubleSide }, v: 'precision highp float;varying vec3 w;varying float h;uniform float hm,m,ech;' + MERS + 'void main(){w=position;h=relief(w.xz);w.y=hm+h;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      f: 'varying vec3 w;varying float h;' + MERS + 'void main(){vec3 v=w-cameraPosition;float D=length(v);v/=D;vec2 e=vec2(max(1.1,D*.009)*ech,0.);float r=relief(w.xz),dx=relief(w.xz+e)-r,dz=relief(w.xz+e.yx)-r;vec3 N=normalize(vec3(-dx,e.x*.8,-dz));vec3 s=normalize(vec3(-.90,.27,.12));float so=max(dot(v,vec3(-.90,.1,-.42)),0.),l=smoothstep(-.55,.95,dot(N,s)*1.35+.05),oc=smoothstep(-105.,95.,r*m/ech);' +
        'vec3 c=mix(mix(vec3(.13,.12,.26),vec3(.36,.27,.42),oc),vec3(1.45,.80,.52),l*(.35+.65*oc));c+=vec3(1.,.42,.14)*pow(oc,2.)*(pow(so,4.)*.5);c=mix(c*vec3(.34,.36,.48),c,smoothstep(-3.,16.,hm));c=air(c,w,.55);gl_FragColor=vec4(c,1.);}' }), 1, 11);
    // des nuages en volume, posés dessus ; la caméra ne se déplace qu'à la verticale : leur ordre ne change jamais
    var L = [], h2 = X.h, i; for (i = 0; i < 120; i++) { var f = h2() * 2 - 1, a = 1.1 * (.4 * f + .6 * f * f * f), r = 16 + 380 * Math.pow(h2(), 1.5); L.push([Math.sin(a) * r, -Math.cos(a) * r, (4 + r * .075 + 5 * h2()), h2() * 4 | 0, r, h2()]); }
    // au pied de la montagne et des contreforts, pour que rien ne sorte des nuages au couteau
    for (i = 0; i < 34; i++) { a = (h2() - .5) * 150; r = LOIN - 26 - 34 * h2(); L.push([a, -r, 7 + 8 * h2(), h2() * 4 | 0, Math.hypot(a, r), h2()]); }
    L.sort(function (a, b) { return b[4] - a[4]; }); var A = [], B = []; L.forEach(function (l) { A.push(l[0], l[1], l[2], l[4]); B.push(l[3] % 2, l[3] >> 1, l[5]); });
    var q = new THREE.PlaneGeometry(2, 2), N = new THREE.InstancedBufferGeometry(); N.index = q.index; N.setAttribute('position', q.attributes.position); N.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); N.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(B), 3)); N.instanceCount = L.length;
    poser(N, matiere({ m: { transparent: true, depthWrite: false }, v: 'attribute vec4 iA;attribute vec3 iB;uniform float hm,ech,T;varying vec2 u,k;varying vec3 w;varying float o;void main(){k=position.xy;float s=iA.z*ech;vec3 q=vec3(iA.x+T*.05*ech,hm+s*.10,iA.y),f=normalize(q-cameraPosition),x=normalize(cross(f,vec3(0.,1.,0.))),y=normalize(mix(cross(x,f),vec3(0.,1.,0.),.75));u=(k*.5+.5+iB.xy)*.5;w=q+(x*k.x+y*k.y)*s;o=(.75+.25*iB.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      f: 'uniform sampler2D tA;varying vec2 u,k;varying vec3 w;varying float o;void main(){vec4 t=texture2D(tA,u);float a=t.a*o*smoothstep(1.,.5,length(k)*.72);if(a<.004)discard;vec3 v=normalize(w-cameraPosition);float so=max(dot(v,vec3(-.90,.1,-.42)),0.);vec3 c=vec3(.24,.20,.35)*(.5+.75*t.g)+vec3(1.5,.78,.42)*(1.-t.r)*.62+vec3(.9,.55,.42)*t.g*.20+vec3(1.,.45,.16)*t.b*so*.5;c=mix(c*vec3(.34,.36,.48),c,smoothstep(-3.,16.,hm));gl_FragColor=vec4(air(c,w,.55),a);}' }), 2, 11);
  }

  // ── LA CAMÉRA ──   une verticale, le regard droit devant. La vitesse suit la hauteur : lente entre les arbres, large au-dessus, et elle s'éteint sans à-coup
  function hauteur(t) { var e = part(t, X.ALLUME, X.ARRIVE); e = e * e * e * (e * (e * 6 - 15) + 10); var k = Math.log(1 + HAUT * M / 9); return OEIL + HAUT * (Math.exp(k * e) - 1) / (Math.exp(k) - 1); }
  function viser(t) {
    var cam = X.K.cam, y = hauteur(t), e = y / HAUT, a = X.regard.x * .12; cam.near = Math.max(.35 / M, y * .02); cam.far = 2600; cam.fov = Math.min(74, 56 * Math.max(1, Math.min(1.25, .46 / cam.aspect))); if (cam.aspect > 1) cam.fov = 46;
    V.hm.value = MER * Math.pow(e, .8) * marche(0, .16, e) - 4.2 * (1 - marche(0, .16, e)); V.ech.value = ECH * (.5 + .5 * marche(0, .7, e));
    VUS.forEach(function (v) { v[0].visible = y * M >= v[1] && y * M <= v[2]; }); cam.position.set(0, y, 0); cam.lookAt(Math.sin(a), y + .035 * (1 - marche(0, .5, e)) + (-.115 + .175 * marche(TOP, TOP * .5, HAUT)) * marche(.12, 1, e), -Math.cos(a));
  }
  function charger(nom, cle, mip) { return new Promise(function (ok, non) { new THREE.TextureLoader().load(nom, function (t) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; if (!mip) t.generateMipmaps = false, t.minFilter = THREE.LinearFilter; V[cle].value = t; ok(); }, undefined, non); }); }

  Escale.decor({ neige: 2700 / M, foret: 1900 / M, viser: viser, repere: REP && function (v) { return v.set(PIC[0], TOP, PIC[2] - LOIN); }, images: function () { return Promise.all([charger('/annee/foret.webp', 'tF', true), charger('/annee/nuages.webp', 'tA')]); },
    objets: function () { return [leSol, foret, rayons, function () { V.tN.value = Bourgeons(X.h); mer(); }]; },
    terrains: function () { var g; return [trouverLePic, function () { g = X.terrain(massif, -110, 110, -70, 100, 300, 290, true); }, function () { terrain(g, X.cuire(g, 2048), -LOIN, true); },
      function () { g = X.terrain(vallee, -80, 80, -LOIN + 40, -1, 230, 250, true); }, function () { terrain(g, X.cuire(g, 2048), 0, true); },
      // derrière, d'autres sommets, plus bas
      function () { g = X.terrain(function (x, z) { return 6 + (cretes(x * .010 + 50, z * .010 + 20, 7) - .2) * 108 * marche(0, 60, -z); }, -520, 520, -420, 0, 220, 100); terrain(g, X.cuire(g, 1024), -LOIN - 90); }]; } });
})();

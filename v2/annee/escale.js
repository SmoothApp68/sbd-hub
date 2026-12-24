// L'ESCALE : le cardio de l'année, dehors, en trois temps : combien de fois (l'image est posée) ; un seul mouvement, calme, sans rien à lire ; l'arrêt, et le total. Jamais deux textes à la fois,
// jamais un chiffre pendant que ça bouge. Posée par montage.js au milieu d'un autre film, dont elle emprunte la carte graphique (`creer(canevas, dire, R)`). `FAITS.escale` dit tout : le total,
// sa mesure (la montée, sinon les kilomètres, sinon le temps), chaque sortie, un sommet connu dépassé. Ce fichier tient ce qui est commun ; le paysage et la caméra viennent d'un décor
// (escale-<lieu>.js, `Escale.decor`). Rien ici ne connaît la personne ; tout est fonction du temps.
var Escale = (function () {
  var S = FAITS.escale, V3 = THREE.Vector3, K = {}, regard = { x: 0, y: 0 }, DUREE = 13, ALLUME = 2.2, ARRIVE = 9.4, LIEU, W = 2, H = 2, R, scene, cam, U = {}, cible, Q = {}, fanions = [], sentier = [], cumul = [];
  var part = function (t, a, b) { t = (t - a) / (b - a); return t < 0 ? 0 : t > 1 ? 1 : t; }, doux = function (x) { return x * x * (3 - 2 * x); }, sortie = function (x) { return 1 - Math.pow(1 - x, 3); }, marche = function (a, b, x) { return doux(part(x, a, b)); };
  var g = 11; function h() { return (g = g * 16807 % 2147483647) / 2147483647; }

  // ── le relief ── un bruit, des crêtes ; chaque décor en fait son paysage
  var N = 256, BRUIT = new Float32Array(N * N).map(h);
  function bruit(x, y) { var i = Math.floor(x), j = Math.floor(y), u = doux(x - i), v = doux(y - j), a = (j & 255) * N, b = (j + 1 & 255) * N, c = i & 255, d = i + 1 & 255; return (BRUIT[a + c] * (1 - u) + BRUIT[a + d] * u) * (1 - v) + (BRUIT[b + c] * (1 - u) + BRUIT[b + d] * u) * v; }
  function cretes(x, y, n) { var s = 0, a = .5, w = 1, f = 1; for (var k = 0; k < n; k++) { var c = 1 - Math.abs(2 * bruit(x * f + 17 * k, y * f + 31 * k) - 1); c *= c * w; w = Math.min(1, c * 1.9); s += c * a; a *= .5; f *= 2.03; } return s; }

  // ── la lumière du soir ── cuite une fois dans une image, vue du dessus : le téléphone n'a plus qu'à la poser sur le relief
  var SOLEIL = new V3(-.90, .27, .12).normalize();
  var CIEL = 'vec3 ciel(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(1.5,.62,.27),vec3(.42,.26,.36),1.-exp(-y*7.));c=mix(c,vec3(.035,.06,.16),1.-exp(-y*3.1));float s=max(dot(normalize(d),vec3(-.90,.1,-.42)),0.);return c+vec3(1.,.42,.14)*(pow(s,4.)*.35+pow(s,30.)*.4);}';
  var GRAIN = 'uniform sampler2D tB;float fb(vec2 p){float s=0.,a=.5;p/=256.;for(int i=0;i<5;i++){s+=a*texture2D(tB,p).r;p=p*2.03+.17;a*=.5;}return s;}';
  function texBruit() { var d = new Uint8Array(N * N * 4); for (var i = 0; i < N * N; i++) d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = 255 * BRUIT[i], d[4 * i + 3] = 255; var t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
  function terrain(haut, x0, x1, z0, z1, nx, nz, ombre) {
    var P = new Float32Array(nx * nz * 3), L = new Float32Array(nx * nz).fill(1), uv = new Float32Array(nx * nz * 2), I = new Uint32Array((nx - 1) * (nz - 1) * 6), i, j, k, n = 0, dx = (x1 - x0) / (nx - 1), dz = (z1 - z0) / (nz - 1);
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { k = j * nx + i; P[3 * k] = x0 + dx * i; P[3 * k + 2] = z0 + dz * j; P[3 * k + 1] = haut(P[3 * k], P[3 * k + 2]); uv[2 * k] = i / (nx - 1); uv[2 * k + 1] = j / (nz - 1); }
    // l'ombre portée : on marche vers le soleil au-dessus du relief
    if (ombre) for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { k = j * nx + i; var o = 1, y = P[3 * k + 1]; for (var s = 1.2; s < 110; s *= 1.13) { var a = (i + SOLEIL.x * s / dx), b = (j + SOLEIL.z * s / dz); if (a < 0 || b < 0 || a >= nx - 1 || b >= nz - 1) break; var q = y + SOLEIL.y * s - P[3 * ((b | 0) * nx + (a | 0)) + 1]; o = Math.min(o, .5 + q / (.05 * s + .25)); if (o <= 0) { o = 0; break; } } L[k] = o; }
    for (j = 0; j < nz - 1; j++) for (i = 0; i < nx - 1; i++) { k = j * nx + i; I[n++] = k; I[n++] = k + nx; I[n++] = k + 1; I[n++] = k + 1; I[n++] = k + nx; I[n++] = k + nx + 1; }
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('aL', new THREE.BufferAttribute(L, 1)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeVertexNormals(); return G;
  }
  function cuire(G, taille) {
    var c = new THREE.WebGLRenderTarget(taille, taille, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); c.texture.anisotropy = 8;
    var m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, uniforms: { tB: U.tB, ne: { value: LIEU.neige }, he: { value: LIEU.herbe || 0 }, fo: { value: LIEU.foret || -999 } }, vertexShader: 'attribute float aL;varying vec3 w,n;varying float l;void main(){w=position;n=normal;l=aL;gl_Position=vec4(uv*2.-1.,0.,1.);}',
      fragmentShader: 'varying vec3 w,n;varying float l;uniform float ne,he,fo;' + GRAIN + 'void main(){vec3 N=normalize(n);vec3 A=abs(N);vec2 p=A.y>.62?w.xz:A.x>A.z?w.zy:w.xy;if(A.y<=.62&&fo>-900.)p.y*=.6;float b=fb(p*1.1+9.),b2=fb(p*4.3),b3=fb(p*vec2(1.4,6.)+30.);' +
        // les creux et les bosses que la grille du relief ne porte pas
        'vec2 e=vec2(.22,0.);float a0=fb(p*1.5);vec2 dd=vec2(a0-fb((p+e)*1.5),a0-fb((p+e.yx)*1.5));vec3 bo=A.y>.62?vec3(dd.x,0.,dd.y):A.x>A.z?vec3(0.,dd.y,dd.x):vec3(dd.x,dd.y,0.);N=normalize(N+bo*1.5);' +
        'float pl=smoothstep(.52-he*.4,.74-he*.3,normalize(n).y+.34*(b-.5)+.22*(b2-.5)),hau=smoothstep(ne-9.,ne+11.,w.y+26.*(b-.5));vec3 roc=mix(vec3(.085,.072,.072),vec3(.27,.225,.21),b2)*(.55+.9*b3);vec3 her=mix(vec3(.045,.06,.028),vec3(.17,.15,.055),b*.6+b2*.4);' +
        '' + (LIEU.champs ? '{vec2 r=mat2(.92,.39,-.39,.92)*w.xz,q=r/vec2(46.,34.);q.x+=floor(q.y)*.37;vec2 i=floor(q),f=fract(q);float k=fract(sin(dot(i,vec2(12.7,78.2)))*437.5),k2=fract(k*17.3),bo=smoothstep(0.,.03,min(min(f.x,1.-f.x)*1.3,min(f.y,1.-f.y)));vec3 ch=k<.34?vec3(.10,.15,.035):k<.62?vec3(.42,.27,.07):k<.82?vec3(.17,.20,.05):vec3(.16,.085,.05);ch*=.75+.35*step(.5,fract((k2<.5?r.x:r.y)*.42))+.5*(b2-.5);her=mix(vec3(.035,.055,.018),ch,bo);}' : '') + '{float f=smoothstep(fo+3.,fo-4.,w.y+14.*(b-.5))*smoothstep(.40,.56,normalize(n).y+.2*(b2-.5)),t=fb(p*13.),u=fb(p*13.+vec2(.5,.0));her=mix(her,vec3(.030,.050,.020)*(.4+2.6*t*t),f);pl=mix(pl,1.,f);N=normalize(N+vec3(u-t,0.,0.)*5.*f);}vec3 c=mix(mix(roc,her,pl),mix(roc,vec3(.80,.85,.95),pl),hau);float so=max(dot(N,vec3(' + SOLEIL.toArray().map(function (v) { return v.toFixed(4); }).join(',') + ')),0.)*smoothstep(0.,1.,l);' +
        'c*=vec3(1.68,.76,.34)*so+mix(vec3(.07,.02,.03),vec3(.085,.13,.30),N.y*.5+.5)*1.35;gl_FragColor=vec4(sqrt(c/2.),1.);}' });
    var s = new THREE.Scene(), o = new THREE.Mesh(G, m), v = R.getRenderTarget(); o.frustumCulled = false; s.add(o); R.setRenderTarget(c); R.render(s, cam); R.setRenderTarget(v); m.dispose(); return c.texture;
  }
  // le terrain à l'écran : l'image cuite, la brume de l'air, et la mer de nuages où il plonge
  function poserLeTerrain(G, tex, loin) {
    var o = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, tB: U.tB, T: U.T }, vertexShader: 'varying vec3 w;varying vec2 u;void main(){w=position;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 w;varying vec2 u;uniform sampler2D t;uniform float T;' + CIEL + GRAIN + 'void main(){vec3 c=texture2D(t,u).rgb;c*=c*2.;vec3 v=w-cameraPosition;float D=length(v);v/=D;c=mix(c,ciel(normalize(vec3(v.x,.05+max(v.y,0.)*.5,v.z)))*.62,1.-exp(-D*' + (loin ? LIEU.brume ? '.0016' : '.0042' : LIEU.brume || '.0011') + '));' +
        'float n=fb(w.xz*.09+vec2(T*.12,0.));c=mix(c,mix(vec3(.40,.28,.36),vec3(1.05,.60,.42),n),smoothstep(' + (loin ? '36.,6.' : '17.,3.') + ',w.y-16.*(n-.5))*.95*smoothstep(' + (loin ? '0.,1.' : '34.,80.') + ',D));gl_FragColor=vec4(c,1.);}' }));
    o.frustumCulled = false; scene.add(o);
  }
  function creerLeCiel() {
    var o = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { T: U.T }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      fragmentShader: CIEL + 'varying vec3 d;uniform float T;float q(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}void main(){vec3 n=normalize(d);vec3 c=ciel(n);vec2 s=vec2(atan(n.x,-n.z),n.y)*62.,i=floor(s),f=fract(s)-.5;float r=q(i);vec2 o=vec2(q(i+7.),q(i+13.))-.5;c+=step(.86,r)*smoothstep(.055,0.,length(f-o*.7))*smoothstep(.16,.5,n.y)*(.5+1.6*q(i+3.))*(.75+.25*sin(T*2.+r*90.));gl_FragColor=vec4(c,1.);}' }));
    o.renderOrder = -5; o.frustumCulled = false; scene.add(o);
    if (!LIEU.chemin) return;   // la montagne a sa mer de nuages
    var m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 900).rotateX(-Math.PI / 2).translate(0, 5.5, -260), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tB: U.tB, T: U.T }, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 w;uniform float T;' + CIEL + GRAIN + 'void main(){vec2 p=w.xz*.09+vec2(T*.12,0.);float a=fb(p),b=fb(p+vec2(.5,-.2));vec3 v=w-cameraPosition;float D=length(v);vec3 c=mix(vec3(.32,.23,.35),vec3(1.2,.66,.43),clamp(.42+(a-b)*3.4+.6*(a-.5),0.,1.));c=mix(c,ciel(normalize(vec3(v.x,20.,v.z)))*.7,1.-exp(-D*.0028));gl_FragColor=vec4(c,smoothstep(70.,150.,D)*(.72+.28*smoothstep(.3,.6,a)));}' }));
    m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }

  // ── le chemin ── une ligne de lumière, du départ à l'arrivée ; `cumul` : la part déjà faite (la hauteur gagnée en montagne, la longueur sur la route)
  function tracer() {
    var n, i, ys; sentier = LIEU.chemin(); n = sentier.length - 1;
    ys = sentier.map(function (p) { return p.y; }); sentier.forEach(function (p, i) { var a = 0, c = 0; for (var k = -5; k <= 5; k++) if (ys[i + k] !== undefined) { a += ys[i + k]; c++; } p.y = Math.max(p.y, a / c); });
    cumul = [0]; for (i = 1; i <= n; i++) cumul.push(cumul[i - 1] + LIEU.part(sentier[i - 1], sentier[i])); var T = cumul[n]; cumul = cumul.map(function (c) { return c / T; }); 
    var P = [], D = [], A = [], I = []; sentier.forEach(function (p, i) { var a = sentier[Math.max(0, i - 8)], b = sentier[Math.min(n, i + 8)]; [-1, 1].forEach(function (s) { P.push(p.x, p.y + .15, p.z); D.push(b.x - a.x, b.y - a.y, b.z - a.z); A.push(cumul[i], s); }); if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1); });
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); G.setAttribute('aU', new THREE.Float32BufferAttribute(A, 2)); G.setIndex(I);
    var o = new THREE.Mesh(G, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { p: U.p, T: U.T }, vertexShader: 'attribute vec3 aD;attribute vec2 aU;varying vec2 u;void main(){vec3 v=cameraPosition-position;float D=length(v);vec3 n=normalize(cross(v,aD));u=aU;gl_Position=projectionMatrix*viewMatrix*vec4(position+n*aU.y*(' + LIEU.trait + ' + D/125.),1.);gl_Position.z-=.004*gl_Position.w;}',
      fragmentShader: 'varying vec2 u;uniform float p,T;void main(){float a=abs(u.y),f=smoothstep(.0008,-.0008,u.x-p),t=exp(-max(0.,p-u.x)*26.)*f;float c=smoothstep(.20,.07,a),g=pow(max(1.-a,0.),2.6);vec3 k=vec3(3.4,2.3,1.15)*c+vec3(1.1,.36,.07)*g*(.55+1.3*t);k+=vec3(3.,1.8,.8)*c*t;gl_FragColor=vec4(k*f+vec3(.10,.085,.08)*smoothstep(.16,.06,a)*(1.-f),1.);}' }));
    o.renderOrder = 3; o.frustumCulled = false; scene.add(o);
  }
  function indice(c) { var a = 0, b = cumul.length - 1; while (a < b) { var m = a + b >> 1; if (cumul[m] < c) a = m + 1; else b = m; } return a; }
  function lieu(c, v) { var i = Math.max(1, indice(c)), a = cumul[i - 1], k = (c - a) / Math.max(1e-6, cumul[i] - a); return v.copy(sentier[i - 1]).lerp(sentier[i], Math.max(0, Math.min(1, k))); }

  // ── les sorties ── un fanion chacune ; au-delà de soixante, un fanion en porte plusieurs, à la dernière hauteur du lot
  function lumineux() { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,220,160,1)'); q.addColorStop(.2, 'rgba(255,150,60,.5)'); q.addColorStop(1, 'rgba(255,110,30,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
  function planter() {
    var n = S.sorties.length, lot = Math.ceil(n / 60), s = 0, total = S.sorties.reduce(function (a, b) { return a + b; }, 0), petit = Math.max(.5, Math.min(1, Math.sqrt(16 / Math.ceil(n / lot)))), eclat = lumineux();
    var mat = new THREE.MeshBasicMaterial({ color: 0xcfc4b8 }), toile = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { T: U.T }, vertexShader: 'uniform float T;varying float o;void main(){vec3 p=position;float a=p.x/2.3,f=T*5.+(modelMatrix[3][0]+modelMatrix[3][2])*3.;p.z+=.28*sin(a*6.5-f)*a;p.y-=.16*a+.05*sin(a*5.-f)*a;o=cos(a*6.5-f)*a;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying float o;void main(){gl_FragColor=vec4(vec3(1.05,.13,.02)*(1.+.38*o),1.);}' });
    var GM = new THREE.CylinderGeometry(.06, .06, 3.6, 6).translate(0, 1.8, 0), GF = new THREE.PlaneGeometry(2.3, 1.25, 12, 4).translate(1.15, 2.95, 0);
    S.sorties.forEach(function (d, k) { s += d; if ((k + 1) % lot && k < n - 1) return; var c = s / total, der = k === n - 1, o = new THREE.Group(), l = new THREE.Sprite(new THREE.SpriteMaterial({ map: eclat, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); lieu(c, o.position); if (LIEU.bord) o.position.z += LIEU.bord * (k % 2 ? 1 : -1); o.rotation.y = LIEU.face || 0; o.add(new THREE.Mesh(GM, mat), new THREE.Mesh(GF, toile)); l.position.copy(o.position); l.position.y += der ? 3 : .8; l.renderOrder = 4; scene.add(o, l); fanions.push({ o: o, l: l, c: c, n: k + 1, der: der, e: der ? 2.1 : petit, t: 0 }); });
  }
  function avancee(t) { var x = part(t, ALLUME, ARRIVE); return x < .5 ? 2 * x * x * (1 - .25 * (1 - 2 * x)) : 1 - Math.pow(1 - x, 2) * 2 * (1 - .25 * (2 * x - 1)); }
  // une matière simple, dans la lumière du soir : le ciel par-dessus, le soleil bas par le côté, un reflet
  function matiere(c, brille, plus) { return new THREE.ShaderMaterial(Object.assign({ uniforms: { tB: U.tB, c: { value: new THREE.Color(c) }, b: { value: brille || 0 } }, vertexShader: 'varying vec3 n,w;void main(){vec4 p=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;m=mat3(instanceMatrix)*m;\n#endif\nn=normalize(mat3(modelMatrix)*m);p=modelMatrix*p;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: CIEL + GRAIN + 'varying vec3 n,w;uniform vec3 c;uniform float b;void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),v=normalize(w-cameraPosition),s=normalize(vec3(-.90,.27,.12)),k=c;\n#ifdef FEUILLES\nvec2 q=vec2(w.x+w.z,w.y*.6);float g=fb(q*7.),g2=fb(q*26.+vec2(w.x-w.z)*9.);if(dot(-v,N)<.62*g2+.16)discard;k*=.25+1.1*g+.9*g2*g2;N=normalize(N+(vec3(g,g2,fb(q*15.+40.))-.5)*1.5);\n#endif\nvec3 o=k*(vec3(1.7,.76,.34)*max(dot(N,s),0.)+mix(vec3(.09,.04,.05),vec3(.11,.16,.33),N.y*.5+.5)*1.4);vec3 r=reflect(v,N);float f=pow(1.-clamp(dot(-v,N),0.,1.),4.);o+=b*(ciel(vec3(r.x,abs(r.y),r.z))*(.16+.6*f)+vec3(2.6,1.3,.6)*pow(max(dot(r,s),0.),40.));float D=length(w-cameraPosition);o=mix(o,ciel(vec3(v.x,.05+max(v.y,0.)*.5,v.z))*.62,1.-exp(-D*.0008));gl_FragColor=vec4(o,1.);}' }, plus || {})); }

  // la prise de vue des longs trajets : on file au ras du chemin, puis on décolle en reculant, pendant que la lumière va seule jusqu'à l'horizon. `suivre` : ce qui avance avec la caméra
  function filer(o) {
    var axe = o.axe, A = new V3(), B = new V3(), Z = new V3(), C = new V3();
    return function (t) {
      var f = marche(3.7, ARRIVE, t), recul = Math.max(1, .5 / cam.aspect);
      lieu(avancee(t < 3.7 ? t : 3.7 + .75 * (1 - Math.exp(-(t - 3.7) / .75))), Z);
      var x = Z.x, cap = Math.atan2(axe(x + 9) - axe(x - 1), 10), vire = Math.atan2(axe(x + 26) - axe(x + 12), 14) - cap, h = f, y = (cap + vire * .5) * (1 - f) + regard.x * .35, bas = -.20 + .02 * f - .12 * Math.sin(Math.PI * f);
      A.set(x - Math.cos(cap) * 2.1, Z.y + o.haut, Z.z - Math.sin(cap) * 2.1); C.set(-46 - 5 * part(t, ARRIVE, DUREE), 100, 8); A.set(A.x + (C.x - A.x) * f * f, A.y + (C.y - A.y) * h, A.z + (C.z - A.z) * f);
      B.set(A.x + Math.cos(y), A.y + Math.tan(bas), A.z + Math.sin(y)); cam.fov = Math.min(80, (64 + (46 - 64) * f) * recul); cam.position.copy(A); cam.lookAt(B); cam.rotateZ(-vire * .15 * (1 - f)); if (o.suivre) o.suivre(t, { x: x, y: Z.y, z: Z.z, cap: cap, vire: vire });
    };
  }

  // ── les mots ──
  var toile = document.createElement('canvas'), gt = toile.getContext('2d'), tex, dernier = '';
  // un texte à la fois : combien de fois ; le nom du sommet dépassé, sans chiffre, quand la montée s'éteint ; le total ; sous lui, le reste
  function ecrire(t) {
    var u = Math.min(W / 1080, H / 1920), hh = Math.max(H, 2200 * u), o = [], dit = function (a, y, taille, texte, police, poids, fin) { var e = doux(part(t, a, a + .6)) * (1 - doux(part(t, fin || DUREE + 1, (fin || DUREE + 1) + .5))); if (texte && e > .004) o.push([texte, y, taille, police, poids, +e.toFixed(2)]); };
    dit(.45, .2, 128, S.debut, 'Barlow Condensed', 800, ALLUME + .1); dit(ARRIVE - .1, .23, 236, S.dit, 'Barlow Condensed', 800); dit(ARRIVE + 1.1, .285, 54, S.suite, 'Barlow', 500);
    var m = LIEU.repere, q = null; if (m) { q = m(new V3()).project(cam); q = [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, +(marche(ARRIVE - 2.1, ARRIVE - 1.5, t) * (1 - marche(ARRIVE - .7, ARRIVE - .2, t))).toFixed(2)]; }
    var k = W + 'x' + H + JSON.stringify([o, q && q[2] ? q.map(function (v) { return +v.toFixed(2); }) : 0]); if (k === dernier) return; dernier = k; gt.clearRect(0, 0, W, H); gt.fillStyle = '#fff'; gt.textAlign = 'center';
    o.forEach(function (x) { var s = x[2] * u; gt.globalAlpha = x[5]; gt.font = x[4] + ' ' + s + 'px "' + x[3] + '"'; var l = gt.measureText(x[0]).width; if (l > W * .88) { s *= W * .88 / l; gt.font = x[4] + ' ' + s + 'px "' + x[3] + '"'; } gt.shadowColor = 'rgba(0,0,0,.5)'; gt.shadowBlur = 26 * u; gt.fillText(x[0], W / 2, x[1] * hh); });
    if (q && q[2]) { gt.globalAlpha = q[2]; gt.font = '500 ' + 40 * u + 'px Barlow'; gt.shadowColor = 'rgba(0,0,0,.6)'; gt.shadowBlur = 18 * u; gt.fillText(S.repere.dit, q[0], q[1] - 92 * u); gt.fillRect(q[0] - 1.5 * u, q[1] - 72 * u, 3 * u, 54 * u); }
    gt.globalAlpha = 1; gt.shadowBlur = 0; tex.needsUpdate = true;
  }

  // ── l'image ──
  function creer(canvas, dire, r) {
    R = K.R = r || new THREE.WebGLRenderer({ canvas: canvas, antialias: false, preserveDrawingBuffer: true }); scene = K.scene = new THREE.Scene(); cam = K.cam = new THREE.PerspectiveCamera(47, .5, .5, 2000); U.T = { value: 0 }; U.p = { value: 0 }; U.tB = { value: texBruit() };
    var etapes = (LIEU.images ? [LIEU.images] : []).concat(LIEU.terrains(X), creerLeCiel, LIEU.chemin ? [tracer, planter] : [], LIEU.objets(X), [image, function () { taille(360, 780); dessiner(1); dessiner(ARRIVE); }]);
    return etapes.reduce(function (p, f, i) { return p.then(f).then(function () { if (dire) dire((i + 1) / etapes.length); return new Promise(function (ok) { setTimeout(ok, 0); }); }); }, Promise.resolve());
  }
  function image() {
    tex = new THREE.CanvasTexture(toile); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.premultiplyAlpha = false; Q.s = new THREE.Scene(); Q.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); Q.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: null }, x: { value: tex }, t: U.T }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 u;uniform sampler2D a,x;uniform float t;vec3 ac(vec3 v){return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}void main(){vec2 q=u-.5;vec3 s=texture2D(a,u).rgb;s*=1.-dot(q,q)*.7;s*=1.-.35*smoothstep(.70,.9,u.y);s=pow(ac(s*.72),vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453);s+=(g-.5)*.02;vec4 w=texture2D(x,u);gl_FragColor=vec4(mix(s,w.rgb,w.a),1.);}' });
    var o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), Q.m); o.frustumCulled = false; Q.s.add(o);
  }
  var lissage = 4;
  function taille(w, h2) { w = Math.round(w / 2) * 2; h2 = Math.round(h2 / 2) * 2; if (w === W && h2 === H && cible) return; W = w; H = h2; R.setPixelRatio(1); if (R.domElement.width !== w || R.domElement.height !== h2) R.setSize(w, h2, false); if (cible) cible.dispose(); cible = new THREE.WebGLRenderTarget(w, h2, { type: THREE.HalfFloatType, samples: lissage }); toile.width = w; toile.height = h2; tex.dispose(); dernier = ''; }
  function alleger() { if (lissage === 2) return; lissage = 2; cible.dispose(); cible = null; taille(W, H); }
  function dessiner(t) {
    t = Math.max(0, Math.min(DUREE, t)); var p = avancee(t); U.T.value = t; U.p.value = p; var asp = W / H; cam.aspect = asp; cam.fov = LIEU.fov || 47; LIEU.viser(t, p, X); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    fanions.forEach(function (f) { var q = instant(f.c), k = part(t, q, q + .5), e = k <= 0 ? 0 : 1 + Math.pow(1 - k, 2) * Math.sin(k * 11) * .55 - Math.pow(1 - k, 6), d = f.e * (.55 + f.o.position.distanceTo(cam.position) / 190); f.o.visible = f.l.visible = k > 0; f.o.scale.set(d * Math.max(.01, e), d * Math.max(.01, e), d * Math.max(.01, e)); f.l.scale.setScalar((f.der ? 15 : 7 * f.e) * (.25 + f.o.position.distanceTo(cam.position) / 230) * (1 + 1.1 * Math.pow(1 - k, 2))); f.l.material.opacity = (f.der ? .8 : .26) + .7 * Math.pow(1 - k, 2); });
    ecrire(t); Q.m.uniforms.a.value = cible.texture; R.setRenderTarget(cible); R.render(scene, cam); R.setRenderTarget(null); R.render(Q.s, Q.c);
  }
  // l'instant où la lumière atteint une hauteur (l'avancée est croissante)
  var INSTANTS = {}; function instant(c) { if (INSTANTS[c] !== undefined) return INSTANTS[c]; var a = ALLUME, b = ARRIVE; for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if (avancee(m) < c) a = m; else b = m; } return INSTANTS[c] = b; }
  function coups() { var s = 0, T = S.sorties.reduce(function (a, b) { return a + b; }, 0); return S.sorties.map(function (d) { s += d; return instant(s / T); }); }
  // ce que les décors empruntent
  var X = { matiere: matiere, filer: filer, S: S, K: K, U: U, CIEL: CIEL, GRAIN: GRAIN, BRUIT: BRUIT, SOLEIL: SOLEIL, h: h, part: part, doux: doux, marche: marche, sortie: sortie, bruit: bruit, cretes: cretes, terrain: terrain, cuire: cuire, poserLeTerrain: poserLeTerrain, lieu: lieu, avancee: avancee, regard: regard, ALLUME: ALLUME, ARRIVE: ARRIVE, DUREE: DUREE };
  return { X: X, decor: function (d) { LIEU = d; }, DUREE: DUREE, ARRIVE: ARRIVE, ALLUME: ALLUME, HEURES: [[0, 0], [DUREE, DUREE]], CHAPITRES: [{ cle: 'escale', nom: S.nom, de: 0, a: DUREE, photo: DUREE - .6 }], CHOCS: [], ESSAI: [1.5, 5.4, 10.6], MOMENTS: [1.5, 5.4, 10.6], PHOTO: .7, coups: coups, creer: creer, dessiner: dessiner, taille: taille, alleger: alleger, regard: regard, K: K, L: function () { return [W, H]; } };
})();

// LE DÉCOR : le ciel, l'air, les nuages, la mer, les repères et l'échelle. Tout est à sa vraie taille, en mètres. La lumière est une seule formule, ciel(direction), que tout le monde lit :
// le fond, les reflets de l'acier et de l'eau, la couleur du lointain. Aucun lancer de rayons sur le téléphone : les nuages en volume sont cuits d'avance (nuages.webp).
var Decor = (function () {
  var V3 = THREE.Vector3, C = {}, D = {}, graine = 7;
  function h() { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }
  var u = function (v) { return { value: v }; };
  var U = { uS: u(new V3(-1, .02, 0)), uZ: u(new V3()), uM: u(new V3()), uH: u(new V3()), uL: u(new V3()), uAlt: u(0), uAir: u(1e-4), uBrume: u(0), uBr: u(new V3()), uT: u(0), uPix: u(.001), uPlafond: u(1400), uEt: u(1), uLp: u(new V3(1.7, 4.4, -1.5)), uLi: u(1), tB: u(null), tN: u(null),
    uFront: u(0), uLum: u(1), uEch: u(1), uSeq: u(new THREE.Vector4(0, 0, 0, 0)), uVit: u(0), uPas: u(.5), uY0: u(2.4), uBase: u(0), tR: u(null), uHaut: u(1) };

  // ── la formule commune ──
  var CIEL = 'precision highp float;uniform vec3 uS,uZ,uM,uH,uL,uBr,uLp;uniform float uAlt,uAir,uBrume,uT,uPlafond,uLi;uniform sampler2D tB;' +
    'vec3 ciel(vec3 d){float y=max(d.y,0.);vec3 c=mix(uH,uM,1.-exp(-y*8.5));c=mix(c,uZ,1.-exp(-y*2.6));float s=max(dot(d,uS),0.),b=exp(-abs(d.y-uS.y*.5)*4.2);' +
    'vec2 a=normalize(d.xz+1e-5),e=normalize(uS.xz);float az=max(dot(a,e),0.);c+=uL*(pow(az,5.)*b*.075+pow(s,14.)*.055+pow(s,90.)*.10+pow(s,900.)*.30);return c;}' +
    'vec3 loin(vec3 d){return ciel(normalize(vec3(d.x,max(d.y,0.)*.6+.004,d.z)))*.94;}' +
    'vec3 voiler(vec3 c,vec3 p){vec3 v=p-cameraPosition;float D=length(v);vec3 d=v/max(D,1e-3);float ya=max(0.,min(p.y,cameraPosition.y)+uAlt);c=mix(c,loin(d),1.-exp(-D*uAir*exp(-ya/1300.)));' +
    'return mix(c,uBr*(.75+.9*pow(max(dot(d,uS),0.),3.)),1.-exp(-D*uBrume));}' +
    'vec3 lampe(vec3 p,vec3 n){vec3 l=uLp-vec3(p.x,p.y+uAlt,p.z);float r=dot(l,l);l/=sqrt(r);return vec3(1.,.60,.27)*uLi*max(dot(n,l)*.85+.15,0.)*smoothstep(.15,.75,l.y)*13./(r+1.2);}';
  var TETE = 'uniform float uAlt;varying vec3 vP,vN;';
  function mat(o) { var un = {}; Object.keys(U).forEach(function (k) { un[k] = U[k]; }); Object.keys(o.u || {}).forEach(function (k) { un[k] = o.u[k]; });
    return new THREE.ShaderMaterial(Object.assign({ uniforms: un, vertexShader: 'precision highp float;' + o.v, fragmentShader: CIEL + o.f }, o.m || {})); }
  function ajouter(parent, g, m, ordre) { var x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = ordre || 0; parent.add(x); return x; }
  function inst(g, n, attr) { var i = new THREE.InstancedBufferGeometry(); i.index = g.index; Object.keys(g.attributes).forEach(function (k) { i.setAttribute(k, g.attributes[k]); }); Object.keys(attr).forEach(function (k) { i.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(attr[k][0]), attr[k][1])); }); i.instanceCount = n; return i; }

  // ── les bruits, tirés d'une graine : tB (bruit simple), tN (des bourgeons de nuage : hauteur) ──
  function bruits() {
    var n = 128, d = new Uint8Array(n * n * 4), i; for (i = 0; i < d.length; i++) d[i] = h() * 255; U.tB.value = tex(d, n);
    var x, y, m = 256, o = new Uint8Array(m * m * 4), H = new Float32Array(m * m);
    [[7, .56], [15, .27], [33, .13], [71, .06]].forEach(function (oc) { var g = oc[0], P = [], a, b; for (a = 0; a < g * g; a++) P.push([h(), h(), .75 + .5 * h()]);
      for (y = 0; y < m; y++) for (x = 0; x < m; x++) { var fx = x / m * g, fy = y / m * g, ix = fx | 0, iy = fy | 0, best = 9; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) { var q = P[((iy + b + g) % g) * g + (ix + a + g) % g], u = ix + a + q[0] - fx, v = iy + b + q[1] - fy, e = (u * u + v * v) * q[2]; if (e < best) best = e; } H[y * m + x] += oc[1] * (1 - Math.min(1, best * 1.15)); } });
    // la hauteur, et sa pente sur les deux axes : la lumière des nuages se lit d'un coup, sans marches
    for (y = 0; y < m; y++) for (x = 0; x < m; x++) { i = y * m + x; var px = H[y * m + (x + 1) % m] - H[y * m + (x + m - 1) % m], py = H[((y + 1) % m) * m + x] - H[((y + m - 1) % m) * m + x], b8 = function (v) { return Math.max(0, Math.min(255, Math.round(127.5 + v * m / 2 / 40 * 127.5))); }; o[4 * i] = Math.min(255, H[i] * 262); o[4 * i + 1] = b8(px); o[4 * i + 2] = b8(py); o[4 * i + 3] = 255; } U.tN.value = tex(o, m, true);
  }
  function tex(d, n, mip) { var t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!mip; t.anisotropy = mip ? 4 : 1; t.needsUpdate = true; return t; }

  // ── LE CIEL ──   plein écran, derrière tout : la formule, le soleil, le chronomètre qui l'entoure, les étoiles, des voiles de cirrus
  function ciel(S) {
    C.inv = u(new THREE.Matrix4()); C.uRond = u(new THREE.Vector4(0, 0, 0, 60)); C.uDisque = u(1);
    ajouter(S, new THREE.PlaneGeometry(2, 2), mat({ u: { inv: C.inv, uRond: C.uRond, uDisque: C.uDisque, uEt: U.uEt }, m: { depthTest: false, depthWrite: false },
      v: 'varying vec3 d;uniform mat4 inv;void main(){vec4 w=inv*vec4(position.xy,1.,1.);d=w.xyz/w.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}',
      f: 'varying vec3 d;uniform vec4 uRond;uniform float uDisque,uEt;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
        'float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*texture2D(tB,p).r;p=p*2.03+.17;a*=.5;}return s;}' +
        'void main(){vec3 D=normalize(d);vec3 c=ciel(D);float y=max(D.y,0.);' +
        'if(uEt>.01){vec3 q=D*170.,i=floor(q),f=fract(q)-.5;float r=hh(i),m=step(.972,r),e=hh(i+3.7);vec3 o=(vec3(hh(i+1.3),hh(i+2.1),e)-.5)*.6;float l=length(f-o);c+=m*uEt*(.25+1.6*e*e)*exp(-l*l*90.)*mix(vec3(1.,.8,.62),vec3(.7,.85,1.),hh(i+5.))*smoothstep(.02,.35,y)*(.8+.2*sin(uT*3.+r*900.));}' +
        // les cirrus : de longs fils, allumés du côté du soleil
        'vec2 p=D.xz/(y+.16);float ci=smoothstep(.50,.82,fb(p*vec2(.030,.085)+vec2(uT*.0004,.3)))*smoothstep(.03,.22,y)*.42;float so=max(dot(D,uS),0.);c=mix(c,mix(uM*1.25,uH*1.05+uL*(.05+.30*pow(so,6.)),.62),ci);' +
        'vec3 X=normalize(cross(vec3(0.,1.,0.),uS)),Y=cross(uS,X);vec2 g=vec2(dot(D,X),dot(D,Y));float R=length(g),fw=max(fwidth(R),1e-5);if(dot(D,uS)>0.){' +
        'float dq=1.-smoothstep(.0262-fw,.0262+fw,R);c+=uL*uDisque*dq*(1.2+1.2*sqrt(max(0.,1.-R*R/.00069)));' +
        // le chronomètre : un tour = le record. uRond : début, fin, présence, nombre de secondes
        'if(uRond.z>.001){float an=fract(atan(-g.x,g.y)/6.28318+1.),an2=an*uRond.w,k=abs(fract(an2+.5)-.5)/uRond.w*6.28318*R;float tr=1.-smoothstep(.00042,.00042+fw,k);float bd=smoothstep(.0385-fw,.0385,R)*(1.-smoothstep(.0412,.0412+fw,R));' +
        'float lu=1.-smoothstep(uRond.y-fw/.25,uRond.y,an),av=1.-step(uRond.x,an);vec3 co=mix(vec3(1.,.60,.18)*3.2,vec3(1.,.96,.9)*2.2,av);c=mix(c,mix(c*.62,co,lu),bd*(1.-tr*.9)*uRond.z);}}' +
        'gl_FragColor=vec4(c,1.);}' }), -100);
  }

  // ── LES TUBES ──   tout ce qui est de métal : du point a au point b, rayon r. e : 0 acier, 1 éclairé (la tour, la nuit), 2 façade de verre
  var TUBE_V = TETE + 'uniform float uPix;varying float vE,vF;varying vec3 vL;vec3 poser(vec3 a,vec3 b,float r,vec3 p,vec3 n){vec3 k=b-a,x=normalize(k),s=normalize(abs(x.y)>.95?cross(x,vec3(0.,0.,1.)):cross(x,vec3(0.,1.,0.))),t=cross(s,x);vec3 q=a+k*(p.y+.5);q.y-=uAlt;float mi=distance(q,cameraPosition)*uPix;vF=min(1.,r/mi);r=max(r,mi);vN=normalize(s*n.x+t*n.z);return q+(s*p.x+t*p.z)*r;}';
  var ACIER = 'varying vec3 vP,vN,vL;varying float vE,vF;vec3 acier(vec3 al,vec3 N,float br){vec3 v=normalize(vP-cameraPosition);if(dot(N,v)>0.)N=-N;vec3 r=reflect(v,N);float f=.35+.65*pow(1.-clamp(-dot(v,N),0.,1.),4.);vec3 am=mix(uH*.35,uZ*.8+uM*.35,N.y*.5+.5);' +
    'return al*(am*.55+uL*max(dot(N,uS),0.)*.30+lampe(vP,N))+ciel(normalize(r+vec3(0.,.02,0.)))*f*.55*br+uL*pow(max(dot(r,uS),0.),40.)*.8*br+lampe(vP,normalize(N+r*.4))*pow(max(dot(r,normalize(uLp-vec3(vP.x,vP.y+uAlt,vP.z))),0.),24.)*2.4*br;}';
  function tubes(S, L, faces, m) {
    var a = [], b = [], r = []; L.forEach(function (l) { a.push(l[0], l[1], l[2]); b.push(l[3], l[4], l[5]); r.push(l[6], l[7] || 0); });
    return ajouter(S, inst(new THREE.CylinderGeometry(1, 1, 1, faces, 1, faces > 8 ? false : true), L.length, { iA: [a, 3], iB: [b, 3], iR: [r, 2] }), mat({
      v: TUBE_V + 'attribute vec3 iA,iB;attribute vec2 iR;void main(){vE=iR.y;vec3 q=poser(iA,iB,iR.x,position,normal);if(abs(normal.y)>.5)vN=normalize(iB-iA)*normal.y;vP=q;vL=vec3(q.x,q.y+uAlt,q.z);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      f: ACIER + (m || 'uniform float uNuit;') + 'uniform float uEt;void main(){vec3 c=acier(vec3(.20,.21,.23),normalize(vN),vE>.5?.12:.8);' +
        'if(vE>1.5){float y=vL.y/3.9,fy=fwidth(y);vec2 w=vec2(floor(y),floor(atan(vN.x,vN.z)*14.));float r=texture2D(tB,(w+.5)/128.).r,g=smoothstep(.30,.30+fy,fract(y))*(1.-smoothstep(1.-fy,1.,fract(y)));g=mix(g,.6,smoothstep(.3,1.,fy));c+=vec3(1.,.74,.42)*uEt*g*mix(step(.52,r)*(.35+r*.9),.36,smoothstep(.10,.32,fy))*(.55+.45*smoothstep(828.,200.,vL.y));}' +
        'else if(vE>.5){float y=vL.y;c+=vec3(1.,.52,.14)*(uEt*.95+.02)*(.42+.58*exp(-abs(y-57.)/26.)+.5*exp(-abs(y-116.)/22.)+.45*exp(-abs(y-276.)/20.))*vF;}' +
        'gl_FragColor=vec4(voiler(c,vP),1.);}' }), 0);
  }

  // ── L'ÉCHELLE ──   un barreau = une traction. De près, de vrais tubes ; de loin, un ruban dont chaque pixel sait combien de barreaux il couvre (rien ne scintille), et qui file quand la caméra va vite.
  var LUM = 'uniform float uFront,uLum,uPas,uY0;uniform vec4 uSeq;const vec3 OR=vec3(1.,.50,.12);float allume(float k){float f=1.-smoothstep(uFront-14.,uFront,k);float t=exp(-abs(uFront-k)*.05);return f*(uLum+t*uLum*1.5);}' +
    'vec4 suite(float k){float i=k-uSeq.x;if(i<-.5||i>uSeq.z-.5)return vec4(0.);float n=1.-step(uSeq.y-.5,i);return vec4(mix(OR*3.4+uL*.1,vec3(.86,.90,1.)*.95,n),uSeq.w);}';
  function echelle(S, H, larg) {
    var N = 150, dem = larg / 2;
    var g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), i = inst(g, N, { iK: [Array.from({ length: N }, function (_, k) { return k; }), 1] });
    C.barreaux = ajouter(S, i, mat({ u: { tR: U.tR, uOp: C.uOp = u(1) }, m: { transparent: true, side: THREE.DoubleSide },
      v: TUBE_V + 'attribute float iK;uniform float uBase,uPas,uY0,uHaut;varying float vK;varying vec3 vO;void main(){vE=0.;vK=uBase+iK;float s=clamp(uHaut-vK,0.,1.);s=s*s*(3.-2.*s);float y=uY0+vK*uPas;float l=' + dem.toFixed(3) + '*s;vec3 q=poser(vec3(-l,y,0.),vec3(l,y,0.),.0175,position,normal);vO=vec3((position.y)*2.*l,0.,atan(normal.z,normal.x));vP=q;vL=q;if(s<.01)q=vec3(0.,-1e4,0.);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      f: ACIER + LUM + 'uniform float uOp;uniform sampler2D tR;varying float vK;varying vec3 vO;void main(){float k=floor(vK+.5);vec3 N=normalize(vN);float g=texture2D(tB,vec2(vO.x*1.9+k*.13,vO.z*.16)).r,g2=texture2D(tB,vec2(vO.x*7.1,vO.z*.5+k*.3)).r;' +
        'float rec=texture2D(tR,(vec2(mod(k,128.),floor(k/128.))+.5)/128.).r;float mains=smoothstep(.135,.05,abs(abs(vO.x)-.235)+(g-.5)*.10);float cr=mains*max(rec,k<.5?1.:0.)*smoothstep(.12,.55,g*.6+g2*.4+.12);' +
        'vec3 c=acier(vec3(.24,.25,.27),N,1.-cr*.9);vec3 craie=vec3(.86,.85,.83)*(uL*(max(dot(N,uS),0.)*.42+.05)+uM*.75+uZ*.4+uH*.25+lampe(vP,N)*1.15);c=mix(c,craie,cr);' +
        'c+=OR*allume(k)*(.75+.5*g)*(1.-.6*cr);vec4 s=suite(k);c=mix(c,s.rgb*(.8+.4*g2),s.a);' +
        'float D=distance(vP,cameraPosition);gl_FragColor=vec4(voiler(c,vP),uOp*(1.-smoothstep(29.,38.,D)));}' }), 5);
    // les deux montants : des tubes d'une traite, repris tout autour de la caméra
    C.montants = ajouter(S, inst(new THREE.CylinderGeometry(1, 1, 1, 14, 60, true), 2, { iK: [[-1, 1], 1] }), mat({ u: { uBas: C.uBas = u(0), uTop: C.uTop = u(60) },
      v: TUBE_V + 'attribute float iK;uniform float uBas,uTop;void main(){vE=0.;float t=position.y+.5;float y=mix(uBas,uTop,t);vec3 q=vec3(iK*' + (dem + .02).toFixed(3) + ',y-uAlt,0.);float mi=distance(q,cameraPosition)*uPix;float r=max(.028,mi);vF=.028/r;vN=vec3(normal.x,0.,normal.z);q+=vec3(position.x,0.,position.z)*r;vP=q;vL=vec3(q.x,y,q.z);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      f: ACIER + LUM + 'void main(){vec3 c=acier(vec3(.20,.21,.23),normalize(vN),1.);float k=(vL.y-uY0)/uPas;c+=OR*allume(k)*.10*vF*smoothstep(-1.,5.,k);gl_FragColor=vec4(voiler(c,vP),1.);}' }), 4);
    // le ruban
    var pg = new THREE.PlaneGeometry(1, 1, 1, 160); pg.translate(0, .5, 0);
    C.ruban = ajouter(S, pg, mat({ u: { tR: U.tR, uOp: C.uOp }, m: { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor },
      v: 'uniform float uAlt,uHaut,uPas,uY0,uPix;varying vec3 vP;varying float vY,vX,vF;void main(){float t=position.y;t=t*t;float y=t*uHaut*uPas;vec3 q=vec3(0.,uY0+y-uAlt,0.);float w=' + (larg / 2 + .05).toFixed(3) + ',mi=distance(q,cameraPosition)*uPix*1.6;float W=max(w,mi);vF=w/W;q.x+=position.x*2.*W;vX=position.x*2.*W;vY=y;vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      f: LUM + 'varying vec3 vP;varying float vY,vX,vF;uniform float uOp,uVit,uHaut;uniform sampler2D tR;float in1(float y,float w){return floor(y/uPas)*w+min(mod(y,uPas),w);}' +
        'void main(){float D=distance(vP,cameraPosition),pr=smoothstep(29.,38.,D);float w=.035,fy=max(fwidth(vY),1e-5),lf=fy*1.1+uVit,y=vY+w*.5;float cv=clamp((in1(y+lf*.5,w)-in1(y-lf*.5,w))/lf,0.,1.);' +
        'float fx=fwidth(vX)*.7,x=abs(vX);float ds=1.-smoothstep(' + (dem).toFixed(3) + '-fx,' + (dem).toFixed(3) + '+fx,x);if(vF<.999){ds=1.;}float a=cv*ds*mix(1.,pr,uOp)*mix(1.,.55,1.-vF);float k=vY/uPas;float fl=1.-exp(-lf*lf*1.4),st=texture2D(tB,vec2(vX*.62+.3,.37)).r*.6+texture2D(tB,vec2(vX*2.9,.71)).r*.4;a*=mix(1.,.14+1.05*st*st,fl*min(1.,vF));float km=mod(k+50.,100.)-50.,ce=(1.-smoothstep(0.,.9+uVit*.7+fy*2.,abs(km)))*step(50.,k)*.55*fl;' +
        'vec3 c=mix(uH*.4+uM*.35,vec3(.2),.3)+uL*.05;c=voiler(c,vP);vec4 s=suite(floor(k+.5));vec3 e=OR*allume(k)*(1.05+1.7*(1.-vF)+min(fy*.5,1.6));e*=mix(1.,.55,fl);a=mix(a,max(a,.75*ds),ce*step(k,uHaut));e=mix(e,OR*(.55+.8*uLum)*(.5+st),ce);e*=exp(-D*uBrume)*exp(-D*uAir*.35);c=mix(c,s.rgb,s.a);gl_FragColor=vec4((c+e)*a,a);}' }), 6);
  }
  // les barreaux des records : une image de 128 × 128 cases, une case par barreau
  function records(L) { var d = new Uint8Array(128 * 128 * 4); L.forEach(function (k) { d[4 * k] = 255; }); var t = new THREE.DataTexture(d, 128, 128); t.needsUpdate = true; U.tR.value = t; }

  // ── LA MER, LA PLAGE ──   une seule nappe ; l'eau renvoie le ciel, vague par vague
  var RIVAGE = 'float rive(float z){return -24.-900.*smoothstep(-120.,-1150.,z)-500.*smoothstep(500.,2500.,z);}';
  function rive(z) { var s = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; return -24 - 900 * s(-120, -1150, z) - 500 * s(500, 2500, z); }
  function mer(S) {
    ajouter(S, new THREE.PlaneGeometry(60000, 60000, 40, 40).rotateX(-Math.PI / 2), mat({ u: { tN: U.tN },
      v: TETE + 'void main(){vec3 q=position;vP=vec3(q.x,-uAlt,q.z);vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
      f: 'varying vec3 vP,vN;uniform sampler2D tN;' + RIVAGE + 'vec2 vague(vec2 p,float e){return vec2(texture2D(tB,p+vec2(e,0.)).r-texture2D(tB,p-vec2(e,0.)).r,texture2D(tB,p+vec2(0.,e)).r-texture2D(tB,p-vec2(0.,e)).r);}' +
        'void main(){vec2 p=vP.xz;vec3 v=vP-cameraPosition;float D=length(v);v/=D;float n=texture2D(tB,p*.0011).r*.6+texture2D(tB,p*.006).r*.3+texture2D(tB,p*.05).r*.1;float bo=p.x-rive(p.y)+(n-.5)*70.*smoothstep(60.,500.,length(p))+(texture2D(tB,p*.012).r-.5)*5.;float te=smoothstep(-.6,.6,bo);' +
        'vec2 g=vague(p*.021+uT*.0035,.006)*.10+vague(p.yx*.0043-uT*.0010,.006)*.07+vague(p*.11+vec2(-uT*.013,uT*.006),.008)*.07*exp(-D*.012);g*=1./(1.+D*.00045);vec3 N=normalize(vec3(g.x,1.,g.y)*vec3(2.,1.,2.));if(dot(N,v)>-.02)N=normalize(N-v*(dot(N,v)+.02));vec3 r=reflect(v,N);r.y=abs(r.y);' +
        'float f=.03+.97*pow(1.-clamp(-dot(v,N),0.,1.),5.);vec3 c=mix(uZ*.5+uM*.10+vec3(.001,.004,.006),ciel(r),f);c+=uL*pow(max(dot(r,uS),0.),220.)*1.2*f;' +
        // l'écume, puis le sable
        'float ec=smoothstep(2.4,0.,abs(bo+1.3+.9*sin(uT*.7+p.y*.05)))*smoothstep(.45,.62,texture2D(tN,p*.045+uT*.004).r);c+=ec*(uM*1.2+uH*.6+lampe(vP,vN)*.5)*exp(-D*.004);' +
        'float gr=texture2D(tB,p*.9).r*.5+texture2D(tB,p*.23).r*.5,mo=texture2D(tB,p*.031).r;vec2 bs=vague(p*.23,.01)*.9+vague(p*.047,.01)*1.1;bs*=exp(-D*.05);vec3 Ns=normalize(vec3(bs.x,1.,bs.y));vec3 al=vec3(.40,.31,.22)*(.55+.5*gr+.35*mo)*mix(.45,1.,smoothstep(0.,7.,bo));' +
        'float vi=smoothstep(26.,120.,bo);al=mix(al,vec3(.05,.055,.06)*(.6+n),vi);vec3 sa=al*(uM*.55+uZ*.6+uH*.12+uL*max(dot(Ns,uS),0.)*.35+lampe(vP,Ns));c=mix(c,sa,te);gl_FragColor=vec4(voiler(c,vP),1.);}' }), 0);
  }

  // ── LA CÔTE ──   ses immeubles et ses lumières
  function cote(S) {
    var a = [], b = [], i, n = 0; graine = 91;
    for (i = 0; i < 5200 && n < 1500; i++) { var z = 260 - Math.pow(h(), 1.3) * 3600, x = rive(z) + 60 + Math.pow(h(), 1.7) * 1500, d = Math.hypot(x, z); if (d < 230) continue; var ec = Math.hypot(x + 235, z + 560); if (ec < 120) continue; x = Math.round(x / 34) * 34; z = Math.round(z / 38) * 38; n++;
      var ht = 9 + Math.pow(h(), 3) * 46 + (h() > .985 ? 60 : 0); a.push(x, z, 11 + h() * 9, 11 + h() * 11); b.push(ht, h()); }
    var g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0);
    ajouter(S, inst(g, n, { iA: [a, 4], iB: [b, 2] }), mat({ u: { uEt: U.uEt },
      v: TETE + 'attribute vec4 iA;attribute vec2 iB;varying vec3 vL;varying float vG;void main(){vec3 q=vec3(iA.x+position.x*iA.z*2.,position.y*iB.x,iA.y+position.z*iA.w*2.);vL=q;vG=iB.y;vN=normal;q.y-=uAlt;vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      f: 'varying vec3 vP,vN,vL;varying float vG;uniform float uEt;void main(){vec3 c=vec3(.16,.155,.16)*(uM*.55+uZ*.6+uH*.18+uL*max(dot(vN,uS),0.)*.30);if(abs(vN.y)<.5){vec2 w=vec2((vL.x*abs(vN.z)+vL.z*abs(vN.x))/3.4,vL.y/3.1),fw=fwidth(w);float lo=smoothstep(.35,1.1,max(fw.x,fw.y));float r=texture2D(tB,(floor(w)+floor(vG*90.)+.5)/128.).r;vec2 q=abs(fract(w)-.5);float m=(1.-smoothstep(.26,.36,q.x))*(1.-smoothstep(.24,.34,q.y));c+=uEt*vec3(1.,.66,.32)*mix(m*step(.66,r)*(.5+1.6*fract(r*17.)),.11,lo);}gl_FragColor=vec4(voiler(c,vP),1.);}' }), 0);
    var p = [], k = []; for (i = 0; i < 3400; i++) { var zz = 700 - Math.pow(h(), 1.25) * 9000, q = h(), xx = rive(zz) + (q < .38 ? 34 + h() * 8 : 40 + Math.pow(h(), 1.6) * 4200), dd = Math.hypot(xx, zz); if (dd < 160) continue; if (q > .38 && h() < .6) { if (h() < .5) xx = Math.round(xx / 136) * 136; else zz = Math.round(zz / 152) * 152; } p.push(xx, 6 + h() * 5, zz); k.push(h()); }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); pg.setAttribute('iK', new THREE.Float32BufferAttribute(k, 1));
    C.lumieres = new THREE.Points(pg, mat({ u: { uEt: U.uEt, uPx: C.uPx = u(1) }, m: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
      v: 'uniform float uAlt,uPx;attribute float iK;varying float vK,vI;varying vec3 vP;void main(){vec3 q=position;q.y-=uAlt;vP=q;vK=iK;vec4 m=viewMatrix*vec4(q,1.);float s=uPx*5.2/-m.z;vI=min(1.,s*s/3.2);gl_PointSize=clamp(s,1.8,16.);gl_Position=projectionMatrix*m;}',
      f: 'varying float vK,vI;varying vec3 vP;uniform float uEt;void main(){vec2 q=gl_PointCoord-.5;float a=exp(-dot(q,q)*14.)*smoothstep(.5,.3,length(q));float D=distance(vP,cameraPosition);gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(.9,.92,1.),step(.84,vK))*a*uEt*(.5+vK)*max(vI,.16)*3.*exp(-D*uAir*1.2)*exp(-D*uBrume),1.);}' }));
    C.lumieres.frustumCulled = false; C.lumieres.renderOrder = 3; S.add(C.lumieres);
  }

  // ── LES REPÈRES ──   la tour Eiffel, poutre par poutre
  function eiffel(x0, z0) {
    var L = [], pr = [[0, 62.5, 12.5], [28, 47, 10.5], [57.6, 34.5, 8.5], [86, 25.5, 6.8], [115.7, 18.8, 5.4], [150, 12.6, 6.3], [190, 9.2, 4.6], [230, 7, 3.5], [276, 5.2, 2.6]], c45 = Math.cos(.785);
    function at(y) { for (var i = 0; i < pr.length - 2 && y > pr[i + 1][0]; i++); var a = pr[i], b = pr[i + 1], k = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    function P(x, y, z) { return [x0 + (x + z) * c45, y, z0 + (z - x) * c45]; } function T(a, b, r) { L.push(a.concat(b, [r, 1])); }
    var ys = [], y = 0; while (y < 276) { ys.push(y); y += y < 115 ? 9.6 : 7.6 - y * .008; } ys.push(276);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { for (var i = 0; i < ys.length - 1; i++) { var A = at(ys[i]), B = at(ys[i + 1]), co = function (q, yy) { return [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (e) { return P(s[0] * (q[0] - e[0] * 2 * q[1]), yy, s[1] * (q[0] - e[1] * 2 * q[1])); }); }, a = co(A, ys[i]), b = co(B, ys[i + 1]), ep = ys[i] < 115 ? .85 : .55;
        for (var k = 0; k < 4; k++) { if (ys[i] > 150 && k === 2) continue; T(a[k], b[k], ep); var m = (k + 1) % 4; if (ys[i] <= 150 || k === 0 || k === 3) { T(a[k], b[m], ep * .42); T(a[m], b[k], ep * .42); T(b[k], b[m], ep * .42); } } } });
    // les trois étages, les arcs, la flèche
    [[57.6, 35.5, 1.6], [62, 35.5, .9], [115.7, 20, 1.3], [119, 20, .8], [276, 8, 1.1], [279, 7, .7]].forEach(function (e) { for (var k = 0; k < 4; k++) { var q = [[1, 1], [1, -1], [-1, -1], [-1, 1]], a = q[k], b = q[(k + 1) % 4]; T(P(a[0] * e[1], e[0], a[1] * e[1]), P(b[0] * e[1], e[0], b[1] * e[1]), e[2]); if (e[2] < 1) for (var j = 0; j < 9; j++) { var f = j / 9, xx = a[0] + (b[0] - a[0]) * f, zz = a[1] + (b[1] - a[1]) * f; T(P(xx * e[1], e[0] - 4.2, zz * e[1]), P(xx * e[1], e[0], zz * e[1]), .4); } } });
    for (var k = 0; k < 4; k++) for (var j = 0; j < 14; j++) { var arc = function (f) { var an = Math.PI * f, xx = -Math.cos(an) * 37.5, yy = 10 + Math.sin(an) * 40, w = at(Math.min(57, yy))[0]; return k === 0 ? P(xx, yy, w) : k === 1 ? P(xx, yy, -w) : k === 2 ? P(w, yy, xx) : P(-w, yy, xx); }; T(arc(j / 14), arc((j + 1) / 14), 1.0); }
    T(P(0, 279, 0), P(0, 300, 0), 2.1); T(P(0, 300, 0), P(0, 330, 0), .75); return L;
  }
  function burj(x0, z0) { var L = [], k, a; L.push([x0, 0, z0, x0, 585, z0, 13, 2], [x0, 585, z0, x0, 660, z0, 8, 2], [x0, 660, z0, x0, 740, z0, 4.4, 1.6], [x0, 740, z0, x0, 828, z0, 1.7, 1.6]);
    for (a = 0; a < 3; a++) for (k = 0; k < 7; k++) { var an = a * 2.0944 + .35, r = 11 + k * 7.4, ht = 560 - (k * 3 + a) * 23; L.push([x0 + Math.cos(an) * r, 0, z0 + Math.sin(an) * r, x0 + Math.cos(an) * r, ht, z0 + Math.sin(an) * r, 8.8 - k * .35, 2]); } return L; }
  // une montagne à sa vraie hauteur : des crêtes, un sommet de pierre claire, la tour du sommet
  function mont(S, x0, z0, ht) {
    var n = 110, R = ht * 2.6, g = new THREE.PlaneGeometry(2 * R, 2 * R, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, b = U.tB.value.image.data;
    function br(x, y) { x = (x % 128 + 128) % 128; y = (y % 128 + 128) % 128; var i = x | 0, j = y | 0, u = x - i, v = y - j, q = function (a, c) { return b[4 * ((c % 128) * 128 + a % 128)] / 255; }; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }
    function hr(x, z) { var s = 0, a = .5, f = 4.2 / R; for (var o = 0; o < 6; o++) { s += a * (1 - Math.abs(2 * br(x * f + 9.1 * o, z * f + 3.3 * o) - 1)); a *= .5; f *= 2.07; } return s; }
    for (var i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i); x = Math.sign(x) * Math.pow(Math.abs(x) / R, 1.5) * R; z = Math.sign(z) * Math.pow(Math.abs(z) / R, 1.5) * R; var lo = (x - z) * .707, tr = (x + z) * .707, r = Math.hypot(lo * .52, tr * 1.15) / R, s = Math.sqrt(r * r + .0009) - .03, base = Math.pow(Math.max(0, 1 - s), 1.25), y = ht * base * (1 - .30 * (1 - hr(x, z)) * Math.min(1, r * 9)); p.setXYZ(i, x, y, z); }
    g.computeVertexNormals(); g.translate(x0, 0, z0);
    C.mont = ajouter(S, g, mat({ v: TETE + 'varying float vH;void main(){vH=position.y;vP=vec3(position.x,position.y-uAlt,position.z);vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
      f: 'varying vec3 vP,vN;varying float vH;void main(){vec3 N=normalize(vN);float g=texture2D(tB,vP.xz*.0042).r*.5+texture2D(tB,vP.xz*.019).r*.3+texture2D(tB,vP.xz*.09).r*.2;float cl=smoothstep(.70,.86,vH/' + ht.toFixed(1) + '+(g-.5)*.2+(N.y-.75)*.25);vec3 al=mix(vec3(.05,.06,.045),vec3(.72,.68,.62),cl)*(.6+.8*g);vec3 c=al*(uM*.6+uZ*.75+uH*.18+uL*max(dot(N,uS)+.06,0.)*.42);gl_FragColor=vec4(voiler(mix(c,uM*.8+uH*.2,.22),vP),1.);}' }), 0);
    C.tourDuMont = tubes(S, [[x0, ht - 14, z0, x0, ht + 22, z0, 5, 0], [x0, ht + 22, z0, x0, ht + 50, z0, 1.6, 0]], 8);
  }

  // ── LES NUAGES ──   la mer de nuages : un relief de bourgeons ; par-dessus et autour, des nuages en volume, toujours face à la caméra
  var RELIEF = 'uniform sampler2D tN;uniform float uEch;float relief(vec2 p){p/=uEch;float a=texture2D(tN,p/5200.).r,b=texture2D(tN,p.yx/1650.+.31).r,c=texture2D(tN,p/470.+.77).r;return (a*a*190.+b*(26.+a*74.)+c*(6.+b*22.)-120.)*uEch;}' +
    'vec3 pente(vec2 p,float D){p/=uEch;vec3 a=texture2D(tN,p/5200.).rgb,b=texture2D(tN,p.yx/1650.+.31).rgb,c=texture2D(tN,p/470.+.77).rgb,d=texture2D(tN,p.yx/132.+.2).rgb;vec2 ga=(a.gb*2.-1.)*40./5200.,gb=(b.bg*2.-1.)*40./1650.,gc=(c.gb*2.-1.)*40./470.,gd=(d.bg*2.-1.)*40./132.;' +
    'return vec3(ga*(a.r*380.+b.r*74.)+gb*(26.+a.r*74.+c.r*22.)+gc*(5.+b.r*15.)+gd*1.7*exp(-D*.0011),d.r);}';
  var OMBRE = 'vec3 creux(){return uM*.78+uZ*.42+uH*.22;}vec3 jour(){return uL*.105+uH*.42+uM*.62;}';
  function mers(S) {
    var a = 230, r = 125, p = [], ix = [], i, j; for (j = 0; j <= r; j++) for (i = 0; i <= a; i++) { var R = 6 * Math.pow(26000 / 6, j / r), f = i / a * 2 - 1, an = 3.14159 + 3.14159 * (.42 * f + .58 * f * f * f * f * f) + .19; p.push(Math.cos(an) * R, 0, Math.sin(an) * R); if (j && i) { var k = j * (a + 1) + i; ix.push(k, k - 1, k - a - 1, k - 1, k - a - 2, k - a - 1); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    C.nappe = ajouter(S, g, mat({ u: { tN: U.tN }, m: { side: THREE.DoubleSide },
      v: 'precision highp float;uniform float uAlt,uPlafond;varying vec3 vP;varying float vH;' + RELIEF + 'void main(){vec3 q=position;vH=relief(q.xz);q.y=uPlafond+vH-uAlt;vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      f: RELIEF + OMBRE + 'varying vec3 vP;varying float vH;void main(){vec2 p=vP.xz;vec3 v=vP-cameraPosition;float D=length(v);v/=D;float h=relief(p);vec3 pe=pente(p,D);vec3 N=normalize(vec3(-pe.x,1.25,-pe.y));float dt=(pe.z-.5)*exp(-D*.0009);' +
        'float so=max(dot(v,uS),0.),l=smoothstep(-.35,.75,dot(N,uS)*1.5+.12),oc=smoothstep(-105.,95.,h/uEch+dt*50.);' +
        'vec3 c;if(cameraPosition.y+uAlt>uPlafond+h){c=mix(creux()*(.42+.75*oc),jour(),l*(.30+.70*oc));float fi=pow(oc,2.2);c+=uL*fi*(pow(so,6.)*.10+pow(so,40.)*.20);c=mix(c,c*1.12,dt);}' +
        // vue de dessous : un plafond gris, plus clair là où il est mince
        'else{float m=1.-smoothstep(-150.,60.,h/uEch);c=creux()*(.40+.40*m)+uH*(.06+.20*m)+uL*pow(so,4.)*.10;}gl_FragColor=vec4(voiler(c,vP),1.);}' }), 1);
  }
  // LIBRE : les vues à dégager (cap, demi-angle, distance), pour qu'un nuage ne cache ni l'année ni la montagne
  function nuages(S, N0, H, LIBRE) {
    var A = [], B = [], L = [], i, an, R, e = Math.max(.12, Math.min(1, H / 2000)); graine = 377; U.uEch.value = e;
    function un(x, y, z, s, op) { var d = Math.hypot(x, z), q = Math.atan2(z, x); if (LIBRE.some(function (l) { var e = Math.atan2(Math.sin(q - l[0]), Math.cos(q - l[0])); return d < l[2] && Math.abs(e) * d < l[1] * d + s * .8; })) return; L.push([x, y, z, s, h() * 4 | 0, h() > .5 ? 1 : 0, op === undefined ? 1 : op, Math.hypot(x, z)]); }
    // posés sur la mer de nuages ; puis des nuages isolés pendant la montée ; puis ceux que l'on traverse
    for (i = 0; i < 74; i++) { an = h() * 6.283; R = 500 + Math.pow(h(), 1.6) * 7500; un(Math.cos(an) * R, N0 + (20 + h() * 40) * e, Math.sin(an) * R, (260 + R * .13 + h() * 260) * e); }
    for (i = 0; i < 30; i++) { an = h() * 6.283; R = 420 + h() * 2600; un(Math.cos(an) * R, N0 * (.42 + .5 * h()), Math.sin(an) * R, 160 + h() * 300, .92); }
    for (i = 0; i < 40; i++) { an = h() * 6.283; R = 26 + Math.pow(h(), 1.2) * 150; L.push([Math.cos(an) * R, N0 + (h() - .52) * 300 * e, Math.sin(an) * R, (44 + R * .9) * Math.max(.3, e), h() * 4 | 0, 0, .85, R]); }
    for (i = 0; i < 34; i++) { an = 3.33 + (h() - .5) * 1.5; R = 1500 + Math.pow(h(), .8) * 9000; un(Math.cos(an) * R, N0 + (10 + h() * 30) * e, Math.sin(an) * R, (170 + R * .10 + h() * 160) * e); }
    L.sort(function (a, b) { return b[7] - a[7]; }); L.forEach(function (l) { A.push(l[0], l[1], l[2], l[3]); B.push(l[4], l[5], l[6], -1); });
    C.nuages = ajouter(S, inst(new THREE.PlaneGeometry(2, 2), L.length, { iA: [A, 4], iB: [B, 4] }), nuee(false), 2); C.nuagesN = L.length;
  }
  var tA;
  function nuee(craie) {
    return mat({ u: { tA: u(tA), tN: U.tN }, m: { transparent: true, depthWrite: false },
      v: 'attribute vec4 iA,iB;uniform float uAlt,uT;varying vec2 vU,vT;varying vec3 vP;varying float vO,vC;uniform vec3 uS;void main(){vT=position.xy;vec3 q=iA.xyz;float s=iA.w;vO=iB.z;' +
        // une bouffée de craie naît à l'heure iB.w, s'ouvre, monte et se dissipe
        (craie ? 'float g=uT-iB.w;if(g<0.||g>1.7)vO=0.;s*=.3+1.7*(1.-exp(-g*3.8));q.y+=.12*(1.-exp(-g*2.))-.10*g*g;q.x+=(iB.x-1.5)*.10*g;vO*=.62*exp(-g*3.8);' : 'q.xz+=uT*vec2(1.6,.7);') +
        'q.y-=uAlt;vec3 f=normalize(q-cameraPosition),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f);' + (craie ? '' : 'y=normalize(mix(y,vec3(0.,1.,0.),.8));') + 'vO*=1.-smoothstep(.70,.92,abs(f.y))*DOUX;float c=dot(uS,x);vC=c;float fl=c<0.?1.:0.;vec2 t=position.xy;vU=t*.5+.5;if(fl>.5)vU.x=1.-vU.x;vU=(vU+vec2(mod(iB.x,2.),floor(iB.x/2.)))*.5;q+=(x*t.x+y*t.y)*s;vP=q;if(vO<.004)q=vec3(0.,-1e5,0.);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}'.replace('DOUX', craie ? '0.' : '1.'),
      f: OMBRE + 'uniform sampler2D tA;varying vec2 vU,vT;varying vec3 vP;varying float vO,vC;void main(){vec4 k=texture2D(tA,vU' + (craie ? ',3.7' : '') + ');k.a*=smoothstep(1.,.5,length(vT)' + (craie ? '' : '*.72') + ');if(k.a<.004)discard;vec3 v=vP-cameraPosition;float D=length(v);v/=D;float so=max(dot(v,uS),0.);' +
        (craie ? 'vec3 c=vec3(.9,.89,.87)*(uL*(.12+.30*k.r+.25*k.b*so)+uM*.8+uH*.35+uZ*.3)+vec3(1.,.62,.3)*uLi*k.g*.35;gl_FragColor=vec4(voiler(c,vP),k.a*vO*.75);}' :
          'float ba=smoothstep(.1,.95,so);vec3 c=creux()*(.45+.75*k.g)+uL*(k.r*mix(.42,.10,ba)*(.35+.65*abs(vC))+k.b*(ba*.34+pow(so,24.)*.55)+k.g*.05)+uH*(.12+.34*k.r);float a=k.a*vO*smoothstep(5.,46.,D);gl_FragColor=vec4(voiler(c,vP),a);}') });
  }
  function craie(S, L) { var A = [], B = []; graine = 55; L.forEach(function (l) { A.push(l[0], l[1], l[2], l[3]); B.push(h() * 4 | 0, 0, 1, l[4]); }); C.craie = ajouter(S, inst(new THREE.PlaneGeometry(2, 2), L.length, { iA: [A, 4], iB: [B, 4] }), nuee(true), 8); }

  // ── L'ANNÉE, posée dans les nuages ──
  function annee(S, texte, x, y, z, haut, vers) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var g = c.getContext('2d'); g.font = '800 560px "Barlow Condensed"'; g.textAlign = 'center'; g.fillStyle = '#fff'; var m = g.measureText(texte); g.font = '800 ' + Math.min(600, 560 * 980 / m.width) + 'px "Barlow Condensed"'; m = g.measureText(texte); g.fillText(texte, 512, 500);
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4; C.uAn = u(0); C.uCoupe = u(0);
    C.annee = ajouter(S, new THREE.PlaneGeometry(2 * haut, haut), mat({ u: { t: u(t), uAn: C.uAn }, m: { transparent: true, depthWrite: false },
      v: 'uniform mat4 mO;uniform float uAlt;varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 q=modelMatrix*vec4(position,1.);q.y-=uAlt;vP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      f: 'uniform sampler2D t;uniform float uAn;varying vec2 vU;varying vec3 vP;void main(){float a=texture2D(t,vU).a;float n=texture2D(tB,vU*vec2(.05,.03)+uT*.0006).r;float b=smoothstep(.02,.34,vU.y+(n-.5)*.28);float ar=a-texture2D(t,vU+vec2(.004,.010)).a;vec3 lo=loin(normalize(vP-cameraPosition)),c=mix(uM*.34+uZ*.40,lo,.10+.45*(1.-vU.y));c+=uL*max(ar,0.)*.45;gl_FragColor=vec4(c,a*b*uAn);}' }), 2.5);
    C.annee.position.set(x, y, z); C.annee.rotation.y = vers; C.annee.updateMatrixWorld();
  }

  // ── LE PARC ──   quelques barres au bord de l'eau, un lampadaire
  function parc(S, larg) {
    var L = [], T = function (a, b, c, d, e, f, r) { L.push([a, b, c, d, e, f, r, 0]); }, x = larg / 2 + .02;
    T(-x, -.2, 0, -x, 3, 0, .03); T(x, -.2, 0, x, 3, 0, .03);
    [[-2.9, 2.15, -1.3], [2.5, 1.35, -3.1], [-1.2, 1.9, -5.2], [3.6, 2.5, -7]].forEach(function (b) { T(b[0] - .75, 0, b[2], b[0] - .75, b[1] + .06, b[2], .035); T(b[0] + .75, 0, b[2], b[0] + .75, b[1] + .06, b[2], .035); T(b[0] - .75, b[1], b[2], b[0] + .75, b[1], b[2], .018); });
    [[-4.4, -4], [-3.9, -4]].forEach(function (b) { T(b[0], 1.15, b[1] - 1, b[0], 1.15, b[1] + 1, .024); T(b[0], 0, b[1] - .85, b[0], 1.15, b[1] - .85, .03); T(b[0], 0, b[1] + .85, b[0], 1.15, b[1] + .85, .03); });
    T(2.5, 0, -2.2, 2.5, 4.62, -2.2, .05); T(2.5, 4.6, -2.2, 1.55, 4.55, -1.42, .035); tubes(S, L, 12);
    C.halo = ajouter(S, new THREE.PlaneGeometry(1, 1), mat({ m: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
      v: 'uniform vec3 uLp;uniform float uAlt;varying vec2 vU;void main(){vU=position.xy*2.;vec4 m=viewMatrix*vec4(uLp-vec3(0.,uAlt,0.),1.);m.xy+=position.xy*5.;gl_Position=projectionMatrix*m;}',
      f: 'varying vec2 vU;void main(){float r=length(vU);gl_FragColor=vec4(vec3(1.,.62,.28)*uLi*(exp(-r*r*260.)*26.+exp(-r*7.)*.28+exp(-r*2.6)*.04)*smoothstep(1.,.6,r),1.);}' }), 9);
    // la poussière de craie qui tombe des mains, prise dans la lumière du lampadaire
    var p = [], k = [], i; graine = 23; for (i = 0; i < 420; i++) { var s = h() > .5 ? 1 : -1; p.push(s * .235 + (h() - .5) * .26, 2.40 + (h() - .5) * .03, (h() - .5) * .05); k.push(h(), h(), h()); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('iK', new THREE.Float32BufferAttribute(k, 3));
    C.poudre = new THREE.Points(g, mat({ u: { uPx: C.uPx, uChoc: C.uChoc = u(1) }, m: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
      v: 'uniform float uAlt,uPx,uT,uChoc;attribute vec3 iK;varying float vA;void main(){float a=uT-uChoc-iK.z*iK.z*2.2;vec3 q=position;float v=max(a,0.);q.x+=(iK.x-.5)*.55*(1.-exp(-v*1.6))+.05*sin(v*2.+iK.y*6.);q.z+=(iK.y-.5)*.6*(1.-exp(-v*1.6))+.05*cos(v*1.7+iK.x*6.);q.y+=.10*(1.-exp(-v*5.))*iK.x-.16*v-.03*v*v*iK.y;vA=a<0.?0.:smoothstep(0.,.1,a)*exp(-v*.62);q.y-=uAlt;vec4 m=viewMatrix*vec4(q,1.);gl_PointSize=clamp(uPx*(.0032+.006*iK.y*iK.y)/-m.z,1.,24.);gl_Position=projectionMatrix*m;}',
      f: 'varying float vA;void main(){vec2 q=gl_PointCoord-.5;float a=exp(-dot(q,q)*16.);gl_FragColor=vec4(vec3(1.,.72,.42)*a*vA*uLi*.85,1.);}' })); C.poudre.frustumCulled = false; C.poudre.renderOrder = 9; S.add(C.poudre);
  }

  function charger() { return new Promise(function (ok, non) { var i = new Image(); i.onload = function () { tA = new THREE.Texture(i); tA.premultiplyAlpha = false; tA.colorSpace = THREE.NoColorSpace; tA.generateMipmaps = true; tA.minFilter = THREE.LinearMipmapLinearFilter; tA.needsUpdate = true; ok(); }; i.onerror = function () { non(new Error('nuages')); }; i.src = '/annee/nuages.webp'; }); }
  return { U: U, C: C, mat: mat, ajouter: ajouter, inst: inst, charger: charger, bruits: bruits, ciel: ciel, tubes: tubes, echelle: echelle, records: records, mer: mer, cote: cote, eiffel: eiffel, burj: burj, mont: mont, mers: mers, nuages: nuages, craie: craie, annee: annee, parc: parc, ACIER: ACIER, TETE: TETE };
})();

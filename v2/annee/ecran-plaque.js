// TON DISQUE : les tonnes de l’année fondent en une seule pièce, qui tombe, refroidit du bord vers le centre et se fige
(function () {
  var vide = Formes.vide, poser = Formes.poser, hasard = Formes.hasard, N = Formes.N;
  var R = 2.62, E = .66, SOL = -2.64;                       // rayon, épaisseur, hauteur du sol (1 = 10 cm)
  var ARRIVE = 43, FONDU = 44.7, CHUTE = 45.15, CHOC = 45.7, HAUT = 2.35;   // les temps de la coulée, la hauteur où elle se fait
  var GOLDEN = 2.399963;
  var FONTE = [.030, .028, .030], BRAISE = [1, .30, .04], ROUGE = [.85, .15, .02];

  // ── la coulée : chaque disque a sa place dans la pièce, les premiers arrivés au cœur, les derniers au bord ──
  function coulee() {
    var f = vide(), al = Formes.aleas(); Formes.semer(77);
    for (var i = 0; i < N; i++) {
      var u = al[4 * i], r = R * .95 * Math.sqrt(u), a = i * GOLDEN, face = i % 2 ? 1 : -1, bord = Math.max(0, (u - .86) / .14);
      var z = face * E / 2 * (.35 + .55 * Math.sqrt(hasard())) * (1 - .35 * bord), pen = .28 + bord * 1.1;
      poser(f, i, Math.cos(a) * r, HAUT + Math.sin(a) * r, z, .17 + .13 * hasard(),
        Math.cos(a) * bord * 1.1 + (hasard() - .5) * pen, Math.sin(a) * bord * 1.1 + (hasard() - .5) * pen, face, FONTE, .06 + .40 * (1 - u) * (1 - u) + .30 * Math.pow(hasard(), 3));   // la fonte reste sombre : c'est la chaleur qui éclaire
    }
    return f;
  }

  // ── ce qui est coulé dans la pièce : rouge = les lettres, vert = leur relief (bords arrondis de fonderie), bleu = le creux autour ──
  function moule(K) {
    var T = 1024, c = document.createElement('canvas'); c.width = c.height = T;
    var g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, T, T);
    g.translate(T / 2, T / 2); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    // une ligne centrée en (x, y : milieu des capitales), réduite si elle dépasse la largeur permise
    function police(s, gras) { g.font = (gras || 800) + ' ' + s + 'px "Barlow Condensed"'; }
    function ligne(s, x, y, taille, large, gras) { police(taille, gras); var l = g.measureText(s).width; if (l > large) { taille *= large / l; police(taille, gras); } g.fillText(s, x, y + taille * .35); return taille; }
    function arc(s, r, taille, haut, ouverture) { police(taille); var l = g.measureText(s).width + 6 * s.length, m = ouverture * r; if (l > m) { taille *= m / l; police(taille); } g.textBaseline = 'middle'; Objets.texteCourbe(g, s, r, 0, haut); g.textBaseline = 'alphabetic'; }
    // un nom d’exercice long passe sur deux lignes
    function legende(s, x, y, large) { police(46); if (g.measureText(s).width * .8 <= large || s.indexOf(' ') < 0) { ligne(s, x, y, 46, large); return; }
      var m = s.split(' '), k = 1, mieux = 1e9; for (var i = 1; i < m.length; i++) { var d = Math.max(m.slice(0, i).join(' ').length, m.slice(i).join(' ').length); if (d < mieux) { mieux = d; k = i; } }
      ligne(m.slice(0, k).join(' '), x, y, 40, large); ligne(m.slice(k).join(' '), x, y + 38, 40, large); }
    arc('TRAINBASE', 405, 92, true, 2); arc(FAITS.qui, 405, 74, false, 2.1);
    [-1, 1].forEach(function (s) { g.save(); g.translate(s * 405, 0); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); });
    g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 349, 0, 7); g.stroke();
    var fort = String(FAITS.charge.grave || FAITS.charge.titre).replace(/^(au|aux|à la|à l[’'])\s*/i, '').toUpperCase();
    ligne(FAITS.an, 0, -212, 206, 420);
    ligne(Objets.nombre(FAITS.charge.a) + (FAITS.charge.genre === 'reps' ? '' : ' KG'), -238, -20, 86, 192); legende(fort, -238, 42, 188);
    ligne(K.fr(FAITS.medailles.total), 238, -20, 86, 188); legende(FAITS.medailles.total > 1 ? 'MÉDAILLES' : 'MÉDAILLE', 238, 42, 188);
    ligne(FAITS.tete.texte.replace(/\s*t$/, ''), 0, 178, 190, 470); ligne(FAITS.tete.long.toUpperCase(), 0, 285, 62, 250);

    var im = g.getImageData(0, 0, T, T).data, n = T * T, net = new Float32Array(n), rel, creux, o = new Uint8Array(n * 4), i;
    for (i = 0; i < n; i++) net[i] = im[4 * i];
    rel = adoucir(net, T, 2, 2); creux = adoucir(rel, T, 13, 1);
    for (var y = 0; y < T; y++) for (var x = 0; x < T; x++) { i = y * T + x; var j = 4 * ((T - 1 - y) * T + x); o[j] = net[i]; o[j + 1] = rel[i]; o[j + 2] = creux[i]; o[j + 3] = 255; }
    var t = new THREE.DataTexture(o, T, T); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  // moyenne glissante en ligne puis en colonne, « fois » fois
  function adoucir(s, T, r, fois) {
    var a = s, w = 1 / (2 * r + 1), x1 = new Float32Array(T * T), x2 = new Float32Array(T * T);
    for (var k = 0; k < fois * 2; k++) { var b = k % 2 ? x2 : x1;   // chaque tour lisse les lignes et transpose : deux tours, l’image est droite
      for (var y = 0; y < T; y++) { var l = y * T, t = 0, x; for (x = -r; x <= r; x++) t += a[l + Math.max(0, x)];
        for (x = 0; x < T; x++) { b[x * T + y] = t * w; t += a[l + Math.min(T - 1, x + r + 1)] - a[l + Math.max(0, x - r)]; } } a = b; }
    return a;
  }

  // ── le corps : un vrai profil de fonte tournée (alésage, bague, voile creusé, marche, jante épaisse, chanfreins) ──
  function corps() {
    var h = E / 2, p = [[.108, h * .99], [.116, h * 1.03], [.150, h * 1.03], [.156, h * .99], [.158, h * .90], [.200, h * .90], [.212, h * .84], [.234, h * .60], [.246, h * .56], [.872, h * .56], [.882, h * .60], [.898, h * .95], [.908, h], [.966, h], [.974, h * .985], [1, h * .84]];
    var d = p.concat(p.slice().reverse().map(function (x) { return [x[0], -x[1]]; })); d.push(p[0]); d.reverse();   // du dos vers la face : les triangles regardent dehors
   
    var g = new THREE.LatheGeometry(d.map(function (x) { return new THREE.Vector2(x[0] * R, x[1]); }), 144).toNonIndexed(); Objets.lisser(g); g.rotateX(Math.PI / 2); return g;
  }

  // la pièce présente sa tranche en tombant, puis se tourne vers nous et ne cesse plus de bouger, à peine
  function tourne(t) { var d = Film.K.doux, p = Film.K.part; return d(p(t, 44.3, 45.6)) * (.20 * Math.sin((t - 48.2) * .5) - .55 * Math.exp(-1.5 * Math.max(0, t - 45))); }

  var U;   // les valeurs partagées par la pièce, son reflet, les étincelles et la lueur du sol
  var BRULE = 'vec3 brule(float T){T=max(T,0.);return mix(vec3(1.,.17,.018),vec3(1.,.50,.10),smoothstep(.45,1.15,T))*pow(T,2.4)*2.1;}';
  function matiere(miroir) {
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .5, roughness: .5 });
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; }); s.uniforms.uMir = { value: miroir ? 1 : 0 };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uForme,uFonte;varying vec3 vP,vNl;varying float vY;')
        // encore liquide : une galette bombée au bord qui ondule ; puis le profil sort de la matière
        .replace('#include <begin_vertex>', 'vec3 transformed=position;float rv=length(position.xy)/' + R + ',av=atan(position.y,position.x),sv=position.z<0.?-1.:1.,li=1.-uForme;' +
          'transformed.z=mix((rv>.97?position.z*.8:sv*' + (E / 2) + '*(1.16-.34*pow(rv,5.)))*mix(.15,1.,1.-smoothstep(uFonte-.3,uFonte+.1,rv)),position.z,uForme);' +
          'transformed.xy*=1.+li*(.022*sin(av*3.+uT*4.)+.016*sin(av*7.-uT*5.)+.01*sin(av*13.+uT*7.));' +
          'vP=position;vNl=normalize(mix(normal,vec3(position.xy*.12,sv),li*step(rv,.97)));vY=(modelMatrix*vec4(transformed,1.)).y;');
      var f = s.fragmentShader;
      f = f.replace('#include <common>', '#include <common>\nuniform float uT,uForme,uRel,uFroid,uEclat,uMir,uBrulant;uniform sampler2D uMoule,uBruit;uniform mat3 normalMatrix;varying vec3 vP,vNl;varying float vY;' + BRULE +
        'float relief(vec2 c,float s){return texture2D(uMoule,.5+.5*c*vec2(s,1.)).g;}' +
        'vec4 lis(vec2 p){p=p*128.+.5;vec2 i=floor(p),f=fract(p);return texture2D(uBruit,(i+f*f*(3.-2.*f)-.5)/128.);}' +
        'float nu(vec2 p){return lis(p).r*.5+lis(p*2.03+.17).g*.3+lis(p*4.1+.4).b*.2;}');
      f = f.replace('#include <color_fragment>', [
        'vec2 q=vP.xy/' + R.toFixed(2) + ';float rr=length(q),cote=vP.z<0.?-1.:1.;vec3 V0=normalize(vViewPosition*normalMatrix),ng=normalize(vNl);',
        'float fw=fwidth(rr),plan=smoothstep(.80,.97,abs(ng.z)),voile=smoothstep(.246,.256,rr)*(1.-smoothstep(.862,.876,rr))*plan;',
        // les lettres ont une hauteur : le regard descend le long de leur flanc
        'const float HL=.024;vec2 c=q,pas=-V0.xy/max(abs(V0.z),.25)*HL*uRel/6.;float hr=0.,mq=0.,cr=0.;',
        'if(voile>.01){float z=1.;for(int i=0;i<6;i++){if(relief(c,cote)*uRel>=z)break;c+=pas;z-=1./6.;}vec4 mo=texture2D(uMoule,.5+.5*c*vec2(cote,1.));hr=mo.g*voile;mq=smoothstep(.25,.75,mo.r)*voile*smoothstep(0.,.7,uRel);cr=mo.b*(1.-mo.g)*voile;}',
        'const float D=1.6/1024.;vec2 pente=vec2(relief(c+vec2(D,0.),cote)-relief(c-vec2(D,0.),cote),relief(c+vec2(0.,D),cote)-relief(c-vec2(0.,D),cote))/(4.*D)*HL*uRel*voile;',
        // le grain du sable de fonderie, la tranche cannelée et tournée
        'float gf=clamp(.006/max(fw,1e-4),0.,1.);vec2 gr=(texture2D(uBruit,q*2.7).rg-.5)*.20*gf+(texture2D(uBruit,q*.83+.3).gb-.5)*.16;',
        'float tr=smoothstep(.985,.995,rr)*(1.-smoothstep(.25,.6,abs(ng.z))),at=atan(q.y,q.x)*132.,ca=(1.-smoothstep(.5,2.4,fwidth(at)))*tr*(1.-smoothstep(.17,.205,abs(vP.z)))*(1.-.75*uMir);',
        'float bague=1.-smoothstep(.150,.157,rr),chan=(1.-plan)*(1.-bague)*smoothstep(.955,.97,rr)*(1.-tr),arete=(1.-plan)*smoothstep(.88,.885,rr)*(1.-smoothstep(.91,.92,rr));',
        // encore chaude au cœur, froide au bord ; les lettres et les creux retiennent la braise
        'vec2 wa=vec2(nu(q*.022+uT*.0035),nu(q*.022+.41-uT*.003));float nl=nu(q*.026+wa*.045),ns=nu(q*.20),veine=1.-smoothstep(0.,.085,abs(nl-.5)),t0=uFroid-(1.-min(rr,1.))*1.35-(nl-.5)*2.6-(ns-.5)*.8-mq*1.15-cr*.7;',
        'float T=mix(1.,exp(-1.55*max(t0,0.)),step(0.,t0));T*=mix(1.,.44+.42*smoothstep(.2,.85,nl)+.20*veine*veine+.45*(ns-.5),uBrulant);T+=mq*(.10*T+.20*uBrulant*uRel*T);T*=1.-.25*tr;',
        'vec3 fonte=mix(vec3(.021,.0215,.024),vec3(.034,.034,.036),smoothstep(.88,.91,rr))*(.82+.5*ns);fonte*=1.-.55*cr;',
        'vec3 acierC=vec3(.46,.45,.44),lettre=vec3(.90,.45,.085)*(.80+.28*ns);float me=clamp(bague+chan+arete*.55+tr*.75,0.,1.)*uForme*(1.-smoothstep(.08,.45,T));',
        'diffuseColor.rgb=mix(mix(fonte,lettre,mq),acierC,me);diffuseColor.rgb*=1.-.85*smoothstep(.25,.9,T);'].join('\n'));
      f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.60+.25*(ns-.5),.36,mq),.25,me);roughnessFactor=mix(roughnessFactor,.34,smoothstep(.5,1.,T));')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(mix(.45,.72,mq),1.,me);');
      f = f.replace('#include <normal_fragment_begin>', [
        'vec3 nl3=ng;nl3.xy+=-pente+gr*(1.-me*.8)*(1.-.6*mq)*plan*uForme;nl3.xy+=(vec2(nu(q*.03+uT*.006),nu(q*.03+.37-uT*.005))-.5)*1.5*(1.-uForme);',
        'vec2 tg=vec2(-q.y,q.x)/max(rr,1e-3);nl3.xy+=tg*sin(at)*.75*ca;nl3=normalize(nl3);',
        'vec3 normal=normalize(normalMatrix*nl3),vueM=normalize(vViewPosition);',
        // dans le sol, on voit la pièce éclairée comme la vraie : la lumière se renverse avec elle
        'if(uMir>.5){vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal-=2.*dot(normal,up)*up;vueM-=2.*dot(vueM,up)*up;}',
        'vec3 nonPerturbedNormal=normal;'].join('\n'));
      f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=brule(T);');
      f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('normalize( vViewPosition )', 'vueM'));
      f = f.replace('#include <lights_fragment_end>', ['#include <lights_fragment_end>',
        // l’ombre des lettres sur le voile, et un long éclat de vitrine qui glisse d’arête en arête
        '#if NUM_DIR_LIGHTS>0',
        'if(uMir<.5&&voile>.01){vec3 Lo=directionalLights[0].direction*normalMatrix;vec2 lp=Lo.xy/max(abs(Lo.z),.35)*HL*uRel;float om=max(relief(c+lp*.35,cote)-hr-.30,relief(c+lp*.75,cote)-hr-.62);om=1.-clamp(om*2.2,0.,.85);reflectedLight.directDiffuse*=om;reflectedLight.directSpecular*=om;}',
        '#endif',
        'float ao=1.-.6*cr;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;',
        'vec3 rl=reflect(-V0,nl3);float se=dot(rl.xy,vec2(.93,.36))-uEclat,la=.10+.35*roughnessFactor;reflectedLight.directSpecular+=material.specularColor*vec3(1.,.93,.82)*exp(-se*se/(la*la))*smoothstep(-.1,.4,rl.z*cote)*(1.5-roughnessFactor)*2.2*mix(.22,1.,clamp(mq+me+length(pente)*.4,0.,1.))*(1.-smoothstep(.3,.8,T));'].join('\n'));
      f = f.replace('#include <opaque_fragment>', 'if(uMir>.5)outgoingLight*=exp(-max(0.,' + SOL.toFixed(2) + '-vY)*.75)*1.35;\n#include <opaque_fragment>');
      s.fragmentShader = f;
    };
    return m;
  }

  // ── les étincelles : des gouttes qui tombent de la coulée, puis une gerbe au choc. Une trajectoire exacte, étirée par sa vitesse ──
  function etincelles() {
    Formes.semer(1213); var n = 260, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 8), b = new Float32Array(n * 8);
    for (var i = 0; i < n; i++) {
      var choc = i >= 60, an = hasard() * 6.283, v = 1.8 + 9 * Math.pow(hasard(), 1.8), h = hasard(), o;
      if (choc) o = [(hasard() - .5) * .9, SOL + .05, (hasard() - .5) * .5, CHOC + hasard() * .03, Math.cos(an) * v, 1.5 + h * h * 9.5, Math.sin(an) * v * .7, .45 + hasard() * .95];
      else { var na = CHUTE - .75 + hasard() * .75, w = -1.57 + (hasard() - .5) * 2.4; o = [Math.cos(w) * R * .97, HAUT + Math.sin(w) * R * .97, (hasard() - .5) * E, na, (hasard() - .5) * .9, -.2 + hasard() * .5, (hasard() - .5) * .9, .5 + hasard() * .5]; }
      for (var k = 0; k < 2; k++) { a.set(o.slice(0, 4), (2 * i + k) * 4); b.set(o.slice(4), (2 * i + k) * 4); }   // la deuxième est son reflet dans le sol
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = 2 * n;
    var m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'uniform float uT;attribute vec4 aA,aB;varying vec2 w;varying float vi;const float S=' + SOL.toFixed(2) + ';' +
        'vec3 ou(float a){vec3 p=aA.xyz+aB.xyz*a*exp(-.35*a)+vec3(0.,-7.5*a*a,0.);if(p.y<S)p.y=S+(S-p.y)*.22*exp(-1.5*a);return p;}' +
        'void main(){float a=uT-aA.w,k=a/aB.w;bool r=(gl_InstanceID&1)==1;vi=a<0.||k>1.?0.:pow(1.-k,1.4)*(r?.16:1.);vec3 p=ou(max(a,0.)),o=ou(max(a-.034,0.));if(r){p.y=2.*S-p.y;o.y=2.*S-o.y;}' +
        'vec4 P=projectionMatrix*viewMatrix*vec4(p,1.),O=projectionMatrix*viewMatrix*vec4(o,1.);vec2 d=P.xy/P.w-O.xy/O.w;d=length(d)<1e-5?vec2(0.,1.):normalize(d*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.));' +
        'vec4 c=mix(O,P,position.x);float l=.026*(.35+.65*(1.-k));c.xy+=(vec2(-d.y,d.x)*position.y+d*(position.x*2.-1.))*l*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);w=vec2(position.x,position.y);gl_Position=vi>0.?c:vec4(2.,2.,2.,1.);}',
      fragmentShader: 'varying vec2 w;varying float vi;void main(){float e=(1.-w.y*w.y)*smoothstep(0.,.8,w.x);gl_FragColor=vec4(mix(vec3(1.,.22,.03),vec3(1.,.62,.2),vi)*e*vi*3.2,1.);}' }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
  }

  // ── le sol prend la lumière de la pièce : la braise d’abord, puis une nappe douce où se pose son ombre ; au choc, un souffle de poussière ──
  function nappe() {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uT,uLueur,uHauteur,uCalme;uniform sampler2D uBruit;varying vec2 p;float carre(float x){return x*x;}void main(){vec2 z=vec2(p.x,-p.y);float n=texture2D(uBruit,p*.045).r*.6+texture2D(uBruit,p*.11).g*.4,b=1.-smoothstep(5.,9.,length(p));' +
        'float h=uHauteur+.35;vec3 c=vec3(1.,.26,.04)*uLueur*.85*h/(h*h+z.x*z.x*.22+z.y*z.y*.9)*.5;' +
        'float o=1.-.9*exp(-carre(max(0.,abs(z.x-.18*max(-z.y,0.))-1.1)/1.5))*exp(-carre((z.y+.7)/1.5));c+=vec3(.085,.068,.048)*uCalme*exp(-dot(z,z)*.05)*o;' +
        'float a=uT-' + CHOC + ';if(a>0.){float r=length(z*vec2(1.,1.15)),f=1.+7.*(1.-exp(-2.6*a));c+=vec3(.62,.36,.17)*exp(-carre((r-f)/(.35+a*1.3)))*exp(-2.6*a)*(.25+n)*.55;}' +
        'gl_FragColor=vec4(c*b*(.75+.5*n),1.);}' }));
    m.rotation.x = -Math.PI / 2; m.position.y = SOL + .012; m.renderOrder = 4; return m;
  }

Film.ecran({
  cle: 'plaque', nom: 'Ton disque', de: 43.2, a: Film.DUREE, photo: 49.8,
  prises: [
    [43.5, 1.7, 1.7, 12.3, 0, 1.8, 0, 42], [44.5, .9, 1.5, 16.2, 0, 1.7, 0, 42], [45.7, -1.3, -1.1, 15, 0, .2, 0, 42], [47.6, -.9, -.2, 15.8, 0, -.1, 0, 42], [50.5, .9, .7, 17.2, 0, -.2, 0, 42], [54, 1.5, .9, 17.8, 0, .1, 0, 42]],
  fonds: [
    [44.2, 0x0f0a07, 0x040303, 0xff7a24, 0, .32, .42, 0], [45.7, 0x0d0a08, 0x040303, 0xff8a30, 0, .1, .40, 0], [48.6, 0x0b0a0a, 0x030303, 0xc48a4a, 0, .30, .34, 0], [50.5, 0x0b0a0a, 0x030303, 0xc48a4a, 0, .30, .34, 0]],
  lumieres: [[44.4, 1, 1, .72, .5, 1.6, -5, 9, 8, 2.2, .55, .55, 0, .12, 6], [46, 1, 1, .88, .74, 2.2, -8, 8, 6, 2.4, .6, .6, 0, .12, 4], [48.2, 1, 1, .92, .82, 3.8, -10, 8, 4.6, 3.2, .8, .55, 0, .1, 3.4], [50.5, 1, 1, .92, .82, 4.2, -6.5, 10, 5.4, 3.2, .9, .55, 0, .1, 3.4]],
  nuee: [[44.4, .45, .5], [50.5, .45, .5]],
  passages: [['arene', 'coulee', ARRIVE, FONDU, 3.1, .7]], chocs: [[CHOC, .5, 400, 1.15]],   // l’onde du cœur est laissée hors champ : ici, c’est la poussière qui part
  formes: { coulee: coulee },
  creer: function (K) { K.tourDeLaPiece = tourne;
    U = { uT: { value: 0 }, uForme: { value: 1 }, uFonte: { value: 2 }, uRel: { value: 1 }, uFroid: { value: 9 }, uEclat: { value: 0 }, uBrulant: { value: 0 }, uLueur: { value: 0 }, uHauteur: { value: 0 }, uCalme: { value: 0 }, uMoule: { value: moule(K) }, uBruit: { value: K.bruit } };
    var g = corps(); this.piece = Objets.ombres(new THREE.Mesh(g, matiere(false))); this.reflet = new THREE.Mesh(g, matiere(true));
    this.fond = new THREE.Group(); this.fond.scale.y = -1; this.fond.position.y = 2 * SOL; this.fond.add(this.reflet);
    this.etincelles = etincelles(); this.nappe = nappe(); K.scene.add(this.piece, this.fond, this.etincelles, this.nappe);
  },
  animer: function (t, K) {
    var part = K.part, doux = K.doux, la = t > 43.75; this.piece.visible = this.fond.visible = la; this.nappe.visible = t > 43.6; if (t < ARRIVE) K.U.uCoule.value = 0; this.etincelles.visible = t > 44.3 && t < CHOC + 1.6; if (t < ARRIVE) { K.nuee.scale.setScalar(1); K.nuee.position.y = 0; return; }
    // la pièce grossit au rythme des disques qui arrivent, puis les avale
    var f = (t - ARRIVE) / (FONDU - ARRIVE), grandit = Math.sqrt(part(f, .47, .95)), forme = doux(part(t, 44.85, 45.5));
    K.nuee.visible = K.nuee.visible && t < 45.02; K.U.uAcier.value = 1 - part(t, 43.5, 44.3); K.U.uCoule.value = part(t, ARRIVE, 43.5);
    var k = part(t, CHUTE, CHOC), a = t - CHOC, y = HAUT * (1 - k * k) + .12 * Math.sin(Math.PI * part(t, FONDU, CHUTE + .25)) * (k < 1 ? 1 - k : 0);
    if (a > 0) y = a < .26 ? .15 * 4 * (a / .26) * (1 - a / .26) : a < .40 ? .035 * 4 * ((a - .26) / .14) * (1 - (a - .26) / .14) : 0;   // lourd : deux petits rebonds, puis plus rien
    var ry = tourne(t), rx = a > 0 ? .035 * Math.exp(-3.2 * a) * Math.sin(a * 15) : 0;
    // les derniers disques s’enfoncent dans la masse avec elle
    var fond = 1 - .1 * doux(part(t, 44.6, 45)), la2 = t < 45.02; K.nuee.scale.setScalar(la2 ? fond : 1); K.nuee.position.y = la2 ? HAUT * (1 - fond) + y - HAUT : 0;
    [this.piece, this.reflet].forEach(function (o) { o.position.y = y; o.rotation.set(rx, ry, 0); var s = Math.max(.01, grandit); o.scale.set(s, s, (.35 + .65 * grandit) * (1 + .10 * Math.sin(Math.PI * part(t, 44.5, 45.3)))); });
    U.uT.value = t; U.uForme.value = forme; U.uFonte.value = -.1 + 1.6 * doux(part(t, 43.75, 45.05)); U.uRel.value = doux(part(t, 45.0, 45.65)); U.uFroid.value = t - 45.3; U.uBrulant.value = part(t, 44.05, 45.15) * (1 - .85 * part(t, 45.7, 46.8));
    U.uEclat.value = K.lerp(-1.25, .36, doux(part(t, 46.2, 52)));
    var chaleur = Math.exp(-.75 * Math.max(0, t - 45.9)); U.uLueur.value = grandit * chaleur * 1.5; U.uHauteur.value = y; U.uCalme.value = doux(part(t, 46.4, 48.6));
    K.eclair += .10 * (a > 0 ? Math.exp(-11 * a) : 0); K.poussiere.material.opacity *= K.lerp(1, .55, part(t, 44.6, 46.5));
  },
  tours: { coulee: function (t) { return [0, tourne(t), 0]; } },
  sol: function (t, K) { return t > 43.5 ? [SOL, .97 * K.part(t, 43.9, 44.8)] : null; },
  mots: function (t, dit, K) { dit(46.7, 50.4, .1, 42, 'Ton année ' + FAITS.an, K.DOUX, 'Barlow', 500); dit(46.9, 50.4, .152, 92, 'Dans un seul disque'); FAITS.fin.forEach(function (l, i) { dit(50.5 + .22 * i, 99, .10 + .064 * i, 124, l[0], l[1] ? '#ffb347' : K.BLANC); }); dit(47.6, 99, .925, 44, 'trainbase.dev', K.DOUX, 'Barlow', 500); }
});

})();

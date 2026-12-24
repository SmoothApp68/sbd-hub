// CE QUI A LE PLUS AVANCÉ, à la machine : les plaques s'empilent le long des tiges, la goupille descend, claque, et toute la charge se soulève
(function () {
  if (FAITS.avance.genre !== 'pile') return;
  var A = FAITS.avance, S = Barres.S, POSE = 25.2, LEVE = 25.95, PART = 28.35, FIN = 29.7;
  // la pile (1 = 10 cm) : M plaques, la première en haut ; l'épaisseur suit leur nombre pour que la pile garde sa taille
  var PILE = A.pile, M = PILE.kg.length, JD = PILE.i0 + 1, JA = PILE.i1 + 1;   // la lecture du kit (`THRendu.pile`) : le chiffre gravé est la charge notée
  var L = 2.8, P = 1.25, E = Math.max(.215, Math.min(.44, 6.0 / M)), Y0 = S + .80, TOP = Y0 + M * E, TIGE = 1.06, HAUT = TOP + 2.75, RP = .5, CAP = -.40;
  function y(j) { return Y0 + (M - j + .5) * E; }
  var avant = [Math.sin(CAP), 0, Math.cos(CAP)], YD = y(JD), YA = y(JA), COURSE = 1.35, X_NOMBRE = -.98 + Math.max(0, E - .25) * .35, L_NOMBRE = E * .92 * 341 / 102;

  // ── les formes ──   un bloc d'acier usiné : coins arrondis (vus de dessus), arêtes chanfreinées, du bas vers le haut
  function bloc(l, h, p, r, c, n) {
    var B = [], pos = [], nor = [], i, k, q = n || 3, t = Math.SQRT1_2;
    for (k = 0; k < 4; k++) for (i = 0; i <= q; i++) { var a = (k + i / q) * Math.PI / 2, sx = k === 0 || k === 3 ? 1 : -1, sz = k < 2 ? 1 : -1; B.push([sx * (l / 2 - r) + Math.cos(a) * r, sz * (p / 2 - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    function pt(b, y, e, ny, nr) { pos.push(b[0] - b[2] * e, y, b[1] - b[3] * e); nor.push(b[2] * nr, ny, b[3] * nr); }
    function anneau(y1, e1, y2, e2, ny, nr) { B.forEach(function (b, i) { var d = B[(i + 1) % B.length]; pt(b, y1, e1, ny, nr); pt(b, y2, e2, ny, nr); pt(d, y2, e2, ny, nr); pt(b, y1, e1, ny, nr); pt(d, y2, e2, ny, nr); pt(d, y1, e1, ny, nr); }); }
    anneau(-h / 2, c, -h / 2 + c, 0, -t, t); anneau(-h / 2 + c, 0, h / 2 - c, 0, 0, 1); anneau(h / 2 - c, 0, h / 2, c, t, t);
    for (i = 1; i < B.length - 1; i++) { [0, i + 1, i].forEach(function (j) { pt(B[j], h / 2, c, 1, 0); }); [0, i, i + 1].forEach(function (j) { pt(B[j], -h / 2, c, -1, 0); }); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
  }
  function rond(profil, seg) { return Objets.tourner(profil, seg); }   // tourné autour de y, profil du bas vers le haut
  function barreau(r, h, seg) { return rond([[r, -h / 2], [r, h / 2]], seg); }
  // tout ce qui n'est pas une plaque tient en un seul dessin : [géométrie, morceau qui bouge, matière]
  var BATI = 0, TETE = 1, CABLE = 2, POULIE = 3, GOUPILLE = 4, PEINT = 0, CHROME = 1, OCRE = 2, GOMME = 3, TORON = 4, PERCE = 5, BRUT = 6;
  function machine() {
    var T = [], ht = HAUT - S, m = function (g, morceau, mat, x, yy, z) { T.push([g.translate(x || 0, yy || 0, z || 0), morceau, mat]); };
    [-1, 1].forEach(function (c) {
      m(bloc(.46, ht, .46, .07, .02), BATI, PEINT, c * 2.02, S + ht / 2, -.95);                          // les montants, en retrait
      m(bloc(.62, .30, 3.0, .08, .03), BATI, PEINT, c * 2.02, S + .15, -.25);                            // les pieds
      m(barreau(.105, HAUT - S - .3, 18), BATI, CHROME, c * TIGE, (HAUT + S + .3) / 2, 0);               // les tiges de guidage
      m(rond([[.105, 0], [.2, 0], [.2, .16], [.17, .2], [.105, .2]], 20), BATI, CHROME, c * TIGE, HAUT - .47, 0);
      m(rond([[.105, 0], [.33, 0], [.35, .03], [.35, .17], [.33, .2], [.105, .2]], 20), BATI, GOMME, c * TIGE, Y0 - .2, 0);   // les butées de gomme
      for (var k = 0; k < 5; k++) m(rond([[0, -.05], [.085, -.05], [.085, .05], [0, .05]].slice(1).concat([[.0001, .05]]), 6).rotateX(Math.PI / 2), BATI, BRUT, c * 2.02, S + .75 + k * (ht - 1.2) / 4, -.69);
    });
    m(bloc(4.5, .36, 1.5, .08, .03), BATI, PEINT, 0, Y0 - .38, 0);                                        // le socle de la pile
    m(bloc(4.5, .30, 1.0, .08, .03), BATI, PEINT, 0, HAUT - .12, 0); m(bloc(4.5, .46, .46, .07, .02), BATI, PEINT, 0, HAUT + .1, -.95);
    // la poulie qui renvoie le câble vers le côté, une autre au coin, et le câble qui redescend le long du montant
    var hp = HAUT + .66, X2 = 2.02 - .02, roue = function () { return rond([[.1, -.10], [.14, -.11], [RP - .02, -.11], [RP + .06, -.10], [RP - .03, 0], [RP + .06, .10], [RP - .02, .11], [.14, .11], [.1, .10]], 36).rotateX(Math.PI / 2); };
    m(roue(), POULIE, BRUT); for (k = 0; k < 5; k++) m(rond([[.0001, -.114], [.085, -.114], [.085, .114], [.0001, .114]], 14).rotateX(Math.PI / 2), POULIE, GOMME, Math.cos(k * 1.2566) * .29, Math.sin(k * 1.2566) * .29, 0);
    m(roue(), BATI, BRUT, X2, hp, 0);
    [RP, X2].forEach(function (x) { m(bloc(.30, 1.0, .07, .03, .012), BATI, PEINT, x, hp - .25, .19); m(bloc(.30, 1.0, .07, .03, .012), BATI, PEINT, x, hp - .25, -.19); m(barreau(.10, .5, 6).rotateX(Math.PI / 2), BATI, BRUT, x, hp, 0); m(rond([[.0001, .25], [.10, .25]].reverse().concat([]), 6).rotateX(Math.PI / 2), BATI, BRUT, x, hp, 0); });
    m(barreau(.042, X2 - RP, 10).rotateZ(Math.PI / 2), BATI, TORON, (X2 + RP) / 2, hp + RP, 0); m(barreau(.042, hp - S - .3, 10), BATI, TORON, X2 + RP, (hp + S + .3) / 2, 0); m(barreau(.075, .4, 14), BATI, BRUT, X2 + RP, S + .5, 0);
    // la tête : elle tient la tige percée qui traverse toute la pile
    m(bloc(1.15, .34, .86, .1, .03), TETE, PEINT, 0, .17, 0); m(rond([[.19, 0], [.26, 0], [.26, .16], [.23, .2], [.12, .24], [.12, .52], [.085, .60], [.085, .80], [.0001, .80]], 24), TETE, CHROME, 0, .34, 0);
    m(barreau(.165, M * E + .02, 22), TETE, PERCE, 0, -M * E / 2, 0); m(rond([[.0001, -.08], [.1, -.08], [.165, 0]], 22), TETE, CHROME, 0, -M * E - .01, 0);
    m(rond([[.042, 0], [.042, .5], [.042, 1]], 12), CABLE, TORON);
    // la goupille, le long de z : la pointe entre dans la pile, la tête ocre reste dehors
    m(rond([[.0001, -1.04], [.03, -1.03], [.058, -.96], [.058, -.02]], 16).rotateX(Math.PI / 2), GOUPILLE, CHROME);
    m(rond([[.058, -.02], [.135, -.02], [.145, -.005], [.145, .05], [.12, .07], [.10, .075], [.10, .12]], 28).rotateX(Math.PI / 2), GOUPILLE, CHROME);
    m(rond([[.10, .12], [.165, .125], [.19, .15], [.19, .20], [.178, .215], [.178, .235], [.19, .25], [.19, .30], [.178, .315], [.178, .335], [.19, .35], [.19, .43], [.165, .465], [.11, .475], [.095, .455], [.0001, .45]], 32).rotateX(Math.PI / 2), GOUPILLE, OCRE);
    var p = [], n = [], q = []; T.forEach(function (x) { var a = x[0].attributes.position.array, b = x[0].attributes.normal.array, i; for (i = 0; i < a.length; i++) { p.push(a[i]); n.push(b[i]); } for (i = 0; i < a.length; i += 3) q.push(x[1], x[2]); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(q, 2)); return g;
  }

  // ── les matières ──
  var un = { uBr: { value: null }, uNb: { value: null }, uH: { value: 780 }, uFoyer: { value: 0 }, uM: { value: [0, 1, 2, 3, 4].map(function () { return new THREE.Matrix4(); }) } };
  // derrière les mots, la lumière tombe : ils restent lisibles
  var OMBRE = 'float mots_=smoothstep(.60,.735,gl_FragCoord.y/uH);';
  function nombres() {   // les poids gravés, un par case
    var c = document.createElement('canvas'); c.width = c.height = 1024; var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 88px "Barlow Condensed"';
    for (var i = 0; i < M; i++) { var s = Objets.nombre(PILE.kg[i]); g.save(); g.translate(341 * (i % 3) + 170, 102 * Math.floor(i / 3) + 56); var l = g.measureText(s).width; if (l > 300) g.scale(300 / l, 1); g.fillText(s, 0, 0); g.restore(); }
    var t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.anisotropy = 8; return t;
  }
  function brancher(s) { Object.keys(un).forEach(function (k) { s.uniforms[k] = un[k]; }); }
  function acierDesPlaques() {
    var m = new THREE.MeshStandardMaterial({ color: 0x23262b, metalness: .5, roughness: .42 }), VAR = 'varying vec3 vL,vN,vE,vU,vV,vW;';
    m.onBeforeCompile = function (s) { brancher(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aE;varying float vY;' + VAR).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvL=position;vN=normal;vE=aE;vY=instanceMatrix[3].y+position.y;vU=normalMatrix*vec3(1.,0.,0.);vV=normalMatrix*vec3(0.,1.,0.);vW=normalMatrix*vec3(0.,0.,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBr,uNb;uniform float uH,uFoyer;varying float vY;' + VAR)
        .replace('#include <color_fragment>', [OMBRE,
          'float face=step(.9,vN.z),dessus=step(.9,abs(vN.y)),arete=smoothstep(.3,.5,abs(vN.y))*(1.-dessus),fl=max(fwidth(vL.x)+fwidth(vL.y),.0015);',
          // le trait de la fraise : le long de la plaque sur les chants, en long sur le dessus
          'vec2 bp=dessus>.5?vec2(vL.x*.35+vE.x*.37,vL.z*5.):vec2((vL.x+vL.z)*.22+vE.x*.37,vL.y*7.+vE.x*.13);float br=texture2D(uBr,bp).r,ta=texture2D(uBr,vec2(vL.x,vL.y+vL.z)*.45+vE.x*.21).r,gr=0.,gx=0.,gy=0.,trou=0.,fraise=0.;',
          'if(face>.5){vec2 q=(vL.xy-vec2(' + X_NOMBRE.toFixed(3) + ',0.))/vec2(' + L_NOMBRE.toFixed(4) + ',' + (E * .92).toFixed(4) + ')+.5;float id=floor(vE.x-.5);',
          'if(q.x>.0&&q.x<1.&&q.y>.0&&q.y<1.&&id<30.){vec2 k=vec2((mod(id,3.)+q.x)*341.,1024.-(floor(id/3.)+1.-q.y)*102.)/1024.;vec2 px=vec2(1.6/1024.,0.);gr=texture2D(uNb,k).r;gx=texture2D(uNb,k+px).r-texture2D(uNb,k-px).r;gy=texture2D(uNb,k+px.yx).r-texture2D(uNb,k-px.yx).r;}',
          // le trou de la goupille, fraisé
          'float r=length(vL.xy);trou=1.-smoothstep(.078-fl*.5,.078+fl*.5,r);fraise=(1.-smoothstep(.108-fl*.5,.108+fl*.5,r))*(1.-trou);}',
          'if(dessus>.5){float r=min(length(vec2(abs(vL.x)-' + TIGE.toFixed(2) + ',vL.z)),length(vL.xz)-.07);trou=1.-smoothstep(.125,.135,r);fraise=(1.-smoothstep(.155,.165,r))*(1.-trou);}',
          'float use=arete*(.55+.35*ta);',
          'diffuseColor.rgb*=.75+.5*br;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.235,.25)*(.7+.6*br),max(use,fraise*(1.-.6*dessus)));',
          'vec3 peinture=mix(vec3(.96,.95,.91),vec3(.95,.38,.045),vE.z);diffuseColor.rgb=mix(diffuseColor.rgb,peinture*(.80+.25*ta)*(1.-.88*mots_),gr);diffuseColor.rgb*=1.-.97*trou;diffuseColor.rgb*=1.-.45*mots_;',
          // la lumière se resserre sur les plaques qui comptent
          'float fy=(vY-uFoyer)/1.7;diffuseColor.rgb*=.62+.75*exp(-fy*fy);'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(.34+.22*br+.12*(ta-.5),.1,1.),.55,gr);roughnessFactor=mix(roughnessFactor,.40,max(use*.8,fraise));')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(mix(metalness,1.,max(use,fraise)),0.,max(gr,trou));')
        .replace('#include <normal_fragment_maps>', 'float pres=1.-smoothstep(.006,.03,fl);normal=normalize(normal+normalize(vU)*gx*.9*pres+normalize(vV)*(gy*.9*pres+(br-.5)*.10*(1.-dessus)*(1.-gr)*pres)+(vU*vL.x+vV*vL.y)*fraise*face*6.);')
        // le chant qui s'allume : l'arête d'abord, un reste de chaleur sur la face
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.40,.06)*vE.y*(arete*1.8+(1.-dessus)*(.05+.40*pow(abs(vL.y)/' + (E / 2).toFixed(4) + ',4.)))*(1.-.7*mots_)+vec3(1.,.42,.06)*gr*vE.z*.22*(1.-mots_);')
        .replace('#include <opaque_fragment>', 'float creux_=trou*(1.-.35*face*smoothstep(-.02,-.075,vL.y)*step(length(vL.xy),.08));outgoingLight*=1.-.96*creux_;\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = function () { return 'pile-plaque'; }; m.reflet = 1.1; return m;
  }
  var BOUGER = 'attribute vec2 aM;uniform mat4 uM[5];';
  function acierDeLaMachine() {
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .3 }), VAR = 'varying vec3 vL,vN,vU,vV;varying float vM;';
    m.onBeforeCompile = function (s) { brancher(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BOUGER + VAR).replace('#include <beginnormal_vertex>', 'mat4 mo=uM[int(aM.x+.5)];vec3 objectNormal=normalize(mat3(mo)*normal);vL=position;vN=normal;vM=aM.y;if(aM.x>1.5&&aM.x<2.5)vL.y*=length(mo[1].xyz);vU=normalMatrix*mat3(mo)*vec3(1.,0.,0.);vV=normalMatrix*vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>', 'vec3 transformed=(mo*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBr;uniform float uH;' + VAR)
        .replace('#include <color_fragment>', [OMBRE,
          'float ma=floor(vM+.5),br=texture2D(uBr,vL.xy*1.7+vL.z).r,fin=texture2D(uBr,vec2(vL.x+vL.z,vL.y)*5.3).r,ru=.3,me=1.,trou=0.;vec3 co=vec3(.62,.64,.67);float an=atan(vL.x,vL.z);',
          'if(ma<.5){co=vec3(.030,.032,.036)*(.8+.4*br);ru=.44+.2*fin;me=.35;}',                         // peinture au four, grain fin
          'else if(ma<1.5){ru=.13+.10*br;co*=.85;}',
          'else if(ma<2.5){co=vec3(.80,.31,.045)*(.85+.2*br);ru=.34+.1*fin;me=.55;}',
          'else if(ma<3.5){co=vec3(.018);ru=.8;me=0.;}',
          'else if(ma<4.5){float to=1.-smoothstep(.004,.014,fwidth(vL.y));co=vec3(.34,.35,.37)*mix(.85,.62+.42*abs(sin(vL.y*21.+an*3.)),to);ru=.38;}',
          // la tige percée : un trou par plaque
          'else if(ma>5.5){co=vec3(.22,.225,.24)*(.8+.4*fin);ru=.42;}else{co*=.62+.3*fin;ru=.24+.12*fin;float w=(fract(-vL.y/' + E.toFixed(4) + ')-.5)*' + E.toFixed(4) + ',r=length(vec2(vL.x,w));if(vL.z>0.){trou=1.-smoothstep(.068,.076,r);co=mix(co,vec3(.9),(1.-smoothstep(.09,.10,r))*(1.-trou)*.6);co*=1.-.97*trou;}}',
          'diffuseColor.rgb=co*(1.-.4*mots_);'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ru;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me*(1.-trou);')
        .replace('#include <normal_fragment_maps>', 'if(ma>3.5&&ma<4.5)normal=normalize(normal+normalize(vV)*cos(vL.y*42.+an*6.)*.22*(1.-smoothstep(.004,.014,fwidth(vL.y))));')
        .replace('#include <opaque_fragment>', 'outgoingLight*=1.-.96*trou;\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = function () { return 'pile-machine'; };
    var d = m.nuit = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = function (s) { brancher(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BOUGER).replace('#include <begin_vertex>', 'vec3 transformed=(uM[int(aM.x+.5)]*vec4(position,1.)).xyz;'); };
    return m;
  }

  // ── le mouvement ──   tout se lit dans l'heure
  function chute(t, a, d, h) { var s = (t - a) / d; if (s <= 0) return 60; if (s < 1) return h * (1 - s * s); s = t - a - d; return .05 * Math.exp(-13 * s) * Math.abs(Math.sin(s * 30)); }   // tombe de tout son poids, rebondit à peine
  function envol(t, a) { var s = Math.max(0, t - a); return 34 * s * s * (1 + s); }
  // la course de la charge : la mise en tension, l'arrachée lente, la tenue qui cède un peu
  function course(t, K) { var tend = .05 * K.doux(K.part(t, LEVE - .28, LEVE)), m = K.part(t, LEVE, 27.45); return tend + (COURSE - .05) * (m * m * m * (m * (m * 6 - 15) + 10)) - .30 * K.doux(K.part(t, 27.45, PART + .1)) + (t > 27 ? .010 * Math.sin((t - 27) * 11) * K.part(t, 27, 27.4) : 0); }
  function entreePlaque(j) { return 22.58 + (M - j) / M * .62; }
  // où en est la goupille : [rang (de JD à JA), recul hors du trou, tour]
  function goupille(t, K) {
    if (t >= POSE) return [JA, .05 * Math.exp(-14 * (t - POSE)) * Math.abs(Math.sin((t - POSE) * 40)), 0];
    var sort = K.doux(K.part(t, 23.74, 23.98)), u = K.part(t, 23.98, 24.86), n = JA - JD, f = n * (u * u * (3 - 2 * u)), c = Math.floor(f), v = f - c, entre = K.part(t, 24.94, POSE);
    v = v < .35 ? 0 : (v - .35) / .65; v = v * v * (3 - 2 * v);   // un cran par plaque : elle bute, puis glisse
    return [JD + c + v, (1.06 + .035 * Math.sin(v * Math.PI)) * sort * (1 - entre * entre * entre), .5 * sort * (1 - entre)];
  }

  // la caméra suit la goupille, puis recule pour laisser monter la charge ; elle se règle sur la pile de la personne
  var ecart = Math.abs(YD - YA), D = 9.0 + 1.7 * Math.max(0, ecart - 2.1), MI = (YD + YA) / 2;
  var FINY = (S + HAUT + 1.2) / 2 - .25, DF = Math.max(D + 2, (HAUT + 1.2 - S) / 2 / Math.tan(22 * Math.PI / 180) + .9);   // au bout, toute la machine tient dans le cadre
Film.ecran({
  cle: 'avance', nom: 'Ce qui a avancé', de: 22.2, a: 29.2, photo: 28,
  prises: [
    [23.4, 2.5, MI + 2.4, 12.2, .1, MI + 1.0, 0, 44], [25.2, 1.1, MI + .9, D, .05, MI + .35, 0, 44], [28.3, -1.7, FINY + .9, DF, .05, FINY, 0, 44]],
  fonds: [
    [23.4, 0x10161e, 0x07090c, 0xb9c6d6, 0, .30, .5, 0], [28.6, 0x10161e, 0x07090c, 0xb9c6d6, 0, .30, .5, 0]],
  lumieres: [[23.4, 1.05, 1, .95, .88, 3.7, -4, 9, 9, 1.3, .7, .6, 0, .42, 5.8], [28.5, 1.05, 1, .95, .88, 3.7, -4, 9, 9, 1.3, .7, .6, 0, .42, 5.8]],
  nuee: [[23.4, .5, .48], [28.5, .5, .48]],
  passages: [['corps', 'arene', 21.6, 23.3, .5, 1.2]], chocs: [[25.2, .16, -200, 1.15]],
  formes: { arene: Barres.arene }, tours: { arene: function () { return [0, 0, 0]; } },
  creer: function (K) {
    Barres.hangar(K); this.P = Barres.magnesie(K); (K.clics = K.clics || []).push(POSE);
    un.uBr.value = Objets.bruit(); un.uNb.value = nombres();
    var gp = bloc(L, E - .001, P, .10, Math.min(.03, E * .09), 4), ap = acierDesPlaques(), gm = machine(), am = acierDeLaMachine(), self = this;
    this.etats = new THREE.InstancedBufferAttribute(new Float32Array(M * 3), 3); gp.setAttribute('aE', this.etats);
    this.g = new THREE.Group(); this.miroir = new THREE.Group(); this.miroir.scale.y = -1; this.miroir.position.y = 2 * S;
    [this.g, this.miroir].forEach(function (o, i) { var I = new THREE.InstancedMesh(gp, ap, M), m = new THREE.Mesh(gm, am), q = new THREE.Group(); if (i) I.instanceMatrix = self.I.instanceMatrix; else { self.I = I; I.castShadow = I.receiveShadow = m.castShadow = m.receiveShadow = true; m.customDepthMaterial = am.nuit; }
      I.frustumCulled = m.frustumCulled = false; q.rotation.y = CAP; q.add(I, m); o.add(q); K.scene.add(o); });
  },
  animer: function (t, K) {
    var part = K.part, i, j, o = t > 22 && t < FIN; if (t < 32) Barres.eclairerHangar(t, part(t, 22, 23.3) * (1 - part(t, 28.9, 29.9)), .021, 0x131a22, 0xffe2b8, 1);
    this.g.visible = this.miroir.visible = o; if (!o) { this.P.visible = false; return; }
    un.uH.value = Film.L()[1];
    var d = t - POSE, choc = d > 0 ? .022 * Math.exp(-11 * d) * Math.sin(d * 60) : 0, monte = course(t, K), fuite = envol(t, PART), m = this.I.instanceMatrix.array, e = this.etats.array, U = un.uM.value;
    for (j = 1; j <= M; j++) { i = j - 1; var pris = j <= JA, h = y(j) + chute(t, entreePlaque(j), .44, 11) + choc * (pris ? 1 : .4) + (pris ? monte + fuite : envol(t, PART + .10 + (j - JA) * .035));
      m.fill(0, i * 16, i * 16 + 16); m[i * 16] = m[i * 16 + 5] = m[i * 16 + 10] = m[i * 16 + 15] = 1; m[i * 16 + 13] = h;
      // les plaques gagnées : la lueur descend de l'ancienne à la nouvelle, le nombre reste ocre
      var gagne = j > JD && pris, q = d - .10 - .40 * (j - JD) / Math.max(1, JA - JD), c = gagne && q > 0 ? 1 - Math.exp(-q * 22) : 0; e[i * 3] = j; e[i * 3 + 1] = c * Math.exp(-1.9 * Math.max(0, q)); e[i * 3 + 2] = c; }
    this.I.instanceMatrix.needsUpdate = this.etats.needsUpdate = true;
    var bati = 15 * Math.pow(1 - part(t, 22.15, 22.98), 3) + envol(t, PART + .32), tete = TOP - .006 + chute(t, entreePlaque(1), .44, 11) + choc + monte + fuite, g = goupille(t, K), haut = HAUT + .66 + bati;
    U[BATI].makeTranslation(0, bati, 0); U[TETE].makeTranslation(0, tete, 0);
    U[CABLE].makeScale(1, Math.max(.01, haut - tete - 1.0), 1).setPosition(0, tete + 1.0, 0); U[POULIE].makeRotationZ(-monte / RP).setPosition(RP, haut, 0);
    un.uFoyer.value = K.lerp(y(g[0]), (YD + YA) / 2 + monte + fuite, K.doux(part(t, POSE + .1, POSE + 1)));
    U[GOUPILLE].makeRotationZ(g[2]).setPosition(0, t < 23.7 ? y(JD) + chute(t, entreePlaque(JD), .44, 11) : y(g[0]) + (t > POSE ? choc + monte + fuite : 0), P / 2 + .02 + g[1]);
    var f = [avant[0] * P / 2, YA, avant[2] * P / 2]; Barres.souffler(this.P, t, POSE, f, f, avant, .12, 0x73777c);
    if (d > 0 && d < 1) K.eclair += .04 * Math.exp(-11 * d);
  },
  mots: function (t, dit, K) { dit(23, 29, .1, 42, 'Ce qui a le plus avancé', K.DOUX, 'Barlow', 500); dit(23.1, 29, .147, 78, A.titre); dit(23.4, 29, .235, 216, Objets.nombre(t < POSE ? A.de : A.a) + '\u00a0' + (A.unite || 'kg')); dit(23.7, 25.3, .285, 60, A.reps || A.mot, K.DOUX); dit(25.4, 29, .285, 60, (A.reps || A.mot) + '   ' + A.gain, K.OCRE); dit(26, 29, .925, 44, A.dates, K.DOUX, 'Barlow', 500); }
});
})();

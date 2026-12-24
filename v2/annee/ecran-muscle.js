// TON MUSCLE : une statue de fonte. Le corps vient d'un vrai modelé (statue-homme.js, statue-femme.js), les disques se posent à plat sur sa peau, le muscle de l'année rougeoie de l'intérieur.
(function () {
  var N = Formes.N, Z = FAITS.zones, PIED = -5.05, HAUT = 11.45;   // PIED : la hauteur du dessus du socle, HAUT : la taille de la statue
  var CLES = ['poitrine', 'dos', 'fessiers_ischios', 'quadriceps', 'epaules', 'bras', 'tronc', 'mollets'];   // l'ordre des groupes dans les fichiers de statue
  var peau, vue = [];

  // ── LA STATUE : un maillage cuit d'avance (points, normales, groupe, sillons, ombre des creux) et les places des disques, dans un ordre où n'importe quel début couvre tout le corps ──
  function lire(s, T) { var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return new T(o.buffer); }
  function charger() {
    var S = window.STATUES[FAITS.sexe], rang = CLES.map(function (c) { return Z.findIndex(function (z) { return z[0] === c; }); }), sur = function (a, k) { return Float32Array.from(a, function (v) { return v / k; }); };
    var groupe = function (s) { return Int8Array.from(lire(s, Int8Array), function (g) { return g < 0 ? -1 : rang[g]; }); };
    peau = { n: S.n, P: sur(lire(S.P, Int16Array), 2000), N: sur(lire(S.N, Int8Array), 127), I: lire(S.I, Uint16Array), g: groupe(S.g), creux: sur(lire(S.c, Uint8Array), 255), bord: sur(lire(S.b, Uint8Array), 255), ombre: sur(lire(S.o, Uint8Array), 255) };
    return { n: Math.min(N, S.nd), X: sur(lire(S.dP, Int16Array), 2000), N: sur(lire(S.dN, Int8Array), 127), g: groupe(S.dg), creux: sur(lire(S.dc, Uint8Array), 255), bord: sur(lire(S.db, Uint8Array), 255), ombre: sur(lire(S.do, Uint8Array), 255), t: sur(lire(S.dt, Uint8Array), 255) };
  }
  // chaque disque prend la place que ses voisins lui laissent
  function tailles(d) {
    var n = d.n, X = d.X, S = new Float32Array(n).fill(9), i, j;
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) { var x = X[3 * i] - X[3 * j]; if (x > .7 || x < -.7) continue; var y = X[3 * i + 1] - X[3 * j + 1]; if (y > .7 || y < -.7) continue; var z = X[3 * i + 2] - X[3 * j + 2];
      if (d.N[3 * i] * d.N[3 * j] + d.N[3 * i + 1] * d.N[3 * j + 1] + d.N[3 * i + 2] * d.N[3 * j + 2] < 0) continue; var e = Math.sqrt(x * x + y * y + z * z) * 1.06, p = d.t[i] / (d.t[i] + d.t[j]); if (e * p < S[i]) S[i] = e * p; if (e * (1 - p) < S[j]) S[j] = e * (1 - p); }
    return S;
  }
  function corps() {
    var d = charger(), S = tailles(d), f = Formes.vide(), n = d.n, X = d.X, i, c = new Float32Array(n);
    for (i = 0; i < n; i++) c[i] = d.g[i] === 0 || d.g[i] === 1 ? d.bord[i] * (.35 + .65 * d.creux[i]) * (.5 + .5 * d.ombre[i]) : .5;
    // le corps monte des pieds à la tête : les premiers partis (Formes.aleas) prennent les places du bas
    var al = Formes.aleas(), ordre = [], lieu = []; for (i = 0; i < N; i++) ordre.push(i); ordre.sort(function (a, b) { return al[4 * a] - al[4 * b]; });
    for (i = 0; i < n; i++) lieu.push(i); var cle = function (i) { return X[3 * i + 1] + ((i * 7919 % 101) / 101 - .5) * 1.6; }; lieu.sort(function (a, b) { return cle(a) - cle(b); });
    for (var e = 0; e < N; e++) { var q = ordre[e]; if (e >= n) { Formes.poser(f, q, 0, PIED + 8.2, 0, .1, 0, 1, 0, Formes.NOIR, 0); continue; }   // plus de disques que de places : le reste dort dans le cœur
      i = lieu[e]; var om = d.ombre[i], ve = d.creux[i], a = d.N[3 * i], b = d.N[3 * i + 1], g = d.N[3 * i + 2], h = S[i] * (.05 + .06 * (i * 613 % 97) / 97), ch = (d.g[i] < 0 ? .82 : .95 + .2 * c[i]) * (.16 + .84 * om * om) * (.55 + .45 * ve); Formes.groupes[q] = d.g[i];
      Formes.poser(f, q, X[3 * i] + a * h, PIED + X[3 * i + 1] + b * h, X[3 * i + 2] + g * h, S[i] * .97, a, b, g, [.118 * ch, .124 * ch, .138 * ch], d.g[i] < 0 ? 0 : .006 + .014 * c[i]); }
    chercherLesVues(d, c, n); return f;
  }
  // où est chaque muscle, et de quel côté il se regarde
  function chercherLesVues(d, c, n) {
    vue = [0, 1].map(function (k) { var x = 0, y = 0, z = 0, w = 0, av = 0, ar = 0; for (var i = 0; i < n; i++) if (d.g[i] === k) { var p = .2 + c[i], g = d.N[3 * i + 2]; x += Math.abs(d.X[3 * i]) * p; y += d.X[3 * i + 1] * p; z += d.X[3 * i + 2] * p; w += p; if (g > 0) av += g; else ar -= g; } w = w || 1;
      return { x: x / w, y: PIED + y / w, z: z / w, dos: ar > av * 1.15 }; });
    var a = vue[0], b = vue[1]; a.tour = (a.dos ? Math.PI : 0) + (a.dos === b.dos ? -.38 : -.16); b.tour = b.dos === a.dos ? a.tour + .8 : a.tour + Math.PI + .3;
    // la caméra cadre le muscle : le corps entier d'abord, puis elle s'approche, prend du champ pour le demi-tour et s'approche encore
    // h : la hauteur que montre l'image, au plan du corps ; la tête reste toujours sous les mots. Un muscle du haut se regarde de près et d'en bas, un muscle du bas de plus loin, socle compris.
    var cadre = function (P, h, plongee) { P[3] = h / .689; P[5] = PIED + HAUT - .222 * h; P[2] = P[5] + plongee; }, L = Film.K.lerp, bas = function (v) { return Film.K.borne((2 - v.y) / 2.4); };
    cadre(prises[0], 17.8, 2.2); cadre(prises[1], L(13.8, 16.4, bas(a)), L(-1.6, 1.2, bas(a))); cadre(prises[2], 17, 2); cadre(prises[3], L(13.8, 16.4, bas(b)), L(-1.6, 1.2, bas(b)));
  }
  function tour(t) { var K = Film.K, p = K.part; if (!vue.length) return [0, 0, 0]; return [0, vue[0].tour - .5 * (1 - K.sortie(p(t, 14.1, 18.4))) + (vue[1].tour - vue[0].tour) * K.doux(p(t, 18.3, 20.3)) + .16 * p(t, 19.6, 23.2), 0]; }

  // ── la braise : la couleur du métal chaud, et sa lueur sur ce qui l'entoure ──
  var B = { uFront: { value: 0 }, uBas: { value: -20 }, uFoyer: { value: [0, 0, 0, 0].map(function () { return new THREE.Vector4(); }) }, uChaud: { value: new THREE.Vector2() }, uBraise: { value: 0 } };
  var BRAISE = 'uniform vec4 uFoyer[4];uniform float uBraise;vec3 metal(float c){return mix(mix(vec3(.6,.05,.005),vec3(1.,.24,.025),smoothstep(.0,.55,c)),vec3(1.,.50,.13),smoothstep(.55,1.1,c))*pow(c,1.4);}' +
    'vec3 lueur(vec3 p,vec3 n,vec3 v,vec3 c){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 l=uFoyer[i].xyz-p;float d=dot(l,l);l/=sqrt(d);float w=uFoyer[i].w/(.5+d*d*.5);s+=vec3(1.,.33,.055)*w*(c*2.1*(.25+.75*max(dot(n,l),0.))+.5*pow(max(dot(reflect(-v,n),l),0.),6.));}return s;}';
  function chauffer(m) {   // la nuée du film apprend la braise : rien ne change tant que uBraise vaut zéro
    var avant = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { avant.call(m, s, r); Object.keys(B).forEach(function (k) { s.uniforms[k] = B[k]; }); s.uniforms.uTb = Film.K.U.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uChaud;varying float vBr;').replace('#include <project_vertex>', 'vBr=mix(aC0,aC1,pp).a*50.*(abs(aG)<.5?uChaud.x:abs(aG-1.)<.5?uChaud.y:0.);\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTb;varying float vBr;' + BRAISE).replace('#include <lights_physical_fragment>',
        'if(uBraise>.001){float c=vBr*(.86+.14*sin(uTb*2.4+vH*6.28));float bord=plat?smoothstep(1.,.86,ry):0.;vec3 vv=normalize(vViewPosition);' +
        'vec3 em=metal(c)*(.16+.34*creux+.10*bord*(1.-creux)+.5*moyeu)*(.35+.65*max(dot(normal,vv),0.))*(1.-.75*coin*loin)*(1.+.9*gr*loin);em+=lueur(-vViewPosition,normal,vv,diffuseColor.rgb)*(1.-min(c,1.)*.8);totalEmissiveRadiance=mix(totalEmissiveRadiance,em*1.7,uBraise);diffuseColor.rgb*=1.-.6*min(c,1.);}\n#include <lights_physical_fragment>'); };
    m.customProgramCacheKey = function () { return 'nuee-braise'; };
  }
  var GRAIN = 'float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float grain(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return 2.*mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z)-1.;}';
  // le noyau : la statue nue, sous les disques. Elle se dresse avec eux ; sous le muscle elle est en fusion, et la lumière passe entre les disques.
  function noyau(K) {
    var n = peau.n, P = peau.P.slice(), C = new Float32Array(n * 2), F = new Float32Array(n), i;
    for (i = 0; i < n; i++) { P[3 * i + 1] += PIED; F[i] = peau.ombre[i] * (.45 + .55 * peau.creux[i]); var q = peau.g[i]; if (q === 0 || q === 1) C[2 * i + q] = Math.pow(peau.bord[i], .7) * (.12 + .88 * peau.creux[i] * peau.creux[i]) * (.25 + .75 * peau.ombre[i]); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(peau.N, 3)); g.setAttribute('aZ', new THREE.BufferAttribute(C, 2)); g.setAttribute('aF', new THREE.BufferAttribute(F, 1)); g.setIndex(new THREE.BufferAttribute(peau.I, 1));
    var m = new THREE.MeshStandardMaterial({ color: 0x5a5d64, metalness: .6, roughness: .46, side: THREE.DoubleSide });
    m.onBeforeCompile = function (s) { Object.keys(B).forEach(function (k) { s.uniforms[k] = B[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aZ;attribute float aF;varying vec2 vZ;varying vec3 vP;varying float vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=aZ;vP=position;vF=aF;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;varying vec3 vP;varying float vF;uniform float uFront,uBas;uniform vec2 uChaud;' + GRAIN + BRAISE)
        .replace('#include <color_fragment>', 'float on=.35*sin(vP.x*5.+vP.z*7.)*sin(vP.y*4.+vP.x*3.),fr=min(uFront-vP.y,vP.y-uBas)+on;if(fr<0.)discard;diffuseColor.rgb*=.12+.88*vF*vF;').replace('#include <lights_physical_fragment>', 'float c=dot(vZ,uChaud);diffuseColor.rgb*=1.-.55*min(c,1.);float face=max(dot(normal,normalize(vViewPosition)),0.);float modele=.5+.5*dot(normal,normalize((viewMatrix*vec4(-.45,.8,.55,0.)).xyz));c*=(.92+.08*gr);totalEmissiveRadiance+=metal(c*(.36+.80*modele))*(.4+.95*face*face)*uBraise+lueur(-vViewPosition,normal,normalize(vViewPosition),vec3(.05))*uBraise+vec3(1.,.24,.03)*exp(-fr*11.);\n#include <lights_physical_fragment>')
        .replace('#include <roughnessmap_fragment>', 'float gr=grain(vP*9.)*.6+grain(vP*23.)*.4;float roughnessFactor=roughness+gr*.10;').replace('#include <normal_fragment_maps>', '{vec3 q=vP*26.;float e=.35,g0=grain(q);vec3 dg=vec3(grain(q+vec3(e,0.,0.))-g0,grain(q+vec3(0.,e,0.))-g0,grain(q+vec3(0.,0.,e))-g0);normal=normalize(normal-.045*(viewMatrix*vec4(dg/e,0.)).xyz*(1.-smoothstep(.03,.12,fwidth(vP.x)+fwidth(vP.y))));}'); };
    return new THREE.Mesh(g, m);
  }

  // les disques du cœur ont leurs faces tournées vers l'intérieur : on verrait le fond du disque au lieu du dessus. Remis à l'endroit ici, sans effet s'ils le sont déjà.
  function aLEnvers(a) { var v = 0, p = a.array; for (var i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) + p[i + 1] * (p[i + 5] * p[i + 6] - p[i + 3] * p[i + 8]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]); return v < 0; }
  function retourner(a) { var n = a.itemSize, o = a.array.slice(); for (var i = 0; i < a.count; i += 3) for (var k = 0; k < n; k++) { o[(i + 1) * n + k] = a.array[(i + 2) * n + k]; o[(i + 2) * n + k] = a.array[(i + 1) * n + k]; } return new THREE.BufferAttribute(o, n); }
  function endroit(g) { if (g.index || !aLEnvers(g.attributes.position)) return; Object.keys(g.attributes).forEach(function (k) { var a = retourner(g.attributes[k]); if (k !== 'position') for (var i = 0; i < a.array.length; i++) { if (k === 'normal') a.array[i] *= -1; else if (i % 2 === 0) a.array[i] = 1 - a.array[i]; } g.setAttribute(k, a); }); }
  var envers, droit;
  function facesDehors(g, oui) { var a = g.attributes.position; if (a !== envers && a !== droit) { envers = a; droit = aLEnvers(a) ? retourner(a) : a; } if (g.attributes.position !== (oui ? droit : envers)) g.setAttribute('position', oui ? droit : envers); }

  var statue, socle, patine = false;
  function hauteur(t, K) { return PIED - 7 * (1 - K.sortie(K.part(t, 14.4, 15.3))) - 9 * K.entree(K.part(t, 21.7, 22.6)); }
  var prises = [[16.2, 1.6, .6, 25.5, 0, .55, 0, 38], [18.1, -.9, .6, 19.5, 0, .4, 0, 38], [19.3, -.4, 1.4, 23.5, 0, .35, 0, 38], [21.6, 1.1, .8, 19.5, 0, .4, 0, 38]];
Film.ecran({
  cle: 'muscle', nom: 'Ton muscle', de: 14.2, a: 22.2, photo: 18,
  prises: prises,
  fonds: [[15.8, 0x0a0c10, 0x050506, 0x5a6878, 0, .08, .8, 0], [21.6, 0x0a0c10, 0x050506, 0x5a6878, 0, .08, .8, 0]],
  lumieres: [[16.3, 1, 1, .95, .88, 7, -9, 8, 3.5, 13, .3, .6, 0, .25, 8.5], [21.5, 1, 1, .95, .88, 7, -9, 8, 3.5, 13, .3, .6, 0, .25, 8.5]],
  nuee: [[16.3, .32, .52], [21.5, .32, .52]],
  passages: [['objets', 'corps', 14.1, 16.4, 2.2, 1.8]],
  formes: { corps: corps },
  tours: { corps: tour },
  creer: function (K) {
    statue = noyau(K); statue.castShadow = statue.receiveShadow = true; K.scene.add(statue);
    // le socle : un grand disque de fonte et, dessus, le disque suivi (heros.js), celui qui porte la statue
    socle = new THREE.Group(); var bas = Objets.disque(20), T = 1.16, e = .48 * T; bas.rotation.z = Math.PI / 2; bas.scale.set(1.1, 1.42, 1.42); bas.position.y = -e - bas.ep * .55; socle.add(bas);
    K.socle = { taille: T, but: function (t) { return [0, hauteur(t, K) - e / 2, 0]; }, tour: function (t) { return tour(t)[1]; } };
    socle.traverse(function (m) { if (m.isMesh && !m.geometry.index) endroit(m.geometry); }); Objets.ombres(socle); var axe = new THREE.Mesh(new THREE.CylinderGeometry(.30, .33, .2, 40), new THREE.MeshStandardMaterial({ color: 0x4a4e55, metalness: .9, roughness: .42 })); axe.position.y = -.12; axe.castShadow = axe.receiveShadow = true; socle.add(axe); K.scene.add(socle);
  },
  animer: function (t, K) {
    if (!patine) { chauffer(K.nuee.material); patine = true; }
    facesDehors(K.nuee.geometry, t > 14.9 && t < 22.5);
    var p = K.part, la = t > 14.1 && t < 22.6; statue.visible = la && t > 15.2 && t < 22.36; socle.visible = la; B.uBraise.value = 0; K.U.uFonte.value = 0; if (t < 14.1 || t > 23.3) return;
    var f1 = K.doux(p(t, 16.1, 17)) * (1 - K.doux(p(t, 18.5, 19.7))), f2 = K.doux(p(t, 19.2, 20.2)) * (1 - .8 * p(t, 21.7, 22.4)), bat = .06 * Math.sin(t * 3.1);
    K.U.uAcier.value = 1 - .6 * p(t, 15.6, 16.4) * (1 - p(t, 21.6, 22.6)); B.uBraise.value = t < 21.6 ? K.doux(p(t, 14.1, 15.4)) : 1 - p(t, 21.6, 23.2);
    // les disques fondent dans la fonte, sauf sur le muscle allumé ; ils ressortent avant de repartir
    K.U.uFonte.value = p(t, 16.15, 17.1) * (1 - p(t, 21.1, 21.65)); 
    B.uChaud.value.set(f1 * (1 + bat), f2 * (1 + bat));
    // le noyau se dresse et s'efface des pieds à la tête, au rythme des disques
    B.uFront.value = PIED - .6 + (HAUT + 1.4) * p(t, 15.2, 16.3); B.uBas.value = PIED - .8 + (HAUT + 1.6) * p(t, 21.72, 22.36);
    var a = tour(t)[1]; statue.rotation.y = a; socle.rotation.y = a * .999; socle.position.y = hauteur(t, K);
    vue.forEach(function (v, k) { [1, -1].forEach(function (s, j) { var o = B.uFoyer.value[2 * k + j], x = s * v.x, z = v.z + (v.dos ? -.55 : .55), c = Math.cos(a), n = Math.sin(a); V3.set(x * c + z * n, v.y, -x * n + z * c).applyMatrix4(K.cam.matrixWorldInverse); o.set(V3.x, V3.y, V3.z, (k ? f2 : f1) * (.5 + bat)); }); }); },
  mots: function (t, dit, K) { dit(16, 18.9, .1, 42, 'Ton muscle de l’année', K.DOUX, 'Barlow', 500); dit(16.1, 18.9, .168, 150, Z[0][1]); dit(16.4, 18.9, .228, 66, Z[0][2] + '\u00a0% de tes séries de travail', K.OCRE);
    dit(19.4, 22.1, .1, 42, 'Puis', K.DOUX, 'Barlow', 500); dit(19.5, 22.1, .168, 150, Z[1][1]); dit(19.7, 22.1, .228, 66, Z[1][2] + '\u00a0% de tes séries de travail', K.OCRE); if (FAITS.cardio) dit(20.1, 22.1, .925, 48, FAITS.cardio, K.BLANC, 'Barlow', 600); }
});
  var V3 = new THREE.Vector3();
})();

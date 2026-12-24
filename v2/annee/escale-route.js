// LA ROUTE de l'escale : le vélo (vu depuis le guidon, `S.velo`), la course, la marche. Elle file entre les peupliers, un fanion au bord par sortie ; puis on s'élève, et la lumière
// file seule : toute la route de l'année est là, allumée jusqu'à l'horizon.
(function () {
  var X = Escale.X, V3 = THREE.Vector3, S = X.S, part = X.part, marche = X.marche, bruit = X.bruit, LONG = 640, LARGE = 2.7, velo, roue;
  function axe(x) { return 15 * Math.sin(x * .0165 + .4) * marche(-20, 120, x) + 5 * Math.sin(x * .041); }
  function cote(x) { return 31 + 5 * Math.sin(x * .0125 - .6) + 1.4 * Math.sin(x * .037); }
  function relief(x, z) { var d = Math.abs(z - axe(x)), n = bruit(x * .02 + 9, z * .02 + 5) - .5, c = X.cretes(x * .009 + 3, z * .009 + 8, 6) - .4; return cote(x) - .12 + marche(4, 70, d) * n * 16 + marche(26, 150, d) * (c * 62 + 7); }
  // très loin, des collines plus hautes que la mer de nuages
  function loin(x, z) { return 14 + X.cretes(x * .0032 + 6, z * .0032 + 2, 5) * 78 * marche(120, 420, Math.max(Math.abs(z), -x - 60, x - 660)) ; }
  function chemin() { var L = []; for (var i = 0; i <= 2200; i++) { var x = LONG * i / 2200; L.push(new V3(x, cote(x) + .1, axe(x))); } return L; }

  // une matière simple, dans la lumière du soir : le ciel par-dessus, le soleil bas par le côté, un reflet
  function matiere(c, brille, plus) { return new THREE.ShaderMaterial(Object.assign({ uniforms: { tB: X.U.tB, c: { value: new THREE.Color(c) }, b: { value: brille || 0 } }, vertexShader: 'varying vec3 n,w;void main(){vec4 p=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;m=mat3(instanceMatrix)*m;\n#endif\nn=normalize(mat3(modelMatrix)*m);p=modelMatrix*p;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: X.CIEL + X.GRAIN + 'varying vec3 n,w;uniform vec3 c;uniform float b;void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),v=normalize(w-cameraPosition),s=normalize(vec3(-.90,.27,.12)),k=c;\n#ifdef FEUILLES\nvec2 q=vec2(w.x+w.z,w.y*.6);float g=fb(q*7.),g2=fb(q*26.+vec2(w.x-w.z)*9.);if(dot(-v,N)<.62*g2+.16)discard;k*=.25+1.1*g+.9*g2*g2;N=normalize(N+(vec3(g,g2,fb(q*15.+40.))-.5)*1.5);\n#endif\nvec3 o=k*(vec3(1.7,.76,.34)*max(dot(N,s),0.)+mix(vec3(.09,.04,.05),vec3(.11,.16,.33),N.y*.5+.5)*1.4);vec3 r=reflect(v,N);float f=pow(1.-max(dot(-v,N),0.),4.);o+=b*(ciel(vec3(r.x,abs(r.y),r.z))*(.16+.6*f)+vec3(2.6,1.3,.6)*pow(max(dot(r,s),0.),40.));float D=length(w-cameraPosition);o=mix(o,ciel(vec3(v.x,.05+max(v.y,0.)*.5,v.z))*.62,1.-exp(-D*.0008));gl_FragColor=vec4(o,1.);}' }, plus || {})); }

  function chaussee() {
    var n = 1500, P = [], U = [], I = []; for (var i = 0; i <= n; i++) { var x = -60 + (LONG + 130) * i / n, a = Math.atan2(axe(x + .5) - axe(x - .5), 1), dx = -Math.sin(a) * LARGE, dz = Math.cos(a) * LARGE; P.push(x - dx, cote(x) + .06, axe(x) - dz, x + dx, cote(x) + .06, axe(x) + dz); U.push(x, -1, x, 1); if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1); }
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I);
    var o = new THREE.Mesh(G, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tB: X.U.tB }, vertexShader: 'varying vec3 w;varying vec2 u;void main(){w=position;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position.z-=.0006*gl_Position.w;}',
      fragmentShader: X.CIEL + X.GRAIN + 'varying vec3 w;varying vec2 u;void main(){vec3 v=w-cameraPosition;float D=length(v);v/=D;float g=fb(w.xz*vec2(3.,22.)),h=fb(w.xz*1.3);vec3 c=vec3(.060,.055,.062)*(.6+.8*g)*(.75+.5*h);float a=abs(u.y),e=smoothstep(.84,.86,a)*smoothstep(.93,.91,a),m=smoothstep(.030,.020,a)*step(.5,fract(u.x/9.));c=mix(c,vec3(.62,.55,.50),max(e,m)*(.7+.3*g));' +
        'c*=vec3(1.5,1.05,1.05);float f=pow(1.-max(-v.y,0.),6.);c+=ciel(vec3(v.x,.12,v.z))*f*.22;c=mix(c,ciel(vec3(v.x,.05,v.z))*.62,1.-exp(-D*.0008));gl_FragColor=vec4(c,1.);}' })); o.frustumCulled = false; X.K.scene.add(o);
  }
  // les bords : des peupliers, et des bornes
  function bords() {
    var L = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), i, x, s; for (x = -40; x < LONG + 60; x += 11) for (s = -1; s < 2; s += 2) if (X.h() < .74) L.push([x + X.h() * 5, s * (7.5 + X.h() * 3.5), 8.5 + X.h() * 6]);
    for (i = 0; i < 260; i++) { x = X.h() * LONG; s = (X.h() < .5 ? -1 : 1) * (22 + X.h() * 85); L.push([x, s, 4 + X.h() * 6]); }
    var F = new THREE.SphereGeometry(1, 12, 12), A = F.attributes.position; for (i = 0; i < A.count; i++) { var y = A.getY(i), k = (.62 + .38 * bruit(A.getX(i) * 4 + 20, A.getZ(i) * 4 + y * 5 + 20) * 2) * (1 - .35 * y); A.setXYZ(i, A.getX(i) * k, y, A.getZ(i) * k); } F.computeVertexNormals();
    var f = new THREE.InstancedMesh(F, matiere(0x44561f, 0, { defines: { FEUILLES: 1 } }), L.length), t = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .2, 1, 5), matiere(0x3a2a20), L.length);
    L.forEach(function (l, k) { var z = axe(l[0]) + l[1], y = relief(l[0], z), h = l[2], gros = Math.abs(l[1]) > 20 ? .32 : .15; m.compose(new V3(l[0], y + h * .56, z), q, new V3(h * gros, h * .5, h * gros)); f.setMatrixAt(k, m); m.compose(new V3(l[0], y + h * .1, z), q, new V3(1, h * .3, 1)); t.setMatrixAt(k, m); });
    var B = [], bo = new THREE.CapsuleGeometry(.24, .55, 4, 10); for (x = 20; x < LONG; x += 32) B.push(x); var b = new THREE.InstancedMesh(bo, matiere(0xd8d0c4), B.length), h = new THREE.InstancedMesh(new THREE.SphereGeometry(.27, 12, 8, 0, 7, 0, 1.6), matiere(0xe8a400), B.length);
    B.forEach(function (x2, k) { var z = axe(x2) + 3.7, y = relief(x2, z); m.makeTranslation(x2, y + .4, z); b.setMatrixAt(k, m); m.makeTranslation(x2, y + .66, z); h.setMatrixAt(k, m); });
    [f, t, b, h].forEach(function (o) { o.frustumCulled = false; X.K.scene.add(o); });
  }
  // le vélo, vu par qui le conduit : le cintre et ses cocottes, la potence et son compteur, la fourche, la roue qui tourne
  function guidon() {
    velo = new THREE.Group(); if (!S.velo) return; var noir = matiere(0x15161a, .55, { side: THREE.DoubleSide }), gomme = matiere(0x0b0b0d, .12), peinture = matiere(0xd8480c, .8), metal = matiere(0x8d9096, 1), M = function (g, m, x, y, z) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); velo.add(o); return o; }, v = function (x, y, z) { return new V3(x, y, z); };
    var tube = function (L, r, m, n) { return M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), n || 40, r, 10), m); };
    tube([v(-.05, 0, 0), v(.05, 0, 0)], .021, metal, 4); [-1, 1].forEach(function (s) {
      tube([v(0, 0, 0), v(.17 * s, 0, 0), v(.31 * s, -.004, .004), v(.375 * s, -.012, -.05), v(.385 * s, -.03, -.13), v(.392 * s, -.10, -.175), v(.397 * s, -.18, -.12), v(.40 * s, -.205, .02)], .0175, gomme, 60);
      // la cocotte et son levier
      tube([v(.385 * s, .0, -.13), v(.386 * s, .035, -.19), v(.386 * s, .085, -.225)], .024, gomme, 20); tube([v(.386 * s, .045, -.225), v(.392 * s, -.03, -.25), v(.398 * s, -.13, -.215)], .008, metal, 16);
      tube([v(.383 * s, .06, -.215), v(.30 * s, .10, -.27), v(.12 * s, .02, -.22), v(.03 * s, -.12, -.10)], .0045, noir, 24); });
    M(new THREE.BoxGeometry(.055, .045, .17), noir, 0, .0, .085); M(new THREE.CylinderGeometry(.027, .027, .06, 16), metal, 0, .015, .17);
    var c = document.createElement('canvas'); c.width = 128; c.height = 176; var g = c.getContext('2d'); g.fillStyle = '#0b0d10'; g.fillRect(0, 0, 128, 176); g.strokeStyle = '#ff8a2a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (var i = 0; i <= 30; i++) g.lineTo(26 + 76 * (.5 + .42 * Math.sin(i * .34)), 152 - i * 4.3); g.stroke(); var t = new THREE.CanvasTexture(c);
    M(new THREE.BoxGeometry(.085, .018, .12), noir, 0, .042, -.055); var e = M(new THREE.PlaneGeometry(.072, .104), new THREE.MeshBasicMaterial({ map: t }), 0, .0525, -.055); e.rotation.x = -Math.PI / 2;
    // sous le cintre : la douille, la fourche, la roue
    var o = M(new THREE.CylinderGeometry(.032, .036, .2, 16), peinture, 0, -.12, .12); o.rotation.x = -.3; [-1, 1].forEach(function (s) { tube([v(.02 * s, -.22, .09), v(.05 * s, -.32, .03), v(.055 * s, -.55, -.10), v(.052 * s, -.72, -.22)], .017, peinture, 20); });
    roue = new THREE.Group(); roue.position.set(0, -.72, -.22); var j = new THREE.Mesh(new THREE.TorusGeometry(.355, .017, 10, 72), gomme), a = new THREE.Mesh(new THREE.TorusGeometry(.325, .016, 8, 72), metal), y = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .09, 12), metal); y.rotation.x = Math.PI / 2; roue.add(j, a, y);
    var ra = new THREE.CylinderGeometry(.0016, .0016, .32, 4).translate(0, .16, 0), rr = new THREE.InstancedMesh(ra, metal, 24), m4 = new THREE.Matrix4(); for (i = 0; i < 24; i++) rr.setMatrixAt(i, m4.makeRotationZ(i * Math.PI / 12)); roue.add(rr); roue.rotation.y = Math.PI / 2; velo.add(roue);
    velo.scale.setScalar(1.9); X.K.scene.add(velo);
  }

  // ── la caméra ── sur la selle ; puis elle décolle et recule, pendant que la lumière file seule jusqu'à l'horizon
  var A = new V3(), B = new V3(), Z = new V3(), C = new V3();
  function viser(t, p, X) {
    var cam = X.K.cam, f = marche(3.9, 7.7, t), recul = Math.max(1, .5 / cam.aspect), v = part(t, X.ALLUME, X.ALLUME + 1) * (1 - f);
    // le vélo ralentit et reste au bord de l'image d'en bas quand la caméra le quitte
    var ts = t < 3.7 ? t : 3.7 + .75 * (1 - Math.exp(-(t - 3.7) / .75)); X.lieu(X.avancee(ts), Z);
    var x = Z.x, cap = Math.atan2(axe(x + 9) - axe(x - 1), 10), vire = Math.atan2(axe(x + 26) - axe(x + 12), 14) - cap, tr = v * .02;
    A.set(x - Math.cos(cap) * 2.1, Z.y + 3.15 + tr * Math.sin(t * 43), Z.z - Math.sin(cap) * 2.1 + tr * Math.sin(t * 31)); C.set(-46 - 5 * part(t, 7, X.DUREE), 100, 8); var h = marche(3.9, 7, t); A.set(A.x + (C.x - A.x) * f * f, A.y + (C.y - A.y) * h, A.z + (C.z - A.z) * f);
    var y = (cap + vire * .5) * (1 - f) + X.regard.x * .35, bas = -.20 + .02 * f - .12 * Math.sin(Math.PI * f); B.set(A.x + Math.cos(y), A.y + Math.tan(bas), A.z + Math.sin(y));
    cam.fov = Math.min(80, (64 + (46 - 64) * f) * recul); cam.position.copy(A); cam.lookAt(B); cam.rotateZ(-vire * .35 * (1 - f));
    velo.visible = t < 4.6; velo.position.set(x - Math.cos(cap) * .15, Z.y + 2.03, Z.z - Math.sin(cap) * .15); velo.rotation.set(0, -cap - Math.PI / 2, 0); velo.rotateZ(-vire * .3); velo.rotateY(-vire * .25); if (roue) roue.children.forEach(function (o) { o.rotation.z = o.isInstancedMesh ? -x * .9 : 0; });
  }

  Escale.decor({ neige: 400, herbe: 1, champs: 1, trait: '.12', chemin: chemin, viser: viser, bord: 3.9, face: -Math.PI / 2, brume: '.0008', part: function (a, b) { return a.distanceTo(b); }, objets: function () { return [chaussee, bords, guidon]; },
    terrains: function () { var g, G; return [function () { g = X.terrain(relief, -70, 730, -170, 170, 560, 260, true); }, function () { X.poserLeTerrain(g, X.cuire(g, 2048)); }, function () { G = X.terrain(loin, -1300, 1500, -900, 900, 200, 140); X.poserLeTerrain(G, X.cuire(G, 1024), true); }]; } });
})();

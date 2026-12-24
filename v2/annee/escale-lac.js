// LE LAC de l'escale : la nage, le kayak et le rameur (`S.coque` : l'avant du bateau devant soi). On file au ras de l'eau, un fanion planté par sortie ; puis on s'élève, et la ligne de
// lumière traverse tout le lac.
(function () {
  var X = Escale.X, V3 = THREE.Vector3, S = X.S, marche = X.marche, bruit = X.bruit, LONG = 640, EAU = 31, coque;
  function axe(x) { return 13 * Math.sin(x * .0125 + .5) * marche(-20, 120, x) + 3 * Math.sin(x * .034); }
  function relief(x, z) { var d = Math.abs(z) - 62 - 60 * (bruit(x * .013 + 4, z * .004 + 11) - .5) + 95 * marche(560, 730, x); return EAU - 5 + marche(-14, 26, d) * 9 + marche(8, 130, d) * (X.cretes(x * .009 + 13, z * .009 + 2, 6) * 74 + 6); }
  function loin(x, z) { return 14 + X.cretes(x * .0032 + 16, z * .0032 + 5, 5) * 92 * marche(120, 420, Math.max(Math.abs(z), -x - 60, x - 600)); }
  function chemin() { var L = []; for (var i = 0; i <= 2200; i++) { var x = LONG * i / 2200; L.push(new V3(x, EAU, axe(x))); } return L; }

  // l'eau : le ciel s'y reflète, des vaguelettes la froissent, et la ligne allumée y laisse sa lueur
  function eau() {
    var o = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700).rotateX(-Math.PI / 2).translate(330, EAU, 0), new THREE.ShaderMaterial({ uniforms: { tB: X.U.tB, T: X.U.T }, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 w;uniform float T;' + X.CIEL + X.GRAIN + 'float v2(vec2 p){return fb(p*vec2(2.2,5.)+vec2(T*1.6,T*.9))+.22*fb(p*vec2(7.,13.)-vec2(T*3.,T*2.));}void main(){vec3 v=w-cameraPosition;float D=length(v);v/=D;vec2 e=vec2(.12,0.);float a=v2(w.xz),k=1.15/(1.+D*.012);vec3 N=normalize(vec3((a-v2(w.xz+e))*k,1.,(a-v2(w.xz+e.yx))*k));vec3 r=reflect(v,N);r.y=abs(r.y);float f=.04+.96*pow(1.-clamp(dot(-v,N),0.,1.),5.);' +
        'vec3 c=mix(vec3(.012,.035,.055)*(.6+a*.6),ciel(r),min(f*1.25,.92));c+=vec3(2.6,1.2,.5)*pow(max(dot(r,normalize(vec3(-.90,.16,-.32))),0.),90.);c=mix(c,ciel(vec3(v.x,.05,v.z))*.62,1.-exp(-D*.0008));gl_FragColor=vec4(c,1.);}' }));
    o.frustumCulled = false; X.K.scene.add(o);
  }
  // les rives : des sapins
  function rives() {
    var L = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (var i = 0; i < 2600 && L.length < 620; i++) { var x = -60 + X.h() * 780, z = (X.h() < .5 ? -1 : 1) * (40 + X.h() * 110), y = relief(x, z); if (y > EAU + .8 && y < EAU + 30) L.push([x, y, z, 5 + X.h() * 7]); }
    var g = new THREE.ConeGeometry(1, 1, 9, 5).translate(0, .5, 0), p = g.attributes.position; for (i = 0; i < p.count; i++) { var k = .75 + .6 * bruit(p.getX(i) * 5 + 30, p.getZ(i) * 5 + p.getY(i) * 9 + 30); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
    var o = new THREE.InstancedMesh(g, X.matiere(0x24361f), L.length); L.forEach(function (l, i) { m.compose(new V3(l[0], l[1] - .4, l[2]), q, new V3(l[3] * .24, l[3], l[3] * .24)); o.setMatrixAt(i, m); }); o.frustumCulled = false; X.K.scene.add(o);
  }
  function bateau() {
    if (!S.coque) return; var g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var z = p.getZ(i), y = p.getY(i); p.setXYZ(i, p.getX(i) * .34, y * (y > 0 ? .2 : .26) + .16 * z * z, z * 2.7); } g.computeVertexNormals();
    coque = new THREE.Group(); var b = new THREE.Mesh(g, X.matiere(0xd8480c, .5)), l = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.9, 6).rotateX(Math.PI / 2 - .06), X.matiere(0x15161a, .4)); l.position.set(0, .30, -1.2); coque.add(b, l); X.K.scene.add(coque);
  }
  function voguer(t, o) { if (!coque) return; coque.visible = t < 4.9; coque.position.set(o.x + Math.cos(o.cap) * .6, o.y + .1 + .03 * Math.sin(t * 5), o.z + Math.sin(o.cap) * .6); coque.rotation.set(0, -o.cap - Math.PI / 2, 0); coque.rotateZ(.05 * Math.sin(t * 5) - o.vire * .3); }

  Escale.decor({ neige: 400, herbe: 1, trait: '.12', chemin: chemin, viser: X.filer({ axe: axe, haut: S.coque ? 1.9 : 1.1, secousse: .09, rythme: 5, suivre: voguer }), bord: 3.4, face: -Math.PI / 2, brume: '.0008', part: function (a, b) { return a.distanceTo(b); }, objets: function () { return [eau, rives, bateau]; },
    terrains: function () { var g, G; return [function () { g = X.terrain(relief, -70, 730, -170, 170, 480, 240, true); }, function () { X.poserLeTerrain(g, X.cuire(g, 2048)); }, function () { G = X.terrain(loin, -1300, 1500, -900, 900, 200, 140); X.poserLeTerrain(G, X.cuire(G, 1024), true); }]; } });
})();

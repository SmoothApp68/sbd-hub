// LA FUSÉE ARIANE 5 EN DISQUES : un plan d'assemblage, à l'échelle 1 = un mètre, le sol à y = 0. Le corps, la coiffe, les deux propulseurs, les tuyères, tout en écailles ; les flammes sont dessinées à part.
ASSEMBLAGES.ariane = (function () {
  var R = .30, COTE = 4.35;
  function tube(x, r, bas, haut, pointe) { return function (u, a) { var y = bas + u * (haut - bas), q = Math.max(0, (y - haut + pointe) / pointe), k = r * Math.sqrt(Math.max(.02, 1 - Math.pow(q, 2.1))); return [x + k * Math.cos(6.28318 * a), y, -k * Math.sin(6.28318 * a)]; }; }
  function plan(s) {
    var o = [], i; function mettre(x, r, b, h, p, genre) { o = o.concat(Formes.ecailles(tube(x, r, b, h, p), Math.max(2, Math.round((h - b) / s)), Math.max(5, Math.round(6.283 * r / s)), genre, 1.16, .26)); }
    mettre(0, 2.7, 3, 34, .01, function (u) { return u > .93 ? 'or' : u < .05 ? 'noir' : 'blanc'; }); mettre(0, 2.7, 34, 53, 8, function (u) { return u < .06 ? 'noir' : 'coiffe'; });
    [-1, 1].forEach(function (c) { mettre(c * COTE, 1.55, 1.5, 32, 4, function (u) { return u > .78 && u < .86 ? 'or' : u < .06 ? 'noir' : 'blanc'; }); for (i = 0; i < 4; i++) o.push([c * COTE, 1.3 - i * .36, 0, .95 + i * .16, 0, 1, 0, 'noir', 0]); });
    for (i = 0; i < 4; i++) o.push([0, 2.6 - i * .36, 0, .9 + i * .18, 0, 1, 0, 'noir', 0]); return o;
  }
  // une fusée commencée montre sa coiffe au-dessus des nuages : les disques se rangent de haut en bas
  function construire(D) {
    var a = .8, b = 8, i, m; for (i = 0; i < 40; i++) { m = (a + b) / 2; if (plan(m).length > D) a = m; else b = m; }
    var o = plan(b), n = D - o.length; for (i = 0; i < n; i++) o.push([0, 4 + 28 * i / n, 0, 2, 0, 1, 0, 'noir', 0]);   // ce qui reste : dans le corps, qui est creux
    return o.sort(function (x, y) { return y[1] - x[1]; });
  }
  // les six premières remplissent l'image ; les suivantes se glissent dans les vides, vues d'un peu plus loin
  var PLACES = [[-3.4, -6.6, 3], [5.6, -5, -4], [-8.8, -2, -13], [1.4, .6, -19], [12.4, 1.6, -24], [-7, 5.2, -38], [11.8, -.2, -52], [18.8, -7, -28], [-16.4, -11, -37], [-2.4, 1.5, -68], [26, 3, -81]], RECUL = FAITS.objet.n > 6 ? 8 : 0;
  function ranger(n) { var o = []; for (var i = 0; i < n; i++) { var p = PLACES[i % 11], k = Math.floor(i / 11); o.push([p[0] + 5 * k, p[1] + 4 * k, p[2] - 60 * k]); } return o; }
  function peindre(p, u) { var F = Formes, G = p[7]; return G === 'or' ? [F.OR, .04] : G === 'noir' ? [[.06, .065, .08], 0] : G === 'coiffe' ? [F.mel([.58, .58, .60], [.68, .68, .68], u), 0] : [F.mel([.48, .48, .51], [.60, .60, .61], u), 0]; }
  function bouger(P, n, t, E, serre) { var s = n * 1.7; E.set(.006 * Math.sin(t * .9 + s), 0, .008 * Math.sin(t * .7 + s)); return [P[0] + .02 * Math.sin(t * 5 + s), P[1] + (.5 + .05 * (n % 3)) * (t - 13.5), P[2] * serre]; }
  // les flammes : trois par fusée entière, un seul appel de dessin
  var feu = null, places = null, entieres = 0;
  function decor(K, V) {
    places = V.P; entieres = Math.floor(Formes.N / V.D); var g = new THREE.CylinderGeometry(.42, .10, 1, 20, 1, true); g.translate(0, -.5, 0);
    feu = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, f: { value: 0 } },
      vertexShader: 'varying float y,b;varying vec3 n,o;void main(){y=-position.y;vec4 c=instanceMatrix*vec4(position,1.);b=c.x*7.;vec4 m=viewMatrix*c;n=normalize(mat3(viewMatrix)*normal);o=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float t,f;varying float y,b;varying vec3 n,o;void main(){float k=pow(abs(dot(normalize(n),normalize(o))),1.4),s=.9+.1*sin(y*26.-t*38.+b);vec3 c=mix(vec3(1.6,1.25,.85),vec3(1.4,.36,.05),smoothstep(.05,.8,y));gl_FragColor=vec4(c*s*f*k*pow(1.-y,1.2),1.);}' }), 3 * entieres);
    feu.frustumCulled = false; feu.renderOrder = 4; feu.visible = false; K.scene.add(feu);
  }
  var E = new THREE.Euler(), M = new THREE.Matrix4();
  function animer(t, K) {
    var f = K.doux(K.part(t, 11.1, 11.9)) * (1 - K.doux(K.part(t, 14.1, 14.7))); feu.visible = f > .003; if (!feu.visible) return; feu.material.uniforms.t.value = t; feu.material.uniforms.f.value = f;
    for (var n = 0; n < entieres; n++) { var p = bouger(places[n], n, t, E, 1); [-1, 0, 1].forEach(function (c, i) { M.makeScale(c ? 1 : .8, (c ? 6.5 : 3.4) * (.4 + .6 * f) * (1 + .04 * Math.sin(t * 31 + n + 2 * i)), c ? 1 : .8); M.setPosition(p[0] + c * COTE * R, p[1] + (c ? .1 : .5), p[2]); feu.setMatrixAt(3 * n + i, M); }); }
    feu.instanceMatrix.needsUpdate = true;
  }
  return { echelle: R, construire: construire, ranger: ranger, peindre: peindre, bouger: bouger, decor: decor, animer: animer,
    ordre: function (n, k, p) { return n * 12 + p[1]; },   // chaque fusée monte de ses tuyères à sa coiffe
    // au pied de celle qui n'est que commencée : un nuage, elle en sort
    brume: { n: 40, large: 60, haut: -8.5, epais: 4, taille: 9, vitesse: -.03, force: .8 },
    creux: [0, -.1, -.1],
    prises: [[9.7, 3, .5, 15, 0, 1.6, -1, 56], [10.9, -6.6, -6, 19, -1, 4.6, -4, 54], [11.8, -6.4, -3, 25 + RECUL, -.6, 5.4, -6, 52], [13.2, -4.4, 6.6, 33 + RECUL, 0, 6, -8, 50], [14.1, -4, 9.6, 36 + RECUL, 0, 6, -8, 50]] };
})();

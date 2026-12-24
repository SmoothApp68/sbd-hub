// LA FIGURE : une silhouette noire à contre-jour. Ni visage, ni peau : un contour, et le soleil sur l'arête. Elle se tient au bout d'un barreau qui dépasse de l'échelle.
var Figure = (function () {
  var FIGURES = { front_lever: { de: 180, a: 57, dessus: false, cap: Math.PI, vue: 0 }, planche: { de: 180, a: 57, dessus: true, cap: 0, vue: 1.0 }, equilibre: { de: 57, a: 180, dessus: true, cap: 0, vue: 1.5 } };
  var E = .145, G, D, un, porte, corps, statue, rad = Math.PI / 180, X = 1.55;   // E : la statue à sa taille d'homme ; X : la place des mains, loin du montant
  function lire(s, T) { var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return new T(o.buffer); }
  function deux(a, n, k, T, signe) { var c = a.length / n, o = new T(2 * c * k); for (var i = 0; i < c; i++) for (var j = 0; j < n; j++) { o[i * k + j] = a[i * n + j]; o[(c + i) * k + j] = signe && j === 0 ? -a[i * n + j] : a[i * n + j]; } return o; }
  // quatre poses de la même peau, une moitié cuite, l'autre en miroir
  function peau() {
    var g = new THREE.BufferGeometry(), I = lire(D.I, Uint16Array), J = new Uint16Array(I.length * 2), i, k;
    for (i = 0; i < I.length; i += 3) { J[i] = I[i]; J[i + 1] = I[i + 1]; J[i + 2] = I[i + 2]; k = I.length + i; J[k] = I[i] + D.n; J[k + 1] = I[i + 2] + D.n; J[k + 2] = I[i + 1] + D.n; }
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(deux(lire(D.P[0], Int16Array), 3, 3, Int16Array, true), function (v) { return v / D.e; }), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(deux(lire(D.N[0], Int8Array), 3, 4, Int8Array, true), 4, true));
    for (k = 1; k < 4; k++) { g.setAttribute('aP' + k, new THREE.BufferAttribute(deux(lire(D.P[k], Int16Array), 3, 4, Int16Array, true), 4)); g.setAttribute('aN' + k, new THREE.BufferAttribute(deux(lire(D.N[k], Int8Array), 3, 4, Int8Array, true), 4, true)); }
    g.setIndex(new THREE.BufferAttribute(J, 1)); return g;
  }
  function poids(phi) { var c = D.cles; return c.map(function (a, i) { var p = 1; c.forEach(function (b, j) { if (j !== i) p *= (phi - b) / (a - b); }); return p; }); }
  function melange(w, k) { var s = 0; for (var i = 0; i < 4; i++) s += w[i] * D.barre[i][k]; return s; }
  function creer(S, places, dem) {
    G = FIGURES[FAITS.figure.cle] || FIGURES.front_lever; D = window.FIGURES[FAITS.sexe] || window.FIGURES.homme; un = { uL4: { value: new THREE.Vector4(0, 0, 0, 1) }, uVu: { value: 1 } };
    var L = []; places.forEach(function (y) { L.push([dem, y, 0, X + .62, y, 0, D.r * E, 0], [dem, y + (G.dessus ? -.95 : .95), 0, X + .5, y + (G.dessus ? -.02 : .02), 0, .016, 0]); }); Decor.tubes(S, L, 14);
    porte = new THREE.Group(); corps = new THREE.Group(); porte.add(corps); S.add(porte); porte.rotation.y = G.cap;
    statue = Decor.ajouter(corps, peau(), Decor.mat({ u: un, m: { side: THREE.DoubleSide },
      v: 'attribute vec4 aP1,aP2,aP3,aN1,aN2,aN3;uniform vec4 uL4;varying vec3 vP,vN;void main(){vec3 t=position*uL4.x+(aP1.xyz*uL4.y+aP2.xyz*uL4.z+aP3.xyz*uL4.w)*' + (1 / 2000).toFixed(6) + ';vec3 n=normalize(normal*uL4.x+aN1.xyz*uL4.y+aN2.xyz*uL4.z+aN3.xyz*uL4.w);vec4 q=modelMatrix*vec4(t,1.);vP=q.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*q;}',
      f: 'varying vec3 vP,vN;void main(){vec3 N=normalize(vN),v=normalize(vP-cameraPosition);if(!gl_FrontFacing)N=-N;float so=max(dot(v,uS),0.),ar=pow(1.-min(abs(dot(N,v)),1.),3.2);vec3 c=(uM*.35+uZ*.25)*(.035+.05*max(N.y,0.))+uL*(ar*(.05+.62*pow(so,10.))*(.25+.75*max(dot(N,uS)+.75,0.)))+uH*ar*.10;gl_FragColor=vec4(voiler(c,vP),1.);}' }), 3);
    statue.scale.setScalar(E);
  }
  // suspendu, il se balance à peine ; les bras tirent, le corps tourne autour de la barre, son poids toujours à l'aplomb des mains ; à l'heure « pose » tout se bloque, puis tremble un peu plus à chaque seconde
  function animer(t, y, alt, monte, pose, fin, vu) {
    porte.visible = vu; if (!vu) return 0; var K = Ascension.K, a = K.part(t, monte, pose), f = a * a * (1.7 - .7 * a), d = t - pose, v = d > 0 ? Math.exp(-7.5 * d) * Math.sin(d * 36) : 0, w = poids(G.de + (G.a - G.de) * f), h = G.de < G.a ? 1 - f : f;
    var eff = d > 0 ? .10 + .30 * K.part(t, pose, fin) : 0, plat = melange(w, 2) + (D.plat - D.barre[0][2]) * h + (G.dessus ? 180 : 0) + 5 * Math.sin(Math.PI * a) * (1 - a) + 2.4 * Math.sin((t - monte + 1) * 2.6) * (1 - f) * (G.dessus ? .3 : 1);
    porte.position.set(X, y - alt - .006 * f - .008 * v, 0); un.uL4.value.fromArray(w); corps.rotation.x = (plat + 1.4 * v + eff * (Math.sin(t * 31) * .6 + Math.sin(t * 47 + 1) * .4)) * rad; statue.position.set(0, -melange(w, 0) * E, -melange(w, 1) * E); return a;
  }
  return { vue: function () { return (FIGURES[FAITS.figure.cle] || FIGURES.front_lever).vue; }, creer: creer, animer: animer, X: X };
})();

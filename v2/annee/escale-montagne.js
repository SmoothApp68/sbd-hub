// LA MONTAGNE de l'escale : la randonnée, la marche. Le sentier monte en lacets jusqu'au sommet, un fanion par sortie à la hauteur où elle a mené.
(function () {
  var X = Escale.X, V3 = THREE.Vector3, part = X.part, doux = X.doux, marche = X.marche, bruit = X.bruit, cretes = X.cretes, S = X.S, TOP = 75, PIC = null, P;
  // le sommet près de (0, 0) ; une arête descend vers nous (z +) en serpentant
  function arete(z) { return 8 * Math.sin(z * .062 + .35) * marche(2, 30, z); }
  function relief(x, z) {
    var wx = x + 10 * (bruit(x * .05, z * .05) - .5), wz = z + 10 * (bruit(x * .05 + 40, z * .05 + 9) - .5), r = Math.hypot(wx, wz * .86), a = (x - arete(z)) / 11, cr = Math.exp(-a * a) * (1 - marche(78, 125, z)), e = (x * .8 + z * .6) / 9, f = (x * .75 - z * .65) / 9;
    var y = TOP * Math.pow(Math.max(0, 1 - r / 112), 1.75); if (z > 4) y += cr * (TOP * .62 * Math.pow(Math.max(0, 1 - z / 118), 1.15) - y) * .62 * marche(4, 20, z);
    y += (Math.exp(-e * e) * marche(0, 12, -x) * 9 + Math.exp(-f * f) * marche(0, 12, x) * 7) * marche(4, 30, r) * (1 - marche(50, 90, r));
    var n = cretes(x * .021 + 3, z * .021 + 7, 8) - .42; y += n * 22 * marche(5, 46, r) * (1 - .8 * marche(128, 160, z)) + n * 3 * marche(1, 9, r); if (PIC) y += (TOP - PIC[1]) * Math.exp(-Math.hypot(x - PIC[0], z - PIC[2]) / 18); return y;
  }
  function trouverLePic() { var p = [0, -1, 0]; for (var x = -14; x < 14; x += .4) for (var z = -14; z < 14; z += .4) { var y = relief(x, z); if (y > p[1]) p = [x, y, z]; } PIC = p; }
  // la neige commence où elle commence vraiment : vers 2 800 m, à l'échelle de la montée de la personne ; sans montée connue, à mi-hauteur
  var NEIGE = S.mesure === 'denivele' ? Math.max(24, Math.min(200, 2800 / S.total * TOP)) : 44;
  function chemin() {
    var n = 2600, L = []; for (var i = 0; i <= n; i++) { var u = i / n, z = PIC[2] + (138 - PIC[2]) * (1 - u), am = (1.2 + 8.5 * marche(6, 60, z)) * (1 - marche(100, 138, z) * .55), x = arete(z) + PIC[0] * (1 - marche(0, 22, z - PIC[2])) + am * Math.sin(u * 46 - .6) * (1 - marche(.95, .995, u)); L.push(new V3(x, relief(x, z) + .22, z)); } return L;
  }
  // le panneau du départ, tout près de nous
  function panneau(X) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 256; var x = c.getContext('2d'); x.fillStyle = '#e8a900'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#17130c'; x.textBaseline = 'middle'; x.font = '800 118px "Barlow Condensed"'; x.fillText('LE SOMMET', 52, 92); x.font = '800 84px "Barlow Condensed"'; x.fillText(X.S.panneau, 52, 192); var t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
    var s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.7, 0); s.lineTo(5.35, .64); s.lineTo(4.7, 1.28); s.lineTo(0, 1.28); s.closePath(); var E = new THREE.ShapeGeometry(s), u = E.attributes.uv, p = E.attributes.position; for (var i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 5.35, p.getY(i) / 1.28);
    var G = new THREE.Group(), l = new THREE.Mesh(E, new THREE.MeshBasicMaterial({ map: t })), b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .19, 12, 14), new THREE.MeshBasicMaterial({ color: 0x1d130c })), r = b.clone(); r.material = new THREE.MeshBasicMaterial({ color: 0x7a4a26 }); r.scale.set(.25, 1, .9); r.position.x = -.13; b.position.y = r.position.y = .3; l.position.set(-.35, 5.05, .22); G.add(b, r, l); G.position.set(2, 0, 144); G.position.y = relief(2, 144) + 1.5; G.rotation.y = .12; G.scale.setScalar(.8); X.K.scene.add(G); P = G.position;
  }

  // ── la caméra ── au ras du panneau, puis elle suit la lumière en montant, et recule pour tout voir
  var A = new V3(), B = new V3(), C = new V3(), Z = new V3();
  function viser(t, p, X) {
    var cam = X.K.cam, k = marche(.9, 3.2, t), f = marche(4.6, 7.9, t), recul = Math.max(1, .5 / cam.aspect); X.lieu(X.avancee(t - .15), Z);
    A.set(P.x + 2.6, P.y + 5.4, P.z + 14 - 1.2 * t); B.set(Z.x * .5 + 10 - 14 * part(t, 2, 6.4), Z.y + 13, Z.z + 30 + 22 * part(t, 2.4, 4)); A.lerp(B, k); C.set(12 - 2.5 * part(t, 6, X.DUREE), 27, 172 + 3 * part(t, 6, X.DUREE)); A.lerp(C, f);
    B.set(P.x + 1.7, P.y + 6.2, 100); C.copy(Z); C.y += 5; B.lerp(C, k); C.set(1, 59, 0); B.lerp(C, f); var d = A.clone().sub(B), a = Math.atan2(d.x, d.z) + X.regard.x * .5, r = Math.hypot(d.x, d.z) * recul; A.set(B.x + Math.sin(a) * r, B.y + d.y * recul, B.z + Math.cos(a) * r); A.y = Math.max(A.y, relief(A.x, A.z) + 3.2);
    cam.position.copy(A); cam.lookAt(B);
  }

  Escale.decor({ neige: NEIGE, trait: '.45', chemin: chemin, viser: viser, part: function (a, b) { return Math.max(0, b.y - a.y) + .004; }, objets: function () { return [function () { panneau(X); }]; },
    terrains: function () { var g; return [trouverLePic, function () { g = X.terrain(relief, -105, 105, -60, 215, 380, 480, true); }, function () { X.poserLeTerrain(g, X.cuire(g, 2048)); },
      // derrière, d'autres crêtes
      function () { var G = X.terrain(function (x, z) { return 10 + (cretes(x * .013 + 50, z * .013 + 20, 6) - .3) * 70 * marche(95, 190, -z); }, -330, 330, -330, -95, 200, 70); X.poserLeTerrain(G, X.cuire(G, 1024), true); }]; } });
})();

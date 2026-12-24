// LE POIDS DE L'ANNÉE : dans une salle de machines, chaque pile donne ses plaques, chaque râtelier ses haltères. Tout se range sur une seule machine, puis elle se soulève.
// Le film de toute année qui n'a pas les scènes du film des charges (`/js/annee-film.js`, `masse`) : ni barre, ni grosse année obligatoires. Tout ce qui se lit et se compte vient de FAITS.
// Une seule prise, une seule fonction du temps : dessiner(t) rend l'image de l'instant t, en direct comme à l'export. Unités : des mètres.
var Film = (function () {
  var PI = Math.PI, V3 = THREE.Vector3, M4 = THREE.Matrix4, K = {}, regard = { x: 0, y: 0 }, R, scene, cam, W = 2, H = 2, DUREE, U = { uT: { value: 0 }, uLeve: { value: 0 } };
  var borne = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, part = function (t, a, b) { return borne((t - a) / (b - a)); }, doux = function (x) { return x * x * (3 - 2 * x); }, sortie = function (x) { return 1 - Math.pow(1 - x, 3); }, lerp = function (a, b, x) { return a + (b - a) * x; };
  var graine = 7, h = function () { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  function fr(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f'); }
  // les heures : le premier geste, l'arrivée des pièces, la grande levée
  var T1 = 3.1, T2 = 8.7, L1 = 9.6, L2 = 11, P1 = 11.9, P2 = 12.35, HAUTEUR = 1.15, CHOCS = [[1.25, .3], [P2, .9]];
  // la suite : un tiroir par muscle, puis les scènes que l'année a (l'exercice qui a avancé, le cardio, les médailles), puis la dernière levée. Une scène absente ne laisse aucun trou.
  var MU = FAITS.muscles, NM = MU.length, A = FAITS.avance, CARDIO = FAITS.cardio, REPERES = CARDIO ? Math.max(1, Math.round(CARDIO.minutes / CARDIO.pas)) : 0, MED = FAITS.medailles, S1 = 15.1, DS = NM > 5 ? .97 : 1.25, S2 = S1 + NM * DS + .5, ici = S2 + .34, JAMAIS = 1e4;
  var CHAPITRES = [{ cle: 'tonnes', nom: 'Tout ton poids', de: 0, a: 13.3, photo: 12.9 }, { cle: 'muscle', nom: 'Tes muscles', de: 13.3, a: ici, photo: S1 + (NM - 1) * DS + .5 }];
  function scene(oui, cle, nom, duree, photo) { if (!oui) return JAMAIS; var de = ici; ici += duree; CHAPITRES.push({ cle: cle, nom: nom, de: de, a: ici, photo: de + photo }); return de; }
  var TA = scene(A, 'avance', 'Ce qui a le plus avancé', 6.4, 4.6), TC = scene(CARDIO && !FAITS.escale, 'cardio', 'Ton cardio', 5.2, 4.3), TE = scene(FAITS.escale, 'escale', '', 1.6, 1), TM = scene(MED, 'medailles', 'Tes médailles', 5.2, 4.4), TH = scene(FAITS.montee, 'montee', 'Tes tractions', 2.2, 2), TF = ici;
  DUREE = TF + 12.3; CHAPITRES.push({ cle: 'plaque', nom: 'Ton année', de: TF, a: DUREE, photo: TF + 7.1 });
  var G1 = TA + 2.1, G2 = TA + 3, C1 = TC + .9, C2 = TC + 3.9, O1 = TM + 1.1, O2 = TM + 3.9, E1 = TF - .1, F1 = TF + 3.1, F2 = TF + 5.3, F3 = F2 + 3.5;
  MU.forEach(function (m, k) { CHOCS.push([S1 + k * DS + .12, .16]); }); if (A) CHOCS.push([G2, .2]); CHOCS.push([F2, .25]);
  // toutes les pièces pèsent pareil : autant d'haltères que de poids soulevé aux haltères, le reste en plaques. Une petite année a une pile moins profonde, jamais plate.
  var ZT = -8, NHA = FAITS.halteres, NPL = FAITS.pieces - NHA, EP = .034, SOCLE = .42;
  var COL = 4, PROF = borneProf(NPL / 4 * EP / 2.2), RANGS = Math.ceil(PROF * 2 / 3), HP = Math.ceil(NPL / COL / PROF) * EP, TOP = Math.max(5, Math.max(HP, Math.ceil(NHA / 18 / RANGS) * .1005) + SOCLE + HAUTEUR + 1.1);
  function borneProf(x) { return Math.max(1, Math.min(6, Math.floor(x))); }

  // ── LES MATIÈRES ──
  var M = {};
  function toile(w, hh, f, couleur) { var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = hh; f(g, w, hh); var t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (couleur !== false) t.colorSpace = THREE.SRGBColorSpace; return t; }
  function matieres() {
    var S = function (o) { return new THREE.MeshStandardMaterial(o); };
    M.noir = S({ color: 0x17191d, metalness: .55, roughness: .42 }); M.chrome = S({ color: 0xd9dde2, metalness: 1, roughness: .16 }); M.cuir = S({ color: 0x7e1f1b, metalness: 0, roughness: .5 }); M.or = S({ color: 0xffa51f, metalness: .1, roughness: .4, emissive: 0x5a2b00 });
    M.fonte = S({ color: 0x3a3e45, metalness: .75, roughness: .38 }); M.gomme = S({ color: 0x1b1c1f, metalness: .1, roughness: .55 }); M.cable = S({ color: 0x0c0d0f, metalness: .4, roughness: .4 }); M.mur = S({ color: 0x23262c, metalness: .1, roughness: .85 });
  }
  function boite(w, hh, d, r) { r = Math.min(r === undefined ? .006 : r, w / 3, hh / 3, d / 3); var s = new THREE.Shape(), a = w / 2 - r, b = hh / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); var g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + r); return g; }
  function cyl(r, l, n, ax) { var g = new THREE.CylinderGeometry(r, r, l, n || 14); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g; }
  // un lot : toutes les pièces fixes d'une même matière en un seul dessin
  var LOTS = {};
  function mettre(m, g, mat) { g = g.index ? g.toNonIndexed() : g.clone(); if (mat) g.applyMatrix4(mat); (LOTS[m] = LOTS[m] || []).push(g); }
  function fondre(L) { var n = 0; L.forEach(function (g) { n += g.attributes.position.count; }); var p = new Float32Array(3 * n), q = new Float32Array(3 * n), k = 0; L.forEach(function (g) { p.set(g.attributes.position.array, k); q.set(g.attributes.normal.array, k); k += 3 * g.attributes.position.count; }); var o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(q, 3)); return o; }
  function P(x, y, z, ry, s) { return new M4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new V3(s || 1, s || 1, s || 1)); }
  function X(B, x, y, z) { return new M4().multiplyMatrices(B, new M4().makeTranslation(x, y, z)); }
  function poulie(B, x, y, z, r, ep) { var g = new THREE.LatheGeometry([[.2, -.5], [1, -.5], [1, -.38], [.84, 0], [1, .38], [1, .5], [.2, .5]].map(function (q) { return new THREE.Vector2(q[0] * r, q[1] * ep); }), 28); g.rotateZ(PI / 2); mettre('fonte', g, X(B, x, y, z)); mettre('or', cyl(r * .24, ep * 1.25, 16, 'x'), X(B, x, y, z)); }
  // la barre de tirage : coudée, avec ses poignées
  function barre(l) { var c = new THREE.CatmullRomCurve3([[-l, -.13], [-l * .72, -.01], [-l * .5, 0], [l * .5, 0], [l * .72, -.01], [l, -.13]].map(function (q) { return new V3(q[0], q[1], 0); })); return new THREE.TubeGeometry(c, 40, .014, 10); }

  // ── LES MACHINES ──   chacune a sa pile, sa goupille, ses poulies, et son geste
  var MACH = [], PILE = A && A.genre === 'pile' ? A : null, PAS = PILE ? PILE.pas : 5, NP = Math.max(18, PILE ? PILE.pile.kg.length : 0), BAS = .17, KG = PILE ? PILE.pile.kg : [], CRA = PILE ? PILE.pile.i0 : 7, CRB = PILE ? PILE.pile.i1 : 7;
  function machine(x, z, ry, genre, cran, heros) {
    var B = P(x, 0, z, ry), b = function (m, g, a, c, d) { mettre(m, g, X(B, a, c, d)); };
    [-.29, .29].forEach(function (e) { b('noir', boite(.075, 2.3, .10), e, 1.15, 0); b('noir', boite(.09, .07, .62), e, .035, .06); b('chrome', cyl(.011, 2.06, 12), e * .52, 1.2, 0); });
    b('noir', boite(.72, .09, .12), 0, 2.29, 0); b('noir', boite(.6, .06, .2), 0, .1, 0); b('noir', boite(.07, .09, .98), 0, 2.36, .42); poulie(B, 0, 2.23, .03, .062, .034); poulie(B, 0, 2.23, .86, .062, .034);
    if (genre !== 1) { b('noir', boite(.07, .07, 1.15), 0, .05, .62); b('noir', boite(.07, .42, .07), 0, .25, .95); b('cuir', boite(.34, .085, .42, .03), 0, .49, .98); }
    if (genre === 0) { b('noir', boite(.05, .5, .05), 0, .5, .62); b('cuir', cyl(.06, .46, 18, 'x'), 0, .76, .66); }
    if (genre === 2) { var d = boite(.32, .62, .08, .03); d.rotateX(-.22); b('cuir', d, 0, .86, 1.24); }
    MACH.push({ B: B, x: x, z: z, ry: ry, cran: cran, ph: heros ? 0 : h(), v: .9 + .5 * h(), heros: heros, genre: genre });
  }
  function plaqueTrouee() { var w = .21, a = EP / 2 - .002, s = new THREE.Shape(), t = new THREE.Path(); s.moveTo(-w, -a); s.lineTo(w, -a); s.lineTo(w, a); s.lineTo(-w, a); s.closePath(); t.absarc(0, 0, .0095, 0, 2 * PI, true); s.holes.push(t); var g = new THREE.ExtrudeGeometry(s, { depth: .15, bevelThickness: .002, bevelSize: .002, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -.075); return g; }
  var pil, eti, gou, bar, poi, cab, m0 = new M4(), m1 = new M4(), v0 = new V3(), q0 = new THREE.Quaternion(), v1 = new V3(1, 1, 1);
  function leve(m, t) { // de combien la pile de cette machine est levée
    if (m.heros && PILE && t > S2 && t < TA + 6.9) return t < G2 + .3 ? 0 : .5 * (part(t, TA + 5.9, TA + 6.7) ? 0 : Math.pow(Math.sin(PI * borne((t - G2 - .3) / 2.9 % 1.0001)), 2) * (t < G2 + 3.2 ? 1 : 0));
    if (t > F1 - .4) return .55 * doux(part(t, F1, F2)) + .03 * Math.sin(3 * t + m.ph * 6) * part(t, F2, F2 + 1);
    if (m.heros && t < 2.7) return .62 * (t < 1.35 ? doux(part(t, .12, .75)) * (1 - Math.pow(part(t, .85, 1.25), 2)) : doux(part(t, 1.5, 2.3)));
    var a = Math.max(1 - part(t, T2 - 1.2, T2 - .3), m.heros ? 0 : part(t, S2 - .1, S2 + .9) * (1 - part(t, F1 - 1.4, F1 - .5))), x = ((t - (m.heros ? 1.95 : 0)) * m.v + m.ph) % 1; if (m.heros) return lerp(.62 * (x < .5 ? doux(1 - 2 * x) : doux(2 * x - 1)), 0, 1 - a); return .52 * a * (x < .45 ? doux(x / .45) : 1 - Math.pow((x - .45) / .55, 2) * 1); }
  function machinesMobiles() {
    var n = MACH.length; pil = new THREE.InstancedMesh(plaqueTrouee(), M.fonte, n * (NP + 1)); gou = new THREE.InstancedMesh(fondre([cyl(.0085, .1, 10, 'z').toNonIndexed(), cyl(.024, .05, 18, 'z').translate(0, 0, .065).toNonIndexed()]), M.or, n); bar = new THREE.InstancedMesh(fondre([barre(.52).toNonIndexed(), cyl(.007, .16, 8).translate(0, .08, 0).toNonIndexed()]), M.chrome, n); poi = new THREE.InstancedMesh(fondre([cyl(.021, .15, 14, 'x').translate(-.455, -.075, 0).toNonIndexed(), cyl(.021, .15, 14, 'x').translate(.455, -.075, 0).toNonIndexed()]), M.gomme, n); cab = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0055, .0055, 1, 6), M.cable, n * 3);
    // les nombres peints sur les plaques
    var atlas = toile(1024, 1024, function (g) { g.clearRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.font = '800 96px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (var i = 0; i < NP; i++) g.fillText(THModele.nombreTexte(KG.length ? i < KG.length ? KG[i] : KG[KG.length - 1] + PAS * (i + 1 - KG.length) : PAS * (i + 1)), 128 + 256 * (i % 4), 73 + 146 * Math.floor(i / 4)); });
    var pg = new THREE.PlaneGeometry(.044, .0275), io = new Float32Array(n * NP * 2); for (var j = 0; j < n; j++) for (var i = 0; i < NP; i++) { io[2 * (j * NP + i)] = (i % 4) * .25; io[2 * (j * NP + i) + 1] = 1 - (Math.floor(i / 4) * 146 + 146) / 1024; } pg.setAttribute('iO', new THREE.InstancedBufferAttribute(io, 2));
    var me = new THREE.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false, color: 0xc9ccd2 }); me.onBeforeCompile = function (s) { s.vertexShader = 'attribute vec2 iO;\n' + s.vertexShader.replace('#include <uv_vertex>', 'vMapUv=iO+uv*vec2(.25,146./1024.);'); }; eti = new THREE.InstancedMesh(pg, me, n * NP);
    [pil, eti, gou, bar, poi, cab].forEach(function (m) { m.frustumCulled = false; m.castShadow = m !== eti; m.receiveShadow = m !== eti; scene.add(m); });
  }
  function poserA(I, i, B, x, y, z, sy) { m0.makeScale(1, sy || 1, 1); m0.setPosition(x, y, z); I.setMatrixAt(i, m1.multiplyMatrices(B, m0)); }
  function bouger(t) {
    var secousse = t > P2 ? .035 * Math.exp(-6 * (t - P2)) * Math.abs(Math.sin(38 * (t - P2))) : 0;
    MACH.forEach(function (m, j) { var l = leve(m, t) + secousse, n = NP, i, y, crv = m.cran, tire = 0;
      if (m.heros && PILE) { var gl = part(t, G1, G2), pas = (CRB - CRA) * gl, e_ = Math.floor(pas); crv = CRA + e_ + doux(part(pas - e_, .3, 1)); m.cran = t < G2 ? CRA : CRB; tire = .1 * Math.sin(PI * part(t, G1 - .25, G2 + .15)); } for (i = 0; i < n; i++) { y = BAS + (n - 1 - i) * EP + (i <= m.cran ? l : 0); poserA(pil, j * (n + 1) + i, m.B, 0, y, 0); poserA(eti, j * n + i, m.B, .125, y, .0785); }
      y = BAS + n * EP + .008 + l; poserA(pil, j * (n + 1) + n, m.B, 0, y, 0, 1.5); poserA(gou, j, m.B, 0, BAS + (n - 1 - crv) * EP + l, .06 + tire);
      var yb = (m.genre === 1 ? 1.75 : 1.86) - l * .9; poserA(bar, j, m.B, 0, yb, .925); poserA(poi, j, m.B, 0, yb, .925); poserA(cab, 3 * j, m.B, 0, (y + 2.23) / 2, .0, 2.23 - y); poserA(cab, 3 * j + 1, m.B, 0, (yb + .16 + 2.23) / 2, .925, 2.23 - yb - .16); m0.makeRotationX(PI / 2).scale(v0.set(1, .84, 1)).setPosition(0, 2.292, .445); cab.setMatrixAt(3 * j + 2, m1.multiplyMatrices(m.B, m0)); });
    [pil, eti, gou, bar, poi, cab].forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
  }

  // ── LES HALTÈRES ──   hexagonaux, comme dans toutes les salles
  function haltere() { var t = []; [-1, 1].forEach(function (e) { var g = new THREE.CylinderGeometry(.066, .066, .095, 6); g.rotateX(PI / 2); g.translate(0, 0, e * .105); t.push(g); }); t = t.map(function (g) { g = g.toNonIndexed(); g.computeVertexNormals(); return g; }); t.push(cyl(.016, .13, 8, 'z').toNonIndexed()); var g = fondre(t), n = g.attributes.position.count, c = new Float32Array(n * 3); for (var i = 0; i < n; i++) { var z = Math.abs(g.attributes.position.getZ(i)), poignee = Math.hypot(g.attributes.position.getX(i), g.attributes.position.getY(i)) < .02 && z < .066, bout = Math.abs(g.attributes.normal.getZ(i)) > .9; c.set(poignee ? [.75, .77, .8] : bout ? [.10, .104, .115] : [.045, .047, .052], 3 * i); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
  var RAT = [], matH;
  function ratelier(x, z, ry, long) { var B = P(x, 0, z, ry), n = Math.floor(long / .165); [-1, 1].forEach(function (e) { mettre('noir', boite(.07, 1.2, .5), X(B, e * (long / 2 + .06), .6, 0)); }); [.34, .7, 1.06].forEach(function (y, k) { [-.1, .1].forEach(function (d) { mettre('noir', boite(long + .1, .045, .06), X(B, 0, y, d - .08 * (k - 1))); }); for (var i = 0; i < n; i++) RAT.push(X(B, (i - (n - 1) / 2) * .165, y + .083, -.08 * (k - 1))); }); }
  var ratM; function rateliers(g) { var m = ratM = new THREE.InstancedMesh(g, matH, RAT.length); RAT.forEach(function (b, i) { m.setMatrixAt(i, b); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }

  // ── LA GRANDE MACHINE ──
  var chariot, grand, gCable, LARG = 1.15;
  function grandeMachine() {
    var B = P(0, 0, ZT); [-1, 1].forEach(function (e) { mettre('noir', boite(.34, TOP, .5, .02), X(B, e * 2.35, TOP / 2, 0)); mettre('noir', boite(.6, .22, 2.4, .02), X(B, e * 2.35, .11, .3)); [-2.02, -.66, .66, 2.02].forEach(function (x, k) { if (e > 0) mettre('chrome', cyl(.034, TOP - .3, 16), X(B, x, TOP / 2, 0)); }); });
    mettre('noir', boite(5.2, .46, .62, .02), X(B, 0, TOP, 0)); mettre('noir', boite(.36, .4, 5, .02), X(B, 0, TOP + .3, 2)); poulie(B, 0, TOP - .42, .1, .42, .2); poulie(B, 0, TOP - .42, 4, .42, .2); [.1, 4].forEach(function (z) { [-.14, .14].forEach(function (x) { mettre('noir', boite(.04, .75, .2), X(B, x, TOP - .15, z)); }); });
    // la place de la personne : un siège à taille humaine, au pied
    var S = P(0, 0, ZT + 4.45); mettre('noir', boite(.08, .42, .08), X(S, 0, .23, .45)); mettre('noir', boite(.5, .05, .6), X(S, 0, .025, .45)); mettre('cuir', boite(.36, .09, .44, .03), X(S, 0, .48, .45));
    // ce qui monte : le plateau et sa grosse goupille
    chariot = new THREE.Group(); chariot.position.z = ZT; var c = new THREE.Mesh(boite(4.15, .2, 1.34, .015), M.fonte), g = new THREE.Mesh(fondre([cyl(.05, .3, 18, 'z').translate(0, 0, .72).toNonIndexed(), cyl(.13, .16, 28, 'z').translate(0, 0, .92).toNonIndexed()]), M.or); c.position.y = g.position.y = SOCLE - .1; [c, g].forEach(function (m) { m.castShadow = m.receiveShadow = true; chariot.add(m); }); scene.add(chariot);
    grand = new THREE.Group(); var b = new THREE.Mesh(barre(.6), M.chrome), p = new THREE.Mesh(fondre([cyl(.022, .17, 14, 'x').translate(-.52, -.08, 0).toNonIndexed(), cyl(.022, .17, 14, 'x').translate(.52, -.08, 0).toNonIndexed()]), M.or); grand.add(b, p); scene.add(grand);
    gCable = [0, 1, 2].map(function () { var m = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 8), M.cable); m.castShadow = true; scene.add(m); return m; });
  }
  function cable(m, y0, y1, z) { m.visible = y1 > y0; m.position.set(0, (y0 + y1) / 2, z); m.scale.y = Math.max(.01, y1 - y0); }
  function grandeLevee(t) { if (t > F1 - 1) return (HAUTEUR - .15) * doux(part(t, F1, F2)) + .008 * part(t, F2, F2 + .5) * Math.sin(t * 2.4); return HAUTEUR * doux(part(t, L1, L2)) * (1 - Math.pow(part(t, P1, P2), 2)) + (t > P2 ? .05 * Math.exp(-7 * (t - P2)) * Math.abs(Math.sin(20 * (t - P2))) : 0) + (t > L2 && t < P1 ? .008 * Math.sin(t * 31) * Math.sin(t * 13) : 0); }

  // ── LE RANGEMENT ──   chaque pièce part de sa machine ou de son râtelier, monte, et se pose à sa place dans la masse
  var VOL = 'attribute vec4 iA,iB,iC;uniform float uT,uLeve,uBo[9],uTi[8];varying float vEc;varying vec3 vP;varying float vF;\n' +
    'vec3 oR;float oX;mat3 oM;void calage(){oX=clamp((uT-iB.w+iC.x)/iC.x,0.,1.);float s=mix(oX,oX*oX,.6),a=1.-s,b=1.-smoothstep(.1,.85,oX),k=sin(3.14159*oX);k*=k;vec3 A=iA.xyz,B=iB.xyz;oR=a*a*a*A+3.*a*a*s*(A+vec3(0.,iC.w,0.))+3.*a*s*s*(B+vec3(0.,1.7+iC.w*.25,.5))+s*s*s*B;float y=iA.w*b,x=k*(iC.z-.5)*iC.y;oM=mat3(cos(y),0.,-sin(y),0.,1.,0.,sin(y),0.,cos(y))*mat3(1.,0.,0.,0.,cos(x),sin(x),0.,-sin(x),cos(x));vP=vec3(0.,-9.,0.);if(oX>=1.){if(abs(iB.x)<.9){for(int i=0;i<8;i++)if(iB.y>=uBo[i]&&iB.y<uBo[i+1])oR.z+=uTi[i];vP=vec3(1.,iB.y,0.);}oR.y+=uLeve;}vEc=oX>=1.?exp(-9.*(uT-iB.w)):0.;}\n';
  function volant(mat) {
    var f = function (s) { s.uniforms.uT = U.uT; s.uniforms.uLeve = U.uLeve; s.uniforms.uBo = U.uBo; s.uniforms.uTi = U.uTi; s.vertexShader = VOL + s.vertexShader.replace('#include <begin_vertex>', (/beginnormal_vertex/.test(s.vertexShader) && s.vertexShader.indexOf('#include <beginnormal_vertex>') < s.vertexShader.indexOf('#include <begin_vertex>') && s.lum ? '' : 'calage();') + 'vec3 transformed=oX>0.?oM*position+oR:vec3(0.,-99.,0.);if(vP.x>.5)vP=vec3(1.,transformed.x,transformed.y-uLeve);'); };
    mat.onBeforeCompile = function (s) { s.lum = true; f(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'calage();vec3 objectNormal=oM*normal;vF=normal.z;'); s.uniforms.tM = { value: U.tM }; s.uniforms.uGl = U.uGl; s.uniforms.uAn = U.uAn; s.uniforms.uSo = U.uSo; s.fragmentShader = 'varying float vEc;varying vec3 vP;varying float vF;uniform sampler2D tM;uniform float uGl[8],uAn,uSo,uBo[9];\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.52,.16)*vEc*.55;if(vP.x>.5&&vF>.5){vec2 tu=vec2((vP.y+.88)/1.76,(vP.z-uBo[0])/' + HP.toFixed(4) + ');vec4 tx=texture2D(tM,tu);float gl=0.;for(int i=0;i<8;i++)if(vP.z>=uBo[i]&&vP.z<uBo[i+1])gl=uGl[i];float an=smoothstep(0.,.06,uAn*1.06-tu.y);float mo=clamp(gl*1.4,0.,1.)*step(uAn,.001);diffuseColor.rgb*=(1.-.62*uSo)*(1.-.8*max(mo*(1.-.3*uSo),an*.85));totalEmissiveRadiance+=vec3(1.,.93,.82)*tx.r*gl*1.5+vec3(1.,.5,.1)*tx.g*an*2.6+vec3(1.,.5,.14)*gl*.05;}'); };
    var d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = f; return d;
  }
  // la hauteur de chaque muscle : sa part, avec de quoi écrire son nom sur les plus petites
  var BANDES = (function () { var l = MU.map(function (m) { return Math.max(m[1], Math.min(4.5, 60 / NM)); }), t = l.reduce(function (x, y) { return x + y; }, 0), s = 0; return l.map(function (x) { s += x; return s / t; }); })();
  // les noms et l'année, gravés sur la face de la masse : le rouge porte les muscles, le vert l'année
  function graver() {
    var L_ = 640, HA = Math.min(4096, Math.round(L_ * HP / 1.76)), e = HA / HP, bas = SOCLE; U.uBo = { value: [SOCLE] }; U.uTi = { value: [0, 0, 0, 0, 0, 0, 0, 0] }; U.uGl = { value: [0, 0, 0, 0, 0, 0, 0, 0] }; U.uAn = { value: 0 }; U.uSo = { value: 0 };
    BANDES.forEach(function (b) { U.uBo.value.push(SOCLE + Math.round(HP * b / EP) * EP); }); while (U.uBo.value.length < 9) U.uBo.value.push(1e3);
    U.tM = toile(L_, HA, function (g) { g.fillStyle = '#000'; g.fillRect(0, 0, L_, HA); g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalCompositeOperation = 'lighter'; var ex = L_ / 1.76;
      var mot = function (x, y, lm, hm, c, pol) { var f = hm; g.font = pol + ' ' + f + 'px "Barlow Condensed"'; var w = g.measureText(x).width; if (w > lm) { f *= lm / w; g.font = pol + ' ' + f + 'px "Barlow Condensed"'; } g.fillStyle = c; g.fillText(x, L_ / 2, y + f * .05); };
      MU.forEach(function (m, k) { var y0 = HA - (U.uBo.value[k + 1] - bas) * e, y1 = HA - (U.uBo.value[k] - bas) * e, hh = y1 - y0, c = (y0 + y1) / 2, p = THModele.pourcentTexte(m[1]); if (hh < .8 * ex) mot(m[0] + '  ' + p, c, L_ * .9, Math.min(hh * .72, .34 * ex), '#f00', 800); else { mot(p, c - .16 * ex, L_ * .9, .62 * ex, '#f00', 800); mot(m[0], c + .3 * ex, L_ * .9, .34 * ex, '#f00', 800); } });
      String(FAITS.an).split('').forEach(function (d, k) { var pas = HA / 4; g.save(); g.translate(L_ / 2, pas * (k + .5)); g.font = '800 1000px "Barlow Condensed"'; var w = g.measureText(d).width, hc = 700; g.scale(L_ * .86 / w, pas * .84 / hc); g.fillStyle = '#0f0'; g.fillText(d, 0, 40); g.restore(); }); }, false);
  }
  var ARRIVEES;
  function nuee(gH) {
    var i, a = [], b = [], c = [], n = NPL, S = [], heure = function (x) { return T1 + (T2 - T1) * Math.pow(x, .82); }; ARRIVEES = [];
    MACH.forEach(function (m) { S.push(m); if (m.heros) S.push(m); });
    var par = COL * PROF, l; for (i = 0; i < n; i++) { l = Math.floor(i / par); var k = i % par, m = S[Math.floor(h() * S.length)]; if (i < 90) m = MACH[0]; var tt = heure(Math.min(1, (i + h() * par * .9) / n)), du = 1.25 + .5 * h() + Math.hypot(m.x, m.z - ZT) * .03;
      a.push(m.x, BAS + NP * EP + .5 + h() * .25, m.z, m.ry); b.push((k % COL - (COL - 1) / 2) * .44, SOCLE + (l + .5) * EP, ZT + (Math.floor(k / COL) - (PROF - 1) / 2) * .2, tt); c.push(du, 2.6, h(), 1.3 + 3.2 * h()); ARRIVEES.push(tt); }
    var front = toile(512, 64, function (g) { var d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#2a2d32'); d.addColorStop(.07, '#c9ced6'); d.addColorStop(.16, '#7d828b'); d.addColorStop(.82, '#6a6f78'); d.addColorStop(.93, '#3a3d43'); d.addColorStop(1, '#08090a'); g.fillStyle = d; g.fillRect(0, 0, 512, 64); g.fillStyle = '#b9bec6'; g.beginPath(); g.arc(256, 33, 19, 0, 7); g.fill(); g.fillStyle = '#050506'; g.beginPath(); g.arc(256, 33, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 44px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FAITS.pieceDite, 410, 35); });
    var dessus = toile(8, 8, function (g) { g.fillStyle = '#777c85'; g.fillRect(0, 0, 8, 8); }), g = new THREE.BoxGeometry(.43, EP * .985, .19), mt = function (x) { return new THREE.MeshStandardMaterial({ map: x, metalness: .62, roughness: .36 }); }, mats = [front, dessus].map(mt), D = mats.map(volant)[0]; g.groups.forEach(function (q) { q.materialIndex = q.materialIndex >= 4 ? 0 : 1; });
    lancer(g, a, b, c, mats, D);
    a = []; b = []; c = []; n = NHA; var LA = 9, PR = RANGS, pe = LA * PR * 2; for (i = 0; i < n; i++) { l = Math.floor(i / pe); k = i % pe; var cote = k % 2 ? 1 : -1, kx = Math.floor(k / 2) % LA, kz = Math.floor(k / 2 / LA), q = RAT[Math.floor(h() * RAT.length)]; v0.setFromMatrixPosition(q); tt = heure(Math.min(1, .04 + .96 * (i + h() * pe * .8) / n)); q0.setFromRotationMatrix(q);
      a.push(v0.x, v0.y, v0.z, 2 * Math.atan2(q0.y, q0.w)); b.push(cote * (1.0 + (kx + (l % 2 ? .5 : 0)) * .1165), SOCLE + .066 + l * .1005, ZT + (kz - (PR - 1) / 2) * .312, tt); c.push(1.5 + .6 * h(), 11, h(), 1.4 + 2.6 * h()); ARRIVEES.push(tt); }
    var mv = matH.clone(); lancer(gH, a, b, c, mv, volant(mv)); ARRIVEES.sort(function (x, y) { return x - y; });
  }
  function lancer(g, a, b, c, m, d) { var q = new THREE.InstancedBufferGeometry(); q.index = g.index; Object.keys(g.attributes).forEach(function (k) { q.setAttribute(k, g.attributes[k]); }); g.groups.forEach(function (x) { q.addGroup(x.start, x.count, x.materialIndex); }); [['iA', a], ['iB', b], ['iC', c]].forEach(function (x) { q.setAttribute(x[0], new THREE.InstancedBufferAttribute(new Float32Array(x[1]), 4)); }); q.instanceCount = a.length / 4; var o = new THREE.Mesh(q, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.customDepthMaterial = d; scene.add(o); }
  K.compte = function (t) { var a = 0, b = ARRIVEES.length; while (a < b) { var m = a + b >> 1; if (ARRIVEES[m] <= t) a = m + 1; else b = m; } return a; };
  K.n = NPL + NHA; K.leve = grandeLevee; K.T = { S1: S1, DS: DS, S2: S2, G1: G1, G2: G2, C1: C1, C2: C2, O1: O1, O2: O2, E1: E1, F1: F1, F2: F2, crans: !A ? 0 : PILE ? CRB - CRA : A.genre === 'halteres' ? Math.max(1, Math.min(5, A.crans)) : A.plus.length, heures: REPERES, cardio: CARDIO ? CARDIO.dessin : '', med: MED ? Math.min(30, MED.n) : 0, avance: !!A, TA: TA, TC: TC, TM: TM, TF: TF, bandes: NM, T1: T1, T2: T2, L1: L1, L2: L2, P1: P1, P2: P2 };

  // ── LE CARDIO ──   l'exercice que la personne a vraiment fait : ses tapis, son vélo, ou le chrono de la salle quand il n'a pas de dessin à lui. Une lumière tous les `CARDIO.pas` minutes.
  var allumer = function () {};
  function lumiere(x, eteint) { var e = borne(x), f = e ? 1 + 2.4 * Math.exp(-2.2 * x) : eteint; return OC.setRGB(1.1 * f, .5 * f, .09 * f); }
  function unParUn(L, n) { return function (t) { var x = heures(t) * REPERES; L.forEach(function (m) { for (var i = 0; i < n; i++) m.setColorAt(i, lumiere(i < REPERES ? x - i : 0, .03)); m.instanceColor.needsUpdate = true; }); }; }
  // l'autre côté de la salle, derrière la caméra
  function autreCote(fond) {
    var s = new THREE.Mesh(new THREE.PlaneGeometry(18, 80), new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: .8, metalness: 0, envMapIntensity: .4 })); s.rotation.x = -PI / 2; s.position.set(0, .004, 50.6); s.receiveShadow = true; scene.add(s);
    if (fond) mettre('mur', boite(18, 7, .3, .02), P(0, 3.5, fond));
    var T = []; for (var z = 14; z < (fond || 60); z += 3.1) [-1, 1].forEach(function (e) { T.push(new THREE.BoxGeometry(.07, .05, 2.3).toNonIndexed().applyMatrix4(P(e * 2.9, 3.9, z))); }); scene.add(new THREE.Mesh(fondre(T), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.6) })));
  }
  // deux rangées de tapis, écran vers l'allée ; ceux qui restent éteints sont le décor
  function tapis() {
    autreCote(); var n = Math.max(16, REPERES + REPERES % 2), L = { noir: [], gomme: [], chrome: [], fonte: [] }, b = function (m, g, x, y, z, rx) { g = g.index ? g.toNonIndexed() : g.clone(); if (rx) g.rotateX(rx); g.translate(x, y, z); L[m].push(g); }, Q = [];
    b('noir', boite(.82, .16, 1.75, .02), 0, .12, 0); b('gomme', boite(.52, .02, 1.6, .004), 0, .205, .02); b('noir', boite(.86, .1, .12, .03), 0, 1.3, -.8); b('noir', boite(.62, .42, .06, .02), 0, 1.5, -.83, -.25); b('noir', boite(.7, .2, .42, .05), 0, .26, -.8);
    [-1, 1].forEach(function (e) { b('fonte', boite(.12, .03, 1.7, .008), e * .33, .21, 0); b('noir', boite(.07, 1.15, .09, .02), e * .38, .75, -.72, .12); b('chrome', cyl(.018, .62, 12, 'z'), e * .38, 1.12, -.45); });
    for (var i = 0; i < n; i++) { var c = (PEU ? i >= n / 2 : i % 2) ? 1 : -1, rang = PEU ? (i + Math.min(3, 8 - REPERES)) % (n / 2) : Math.floor(i / 2); Q.push(P(c * 1.8, 0, 14.8 + rang * 1.2, -c * PI * .36)); } // peu d'heures : du même côté, au milieu de l'image
    var poser = function (g, m) { var o = new THREE.InstancedMesh(g, m, n); Q.forEach(function (x, i) { o.setMatrixAt(i, x); }); o.frustumCulled = false; scene.add(o); return o; };
    Object.keys(L).forEach(function (k) { var o = poser(fondre(L[k]), M[k]); o.receiveShadow = true; });
    var e = new THREE.PlaneGeometry(.54, .34).toNonIndexed(); e.rotateX(-.25); e.translate(0, 1.503, -.79); var filets = [-1, 1].map(function (c) { return new THREE.BoxGeometry(.022, .022, 1.7).toNonIndexed().translate(c * .417, .14, 0); }).concat(new THREE.BoxGeometry(.8, .022, .022).toNonIndexed().translate(0, .14, .885));
    var bande = new THREE.PlaneGeometry(.5, 1.58).toNonIndexed(); bande.rotateX(-PI / 2); bande.translate(0, .218, .02);
    allumer = unParUn([poser(e, new THREE.MeshBasicMaterial()), poser(fondre(filets), new THREE.MeshBasicMaterial()), poser(bande, new THREE.MeshBasicMaterial({ color: 0x8a8a8a }))], n);
    [15, 21, 29].forEach(function (z) { var l = new THREE.PointLight(0xffb060, 9, 11, 1.5); l.position.set(0, 2.6, z); scene.add(l); });
  }
  // le chrono de la salle, au mur : les heures et les minutes défilent, un voyant s'allume dessous à chaque pas
  function chrono() {
    var ZM = 20, l = 3.7, ht = 1.5, g2, tx = toile(1036, 420, function (g) { g2 = g; }), dernier_ = '', par = Math.min(20, REPERES), rangs = Math.ceil(REPERES / par); autreCote(ZM + .2);
    mettre('noir', boite(l + .2, ht + .2, .16, .03), P(0, 2.25, ZM - .02)); var e = new THREE.Mesh(new THREE.PlaneGeometry(l, ht), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.6, 1.6, 1.6) })); e.rotation.y = PI; e.position.set(0, 2.25, ZM - .12); scene.add(e);
    var v = new THREE.InstancedMesh(boite(.1, .1, .05, .012), new THREE.MeshBasicMaterial(), REPERES); for (var i = 0; i < REPERES; i++) v.setMatrixAt(i, P(-((i % par) - (Math.min(par, REPERES - Math.floor(i / par) * par) - 1) / 2) * .19, 1.2 - Math.floor(i / par) * (rangs > 5 ? .12 : .19), ZM + .02)); v.frustumCulled = false; scene.add(v);
    var lum = new THREE.PointLight(0xff8a2a, 0, 13, 1.3); lum.position.set(0, 1.9, ZM - 1.8); scene.add(lum); var voyants = unParUn([v], REPERES);
    allumer = function (t) {
      voyants(t); lum.intensity = 6 + 22 * heures(t); var m = Math.round(CARDIO.minutes * heures(t)), s = Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); if (s === dernier_) return; dernier_ = s; g2.fillStyle = '#0a0503'; g2.fillRect(0, 0, 1036, 420); g2.font = '800 ' + (s.length > 5 ? 330 : 400) + 'px "Barlow Condensed"'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = '#ff8a1e'; g2.fillText(s, 518, 228);
      g2.fillStyle = 'rgba(0,0,0,.4)'; for (var i = 0; i < 1036; i += 9) g2.fillRect(i, 0, 2, 420); for (i = 0; i < 420; i += 9) g2.fillRect(0, i, 1036, 2); tx.needsUpdate = true;
    };
  }
  var roue, pedales, bras, reperes, OC = new THREE.Color(), VX = 1.75, VZ = 5.75;
  function velo() {
    allumer = pedaler;
    var B = P(VX, 0, VZ, -.12), b = function (m, g, x, y, z) { mettre(m, g, X(B, x, y, z)); }, t = function (m, a, c, r) { var A = new V3(a[0], a[1], a[2]), D = new V3(c[0], c[1], c[2]), d = D.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize())); mettre(m, g, X(B, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2)); };
    // vu de côté : l'avant à gauche, la roue face à nous (l'axe de la roue est z)
    [-.62, .72].forEach(function (x) { b('noir', cyl(.032, .62, 16, 'z'), x, .035, 0); }); t('noir', [-.62, .05, 0], [.72, .05, 0], .035); t('noir', [-.42, .05, -.1], [-.42, .64, -.1], .022); t('noir', [-.42, .05, .1], [-.42, .64, .1], .022);
    t('noir', [.12, .06, 0], [.3, .86, 0], .032); t('chrome', [.28, .78, 0], [.33, 1.0, 0], .022); b('cuir', boite(.28, .07, .2, .03), .34, 1.03, 0); t('noir', [-.42, .64, 0], [.2, .42, 0], .03); t('noir', [-.3, .62, 0], [-.2, 1.08, 0], .026); b('noir', boite(.05, .16, .24, .02), -.2, 1.16, 0); b('noir', cyl(.1, .05, 28, 'z'), .13, .36, .09);
    [.105, -.105].forEach(function (z) { [.44, .36, .27, .18, .09].forEach(function (r) { var g = new THREE.TorusGeometry(r, r === .44 ? .013 : .0035, 8, 60); mettre('chrome', g, X(B, -.42, .64, z)); }); for (var i = 0; i < 24; i++) { var a = i * PI / 12, g = new THREE.CylinderGeometry(.0025, .0025, .4, 5); g.translate(0, .24, 0); g.rotateZ(a); mettre('chrome', g, X(B, -.42, .64, z)); } });
    var G = new THREE.Group(); G.applyMatrix4(B); scene.add(G); roue = new THREE.Group(); roue.position.set(-.42, .64, 0); var L = []; for (var i = 0; i < 12; i++) { var g = boite(.085, .3, .1, .006); g.translate(0, .24, 0); g.rotateZ(i * PI / 6); L.push(g); } L.push(cyl(.06, .15, 24, 'z').toNonIndexed()); var m = new THREE.Mesh(fondre(L), M.fonte); m.castShadow = true; roue.add(m); var j = new THREE.Mesh(new THREE.TorusGeometry(.395, .012, 8, 60), M.or); roue.add(j); G.add(roue);
    pedales = new THREE.Group(); pedales.position.set(.13, .36, 0); L = []; [1, -1].forEach(function (e) { var g = boite(.03, .18, .02); g.translate(0, e * .085, e * .13); L.push(g); }); L.push(cyl(.02, .3, 12, 'z').toNonIndexed()); pedales.add(new THREE.Mesh(fondre(L), M.chrome)); K.pieds = [1, -1].map(function (e) { var q = new THREE.Mesh(boite(.11, .03, .1), M.gomme); G.add(q); return [q, e]; }); G.add(pedales);
    bras = [1, -1].map(function (e) { var q = new THREE.Group(); q.position.set(-.12, .5, e * .15); q.add(new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .8, 10).translate(0, .4, 0), M.chrome), new THREE.Mesh(cyl(.021, .17, 14, 'z').translate(0, .82, e * .05), M.gomme)); G.add(q); return q; });
    // les repères : autant que de pas, rangés en cercle autour de la roue (un cercle de plus au-delà de 60)
    var N = REPERES, an = Math.ceil(N / 60), par = Math.ceil(N / an); reperes = new THREE.InstancedMesh(boite(.018, .075, .012, .003), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); for (i = 0; i < N; i++) { var a = i / par * 2 * PI, ro = .53 + .1 * Math.floor(i / par); reperes.setMatrixAt(i, new M4().compose(new V3(-.42 + Math.sin(a) * ro, .64 + Math.cos(a) * ro, .12), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -a)), new V3(1, 1, 1))); reperes.setColorAt(i, OC.setRGB(.05, .05, .055)); } reperes.frustumCulled = false; G.add(reperes);
    K.velo = new THREE.PointLight(0xffb060, 0, 4, 1.6); K.velo.position.set(VX - .6, 1.0, VZ + 1.1); scene.add(K.velo);
  }
  function tours(t) { var x = Math.max(0, t - TC + .7), a = 1.9; return x < a ? 7 * x * x / (2 * a) : 7 * (x - a / 2); }
  function pedaler(t) {
    var a = tours(Math.min(t, TF + .5)); roue.rotation.z = a * 1.7; pedales.rotation.z = a; K.pieds.forEach(function (q) { q[0].position.set(.13 - Math.sin(a) * .17 * q[1], .36 + Math.cos(a) * .17 * q[1], q[1] * .19); }); bras.forEach(function (q, i) { q.rotation.z = .05 + .2 * Math.sin(a + i * PI); });
    var n = REPERES, x = heures(t) * n; for (var i = 0; i < n; i++) { var e = borne(x - i), f = e ? 1 + 3 * Math.exp(-2.2 * (x - i)) : 0; reperes.setColorAt(i, OC.setRGB(.05 + 1.5 * e * f, .05 + .68 * e * f, .055 + .15 * e * f)); } reperes.instanceColor.needsUpdate = true; K.velo.intensity = 5 * part(t, TC - .5, TC + .9) * (1 - part(t, TC + 5.9, TC + 7.4));
  }
  function heures(t) { return doux(part(t, C1, C2)); }

  // ── LES MÉDAILLES ──   un haltère du râtelier devient en or, puis tous partent couronner la masse
  var ors = [], orM;
  function dorer(g) {
    var n = MED.n, L = []; for (var i = 0; i < 30; i++) L.push(i); for (i = 29; i > 0; i--) { var j = Math.floor(h() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; }
    L = L.slice(0, Math.min(n, 30)); var gg = new THREE.BufferGeometry(); gg.setAttribute('position', g.attributes.position); gg.setAttribute('normal', g.attributes.normal); orM = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ color: 0xffb02e, metalness: .9, roughness: .24, emissive: 0x6b3400 }), L.length); orM.castShadow = true; orM.frustumCulled = false; scene.add(orM);
    var co = 7; L.forEach(function (q, i) { var B = RAT[q], a = new V3(), qa = new THREE.Quaternion(), s = new V3(); B.decompose(a, qa, s); ors.push({ a: a, qa: qa, b: new V3((i % co - (co - 1) / 2) * .2, SOCLE + HP + .07 + .13 * Math.floor(i / (co * 3)), ZT + (Math.floor(i / co) % 3 - 1) * .33), t: O1 + (O2 - O1) * i / Math.max(1, L.length - 1), v: E1 + .9 * i / L.length }); });
  }
  function briller(t) { if (!MED) return; var qb = new THREE.Quaternion(); ors.forEach(function (o, i) { var e = part(t, o.t, o.t + .16), s = e ? 1.03 + .3 * Math.exp(-7 * (t - o.t)) : 0, x = part(t, o.v, o.v + 1.35), y = doux(x), p = v0.copy(o.a).lerp(o.b, y); p.y += 3.2 * Math.sin(PI * y) + (x >= 1 ? U.uLeve.value : 0); p.z += e * .05 * (1 - y); q0.copy(o.qa).slerp(qb, y); if (x > 0 && x < 1) q0.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), 2 * PI * y)); orM.setMatrixAt(i, m0.compose(p, q0, v1.set(s, s, s))); }); v1.set(1, 1, 1); orM.instanceMatrix.needsUpdate = true; orM.visible = t > O1 - .1; }
  K.or = function (t) { var n = 0, N = MED ? MED.n : 0; n = Math.round(N * part(t, O1 - .05, O2)); return Math.max(t > O1 ? 1 : 0, n); };

  // ── CE QUI A LE PLUS AVANCÉ, SANS PILE ──   les haltères : la main passe d'une paire à l'autre, puis lève ; la barre : les disques gagnés s'enfilent, puis elle se soulève
  var avancer = function () {};
  function leveeDeux(t) { return t < G2 + .3 || t > G2 + 3.2 ? 0 : Math.pow(Math.sin(PI * borne((t - G2 - .3) / 2.9)), 2); }
  function paireQuiAvance(g) {
    var gg = new THREE.BufferGeometry(); gg.setAttribute('position', g.attributes.position); gg.setAttribute('normal', g.attributes.normal); var o = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ color: 0xffb02e, metalness: .9, roughness: .24, emissive: 0x6b3400 }), 2); o.frustumCulled = false; o.castShadow = true; scene.add(o);
    var pas = Math.max(1, Math.min(5, A.crans)), k0 = 40 - pas, caches = -1;   // l'étagère du milieu du râtelier de gauche
    avancer = function (t) { var x = pas * part(t, G1, G2), e = Math.floor(x), k = k0 + e, l = .3 * leveeDeux(t), leve_ = l > .001; o.visible = t > TA + .3 && t < TA + 8;
      [0, 1].forEach(function (j) { m0.copy(RAT[k + j]); m0.elements[13] += l; m0.elements[12] += l * .5; m0.elements[14] += l * .9; var s_ = 1.03 + .22 * Math.exp(-14 * (x - e) / 1) * (t < G2 && e ? 1 : 0); m0.scale(v0.set(s_, s_, s_)); o.setMatrixAt(j, m0); }); o.instanceMatrix.needsUpdate = true;
      var c = leve_ ? k : -1; if (c !== caches) { [caches, c].forEach(function (q, z) { if (q >= 0) [0, 1].forEach(function (j) { m0.copy(RAT[q + j]); if (z) m0.scale(v0.set(0, 0, 0)); ratM.setMatrixAt(q + j, m0); }); }); caches = c; ratM.instanceMatrix.needsUpdate = true; } };
  }
  function barreQuiAvance() {
    var X0 = -1.35, Z0 = 6.35, Y0 = 1.02, G = new THREE.Group(), long = 1.03, L = []; [-.62, .62].forEach(function (x) { mettre('noir', boite(.07, 1.02, .07), P(X0 + x, .51, Z0)); mettre('noir', boite(.09, .05, .6), P(X0 + x, .025, Z0)); [-.05, .05].forEach(function (z) { mettre('noir', boite(.075, .12, .02), P(X0 + x, 1.04, Z0 + z)); }); });
    L.push(cyl(.014, 1.31, 16, 'x').toNonIndexed()); [-1, 1].forEach(function (e) { L.push(cyl(.025, .415, 18, 'x').translate(e * .86, 0, 0).toNonIndexed(), cyl(.037, .022, 24, 'x').translate(e * .652, 0, 0).toNonIndexed()); }); var b = new THREE.Mesh(fondre(L), M.chrome); b.castShadow = true; G.add(b); G.position.set(X0, Y0, Z0); scene.add(G);
    // un disque : son diamètre et son épaisseur suivent son poids
    var disque = function (kg) { var ro = kg >= 15 ? .225 : kg >= 10 ? .19 : kg >= 5 ? .14 : kg >= 2.5 ? .11 : .085, ep = kg >= 15 ? .036 : kg >= 5 ? .026 : .018, g = new THREE.LatheGeometry([[.026, -.5], [ro * .42, -.5], [ro * .5, -.3], [ro * .84, -.3], [ro * .9, -.5], [ro, -.42], [ro, .42], [ro * .9, .5], [ro * .84, .3], [ro * .5, .3], [ro * .42, .5], [.026, .5]].map(function (q) { return new THREE.Vector2(q[0], q[1] * ep); }), 44); g.rotateZ(PI / 2); return { g: g, ep: ep }; };
    var gains = []; [-1, 1].forEach(function (e) { var x = .665; A.avant.concat(A.plus).forEach(function (kg, i) { var d = disque(kg), plus = i >= A.avant.length, m = new THREE.Mesh(d.g, plus ? M.or : M.fonte); m.castShadow = m.receiveShadow = true; m.position.x = e * (x + d.ep / 2); x += d.ep + .002; G.add(m); if (plus) gains.push({ m: m, x: m.position.x, e: e, k: i - A.avant.length }); }); });
    avancer = function (t) { var n = A.plus.length; gains.forEach(function (q) { var d = (G2 - G1) / n, u = doux(part(t, G1 + q.k * d, G1 + (q.k + 1) * d)); q.m.visible = u > 0; q.m.position.x = q.x + q.e * .75 * (1 - u); }); G.position.y = Y0 + .34 * leveeDeux(t); };
  }

  // ── LA SALLE ──
  var sol, miroir, mcam, MT = new M4(), reflets = true, uRef = { value: 1 }, cle_;
  function salle() {
    [[-1.25, 3.3, .3, 1, CRA, true], [2.75, 3.6, -1.0, 2, 6], [2.9, .4, -1.0, 0, 7], [-3.7, 1.5, .8, 1, 10], [2.35, -1.2, -1.0, 0, 9], [-2.5, -1.2, 1.0, 0, 5], [2.5, -3.6, -.95, 1, 11], [-2.5, -3.6, .95, 2, 7], [4.9, .2, -1.1, 0, 9], [-4.9, .2, 1.1, 0, 7], [4.9, -2.6, -1.1, 2, 12], [-4.9, -2.6, 1.1, 1, 6], [4.6, -5.6, -.9, 0, 8], [-4.6, -5.6, .9, 0, 10]].forEach(function (m) { machine.apply(null, m); });
    ratelier(1.45, 1.9, -.75, 1.65); ratelier(-1.75, 1.05, .55, 1.65); ratelier(7.2, -1, -PI / 2, 5); ratelier(-7.2, -1, PI / 2, 5); ratelier(7.2, -6.4, -PI / 2, 4); ratelier(-7.2, -6.4, PI / 2, 4);
    // les murs, la charpente, les néons
    var i, HT = TOP + 6; [-1, 1].forEach(function (e) { for (i = 0; i < 9; i++) mettre('mur', boite(.3, HT, .34, .02), P(e * 8.4, HT / 2, 8 - i * 2.9)); mettre('mur', new THREE.BoxGeometry(.1, HT, 40), P(e * 8.8, HT / 2, -4)); }); mettre('mur', new THREE.BoxGeometry(18, HT, .1), P(0, HT / 2, -15)); for (i = 0; i < 7; i++) mettre('mur', boite(.34, HT, .4, .02), P(-7.5 + i * 2.5, HT / 2, -14.7));
    for (i = 0; i < 8; i++) mettre('mur', boite(17.6, .5, .22, .02), P(0, HT - .6, 7 - i * 3));
    var neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 4) }), G = []; [-1, 1].forEach(function (e) { for (i = 0; i < 6; i++) { G.push(new THREE.BoxGeometry(.09, .05, 2.3).toNonIndexed().applyMatrix4(P(e * 3.7, 4.3, 5 - i * 3.1))); mettre('noir', boite(.16, .06, 2.4), P(e * 3.7, 4.36, 5 - i * 3.1)); [-1, 1].forEach(function (d) { mettre('noir', cyl(.006, HT - 5, 5), P(e * 3.7, 4.4 + (HT - 5) / 2, 5 - i * 3.1 + d)); }); } }); scene.add(new THREE.Mesh(fondre(G), neon));
    // la lumière qui lèche le mur du fond : la masse s'y découpe
    var fond = new THREE.Mesh(new THREE.PlaneGeometry(17.5, HT), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: toile(64, 256, function (g) { var a = g.getImageData(0, 0, 64, 256), x, y, k; for (y = 0; y < 256; y++) for (x = 0; x < 64; x++) { k = 4 * (y * 64 + x); var u = x / 31.5 - 1, w = 1 - y / 255, l = Math.exp(-u * u * 2.6) * (.10 + .62 * Math.exp(-Math.pow((w - .32) / .34, 2))); a.data[k] = 255 * l * .98; a.data[k + 1] = 255 * l * .56; a.data[k + 2] = 255 * l * .27; a.data[k + 3] = 255; } g.putImageData(a, 0, 0); }) })); fond.position.set(0, HT / 2, -14.4); scene.add(fond);
    var L = scene; L.add(new THREE.HemisphereLight(0x9fb6e0, 0x2a1a10, .55)); cle_ = new THREE.DirectionalLight(0xffe2bd, 3.1); cle_.position.set(-9, 21, 14); cle_.target.position.set(0, 5.5, -5); cle_.castShadow = true; cle_.shadow.mapSize.set(2048, 2048); var c = cle_.shadow.camera; c.left = -9; c.right = 9; c.top = 13; c.bottom = -11; c.near = 2; c.far = 48; cle_.shadow.bias = -.0006; cle_.shadow.normalBias = .02; L.add(cle_, cle_.target);
    var a = new THREE.DirectionalLight(0x8fb0ff, .8); a.position.set(10, 8, -9); L.add(a); K.dessous = new THREE.PointLight(0xffa040, 0, 9, 1.6); K.dessous.position.set(0, .35, ZT + 1.6); L.add(K.dessous); K.avant = new THREE.PointLight(0xffd9a8, 9, 6, 1.8); K.avant.position.set(-.2, 2.3, 5.4); L.add(K.avant);
    // le sol de caoutchouc, qui reflète un peu
    var tx = toile(512, 512, function (g) { g.fillStyle = '#1a1b1e'; g.fillRect(0, 0, 512, 512); for (var i = 0; i < 2600; i++) { var v = 30 + 70 * h(); g.fillStyle = 'rgba(' + [v, v, v + 6].map(Math.round) + ',.55)'; g.fillRect(h() * 512, h() * 512, 1 + 2 * h(), 1 + 2 * h()); } g.strokeStyle = '#08080a'; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512); }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(18, 40);
    miroir = new THREE.WebGLRenderTarget(4, 4, { samples: 0, type: THREE.HalfFloatType }); mcam = new THREE.PerspectiveCamera();
    var ms = new THREE.MeshStandardMaterial({ map: tx, roughness: .62, metalness: .05 }); ms.onBeforeCompile = function (s) { s.uniforms.tR = { value: miroir.texture }; s.uniforms.uTM = { value: MT }; s.uniforms.uRef = uRef; s.vertexShader = 'uniform mat4 uTM;varying vec4 vR;varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vR=uTM*vec4(vW,1.);');
      s.fragmentShader = 'uniform sampler2D tR;uniform float uRef;varying vec4 vR;varying vec3 vW;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'vec2 q=vR.xy/vR.w;vec3 re=vec3(0.);for(int i=-2;i<=2;i++)re+=texture2D(tR,q+vec2(float(i)*.0022,float(i*i)*.0016-.003)).rgb;vec3 vv=normalize(cameraPosition-vW);float fr=.07+.75*pow(1.-max(vv.y,0.),4.);outgoingLight+=min(re*.2,vec3(3.))*fr*uRef;\n#include <opaque_fragment>'); };
    sol = new THREE.Mesh(new THREE.PlaneGeometry(18, 40), ms); sol.rotation.x = -PI / 2; sol.position.z = -4; sol.receiveShadow = true; scene.add(sol);
  }
  function environnement() { var s = new THREE.Scene(), g = new THREE.PMREMGenerator(R), m = function (c, k) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }); }, b = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), m(0x1b2130, .5)); s.add(b); [[-5, 5, 0, .8, 14, 0xffe6c4, 9], [5, 5, 0, .8, 14, 0xffe6c4, 9], [0, 5.4, 0, .5, 14, 0xcfe0ff, 5]].forEach(function (q) { var o = new THREE.Mesh(new THREE.PlaneGeometry(q[3], q[4]), m(q[5], q[6])); o.rotation.x = PI / 2; o.position.set(q[0], q[1], q[2]); s.add(o); }); [[-9.5, 1.5, 0xff9a40, 1.6, PI / 2], [9.5, 1.5, 0x5f8dff, 1.3, PI / 2]].forEach(function (q) { var o = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), m(q[2], q[3])); o.rotation.y = q[4]; o.position.set(q[0], q[1], 0); s.add(o); }); scene.environment = g.fromScene(s, .03).texture; g.dispose(); }

  // ── LA CAMÉRA ──   heure · où elle est · ce qu'elle regarde · focale
  var CAM = [[0, .3, 1.3, 5.95, -.93, 1.2, 3.0, 51], [1.35, .3, 1.4, 6.3, -.8, 1.3, 2.8, 54], [2.5, .22, 1.55, 6.8, -.3, 1.75, 1.0, 58], [3.9, .1, 1.5, 6.9, 0, 3.0, ZT, 63], [6, -.7, 1.35, 4.8, 0, TOP * .36, ZT, 66], [7.9, .5, 1.5, 6.2, 0, TOP * .5, ZT, 66], [9.5, .35, 1.9, 8.4, 0, TOP * .565, ZT, 63], [11.2, .1, 1.6, 9.2, 0, TOP * .59, ZT, 63], [12.7, .1, 1.6, 9, 0, TOP * .59, ZT, 63]];
  var AILLEURS = CARDIO && CARDIO.dessin !== 'velo', PEU = REPERES <= 8;
  // chaque scène apporte ses places ; celles d'une scène absente n'existent pas, et la caméra va droit à la suivante
  (function () {
    var bas = function (k) { return k ? BANDES[k - 1] : 0; }, L = function (t0, l) { l.forEach(function (c) { CAM.push([t0 + c[0]].concat(c.slice(1))); }); }, ym = SOCLE + HP * (bas(NM - 1) + 1) / 2; CAM.push([14.2, .95, 1.5, .2, 0, 1.6, ZT, 62]);
    MU.forEach(function (m, k) { var y = SOCLE + HP * (bas(k) + BANDES[k]) / 2; CAM.push([S1 + k * DS + .4, .95 - .04 * k, Math.max(.7, y - .25), -3.1 + (k === NM - 1 ? .5 : 0), -.12, y, ZT + .6, 62]); });
    CAM.push([S2 + .15, .75, Math.max(.7, ym - .25), -2.5, -.12, ym, ZT + .6, 62], [S2 + .64, .5, 3.4, 2.6, A ? -.75 : .4, 1.8, 0, 58]);
    if (PILE) L(TA, [[1.5, -.5, 1.15, 5.5, -1.2, 1.02, 3.3, 47], [3, -.53, 1.13, 5.44, -1.2, 1.02, 3.3, 47], [4.5, -.56, 1.11, 5.38, -1.2, 1.02, 3.3, 47], [6, -.5, 1.1, 5.5, -1.15, 1.02, 3.3, 47]]);
    else if (A && A.genre === 'halteres') L(TA, [[1.5, -.75, 1.35, 3.35, -1.72, 1.02, 1.1, 50], [3, -.75, 1.33, 3.3, -1.72, 1.02, 1.1, 50], [4.5, -.75, 1.31, 3.25, -1.72, 1.02, 1.1, 50], [6, -.7, 1.3, 3.4, -1.7, 1.02, 1.1, 50]]);
    else if (A) L(TA, [[1.6, .75, 1.5, 9.1, -1.25, 1.15, 6.4, 50], [3, .7, 1.48, 9.05, -1.25, 1.15, 6.4, 50], [4.5, .65, 1.46, 9, -1.25, 1.15, 6.4, 50], [5.9, .6, 1.44, 9.1, -1.2, 1.15, 6.4, 50]]);
    if (CARDIO && !AILLEURS) L(TC, [[1, .95, 1.05, 8.5, 1.5, 1.02, 5.75, 50], [2.7, 1.05, 1.05, 8.4, 1.5, 1.02, 5.75, 50], [4.7, 1.15, 1.05, 8.3, 1.5, 1.02, 5.75, 50]]);
    if (AILLEURS) L(TC, (CARDIO.dessin === 'tapis' ? PEU ? [[1.1, 1.3, 1.6, 14.4, -1.75, .85, 18, 54], [2.7, 1.2, 1.6, 14.6, -1.8, .85, 18.1, 54], [4.5, 1.1, 1.6, 14.8, -1.85, .85, 18.2, 54]] : [[1.1, .15, 1.75, 12.2, 0, 1.0, 17, 58], [2.7, .05, 2.0, 12.6, 0, 1.0, 18, 58], [4.5, 0, 2.5, 13.2, 0, 1.0, 19.5, 58]] : [[1.1, .25, 1.6, 12.2, 0, 2.6, 20, 54], [2.7, .1, 1.6, 12.5, 0, 2.6, 20, 54], [4.5, 0, 1.6, 12.8, 0, 2.6, 20, 54]]).concat([[5.05, .5, 1.6, 10.4, 4.5, 1.6, 10.6, 56]])); // et la caméra revient par l'autre côté
    if (MED) L(TM, (CARDIO && !AILLEURS ? [[.2, .05, 1.25, 6.7, 1.42, 1, 3.7, 52]] : []).concat([[1, -.25, 1.4, 4.4, 1.3, .98, 1.95, 54], [2.7, -.2, 1.36, 4.35, 1.3, .98, 1.95, 54], [4.5, -.15, 1.32, 4.3, 1.3, .98, 1.95, 54]]));
    // vers la montée : le regard suit le grand câble jusqu'au plafond
    if (FAITS.montee) L(TH, [[.9, .15, 1.6, 2.6, 0, 3.6, ZT, 60], [2.2, .1, TOP * .62, ZT + 7.5, 0, TOP + 3.4, ZT + 1, 64]]);
    L(TF, [[MED || CARDIO || A ? .7 : 1.4, .1, 1.5, 6.4, .2, 5.2, ZT, 62], [2.4, .1, 1.6, 9.4, 0, TOP * .59, ZT, 62], [8.9, 0, 1.75, 10.1, 0, TOP * .605, ZT, 61], [12.3, 0, 1.8, 10.5, 0, TOP * .61, ZT, 61]]);
  })();
  function fil(L, t) { var i = 0, m = L.length; while (i < m - 2 && t > L[i + 1][0]) i++; var a = L[i], b = L[i + 1], z = L[Math.max(0, i - 1)], c = L[Math.min(m - 1, i + 2)], hh = b[0] - a[0], s = borne((t - a[0]) / hh), s2 = s * s, s3 = s2 * s, o = []; for (var k = 1; k < a.length; k++) { var d = (b[k] - a[k]) / hh, ma = i ? pente(z, a, b, k) : d, mb = i < m - 2 ? pente(a, b, c, k) : 0; o.push((2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * hh * ma + (-2 * s3 + 3 * s2) * b[k] + (s3 - s2) * hh * mb); } return o; }
  function pente(a, b, c, k) { var h1 = b[0] - a[0], h2 = c[0] - b[0], d1 = (b[k] - a[k]) / h1, d2 = (c[k] - b[k]) / h2; if (b[0] > S1 + (NM - 1) * DS + .3 && d1 * d2 <= 0) return 0; return (d1 * h2 + d2 * h1) / (h1 + h2); }
  function viser(t) {
    var p = fil(CAM, t), asp = W / H, f = p[6], tr = 0; if (asp < .5625) f = 2 * Math.atan(Math.tan(f * PI / 360) * Math.min(1.14, .5625 / asp)) * 180 / PI; CHOCS.forEach(function (c) { if (t > c[0]) tr += c[1] * Math.exp(-6 * (t - c[0])); }); tr += .05 * part(t, F1, F2) * (1 - part(t, F2, F2 + .5)); tr += .05 * part(t, L1, L2) * (1 - part(t, P1, P2)); tr *= .05;
    var a = regard.x * .6, dx = p[3] - p[0], dz = p[5] - p[2]; cam.fov = f; cam.aspect = asp; cam.position.set(p[0] + tr * Math.sin(t * 71), p[1] + tr * Math.sin(t * 83), p[2]); cam.up.set(0, 1, 0); cam.lookAt(p[0] + Math.cos(a) * dx - Math.sin(a) * dz, p[4], p[2] + Math.sin(a) * dx + Math.cos(a) * dz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  function refleter() { v0.set(0, 0, -1).applyQuaternion(cam.quaternion); mcam.projectionMatrix.copy(cam.projectionMatrix); mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); mcam.up.set(0, -1, 0); mcam.lookAt(cam.position.x + v0.x, -cam.position.y - v0.y, cam.position.z + v0.z); mcam.updateMatrixWorld(); MT.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); sol.visible = false; var au = R.shadowMap.autoUpdate; R.setRenderTarget(miroir); R.clear(); R.render(scene, mcam); R.setRenderTarget(null); R.shadowMap.autoUpdate = false; sol.visible = true; return au; }

  // ── LES MOTS ──
  var TOTAL = FAITS.compteur || FAITS.tete;   // une petite année se compte en kilos : en tonnes, le chiffre sauterait de 1 à 2
  var tt = document.createElement('canvas'), gt = tt.getContext('2d'), tex, plan, sc2, cam2, dernier = '';
  function ecrire(t) {
    var o = [], dit = function (a, b, y, taille, texte, coul, police, poids) { var e = sortie(part(t, a, a + .5)), s = 1 - part(t, b - .3, b); if (e * s > .004) o.push([texte, y, taille, coul || '#fff', +(e * s).toFixed(2), +((1 - e) * 30).toFixed(1), police || 'Barlow Condensed', poids || 800]); }, D2 = 'rgba(255,255,255,.92)';
    var B = 'Barlow', petit = function (a, b, y, x) { dit(a, b, y, 46, x, D2, B, 500); }, note = function (a, b, y, x) { dit(a, b, y, 44, x, D2, B, 600); };
    petit(-.4, 2.5, .1, FAITS.phrase || 'Ton année'); dit(-.4, 2.5, .195, 216, FAITS.an); if (FAITS.au) note(-.4, 2.5, .232, FAITS.au);
    petit(2.75, 13.3, .1, FAITS.tete.dit); if (t > T1 && t < 14) dit(2.9, 13.3, .195, 216, t > T2 ? TOTAL.texte : fr(Math.max(1, K.compte(t) / K.n * TOTAL.valeur)) + '\u00a0' + TOTAL.unite); if (FAITS.partHalteres) note(T2 + .3, 13.3, .232, FAITS.partHalteres); note(P2 + .1, 13.3, FAITS.partHalteres ? .262 : .232, FAITS.unite);
    petit(14.1, S2 + .3, .1, 'Où sont allées tes séries');
    if (A) { var gl = part(t, G1, G2); petit(TA + 1.2, TA + 6.2, .1, 'Ce qui a le plus avancé'); dit(TA + 1.3, TA + 6.2, .165, 112, A.titre); dit(TA + 1.4, TA + 6.2, .262, 168, gl < 1 ? THModele.kgTexte(A.de) : THModele.nombreTexte(A.de) + ' → ' + THModele.kgTexte(A.a)); note(G2 + .2, TA + 6.2, .3, A.reps + ', les deux fois'); }
    if (CARDIO) {
      var au = TC + 5.1, chacun = { tapis: 'Un tapis allumé', velo: 'Un repère' }[CARDIO.dessin] || 'Un voyant'; petit(TC + .6, au, .1, CARDIO.seul ? 'Ton cardio' : 'Ton cardio, surtout');
      if (CARDIO.dessin === 'neutre') dit(TC + .7, au, .165, 112, CARDIO.nom); else { dit(TC + .7, au, .15, 84, CARDIO.nom); dit(TC + .8, au, .245, 190, THModele.dureeEnMinutes(Math.max(1, CARDIO.minutes * heures(t)))); }
      note(TC + 1.2, au, CARDIO.dessin === 'neutre' ? .2 : .282, chacun + ' = ' + CARDIO.pasDit);
    }
    if (MED) { petit(TM + .6, TM + 5.3, .1, 'Tes records de toujours'); dit(TM + .8, TM + 5.3, .195, 216, String(Math.max(1, K.or(t)))); note(TM + 1, TM + 5.3, .232, MED.n > 1 ? 'médailles' : 'médaille'); if (MED.fait) note(O2 + .1, TM + 5.3, .262, MED.fait); }
    petit(F2 + .1, F3, .1, FAITS.qui ? FAITS.qui + ', ton année' : 'Voilà ton année'); [FAITS.tete.texte + ' soulevées', CARDIO ? THModele.dureeEnMinutes(CARDIO.minutes) + ' de cardio' : MU[NM - 1][0] + ' ' + THModele.pourcentTexte(MU[NM - 1][1]), MED ? MED.n + (MED.n > 1 ? ' médailles' : ' médaille') : null].filter(Boolean).forEach(function (x, i) { dit(F2 + .25 * (i + 1), F3, .155 + .045 * i, 84, x); });
    FAITS.fin.forEach(function (l, i) { dit(F3 + .1 + .22 * i, 1e6, .11 + .064 * i, 124, l[0], l[1] ? '#ffb347' : '#fff'); });
    var k = W + 'x' + H + JSON.stringify(o); if (k === dernier) return; dernier = k; var u = Math.min(W / 1080, H / 1920); gt.clearRect(0, 0, W, H); gt.textAlign = 'center'; gt.textBaseline = 'alphabetic'; var fo = 0, bas_ = 0; o.forEach(function (m) { fo = Math.max(fo, m[4]); bas_ = Math.max(bas_, m[1]); }); if (fo) { var dg = gt.createLinearGradient(0, 0, 0, (bas_ + .1) * H); dg.addColorStop(0, 'rgba(4,5,8,' + .72 * fo + ')'); dg.addColorStop(.6, 'rgba(4,5,8,' + .5 * fo + ')'); dg.addColorStop(1, 'rgba(4,5,8,0)'); gt.fillStyle = dg; gt.fillRect(0, 0, W, (bas_ + .1) * H); }
    o.forEach(function (m) { gt.globalAlpha = m[4]; var s = m[2] * u; gt.font = m[7] + ' ' + s + 'px "' + m[6] + '"'; var l = gt.measureText(m[0]).width; if (l > W * .9) gt.font = m[7] + ' ' + s * W * .9 / l + 'px "' + m[6] + '"'; gt.shadowColor = 'rgba(0,0,0,.75)'; gt.shadowBlur = 26 * u; gt.shadowOffsetY = 2 * u; gt.fillStyle = m[3]; gt.fillText(m[0], W / 2, m[1] * H + m[5] * u); gt.fillText(m[0], W / 2, m[1] * H + m[5] * u); }); gt.globalAlpha = 1; tex.needsUpdate = true;
  }

  function taille(w, hh) { w = Math.max(2, Math.round(w)); hh = Math.max(2, Math.round(hh)); if (w === W && hh === H) return; W = w; H = hh; R.setSize(W, H, false); miroir.setSize(Math.round(W * .45), Math.round(H * .45)); tt.width = W; tt.height = H; dernier = ''; if (tex) tex.dispose(); tex = new THREE.CanvasTexture(tt); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; plan.material.map = tex; plan.material.needsUpdate = true; }
  function dessiner(t) {
    U.uT.value = t; for (var k = 0; k < NM; k++) { var tk = S1 + k * DS, o = sortie(part(t, tk - .1, tk + .3)) * (1 - doux(part(t, k === NM - 1 ? S2 - .1 : tk + .85, k === NM - 1 ? S2 + .35 : tk + 1.5))); U.uTi.value[k] = .6 * o; U.uGl.value[k] = Math.max(o, .4 * part(t, tk, tk + .3)) * (1 - part(t, S2 + .2, S2 + 1)); } U.uSo.value = part(t, 13, 14.6) * (1 - part(t, TF + .1, TF + 1.5)); U.uAn.value = doux(part(t, TF + 1.7, F1 + .5));
    var l = U.uLeve.value = grandeLevee(t); bouger(t); viser(t); allumer(t); briller(t); avancer(t); chariot.position.y = l; var haut = SOCLE + l + .001; K.dessous.intensity = 26 * part(l, .02, .5);
    var pile = SOCLE + HP * borne(K.compte(t) / K.n) + l, yb = 2.35 - l; grand.position.set(0, yb, ZT + 4.42); cable(gCable[0], Math.max(haut, pile), TOP - .42, ZT + .52); cable(gCable[1], yb, TOP - .42, ZT + 4.42); gCable[2].rotation.x = PI / 2; gCable[2].position.set(0, TOP, ZT + 2.05); gCable[2].scale.y = 3.9;
    if (reflets) refleter(); R.render(scene, cam); R.shadowMap.autoUpdate = true; ecrire(t); R.autoClear = false; R.render(sc2, cam2); R.autoClear = true;
  }
  async function creer(C, dire) {
    R = K.R = new THREE.WebGLRenderer({ canvas: C, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }); R.setPixelRatio(1); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = true;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080b); scene.fog = new THREE.FogExp2(0x0b0d13, .017); cam = new THREE.PerspectiveCamera(50, 1, .1, 90); matieres(); graver(); environnement(); dire(.2);
    matH = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .42 }); salle(); grandeMachine(); dire(.5); machinesMobiles(); var gH = haltere(); rateliers(gH); nuee(gH); if (CARDIO) ({ tapis: tapis, velo: velo }[CARDIO.dessin] || chrono)(); if (MED) dorer(gH); if (A && !PILE) (A.genre === 'halteres' ? paireQuiAvance : barreQuiAvance)(gH); dire(.8);
    Object.keys(LOTS).forEach(function (k) { var m = new THREE.Mesh(fondre(LOTS[k]), M[k]); m.castShadow = k !== 'mur'; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }); LOTS = {};
    sc2 = new THREE.Scene(); cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); plan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); plan.frustumCulled = false; sc2.add(plan); taille(360, 640); R.compile(scene, cam); dire(1);
  }
  return { creer: creer, taille: taille, dessiner: dessiner, regard: regard, CHAPITRES: CHAPITRES, DUREE: DUREE, CHOCS: CHOCS, COUPE: TF - .5, COUPE_ESCALE: TE, K: K, ESSAI: CHAPITRES.map(function (c) { return c.photo; }).concat([5.5, 7.5]), L: function () { return [W, H]; }, alleger: function () { reflets = false; uRef.value = 0; }, infos: function () { return R.info.render; } };
})();

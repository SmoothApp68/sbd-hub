// v2/js/bilan-poids.js — le document-écran « Ton corps · poids » de « Ton année » en 3D (17/12/2026, carnet corporel, étape 4).
//
// La courbe des moyennes mensuelles du poids, en tube d'or sur un socle d'acier : un point par mois, le dernier plus gros. Facultatif : l'écran
// n'existe que si la personne l'a choisi dans son carnet (`profiles.bilan_corps`). Il ne calcule RIEN : `D.valeur`, `D.bas`, `D.sous`, `D.nom` et
// `D.points` (`{ i: mois 0-11, kg }`) arrivent TOUT FAITS de `Annee.ecrans3D` (`faits.corpsDeLAnnee`). Aucun jugement : pas de flèche, pas de
// couleur de gain ou de perte. L'échelle verticale couvre au moins 6 kg : une variation de 2 kg ne se dessine pas en falaise.
// Sans WebGL : la même courbe, à plat (un polygone SVG). Aucun script ni style en ligne.
THBilanEcran.surDonnees(function (D) {
  'use strict';
  var doc = document;
  function el(balise, classe, texte) {
    var n = doc.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = String(texte);
    return n;
  }
  function clamp(x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function ease(u) { return 1 - Math.pow(1 - u, 3); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pts = (D.points || []).slice().sort(function (a, b) { return a.i - b.i; });
  var kgs = pts.map(function (p) { return p.kg; });
  var mn = Math.min.apply(null, kgs), mx = Math.max.apply(null, kgs), etendue = Math.max(6, mx - mn), mil = (mn + mx) / 2;

  var tel = el('div', 'tel'); tel.id = 'tel';
  var cv = el('canvas'); cv.id = 'c'; cv.setAttribute('aria-hidden', 'true');
  var haut = el('div', 'haut');
  haut.appendChild(el('div', 'lab', D.lab));
  haut.appendChild(el('div', 'nom', D.nom));
  var big = el('div', 'big'); big.appendChild(doc.createTextNode(D.valeur)); big.appendChild(el('small', null, ' ' + D.unite)); haut.appendChild(big);
  var bas = el('div', 'bas'); bas.appendChild(el('div', 'faits', D.bas)); bas.appendChild(el('div', 'sous', D.sous));
  var repli = el('div', 'repli');
  tel.appendChild(cv); tel.appendChild(repli); tel.appendChild(haut); tel.appendChild(bas); tel.appendChild(el('div', 'pied', 'TRAINBASE'));
  doc.body.appendChild(tel);

  // ── sans WebGL : la courbe à plat ──
  function courbePlate() {
    var NS = 'http://www.w3.org/2000/svg', W = 340, H = 200, g = doc.createElementNS(NS, 'svg');
    g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.setAttribute('class', 'plat');
    var xy = pts.map(function (p) { return [12 + p.i * (W - 24) / 11, H / 2 - (p.kg - mil) / etendue * (H - 40)]; });
    var l = doc.createElementNS(NS, 'polyline');
    l.setAttribute('points', xy.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '));
    l.setAttribute('class', 'trait'); g.appendChild(l);
    xy.forEach(function (q, k) {
      var c = doc.createElementNS(NS, 'circle'); c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1));
      c.setAttribute('r', k === xy.length - 1 ? 7 : 4); c.setAttribute('class', k === xy.length - 1 ? 'dernier' : 'point'); g.appendChild(c);
    });
    repli.appendChild(g);
  }
  function protocoleStatique() {
    window.__play = function () {};
    window.addEventListener('message', function (ev) { var d = ev.data || {}; if (d.bilan === 'photo') THBilanEcran.dire('photo', { png: null }); });
    THBilanEcran.dire('pret', { sans3d: true });
  }
  var renderer = null;
  if (THBilanEcran.webgl() && typeof THREE !== 'undefined') {
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (e) { renderer = null; }
  }
  // À plat : pas de WebGL, ou une scène qui ne se construit pas. L'écran répond toujours `pret`.
  function aPlat() { cv.style.display = 'none'; tel.classList.add('sans3d'); haut.style.opacity = bas.style.opacity = 1; courbePlate(); protocoleStatique(); }
  if (!renderer || pts.length < 2) { aPlat(); return; }

  // ── la scène ──
  var T = THREE, R = THRendu;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.reglerRenderer(renderer, { exposition: 1.05 });
  renderer.setClearColor(0x000000, 0);
  var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 80);
  var ENV = null; try { ENV = R.environnement(renderer, { sombre: 0.88 }); } catch (e) { ENV = null; }
  if (ENV) scene.environment = ENV;
  R.lumieres(scene, { cible: new T.Vector3(0, 0, 0), taille: 4 });
  var groupe = new T.Group(); scene.add(groupe);
  var X = function (i) { return -2.3 + i * (4.6 / 11); };
  var P3 = pts.map(function (p) { return new T.Vector3(X(p.i), (p.kg - mil) / etendue * 1.6, 0); });
  var courbe = new T.CatmullRomCurve3(P3, false, 'catmullrom', 0.5);
  var or = R.or({ couleur: 0xf2c66b, rugosite: 0.25 });
  var tube = new T.Mesh(new T.TubeGeometry(courbe, 240, 0.055, 16, false), or); tube.castShadow = true; groupe.add(tube);
  var total = tube.geometry.index.count; tube.geometry.setDrawRange(0, 0);
  var billes = P3.map(function (p, k) {
    var dern = k === P3.length - 1;
    var b = new T.Mesh(new T.SphereGeometry(dern ? 0.14 : 0.07, 28, 18), dern ? R.or({ couleur: 0xffd98a, rugosite: 0.15 }) : R.chrome({ rugosite: 0.2 }));
    b.position.copy(p); b.castShadow = true; b.visible = false; groupe.add(b);
    var tige = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, p.y + 1.45, 8), R.chrome({ rugosite: 0.3 }));
    tige.position.set(p.x, (p.y - 1.45) / 2, 0); tige.visible = false; groupe.add(tige);
    return { b: b, tige: tige, u: pts[k].i / 11 };
  });
  var socle = new T.Mesh(R.boiteArrondie(5.5, 0.16, 1.3, 0.05), R.fontePeinte(0x1b2026, { rugosite: 0.45, metal: 0.25, vernis: 0.3 }));
  socle.position.set(0, -1.55, 0); socle.receiveShadow = true; socle.castShadow = true; groupe.add(socle);
  R.recepteurOmbre(scene, -1.63, 30, 0.42);
  groupe.rotation.x = 0.12;
  camera.position.set(0, 0.9, 11.5); camera.lookAt(0, -0.2, 0);

  function layout() {
    var h = haut.offsetTop + haut.offsetHeight + 4, b = bas.offsetTop - 6, libre = Math.max(160, b - h), hc = Math.min(libre, Math.round(tel.clientWidth * 0.95));
    cv.style.top = Math.round(h + (libre - hc) / 2) + 'px'; cv.style.height = hc + 'px';
  }
  function size() {
    layout();
    var w = cv.clientWidth || 400, hh = cv.clientHeight || 400;
    renderer.setSize(w, hh, false); camera.aspect = w / hh;
    camera.position.set(0, 0.9, Math.max(9.5, 11.2 / camera.aspect)); camera.lookAt(0, -0.2, 0); camera.updateProjectionMatrix();
  }
  var DUR = 3.4, HOLD = 1.8, t = 0, paused = false, attente = window.top !== window, idle = true, last = performance.now(), fini = false, demarre = false, jouerDemande = false, enPanne = false;
  function dessiner(tt) {
    var u = reduce ? 1 : ease(clamp(tt / 2.4));
    tube.geometry.setDrawRange(0, Math.floor(total * u));
    billes.forEach(function (o) { var v = reduce || u >= o.u - 0.001; o.b.visible = v; o.tige.visible = v; });
    groupe.rotation.y = reduce ? -0.3 : -0.45 + 0.15 * Math.sin(tt * 0.5) + (1 - u) * 0.5;
    var a = reduce ? 1 : clamp((tt - 0.1) / 0.5); haut.style.opacity = a.toFixed(3);
    bas.style.opacity = (reduce ? 1 : clamp((tt - 2.2) / 0.6)).toFixed(3);
    renderer.render(scene, camera);
  }
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused && !reduce && !attente) t = Math.min(DUR + HOLD, t + dt);
    dessiner(Math.min(t, DUR));
    THBilanEcran.dire('t', { t: t, d: DUR + HOLD });
    if (t >= DUR + HOLD && !fini) { fini = true; THBilanEcran.dire('fin'); }
    if (reduce || attente || paused || t >= DUR + HOLD) { idle = true; return; }
    requestAnimationFrame(tick);
  }
  function reveiller() { if (idle && demarre && !reduce) { idle = false; last = performance.now(); requestAnimationFrame(tick); } }
  function depuis(zero) { t = zero || 0; fini = false; size(); dessiner(Math.min(t, DUR)); reveiller(); }
  window.addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (!d.bilan || enPanne) return;
    if (d.bilan === 'jouer') { if (!demarre) { jouerDemande = true; return; } attente = false; paused = false; depuis(0); }
    else if (d.bilan === 'pause') paused = true;
    else if (d.bilan === 'reprendre') { paused = false; reveiller(); }
    else if (d.bilan === 'arret') { attente = true; paused = false; depuis(0); }
    else if (d.bilan === 'photo') { paused = true; attente = true; t = DUR; size(); dessiner(DUR); THBilanEcran.photo(tel, cv); }
    else if (d.bilan === 'cadre') THBilanEcran.cadre(tel, cv);
  });
  window.addEventListener('resize', function () { if (enPanne) return; size(); dessiner(Math.min(t, DUR)); });
  window.__play = function (k, s) { paused = true; attente = false; t = reduce ? DUR : Math.max(0, +s || 0); size(); dessiner(Math.min(t, DUR)); return DUR; };
  var polices = doc.fonts ? Promise.all([doc.fonts.load('800 84px Archivo'), doc.fonts.ready]) : Promise.resolve();
  function demarrer() {
    if (demarre) return;
    demarre = true; window.__pret = true;
    try { size(); dessiner(0); } catch (e) { enPanne = true; aPlat(); return; }
    if (jouerDemande) attente = false;
    if (!attente) reveiller();
    THBilanEcran.dire('pret');
  }
  Promise.race([polices, new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
});

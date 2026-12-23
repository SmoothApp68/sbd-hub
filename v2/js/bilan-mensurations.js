// v2/js/bilan-mensurations.js — le document-écran « Ton corps · mensurations » de « Ton année » (17/12/2026, carnet corporel, étape 4).
//
// La silhouette de l'appli (`THSilhouettes`, le dessin du bonhomme des muscles, homme ou femme selon la préférence de l'appareil) avec UN RUBAN
// doré par zone mesurée au moins deux fois dans l'année, et pour chacune la mesure du jour et l'écart depuis la première (« +2 cm depuis le 3 janv. »).
// Facultatif : l'écran n'existe que si la personne l'a choisi dans son carnet. Il ne calcule RIEN de ce qu'il dit : `D.zones` (`{ cle, zone, cote,
// nom, valeur, unite, ecart }`) arrive TOUT FAIT de `Annee.ecrans3D` (`faits.corpsDeLAnnee`). Ne sont calculées ici que des POSITIONS de dessin :
// la place d'un ruban se lit sur le tracé lui-même (le dessin est rasterisé, jamais une coordonnée écrite pour un sexe). Aucun jugement : pas de
// couleur de gain ou de perte. Sans WebGL ni three : un SVG et du texte en DOM (le texte de la photo et de la vidéo est celui de l'écran).
THBilanEcran.surDonnees(function (D) {
  'use strict';
  var doc = document, NS = 'http://www.w3.org/2000/svg';
  function el(balise, classe, texte) {
    var n = doc.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = String(texte);
    return n;
  }
  function elS(balise, attrs) {
    var n = doc.createElementNS(NS, balise);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function clamp(x) { return Math.min(1, Math.max(0, x)); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var tel = el('div', 'tel'); tel.id = 'tel';
  var haut = el('div', 'haut');
  haut.appendChild(el('div', 'lab', D.lab));
  haut.appendChild(el('div', 'titre', D.titre));
  tel.appendChild(haut);
  var scene = el('div', 'scene');
  var svg = elS('svg', { 'class': 'fig', role: 'img', 'aria-label': D.titre });
  var liens = elS('svg', { 'class': 'liens', 'aria-hidden': 'true' });
  scene.appendChild(svg); scene.appendChild(liens);
  tel.appendChild(scene);
  tel.appendChild(el('div', 'sous-titre', D.sous));
  tel.appendChild(el('div', 'pied', 'TRAINBASE'));
  doc.body.appendChild(tel);

  // ── le dessin : le tracé de la silhouette (homme ou femme, de face) ──
  var S = window.THSilhouettes;
  var sexe = S && S.sexeValide ? S.sexeValide(D.sexe || undefined) : 'homme';
  var vue = S && S.VUES ? S.VUES[sexe + '_avant'] : null;
  var vb = vue ? vue.vb.split(/\s+/).map(Number) : [0, 0, 724, 1448];
  var MARGE = 360, X0 = vb[0], Y0 = vb[1], VW = vb[2], VH = vb[3];
  svg.setAttribute('viewBox', (X0 - MARGE) + ' ' + Y0 + ' ' + (VW + 2 * MARGE) + ' ' + VH);
  var defs = elS('defs', {});
  var dg = elS('linearGradient', { id: 'corps', x1: '0', y1: '0', x2: '0', y2: '1' });
  dg.appendChild(elS('stop', { offset: '0', 'stop-color': '#3a424c' })); dg.appendChild(elS('stop', { offset: '1', 'stop-color': '#222830' }));
  var og = elS('linearGradient', { id: 'or', x1: '0', y1: '0', x2: '0', y2: '1' });
  og.appendChild(elS('stop', { offset: '0', 'stop-color': '#f3cf62' })); og.appendChild(elS('stop', { offset: '1', 'stop-color': '#d9a63a' }));
  defs.appendChild(dg); defs.appendChild(og); svg.appendChild(defs);
  if (vue) svg.appendChild(elS('path', { d: vue.o, fill: 'url(#corps)' }));

  // Le tracé rasterisé : les bornes d'une partie (ou du contour), éventuellement d'une moitié (`moitie` : -1 = x < centre, 1 = x > centre).
  var CX = X0 + VW / 2, K = 0.5;
  function bornes(d, moitie) {
    try {
      var cvs = doc.createElement('canvas'); cvs.width = Math.ceil(VW * K); cvs.height = Math.ceil(VH * K);
      var g = cvs.getContext('2d'); g.setTransform(K, 0, 0, K, -X0 * K, -Y0 * K);
      if (moitie) { g.beginPath(); if (moitie < 0) g.rect(X0, Y0, CX - X0, VH); else g.rect(CX, Y0, X0 + VW - CX, VH); g.clip(); }
      g.fill(new Path2D(d));
      var px = g.getImageData(0, 0, cvs.width, cvs.height).data, W = cvs.width, H = cvs.height, b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 20) {
        if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
      }
      if (b.x1 < 0) return null;
      return { x0: b.x0 / K + X0, x1: (b.x1 + 1) / K + X0, y0: b.y0 / K + Y0, y1: (b.y1 + 1) / K + Y0 };
    } catch (e) { return null; }
  }
  // La largeur du corps (le contour) à une hauteur donnée : le tronçon qui contient l'axe du corps (les bras tombants n'y sont pas).
  function tronc(y) {
    try {
      var cvs = doc.createElement('canvas'); cvs.width = Math.ceil(VW * K); cvs.height = 1;
      var g = cvs.getContext('2d'); g.setTransform(K, 0, 0, K, -X0 * K, -(y * K));
      g.fill(new Path2D(vue.o));
      var px = g.getImageData(0, 0, cvs.width, 1).data, W = cvs.width, c = Math.round((CX - X0) * K), a = c, b = c;
      if (px[c * 4 + 3] <= 20) return null;
      while (a > 0 && px[(a - 1) * 4 + 3] > 20) a--;
      while (b < W - 1 && px[(b + 1) * 4 + 3] > 20) b++;
      return { x0: a / K + X0, x1: (b + 1) / K + X0 };
    } catch (e) { return null; }
  }
  // La place d'un ruban pour une zone et un côté : `{ x0, x1, y }` (unités du dessin), lue sur le tracé de la partie qu'elle entoure.
  var PARTIE = { poitrine: 'pectoraux', epaules: 'epaules', bras: 'biceps', avant_bras: 'avant_bras', cuisse: 'quadriceps', mollet: 'mollets' };
  function place(z) {
    if (!vue || !vue.r) return null;
    var cote = z.cote === 'gauche' ? 1 : (z.cote === 'droit' ? -1 : 0);   // le côté GAUCHE de la personne est à DROITE du dessin
    if (PARTIE[z.zone] && vue.r[PARTIE[z.zone]]) {
      var b = bornes(vue.r[PARTIE[z.zone]], cote);
      if (!b) return null;
      var f = { poitrine: 0.55, epaules: 0.3, bras: 0.45, avant_bras: 0.5, cuisse: 0.4, mollet: 0.3 }[z.zone];
      return { x0: b.x0, x1: b.x1, y: b.y0 + (b.y1 - b.y0) * f };
    }
    // Le cou n'a pas de partie dessinée : pas de ruban (la liste du carnet le montre). Le tronc : la taille au milieu des abdominaux,
    // l'abdomen un peu plus bas (autour du nombril) ; les hanches juste au-dessus des cuisses.
    if (z.zone === 'cou') return null;
    var TRONC = { taille: 0.5, abdomen: 0.7 };
    var surTronc = Object.prototype.hasOwnProperty.call(TRONC, z.zone);
    var ref = surTronc ? bornes(vue.r.abdominaux || '', 0) : bornes(vue.r.quadriceps || '', 0);
    if (!ref) return null;
    var y = surTronc ? ref.y0 + (ref.y1 - ref.y0) * TRONC[z.zone] : ref.y0 - (ref.y1 - ref.y0) * 0.06;
    var t = tronc(y);
    return t ? { x0: t.x0, x1: t.x1, y: y } : null;
  }

  // ── les rubans et les étiquettes (le texte est du DOM) ──
  var items = [];
  (D.zones || []).forEach(function (z) {
    var p = place(z);
    if (!p) return;
    var cote = z.cote === 'gauche' ? 1 : (z.cote === 'droit' ? -1 : 0);
    // sans côté : la gauche du dessin pour poitrine et taille, la droite pour épaules et hanches (alternance, aucune règle de sens)
    var droite = cote !== 0 ? cote > 0 : (z.zone === 'epaules' || z.zone === 'hanches' || z.zone === 'abdomen');
    var r = elS('rect', { x: p.x0, y: p.y - 13, width: p.x1 - p.x0, height: 26, rx: 4, fill: 'url(#or)', 'class': 'ruban' });
    svg.appendChild(r);
    var bloc = el('div', 'zone ' + (droite ? 'd' : 'g'));
    bloc.appendChild(el('div', 'nom', z.nom));
    var v = el('div', 'val', z.valeur); v.appendChild(el('small', null, ' ' + z.unite)); bloc.appendChild(v);
    var ec = el('div', 'ecart', z.ecart);
    bloc.appendChild(ec);
    scene.appendChild(bloc);
    items.push({ p: p, r: r, bloc: bloc, droite: droite, ecart: ec, court: z.ecartCourt || z.ecart });
  });

  // La mise en page : les étiquettes se rangent de chaque côté dans l'ordre des hauteurs, sans se chevaucher ; un fil relie chacune à son ruban.
  function mettreEnPage() {
    var rs = svg.getBoundingClientRect(), sc = scene.getBoundingClientRect();
    if (!rs.width) return;
    var serre = scene.classList.contains('serre'), dense = scene.classList.contains('dense'), ecartMin = dense ? 2 : (serre ? 4 : 8), trop = false;
    var k = rs.width / (VW + 2 * MARGE), ox = rs.left - sc.left, oy = rs.top - sc.top;
    while (liens.firstChild) liens.removeChild(liens.firstChild);
    liens.setAttribute('width', sc.width); liens.setAttribute('height', sc.height);
    [false, true].forEach(function (droite) {
      var cote = items.filter(function (it) { return it.droite === droite; }).sort(function (a, b) { return a.p.y - b.p.y; });
      var bas = -1e9, ys = [];
      cote.forEach(function (it, i) {
        var h = it.bloc.offsetHeight, y = oy + (it.p.y - Y0) * k - h / 2;
        y = Math.max(y, bas + ecartMin); ys.push(y); bas = y + h;
      });
      var tropBas = bas - sc.height; if (tropBas > 0) ys = ys.map(function (y) { return y - tropBas; });
      if (ys.length && ys[0] < 0) trop = true;   // la colonne ne tient pas à cette taille : la première étiquette passerait sur le bord
      cote.forEach(function (it, i) {
        var y = Math.max(0, ys[i]), h = it.bloc.offsetHeight;
        it.bloc.style.top = y + 'px';
        var xr = ox + ((droite ? it.p.x1 : it.p.x0) - (X0 - MARGE)) * k, yr = oy + (it.p.y - Y0) * k;
        var xb = droite ? sc.width - 12 - it.bloc.offsetWidth - 4 : 12 + it.bloc.offsetWidth + 4;
        liens.appendChild(elS('polyline', { points: xb + ',' + (y + h / 2) + ' ' + xr + ',' + yr, 'class': 'fil' }));
      });
    });
    // Trop d'étiquettes pour la hauteur (petit téléphone, 14 mesures), jamais deux étiquettes l'une sur l'autre : on serre (chiffres plus petits), puis
    // on passe au plus dense (la valeur et l'écart sur une ligne, sans le mois).
    if (trop && !dense) {
      scene.classList.add(serre ? 'dense' : 'serre');
      if (serre) items.forEach(function (it) { it.ecart.textContent = it.court; });
      mettreEnPage();
    }
  }

  // ── la lecture : les rubans se posent un à un (jamais de mouvement si la personne l'a réduit) ──
  var DUR = 3.2, HOLD = 1.8, t = 0, paused = false, attente = window.top !== window, idle = true, last = performance.now(), fini = false, demarre = false, jouerDemande = false;
  function dessiner(tt) {
    var n = items.length;
    items.forEach(function (it, i) {
      var u = reduce ? 1 : clamp((tt - 0.3 - i * (1.6 / Math.max(1, n))) / 0.7);
      it.r.setAttribute('transform', 'translate(' + ((it.p.x0 + it.p.x1) / 2) + ' 0) scale(' + (0.001 + 0.999 * u) + ' 1) translate(' + (-(it.p.x0 + it.p.x1) / 2) + ' 0)');
      it.r.style.opacity = u > 0 ? 1 : 0;
      it.bloc.style.opacity = u.toFixed(3);
    });
    haut.style.opacity = (reduce ? 1 : clamp(tt / 0.4)).toFixed(3);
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
  function depuis(zero) { t = zero || 0; fini = false; mettreEnPage(); dessiner(Math.min(t, DUR)); reveiller(); }
  var sansCanevas = doc.createElement('canvas');   // la photo : le texte et le dessin de l'écran tels qu'on les voit (pas de 3D)
  window.addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (!d.bilan) return;
    if (d.bilan === 'jouer') { if (!demarre) { jouerDemande = true; return; } attente = false; paused = false; depuis(0); }
    else if (d.bilan === 'pause') paused = true;
    else if (d.bilan === 'reprendre') { paused = false; reveiller(); }
    else if (d.bilan === 'arret') { attente = true; paused = false; depuis(0); }
    else if (d.bilan === 'photo') { paused = true; attente = true; t = DUR; mettreEnPage(); dessiner(DUR); THBilanEcran.photo(tel, sansCanevas); }
    else if (d.bilan === 'cadre') THBilanEcran.cadre(tel, sansCanevas);
  });
  window.addEventListener('resize', function () { mettreEnPage(); dessiner(Math.min(t, DUR)); });
  window.__play = function (k, s) { paused = true; attente = false; t = reduce ? DUR : Math.max(0, +s || DUR); mettreEnPage(); dessiner(Math.min(t, DUR)); return DUR; };
  var polices = doc.fonts ? Promise.all([doc.fonts.load('800 70px Archivo'), doc.fonts.ready]) : Promise.resolve();
  function demarrer() {
    if (demarre) return;
    demarre = true; if (jouerDemande) attente = false;
    mettreEnPage(); dessiner(0); if (!attente) reveiller();
    window.__pret = true; THBilanEcran.dire('pret');
  }
  Promise.race([polices, new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
});

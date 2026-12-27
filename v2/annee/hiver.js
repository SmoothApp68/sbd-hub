// LE FILM DU WINTER ARC (24/12/2026, specs/deltas/2026-12-24-film-du-winter-arc.md). Le matériel a passé l'hiver dehors ; ce que la personne a gagné arrive brûlant,
// ou fait sauter le givre, et le jour se lève. Tout vient de `FAITS` : les mouvements, leur matériel, les séries, la date. Un mouvement de plus = une scène de plus.
// Tout est fonction du temps (`Film.dessiner(t)`) : la vidéo montre exactement l'écran.
var Film = (function () {
  var N = Hiver, S, V = N.vivants, M = FAITS.mouvements, COURT = !!FAITS.court, ECART = M.length > 2 ? 27 : 34, regard = { x: 0, y: 0 }, K = {}, LW = 2, LH = 2;
  function part(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function doux(x) { return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function h() { return N.h(); }

  // ── LE TEMPS ── l'entrée, un temps par mouvement, l'aube. Chaque mouvement porte ses heures : les coups des pièces brûlantes, les reps, le moment où tout saute.
  var ENTREE = 3.7, SORTIE = .7, PAS_SORTIE = .13, CHOCS = [], CHAPITRES = [{ cle: 'depart', nom: 'Le départ', de: 0, photo: 1.6 }], ici = ENTREE;
  // au sol, la barre monte jusqu'à `haut` ; sur un support, elle descend de `profond` et remonte (`epaules` : elle part des épaules et monte, `profond` est négatif)
  var PLACES = { sol: { y: 1.55, haut: 9.5 }, tete: { y: 1.55, haut: 20.5 }, banc: { y: 14.5, profond: 7.6 }, debout: { y: 14.5, profond: 6.8 }, epaules: { y: 14.5, profond: -6.4 }, traction: { y: 16 }, dips: { y: 11 }, tapis: { y: .2 }, buste: { y: .2 }, mains: { y: .2 } };
  M.forEach(function (m, k) {
    var de = ici, p = PLACES[m.place] || PLACES.sol, fin;
    m.x = -ECART * k; m.z = 0; m.p = p; m.reps = Math.max(1, m.reps || 1); m.coups = []; m.heures = [];
    if (m.gain === 'charge') {
      var n = m.genre === 'machine' ? 1 : m.genre === 'halteres' ? 1 : Math.max(1, m.chauds.length);
      // une barre qui se recharge : ce qui gêne sort d'abord (depart.js, `recharger`), et le premier disque n'arrive qu'ensuite
      var sortent = m.genre === 'barre' && m.garde !== undefined ? m.froids.length - m.garde : 0, c0 = de + 1.25; if (sortent) { m.retrait = de + (k ? 1 : 1.15); c0 = m.retrait + SORTIE + PAS_SORTIE * (sortent - 1) + .85; }
      for (var i = 0; i < n; i++) m.coups.push(c0 + i * Math.min(.5, 1.5 / n));
      m.leve = m.coups[n - 1] + (k ? 1.5 : 1.8); m.saute = m.leve + .12; m.heures = [m.leve + 1.05]; m.lache = m.leve + 2.1; fin = m.lache + 1.25;
    } else {
      // les reps se comptent : celles d'avant d'un bon pas, plus serré quand il y en a beaucoup ; celles qui sont gagnées, une à une ; la dernière, lente
      var a = COURT ? 0 : Math.min(m.reps - 1, m.avantReps || 0), g = m.reps - a, pas = Math.min(.75, 3 / Math.max(1, a)), pg = Math.min(.7, 1.8 / Math.max(1, g)), t = de + (k ? 1 : 1.3);
      if (COURT) { t += 1.7; m.heures.push(t); }
      else for (i = 1; i <= m.reps; i++) { t += i === m.reps ? 1.5 : i <= a ? pas : pg; m.heures.push(t); }
      m.saute = t; m.leve = m.heures[0] - (COURT ? 1.7 : pas); m.lache = t + 1; fin = t + (COURT ? 2.6 : 2.1);
    }
    m.choc = m.lache + (p === PLACES.tete ? .62 : .42); m.de = de; m.a = ici = fin;
    m.coups.forEach(function (c, i) { CHOCS.push([c, i ? .22 : .32]); });
    m.tombe = tombe(m); if (m.gain === 'charge' && m.tombe) CHOCS.push([m.choc, .5]);
    if (m.gain !== 'charge') m.heures.forEach(function (c, i) { if (m.heures.length < 13 || i === m.heures.length - 1) CHOCS.push([c, i === m.heures.length - 1 ? .45 : .12]); });
    CHAPITRES[CHAPITRES.length - 1].a = de; CHAPITRES.push({ cle: 'mouvement' + (k + 1), nom: m.nom, de: de, photo: m.gain === 'charge' ? m.leve - .5 : m.saute + .3 });
  });
  function tombe(m) { return (m.genre === 'barre' || m.genre === 'halteres') && (m.place === 'sol' || m.place === 'tete'); }
  var AUBE = ici - .6, LISTE = COURT ? 0 : AUBE + 3.3, PHRASE = FAITS.phrase ? (COURT ? AUBE + 2.8 : LISTE + 1.4 + M.length * .55 + 1.6) : 0, SUITE = COURT ? (PHRASE ? PHRASE + 1.8 : AUBE + 3.6) : 0, DUREE = COURT ? SUITE + 3.2 : PHRASE ? PHRASE + 4 : LISTE + 3.6 + M.length * .55;
  CHAPITRES[CHAPITRES.length - 1].a = AUBE + .6; CHAPITRES.push({ cle: 'aube', nom: 'Le 1er janvier', de: AUBE + .6, a: DUREE, photo: DUREE - .9 }); CHOCS.sort(function (a, b) { return a[0] - b[0]; });

  // ── LA CAMÉRA ── [heure, d'où (x, y, z), vers où (x, y, z), focale] : chaque mouvement pose ses points autour de sa place, une courbe douce les relie
  var CAM = [];
  (function () {
    var m0 = M[0], date = m0.genre === 'barre' && surLaNeige(m0);
    var bout = function (m) { return m.genre === 'barre' ? Math.max(0, epaisseur(m) - 1.4) : 0; }, o = bout(m0);   // une barre très chargée : la caméra glisse vers le bout, sinon le dernier disque sort du cadre
    if (date) CAM.push([0, 26 + o, 8.5, 25, 1.5 + o, 8.5, -3, 44], [2.1, 16.6 + o, 3.9, 5.6, 7.3 + o, 2.15, 0, 33], [3.2, 16 + o, 3.7, 5.3, 7.3 + o, 2.1, 0, 33]);
    else CAM.push([0, 34, 12, 34, 0, 11, -6, 44]);
    M.forEach(function (m, k) {
      var dx = bout(m), P = function (t, a) { CAM.push([t, m.x + dx + a[0], a[1], m.z + a[2], m.x + dx + a[3], a[4], m.z + a[5], a[6]]); }, y = m.p.y, d = m.de + (k ? .55 : date ? .9 : .5);
      if (m.genre === 'barre' && surLaNeige(m)) {
        var H = m.p.haut; P(d, [19.2, 4.6, 12.4, 7.6, 4.2, -.4, 32]);
        if (m.gain === 'charge') { P(m.leve - .25, [18.6, 4.2, 12.9, 7.5, 4.1, -.4, 32]); P(m.leve + 1.15, [22, 4 + H * .22, 21, 3.6, H + 1.3, -1, 46]); P(m.lache + .05, [21.6, 4.1 + H * .22, 21, 3.6, H + 1.4, -1, 46]); P(m.choc + .18, [20.5, 5.2, 17.5, 5.2, 4.2, -.4, 40]); }
        else { P(m.leve, [21, 5.5, 18.5, 5, lerp(3, H, .62) + 2, -.4, 44]); P(m.lache, [20.4, 5.7, 18, 5, lerp(3, H, .62) + 2.4, -.4, 44]); }
      } else if (m.genre === 'barre' && m.p.profond < 0) {   // du support jusqu'au-dessus de la tête : la barre reste sous les mots tout du long
        P(d, [20.4, 11, 17, 5.2, y - .5, 1, 42]); if (m.gain === 'charge') P(m.leve - .1, [18.8, 13.6, 13.6, 6.8, y + 1.6, 0, 36]); P(m.saute + (m.gain === 'charge' ? .5 : -.9), [22.5, 9.4, 22, 4.4, y + 5.2, 1.4, 45]); P(m.lache, [22.5, 9.4, 22, 4.4, y + 5.4, 1.4, 45]);
      } else if (m.genre === 'barre') { P(d, [20.4, 11, 17, 5.2, y - .5, 1, 42]); if (m.gain === 'charge') { P(m.leve, [18.8, 13.6, 13.6, 6.8, y + 1.6, 0, 36]); } P(m.saute - .9, [19.4, 10.6, 15.4, 5.4, y - .7, 1.4, 42]); P(m.saute + .2, [19.8, 10.2, 16.6, 5.4, y - .4, 1.4, 43]); }
      else if (m.genre === 'halteres') {
        var hh = hautDe(m);
        // les deux paires tiennent entières sous les mots, celle d'avant derrière ; plus les haltères sont gros, plus on recule
        var q = 1 + .6 * Math.max(0, corpsDHaltere(m.kg) / 1.6 - 1); if (m.gain === 'charge') { var au = function (z) { return [8.6 * q, 16.4 * q, 31 * q + z, -.4, 6, z, 43]; }; P(d, au(-1.6)); P(m.leve - .1, au(-.9)); P(m.leve + 1.15, [9.6 * q, 9 * q, 35 * q, -.6, hh + 3.8, 1, 44]); P(m.lache, [9.3 * q, 9.2 * q, 35 * q, -.6, hh + 3.9, 1, 44]); P(m.choc + .3, au(-.9)); }
        else { P(d, [10.6 * q, 9.5 * q, 33 * q, 0, 8.6, 0, 40]); P(m.lache, [9.8 * q, 9.7 * q, 33 * q, 0, 9, 0, 40]); }
      } else if (m.genre === 'machine') {   // toute la pile soulevée tient sous les mots, jusqu'à la goupille
        var pq = plaque(m), ds = Math.max(23, (13.4 - (pq.y1 - 1)) / .37) / 22.4; P(d, [10.6 * ds, 9, 21 * ds, 0, 12.6, 0, 42]); P(m.leve, [9.2 * ds, 8.6, 19.8 * ds, 0, 12.6, 0, 42]); P(m.lache, [9.8 * ds, 8.2, 20 * ds, 0, 12.9, 0, 42]); P(m.choc + .3, [10 * ds, 8.2, 20.2 * ds, 0, 12.9, 0, 42]);
      } else if (m.place === 'mains') { P(d, [2.6, 23.5, 17.4, -.1, 2.4, -3.4, 42]); P(m.lache, [1.6, 24, 16, -.1, 2.2, -3.4, 42]); P(m.a - .35, [1.4, 24, 15.8, -.1, 2.2, -3.4, 42]); }
      else if (m.place === 'tapis' || m.place === 'buste') { P(d, [9, 11.5, 22, 0, 5.4, 0, 42]); P(m.lache, [7.4, 13, 20, 0, 4.8, 0, 42]); }
      else { var pr = m.place === 'traction' && !m.lest ? .72 : 1; P(d, [6.5 * pr, y - 9 * pr, 25 * pr, 0, y - .8 * pr, 0, 43]); P(m.saute - .8, [5.2 * pr, y - 8.5 * pr, 22 * pr, 0, y - 1.2 * pr, 0, 43]); P(m.choc + .3, [5.6 * pr, y - 8.5 * pr, 23.5 * pr, 0, y - .9 * pr, 0, 43]); }
    });
    CAM.push([AUBE + .3].concat(CAM[CAM.length - 1].slice(1)));
    // un seul mouvement : la caméra se rapproche de l'axe du soleil, sinon la pièce sort du cadre à droite
    var ax = M.length > 1 ? 0 : 5; CAM.push([AUBE + 3.9, 26 + ax, 8.2, 17.5 - ax, -13, 13.2, 1.5 - ax, 44], [DUREE, 28.5 + ax, 8.6, 18.8 - ax, -13, 13.4, 1.5 - ax, 44]);
    CAM = CAM.filter(function (c, i) { return !i || c[0] > CAM[i - 1][0] + .02; });
  })();
  // la place que prennent les disques sur un côté de la barre, à son plus chargé
  function epaisseur(m) { var e = function (l) { return l.reduce(function (n, kg) { return n + Objets.TAILLE[kg][1]; }, 0); }; return m.gain === 'charge' ? Math.max(e(m.froids), e(m.froids.slice(0, m.garde === undefined ? m.froids.length : m.garde).concat(m.chauds))) : e(m.froids); }
  function corpsDHaltere(kg) { return .95 + .16 * Math.sqrt(Math.max(1, kg)); }
  function hautDe(m) { return m.gain !== 'charge' ? 8.5 : m.place === 'tete' ? 15 : 11.5; }
  function plaque(m) { var n = m.pile.kg.length, ep = Math.min(.95, 9.5 / n), i = m.gain === 'charge' ? m.pile.i1 : m.pile.i0; return { ep: ep, y1: .7 + (n - i - .5) * ep }; }
  function surLaNeige(m) { return m.place === 'sol' || m.place === 'tete'; }
  function camera(t) {
    var i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    var a = CAM[i], b = CAM[i + 1], z = CAM[Math.max(0, i - 1)], c = CAM[Math.min(CAM.length - 1, i + 2)], d = b[0] - a[0], u = Math.min(1, (t - a[0]) / d), u2 = u * u, u3 = u2 * u, r = [];
    var pente = function (p, q, s, j) { if (p === q || q === s) return 0; var x = (q[j] - p[j]) / (q[0] - p[0]), y = (s[j] - q[j]) / (s[0] - q[0]); return x * y <= 0 ? 0 : 2 * x * y / (x + y); };
    for (var j = 1; j < 8; j++) r.push((2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * pente(z, a, b, j) * d + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * pente(a, b, c, j) * d);
    return r;
  }

  // ── LE GESTE ── de 0 (au repos) à 1 (au plus loin de sa course), rep après rep ; `lourd` : la rep qui fait tout sauter, plus lente à remonter
  function geste(m, t) {
    for (var i = 0; i < m.heures.length; i++) { var f = m.heures[i], d = i ? f - m.heures[i - 1] : f - m.leve, a = f - d; if (t > a && t <= f) { var u = (t - a) / d, der = i === m.heures.length - 1; return u < .42 ? doux(u / .42) : 1 - (der ? .5 * doux((u - .42) / .58) + .5 * Math.pow((u - .42) / .58, .8) : doux((u - .42) / .58)); } }
    return 0;
  }
  function tremble(m, t) { return t > m.saute - .95 && t < m.saute && m.gain !== 'charge' ? .05 * Math.sin(75 * t) * part(t, m.saute - .95, m.saute - .4) : 0; }
  // au sol : la charge gagnée monte une fois et retombe dans la neige ; les reps montent et redescendent, la dernière reste en l'air un instant
  function hauteur(m, t, bas, haut) {
    if (m.gain === 'charge') { if (t < m.leve) return bas; if (t < m.lache) { var e = haut - bas, mi = bas + e * .6; return lerp(lerp(bas, mi, doux(part(t, m.leve, m.leve + .5))), haut, doux(part(t, m.leve + .5, m.leve + 1))) - .4 * Math.sin(Math.PI * part(t, m.leve + .4, m.leve + .66)); } return chute(m, t, bas, haut); }
    if (t >= m.lache) return chute(m, t, bas, haut);
    var n = m.heures.length, f = m.heures[n - 1], av = n > 1 ? m.heures[n - 2] : m.leve;
    if (t > av) return lerp(bas, haut, t > f ? 1 : Math.pow(doux(part(t, av + .1, f)), .85)) + tremble(m, t);
    return lerp(bas, haut, geste(m, t));
  }
  function chute(m, t, bas, haut) { var c = t - m.lache, d = m.choc - m.lache; if (t < m.choc) return haut - (haut - bas) * c * c / d / d; var e = t - m.choc; return bas - .1 + (e < .34 ? Math.max(0, 32 * e * (.34 - e)) : 0); }

  // ── LES PARTICULES ── `ou` tire un point sur la pièce givrée
  function eclater(m, ou, n, quand, force, g, duree) { var L = [], i; for (i = 0; i < n; i++) { var p = ou(), a = h() * 6.28, f = force * (.3 + h()); L.push([m.x + p[0], p[1], m.z + p[2], .05 + .27 * h() * h() * h(), h(), h(), h() * 1.5, Math.cos(a) * f, (h() - .25) * f * 1.5, Math.sin(a) * f, quand + .1 * h()]); } return V(L, 1, 0xdfe6f2, { g: g || 24, dur: duree || 3.2 }); }
  function bouffees(m, ou, n, quand, f, e) { var L = [], i; for (i = 0; i < n; i++) { var p = ou(), a = h() * 6.28; L.push([m.x + p[0], p[1], m.z + p[2], 3 + 4 * h(), .5 + .5 * h(), h(), h(), Math.cos(a) * e * (.4 + h()), 1 + 3 * h(), Math.sin(a) * e * (.4 + h()), quand]); } V(L, 3, 0xc9d6ee, { f: f }); }
  function etincelles(m, ou, quand) { var L = [], i; for (i = 0; i < 170; i++) { var p = ou(), a = h() * 6.28, v = 2 + 11 * h(); L.push([m.x + p[0], p[1], m.z + p[2], .03 + .07 * h(), 1.2, h(), h(), (h() - .3) * 7, Math.cos(a) * v + 3, Math.sin(a) * v, quand]); } var o = V(L, 1, 0xff8a30, { g: 34, dur: .95 }); o.material.blending = THREE.AdditiveBlending; o.material.uniforms.c.value.multiplyScalar(5); }
  function vapeur(m, ou) { var L = [], i; for (i = 0; i < 90; i++) { var p = ou(); L.push([m.x + p[0], p[1], m.z + p[2], 2.4 + 2.6 * h(), .4 + .5 * h(), h(), h(), 1.2 * (h() - .2), 5 + 5 * h(), -.8 * h(), .28 + .2 * h()]); } return V(L, 2, 0xffb892, { f: 0 }); }

  // ── LE MATÉRIEL ──
  var fer, creux = [], fonte = [];
  function acier(gel, c, r) { return N.givrer(new THREE.MeshStandardMaterial({ color: c || 0x202227, metalness: .55, roughness: r || .45 }), { gel: gel === undefined ? .85 : gel }); }
  function poser(p, g, m, x, y, z) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  function bloc(p, l, y, e, a, b, c, m) { return poser(p, new THREE.BoxGeometry(l, y, e), m || fer, a, b, c); }
  function neigeSur(p, x0, x1, y, z, l, e, g) { return N.bourrelet(p, function (s) { return [lerp(x0, x1, s), y, z, 0, 1, 0, 0, 0, 1]; }, l, e, Math.max(12, Math.round(Math.abs(x1 - x0) * 6)), g || .3); }
  // la braise suit la pièce brûlante, et retombe avec l'aube
  function braise(m, t, A) { return 1.12 - .5 * part(t, m.coups[0] + 1, m.coups[0] + 12) - .3 * A; }
  // rien n'a monté : ce qui a été soulevé rougit au lever du soleil, juste avant la dernière phrase
  function rougir(t) { return COURT ? .92 * doux(part(t, AUBE + 1.6, AUBE + 3.4)) : 0; }
  function gelDe(L, v) { L.forEach(function (x) { if (x.gel) x.gel.uGel.value = v; }); }
  function groupe(m) { var g = new THREE.Group(); g.position.set(m.x, 0, m.z); S.add(g); return g; }
  function saute(m, t) { return part(t, m.saute - .04, m.saute + .14); }

  // la barre et ses disques, au sol, au banc ou debout
  function laBarre(m, k) {
    var B = N.barre(m.froids, m.gain === 'charge' ? m.chauds : [], { gel: 1, neige: 1, tour: .35, id: 'm' + k, garde: m.gain === 'charge' ? m.garde : undefined, revient: m.revient }), sol = surLaNeige(m), g = groupe(m), dernier = B.froids[0], date = null, d = m.froids[0], vap, r = Math.max.apply(null, [.5].concat(B.froids.concat(B.chauds).map(function (o) { return o.r; })));
    B.position.set(m.x, m.p.y, m.z); S.add(B); var bout = B.bout || 7.4;
    // les disques posent dans la neige : la barre est à la hauteur du plus grand, moins le creux
    var bas = sol ? Math.max(.75, r - .45) : m.p.y;
    if (!k && sol && FAITS.jour && dernier && dernier.r >= 1.6 && (m.gain !== 'charge' || m.garde > 0)) { var suiv = B.froids.filter(function (f) { return f.c === 1 && f.i === 1; })[0], r1 = suiv && suiv.r < dernier.r - .7 ? suiv.r + .02 : null; if (r1 || !suiv) { date = givreDate(r1 || .62, dernier.r - .07); date.position.x = dernier.x + dernier.ep / 2 + .012; B.add(date); } }
    m.date = !!date;
    // plus aucun gros disque pour la tenir pendant qu'on la recharge : deux cales
    if (sol && m.gain === 'charge' && m.cales) { var ca = new THREE.Mesh(Objets.cales(bas), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .5, roughness: .5 })); ca.castShadow = ca.receiveShadow = true; ca.position.y = bas; g.add(ca); }
    if (sol) { [1, -1].forEach(function (c) { creux.push([m.x + c * 7.05, m.z, .5, r * .85, .5]); }); if (m.gain === 'charge') { fonte.push([m.x + bout + .7, m.z + .15, 2.5, k], [m.x - bout - .7, m.z + .15, 2.3, k]); } }
    else {
      [5.4, -5.4].forEach(function (x) { bloc(g, .75, 14.4, .75, x, 7.1, -.9); bloc(g, .5, .25, 1.3, x, 13.87, -.1); bloc(g, .5, .9, .22, x, 14.2, .5); neigeSur(g, x - .36, x + .36, 14.3, -.9, .36, .45, x); });
      if (m.place === 'banc') { bloc(g, 3, .7, 12, 0, 4.4, 3.4); bloc(g, .7, 4.4, .7, 0, 2.1, -1); bloc(g, .7, 4.4, .7, 0, 2.1, 8); N.bourrelet(g, function (s) { return [0, 4.72, -2.5 + 11.8 * s, 0, 1, 0, 1, 0, 0]; }, 1.45, .75, 60, .4); }
      else { bloc(g, 11.5, .5, .6, 0, 1, -.9); neigeSur(g, -5, 5, 1.25, -.9, .3, .35, .8); }
    }
    var yb = sol ? bas + 1 : m.p.y + 1.2, zb = sol ? 0 : 2.4, ou = function () { var s = h() < .5 ? -1 : 1, disq = h() < .72 && r > .6, x = disq ? s * (6.7 + (bout - 6.6) * h()) : (h() - .5) * 13, a = h() * 6.28, q = disq ? r * Math.sqrt(h()) : .2; return [x, (m.gain === 'charge' || !sol ? yb : m.p.haut) + Math.cos(a) * q, zb + Math.sin(a) * q]; };
    eclater(m, ou, sol && m.gain === 'charge' ? 1500 : 2200, m.saute, sol ? 9 : 10, sol ? 28 : 20);
    if (!sol || m.gain !== 'charge') { bouffees(m, ou, 70, m.saute, .06, 6); m.heures.slice(0, -1).slice(-12).forEach(function (q) { eclater(m, function () { var s = h() < .5 ? -1 : 1; return [s * (6.8 + 1.4 * h()), (sol ? bas : m.p.y) + 2 * h(), zb + (h() - .5) * 4]; }, 50, q, 2, 22, 1.5); }); }
    if (sol) { var ici2 = function () { return [(h() < .5 ? -1 : 1) * (7.3 + (h() - .5) * 1.6), .15, (h() - .5) * 2.4]; }; eclater(m, ici2, 1200, m.choc, 13, 38, 2.2); bouffees(m, ici2, 90, m.choc, .07, 6); }
    m.coups.forEach(function (c, i) { var o = B.chauds[i] || B.chauds[0]; etincelles(m, function () { var s = h() < .5 ? -1 : 1, a = h() * 6.28; return [s * (Math.abs(o.x) + .3), (sol ? bas : m.p.y) + Math.cos(a) * o.r, Math.sin(a) * o.r]; }, c); });
    if (m.gain === 'charge') { vap = vapeur(m, function () { return [(h() < .75 ? 1 : -1) * (bout + .1 + (h() - .4) * 1.3), (sol ? .2 : m.p.y - 1) + 1.4 * h(), (h() - .5) * 1.5]; }); }
    return function (t, A) {
      var b = saute(m, t), y, z = 0, f, c0 = m.coups[0];
      if (sol) { y = hauteur(m, t, bas, m.p.haut); f = m.gain === 'charge' ? .35 * Math.sin(Math.PI * part(t, m.leve, m.leve + .5)) : .3 * part(y, bas, bas + 2) * b; if (t > m.choc) f = .5 * Math.exp(-5 * (t - m.choc)) * Math.cos(28 * (t - m.choc)); }
      else { var so = doux(part(t, m.leve - .55, m.leve - .1)) * (1 - doux(part(t, m.a - 1, m.a))), q = geste(m, t); y = m.p.y + .7 * so - m.p.profond * q + tremble(m, t); z = 2.5 * so; f = lerp(.12, .35, b) + (t > m.saute ? .35 * Math.exp(-4 * (t - m.saute)) * Math.cos(24 * (t - m.saute)) : 0); }
      B.position.set(m.x, y, m.z + z); flechir(B, m.froids.length ? f : f * .3);
      B.caps.forEach(function (x) { x.visible = b < .3; }); gelDe(B.mats.concat(B.froids.map(function (x) { return x.m; })), lerp(1, .1, b));
      if (date) { date.material.opacity = 1 - part(t, m.saute - .02, m.saute + .1); date.visible = b < .95; }
      if (m.gain !== 'charge') { B.froids.forEach(function (x) { x.m.gel.uChaud.value = rougir(t); }); return null; }
      B.froids.forEach(function (o) { if (o.sort < 0) return; var u = part(t, m.retrait + PAS_SORTIE * o.sort, m.retrait + PAS_SORTIE * o.sort + SORTIE), x = 24 * u * u; o.T.visible = u < 1; o.T.position.x = o.x + o.c * x; o.T.rotation.x = .35 + o.i * .8 - 2 * u * u; });
      B.caps.forEach(function (q) { if (q.f && q.f.sort >= 0) { q.visible = q.visible && q.f.T.visible; q.position.x = q.f.T.position.x - q.f.x; } });
      B.chauds.forEach(function (o) { var H = m.coups[Math.min(o.i, m.coups.length - 1)], u = part(t, H - 1.05, H), e = 1 - Math.pow(u, 2.1), x = t > H ? .07 * Math.exp(-9 * (t - H)) * Math.abs(Math.sin(26 * (t - H))) : 0; o.T.visible = t > H - 1.05; o.T.position.x = o.x + o.c * (24 * e + x); o.T.rotation.x = o.i * 1.1 + 6 * e; if (!o.revient) o.m.gel.uChaud.value = braise(m, t, A); });
      B.colliers.forEach(function (o) { var H = m.coups[m.coups.length - 1], u = part(t, H + .15, H + .65); o.k.visible = u > 0; o.k.position.x = o.x + o.c * 9 * Math.pow(1 - u, 2); });
      vap.material.uniforms.f.value = .17 * part(t, c0, c0 + .6) * (1 - part(t, m.leve + .8, m.leve + 2)) * (1 - A);
      var u1 = Math.pow(part(t, c0 - 1.05, c0), 2.1); return { on: t > c0 - 1.05, x: m.x + bout + 1.4 + 24 * (1 - u1), y: y - .8, z: m.z + z + 2.2, x2: m.x - bout - 1.8 - 24 * (1 - u1), f: Math.pow(braise(m, t, A), 2), a: c0 };
    };
  }
  function flechir(B, f) { B.fl.x = f; B.froids.concat(B.chauds).forEach(function (o) { o.T.position.y = f * (64 - o.x * o.x) / 81; }); B.caps.forEach(function (c) { if (c.mx === undefined) { c.geometry.computeBoundingBox(); var b = c.geometry.boundingBox; c.mx = (b.min.x + b.max.x) / 2; } c.position.y = f * (64 - c.mx * c.mx) / 81 - (Math.abs(c.mx) < 3 ? .06 * Math.abs(f) : 0); }); }
  // la date de départ, écrite au doigt dans le givre du plus gros disque
  function givreDate(r1, r2) {
    var n = 1024, c = document.createElement('canvas'), x = c.getContext('2d'), Q = n / 2, i, A, T = FAITS.jour.toUpperCase(), rt, w, taille = .34; c.width = c.height = n; x.translate(Q, Q); x.beginPath(); x.arc(0, 0, Q - 4, 0, 7); x.arc(0, 0, Q * r1 / r2, 0, 7, true); x.fillStyle = '#dfeaf8'; x.fill(); x.globalCompositeOperation = 'destination-out';
    taille = Math.min(.34, (1 - r1 / r2) * .74); rt = Q * (r1 / r2 + 1) / 2 - Q * taille * .34; x.font = '800 ' + Math.round(Q * taille) + 'px "Barlow Condensed"'; x.textAlign = 'center'; x.lineWidth = Q * .012; { var arc = T.split('').reduce(function (s, k) { return s + (x.measureText(k).width + Q * .03) / rt * .93; }, 0), k0 = Math.min(1, 2.3 / arc); taille *= k0; x.font = '800 ' + Math.round(Q * taille) + 'px "Barlow Condensed"'; rt = Q * (r1 / r2 + 1) / 2 - Q * taille * .34; } x.lineJoin = 'round'; w = T.split('').map(function (k) { return (x.measureText(k).width + Q * .03) / rt * .93; }); A = -w.reduce(function (a, b) { return a + b; }, 0) / 2;
    T.split('').forEach(function (k, i) { x.save(); x.rotate(A + w[i] / 2); x.translate(0, -rt); x.fillText(k, 0, 0); x.strokeText(k, 0, 0); x.restore(); A += w[i]; });
    var g = x.getImageData(0, 0, n, n), D = g.data; for (i = 0; i < n * n; i++) { if (!D[4 * i + 3]) continue; var a = i % n / n, b = (i / n | 0) / n, v = N.br(a * 1.3, b * 1.3), z = N.h(), l = (N.br(a * 7, b * 7) * .55 + N.br(a * 3.1 + b + .4, b * 5.3 - a) * .45 - .5) * 2.2; D[4 * i] = 170 + 70 * v + 95 * l + 30 * z; D[4 * i + 1] = 184 + 60 * v + 85 * l + 28 * z; D[4 * i + 2] = 205 + 42 * v + 70 * l + 24 * z; D[4 * i + 3] *= Math.max(0, Math.min(1, .86 + l * 1.1 + (v - .5) * .8)); } x.putImageData(g, 0, 0);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(2 * r2, 2 * r2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .75, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  function gravure(textes, W, H2, taille) { var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H2 * textes.length; x.font = '800 ' + taille + 'px "Barlow Condensed"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e9edf3'; textes.forEach(function (s, i) { x.fillText(s, W / 2, H2 * (i + .54), W * .92); }); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

  // les haltères : la paire d'avant reste dans la neige, celle d'aujourd'hui tombe à côté, brûlante, et monte
  function lesHalteres(m, k) {
    var nb = m.paire ? 2 : 1, g = groupe(m), F = [], C = [], vap;
    function un(kg, chaud) {
      var o = new THREE.Group(), r = m.boule ? corpsDHaltere(kg) * .82 : corpsDHaltere(kg), mt = N.givrer(new THREE.MeshStandardMaterial({ color: 0x1c1e22, metalness: .35, roughness: .5 }), { gel: chaud ? 0 : 1, chaud: chaud ? 1 : 0, rayon: r }), ma = acier(chaud ? 0 : .6, 0x9a9fa8, .32), l = 1.5; o.r = r * .87; o.mats = [mt, ma]; o.chaud = mt;
      var t = new THREE.MeshBasicMaterial({ map: gravure([m.dit(kg)], 256, 160, 104), transparent: true, depthWrite: false, color: chaud ? 0x331106 : 0xaab4c4 });
      if (m.boule) {   // une kettlebell : la boule et son anse
        poser(o, new THREE.SphereGeometry(r, 40, 28), mt); var a = poser(o, new THREE.TorusGeometry(r * .62, r * .17, 16, 40, Math.PI), ma, 0, r * .82, 0); a.scale.y = 1.25; var e = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.05, r * .66), t); e.position.z = r + .01; o.add(e); o.r = r * .94; o.haut = r;
      } else {
        [1, -1].forEach(function (c) { var q = poser(o, new THREE.CylinderGeometry(r, r, r * 1.25, 6, 1).rotateY(Math.PI / 6), mt, 0, 0, c * (l + r * .62)); q.rotation.x = Math.PI / 2; if (c > 0) { var e = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.3, r * .82), t); e.position.z = l + r * 1.26; o.add(e); } });
        var b = poser(o, new THREE.CylinderGeometry(.21, .21, l * 2.1, 18), ma); b.rotation.x = Math.PI / 2; o.haut = r * .87;
      }
      if (!chaud) { o.cap = [m.boule ? neigeSur(o, -r * .5, r * .5, r * .84, 0, r * .5, .35, k) : null].filter(Boolean); if (!m.boule) [1, -1].forEach(function (c) { o.cap.push(neigeSur(o, -r * .52, r * .52, r * .86, c * (l + r * .62), r * .58, .42, k + c)); }); }
      g.add(o); return o;
    }
    var gagne = m.gain === 'charge', kgF = gagne ? m.kgAvant : m.kg; for (var i = 0; i < nb; i++) { F.push(un(kgF, false)); if (gagne) C.push(un(m.kg, true)); }
    var ex = nb > 1 ? 2.5 : 0, r = F[0].r, long = function (kg) { return m.boule ? corpsDHaltere(kg) : 1.5 + 1.25 * corpsDHaltere(kg); }, derriere = 2.4 - long(m.kg) - long(kgF) - .8; F.forEach(function (o, i) { o.x0 = (i * 2 - 1) * ex * (nb > 1 ? 1 : 0); o.z0 = gagne ? derriere : 0; o.position.set(o.x0, r - .35, o.z0); o.rotation.y = .16 * (i ? -1 : 1); }); C.forEach(function (o, i) { o.x0 = (i * 2 - 1) * (nb > 1 ? ex + .15 : 0); o.z0 = 2.4; o.rotation.y = -.1 * (i ? -1 : 1); });
    var A2 = gagne ? C : F, haut = hautDe(m), bas = A2[0].r - .35; A2.forEach(function (o) { creux.push([m.x + o.x0, o.z0, r * 1.2, r * 2.6, .4]); if (gagne) fonte.push([m.x + o.x0, o.z0, 3.1, k]); });
    var ou = function () { var o = A2[h() * nb | 0], a = h() * 6.28, q = o.r * (.6 + .4 * h()); return [o.x0 + Math.cos(a) * q, (gagne ? 2 : haut) + Math.sin(a) * q, o.z0 + (h() - .5) * 5]; }, terre = function () { var o = A2[h() * nb | 0]; return [o.x0 + (h() - .5) * 2, .15, o.z0 + (h() - .5) * 4]; };
    eclater(m, ou, 1700, m.saute, 9, 26); bouffees(m, ou, 60, m.saute, .05, 6); eclater(m, terre, 1000, m.choc, 12, 38, 2.2); bouffees(m, terre, 80, m.choc, .06, 6); m.heures.slice(0, -1).slice(-12).forEach(function (q) { eclater(m, terre, 45, q, 3, 26, 1.3); });
    if (gagne) { etincelles(m, terre, m.coups[0]); eclater(m, terre, 700, m.coups[0], 9, 38, 1.8); vap = vapeur(m, function () { var p = terre(); p[1] = .3 + 1.6 * h(); return p; }); }
    return function (t, A) {
      var b = saute(m, t), y = hauteur(m, t, bas, haut), c0 = m.coups[0];
      if (!gagne) { F.forEach(function (o, i) { o.position.y = y; o.rotation.z = .05 * (i ? -1 : 1) * part(y, bas, haut); o.cap.forEach(function (x) { x.visible = b < .3; }); gelDe(o.mats, lerp(1, .12, b)); o.chaud.gel.uChaud.value = rougir(t); }); return null; }
      var ch = braise(m, t, A), e = t < c0 ? 26 * (1 - Math.pow(part(t, c0 - .9, c0), 2)) : 0, sec = t > c0 && t < c0 + .3 ? 12 * (t - c0) * (c0 + .3 - t) : 0;
      C.forEach(function (o) { o.visible = t > c0 - .9; o.position.set(o.x0, y + e + sec, o.z0); o.rotation.x = e * .05; o.chaud.gel.uChaud.value = ch * .8; });
      vap.material.uniforms.f.value = .13 * part(t, c0, c0 + .6) * (1 - part(t, m.leve + .8, m.leve + 2)) * (1 - A);
      return { on: t > c0 - .9, x: m.x + 1, y: y + e + 1.6, z: m.z + 5.5, x2: m.x - 1.5, f: ch * ch, a: c0 };
    };
  }

  // la machine : sa pile de plaques, sa goupille
  function laMachine(m, k) {
    var g = groupe(m), kg = m.pile.kg, n = kg.length, i0 = m.pile.i0, i1 = m.gain === 'charge' ? m.pile.i1 : m.pile.i0, ep = plaque(m).ep, L = [], mt, y0 = .7, sommet = y0 + n * ep, vap, caps = []; g.rotation.y = .2;
    [-3.4, 3.4].forEach(function (x) { bloc(g, .8, 21, 1.1, x, 10.5, -.3); }); bloc(g, 8.6, 1, 1.6, 0, 21, -.3); neigeSur(g, -4.1, 4.1, 21.5, -.3, .75, .85, .4); bloc(g, 9, .7, 3.4, 0, .3, 0); neigeSur(g, -4.3, 4.3, .62, 1.35, .5, .4, .9);
    [-1.5, 1.5].forEach(function (x) { poser(g, new THREE.CylinderGeometry(.14, .14, 20, 12), acier(.35, 0xa7acb5, .3), x, 10.6, 0); }); var cable = poser(g, new THREE.CylinderGeometry(.09, .09, 1, 8), acier(.2, 0x111214), 0, 0, 0), tige = poser(g, new THREE.CylinderGeometry(.24, .24, 1.6, 14), acier(.5, 0x9ca1aa, .3), 0, 0, 0);
    var atlas = gravure(kg.map(function (x) { return m.dit(x); }), 256, 64, 56); kg.forEach(function (q, i) {   // i : de la plus légère, en haut
      var ch = i > i0 && i <= i1, o = new THREE.Group(); mt = N.givrer(new THREE.MeshStandardMaterial({ color: 0x1d1f24, metalness: .6, roughness: .42 }), { gel: ch ? .9 : 1, chaud: 0, rayon: 3 }); poser(o, new THREE.BoxGeometry(5.2, ep * .93, 2.1), mt); var u = new THREE.PlaneGeometry(ep * 3.4, ep * .85), uv = u.attributes.uv; for (var v = 0; v < 4; v++) uv.setY(v, 1 - (i + 1 - uv.getY(v)) / n); var e = new THREE.Mesh(u, new THREE.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false, color: 0x9fb0c8 })); e.position.set(-1.5, 0, 1.07); o.add(e);
      var trou = new THREE.Mesh(new THREE.CircleGeometry(ep * .17, 14), new THREE.MeshBasicMaterial({ color: 0x020203 })); trou.position.set(0, 0, 1.06); o.add(trou); o.y0 = sommet - (i + .5) * ep; o.position.y = o.y0; o.m = mt; o.e = e; o.ch = ch; g.add(o); L.push(o); });
    caps.push(neigeSur(g, -2.55, 2.55, sommet, 0, .98, .6, .2)); var chaudG = N.givrer(new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: .4, roughness: .4 }), { gel: 0, chaud: 1, rayon: 1 }), goup = new THREE.Group(); var ax = poser(goup, new THREE.CylinderGeometry(.13, .13, 1.6, 12), chaudG, 0, 0, .2); ax.rotation.x = Math.PI / 2; poser(goup, new THREE.SphereGeometry(.42, 20, 14), chaudG, 0, 0, 1.15); g.add(goup);
    var yd = L[i1].y0, ou = function () { return [(h() - .5) * 5.4, yd + h() * (sommet - yd) + 4, (h() - .3) * 2.2]; }; eclater(m, ou, 2000, m.saute, 10, 22); bouffees(m, ou, 60, m.saute, .05, 6); m.heures.slice(0, -1).slice(-12).forEach(function (q) { eclater(m, function () { return [(h() - .5) * 5.2, yd, 1.1]; }, 50, q, 3, 24, 1.3); });
    if (m.gain === 'charge') { fonte.push([m.x, m.z + 2.2, 3.4, k]); etincelles(m, function () { return [0, yd, 1.4]; }, m.coups[0]); vap = vapeur(m, function () { return [(h() - .5) * 5, L[Math.min(n - 1, i1)].y0 + h() * 1.4, 1.2]; }); }
    return function (t, A) {
      var gagne = m.gain === 'charge', c0 = m.coups[0], b = saute(m, t), l, haut = 4.6, nb = m.heures.length;
      if (gagne) l = t < m.lache ? haut * doux(part(t, m.leve, m.leve + 1)) : haut * (1 - Math.pow(part(t, m.lache, m.choc), 2)); else l = t > m.heures[nb - 1] ? haut * (1 - doux(part(t, m.lache, m.a))) : t > (nb > 1 ? m.heures[nb - 2] : m.leve) ? haut * Math.pow(doux(part(t, nb > 1 ? m.heures[nb - 2] : m.leve, m.heures[nb - 1])), .85) : haut * geste(m, t); l += tremble(m, t);
      var ou1 = gagne ? doux(part(t, c0 - .35, c0)) : 0, ys = lerp(L[i0].y0, L[i1].y0, ou1), sort = gagne ? Math.sin(Math.PI * part(t, c0 - .6, c0)) * 2.4 : 0; goup.position.set(0, ys + l, 1 + sort); chaudG.gel.uChaud.value = gagne ? braise(m, t, A) * part(t, c0 - 1.1, c0 - .5) : .0 + .7 * b * (1 - A);
      L.forEach(function (o, i) { var pris = i <= i1; o.position.y = o.y0 + (pris ? l : 0); if (o.ch) { var v = part(t, c0 + .06 * (i - i0), c0 + .06 * (i - i0) + .35); o.m.gel.uChaud.value = v * braise(m, t, A) * .72; o.m.gel.uGel.value = .9 * (1 - v); o.e.material.color.setHex(v > .3 ? 0x2a0d04 : 0x9fb0c8); } else { o.m.gel.uGel.value = pris ? lerp(1, .12, b) : 1; o.m.gel.uChaud.value = pris ? rougir(t) : 0; } });
      caps[0].visible = b < .3; caps[0].position.y = l; tige.position.y = sommet + l + .8; var yc = sommet + l + 1.6; cable.position.y = (yc + 21) / 2; cable.scale.y = 21 - yc;
      if (!gagne) return null; vap.material.uniforms.f.value = .13 * part(t, c0, c0 + .6) * (1 - part(t, m.leve + .8, m.leve + 2)) * (1 - A); return { on: t > c0 - .6, x: m.x + 2, y: ys + l, z: m.z + 5.4, x2: m.x - 2, f: Math.pow(braise(m, t, A), 2) * .8, a: c0 };
    };
  }

  // LES POMPES (26 et 27/12/2026, Aurélien : « garde juste les traces de main ») : deux mains dans la neige, rien d'autre. Chaque rep les creuse un peu plus ; à la dernière, la
  // neige saute et on voit le sol. `MAIN` : où la main se pose (de chaque côté, vers l'avant) et sa taille.
  var MAIN = [2.7, 0, 1.75], CREUX = { bord: 1.35, debut: 1, fin: .8, sol: .7 };
  function contourDeMain(c) {   // vue de dessus, les doigts vers l'avant, le pouce vers l'autre main
    var P = [[-.3, -.62], [-.44, -.34]], F = [[-.46, -.08, .92, .5, .11], [-.32, .42, .2, .62, .095], [-.09, .5, .05, .72, .1], [.14, .47, -.1, .64, .095], [.35, .34, -.3, .46, .085]];
    F.forEach(function (f) { var u = [-Math.sin(f[2]), Math.cos(f[2])], v = [Math.cos(f[2]), Math.sin(f[2])], w = f[4]; P.push([f[0] - v[0] * w, f[1] - v[1] * w]);
      for (var i = 0; i <= 6; i++) { var a = Math.PI * (1 - i / 6), x = Math.cos(a) * w, y = f[3] + Math.sin(a) * w; P.push([f[0] + v[0] * x + u[0] * y, f[1] + v[1] * x + u[1] * y]); } P.push([f[0] + v[0] * w, f[1] + v[1] * w]); });
    return P.concat([[.45, -.1], [.38, -.5], [.2, -.7], [-.12, -.72]]).map(function (p) { return new THREE.Vector2(c * (MAIN[0] + p[0] * MAIN[2]), -(MAIN[1] + p[1] * MAIN[2])); });
  }
  function blanche(g) { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }
  // la neige autour des mains : plate au milieu, percée des deux mains, elle rejoint le sol en pente douce
  function neigeDesMains(p) {
    var n = 120, m = 14, i, j, s = new THREE.Shape(), P = [], I = [], tour = function (i) { var a = i / n * 6.2832; return [Math.cos(a), Math.sin(a), 1 + .22 * (N.br(Math.cos(a) * .3 + .5, Math.sin(a) * .3 + .5) - .5)]; };
    for (i = 0; i <= n; i++) { var q = tour(i); s[i ? 'lineTo' : 'moveTo'](q[0] * 5.6 * q[2], q[1] * 3.6 * q[2]); }
    [1, -1].forEach(function (c) { s.holes.push(new THREE.Path(contourDeMain(c))); poser(p, blanche(new THREE.ExtrudeGeometry(new THREE.Shape(contourDeMain(c)), { depth: CREUX.bord, bevelEnabled: false }).rotateX(-Math.PI / 2)), [new THREE.MeshBasicMaterial({ visible: false }), bords()], 0, 0, 0); });
    poser(p, blanche(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2)), N.matNeige(), 0, CREUX.bord, 0);
    for (j = 0; j <= m; j++) for (i = 0; i <= n; i++) { var u = j / m, k = tour(i), e = 1 + 2.6 * u; P.push(k[0] * 5.6 * k[2] * e, CREUX.bord - 1.7 * doux(u), -k[1] * 3.6 * k[2] * e); if (i < n && j < m) { var a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); poser(p, blanche(g), N.matNeige(), 0, 0, 0);
  }
  function bords() { return new THREE.MeshStandardMaterial({ color: 0xb9c8de, roughness: .9, side: THREE.BackSide }); }
  function lesMains(p, mat, y) { var G2 = new THREE.Group(); [1, -1].forEach(function (c) { poser(G2, blanche(new THREE.ShapeGeometry(new THREE.Shape(contourDeMain(c))).rotateX(-Math.PI / 2)), mat, 0, 0, 0); }); G2.position.y = y; p.add(G2); return G2; }

  // le poids du corps : la barre de traction, les barres parallèles, ou le tapis sous la neige ; le lest pend au milieu
  function leCorps(m, k) {
    var g = groupe(m), Y = m.p.y, caps = [], glacons = [], lest = null, nu = new THREE.MeshStandardMaterial({ color: 0x8f959e, metalness: 1, roughness: .33 }), prises = [], vap, mb = acier(.95, 0x23262b, .4), gommes = null, neuve = null, i;
    var mains = m.place === 'mains', buste = m.place === 'buste', T0 = mains ? [8.4, 4.6] : buste ? [7.4, 13.5] : [12, 7];   // ce que la neige couvre : largeur, profondeur ; un buste se redresse dans la longueur du tapis
    if (mains) {
      gommes = N.givrer(new THREE.MeshStandardMaterial({ color: 0x17181b, metalness: .1, roughness: .8 }), { gel: 0 }); prises = [[-MAIN[0], CREUX.bord, MAIN[1]], [MAIN[0], CREUX.bord, MAIN[1]]];
      neigeDesMains(g); lesMains(g, gommes, CREUX.sol); neuve = lesMains(g, N.matNeige(), CREUX.debut);
    } else if (buste || m.place === 'tapis') {
      gommes = N.givrer(new THREE.MeshStandardMaterial({ color: 0x17181b, metalness: .1, roughness: .8 }), { gel: 1 }); bloc(g, T0[0], .3, T0[1], 0, .5, 0, gommes); prises = [[-2.4, .7, 1], [2.4, .7, 1]];
      for (i = 0; i < T0[1] / 1.4; i++) caps.push(neigeSur(g, .1 - T0[0] / 2, T0[0] / 2 - .1, .6, .7 - T0[1] / 2 + i * 1.4, .85, .75, i * .7));
    } else {
      var haut = Y + 1.5, zs = m.place === 'dips' ? [-2.6, 2.6] : [0]; zs.forEach(function (z, q) {
        [-6.6, 6.6].forEach(function (x) { poser(g, new THREE.CylinderGeometry(.42, .42, haut, 20), fer, x, haut / 2 - .75, z); caps.push(neigeSur(g, x - .4, x + .4, haut - .75, z, .42, .7, x + q)); });
        var tube = function (a, b, mt) { var o = poser(g, new THREE.CylinderGeometry(.17, .17, b - a, 24).rotateZ(Math.PI / 2), mt, (a + b) / 2, Y, z); return o; }, pr = m.place === 'dips' ? [[-1, 1]] : [[-3.4, -1.7], [1.7, 3.4]], x0 = -6.6; pr.concat([[6.6, 6.6]]).forEach(function (p) { if (p[0] > x0) { tube(x0, p[0], mb); caps.push(neigeSur(g, x0 + .3, p[0] - .1, Y + .12, z, .2, .42, x0 + q)); } if (p[1] > p[0]) { tube(p[0], p[1], nu); prises.push([(p[0] + p[1]) / 2, Y, z]); } x0 = p[1]; });
        var gl = new THREE.MeshPhysicalMaterial({ color: 0xcfe4ff, roughness: .12, transparent: true, opacity: .62, envMapIntensity: 3 }); for (var x = -6.1; x < 6.2; x += .24 + .5 * h()) { if (pr.some(function (p) { return x > p[0] - .2 && x < p[1] + .2; })) continue; var l = .35 + 1.7 * h() * h(), o = new THREE.Mesh(new THREE.ConeGeometry(.045 + .05 * l, l, 8).rotateX(Math.PI), gl); o.position.set(x, Y - .13 - l / 2, z); g.add(o); glacons.push(o); }
      });
    }
    // le lest : des disques à la chaîne, ou à plat sur le tapis ; pour un buste, là où on les tient, contre la poitrine ; aux pompes, derrière les mains
    var yl = mains ? CREUX.bord + .15 : gommes ? .95 : Y - 5.2;
    if (m.lest) { lest = new THREE.Group(); var x1 = 0; if (gommes) lest.rotation.x = -Math.PI / 2; else poser(lest, new THREE.CylinderGeometry(.09, .09, 5, 8), acier(.4, 0x8a8f98, .35), 0, -2.4, 0); lest.p = []; m.froids.concat(m.gain === 'charge' ? m.chauds : []).forEach(function (q, j) { var ch = j >= m.froids.length, T = Objets.TAILLE[q], mt = N.givrer(N.cloner(Objets.fonteMoulee(q, ch)), { gel: ch ? 0 : 1, chaud: ch ? 1 : 0, rayon: T[0] }), o = poser(lest, Objets.corpsDe(q), mt, 0, gommes ? 0 : -5.2, x1 + T[1] / 2); o.rotation.x = Math.PI / 2; o.zf = o.position.z; o.m = mt; o.ch = ch; o.j = j - m.froids.length; lest.p.push(o); x1 += T[1] + .02; }); lest.position.set(0, gommes ? yl : Y, mains ? -3.3 : 0); g.add(lest); }
    var ou = function () { if (gommes) return [(h() - .5) * T0[0], .8, (h() - .5) * T0[1]]; var z = prises[h() * prises.length | 0][2]; return [(h() - .5) * 13, Y + .2 - h() * .8, z]; }; eclater(m, ou, 2000, m.saute, gommes ? 13 : 7, gommes ? 30 : 24); bouffees(m, ou, 80, m.saute, .06, 6);
    m.heures.slice(0, -1).slice(-14).forEach(function (q) { eclater(m, function () { var p = prises[h() * prises.length | 0]; return [p[0] + (h() - .5) * 1.8, p[1] - .1, p[2] + (h() - .5) * .5]; }, gommes ? 130 : 90, q, gommes ? 7 : 2, 26, 2); });
    if (lest && m.gain === 'charge') { etincelles(m, function () { return gommes ? [(h() - .5) * 3, yl + .5, lest.position.z + (h() - .5) * 3] : [0, yl, lest.p[lest.p.length - 1].zf]; }, m.coups[0]); vap = vapeur(m, function () { return [(h() - .5) * 1.6, yl - .4 + 1.4 * h(), lest.position.z + 1]; }); }
    return function (t, A) {
      var b = saute(m, t), q = geste(m, t), c0 = m.coups[0], cou = 0; m.heures.forEach(function (x) { if (t > x) cou += .09 * Math.exp(-7 * (t - x)) * Math.sin(38 * (t - x)); }); g.position.y = gommes ? 0 : cou + tremble(m, t) - .1 * q; g.rotation.z = gommes ? 0 : .004 * Math.sin(t * 5) * q;
      // sous le tapis, chaque rep chasse un peu de neige
      var faites = m.heures.filter(function (x) { return t >= x; }).length / m.heures.length; caps.forEach(function (c, i) { c.visible = b < .3; if (gommes) c.scale.y = 1 - .75 * faites; }); glacons.forEach(function (c) { c.visible = b < .3; }); if (neuve) { gommes.gel.uChaud.value = .7 * rougir(t); neuve.position.y = lerp(lerp(CREUX.debut, CREUX.fin, faites), .4, b); } else gelDe([gommes || mb], lerp(1, .15, Math.max(b, gommes ? faites * .9 : 0)));
      if (!lest) return null;
      // un buste : le disque quitte le tapis, tenu contre la poitrine, et chaque rep le redresse
      if (buste) { var tenu = doux(part(t, m.leve - .55, m.leve - .1)) * (1 - doux(part(t, m.a - 1, m.a))); lest.position.set(0, yl + 1.7 * tenu + 2.5 * q, 1.6 * q - 1.4); lest.rotation.x = .85 * q - Math.PI / 2; }
      if (!gommes) lest.rotation.z = .1 * Math.sin(t * 3.1) * Math.exp(-.2 * Math.max(0, t - m.saute)); lest.p.forEach(function (o) { if (!o.ch) { o.m.gel.uGel.value = lerp(1, .12, b); o.m.gel.uChaud.value = rougir(t); return; } var H = m.coups[Math.min(o.j, m.coups.length - 1)]; o.visible = t > H - 1; o.position.z = o.zf + 22 * (1 - Math.pow(part(t, H - 1, H), 2.1)); o.m.gel.uChaud.value = braise(m, t, A); }); if (m.gain !== 'charge') return null;
      vap.material.uniforms.f.value = .13 * part(t, c0, c0 + .6) * (1 - part(t, m.leve + .8, m.leve + 2)) * (1 - A); return { on: t > c0 - 1, x: m.x + 1.5, y: yl + .2 + (gommes ? 2 : 0), z: m.z + 4 + 22 * (1 - Math.pow(part(t, c0 - 1, c0), 2.1)), x2: m.x - 1.5, f: Math.pow(braise(m, t, A), 2) * .8, a: c0 };
    };
  }

  // ── LA SCÈNE ──
  var G = {}, FAIRE = [], C1, C2, TX = document.createElement('canvas'), tx, dit = '';
  function creer(canvas, etape) {
    C1 = new THREE.Color(); C2 = new THREE.Color(); N.creer(canvas); S = N.S; K.R = N.R; var L = [], i;
    var taches = [function () {
      G.ciel = N.ciel({ haut: 0x050a18, bas: 0x16233c, etoiles: .8, lueur: 0xffa25a, soleil: [-43, 4, -17] }); S.fog = new THREE.FogExp2(0x101a2c, .0062); fer = acier(.85); aube(0, true);
      N.salle(-75, 30); M.forEach(function (m, k) { N.lampadaire(m.x - 13.5, m.z - 26, k % 2 ? 31 : 40, 0xffb469); });
      G.lampe = N.soleil(0xffc890, 2.6, -16, 34, 14, 24, 0, 0, 0); G.nuit = N.soleil(0x6b93e6, .95, 20, 18, -24); G.sol = N.soleil(0xffa468, 0, -60, 14, -18, 34, -14, 0, 0); G.ciels = N.soleil(0x7fa0dd, 0, 14, 24, 26); G.sol.shadow.autoUpdate = false; G.p1 = N.point(0xff5a14, 0, 0, 0, 0); G.p2 = N.point(0xff5a14, 0, 0, 0, 0);
      for (i = 0; i < 1500; i++) L.push([-80 + 115 * h(), 34 * h(), -50 + 66 * h(), .05 + .09 * h() * h(), .35 + .65 * h(), h(), 0, .35 * (h() - .3), 1.6 + 1.6 * h(), 0, 0]); G.neige = V(L, 0, 0x9fb4d2);
    }].concat(M.map(function (m, k) { return function () { m.dit = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); }; FAIRE.push({ barre: laBarre, halteres: lesHalteres, machine: laMachine, corps: leCorps }[m.genre](m, k)); }; }), [function () {

      N.sol({ autour: M.map(function (m) { return m.x; }), creux: creux, fonte: fonte }); tx = new THREE.CanvasTexture(TX); tx.premultiplyAlpha = false; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter;
    }]);
    return taches.reduce(function (p, f, i) { return p.then(f).then(function () { if (etape) etape((i + 1) / (taches.length + 1)); return new Promise(function (r) { setTimeout(r, 0); }); }); }, Promise.resolve());
  }
  function mel(c, a, b, k) { c.copy(C1.set(a)).lerp(C2.set(b), k); }
  // les reflets suivent l'aube, par paliers : les refaire à chaque image coûterait trop cher
  function aube(A, force) { var q = Math.round(A * 14) / 14; if (!force && q === aube.q) return; aube.q = q; N.reflets(C1.set(0x0a1428).lerp(C2.set(0x35558c), q).getHex(), C1.set(0x1c2a42).lerp(C2.set(0xd98a66), q).getHex(), [[-20, 22, 10, 14, 8, 0xffc27a, 9 * (1 - .8 * q)], [25, 10, -20, 10, 30, 0x6f9cff, 1.6], [-40, 5, -14, 16, 10, 0xffb066, 14 * q]]); }
  function scene(t) {
    N.U.t.value = t; var A = doux(part(t, COURT ? ENTREE - .5 : AUBE, COURT ? AUBE + 1 : AUBE + 4.7)), c = G.ciel.material.uniforms, m = M[0], i, cx; mel(c.a.value, 0x050a18, 0x24406f, A); mel(c.z.value, 0x16233c, 0xe08a5c, A); c.f.value = .45 * A; c.e.value = .8 * (1 - part(A, 0, .6)); c.s.value.set(-43, lerp(-3, 4.2, A), -20).normalize(); mel(S.fog.color, 0x101a2c, 0xb77f70, A); S.fog.density = lerp(.0062, .0045, A); aube(A);
    for (i = 1, cx = M[0].x + 1; i < M.length; i++) { cx = lerp(cx, M[i].x + 1, doux(part(t, M[i].de - .5, M[i].de + .5))); if (t > M[i].de - .3) m = M[i]; } cx = lerp(cx, M.length > 1 ? -14 : 2, doux(part(t, AUBE + .3, AUBE + 3.3)));
    var F = FAIRE.map(function (f) { return f(t, A); }), y = m.genre === 'barre' && surLaNeige(m) ? hauteur(m, t, 1.5, m.p.haut) : 6;
    G.lampe.position.set(cx - 18, 34, 14); G.lampe.target.position.set(cx, Math.max(0, y - 4), 0); G.lampe.intensity = 2.7 * (1 - .93 * A); G.nuit.intensity = .95 * (1 - .6 * A); G.sol.intensity = 3.7 * A; G.sol.position.x = cx - 46; G.sol.target.position.x = cx; G.sol.shadow.autoUpdate = A > .01; G.lampe.shadow.autoUpdate = A < .99; G.ciels.intensity = 1.1 * A; mel(G.neige.material.uniforms.c.value, 0x9fb4d2, 0xe0b49c, A); G.neige.material.uniforms.c.value.multiplyScalar(1 - .45 * A); G.neige.position.x = cx - 1;
    var f = null, fo = 0; F.forEach(function (x, i) { if (x && x.on && (M[i] === m || !f)) f = x; }); if (f) fo = 17 * f.f * (1 - .7 * A); G.p1.intensity = fo; G.p2.intensity = fo * .5; if (f) { G.p1.position.set(f.x, f.y, f.z); G.p2.position.set(f.x2, f.y, f.z - .2); }
    N.US.uF.value.forEach(function (x, i) { N.US.uF.value[i] = M[i] && M[i].coups.length ? part(t, M[i].coups[0] - .05, M[i].leve - .05) : 0; });
    return A;
  }
  function dessiner(t) {
    t = Math.max(0, Math.min(DUREE, t)); var A = scene(t), c = camera(t), q = 0, a = regard.x * .6, dx = c[3] - c[0], dz = c[5] - c[2], m = M[0], ec = 0;
    CHOCS.forEach(function (x) { var e = t - x[0]; if (e >= 0 && e < 1.2) q += x[1] * .6 * Math.exp(-6 * e) * Math.sin(47 * e); }); M.forEach(function (x) { if (t > x.de - .3) m = x; x.coups.forEach(function (b, i) { if (t >= b) ec += (i ? .05 : .10) * Math.exp(-9 * (t - b)); }); });
    N.vise([c[0] + q * .5, c[1] + q, c[2]], [c[0] + Math.cos(a) * dx - Math.sin(a) * dz, c[4] + q * .6, c[2] + Math.sin(a) * dx + Math.cos(a) * dz], c[6]);
    var px = m.genre === 'barre' ? 7 : 0, py = m.genre === 'barre' && surLaNeige(m) ? hauteur(m, t, 1.5, m.p.haut) : m.genre === 'barre' ? m.p.y : c[4], net = Math.hypot(c[0] - m.x - px, c[1] - py, c[2] - m.z - 1); net = lerp(net, 26, doux(part(t, AUBE + .3, AUBE + 3.3)));
    ecrire(t); N.rendre({ net: net, ouverture: .012, ex: 1.13 * lerp(1, .75, A) * part(t, 0, .7) * (1 - .55 * part(t, DUREE - .6, DUREE)), eclair: ec, grain: Math.round(t * 30) % 97, mots: tx });
  }

  // ── LES MOTS ── dans l'image, donc dans la vidéo. La toile ne se redessine que si un mot a bougé.
  function ecrire(t) {
    var P = [], u = LW / 100, vis = function (a, b) { return doux(part(t, a, a + .3)) * (1 - doux(part(t, b - .25, b))); };
    function mot(s, y, taille, gras, o, chaleur, ech, x) { if (s && o > .01) P.push([s, y, taille, gras, Math.round(o * 20) / 20, chaleur === undefined ? 1 : Math.round(chaleur * 20) / 20, Math.round((ech || 1) * 100) / 100, x || 0]); }
    var o = vis(.7, 2.4); mot('Winter Arc', 34, 21, 1, o); if (!M[0].date && FAITS.jour) mot('Départ le ' + FAITS.jour, 42, 5.4, 0, o);
    M.forEach(function (m, k) {
      if (t < m.de || t > m.a) return; var o = vis(m.de + .15, m.a - .05); mot(m.nom, 22, 7.6, 1, o);
      if (COURT) { mot(m.apres, 43, 22, 1, o); mot(FAITS.courtDit, 52.6, 4.8, 0, o); return; }
      if (m.gain === 'charge') { var c = m.coups[m.coups.length - 1], b = t - c, w = part(t, c - .08, c); var la = o * (1 - (m.retrait ? part(t, m.retrait + .1, m.retrait + .35) : w)); mot(m.avant, 43, 22, 1, la); mot('Avant ton Winter Arc', 52.6, 4.8, 0, la); if (b >= 0) { mot(m.apres, 43, 22, 1, o, part(b, .1, .9), 1 + .16 * Math.exp(-8 * b)); mot('Avant ton Winter Arc : ' + m.avant, 52.6, 4.8, 0, o * part(b, .3, .6)); } return; }
      var n = 0; m.heures.forEach(function (x) { if (t >= x - .04) n++; }); var gagne = n > m.avantReps, z = n ? t - m.heures[n - 1] + .04 : 9;
      if (n) mot([m.tete, String(n), m.queue && n ? (n > 1 ? m.queue + 's' : m.queue) : ''], 43, 22, 1, o, gagne ? part(z, .2, 1.2) : 1, 1 + (gagne ? .3 : .12) * Math.exp(-8 * z)); else if (m.tete) mot(m.tete.replace(/\s*×\s*$/, ''), 43, 22, 1, o);
      mot('Avant ton Winter Arc : ' + m.avant, 52.6, 4.8, 0, o);
    });
    var f = PHRASE ? PHRASE : 0; o = doux(part(t, AUBE + 2.6, AUBE + 3.1)); mot('Winter Arc', 27, 17, 1, o); mot(FAITS.dates, 34, 4.8, 0, o);
    if (!COURT) { var pas = M.length > 2 ? 15 : 20, g = M.length > 2 ? 8.4 : 11; M.forEach(function (m, k) { var v = doux(part(t, LISTE + k * .55, LISTE + k * .55 + .4)) * (f ? 1 - doux(part(t, f - .3, f)) : 1), y = 45 + k * pas; mot(m.nom, y, M.length > 2 ? 4.8 : 5.4, 0, v); mot(m.apres, y + g * .92, g, 1, v); }); }
    // au-dessus des boutons à l'écran, et de la petite signature sur ce qui se partage
    FAITS.suite.forEach(function (l, i) { mot(l, Math.min(146, LH / LW * 72 - 14) + i * 14, 15, 1, doux(part(t, SUITE, SUITE + .5))); });
    if (f) couper('« ' + FAITS.phrase + ' »', 86, 7.4).forEach(function (l, i) { mot(l, 47 + i * 8.6, 7.4, 1, doux(part(t, f + i * .12, f + i * .12 + .5))); });
    var cle = LW + '|' + JSON.stringify(P); if (cle === dit) return; dit = cle; var x = TX.getContext('2d'); x.clearRect(0, 0, TX.width, TX.height); x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 3 * u;
    P.forEach(function (p) {
      var s = p[0], co = p[5] < 1 ? 'rgb(255,' + Math.round(lerp(125, 255, p[5])) + ',' + Math.round(lerp(45, 255, p[5])) + ')' : '#fff', T = p[2] * u; x.save(); x.globalAlpha = p[4]; x.font = (p[3] ? '800 ' + T + 'px "Barlow Condensed"' : '500 ' + T + 'px Barlow'); x.translate(7 * u, p[1] * u);
      if (typeof s === 'string') { var l = x.measureText(s).width, e = Math.min(1, 86 * u / l) * p[6]; x.scale(e, e); x.fillStyle = co; x.fillText(s, 0, 0); }
      else { var a = x.measureText(s[0]).width, b = x.measureText(s[1]).width, q = s[2] ? ' ' + s[2] : '', r = Math.min(1, 86 * u / (a + b + x.measureText(q).width)); x.scale(r, r); x.fillStyle = '#fff'; x.fillText(s[0], 0, 0); if (q) { x.fillText(q, a + b * p[6], 0); } x.translate(a, 0); x.scale(p[6], p[6]); x.fillStyle = co; x.fillText(s[1], 0, 0); }
      x.restore();
    });
    tx.needsUpdate = true;
  }
  function couper(s, l, T) { var x = TX.getContext('2d'), u = LW / 100, L = [], c = ''; x.font = '800 ' + T * u + 'px "Barlow Condensed"'; s.split(/ (?![»])/).forEach(function (m) { var e = c ? c + ' ' + m : m; if (c && x.measureText(e).width > l * u) { L.push(c); c = m; } else c = e; }); if (c) L.push(c); return L; }
  function taille(w, hh) { w = Math.max(2, Math.round(w)); hh = Math.max(2, Math.round(hh)); if (w === LW && hh === LH) return; LW = w; LH = hh; TX.width = w; TX.height = hh; dit = ''; if (tx) tx.dispose(); N.taille(w, hh); }
  return { DUREE: DUREE, CHAPITRES: CHAPITRES, CHOCS: CHOCS, ESSAI: CHAPITRES.map(function (c) { return c.photo; }).concat(M[0].saute + .2), creer: creer, dessiner: dessiner, taille: taille, alleger: N.alleger, regard: regard, K: K, M: M, AUBE: AUBE, COURT: COURT, LISTE: LISTE, PHRASE: PHRASE, L: function () { return [LW, LH]; } };
})();

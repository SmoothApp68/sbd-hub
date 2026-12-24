// OUVERTURE : un disque de 20 kg tombe dans la lumière, le choc fait sauter les disques du sol par onde, et ils se rangent en monument : l'année.
(function () {
  var poser = Formes.poser, mel = Formes.mel, hasard = Formes.hasard, N = Formes.N, OR = Formes.OR, ACIER = Formes.ACIER, NOIR = Formes.NOIR;
  var CHOC = 1.05, PRET = 3.15, SOL = -5.45, R0 = 2.25, LARGE = 5.7, HAUT = 8.5, EP = .15;   // EP : demi-épaisseur d'un disque de rayon 1 (film.js)
  var V = null;   // le vol de chaque disque, calculé une fois (préparer)

  // ── les chiffres : des piles de disques rangées le long du contour, d'autres plus larges au cœur du trait ──
  // la distance au bord, en pixels, pour chaque point de l'encre (transformée exacte, colonne puis ligne)
  function distances(texte, l, h) {
    var c = document.createElement('canvas'); c.width = l; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }), m = 6, hr = (h - 3 * m) / 2;
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '800 300px "Barlow Condensed"';
    [texte.slice(0, 2), texte.slice(2)].forEach(function (s, k) { var q = g.measureText(s), lg = q.actualBoundingBoxLeft + q.actualBoundingBoxRight, ht = q.actualBoundingBoxAscent + q.actualBoundingBoxDescent;
      g.save(); g.translate(m, m + k * (hr + m)); g.scale((l - 2 * m) / lg, hr / ht); g.fillText(s, q.actualBoundingBoxLeft, q.actualBoundingBoxAscent); g.restore(); });
    var d = g.getImageData(0, 0, l, h).data, f = new Float32Array(l * h), n = Math.max(l, h), a = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), x, y;
    for (x = 0; x < l * h; x++) f[x] = d[4 * x + 3] > 127 ? 1e9 : 0;
    function ligne(o, pas, m2) { var k = 0, q, s; for (q = 0; q < m2; q++) a[q] = f[o + q * pas]; v[0] = 0; z[0] = -1e9; z[1] = 1e9;
      for (q = 1; q < m2; q++) { s = ((a[q] + q * q) - (a[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k] && k > 0) { k--; s = ((a[q] + q * q) - (a[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = 1e9; }
      for (k = 0, q = 0; q < m2; q++) { while (z[k + 1] < q) k++; f[o + q * pas] = (q - v[k]) * (q - v[k]) + a[v[k]]; } }
    for (x = 0; x < l; x++) ligne(x, l, h); for (y = 0; y < h; y++) ligne(y * l, 1, l);
    for (x = 0; x < l * h; x++) f[x] = Math.sqrt(f[x]); return f;
  }
  // un rang de disques de rayon s posé régulièrement le long du contour, puis le cœur rempli du plus grand au plus petit
  function ranger(f, l, h, s) {
    var bord = [], coeur = [], vu = new Uint8Array(l * h), x, y, i, j;
    function d(x, y) { var a = Math.max(0, Math.min(l - 2, x | 0)), b = Math.max(0, Math.min(h - 2, y | 0)), u = x - a, w = y - b, k = b * l + a; return (f[k] * (1 - u) + f[k + 1] * u) * (1 - w) + (f[k + l] * (1 - u) + f[k + l + 1] * u) * w; }
    function caler(p) { for (var k = 0; k < 4; k++) { var gx = d(p[0] + 1, p[1]) - d(p[0] - 1, p[1]), gy = d(p[0], p[1] + 1) - d(p[0], p[1] - 1), n = gx * gx + gy * gy + .05, e = (s - d(p[0], p[1])) * 2; p[0] += gx / n * e * .8; p[1] += gy / n * e * .8; p[2] = gx; p[3] = gy; } return p; }
    function marquer(p) { for (var b = -3; b <= 3; b++) for (var a = -3; a <= 3; a++) { var k = Math.round(p[1] + b) * l + Math.round(p[0] + a); if (k >= 0 && k < l * h) vu[k] = 1; } }
    for (y = 1; y < h - 1; y++) for (x = 1; x < l - 1; x++) { i = y * l + x; if (vu[i] || f[i] < s || f[i] > s + 1.2) continue;
      var p = caler([x, y, 0, 0]), dep = [p[0], p[1]], tour = [], lg = 0; marquer(p);
      for (j = 0; j < 4000; j++) { tour.push([p[0], p[1], lg]); var n = Math.hypot(p[2], p[3]) || 1, q = caler([p[0] - p[3] / n * 1.5, p[1] + p[2] / n * 1.5, 0, 0]); lg += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; marquer(p); if (j > 8 && Math.hypot(p[0] - dep[0], p[1] - dep[1]) < 1.6) break; }
      if (lg < 4 * s) continue; var nb = Math.floor(lg / (2.03 * s)), k = 0;
      for (j = 0; j < nb; j++) { var but = j * lg / nb; while (k < tour.length - 1 && tour[k + 1][2] < but) k++; var P = [tour[k][0], tour[k][1], s], libre = 9; for (var o = 0; o < bord.length; o++) libre = Math.min(libre, Math.hypot(P[0] - bord[o][0], P[1] - bord[o][1]) / (2 * s)); P[2] = s * Math.min(1, 2 * libre - 1); if (libre > .82) bord.push(P); } }
    // le cœur : une grille grossière suffit
    var pas = 3, gl = l / pas | 0, gh = h / pas | 0, r = new Float32Array(gl * gh), der = null;
    for (y = 0; y < gh; y++) for (x = 0; x < gl; x++) { i = y * pas * l + x * pas; r[y * gl + x] = f[i] < s * 1.9 ? 0 : f[i]; }   // rien au-delà du rang : le contour reste net
    function retirer(c) { var ray = c[2] + s * 3.2, x0 = Math.max(0, (c[0] - ray) / pas | 0), x1 = Math.min(gl - 1, (c[0] + ray) / pas | 0), y0 = Math.max(0, (c[1] - ray) / pas | 0), y1 = Math.min(gh - 1, (c[1] + ray) / pas | 0); for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var e = Math.hypot(x * pas - c[0], y * pas - c[1]) - c[2]; if (e < r[y * gl + x]) r[y * gl + x] = e; } }
    bord.forEach(retirer);
    [2.3, 1.9, 1.5, 1.2, .95, .75, .58].forEach(function (g) { var R = g * s, tours = 0;
      while (tours++ < 300) { var mieux = -1, note = 1e9; for (var i = 0; i < r.length; i++) if (r[i] >= R) { var X = (i % gl) * pas, Y = (i / gl | 0) * pas, v = der ? (X - der[0]) * (X - der[0]) + (Y - der[1]) * (Y - der[1]) : i; if (v < note) { note = v; mieux = i; } }
        if (mieux < 0) break; der = [(mieux % gl) * pas, (mieux / gl | 0) * pas, Math.min(r[mieux], R * 1.06) * .98]; coeur.push(der); retirer(der); } });
    return { bord: bord, coeur: coeur };
  }
  function lesChiffres(texte) {
    var l = 420, h = Math.round(l * HAUT / LARGE), k = LARGE / l, f = distances(texte, l, h), s = .125, R, couches = 0;
    // la taille des disques suit leur nombre : assez petits pour que chaque pile du contour en ait au moins six
    for (var e = 0; e < 5; e++) { R = ranger(f, l, h, s / k); couches = Math.floor((N - R.coeur.length * 2) / R.bord.length); if (couches < 7 && s < .22) s *= 1.18; else break; }
    couches = Math.max(1, Math.min(16, couches)); var pas = EP * 2 * s * 1.5, prof = pas * (couches - 1), T = [];
    for (var c = 0; c < couches; c++) R.bord.forEach(function (p) { T.push({ x: (p[0] - l / 2) * k, y: SOL + (h - 7 - p[1]) * k, z: prof / 2 - c * pas, s: p[2] * k * .985, c: c, coeur: 0 }); });
    for (c = 0; c < 2; c++) R.coeur.forEach(function (p) { T.push({ x: (p[0] - l / 2) * k, y: SOL + (h - 7 - p[1]) * k, z: prof / 2 - .05 - EP * p[2] * k + EP * s - c * .16, s: p[2] * k, c: c, coeur: 1 }); });
    T.sort(function (a, b) { return a.c - b.c; }); T.length = Math.min(N, T.length); return T;
  }

  // ── le vol : couché au sol → soulevé par l'onde → appelé à sa place ──
  function preparer() {
    if (V) return V; Formes.semer(29); var i, sol = Formes.vide(), an = Formes.vide(), T = lesChiffres(FAITS.an), L = [], pas = .72, n;
    // au sol : jetés au hasard sans se toucher, certains en pile ; rien au centre, le disque y tombe
    var gr = {}, ray = Math.max(9, Math.sqrt(N) * .32), essais = 0, x, a, b, e;
    while (L.length < N && essais++ < 60000) { if (essais % 6000 === 0) ray *= 1.12; var X = (hasard() - .5) * 2 * ray, Z = 10.5 - hasard() * (ray + 10.5) * 1.15, r = Math.hypot(X, Z), cx = Math.floor(X / pas), cz = Math.floor(Z / pas), ok = r > 1.45 && Math.abs(X) < 3.4 + (13 - Z) * .5;
      for (a = -1; ok && a < 2; a++) for (b = -1; ok && b < 2; b++) { var l = gr[(cx + a) + ',' + (cz + b)] || []; for (e = 0; e < l.length; e++) if (Math.hypot(l[e][0] - X, l[e][1] - Z) < .7) ok = false; } if (!ok) continue;
      var cl = cx + ',' + cz, nb = hasard() < .2 ? 2 + Math.floor(hasard() * 3.4) : 1; (gr[cl] = gr[cl] || []).push([X, Z]); for (e = 0; e < nb && L.length < N; e++) L.push([X + (e ? hasard() - .5 : 0) * .14, Z + (e ? hasard() - .5 : 0) * .14, r + e * .05 + hasard() * .5, e]); }
    while (L.length < N) { x = L[L.length % 500]; L.push([x[0], x[1], x[2], x[3] + 6]); }
    V = { p0: new Float32Array(N * 3), a: new Float32Array(N * 10), T: T, sol: sol, an: an };
    for (i = 0; i < T.length; i++) T[i].o = .62 * (T[i].y - SOL) / HAUT + .38 * (1 - Math.min(1, T[i].c / 9)) + (hasard() - .5) * .12; T.sort(function (a, b) { return a.o - b.o; }); n = T.length;
    // ceux dont le chiffre n'a pas besoin restent couchés derrière, sur les côtés
    var dors = [], q; L.sort(function (a, b) { return a[2] - b[2]; }); for (e = 0; e < 40000 && dors.length < N - n; e++) { i = Math.floor(hasard() * L.length); q = L[i]; if (q[3] === 0 && q[1] < -1.6 && q[2] < 15 && (Math.abs(q[0]) > 2.4 || hasard() < .2)) dors.push(L.splice(i, 1)[0]); } L = L.concat(dors);

    for (i = 0; i < N; i++) {
      var q = L[i], etage = q[3], s0 = .345, h0 = SOL + EP * s0 + .01 + etage * (EP * 2 * s0 + .006), g = hasard(), coul = g > .93 ? mel(OR, NOIR, .35) : mel(NOIR, ACIER, .08 + hasard() * .5), tx, a = V.a, k = 10 * i, d = Math.hypot(q[0], q[1]);
      poser(sol, i, q[0], h0, q[1], s0, (hasard() - .5) * .03, 1, (hasard() - .5) * .03, coul, 0);
      V.p0[3 * i] = q[0]; V.p0[3 * i + 1] = h0; V.p0[3 * i + 2] = q[1];
      if (i < n) { tx = T[i]; var front = tx.c === 0;
        poser(an, i, tx.x, tx.y, tx.z, tx.s, 0, 0, 1, tx.coeur ? mel(ACIER, NOIR, .4 + hasard() * .4) : front ? mel(ACIER, [.8, .8, .82], .45 + hasard() * .15) : mel(OR, [.8, .36, .06], hasard() * .6), 0); }
      else { an.p.set(sol.p.subarray(4 * i, 4 * i + 4), 4 * i); an.q.set(sol.q.subarray(4 * i, 4 * i + 4), 4 * i); an.c.set(sol.c.subarray(4 * i, 4 * i + 4), 4 * i); }   // ceux qui restent dorment au sol
      a[k] = CHOC + .02 + Math.min(1, d / 26); a[k + 1] = 9.5 * Math.exp(-d / 6.5) + 2.6 + hasard() * 1.6; var w = hasard() * 6.283; a[k + 2] = Math.cos(w); a[k + 3] = Math.sin(w); a[k + 4] = Math.PI * (1 + Math.floor(hasard() * 1.6)) * (hasard() < .5 ? -1 : 1);
      a[k + 5] = 1.6 * Math.exp(-d / 5) / Math.max(1, d); a[k + 6] = i < n ? Math.max(a[k] + .12, 1.38 + .72 * i / n + (hasard() - .5) * .1) : 99; a[k + 7] = i < n ? Math.max(.5, Math.min(1.05, PRET - .03 - a[k + 6])) : 1; a[k + 8] = 1.2 + hasard() * 1.6; a[k + 9] = .5 + hasard() * .5;
    }
    return V;
  }
  var G = 17, vu = -1, PSI = -.52, NX = Math.sin(PSI), NZ = Math.cos(PSI), H = new THREE.Vector3(), FANTOME = new THREE.Object3D();
  function voler(t) {
    var tt = t < CHOC ? CHOC : t > PRET ? PRET : t; if (tt === vu) return; vu = tt; var F = Film.F.sol, B = V.an, p = F.p, q = F.q, c = F.c, a = V.a, p0 = V.p0, S = V.depart || (V.depart = { q: F.q.slice(), c: F.c.slice(), s: F.p[3] });
    placerDisque(FANTOME, tt); H.copy(FANTOME.position);
    for (var i = 0; i < N; i++) { var k = 10 * i, j = 4 * i, u = tt - a[k], x = p0[3 * i], y = p0[3 * i + 1], z = p0[3 * i + 2], qx = S.q[j], qy = S.q[j + 1], qz = S.q[j + 2], qw = S.q[j + 3], e = 0;
      if (u > 0) { var vy = a[k + 1], duree = 2 * vy / G, w = Math.min(u, duree), h = vy * w - G / 2 * w * w; if (u > duree) { var u2 = u - duree, v2 = vy * .22, d2 = 2 * v2 / G; if (u2 < d2) h = v2 * u2 - G / 2 * u2 * u2; }
        y += h; x += x * a[k + 5] * w; z += z * a[k + 5] * w; var an = a[k + 4] * w / duree * .5, sn = Math.sin(an), ax = a[k + 2] * sn, az = a[k + 3] * sn, cw = Math.cos(an);
        var nx = cw * qx + ax * qw - az * qy, ny = cw * qy + az * qx - ax * qz, nz = cw * qz + az * qw + ax * qy, nw = cw * qw - ax * qx - az * qz; qx = nx; qy = ny; qz = nz; qw = nw; }
      e = (tt - a[k + 6]) / a[k + 7]; if (e > 0) { if (e > 1) e = 1; var m = Math.min(1, e / .84); m = m * m * m * (m * (m * 6 - 15) + 10); var g = Math.max(0, (e - .45) / .55); g = (1 - g) * (1 - g);
        // un même courant pour tous : la foule tourne un peu autour du monument, se met de face, puis chaque disque glisse sur sa pile
        var ang = a[k + 9] * 3.2 * m * (1 - m), ca = Math.cos(ang), sa = Math.sin(ang), xx = x * ca - z * sa, zz = x * sa + z * ca, bz = B.p[j + 2] + a[k + 8] * g;
        x = xx + (B.p[j] - xx) * m; y = y + (B.p[j + 1] - y) * m; z = zz + (bz - zz) * m;
        // la couleur ne vient qu'en arrivant
        var o = Math.min(1, Math.max(0, (e - .2) / .65)), kc = Math.max(0, e * 2 - 1); o = o * o * (3 - 2 * o); kc = kc * kc * (3 - 2 * kc); var Q0 = B.q[j], Q1 = B.q[j + 1], Q2 = B.q[j + 2], Q3 = B.q[j + 3]; if (qx * Q0 + qy * Q1 + qz * Q2 + qw * Q3 < 0) { Q0 = -Q0; Q1 = -Q1; Q2 = -Q2; Q3 = -Q3; }
        qx += (Q0 - qx) * o; qy += (Q1 - qy) * o; qz += (Q2 - qz) * o; qw += (Q3 - qw) * o; var ln = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw); qx *= ln; qy *= ln; qz *= ln; qw *= ln;
        p[j + 3] = S.s + (B.p[j + 3] - S.s) * m * m; c[j] = S.c[j] + (B.c[j] - S.c[j]) * kc; c[j + 1] = S.c[j + 1] + (B.c[j + 1] - S.c[j + 1]) * kc; c[j + 2] = S.c[j + 2] + (B.c[j + 2] - S.c[j + 2]) * kc; }
      else { p[j + 3] = S.s; c[j] = S.c[j]; c[j + 1] = S.c[j + 1]; c[j + 2] = S.c[j + 2]; }
      // personne ne traverse le disque qui roule : chacun reste de son côté tant qu'il est là
      if (tt < 2.9) { var hx = x - H.x, hy = y - H.y, hz = z - H.z, cote = p0[3 * i] * NX + p0[3 * i + 2] * NZ > 0 ? 1 : -1, av = (hx * NX + hz * NZ) * cote; if (av < .5 && av > -1.6) { var rr = Math.sqrt(Math.max(0, hx * hx + hy * hy + hz * hz - av * av)), po = Math.min(1, Math.max(0, (R0 + .8 - rr) / .6)) * Math.min(1, (av + 1.6) / .8) * (.5 - av) * cote; x += NX * po; z += NZ * po; } }
      p[j] = x; p[j + 1] = y; p[j + 2] = z; q[j] = qx; q[j + 1] = qy; q[j + 2] = qz; q[j + 3] = qw; }
    F.ap.needsUpdate = F.aq.needsUpdate = F.ac.needsUpdate = true;
  }

  // ── le décor : dalle de béton, faisceau, magnésie ──
  function creerDalle(K) {
    var n = 512, c = document.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d'), i; g.fillStyle = '#6a6866'; g.fillRect(0, 0, n, n); Formes.semer(7);
    for (i = 0; i < 60; i++) { var x = hasard() * n, y = hasard() * n, r = 40 + hasard() * 90, d = g.createRadialGradient(x, y, 0, x, y, r), v = hasard() < .5 ? '0,0,0' : '255,255,255'; d.addColorStop(0, 'rgba(' + v + ',.10)'); d.addColorStop(1, 'rgba(' + v + ',0)'); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (i = 0; i < 5000; i++) { g.fillStyle = hasard() < .5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.10)'; var z = 1 + hasard() * 2.4; g.fillRect(hasard() * n, hasard() * n, z, z); }
    g.lineWidth = 1; for (i = 0; i < 60; i++) { g.strokeStyle = 'rgba(255,255,255,' + (.04 + hasard() * .1) + ')'; g.beginPath(); x = hasard() * n; y = hasard() * n; g.moveTo(x, y); g.lineTo(x + (hasard() - .5) * 260, y + (hasard() - .5) * 90); g.stroke(); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = 4;
    var m = new THREE.MeshLambertMaterial({ color: 0x7a7066, map: t, bumpMap: t, bumpScale: 1.6, transparent: true, alphaMap: K.rond });
    var o = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), m); o.rotation.x = -Math.PI / 2; o.position.y = SOL; o.receiveShadow = true; o.renderOrder = -5; K.scene.add(o); return o;
  }
  // la magnésie : une nappe basse de bouffées, éclairées par l'arrière, et quelques grains lancés (un seul appel de dessin)
  function creerMagnesie(K) {
    var n = 170, grains = 110, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), s = new Float32Array((n + grains) * 4), b = new Float32Array(n + grains); g.index = q.index; g.setAttribute('position', q.attributes.position); Formes.semer(91);
    for (var i = 0; i < n + grains; i++) { for (var k = 0; k < 4; k++) s[4 * i + k] = hasard(); b[i] = i < n ? 0 : 1; }
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 1)); g.instanceCount = n + grains;
    var m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { u: { value: 0 }, n: { value: K.bruit }, f: { value: 1 } },
      vertexShader: 'attribute vec4 aS;attribute float aB;uniform float u,f;varying vec2 v;varying vec3 w;varying float al,b,h;' +
        'void main(){b=aB;v=position.xy;float a=aS.x*6.2832,x=1.-exp(-2.6*u),r,y,s;' +
        'if(b<.5){float loin=2.2+7.5*aS.y*aS.y;r=.5+loin*x;s=(.7+1.7*x*(.5+aS.z))*(1.+u*.18);y=s*.22+(1.9*aS.w*aS.w*aS.w)*(1.-exp(-2.2*u))+u*.10*aS.z;al=smoothstep(0.,.07,u)*exp(-u*(1.5+.9*aS.y)-max(0.,u-.75)*1.6)*(.55+.45*aS.w);}' +
        'else{float vv=3.+9.*aS.z;r=.4+(1.5+6.*aS.y)*(1.-exp(-1.3*u))/1.3;y=max(.03,vv*u-6.5*u*u);s=.022+.035*aS.w*aS.w;al=smoothstep(0.,.03,u)*(1.-smoothstep(.5,1.5,u))*1.6;}' +
        'vec4 p=viewMatrix*vec4(cos(a)*r,' + SOL.toFixed(2) + '+y,sin(a)*r*.9,1.);h=y;float t=aS.w*6.28+u*(aS.z-.5)*.8;vec2 k=mat2(cos(t),sin(t),-sin(t),cos(t))*position.xy;if(b<.5)k=vec2(position.x*1.5,position.y);al*=f*smoothstep(3.,8.,-p.z);w=vec3(aS.xy*7.+k*.055*(1.+aS.z),position.y*s+y);p.xy+=(b<.5?k:position.xy)*s;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'precision highp float;uniform sampler2D n;varying vec2 v;varying vec3 w;varying float al,b,h;float nu(vec2 p){p=p*128.+.5;vec2 i=floor(p),q=p-i;q=q*q*(3.-2.*q);return texture2D(n,(i+q-.5)/128.).r;}void main(){float r=length(v)*2.;if(r>1.)discard;float a=(1.-r)*(1.-r);if(b>.5){gl_FragColor=vec4(vec3(1.5,1.35,1.15),a*al);return;}' +
        'float f=nu(w.xy)*.65+nu(w.xy*2.3+.3)*.35,g=nu(w.xy+vec2(.006,.010))*.65+nu(w.xy*2.3+.3+vec2(.010,.016))*.35;' +
        'a=smoothstep(0.,1.,a*(.35+1.5*f))*smoothstep(-.02,.35,w.z);float l=.30+.9*clamp(v.y+.35+(f-g)*2.2,0.,1.);gl_FragColor=vec4(vec3(1.,.90,.78)*l*.62,a*al*.7);}' });
    var o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; K.scene.add(o); return o;
  }
  // le faisceau d'un projecteur du hangar : une bande qui fait face à l'objectif
  function creerFaisceau(K) {
    var m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 1 }, n: { value: K.bruit } },
      vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;vec3 A=vec3(-7.5,16.,-6.),B=vec3(1.2,-6.,-1.),d=B-A;vec3 p=A+d*(1.-uv.y),s=normalize(cross(d,cameraPosition-p));p+=s*(uv.x-.5)*(1.6+7.6*(1.-uv.y));w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'precision highp float;uniform sampler2D n;uniform float t,f;varying vec2 v;varying vec3 w;void main(){float x=abs(v.x-.5)*2.,c=pow(max(0.,1.-x*x),1.6);vec2 a=w.xy*.011+vec2(t*.004,-t*.003);float q=0.;for(int i=0;i<6;i++){float k=float(i)*1.047;q+=texture2D(n,a+vec2(cos(k),sin(k))*.0065).r;}q=q/6.;q=q*q*(3.-2.*q);gl_FragColor=vec4(vec3(1.,.78,.54)*c*(.55+.7*q)*(.12+.88*v.y*v.y)*smoothstep(0.,.18,v.y)*f,1.);}' });
    var o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 12), m); o.frustumCulled = false; o.renderOrder = 5; K.scene.add(o); return o;
  }

  // ce que porte le disque suivi, le même pour tout le monde : Trainbase, l'année, la personne ; jamais un poids. Un long pseudo se serre sur son demi-tour
  function graver(g, mot, haut) { g.font = '800 128px "Barlow Condensed"'; g.font = '800 ' + Math.floor(Math.min(128, 128 * 780 / g.measureText(mot).width)) + 'px "Barlow Condensed"'; Objets.texteCourbe(g, mot, 285, 0, haut); }
  // la fonte du disque qui tombe : vue de tout près, elle a son grain, ses coulures et une peinture un peu usée
  function fonteBrute() {
    var m = Objets.matiere(function (g, j) {
      Formes.semer(53); var i, x, y, r, a, R; if (!j) { for (i = 0; i < 160; i++) { a = hasard() * 6.283; r = hasard() * 500; x = Math.cos(a) * r; y = Math.sin(a) * r; R = 30 + hasard() * 110; var d = g.createRadialGradient(x, y, 0, x, y, R), v = hasard() < .5 ? '8,9,12' : '120,112,104'; d.addColorStop(0, 'rgba(' + v + ',.16)'); d.addColorStop(1, 'rgba(' + v + ',0)'); g.fillStyle = d; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }
      else { g.fillStyle = '#7a7a7a'; g.fillRect(-512, -512, 1024, 1024); }
      for (i = 0; i < 7000; i++) { a = hasard() * 6.283; r = Math.sqrt(hasard()) * 512; R = .8 + hasard() * hasard() * 3.4; g.fillStyle = hasard() < .5 ? 'rgba(0,0,0,' + (j ? .05 : .13) + ')' : 'rgba(255,255,255,' + (j ? .05 : .03) + ')'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, R, 0, 7); g.fill(); }
      g.fillStyle = g.strokeStyle = j ? '#fff' : '#d8932c'; graver(g, FAITS.qui ? 'TRAINBASE ' + FAITS.an : 'TRAINBASE', true); graver(g, FAITS.qui || FAITS.an, false); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 466, 0, 7); g.stroke();
      if (!j) { for (i = 0; i < 1500; i++) { a = hasard() * 6.283; r = 210 + hasard() * 160; g.fillStyle = 'rgba(40,42,46,' + hasard() * .55 + ')'; R = .6 + hasard() * 2; g.fillRect(Math.cos(a) * r, Math.sin(a) * r, R * 2, R); }
        g.lineWidth = 3; for (i = 0; i < 46; i++) { a = hasard() * 6.283; g.strokeStyle = 'rgba(190,195,205,' + (.05 + hasard() * .15) + ')'; g.beginPath(); g.arc(0, 0, 497 + hasard() * 9, a, a + hasard() * .3); g.stroke(); } }
    }, '#4a4d54'); m.metalness = .5; m.roughness = .5; m.bumpScale = 3.2; return m;
  }
  // une surface de révolution (rayon, hauteur), du dessous vers le dessus, texte lisible sur les deux faces
  function revolution(p, r, m) {
    var g = new THREE.LatheGeometry(p.map(function (x) { return new THREE.Vector2(x[0], x[1]); }), 96).toNonIndexed(); Objets.lisser(g); var a = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal;
    for (var i = 0; i < a.count; i++) u.setXY(i, .5 + (a.getY(i) < 0 ? -1 : 1) * a.getX(i) / r / 2, .5 - a.getZ(i) / r / 2); var o = new THREE.Mesh(g, m); o.rotation.z = -Math.PI / 2; return o;
  }
  function creerChute() {
    var ac = Objets.acier.clone(); ac.roughness = .38; ac.color.set(0x9a9ea6); var h = .24, demi = [[.30, .23], [.60, .23], [.64, .21], [.69, .13], [.74, .115], [1.78, .115], [1.84, .135], [1.92, .215], [1.97, .235], [2.17, h], [2.215, .225], [2.245, .18], [2.25, .14]], p = [];
    demi.forEach(function (x) { p.push([x[0], -x[1]]); }); demi.slice().reverse().forEach(function (x) { p.push(x); });
    var o = new THREE.Group(), b = [[.255, -.25], [.32, -.25], [.335, -.235], [.335, .235], [.32, .25], [.255, .25], [.25, .24], [.25, -.24], [.255, -.25]];
    o.add(revolution(p, R0, fonteBrute()), revolution(b, 1, ac)); return Objets.ombres(o);
  }
  // ── le disque qui tombe, rebondit à peine, puis roule hors de l'image ──
  function placerDisque(o, t) {
    var u = t - CHOC, psi = PSI + .62 * Math.pow(Math.max(0, -u) / CHOC, 1.3), y = 0, s = 0, th = 1.4 - u * .62, pente = 0;
    if (u < 0) y = 9.4 * (1 - Math.pow(t / CHOC, 2));
    else { var r = 0; [[.30, .26], [.17, .07], [.1, .02]].forEach(function (b) { if (u > r && u < r + b[0]) { var k = (u - r) / b[0]; y = 4 * b[1] * k * (1 - k); } r += b[0]; }); s = 4.3 * (u - .62 * (1 - Math.exp(-2.6 * u)) / 2.6); th = 1.4 - s / R0; pente = .07 * Math.sin(u * 8) * Math.exp(-1.6 * u) + .03 * Math.min(1, u); }
    o.position.set(Math.cos(psi) * s, SOL + R0 * Math.cos(pente) + y, -Math.sin(psi) * s); o.rotation.set(th, psi - Math.PI / 2, pente, 'YZX');
  }

Film.ecran({
  cle: 'ouverture', nom: 'Ton année', de: 0, a: 5.2, photo: 4.6,
  prises: [
    [0, 1.2, 4.2, 9.2, .1, 5.6, 0, 42], [.5, 1.5, 1.5, 11, .1, 3.3, 0, 42], [.85, 1.8, -2.6, 13.4, 0, -.9, 0, 42], [1.15, 1.9, -4.1, 14.4, 0, -3, 0, 42], [1.7, 1.2, -3.7, 15.6, 0, -2.2, 0, 42], [3, -4.6, -2.8, 19, 0, -1.15, 0, 42], [5, -7.6, -1.6, 18.6, 0, -1.1, 0, 42]],
  fonds: [
    [0, 0x07080b, 0x030303, 0x6a5038, -.5, .7, .7, 0], [1.6, 0x07080b, 0x030303, 0x8a5a2c, 0, 0, .55, 0], [3.4, 0x07080c, 0x040404, 0xb0621c, 0, .05, .5, 0]],
  // la clé rase la fonte pendant la chute, puis passe de gauche à droite sur le relief des chiffres
  lumieres: [[0, 1, 1, .88, .72, 5.5, -9, 6, 3.4, 3, .5, 1, 0, .4, 6], [1.05, 1, 1, .88, .72, 5, -8, 8, 3.5, 3, .5, 1, 0, .5, 9], [2.6, 1, 1, .9, .76, 4, -8, 8, 5, 3, .6, 1, 0, .4, 11], [3.6, 1, 1, .9, .76, 4.2, -8, 6, 7, 1.8, .6, 1, 0, .25, 11], [4.9, 1, 1, .9, .76, 4.2, 5, 8, 7, 1.1, .6, 1, 0, .25, 11]],
  nuee: [[0, .45, .5], [3.4, .7, .35]],
  passages: [['sol', 'an', .95, PRET, 0, 0]], chocs: [[CHOC, .35, SOL - 2, .95]],
  formes: { sol: function () { return preparer().sol; }, an: function () { return preparer().an; } },
  tours: {},
  creer: function (K) {
    this.chute = K.heros = creerChute(); K.scene.add(this.chute);
    this.dalle = creerDalle(K); this.poudre = creerMagnesie(K); this.faisceau = creerFaisceau(K); },
  animer: function (t, K) { var part = K.part, ici = t < 6.2;
    // le vol est calculé ici, disque par disque : tant qu'il dure, le passage du cœur attend (part 0)
    if (t < PRET) { K.U.uP.value = 0; voler(t); }
    this.chute.visible = t < 3.4; if (t < 3.4) { this.chute.scale.setScalar(1); placerDisque(this.chute, t); }
    this.dalle.visible = ici; this.dalle.material.opacity = 1 - K.doux(part(t, 4.9, 6.1));
    var u = t - CHOC; this.poudre.visible = u > 0 && u < 4.4; this.poudre.material.uniforms.u.value = u; this.poudre.material.uniforms.f.value = 1 - part(t, 4.4, 5.4);
    this.faisceau.visible = ici; this.faisceau.material.uniforms.t.value = t; this.faisceau.material.uniforms.f.value = .42 * (1 - .75 * K.doux(part(t, 1.6, 3.2))) * (1 - K.doux(part(t, 4.6, 6)));
    if (t < 4) K.eclair += .025 * (u > 0 ? Math.exp(-12 * u) : 0); },
  mots: function (t, dit, K) { dit(1.9, 5.1, .105, 50, FAITS.phrase, K.BLANC, 'Barlow', 600); dit(2.3, 5.1, .925, 44, FAITS.qui, K.DOUX, 'Barlow', 500); }
});

})();

// L'ASCENSION : une seule prise, une seule fonction du temps. dessiner(t) rend l'image de l'instant t, en direct comme à l'export.
// Une échelle, un barreau par traction. Tout ce qui se voit sort de FAITS : la hauteur, les repères dépassés, la figure, les barreaux allumés, les barreaux blanchis.
// Deux usages : tout le film d'une année de calisthénie, ou LA MONTÉE seule (`FAITS.montee`), une scène que montage.js pose au milieu d'un autre film : ni figure, ni suite, ni records,
// et la mer de nuages tout en haut de l'échelle.
var Ascension = (function () {
  var DUREE = 51, R, scene, cam, W = 2, H = 2, regard = { x: 0, y: 0 }, K = {}, U = Decor.U, C = Decor.C;
  var lerp = function (a, b, t) { return a + (b - a) * t; }, borne = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, part = function (t, a, b) { return borne((t - a) / (b - a)); };
  var doux = function (x) { return x * x * (3 - 2 * x); }, sortie = function (x) { return 1 - Math.pow(1 - x, 3); };
  function fr(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f'); }

  // ── LA PERSONNE ──   HT : le haut de l'échelle ; NU : la mer de nuages ; KF : le barreau de la figure ; KS : le premier barreau de la suite
  var COURT = !!FAITS.montee, DITS = FAITS.montee || FAITS, REPERES = DITS.reperes, N = DITS.tractions, P = DITS.pas, Y0 = 2.4, HT = N * P, NU = HT * (COURT ? .95 : .62), KF = Math.round(N * .74), KS = KF + Math.round(Math.min(44, N * .08)), LARG = 1.3, F = FAITS.figure, Q = FAITS.suite, y = function (k) { return Y0 + k * P; };
  var VUS = REPERES.filter(function (r) { return r.h < HT * (COURT ? 1 : .985); }), BAS = VUS.filter(function (r) { return r.h > HT * .1 && r.h < NU * (COURT ? .985 : .75); }).slice(-2), HAUT = COURT ? [] : VUS.filter(function (r) { return r.h > HT * .78 && r.decor === 'mont'; }).slice(-1), PLUS = VUS[VUS.length - 1];
  var b1 = BAS.length > 1 ? BAS[0].h : HT * .14, b2 = BAS.length ? BAS[BAS.length - 1].h : HT * .34;
  // l'altitude de la caméra : le moteur du film
  var ALT = [[0, 2.32], [3.2, 2.3], [6, 2.3], [8.4, 4.2], [9.8, HT * .012 + 4], [12.8, b1 * 1.02], [16, b2 * 1.02], [19.2, NU], [21.6, y(KF) - .35], [28.2, y(KF) - .1], [30, y(KS) + .1], [33.7, y(KS) + 1.4], [35, y(KS) + 8], [38.3, Math.min(y(KS) + 58, HT - 4)], [41.8, HT + 2.2], [47, HT + 3.4], [51, HT + 3.6]];
  if (COURT) ALT = [[0, 2.32], [6, 2.3], [8.4, 4.2], [9.8, HT * .012 + 4], [12.2, b1 * 1.02], [14.2, b2 * 1.02], [16.2, NU], [38.3, HT * .985], [41.8, HT + 2.2], [47, HT + 3.4]];
  // la caméra autour de l'échelle : t · cap (degrés) · distance · hauteur · point visé (x, hauteur, z) · focale
  var PRISES = [[0, -34, .82, -.13, -.10, .055, 0, 36], [1.2, -30, .95, -.16, -.06, .06, 0, 38], [3.4, -14, 4.4, -.75, .15, .75, -.6, 46], [6, 6, 3.6, -1.35, .02, 4.6, 0, 60], [8.4, 12, 3.4, -1.2, 0, 7.5, 0, 62], [10.4, 20, 5.2, 0, .5, 2.4, 0, 56], [12.8, 23, 7.5, 1, .9, .15, 0, 50], [16, 33, 9.5, 2.6, 1.0, .3, 0, 48], [18.9, 58, 10, 0, .8, 3.4, 0, 50], [21.4, 87, 17, -1.4, 1.5, -.1, 0, 26], [23.2, 88.6, 21, -1.75, 1.55, -.15, 0, 17], [28, 91, 19.5, -1.75, 1.55, -.22, 0, 16.2], [29.9, 50, 6.2, -2.3, 0, 3.8, 0, 54], [33.4, 32, 5.2, -2.3, 0, 4.1, 0, 56], [35.2, 14, 3.4, -.9, .1, .9, 0, 56], [38.2, 22, 3.6, -.4, .1, .4, 0, 58], [39.7, 45, 4.6, -.7, .35, .1, 0, 54], [41.6, 56, 9, -1.4, .6, -.9, 0, 50], [44, 66, 15, -3.0, 1, -2.0, 0, 41], [47, 69.5, 17, -3.35, 1.05, -2.25, 0, 38], [51, 71, 17.6, -3.4, 1.05, -2.3, 0, 38]];
  // ce que l'année n'a pas ne se joue pas : l'heure saute ces passages en un clin d'œil (`HEURES` : seconde du film → heure de la scène), et la caméra y va droit
  var RECORDS = !COURT && FAITS.records, SAUTS = COURT ? [[16.2, 38.5]] : [[!F, 20.4, 29], [!Q, 28.8, 34.2], [!RECORDS, 34.2, 38.4]].filter(function (x) { return x[0]; }).map(function (x) { return x.slice(1); });
  for (var i_ = SAUTS.length - 1; i_ > 0; i_--) if (SAUTS[i_][0] <= SAUTS[i_ - 1][1]) { SAUTS[i_ - 1][1] = SAUTS[i_][1]; SAUTS.splice(i_, 1); }
  var HEURES = [[0, COURT ? 6.1 : 0]], saute = function (t) { return SAUTS.some(function (s) { return t > s[0] && t < s[1]; }); }, hors = function (p) { return !saute(p[0]); };
  SAUTS.concat([[COURT ? 43.5 : DUREE]]).forEach(function (s) { var a = HEURES[HEURES.length - 1], d = a[0] + s[0] - a[1]; HEURES.push([d, s[0]]); if (s[1]) HEURES.push([d + .9, s[1]]); });
  ALT = ALT.filter(hors); PRISES = PRISES.filter(hors);
  // une figure au-dessus de la barre (planche, équilibre) se regarde de plus haut
  var LEVE = F && !COURT ? Figure.vue() : 0; PRISES.forEach(function (p) { if (p[0] > 21 && p[0] < 28.5 || p[0] > 43) { p[3] += LEVE; p[5] += LEVE; } });
  // l'heure du ciel : t · zénith · milieu · horizon · soleil (couleur × force) · hauteur du soleil · cap du soleil · étoiles · exposition · halo · air · voile du haut de l'image
  var TEMPS = [
    [0, .0030, .0055, .016, .010, .018, .042, .052, .044, .070, .10, .035, .015, -3, 0, 1, 1.45, .8, .9, .55],
    [8.5, .0045, .0090, .025, .018, .032, .072, .110, .078, .095, .22, .080, .030, -2, 0, 1, 1.35, .8, .9, .55],
    [12.8, .0070, .0160, .046, .040, .060, .125, .26, .150, .135, .55, .21, .07, -1.2, 0, .75, 1.25, .8, .9, .5],
    [16, .0120, .0300, .085, .085, .105, .190, .52, .28, .20, 1.1, .42, .14, -.4, 0, .30, 1.12, .8, 1, .45],
    [19.2, .020, .050, .14, .16, .17, .27, .85, .44, .27, 1.9, .80, .28, .8, 0, .05, 1, .8, 1, .4],
    [23.5, .020, .050, .15, .20, .16, .22, .74, .32, .14, 2.5, .95, .26, 3.6, 0, 0, .82, .45, .7, .42],
    [28, .022, .060, .18, .21, .18, .25, .74, .33, .15, 2.6, 1.05, .31, 4.4, 0, 0, .80, .42, .7, .42],
    [34, .026, .085, .26, .17, .25, .40, .66, .46, .32, 2.8, 1.5, .62, 5.0, 10, 0, .95, .6, .7, .45],
    [41, .028, .092, .28, .18, .27, .43, .68, .46, .31, 2.9, 1.55, .62, 4.8, 21, 0, .88, .55, .55, .5],
    [47, .030, .100, .30, .20, .29, .45, .72, .48, .32, 3.0, 1.6, .64, 5.0, 22, 0, .86, .55, .5, .5]];
  var CHAPITRES = [
    { cle: 'ouverture', nom: 'Ton année', de: 0, a: 5.6, photo: 4.4 }, { cle: 'tractions', nom: 'Tes tractions', de: 5.6, a: 9.8, photo: 8.6 }, { cle: 'montee', nom: 'La montée', de: 9.8, a: 21, photo: 13.1 },
    { cle: 'figure', nom: 'Ta figure', de: 21, a: 28.6, photo: 27.6 }, { cle: 'suite', nom: 'D’affilée', de: 28.6, a: 34, photo: 33.4 }, { cle: 'records', nom: 'Tes records', de: 34, a: 38.7, photo: 37.4 }, { cle: 'sommet', nom: 'Le sommet', de: 38.7, a: DUREE, photo: 45.6 }].filter(function (c) { return !saute(c.photo); });
  var CHOCS = [[1, .3], [6, .35], [24, .35], [33.1, .3], [41.7, .35]].filter(hors);

  // une courbe sans à-coup ni dépassement, qui passe par toutes les lignes [t, v1, v2, …]
  function courbe(L, t, n) {
    var i = 0, m = L.length; while (i < m - 2 && t > L[i + 1][0]) i++; var a = L[i], b = L[i + 1], z = L[Math.max(0, i - 1)], c = L[Math.min(m - 1, i + 2)], h = b[0] - a[0], s = borne((t - a[0]) / h), o = [];
    for (var k = 1; k < n; k++) { var ma = i ? (b[k] - z[k]) / (b[0] - z[0]) : 0, mb = i < m - 2 ? (c[k] - a[k]) / (c[0] - a[0]) : 0, d = (b[k] - a[k]) / h; if (d * ma <= 0) ma = 0; if (d * mb <= 0) mb = 0; ma = Math.sign(ma) * Math.min(Math.abs(ma), 3 * Math.abs(d)); mb = Math.sign(mb) * Math.min(Math.abs(mb), 3 * Math.abs(d));
      var s2 = s * s, s3 = s2 * s; o.push((2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * h * ma + (-2 * s3 + 3 * s2) * b[k] + (s3 - s2) * h * mb); }
    return o;
  }
  var COMPTE = 37.3;
  function alt(t) { return courbe(ALT, t, 2)[0]; }
  function heure(h, a, b) { for (var i = 0; i < 40; i++) { var m = (a + b) / 2; if (alt(m) < h) a = m; else b = m; } return (a + b) / 2; }   // l'heure où la caméra passe à la hauteur h

  // ── LE CIEL DE L'HEURE ──
  function jour(t) {
    var c = courbe(TEMPS, t, 20), e = c[12] * Math.PI / 180, a = c[13] * Math.PI / 180; U.uZ.value.set(c[0], c[1], c[2]); U.uM.value.set(c[3], c[4], c[5]); U.uH.value.set(c[6], c[7], c[8]); U.uL.value.set(c[9], c[10], c[11]);
    U.uS.value.set(-Math.cos(e) * Math.cos(a), Math.sin(e), -Math.cos(e) * Math.sin(a)); U.uEt.value = c[14]; K.ex = c[15]; K.ha = c[16]; U.uAir.value = c[17] * 1.05e-4; K.voile = c[18];
    U.uBr.value.set(0, 0, 0).addScaledVector(U.uM.value, .75).addScaledVector(U.uH.value, .42).addScaledVector(U.uZ.value, .3); U.uLi.value = part(t, .75, 1.15) * (1 - .9 * part(t, 13, 18)) * (t < 1.15 ? .75 + .25 * Math.sin(t * 90) * (t > .75 ? 1 : 0) : 1);
  }
  // ── LA CAMÉRA ──
  function viser(t, a) {
    var p = courbe(PRISES, t, 8), c = p[0] * Math.PI / 180 + regard.x, r = p[1], asp = W / H, f = p[6]; if (asp < .46) f = 2 * Math.atan(Math.tan(f * Math.PI / 360) * .46 / asp) * 180 / Math.PI;
    var tr = 0; CHOCS.forEach(function (c) { if (t > c[0]) tr += c[1] * Math.exp(-7 * (t - c[0])); }); var o = Math.min(1, r / 12) * .05;
    cam.aspect = asp; cam.fov = f; cam.near = .12; cam.far = 60000; cam.position.set(Math.sin(c) * r + tr * o * Math.sin(t * 71), p[2] + regard.y * r * .6 + tr * o * Math.sin(t * 83), Math.cos(c) * r); cam.lookAt(p[3], p[4], p[5]);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); C.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); var k = 2 * Math.tan(f * Math.PI / 360) / H; U.uPix.value = k * .62; C.uPx.value = 1 / k; K.net = Math.hypot(cam.position.x - p[3], cam.position.y - p[4], cam.position.z - p[5]);
  }

  // ── LES MOTS, posés dans l'image (la photo et la vidéo les ont donc aussi) ──
  var toile = document.createElement('canvas'), gt = toile.getContext('2d'), texTexte, dernier = '', OCRE = '#ffc163', BLANC = '#fff', DOUX = 'rgba(255,255,255,.86)';
  function mots(t) {
    var o = [], dit = function (a, b, y, taille, texte, coul, police, poids) { var e = sortie(part(t, a, a + .55)), s = 1 - part(t, b - .35, b); if (e * s > .004) o.push([texte, y, taille, coul || BLANC, +(e * s).toFixed(2), +((1 - e) * 34).toFixed(1), police || 'Barlow Condensed', poids || 800]); };
    var B = 'Barlow', m = function (h) { return fr(h) + '\u00a0m'; };
    if (!COURT) {
    dit(.5, 2.9, .1, 46, FAITS.phrase, DOUX, B, 500); dit(.6, 2.9, .205, 250, FAITS.an); if (FAITS.au) dit(.7, 2.9, .245, 44, FAITS.au, DOUX, B, 500);
    dit(3.2, 5.7, .1, 46, 'Tu as enchaîné', DOUX, B, 500); dit(3.3, 5.7, .195, 216, fr(FAITS.reps * sortie(part(t, 3.3, 4.6)))); dit(3.5, 5.7, .245, 64, 'reps', DOUX);
    }
    dit(6, 9.7, .1, 46, COURT ? 'Et tes tractions' : 'Dans le lot', DOUX, B, 500); dit(6.1, 9.7, .195, 216, fr(N * doux(part(t, 6, 8.5)))); dit(6.2, 9.7, .245, 64, COURT ? 'à la force des bras' : 'tractions'); dit(6.9, 9.7, .925, 44, 'Un barreau = une traction, 50\u00a0cm environ', DOUX, B, 500);
    var h = Math.max(0, alt(t) - Y0); h = Math.min(HT, h); (COURT ? [[10, 16.6]] : [[10, 20.7], [38.9, 41.6]]).forEach(function (z) { dit(z[0], z[1], .1, 46, 'Tes tractions, bout à bout', DOUX, B, 500); dit(z[0] + .1, z[1], .195, 216, '≈\u00a0' + m(h)); });
    K.passes.forEach(function (r) { dit(r.t - .15, r.t + 2.1, .245, 60, 'Plus haut que ' + r.nom, OCRE); dit(r.t, r.t + 2.1, .925, 44, r.court + ' : ' + m(r.h), DOUX, B, 500); });
    if (COURT) { dit(40.3, 99, .1, 46, fr(N) + ' tractions, bout à bout', DOUX, B, 500); dit(40.35, 99, .195, 216, '≈\u00a0' + m(HT)); if (PLUS) dit(40.8, 99, .245, 60, 'Plus haut que ' + PLUS.nom, OCRE); return o; }
    if (F) { dit(21.6, 28.5, .1, 46, 'Ce qui a le plus avancé', DOUX, B, 500); dit(21.7, 28.5, .143, 78, F.titre); var s = t < 24.2 ? F.de : F.de + (F.a - F.de) * doux(part(t, 24.2, 27)); dit(22.4, 28.5, .225, 200, Math.floor(s + .001) + '\u00a0s'); dit(22.7, 24.4, .268, 58, 'au départ', DOUX); dit(27, 28.5, .268, 58, '+' + (F.a - F.de) + '\u00a0s', OCRE); dit(24.8, 28.5, .925, 44, F.dates, DOUX, B, 500); }
    if (Q) { dit(29.4, 34, .1, 46, Q.titre, DOUX, B, 500); var n = K.suite(t); dit(29.5, 34, .195, 216, String(n)); dit(29.6, 34, .245, 64, 'd’affilée'); dit(30, 31.2, .925, 44, Q.avant, DOUX, B, 500); dit(33, 34, .925, 52, '+' + (Q.a - Q.de) + ' en ' + FAITS.an, OCRE); }
    if (RECORDS) { dit(34.4, 38.7, .1, 46, FAITS.records.titre, DOUX, B, 500); dit(34.7, 38.7, .195, 216, String(K.frappes.length ? Math.max(1, Math.round(RECORDS.total * K.faits(t) / K.frappes.length)) : RECORDS.total)); if (RECORDS.tete) dit(37.3, 38.7, .245, 60, RECORDS.tete, OCRE); if (K.frappes.length === RECORDS.total) dit(35.2, 38.7, .925, 44, 'Un barreau blanchi = un record', DOUX, B, 500); }
    dit(42, 46.9, .092, 46, fr(N) + ' tractions, bout à bout', DOUX, B, 500); dit(42.1, 46.9, .178, 200, '≈\u00a0' + m(HT)); [[F && F.titre + ' ' + F.a + '\u00a0s', Q && Q.a + ' d’affilée'], [fr(FAITS.reps) + ' reps', RECORDS && RECORDS.total + ' records'], [FAITS.tonnes && 'et ' + FAITS.tonnes + ' soulevées']].map(function (l) { return l.filter(Boolean).join('  ·  '); }).filter(Boolean).forEach(function (l, i) { dit(42.8 + .2 * i, 46.9, .222 + .03 * i, 54, l); });
    FAITS.fin.forEach(function (l, i) { dit(47 + .22 * i, 1e6, .1 + .064 * i, 124, l[0], l[1] ? OCRE : BLANC); }); if (FAITS.qui) dit(43.4, 46.9, .925, 44, FAITS.qui, DOUX, 'Barlow Condensed', 600);
    return o;
  }
  function ecrire(t) {
    var m = mots(t), f = COURT ? 0 : Signature.arrive(t, 47.6), k = W + 'x' + H + Signature.partage + f + JSON.stringify(m); if (k === dernier) return; dernier = k; var u = Math.min(W / 1080, H / 1920); gt.clearRect(0, 0, W, H); Signature.grande(gt, W, H, f); gt.textAlign = 'center'; gt.textBaseline = 'alphabetic';
    var h = Math.max(H, 2200 * u), yy = function (y) { return Signature.bas(y < .5 ? y * h : H - (1 - y) * h, H); };   // sur un cadre court (la vidéo), les lignes gardent leur écart
    Signature.fond(gt, W, H, m.reduce(function (a, x) { return x[1] > .9 ? Math.max(a, x[4]) : a; }, 0));
    m.forEach(function (x) { gt.globalAlpha = x[4]; var s = x[2] * u; gt.font = x[7] + ' ' + s + 'px "' + x[6] + '"'; var l = gt.measureText(x[0]).width; if (l > W * .88) { s *= W * .88 / l; gt.font = x[7] + ' ' + s + 'px "' + x[6] + '"'; } gt.shadowColor = 'rgba(8,14,34,.55)'; gt.shadowBlur = 22 * u; gt.fillStyle = x[3]; gt.fillText(x[0], W / 2, yy(x[1]) + x[5] * u); gt.shadowBlur = 5 * u; gt.fillText(x[0], W / 2, yy(x[1]) + x[5] * u); });
    gt.globalAlpha = 1; texTexte.needsUpdate = true;
  }

  // ── L'IMAGE : flou de mise au point (l'ouverture et la figure), halo, courbe de film, grain ──
  var quad, qs, qc, cibles = {}, MP, MC, MF, MD, lissage = 4;
  function creerImage() {
    qs = new THREE.Scene(); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    var V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = function (f, un) { return new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'precision highp float;varying vec2 u;vec3 pur(vec3 v){return v.r+v.g+v.b>=0.?min(v,vec3(40.)):vec3(0.);}' + f, uniforms: un, depthTest: false, depthWrite: false }); }, u = function (v) { return { value: v }; };
    MP = M('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(pur(texture2D(a,u+(vec2(float(x),float(y))-.5)*p*2.).rgb),vec3(7.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.8,l),1.);}', { a: u(null), p: u(new THREE.Vector2()) });
    MC = M('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+p*1.385).rgb+texture2D(a,u-p*1.385).rgb)*.316;c+=(texture2D(a,u+p*3.23).rgb+texture2D(a,u-p*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { a: u(null), p: u(new THREE.Vector2()) });
    MD = M('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);float n=0.;for(int i=0;i<14;i++){float k=float(i),r=sqrt((k+.5)/14.),h=k*2.39996;vec3 v=min(pur(texture2D(a,u+vec2(cos(h),sin(h))*r*p).rgb),vec3(9.));float w=1.+max(v.r,max(v.g,v.b))*.6;c+=v*w;n+=w;}gl_FragColor=vec4(c/n,1.);}', { a: u(null), p: u(new THREE.Vector2()) });
    MF = M('uniform sampler2D a,b,c,f,z,x;uniform float t,ex,ha,vo,mf;uniform vec2 pl;uniform float net;vec3 ac(vec3 v){return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}' +
      'void main(){vec2 q=u-.5;vec3 s=pur(texture2D(a,u).rgb);if(mf>.01){float d=texture2D(z,u).r*2.-1.,D=2.*pl.x*pl.y/(pl.y+pl.x-d*(pl.y-pl.x));float co=mf*clamp(abs(D-net)/max(D,.4)*2.4-.10,0.,1.);s=mix(s,texture2D(f,u).rgb,smoothstep(0.,.5,co));}' +
      's+=(texture2D(b,u).rgb*.34+texture2D(c,u).rgb*.55)*ha;s*=1.-dot(q,q)*.55;s*=1.-vo*smoothstep(.62,.93,u.y);s*=1.-.62*smoothstep(.20,.05,u.y);s*=ex;s*=min(1.,mix(3.,.62,smoothstep(.50,.90,u.y))/max(1e-3,max(s.r,max(s.g,s.b))));' +
      'float l=max(s.r,max(s.g,s.b));s=mix(s,vec3(dot(s,vec3(.3,.5,.2))),smoothstep(1.4,9.,l)*.5);s=pow(ac(s*.86),vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453);s+=(g-.5)*.022;vec4 w=texture2D(x,u);s=mix(s,w.rgb,w.a);gl_FragColor=vec4(s,1.);}',
      { a: u(null), b: u(null), c: u(null), f: u(null), z: u(null), x: u(null), t: u(0), ex: u(1), ha: u(1), vo: u(.5), mf: u(0), net: u(1), pl: u(new THREE.Vector2(.12, 60000)) });
    texTexte = new THREE.CanvasTexture(toile); texTexte.premultiplyAlpha = false; texTexte.generateMipmaps = false; texTexte.minFilter = THREE.LinearFilter; MF.uniforms.x.value = texTexte;
  }
  function alleger() { lissage = 2; C.nuages.geometry.instanceCount = Math.round(C.nuagesN * .7);   // les plus proches, ceux qui couvrent tout l'écran, s'en vont
    var w = W, h = H; W = 0; taille(w, h); }
  function taille(w, h) {
    w = Math.round(w / 2) * 2; h = Math.round(h / 2) * 2; if (w === W && h === H) return; W = w; H = h; R.setPixelRatio(1); R.setSize(w, h, false); Object.keys(cibles).forEach(function (k) { if (cibles[k].depthTexture) cibles[k].depthTexture.dispose(); cibles[k].dispose(); });
    var c = function (d, s) { return new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), { type: THREE.HalfFloatType, samples: s || 0, depthBuffer: !!s }); };
    cibles = { i: c(1, lissage), a: c(4), b: c(4), c: c(12), d: c(12), f: c(2), g: c(2) }; cibles.i.depthTexture = new THREE.DepthTexture(cibles.i.width, cibles.i.height, THREE.UnsignedIntType); toile.width = w; toile.height = h; texTexte.dispose(); dernier = '';
  }
  function passe(m, vers) { quad.material = m; R.setRenderTarget(vers); R.render(qs, qc); }
  function flou(de, tmp, r) { MC.uniforms.a.value = de.texture; MC.uniforms.p.value.set(r / de.width, 0); passe(MC, tmp); MC.uniforms.a.value = tmp.texture; MC.uniforms.p.value.set(0, r / tmp.height); passe(MC, de); }

  // ── L'INSTANT t ──
  function dessiner(t) {
    t = Math.max(0, Math.min(DUREE, t)); var a = alt(t), v = Math.abs(alt(t + .02) - alt(t - .02)) / .04; jour(t); viser(t, a); U.uAlt.value = a; U.uT.value = t; U.uPlafond.value = NU;
    // l'échelle pousse, un barreau à la fois puis tous ensemble ; la lumière la suit
    var g = part(t, 2.2, 8.6), top = Math.min(N, 1 + 9 * part(t, 2.4, 5.6) + (N - 10) * Math.pow(part(t, 5.8, 8.7), 3.2)); U.uHaut.value = top; U.uFront.value = t < 5.8 ? part(t, 1.0, 1.3) * 16 + 0 * g : 16 + (N + 20) * Math.pow(part(t, 5.8, 8.9), 3.2);
    U.uLum.value = lerp(t < 5.8 ? lerp(.04, .6, part(t, 2, 4)) : lerp(.6, 1.15, part(t, 5.8, 7)), .10, doux(part(t, 17, 22))) * (1 - .8 * part(t, 28.5, 30)); U.uVit.value = v / 60 * .9; C.uOp.value = 1 - doux(part(v, 20, 44)); U.uBase.value = Math.max(0, Math.min(N - 150, Math.floor((a - Y0) / P) - 70)); C.barreaux.visible = C.uOp.value > .004;
    C.uBas.value = Math.max(2.4, a - 500); C.uTop.value = Math.min(a + 900, Y0 + (top - 1) * P + (top >= N ? 1 : .35)); if (Q && !COURT) U.uSeq.value.set(KS, Q.de, K.suite(t, true), part(t, 29.2, 29.9) * (1 - part(t, 34, 34.9)));
    // les nuages : dedans, tout blanchit
    var dn = Math.min(1, HT / 1500), di = (a - NU) / (85 * dn); U.uBrume.value = .013 / dn * Math.exp(-di * di * (1 + di * di * .5)); C.nappe.visible = a > HT * .02; if (C.mont) C.mont.visible = C.tourDuMont.visible = a > NU;
    if (F && !COURT) { var fin = t > 36; Figure.animer(t, fin ? y(N - 1) : y(KF), a, fin ? 30 : 21.4, fin ? 32 : 24, fin ? 60 : 28.4, fin ? t > 39.5 : t > 18 && t < 31.5);
    var ro = part(t, 22.3, 23) * (1 - part(t, 28, 28.6)), av = F.de / F.a; C.uRond.value.set(av * part(t, 22.6, 24), t < 24.2 ? av * part(t, 22.6, 24) : lerp(av, 1, doux(part(t, 24.2, 27))), ro, F.a); } C.uAn.value = doux(part(t, 40.5, 43));
    C.poudre.visible = t < 9; C.halo.visible = t < 14; C.craie.visible = t > 33 && t < 41; ecrire(t); var u = MF.uniforms; u.t.value = t; u.ex.value = K.ex; u.ha.value = K.ha; u.vo.value = K.voile; u.net.value = K.net; u.mf.value = 1 - doux(part(t, 2, 4.2));
    R.setRenderTarget(cibles.i); R.render(scene, cam); K.info = { tris: R.info.render.triangles, appels: R.info.render.calls };
    MP.uniforms.a.value = cibles.i.texture; MP.uniforms.p.value.set(1 / W, 1 / H); passe(MP, cibles.a); flou(cibles.a, cibles.b, 1.2); MC.uniforms.a.value = cibles.a.texture; MC.uniforms.p.value.set(1.5 / cibles.a.width, 0); passe(MC, cibles.c); flou(cibles.c, cibles.d, 1.3); flou(cibles.c, cibles.d, 2.4);
    if (u.mf.value > .01) { var rf = .014 * u.mf.value; MD.uniforms.a.value = cibles.i.texture; MD.uniforms.p.value.set(rf, rf * W / H); passe(MD, cibles.g); MD.uniforms.a.value = cibles.g.texture; MD.uniforms.p.value.set(rf * .45, rf * .45 * W / H); passe(MD, cibles.f); }
    u.a.value = cibles.i.texture; u.b.value = cibles.a.texture; u.c.value = cibles.c.texture; u.f.value = cibles.f.texture; u.z.value = cibles.i.depthTexture; passe(MF, null);
  }

  function creer(canvas, etape) {
    R = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); R.toneMapping = THREE.NoToneMapping; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(42, .5, .12, 60000);
    Object.assign(K, { scene: scene, cam: cam, R: R, part: part, doux: doux, fr: fr, frappes: [], clics: [], alt: alt, HT: HT, NU: NU });
    // la suite : le compte de l'an d'avant s'allume d'un trait, puis chaque barreau gagné, un par un
    if (Q && !COURT) {
    var pas = Math.min(.42, 2.1 / (Q.a - Q.de)); K.suite = function (t, fin) { var x = t < 31 ? Q.de * part(t, 29.6, 30.5) : Q.de + Math.max(0, (t - 31.1) / pas + (fin ? 1 : 0)) * 1; x = Math.min(Q.a, x); return fin ? x : Math.max(t < 31 ? 0 : Q.de, Math.floor(x + .001)); }; for (var i = 1; i <= Q.a - Q.de; i++) K.clics.push(31.1 + i * pas);
    // les records : autant de barreaux blanchis, sur le chemin de la caméra ; chacun lâche sa bouffée quand on le croise
    // `place` : les barreaux que la caméra a croisés à l'heure où le compte doit être fini (COMPTE, avant la photo) ; aucun : le nombre s'écrit tout de suite
    }
    var k0 = KS + (Q ? Q.a : 0) + 1, place = Math.max(0, Math.min(100, N - 2 - k0, Math.floor((alt(COMPTE) + .9 - Y0) / P) - k0 + 1)), RE = RECORDS ? Math.min(RECORDS.total, place) : 0, ecart = Math.max(1, Math.min(4, Math.floor(place / RE))), L = [], q = []; for (var i = 0; i < RE; i++) { var k = k0 + i * ecart; L.push(k); var tt = heure(y(k) - .9, 33.4, COMPTE); K.frappes.push(tt); [-.24, .24].forEach(function (x) { q.push([x, y(k), .07, .42, tt]); }); }
    K.faits = function (t) { var n = 0; K.frappes.forEach(function (h) { if (h <= t) n++; }); return n; }; K.passes = BAS.concat(HAUT).map(function (r) { return Object.assign({ t: heure(r.h, 9.8, 41.8) }, r); });
    creerImage(); var faire = [
      function () { return Decor.charger(); }, function () { Decor.bruits(); Decor.records(L); }, function () { Decor.ciel(scene); Decor.mer(scene); }, function () { C.uPx = C.uPx || { value: 1 }; Decor.cote(scene); Decor.parc(scene, LARG); },
      function () { Decor.echelle(scene, HT, LARG); Decor.craie(scene, q); }, function () { BAS.forEach(function (r) { if (r.decor === 'eiffel') Decor.tubes(scene, Decor.eiffel(-235, -560), 4); if (r.decor === 'burj') Decor.tubes(scene, Decor.burj(-560, -1180), 18); }); HAUT.forEach(function (r) { Decor.mont(scene, -2600, -2480, r.h); }); },
      function () { Decor.mers(scene); Decor.nuages(scene, NU, HT, [[3.52, .20, 6100], [Math.PI, .075, 9500], [3.90, .24, HAUT.length ? 3700 : 0]]); }, function () { Decor.annee(scene, FAITS.an, -5633, NU + 410 - 30 * U.uEch.value, -2208, 820, 1.2); if (F && !COURT) Figure.creer(scene, [y(KF), y(N - 1)], LARG / 2); }];
    return faire.reduce(function (p, f, i) { return p.then(f).then(function () { if (etape) etape((i + 1) / (faire.length + 2)); return new Promise(function (r) { setTimeout(r, 0); }); }); }, Promise.resolve()).then(function () { taille(180, 390); (COURT ? [8.6, 12, 43] : CHAPITRES.map(function (c) { return c.photo; })).forEach(dessiner); if (etape) etape(1); });
  }
  return { DUREE: DUREE, HEURES: HEURES, CHAPITRES: CHAPITRES, CHOCS: CHOCS, ESSAI: [2, 8.6, 13, 19, 40, 45], creer: creer, dessiner: dessiner, taille: taille, alleger: alleger, regard: regard, K: K, alt: alt, infos: function () { return K.info; }, L: function () { return [W, H]; } };
})();

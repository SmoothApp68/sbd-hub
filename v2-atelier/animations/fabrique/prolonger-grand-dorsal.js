#!/usr/bin/env node
'use strict';
// prolonger-grand-dorsal.js — le grand dorsal du corps 3D, descendu jusqu'au bas du dos (26/12/2026).
//
// Dans le corps de l'app, ce muscle était coupé net à l'horizontale vers y = 115 cm ; le vrai descend le long du flanc jusqu'au-dessus
// du bassin, en laissant voir au milieu les muscles du bas du dos. Ce script ajoute, de chaque côté, la nappe qui manque :
//   · sa face visible passe par le muscle existant en haut, et se pose en s'amincissant sur ce qu'il y a dessous plus bas ;
//   · elle est fermée (deux faces, bord arrondi), porte le numéro du grand dorsal, et suit le tronc et le thorax comme ses voisins.
// Rien d'autre ne change : les sommets et les triangles existants sont recopiés octet pour octet, les nouveaux viennent après.
//
//   node v2-atelier/animations/fabrique/prolonger-grand-dorsal.js [entrée.json] [sortie.json]
// Sans argument : lit et réécrit v2/mouvements/corps-glb.json. Refuse un corps déjà prolongé.
const fs = require('fs');
const { lireCorps, decoderGLB, accesseur, FICHIER_CORPS } = require('./corps.js');

// le contour de la nappe, vu de dos : hauteur (cm) → distance au milieu du corps, bord côté colonne et bord côté flanc
const BORDS = [[118.5, 1.4, 11.2], [116, 1.2, 11], [113, 2.4, 10.7], [109, 3.8, 10.4], [104, 4.8, 10.1], [100, 5.6, 9.8], [97.5, 6.4, 9.1]];
const HAUT = BORDS[0][0], BAS = BORDS[BORDS.length - 1][0], RANGS = 26, COLONNES = 14, ARRONDI = 1.1;

function bord(y, c) {
  for (let i = 1; i < BORDS.length; i++) if (y >= BORDS[i][0]) { const a = BORDS[i], b = BORDS[i - 1], t = (y - a[0]) / (b[0] - a[0]); return a[c] + t * (b[c] - a[c]); }
  return BORDS[BORDS.length - 1][c];
}

// la première surface touchée en venant de derrière, à la hauteur y et à la distance z : { x, groupe }
function toucher(m, y, z) {
  let r = null;
  for (const [a, b, c] of m.triangles) {
    const A = m.sommets[a], B = m.sommets[b], C = m.sommets[c];
    const d = (B[1] - A[1]) * (C[2] - A[2]) - (C[1] - A[1]) * (B[2] - A[2]); if (Math.abs(d) < 1e-9) continue;
    const u = ((y - A[1]) * (C[2] - A[2]) - (C[1] - A[1]) * (z - A[2])) / d, v = ((B[1] - A[1]) * (z - A[2]) - (y - A[1]) * (B[2] - A[2])) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const x = A[0] + u * (B[0] - A[0]) + v * (C[0] - A[0]);
    if (!r || x < r.x) r = { x, groupe: m.muscle[a] };
  }
  return r;
}

function resoudre(M, b) {   // élimination de Gauss, pivot partiel
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; if (!f) continue; for (let c = i; c < n; c++) M[k][c] -= f * M[i][c]; b[k] -= f * b[i]; }
  }
  for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) b[i] -= M[i][c] * b[c]; b[i] /= M[i][i]; }
  return b;
}

// la surface lisse x(y, z) qui passe au plus près des points (plaque mince, un peu souple)
function plaque(points) {
  const n = points.length, phi = (d2) => (d2 > 1e-12 ? d2 * Math.log(d2) / 2 : 0), M = [], b = [];
  points.forEach((p, i) => { M.push(points.map((q, k) => phi((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) + (i === k ? 4 : 0)).concat([1, p[0], p[1]])); b.push(p[2]); });
  [() => 1, (p) => p[0], (p) => p[1]].forEach((f) => { M.push(points.map(f).concat([0, 0, 0])); b.push(0); });
  const s = resoudre(M, b);
  return (y, z) => points.reduce((t, q, k) => t + s[k] * phi((y - q[0]) ** 2 + (z - q[1]) ** 2), s[n] + s[n + 1] * y + s[n + 2] * z);
}

function nappe(corps, cote) {
  const m = corps.maillages.muscles, G = (n) => corps.muscles.indexOf(n);
  const pres = { sommets: m.sommets, muscle: m.muscle, triangles: m.triangles.filter((t) => t.every((i) => { const s = m.sommets[i]; return s[2] * cote > -1 && Math.abs(s[2]) < 16 && s[1] > 94 && s[1] < 125; })) };
  const points = [];
  for (let y = 98; y <= 121; y += 1) for (let z = 1; z <= 12.5; z += 0.75) {
    const t = toucher(pres, y, z * cote); if (!t) continue;
    if (t.groupe === G('grand_dorsal')) { if (y >= 116.4) points.push([y, z, t.x + 0.08]); }
    else if (t.groupe === G('bas_du_dos')) { if (y <= 111 && z > 3) points.push([y, z, t.x - 0.4 - 0.5 * Math.max(0, (y - 98) / 13)]); }
    else if (t.groupe === G('abdominaux')) { if (y <= 112 && t.x < 0) points.push([y, z, t.x - 0.3]); }
    else if (t.groupe === G('fessier_moyen') || t.groupe === G('fessiers')) points.push([y, z, t.x]);
  }
  const surface = plaque(points), dehors = [], dedans = [];
  for (let i = 0; i <= RANGS; i++) for (let k = 0; k <= COLONNES; k++) {
    const y = HAUT + (BAS - HAUT) * i / RANGS, a = bord(y, 1), b = bord(y, 2), z = a + (b - a) * k / COLONNES;
    const d = Math.min(1, Math.min(z - a, b - z, y - BAS, HAUT - y) / ARRONDI), p = Math.sqrt(1 - (1 - d) ** 2), x = surface(y, z);
    dehors.push([x + 0.5 - 0.5 * p, y, z * cote]); dedans.push([x + 0.5 + 0.35 * p, y, z * cote]);
  }
  // les deux faces partagent le bord : là, p = 0 et les points se confondent
  const L = COLONNES + 1, surBord = (n) => { const i = Math.floor(n / L), k = n % L; return i === 0 || i === RANGS || k === 0 || k === COLONNES; };
  const sommets = dehors.slice(), rangDedans = dedans.map((s, n) => (surBord(n) ? n : sommets.push(s) - 1)), triangles = [];
  for (let i = 0; i < RANGS; i++) for (let k = 0; k < COLONNES; k++) {
    const q = [i * L + k, i * L + k + 1, (i + 1) * L + k + 1, (i + 1) * L + k];
    [[q[0], q[1], q[2]], [q[0], q[2], q[3]]].forEach((t) => {
      const face = cote < 0 ? t : [t[0], t[2], t[1]], envers = [face[0], face[2], face[1]].map((n) => rangDedans[n]);
      triangles.push(face); if (new Set(envers).size === 3 && !envers.every((n) => n < dehors.length)) triangles.push(envers);
    });
  }
  return { sommets, triangles };
}

function normales({ sommets, triangles }) {
  const N = sommets.map(() => [0, 0, 0]);
  triangles.forEach((t) => {
    const [A, B, C] = t.map((i) => sommets[i]), u = B.map((v, c) => v - A[c]), v = C.map((w, c) => w - A[c]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    t.forEach((i) => n.forEach((x, c) => { N[i][c] += x; }));
  });
  return N.map((n) => { const l = Math.hypot(...n) || 1; return n.map((x) => x / l); });
}

// la part du thorax (le reste suit le tronc), lue chez les muscles du bas du dos à la même hauteur
function partDuThorax(corps) {
  const m = corps.maillages.muscles, g = corps.muscles.indexOf('bas_du_dos'), th = corps.os.indexOf('thorax'), L = [];
  m.sommets.forEach((s, i) => { if (m.muscle[i] === g) L.push([s[1], m.os[i].reduce((t, o, k) => t + (o === th ? m.poids[i][k] : 0), 0)]); });
  return (y) => { let t = 0, p = 0; L.forEach(([h, w]) => { const q = Math.exp(-(((h - y) / 1.2) ** 2)); t += q * w; p += q; }); return t / p; };
}

function prolonger(entree) {
  const corps = lireCorps(entree), m = corps.maillages.muscles, gd = corps.muscles.indexOf('grand_dorsal');
  if (Math.min(...m.sommets.filter((s, i) => m.muscle[i] === gd).map((s) => s[1])) < 110) throw new Error('le grand dorsal de ce corps est déjà prolongé');
  const { gltf: g, bin } = decoderGLB(Buffer.from(JSON.parse(fs.readFileSync(entree, 'utf8')).b64, 'base64'));
  const noeud = g.nodes.find((n) => n.name === 'muscles'), prim = g.meshes[noeud.mesh].primitives[0], A = prim.attributes, peau = g.skins[noeud.skin];
  const liaison = accesseur(g, bin, peau.inverseBindMatrices)[0], joint = (n) => peau.joints.findIndex((j) => g.nodes[j].name === n);
  const vue = g.bufferViews[g.accessors[A.POSITION].bufferView], pas = vue.byteStride, depart = g.accessors[A.POSITION].count, part = partDuThorax(corps);
  const de = (nom) => g.accessors[A[nom]].byteOffset || 0, entier = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
  if (vue.byteLength !== pas * depart || [1, 2, 4, 6, 8, 9].some((c) => liaison[c])) throw new Error('corps : rangement inattendu');

  const lots = [], indices = []; let rang = depart;
  [1, -1].forEach((cote) => {
    const n = nappe(corps, cote), N = normales(n);
    n.sommets.forEach((s, i) => {
      const o = Buffer.alloc(pas), th = Math.round(255 * part(s[1]));
      o.writeUInt8(joint('thorax'), de('JOINTS_0')); o.writeUInt8(joint('tronc'), de('JOINTS_0') + 1);
      o.writeUInt8(gd, de('_MUSCLE'));
      s.forEach((v, c) => o.writeInt16LE(entier((v - liaison[12 + c]) / liaison[5 * c]), de('POSITION') + 2 * c));
      N[i].forEach((v, c) => o.writeInt16LE(entier(v), de('NORMAL') + 2 * c));
      o.writeUInt8(th, de('WEIGHTS_0')); o.writeUInt8(255 - th, de('WEIGHTS_0') + 1);
      lots.push(o);
    });
    n.triangles.forEach((t) => t.forEach((i) => indices.push(rang + i)));
    rang += n.sommets.length;
  });
  if (rang > 65535) throw new Error('corps : trop de sommets pour des indices courts');

  // les nouveaux indices juste après ceux des muscles, les nouveaux sommets juste après les leurs ; tout ce qui suit se décale
  if (indices.length % 2) throw new Error('corps : indices non alignés');
  const accI = g.accessors[prim.indices], vueI = g.bufferViews[accI.bufferView], ins = Buffer.alloc(indices.length * 2);
  indices.forEach((v, k) => ins.writeUInt16LE(v, 2 * k));
  const finI = (vueI.byteOffset || 0) + (accI.byteOffset || 0) + 2 * accI.count, finS = vue.byteOffset + vue.byteLength, som = Buffer.concat(lots);
  if (finI > vue.byteOffset) throw new Error('corps : rangement inattendu');
  g.accessors.forEach((a, k) => { if (a.bufferView === accI.bufferView && k !== prim.indices && (a.byteOffset || 0) >= (accI.byteOffset || 0) + 2 * accI.count) a.byteOffset += ins.length; });
  g.bufferViews.forEach((v) => { if (v === vueI) return; v.byteOffset += ins.length + (v.byteOffset >= finS ? som.length : 0); });
  vueI.byteLength += ins.length; vue.byteLength += som.length; accI.count += indices.length;
  Object.keys(A).forEach((k) => { g.accessors[A[k]].count = rang; });
  let corpsBin = Buffer.concat([bin.slice(0, finI), ins, bin.slice(finI, finS), som, bin.slice(finS)]);
  corpsBin = corpsBin.slice(0, g.buffers[0].byteLength + ins.length + som.length); g.buffers[0].byteLength = corpsBin.length;
  const remplir = (b, c) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4), c)]) : b);
  const J = remplir(Buffer.from(JSON.stringify(g)), 0x20), B = remplir(corpsBin, 0), tete = Buffer.alloc(20), t2 = Buffer.alloc(8);
  tete.writeUInt32LE(0x46546c67, 0); tete.writeUInt32LE(2, 4); tete.writeUInt32LE(28 + J.length + B.length, 8); tete.writeUInt32LE(J.length, 12); tete.writeUInt32LE(0x4e4f534a, 16);
  t2.writeUInt32LE(B.length, 0); t2.writeUInt32LE(0x004e4942, 4);
  return { b64: Buffer.concat([tete, J, t2, B]).toString('base64'), sommets: rang - depart, triangles: indices.length / 3 };
}

if (require.main === module) {
  const entree = process.argv[2] || FICHIER_CORPS, sortie = process.argv[3] || entree, r = prolonger(entree);
  fs.writeFileSync(sortie, JSON.stringify({ b64: r.b64 }));
  console.log('grand dorsal prolongé : ' + r.sommets + ' sommets, ' + r.triangles + ' triangles de plus');
}
module.exports = { prolonger };

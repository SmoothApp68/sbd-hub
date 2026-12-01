'use strict';
// voxels.js — LE CORPS PLEIN, au repos, en voxels de 0,5 cm ; c'est lui qui juge un contact.
//
// Le corps de l'app n'est pas un solide fermé : 22 groupes de muscles et un noyau en 10 morceaux, avec des vides entre eux
// (à la taille, le noyau n'a que 8 cm d'épaisseur derrière les abdominaux) et des fentes entre muscles. Une mesure par
// normale y prend la face intérieure d'une coque et plafonne vers 3 cm (leçons 1 et 2) ; une enveloppe « extérieure »
// fuit par les fentes (essayé et abandonné, 01/12/2026). Ici :
//   1. chaque solide (composante connexe des muscles, morceau du noyau) est rempli par parité le long de x ;
//   2. leur réunion est FERMÉE (dilatation de 1 cm, remplissage du dehors depuis le bord de la grille, puis érosion) :
//      les vides intérieurs et les fentes deviennent du corps, la surface reste celle des solides ;
//   3. chaque voxel du corps appartient à l'os dominant du sommet le plus proche ; sa PROFONDEUR est sa distance
//      euclidienne exacte au dehors (transformée de distance, Felzenszwalb & Huttenlocher 2012).
// Un point posé p est DANS l'os b si T_b⁻¹(p) tombe dans un voxel du corps qui appartient à b ; sa profondeur est celle du
// voxel. Rien ne plafonne avant le milieu du membre ou du tronc.
const C = require('./corps.js');
const M = require('./maths.js');

const H = 0.5;                     // taille d'un voxel (cm)
const FERMETURE = 2;               // rayon de la fermeture, en voxels (1 cm)

function composantes(m) {
  const N = m.sommets.length, par = Array.from({ length: N }, (_, i) => i);
  const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  // les sommets confondus (coutures) se soudent
  const vus = new Map();
  m.sommets.forEach((p, i) => { const k = p.map((x) => Math.round(x * 1000)).join(','); if (vus.has(k)) par[f(i)] = f(vus.get(k)); else vus.set(k, i); });
  m.triangles.forEach(([a, b, c]) => { const r = f(a); par[f(b)] = r; par[f(c)] = r; });
  const out = new Map(); m.triangles.forEach((t, i) => { const r = f(t[0]); if (!out.has(r)) out.set(r, []); out.get(r).push(i); });
  return [...out.values()];
}

// les RÉGIONS du corps plein : chacune est fermée à part (une fermeture du corps entier comblerait l'aisselle)
const REGIONS = { tronc: { fermeture: 5, tranches: true }, tete: { fermeture: 1 }, membre_sup_d: { fermeture: 1 }, membre_sup_g: { fermeture: 1 }, membre_inf_d: { fermeture: 1.5 }, membre_inf_g: { fermeture: 1.5 } };
function regionDe(fam) { return /^(bras|avant_bras)_/.test(fam) ? 'membre_sup_' + fam.slice(-1) : /^(jambe|pied)_/.test(fam) ? 'membre_inf_' + fam.slice(-1) : fam; }

let cache = null;
function corpsPlein() {
  if (cache) return cache;
  const corps = C.lireCorps(), mesh = ['muscles', 'noyau'].map((n) => corps.maillages[n]);
  // les solides, chacun rangé dans la région de la majorité de ses sommets
  const solides = {}; Object.keys(REGIONS).forEach((r) => { solides[r] = []; });
  for (const m of mesh) for (const tris of composantes(m)) {
    const vote = {}; tris.forEach((t) => m.triangles[t].forEach((v) => { const r = regionDe(C.FAMILLE(corps.os[C.osDominant(m, v)])); vote[r] = (vote[r] || 0) + 1; }));
    const r = Object.keys(vote).sort((a, b) => vote[b] - vote[a])[0]; solides[r].push({ m, tris });
  }
  const regions = {};
  for (const [r, opt] of Object.entries(REGIONS)) regions[r] = construireRegion(corps, solides[r], r, opt.fermeture, opt.tranches);
  const osRegion = corps.os.map((o) => regionDe(C.FAMILLE(o)));
  cache = { corps, regions, osRegion, H };
  return cache;
}

function construireRegion(corps, solides, nom, fermetureCm, tranches) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  solides.forEach(({ m, tris }) => tris.forEach((t) => m.triangles[t].forEach((v) => { const p = m.sommets[v]; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } })));
  const marge = fermetureCm + 2, o = mn.map((x) => x - marge), n = mx.map((x, k) => Math.ceil((x + marge - o[k]) / H));
  const [nx, ny, nz] = n, idx = (i, j, k) => (i * ny + j) * nz + k, tot = nx * ny * nz;
  const plein = new Uint8Array(tot);
  // 1. remplissage de chaque solide par parité, colonne par colonne (y, z) au centre des voxels
  for (const { m, tris } of solides) {
    const col = new Map();
    for (const t of tris) {
      const [a, b, c] = m.triangles[t].map((v) => m.sommets[v]);
      const j0 = Math.ceil((Math.min(a[1], b[1], c[1]) - o[1]) / H - 0.5), j1 = Math.floor((Math.max(a[1], b[1], c[1]) - o[1]) / H - 0.5);
      const k0 = Math.ceil((Math.min(a[2], b[2], c[2]) - o[2]) / H - 0.5), k1 = Math.floor((Math.max(a[2], b[2], c[2]) - o[2]) / H - 0.5);
      const d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]); if (Math.abs(d) < 1e-12) continue;
      for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
        const y = o[1] + (j + 0.5) * H + 1.1e-5, z = o[2] + (k + 0.5) * H + 0.7e-5;
        const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / d, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / d;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]), key = j * nz + k;
        if (!col.has(key)) col.set(key, []); col.get(key).push(x);
      }
    }
    for (const [key, xs] of col) {
      if (xs.length % 2) continue;   // colonne qui passe par un trou de la coque : ignorée (la fermeture la rattrape)
      xs.sort((p, q) => p - q); const j = Math.floor(key / nz), k = key % nz;
      for (let s = 0; s < xs.length; s += 2) {
        const i0 = Math.ceil((xs[s] - o[0]) / H - 0.5), i1 = Math.floor((xs[s + 1] - o[0]) / H - 0.5);
        for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) plein[idx(i, j, k)] = 1;
      }
    }
  }
  // 2. fermeture : dilater de r, remplir le dehors depuis le bord de la grille, éroder de r (distances exactes).
  //    Le tronc est ouvert au cou, aux épaules et aux hanches (les autres régions s'y attachent) : il se ferme TRANCHE PAR
  //    TRANCHE horizontale (y), où ces ouvertures n'existent pas — seule reste la fente entre deux muscles.
  const corpsV = tranches ? fermerParTranches(plein, n, fermetureCm) : fermer(plein, n, fermetureCm);
  // 3. profondeur : distance au dehors du corps fermé, en cm, en champ SIGNÉ au demi-voxel près (la surface passe entre un
  //    centre de voxel du corps et un centre de voxel du dehors) ; lu par interpolation trilinéaire (lecture au mm, pas au voxel)
  const prof = distanceAuDehors(corpsV, n), hors = new Uint8Array(tot);
  for (let q = 0; q < tot; q++) hors[q] = corpsV[q] ? 0 : 1;
  const dHors = distanceAuDehors(hors, n), sdf = new Float32Array(tot);
  for (let q = 0; q < tot; q++) sdf[q] = corpsV[q] ? prof[q] - H / 2 : -(dHors[q] - H / 2);
  // l'os de chaque voxel : l'os dominant du sommet le plus proche de la région
  const sommets = [];
  solides.forEach(({ m, tris }) => { const vus = new Set(); tris.forEach((t) => m.triangles[t].forEach((v) => { if (vus.has(v)) return; vus.add(v); sommets.push([m.sommets[v], C.osDominant(m, v)]); })); });
  const os = new Int8Array(tot).fill(-1), G = new Map(), gk = (a, b, c) => a + ',' + b + ',' + c, CS = 2;
  sommets.forEach((s, i) => { const k = gk(...s[0].map((x) => Math.floor(x / CS))); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const q = idx(i, j, k); if (!corpsV[q]) continue;
    const p = [o[0] + (i + 0.5) * H, o[1] + (j + 0.5) * H, o[2] + (k + 0.5) * H], c = p.map((x) => Math.floor(x / CS));
    let best = Infinity, b = -1;
    for (let r = 0; r < 15 && (b < 0 || (r - 1) * CS < Math.sqrt(best)); r++) {
      for (let a = -r; a <= r; a++) for (let e = -r; e <= r; e++) for (let f = -r; f <= r; f++) {
        if (Math.max(Math.abs(a), Math.abs(e), Math.abs(f)) !== r) continue;
        const l = G.get(gk(c[0] + a, c[1] + e, c[2] + f)); if (!l) continue;
        for (const s of l) { const v = sommets[s][0], d = (v[0] - p[0]) ** 2 + (v[1] - p[1]) ** 2 + (v[2] - p[2]) ** 2; if (d < best) { best = d; b = sommets[s][1]; } }
      }
    }
    os[q] = b;
  }
  return { nom, o, n, H, corpsV, prof, sdf, os, idx };
}

function fermer(plein, n, fermetureCm) {
  const [nx, ny, nz] = n, idx = (i, j, k) => (i * ny + j) * nz + k, tot = nx * ny * nz;
  const vide = new Uint8Array(tot); for (let q = 0; q < tot; q++) vide[q] = plein[q] ? 0 : 1;
  const dPlein = distanceAuDehors(vide, n);
  const dil = new Uint8Array(tot); for (let q = 0; q < tot; q++) dil[q] = plein[q] || dPlein[q] <= fermetureCm ? 1 : 0;
  const dehors = new Uint8Array(tot), pile = [];
  const pousser = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return; const q = idx(i, j, k); if (dehors[q] || dil[q]) return; dehors[q] = 1; pile.push(q); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { pousser(i, j, 0); pousser(i, j, nz - 1); }
  if (ny > 1) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { pousser(i, 0, k); pousser(i, ny - 1, k); }   // une tranche (ny = 1) n'a pas de bord en y
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { pousser(0, j, k); pousser(nx - 1, j, k); }
  while (pile.length) { const q = pile.pop(), k = q % nz, j = ((q - k) / nz) % ny, i = (q - k - j * nz) / (ny * nz);
    pousser(i + 1, j, k); pousser(i - 1, j, k); pousser(i, j + 1, k); pousser(i, j - 1, k); pousser(i, j, k + 1); pousser(i, j, k - 1); }
  const pasDehors = new Uint8Array(tot); for (let q = 0; q < tot; q++) pasDehors[q] = dehors[q] ? 0 : 1;
  const dDehors = distanceAuDehors(pasDehors, n);
  const out = new Uint8Array(tot); for (let q = 0; q < tot; q++) out[q] = plein[q] || (pasDehors[q] && dDehors[q] > fermetureCm) ? 1 : 0;
  return out;
}
function fermerParTranches(plein, n, fermetureCm) {
  const [nx, ny, nz] = n, out = new Uint8Array(plein.length), t = new Uint8Array(nx * nz);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) t[i * nz + k] = plein[(i * ny + j) * nz + k];
    const f = fermer(t, [nx, 1, nz], fermetureCm);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out[(i * ny + j) * nz + k] = f[i * nz + k];
  }
  return out;
}

function dilater(v, n, r) {
  const [nx, ny, nz] = n, out = new Uint8Array(v.length), offs = [];
  for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) if (a * a + b * b + c * c <= r * r) offs.push([a, b, c]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    if (!v[(i * ny + j) * nz + k]) continue;
    for (const [a, b, c] of offs) { const x = i + a, y = j + b, z = k + c; if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) out[(x * ny + y) * nz + z] = 1; }
  }
  return out;
}

// transformée de distance euclidienne exacte (séparable, enveloppe inférieure de paraboles)
function edt1(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function distanceAuDehors(corpsV, n) {
  const [nx, ny, nz] = n, INF = 1e12, D = new Float64Array(corpsV.length);
  for (let q = 0; q < D.length; q++) D[q] = corpsV[q] ? INF : 0;
  const m = Math.max(nx, ny, nz), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  const passe = (len, at) => { for (let q = 0; q < len; q++) f[q] = D[at(q)]; edt1(f, len, d, v, z); for (let q = 0; q < len; q++) D[at(q)] = d[q]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) passe(nz, (q) => (i * ny + j) * nz + q);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) passe(ny, (q) => (i * ny + q) * nz + k);
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) passe(nx, (q) => (q * ny + j) * nz + k);
  const P = new Float32Array(D.length); for (let q = 0; q < D.length; q++) P[q] = Math.sqrt(D[q]) * H;
  return P;
}

// la profondeur (cm) d'un point du REPOS dans une région : le champ signé interpolé (trilinéaire) ; 0 dehors. Avec `bi`, le
// point ne compte que si un des 8 voxels voisins du corps appartient à l'os `bi`.
function profondeurRepos(R, p, bi) {
  const fx = (p[0] - R.o[0]) / R.H - 0.5, fy = (p[1] - R.o[1]) / R.H - 0.5, fz = (p[2] - R.o[2]) / R.H - 0.5;
  const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
  if (i < 0 || j < 0 || k < 0 || i + 1 >= R.n[0] || j + 1 >= R.n[1] || k + 1 >= R.n[2]) return 0;
  const u = fx - i, v = fy - j, w = fz - k; let val = 0, a = false;
  for (let di = 0; di < 2; di++) for (let dj = 0; dj < 2; dj++) for (let dk = 0; dk < 2; dk++) {
    const q = R.idx(i + di, j + dj, k + dk), wt = (di ? u : 1 - u) * (dj ? v : 1 - v) * (dk ? w : 1 - w);
    val += wt * R.sdf[q]; if (R.corpsV[q] && (bi === undefined || R.os[q] === bi)) a = true;
  }
  return val > 0 && a ? val : 0;
}
// la profondeur d'un point POSÉ dans les os `cibles` (noms) de la pose `monde` : max sur ces os de la profondeur de T_b⁻¹(p)
// dans la région de b, au voxel qui appartient à b
function profondeurPosee(V, monde, p, cibles) {
  let m = 0;
  for (const b of cibles) {
    const bi = V.corps.os.indexOf(b), R = V.regions[V.osRegion[bi]];
    const d = profondeurRepos(R, M.Commun.inverser(monde[b], p), bi); if (d > m) m = d;
  }
  return m;
}

module.exports = { corpsPlein, profondeurRepos, profondeurPosee, regionDe, REGIONS, H };

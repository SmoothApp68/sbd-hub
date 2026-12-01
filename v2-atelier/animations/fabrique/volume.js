'use strict';
// volume.js — un volume FERMÉ (une composante du noyau, posée) : dedans / dehors par lancer de rayons, et profondeur =
// distance au triangle le plus proche. Pas de normale : la profondeur croît jusqu'au milieu du volume (leçons 1 et 2 : la
// mesure par normale plafonnait vers 3 cm et prenait la face intérieure des coques fines).
//   construire(points, triangles) : points = sommets posés (tableau complet), triangles = [[a, b, c]] (index dans points)
//   dedans(vol, p)        : vrai si p est dans le volume (vote de trois rayons : +x, −x, +x décalé)
//   distance(vol, p)      : distance (cm) de p à la surface
//   profondeur(vol, pts)  : { max, n, ou } — la plus grande profondeur d'un point DEDANS (0 si aucun), combien sont dedans
const CELL = 2;

function construire(points, triangles) {
  const T = triangles.map(([a, b, c]) => [points[a], points[b], points[c]]);
  const bb = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  T.forEach((t) => t.forEach((p) => { for (let k = 0; k < 3; k++) { if (p[k] < bb.min[k]) bb.min[k] = p[k]; if (p[k] > bb.max[k]) bb.max[k] = p[k]; } }));
  const grille = new Map(), cle = (j, k) => j * 100003 + k;
  T.forEach((t, i) => {
    const y0 = Math.floor(Math.min(t[0][1], t[1][1], t[2][1]) / CELL), y1 = Math.floor(Math.max(t[0][1], t[1][1], t[2][1]) / CELL);
    const z0 = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / CELL), z1 = Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / CELL);
    for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) { const c = cle(j, k); if (!grille.has(c)) grille.set(c, []); grille.get(c).push(i); }
  });
  return { T, bb, grille, cle };
}

// nombre de traversées du rayon partant de p dans la direction sx (±1) le long de x
function traversees(vol, p, sx) {
  const l = vol.grille.get(vol.cle(Math.floor(p[1] / CELL), Math.floor(p[2] / CELL))); if (!l) return 0;
  let n = 0;
  for (const i of l) {
    const [a, b, c] = vol.T[i];
    const d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]); if (Math.abs(d) < 1e-12) continue;
    const u = ((p[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (p[2] - a[2])) / d, v = ((b[1] - a[1]) * (p[2] - a[2]) - (p[1] - a[1]) * (b[2] - a[2])) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]);
    if ((x - p[0]) * sx > 0) n++;
  }
  return n;
}
function dedans(vol, p) {
  const b = vol.bb; if (p[0] < b.min[0] || p[0] > b.max[0] || p[1] < b.min[1] || p[1] > b.max[1] || p[2] < b.min[2] || p[2] > b.max[2]) return false;
  const v1 = traversees(vol, p, 1) % 2, v2 = traversees(vol, p, -1) % 2;
  if (v1 === v2) return v1 === 1;
  return traversees(vol, [p[0], p[1] + 1.3e-3, p[2] + 0.7e-3], 1) % 2 === 1;
}

// distance d'un point à un triangle (Ericson, « Real-Time Collision Detection », 5.1.5)
function distTri(p, a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const d1 = dot(ab, ap), d2 = dot(ac, ap); let q;
  if (d1 <= 0 && d2 <= 0) q = a;
  else {
    const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]], d3 = dot(ab, bp), d4 = dot(ac, bp);
    if (d3 >= 0 && d4 <= d3) q = b;
    else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); q = [a[0] + v * ab[0], a[1] + v * ab[1], a[2] + v * ab[2]]; }
      else {
        const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], d5 = dot(ab, cp), d6 = dot(ac, cp);
        if (d6 >= 0 && d5 <= d6) q = c;
        else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); q = [a[0] + w * ac[0], a[1] + w * ac[1], a[2] + w * ac[2]]; }
          else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); q = [b[0] + w * (c[0] - b[0]), b[1] + w * (c[1] - b[1]), b[2] + w * (c[2] - b[2])]; }
            else { const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; q = [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]; }
          }
        }
      }
    }
  }
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
function distance(vol, p) { let m = Infinity; for (const [a, b, c] of vol.T) { const d = distTri(p, a, b, c); if (d < m) m = d; } return m; }

function profondeur(vol, pts) {
  let max = 0, n = 0, ou = -1;
  pts.forEach((p, i) => { if (!dedans(vol, p)) return; n++; const d = distance(vol, p); if (d > max) { max = d; ou = i; } });
  return { max, n, ou };
}
// profondeur SIGNÉE la plus grande : > 0 dedans (profondeur), < 0 dehors (−écart au plus près). Pour le témoin.
function profondeurSignee(vol, pts) {
  let m = -Infinity;
  for (const p of pts) { const d = distance(vol, p), s = dedans(vol, p) ? d : -d; if (s > m) m = s; }
  return m;
}

module.exports = { construire, dedans, distance, profondeur, profondeurSignee, distTri };

// ── la surface la plus proche, avec son côté : pour une surface ORIENTÉE (normales vers le dehors, triangles extérieurs
//    seulement, enveloppe.js), le signe vient du triangle le plus proche — jamais d'une face intérieure, il n'y en a pas. ──
const CELL3 = 3;
function construireProche(points, triangles) {
  const T = triangles.map(([a, b, c]) => [points[a], points[b], points[c]]);
  const N = T.map(([a, b, c]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; });
  const g = new Map(), k3 = (i, j, k) => (i * 73856093) ^ (j * 19349663) ^ (k * 83492791);
  T.forEach((t, n) => {
    const lo = [0, 1, 2].map((d) => Math.floor(Math.min(t[0][d], t[1][d], t[2][d]) / CELL3)), hi = [0, 1, 2].map((d) => Math.floor(Math.max(t[0][d], t[1][d], t[2][d]) / CELL3));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const c = k3(i, j, k); if (!g.has(c)) g.set(c, []); g.get(c).push(n); }
  });
  return { T, N, g, k3 };
}
// { d, s } : distance à la surface, s = +1 dehors, −1 dedans ; `rmax` : au-delà, rend { d: Infinity }
function plusProche(S, p, rmax) {
  rmax = rmax || 30;
  const c = [0, 1, 2].map((d) => Math.floor(p[d] / CELL3)); let best = Infinity, bi = -1;
  const vus = new Set();
  for (let r = 0; r * CELL3 <= rmax + CELL3; r++) {
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
      const l = S.g.get(S.k3(c[0] + i, c[1] + j, c[2] + k)); if (!l) continue;
      for (const n of l) { if (vus.has(n)) continue; vus.add(n); const [a, b, cc] = S.T[n], d = distTri(p, a, b, cc); if (d < best - 1e-9 || (Math.abs(d - best) <= 1e-9 && bi >= 0 && cote(S, n, p) < cote(S, bi, p))) { best = d; bi = n; } }
    }
    if (best <= r * CELL3) break;
  }
  if (bi < 0) return { d: Infinity, s: 1 };
  return { d: best, s: cote(S, bi, p) >= 0 ? 1 : -1, tri: bi };
}
function cote(S, n, p) { const a = S.T[n][0], m = S.N[n]; return (p[0] - a[0]) * m[0] + (p[1] - a[1]) * m[1] + (p[2] - a[2]) * m[2]; }

module.exports.construireProche = construireProche;
module.exports.plusProche = plusProche;

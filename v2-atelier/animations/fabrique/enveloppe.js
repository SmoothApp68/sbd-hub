'use strict';
// enveloppe.js — LA PEAU EXTÉRIEURE du corps, la seule surface qui juge un contact.
// Le corps de l'app n'est pas un solide : c'est une réunion de solides (22 groupes de muscles, le noyau en 10 morceaux) avec
// des vides entre eux (à la taille, le noyau ne fait que 8 cm d'épaisseur derrière les abdominaux). Une mesure par normale y
// prend la face intérieure d'une coque (leçon 2) ; une mesure par volume d'un seul morceau ne voit pas le reste.
// Ici : au repos, chaque triangle (muscles + noyau) est EXTÉRIEUR si un rayon parti de son centre, dans un cône de 40° autour
// de sa normale (l'enroulement est cohérent : volumes signés tous positifs), sort du corps sans rien toucher. Une région
// (tronc, bras droit…) est la réunion de ses triangles extérieurs, posée à chaque image : un point est DEDANS par lancer de
// rayons (volume.js), et sa profondeur est sa distance à cette peau extérieure — jamais à une face intérieure.
const C = require('./corps.js');
const Pe = require('./peau.js');
const V = require('./volume.js');
const S = require('./squelette.js');

const MAILLAGES = ['muscles', 'noyau'];

// ── un BVH minimal pour les rayons quelconques (classement au repos seulement) ──
function bvh(T) {
  const idx = T.map((_, i) => i), cen = T.map((t) => [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3));
  function noeud(l) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    l.forEach((i) => T[i].forEach((p) => { for (let k = 0; k < 3; k++) { if (p[k] < mn[k]) mn[k] = p[k]; if (p[k] > mx[k]) mx[k] = p[k]; } }));
    if (l.length <= 8) return { mn, mx, f: l };
    const ext = [0, 1, 2].map((k) => mx[k] - mn[k]), ax = ext.indexOf(Math.max(...ext));
    l.sort((a, b) => cen[a][ax] - cen[b][ax]); const m = l.length >> 1;
    return { mn, mx, g: noeud(l.slice(0, m)), d: noeud(l.slice(m)) };
  }
  return noeud(idx);
}
function boite(n, o, inv) {
  let t0 = 0, t1 = Infinity;
  for (let k = 0; k < 3; k++) { let a = (n.mn[k] - o[k]) * inv[k], b = (n.mx[k] - o[k]) * inv[k]; if (a > b) { const x = a; a = b; b = x; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; }
  return true;
}
function touche(T, n, o, d, inv, sauf) {
  if (!boite(n, o, inv)) return false;
  if (n.f) {
    for (const i of n.f) {
      if (i === sauf) continue; const [a, b, c] = T[i];
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
      if (Math.abs(det) < 1e-12) continue; const id = 1 / det, s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
      const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) * id; if (u < 0 || u > 1) continue;
      const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
      const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * id; if (v < 0 || u + v > 1) continue;
      if ((e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * id > 1e-4) return true;
    }
    return false;
  }
  return touche(T, n.g, o, d, inv, sauf) || touche(T, n.d, o, d, inv, sauf);
}

let cache = null;
function enveloppe() {
  if (cache) return cache;
  const corps = C.lireCorps(), repos = {}; S.OS.forEach((o) => { repos[o] = { q: [0, 0, 0, 1], t: [0, 0, 0] }; });
  const tri = [], T = [];   // tri : { m (maillage), v: [a, b, c], region }
  let base = 0; const decalage = {};
  for (const nm of MAILLAGES) {
    const m = corps.maillages[nm]; decalage[nm] = base;
    m.triangles.forEach((t) => { tri.push({ m: nm, v: t, g: t.map((i) => i + base), region: C.FAMILLE(corps.os[C.osDominant(m, t[0])]) }); T.push(t.map((i) => m.sommets[i])); });
    base += m.sommets.length;
  }
  const arbre = bvh(T);
  const cone = (n) => {   // n et 8 directions à 40° autour
    const a = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], u = norm(cross(n, a)), w = cross(n, u), o = [n];
    for (let k = 0; k < 8; k++) { const th = k * Math.PI / 4, s = Math.sin(40 * Math.PI / 180), c = Math.cos(40 * Math.PI / 180);
      o.push(norm([n[0] * c + (u[0] * Math.cos(th) + w[0] * Math.sin(th)) * s, n[1] * c + (u[1] * Math.cos(th) + w[1] * Math.sin(th)) * s, n[2] * c + (u[2] * Math.cos(th) + w[2] * Math.sin(th)) * s])); }
    return o;
  };
  tri.forEach((t, i) => {
    const [a, b, c] = T[i], n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    const o = [(a[0] + b[0] + c[0]) / 3 + n[0] * 0.01, (a[1] + b[1] + c[1]) / 3 + n[1] * 0.01, (a[2] + b[2] + c[2]) / 3 + n[2] * 0.01];
    t.exterieur = cone(n).some((d) => !touche(T, arbre, o, d, d.map((x) => 1 / x), i));
  });
  cache = { corps, tri, decalage };
  return cache;
}
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

// les points posés des deux maillages, bout à bout (index globaux de `tri[].g`)
function poserTout(monde) {
  const E = enveloppe(), pts = [];
  for (const nm of MAILLAGES) Pe.poser(E.corps, nm, monde).forEach((p) => pts.push(p));
  return pts;
}
// le volume d'une ou plusieurs régions, posé
function region(pts, regions) {
  const E = enveloppe();
  return V.construire(pts, E.tri.filter((t) => t.exterieur && regions.includes(t.region)).map((t) => t.g));
}
// les sommets (index globaux) d'une région, hors jonction : aucun poids sur un os d'une région `exclues`
function sommetsDe(regions, exclues) {
  const E = enveloppe(), out = [];
  for (const nm of MAILLAGES) {
    const m = E.corps.maillages[nm], b = E.decalage[nm];
    m.sommets.forEach((_, i) => {
      if (!regions.includes(C.FAMILLE(E.corps.os[C.osDominant(m, i)]))) return;
      for (let k = 0; k < 4; k++) if (m.poids[i][k] > 0.001 && exclues.includes(C.FAMILLE(E.corps.os[m.os[i][k]]))) return;
      out.push(b + i);
    });
  }
  return out;
}

module.exports = { enveloppe, poserTout, region, sommetsDe, MAILLAGES };

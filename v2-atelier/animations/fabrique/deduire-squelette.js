'use strict';
// deduire-squelette.js — retrouve les articulations du corps depuis les animations de l'app (le glTF n'en porte aucune).
// Pour deux os A et B qui partagent une articulation, son centre c vérifie T_A(c) = T_B(c) à chaque pose : moindres carrés
// sur toutes les poses (départ, fin et une image sur `pas`). Pour une charnière (coude, genou), l'axe est la moyenne des axes
// de la rotation relative A⁻¹·B, pesée par son angle.  Usage : node deduire-squelette.js  (imprime la table et les résidus)
const fs = require('fs');
const path = require('path');
const { DOSSIER_MOUVEMENTS } = require('./corps.js');
const M = require('./maths.js');

function matR(q) { const [x, y, z, w] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]; }
function det3(m) { return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
function resoudre3(A, b) { const d = det3(A); return [0, 1, 2].map((i) => det3(A.map((r, k) => r.map((x, j) => (j === i ? b[k] : x)))) / d); }

function lirePoses(dossier, pas) {
  dossier = dossier || DOSSIER_MOUVEMENTS; pas = pas || 4;
  const poses = []; let os = null;
  for (const f of fs.readdirSync(dossier).sort()) {
    if (!f.endsWith('.json') || f === 'corps-glb.json') continue;
    const d = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8'));
    os = os || d.os;
    const ix = d.os.map((n) => os.indexOf(n));
    const prendre = (im) => { const p = {}; im.forEach((b, i) => { p[os[ix[i]]] = { q: M.qNorm(b.slice(0, 4)), t: b.slice(4, 7) }; }); p._f = f; poses.push(p); };
    prendre(d.depart); prendre(d.fin); d.images.forEach((im, k) => { if (k % pas === 0) prendre(im); });
  }
  return poses;
}

function centre(poses, a, b) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
  for (const p of poses) {
    const Ra = matR(p[a].q), Rb = matR(p[b].q), K = Ra.map((r, i) => r.map((x, j) => x - Rb[i][j])), d = M.sub(p[b].t, p[a].t);
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) A[i][j] += K[k][i] * K[k][j]; for (let k = 0; k < 3; k++) v[i] += K[k][i] * d[k]; }
  }
  const c = resoudre3(A, v);
  const r = poses.map((p) => ({ e: M.len(M.sub(M.appliquer(p[a], c), M.appliquer(p[b], c))), f: p._f }));
  const pire = r.reduce((x, y) => (y.e > x.e ? y : x));
  return { c, moyen: r.reduce((s, x) => s + x.e, 0) / r.length, max: pire.e, pireFichier: pire.f };
}

function axeCharniere(poses, a, b) {
  let s = [0, 0, 0];
  for (const p of poses) {
    const rel = M.qNorm(M.qMul(M.qInv(p[a].q), p[b].q)), sn = Math.hypot(rel[0], rel[1], rel[2]);
    if (sn < 0.17) continue;   // moins de 20°
    let ax = [rel[0] / sn, rel[1] / sn, rel[2] / sn]; const ang = 2 * Math.atan2(sn, rel[3]);
    if (M.dot(ax, s) < 0) ax = M.mul(ax, -1);
    s = M.add(s, M.mul(ax, ang));
  }
  return M.norm(s);
}

function deduire(dossier) {
  const poses = lirePoses(dossier);
  const out = { centres: {}, charnieres: {}, poses: poses.length };
  const paires = [['tronc', 'thorax'], ['thorax', 'tete']];
  ['d', 'g'].forEach((c) => paires.push(['thorax', 'omoplate_' + c], ['omoplate_' + c, 'bras_' + c], ['bras_' + c, 'avbp_' + c], ['avbd_' + c, 'main_' + c],
    ['tronc', 'cuisse_' + c], ['cuisse_' + c, 'tibia_' + c], ['tibia_' + c, 'pied_' + c]));
  for (const [a, b] of paires) out.centres[a + '>' + b] = centre(poses, a, b);
  ['d', 'g'].forEach((c) => { out.charnieres['coude_' + c] = axeCharniere(poses, 'bras_' + c, 'avbp_' + c); out.charnieres['genou_' + c] = axeCharniere(poses, 'cuisse_' + c, 'tibia_' + c); });
  return out;
}

if (require.main === module) {
  const r = deduire();
  console.log('poses lues :', r.poses);
  for (const [k, v] of Object.entries(r.centres)) console.log(k.padEnd(24), v.c.map((x) => x.toFixed(2)).join(' ; ').padEnd(26), 'résidu moyen', v.moyen.toFixed(3), 'max', v.max.toFixed(3), v.max > 0.2 ? '(' + v.pireFichier + ')' : '');
  for (const [k, v] of Object.entries(r.charnieres)) console.log(k.padEnd(24), 'axe', v.map((x) => x.toFixed(4)).join(' ; '));
}
module.exports = { deduire, lirePoses, centre, axeCharniere };

'use strict';
// maths.js — vecteurs et quaternions. Les opérations de base viennent de l'APP (v2/js/mouvement.js, `commun`) : la fabrique
// compose les poses exactement comme l'app les lit. Ce fichier n'ajoute que ce que l'app n'a pas.
const path = require('path');
const { RACINE } = require('./corps.js');
const Commun = require(path.join(RACINE, 'v2', 'js', 'mouvement.js')).commun;

const { add, sub, mul, dot, cross, len, norm, qMul, qRot, qInv, qAxe, slerp, appliquer, compose } = Commun;
const DEG = 180 / Math.PI;

function qNorm(q) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
function qDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; }
// angle (degrés) de la rotation qui mène a à b
function qAngle(a, b) { const d = Math.abs(qDot(qNorm(a), qNorm(b))); return 2 * Math.acos(Math.min(1, d)) * DEG; }
// angle (degrés) d'une rotation
function qAngleDe(q) { q = qNorm(q); return 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * DEG; }
// la plus petite rotation qui porte u sur v (unitaires ou non)
function qEntre(u, v) {
  u = norm(u); v = norm(v); const c = dot(u, v);
  if (c < -0.999999) { let ax = cross([1, 0, 0], u); if (len(ax) < 1e-6) ax = cross([0, 1, 0], u); return qAxe(ax, 180); }
  const x = cross(u, v); return qNorm([x[0], x[1], x[2], 1 + c]);
}
// décomposition torsion / balancement autour d'un axe unitaire : q = balancement · torsion ; rend l'angle de torsion (degrés)
function torsion(q, ax) {
  const p = dot([q[0], q[1], q[2]], ax);
  const t = [ax[0] * p, ax[1] * p, ax[2] * p, q[3]], l = Math.hypot(t[0], t[1], t[2], t[3]);
  if (l < 1e-9) return { angle: 180, q: qAxe(ax, 180) };
  const tq = t.map((x) => x / l);
  let a = 2 * Math.atan2(dot([tq[0], tq[1], tq[2]], ax), tq[3]) * DEG;
  if (a > 180) a -= 360; if (a < -180) a += 360;
  return { angle: a, q: tq, balancement: qMul(q, qInv(tq)) };
}
// le même hémisphère que la référence (continuité d'une image à l'autre)
function hemisphere(q, ref) { return ref && qDot(q, ref) < 0 ? q.map((x) => -x) : q; }
// rotation portant le repère (a1, a2) sur (b1, b2) : a1 → b1 exactement, a2 → b2 au mieux
function qRepere(a1, a2, b1, b2) {
  const q1 = qEntre(a1, b1), a2r = qRot(q1, a2), ax = norm(b1);
  const pa = norm(sub(a2r, mul(ax, dot(a2r, ax)))), pb = norm(sub(b2, mul(ax, dot(b2, ax))));
  const ang = Math.atan2(dot(cross(pa, pb), ax), dot(pa, pb)) * DEG;
  return qNorm(qMul(qAxe(ax, ang), q1));
}
function lerp(a, b, k) { return typeof a === 'number' ? a + (b - a) * k : a.map((x, i) => x + (b[i] - x) * k); }
function r4(x) { const v = Math.round(x * 1e4) / 1e4; return v === 0 ? 0 : v; }
function r2(x) { const v = Math.round(x * 100) / 100; return v === 0 ? 0 : v; }

module.exports = { Commun, add, sub, mul, dot, cross, len, norm, qMul, qRot, qInv, qAxe, slerp, appliquer, compose, qNorm, qDot, qAngle, qAngleDe,
  qEntre, torsion, hemisphere, qRepere, lerp, r4, r2, DEG };

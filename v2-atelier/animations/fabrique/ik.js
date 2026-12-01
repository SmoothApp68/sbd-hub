'use strict';
// ik.js — IK analytique à deux os avec une VRAIE charnière (coude, genou : l'axe déduit des animations, squelette.js).
//   deuxOs({ racine, haut, bas, bout, axe, parentQ, cible, pole, borne })
//     racine : le centre de l'articulation haute (épaule, hanche), au repos ; haut : le centre de la charnière au repos ;
//     bout : le centre du bout (poignet, cheville) au repos ; axe : l'axe de la charnière (repère de l'os haut, au repos) ;
//     origine : où est la racine dans le monde ; cible : où doit aller le bout ; pole : direction (monde) vers laquelle
//     pointe la charnière (le coude, le genou) ; borne : [min, max] de l'angle de charnière (degrés).
//   Rend { qHaut (monde), angle (charnière, degrés, + = flexion), qBas (monde), atteint (cm d'écart au bout, 0 si atteint) }.
// La flexion est une rotation PURE autour de l'axe : l'os bas n'a aucune torsion par rapport à l'os haut (ce qu'ont les
// 481 animations : torsion d'avbp autour de l'avant-bras = 0).
const M = require('./maths.js');

function rot(axe, deg, v) { return M.qRot(M.qAxe(axe, deg), v); }

function deuxOs(o) {
  const u0 = M.sub(o.haut, o.racine), l0 = M.sub(o.bout, o.haut), h = M.norm(o.axe);
  const D = M.sub(o.cible, o.origine), d = M.len(D);
  const hl = M.dot(h, l0), uh = M.dot(u0, h);
  // |u0 + R(h,θ) l0|² = K + A cos θ + B sin θ
  const K = M.dot(u0, u0) + M.dot(l0, l0) + 2 * uh * hl, A = 2 * (M.dot(u0, l0) - uh * hl), B = 2 * M.dot(u0, M.cross(h, l0));
  const R = Math.hypot(A, B), phi = Math.atan2(B, A), borne = o.borne || [-15, 165];
  let c = (d * d - K) / R, atteint = 0;
  if (c > 1) c = 1; if (c < -1) c = -1;
  const cand = [phi + Math.acos(c), phi - Math.acos(c)].map((x) => { let a = x * M.DEG; while (a > 180) a -= 360; while (a < -180) a += 360; return a; });
  // la racine dans la borne ; à défaut la plus proche
  const dist = (a) => (a < borne[0] ? borne[0] - a : a > borne[1] ? a - borne[1] : 0);
  cand.sort((x, y) => dist(x) - dist(y) || Math.abs(x - (o.prefere || 0)) - Math.abs(y - (o.prefere || 0)));
  let ang = Math.min(borne[1], Math.max(borne[0], cand[0]));
  const w = M.add(u0, rot(h, ang, l0));
  atteint = Math.abs(M.len(w) - d);
  // l'os haut porte w sur D, et le coude (la part de u0 perpendiculaire à w) vers le pôle
  const qHaut = M.qRepere(w, u0, D, o.pole);
  const qBas = M.qNorm(M.qMul(qHaut, M.qAxe(h, ang)));
  return { qHaut, angle: ang, qBas, atteint };
}

module.exports = { deuxOs };

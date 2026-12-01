'use strict';
// cadrage.js — la caméra d'une animation : `Commun.chercherCamera` de l'app (mêmes marges, réserve 0,003) sur la peau posée
// (tous les sommets des maillages visibles) et les points de cadrage du matériel, aux 12 instants de `Commun.instants12`.
// Pour aller vite, chaque nuage est réduit à ses points EXTRÊMES (le plus loin dans 600 directions de la sphère) : un point
// qui n'est extrême dans aucune direction est à l'intérieur de l'enveloppe et ne borde jamais l'image.
const M = require('./maths.js');
const Pe = require('./peau.js');
const Cm = M.Commun;

const DIRS = (() => { const n = 600, o = [], g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y); o.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r]); } return o; })();
function extremes(pts) {
  const garde = new Set();
  for (const d of DIRS) { let b = -1, bv = -Infinity; for (let i = 0; i < pts.length; i++) { const v = pts[i][0] * d[0] + pts[i][1] * d[1] + pts[i][2] * d[2]; if (v > bv) { bv = v; b = i; } } garde.add(b); }
  return [...garde].map((i) => pts[i]);
}

function nuages(corps, A) {
  const dev = Cm.developper(A.materiel);
  return Cm.instants12(A).map((t) => {
    const e = Cm.poseA(A, t), pts = [];
    for (const nm of Pe.visibles(A)) Pe.poser(corps, nm, e.os).forEach((p) => pts.push(p));
    return extremes(pts).concat(Cm.pointsCadre(dev, e));
  });
}

function camera(corps, A) { return Cm.chercherCamera(nuages(corps, A), A, Cm.hauteurDe(A)); }

module.exports = { camera, nuages, extremes };

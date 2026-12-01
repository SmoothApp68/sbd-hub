'use strict';
// peau.js — la peau posée : skinning linéaire (le calcul de three.js : Σ poids · (q·v + t)), sur les sommets au repos de corps.js.
// `monde` : { os: {q, t} } (pose.js). Rend un tableau de points [x, y, z] (cm), dans l'ordre des sommets du maillage.
const M = require('./maths.js');

function matrices(corps, monde) {
  return corps.os.map((n) => {
    const T = monde[n]; if (!T) throw new Error('peau : os sans pose ' + n);
    const [x, y, z, w] = M.qNorm(T.q);
    return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), T.t[0],
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), T.t[1],
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), T.t[2]];
  });
}

// `liste` : facultatif, les index de sommets à poser (sinon tous)
function poser(corps, maillage, monde, liste) {
  const m = typeof maillage === 'string' ? corps.maillages[maillage] : maillage, R = matrices(corps, monde);
  const idx = liste || m.sommets.map((_, i) => i), out = new Array(idx.length);
  for (let k = 0; k < idx.length; k++) {
    const i = idx[k], v = m.sommets[i], o = m.os[i], w = m.poids[i]; let x = 0, y = 0, z = 0;
    for (let j = 0; j < 4; j++) {
      if (!w[j]) continue; const r = R[o[j]];
      x += w[j] * (r[0] * v[0] + r[1] * v[1] + r[2] * v[2] + r[3]);
      y += w[j] * (r[4] * v[0] + r[5] * v[1] + r[6] * v[2] + r[7]);
      z += w[j] * (r[8] * v[0] + r[9] * v[1] + r[10] * v[2] + r[11]);
    }
    out[k] = [x, y, z];
  }
  return out;
}

// les maillages visibles d'une animation (ceux que l'app dessine) : muscles, noyau, la main choisie, les mains à plat
function visibles(meta) {
  const l = ['muscles', 'noyau', { B: 'mains_B', D: 'mains_D', O: 'mains_O' }[meta.main || 'D']];
  if (meta.mainG === 'P') l.push('mains_P_g'); if (meta.mainD === 'P') l.push('mains_P_d');
  return l;
}

module.exports = { poser, matrices, visibles };

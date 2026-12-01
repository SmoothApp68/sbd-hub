'use strict';
// communs.js — le vocabulaire des recettes : des angles ANATOMIQUES (degrés) → les rotations locales du modèle articulé.
// Repère du corps : x devant, y haut, z côté droit. Tout se décrit pour le côté DROIT ; le gauche est son miroir (z → −z).
// Une famille de gestes (squat, développé, curl…) est une fonction sans état qui rend `cibles(p)` ; un défaut d'un commun se
// corrige par une OPTION (leçon 4), jamais en changeant ce que rendent les autres recettes.
const M = require('./maths.js');
const S = require('./squelette.js');

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
// un quaternion du côté droit → le même geste à gauche (miroir du plan z = 0 : q → (−x, −y, z, w))
const miroir = (q) => [-q[0], -q[1], q[2], q[3]];
const cote = (c, q) => (c === 'g' ? miroir(q) : q);

const axeLong = (haut, bas) => M.norm(M.sub(S.centre(bas), S.centre(haut)));
const AXE_BRAS = axeLong('epaule', 'coude'), AXE_CUISSE = axeLong('hanche', 'genou'), AXE_PIED = [1, 0, 0];

// flexion (vers l'avant, autour de +z) · abduction (vers le dehors, autour de −x à droite) · rotation propre autour de l'os
function articulaire(axe, o) {
  o = o || {};
  return M.qNorm(M.qMul(M.qMul(M.qAxe(Z, o.flexion || 0), M.qAxe(X, -(o.abduction || 0))), M.qAxe(axe, o.rotation || 0)));
}
const bras = (c, o) => cote(c, articulaire(AXE_BRAS, o));            // épaule (bras / omoplate)
const cuisse = (c, o) => cote(c, articulaire(AXE_CUISSE, o));        // hanche (cuisse / tronc)
// cheville : flexion dorsale (+, la pointe monte : autour de +z) · inversion (+, la plante vers le dedans) · rotation (pointe dehors +)
const pied = (c, o) => { o = o || {}; return cote(c, M.qNorm(M.qMul(M.qMul(M.qAxe(Z, o.dorsale || 0), M.qAxe(X, -(o.inversion || 0))), M.qAxe(Y, -(o.rotation || 0))))); };
// le tronc dans le monde : penché en avant de `inclinaison` (autour de −z), tourné de `lacet` (autour de y), couché : `tangage`
const tronc = (o) => { o = o || {}; return M.qNorm(M.qMul(M.qAxe(Y, o.lacet || 0), M.qAxe(Z, -(o.inclinaison || 0)))); };
// le pli du rachis (thorax / tronc) : flexion (+ en avant) et extension (−), inclinaison latérale, rotation
const rachis = (o) => { o = o || {}; return M.qNorm(M.qMul(M.qMul(M.qAxe(Z, -(o.flexion || 0)), M.qAxe(X, o.inclinaison || 0)), M.qAxe(Y, o.rotation || 0))); };
const tete = (o) => { o = o || {}; return M.qNorm(M.qMul(M.qAxe(Z, -(o.flexion || 0)), M.qAxe(Y, o.rotation || 0))); };
// l'omoplate : élévation (+ : monte, autour de x à droite) et rétraction (+ : vers l'arrière, autour de y)
const omoplate = (c, o) => { o = o || {}; return cote(c, M.qNorm(M.qMul(M.qAxe(X, -(o.elevation || 0)), M.qAxe(Y, o.retraction || 0)))); };
// le poignet : extension (+, le dos de la main monte vers l'avant-bras) et inclinaison (+ radiale)
const poignet = (c, o) => { o = o || {}; return cote(c, M.qNorm(M.qMul(M.qAxe(Z, -(o.extension || 0)), M.qAxe(X, o.inclinaison || 0)))); };

// interpolations de cibles
const L = (a, b, p) => a + (b - a) * p;
const LV = (a, b, p) => M.lerp(a, b, p);
const LO = (a, b, p) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = L(a[k] || 0, b[k] || 0, p); return o; };

// les étapes classiques d'une répétition : pause au départ, aller, pause en fin, retour
function etapesClassiques(o) {
  const t = [0, o.pauseDepart, o.pauseDepart + o.aller, o.pauseDepart + o.aller + o.pauseFin, o.pauseDepart + o.aller + o.pauseFin + o.retour].map((x) => Math.round(x * 1e6) / 1e6);
  return {
    dur: o.dur !== undefined ? o.dur : t[4],
    instants: { depart: { p: 0, t: 0 }, fin: { p: 1, t: t[2] } },
    etapes: [{ de: 'depart', a: 'depart', t0: t[0], t1: t[1] }, { de: 'depart', a: 'fin', t0: t[1], t1: t[2] }, { de: 'fin', a: 'fin', t0: t[2], t1: t[3] }, { de: 'fin', a: 'depart', t0: t[3], t1: o.dur !== undefined ? o.dur : t[4] }]
  };
}

// LES PRISES : le point de la main (repère du corps au repos) où passe l'axe de ce qu'elle tient, et cet axe. Relevées par
// l'import sur les animations de l'app (01/12/2026) : main « D » (poing fermé) sur developpe_couche_barre, curl_biceps_barre,
// souleve_de_terre_barre (écart ≤ 0,1 cm entre elles) ; main « B » (barre posée dans la main ouverte) sur squat_barre.
const PRISES = { D: { local: [5.6, 77.45, 28.1], axeLocal: [0.13, -0.07, -0.99] }, B: { local: [5.26, 78.55, 28.35], axeLocal: [0.245, -0.812, -0.529] } };
function prise(main, c) { const p = PRISES[main]; return c === 'g' ? { local: S.miroirPoint(p.local), axeLocal: S.miroirPoint(p.axeLocal) } : { local: p.local.slice(), axeLocal: p.axeLocal.slice() }; }

module.exports = { PRISES, prise, X, Y, Z, miroir, cote, articulaire, bras, cuisse, pied, tronc, rachis, tete, omoplate, poignet, L, LV, LO, etapesClassiques, AXE_BRAS, AXE_CUISSE, AXE_PIED };

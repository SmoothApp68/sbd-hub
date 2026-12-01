'use strict';
// pose.js — le modèle articulé ↔ les 30 os du format 8.
//   monde    : { nom: {q, t} } pour les 30 os (ce que lit l'app : la transformation de chaque os dans le repère du corps)
//   articulée: { racine: {q, t} (le tronc), loc: { enfant: q } } — q_enfant = q_parent · loc ; le centre de l'articulation
//              reste où le parent le porte. Les os `_mi` ne sont jamais posés : ils sont à ½ (slerp) entre parent et enfant.
// C'est la SEULE façon de produire une pose (poseur, import, assembleur) : une `_mi` ne s'écrit nulle part ailleurs.
const M = require('./maths.js');
const S = require('./squelette.js');

// l'os à ½ entre parent et enfant : la moitié du chemin le plus court (le slerp de l'app) ; `long` : l'autre moitié. Les deux ne
// diffèrent qu'au voisinage de 180° de rotation relative (épaule d'un muscle-up), où l'arrondi du fichier peut basculer de l'une
// à l'autre : l'import retient laquelle le fichier portait (`art.miLong`).
function demi(qp, qe, long) {
  let r = M.qNorm(M.qMul(M.qInv(qp), qe));
  if ((r[3] < 0) !== long) r = r.map((x) => -x);
  if (Math.abs(r[3] + 1) < 1e-12) return qp.slice();
  return M.qNorm(M.qMul(qp, M.qNorm([r[0], r[1], r[2], r[3] + 1])));
}

function cinematique(art) {
  const monde = { tronc: { q: M.qNorm(art.racine.q), t: art.racine.t.slice() } };
  for (const a of S.ARTICULATIONS) {
    const P = monde[a.parent], loc = art.loc[a.enfant] || [0, 0, 0, 1];
    const q = M.qNorm(M.qMul(P.q, loc)), c = M.appliquer(P, a.centre);
    monde[a.enfant] = { q, t: M.sub(c, M.qRot(q, a.centre)) };
    if (a.mi) { const qm = demi(P.q, q, !!(art.miLong && art.miLong[a.mi])); monde[a.mi] = { q: qm, t: M.sub(c, M.qRot(qm, a.centre)) }; }
  }
  return monde;
}

// une pose du monde → articulée, avec les résidus (ce que le modèle ne sait pas dire de cette pose)
function decomposer(monde) {
  const art = { racine: { q: M.qNorm(monde.tronc.q), t: monde.tronc.t.slice() }, loc: {} };
  const residus = { centre_cm: 0, mi_deg: 0, mi_cm: 0, torsion_deg: 0, pire: null };
  const noter = (cle, v, ou) => { if (v > residus[cle]) { residus[cle] = v; if (cle === 'centre_cm') residus.pire = ou; } };
  for (const a of S.ARTICULATIONS) {
    const P = monde[a.parent], E = monde[a.enfant];
    art.loc[a.enfant] = M.qNorm(M.qMul(M.qInv(P.q), E.q));
    noter('centre_cm', M.len(M.sub(M.appliquer(P, a.centre), M.appliquer(E, a.centre))), a.enfant);
    if (a.mi) {
      const Mi = monde[a.mi], court = demi(P.q, E.q, false), long = demi(P.q, E.q, true);
      let qm = court;
      if (M.qAngle(long, Mi.q) < M.qAngle(court, Mi.q)) { qm = long; (art.miLong = art.miLong || {})[a.mi] = true; }
      noter('mi_deg', M.qAngle(qm, Mi.q));
      noter('mi_cm', M.len(M.sub(M.appliquer(P, a.centre), M.appliquer(Mi, a.centre))));
    }
    if (a.torsion) { const c = a.enfant.slice(-1), tw = M.torsion(art.loc[a.enfant], S.axeAvantBras(c)); noter('torsion_deg', M.qAngleDe(tw.balancement)); }
  }
  return { art, residus };
}

// une image du JSON (30 × [qx, qy, qz, qw, tx, ty, tz]) ↔ monde
function depuisImage(im, os) {
  os = os || S.OS; const m = {};
  im.forEach((b, i) => { m[os[i]] = { q: b.slice(0, 4), t: b.slice(4, 7) }; });
  return m;
}
// `ref` : l'image précédente, pour garder chaque quaternion dans le même hémisphère (continuité de l'interpolation de l'app)
function versImage(monde, os, ref) {
  os = os || S.OS;
  return os.map((n, i) => {
    let q = M.qNorm(monde[n].q);
    if (ref) q = M.hemisphere(q, ref[i].slice(0, 4)); else if (q[3] < 0) q = q.map((x) => -x);
    return [M.r4(q[0]), M.r4(q[1]), M.r4(q[2]), M.r4(q[3]), M.r2(monde[n].t[0]), M.r2(monde[n].t[1]), M.r2(monde[n].t[2])];
  });
}

// les angles d'une pose articulée, pour comparer deux animations : l'angle de chaque rotation locale, et du tronc
function angles(art) {
  const o = { tronc: M.qAngleDe(art.racine.q) };
  for (const k of Object.keys(art.loc)) o[k] = M.qAngleDe(art.loc[k]);
  return o;
}

module.exports = { demi, cinematique, decomposer, depuisImage, versImage, angles };

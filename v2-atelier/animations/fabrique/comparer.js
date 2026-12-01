'use strict';
// comparer.js — compare deux animations IMAGE PAR IMAGE, en angles : pour chaque articulation, l'angle de la rotation qui
// mène la rotation locale de l'une à celle de l'autre (degrés), et pour le tronc son orientation et sa position.
// Les deux doivent avoir le même N (sinon l'autre est rééchantillonnée au même instant par `Commun.poseA`).
const M = require('./maths.js');
const P = require('./pose.js');
const I = require('./importer.js');

function posesAuxInstants(J, N, dur) {
  const out = [];
  for (let k = 0; k < N; k++) { const t = k * dur / N, e = M.Commun.poseA(J, t * J.boucle.dur / dur); out.push(e.os); }
  return out;
}

function comparer(a, b) {
  const A = typeof a === 'string' ? JSON.parse(a) : a, B = typeof b === 'string' ? JSON.parse(b) : b;
  const N = A.boucle.N, dur = A.boucle.dur;
  const pa = posesAuxInstants(A, N, dur), pb = posesAuxInstants(B, N, dur);
  const parArt = {}, parImage = [];
  const un = (ma, mb, lieu) => {
    const da = P.decomposer(ma).art, db = P.decomposer(mb).art, r = { tronc_deg: M.qAngle(da.racine.q, db.racine.q), tronc_cm: M.len(M.sub(da.racine.t, db.racine.t)) };
    let pire = 0;
    for (const k of Object.keys(da.loc)) { const d = M.qAngle(da.loc[k], db.loc[k]); r[k] = d; if (d > pire) pire = d;
      if (!parArt[k] || d > parArt[k].max) parArt[k] = { max: d, ou: lieu }; parArt[k].somme = (parArt[k].somme || 0) + d; parArt[k].n = (parArt[k].n || 0) + 1; }
    ['tronc_deg', 'tronc_cm'].forEach((k) => { if (!parArt[k] || r[k] > parArt[k].max) parArt[k] = Object.assign(parArt[k] || {}, { max: r[k], ou: lieu }); parArt[k].somme = (parArt[k].somme || 0) + r[k]; parArt[k].n = (parArt[k].n || 0) + 1; });
    parImage.push({ lieu, pire_deg: pire, tronc_deg: r.tronc_deg, tronc_cm: r.tronc_cm });
  };
  un(P.depuisImage(A.depart), P.depuisImage(B.depart), 'depart');
  un(P.depuisImage(A.fin), P.depuisImage(B.fin), 'fin');
  for (let k = 0; k < N; k++) un(pa[k], pb[k], 'image ' + k);
  const resume = {};
  for (const [k, v] of Object.entries(parArt)) resume[k] = { max: +v.max.toFixed(2), moyen: +(v.somme / v.n).toFixed(2), ou: v.ou };
  return { parArticulation: resume, parImage, pire: Math.max(...parImage.map((x) => x.pire_deg)) };
}

module.exports = { comparer };

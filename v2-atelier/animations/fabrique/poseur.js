'use strict';
// poseur.js — pose le corps par CIBLES et rend une pose articulée (pose.js). Aucun os n'est posé à la main.
//
// cibles = {
//   racine : { q, t } | { q, ancre: { local: point au repos du tronc, monde: où il doit être } }
//   rachis : q (rotation locale thorax / tronc) — le pli unique d'aujourd'hui (CONCEPTION §2, rachis_mi)
//   tete   : q (locale) | { monde: q }
//   omoplates : { d: q, g: q } (locales)
//   bras   : { d: spec, g: spec }   jambes : { d: spec, g: spec }
// }
// spec d'un bras :
//   { angles: { bras: q, coude: deg, avantBras: deg, poignet: q } }                  (cinématique directe)
//      avantBras : la torsion de l'avant-bras (avbd / avbp) en degrés, convention du côté droit, le gauche en miroir :
//      0 = le repos du corps, −112 = prise marteau, +8 = supination complète (relevé sur curl_biceps_haltere)
//   { ik: { poignet: point monde, pole: direction, main: q monde | (pronation: deg, poignet: q) } }
//   { prise: { local: point de la main au repos, axeLocal, monde: point, axe: direction monde, pole,
//              poignet: q visé (rotation locale main / avant-bras) | extension: angle total visé du poignet (défaut 0),
//              roulis: deg (sinon cherché : le poignet le plus près de la visée) } }
// spec d'une jambe :
//   { angles: { cuisse: q, genou: deg, cheville: q } }
//   { ik: { cheville: point monde, pied: q monde, pole } }
// Rend { art, notes } : notes = ce que la pose n'a pas pu tenir (bout non atteint, angle borné).
const M = require('./maths.js');
const S = require('./squelette.js');
const P = require('./pose.js');
const { deuxOs } = require('./ik.js');

const BORNES = { coude: [-12, 160], genou: [-8, 165] };

function poser(cibles) {
  const art = { racine: { q: [0, 0, 0, 1], t: [0, 0, 0] }, loc: {} }, notes = [];
  const r = cibles.racine || {};
  art.racine.q = M.qNorm(r.q || [0, 0, 0, 1]);
  art.racine.t = r.ancre ? M.sub(r.ancre.monde, M.qRot(art.racine.q, r.ancre.local)) : (r.t || [0, 0, 0]).slice();
  if (cibles.rachis) art.loc.thorax = M.qNorm(cibles.rachis);
  let monde = P.cinematique(art);
  if (cibles.tete) art.loc.tete = cibles.tete.monde ? M.qNorm(M.qMul(M.qInv(monde.thorax.q), cibles.tete.monde)) : M.qNorm(cibles.tete);
  ['d', 'g'].forEach((c) => { if (cibles.omoplates && cibles.omoplates[c]) art.loc['omoplate_' + c] = M.qNorm(cibles.omoplates[c]); });
  monde = P.cinematique(art);
  ['d', 'g'].forEach((c) => {
    const b = cibles.bras && cibles.bras[c]; if (b) poserBras(art, monde, c, b, notes);
    const j = cibles.jambes && cibles.jambes[c]; if (j) poserJambe(art, monde, c, j, notes);
  });
  return { art, notes };
}

function chaineBras(monde, c) {
  const om = monde['omoplate_' + c];
  return { racine: S.centre('epaule', c), haut: S.centre('coude', c), bout: S.centre('poignet', c), axe: S.charniere('coude', c),
    origine: M.appliquer(om, S.centre('epaule', c)), parentQ: om.q, borne: BORNES.coude };
}

// le bras par IK : le poignet à `W`, le coude vers `pole` ; puis l'avant-bras tourne (pronation) pour que la main ait
// l'orientation `Qm` avec un poignet sans torsion propre
function brasIK(art, monde, c, W, pole, Qm, pronation, poignetLoc, notes) {
  const ch = chaineBras(monde, c);
  const s = deuxOs(Object.assign({ cible: W, pole }, ch));
  if (s.atteint > 0.05) notes.push('bras_' + c + ' : poignet à ' + s.atteint.toFixed(2) + ' cm de sa cible');
  art.loc['bras_' + c] = M.qNorm(M.qMul(M.qInv(ch.parentQ), s.qHaut));
  art.loc['avbp_' + c] = M.qAxe(ch.axe, s.angle);
  const ax = S.axeAvantBras(c);
  if (Qm) {
    const rel = M.qNorm(M.qMul(M.qInv(s.qBas), Qm)), tw = M.torsion(rel, ax);
    art.loc['avbd_' + c] = tw.q; art.loc['main_' + c] = M.qNorm(M.qMul(M.qInv(tw.q), rel));
  } else {
    art.loc['avbd_' + c] = M.qAxe(ax, (c === 'g' ? -1 : 1) * (pronation || 0)); art.loc['main_' + c] = M.qNorm(poignetLoc || [0, 0, 0, 1]);
  }
  return s;
}

function poserBras(art, monde, c, b, notes) {
  const ax = S.axeAvantBras(c);
  if (b.angles) {
    const a = b.angles;
    art.loc['bras_' + c] = M.qNorm(a.bras || [0, 0, 0, 1]);
    art.loc['avbp_' + c] = M.qAxe(S.charniere('coude', c), a.coude || 0);
    art.loc['avbd_' + c] = M.qAxe(ax, (c === 'g' ? -1 : 1) * (a.avantBras || 0));
    art.loc['main_' + c] = M.qNorm(a.poignet || [0, 0, 0, 1]);
    return;
  }
  if (b.ik) { brasIK(art, monde, c, b.ik.poignet, b.ik.pole, b.ik.main, b.ik.pronation, b.ik.poignet_loc, notes); return; }
  if (b.prise) {
    const p = b.prise, cw = S.centre('poignet', c), base = M.qEntre(p.axeLocal, p.axe), axe = M.norm(p.axe);
    const essai = (roulis) => {
      const Qm = M.qNorm(M.qMul(M.qAxe(axe, roulis), base));
      const W = M.sub(p.monde, M.qRot(Qm, M.sub(p.local, cw)));
      const tmp = { racine: art.racine, loc: Object.assign({}, art.loc) }, n = [];
      const s = brasIK(tmp, monde, c, W, p.pole, Qm, 0, null, n);
      const cout = (p.poignet ? M.qAngle(tmp.loc['main_' + c], p.poignet) : Math.abs(M.qAngleDe(tmp.loc['main_' + c]) - (p.extension || 0))) + 100 * s.atteint;
      return { roulis, cout, tmp, n };
    };
    let best;
    if (p.roulis !== undefined) best = essai(p.roulis);
    else {
      for (let r = -180; r < 180; r += 5) { const e = essai(r); if (!best || e.cout < best.cout) best = e; }
      let lo = best.roulis - 5, hi = best.roulis + 5;
      for (let i = 0; i < 30; i++) { const a = lo + (hi - lo) * 0.382, b2 = lo + (hi - lo) * 0.618; if (essai(a).cout < essai(b2).cout) hi = b2; else lo = a; }
      best = essai((lo + hi) / 2);
    }
    Object.assign(art.loc, best.tmp.loc); best.n.forEach((x) => notes.push(x));
    art.prises = art.prises || {}; art.prises[c] = best.roulis;
  }
}

function poserJambe(art, monde, c, j, notes) {
  if (j.angles) {
    art.loc['cuisse_' + c] = M.qNorm(j.angles.cuisse || [0, 0, 0, 1]);
    art.loc['tibia_' + c] = M.qAxe(S.charniere('genou', c), j.angles.genou || 0);
    art.loc['pied_' + c] = M.qNorm(j.angles.cheville || [0, 0, 0, 1]);
    return;
  }
  const t = monde.tronc, ch = { racine: S.centre('hanche', c), haut: S.centre('genou', c), bout: S.centre('cheville', c), axe: S.charniere('genou', c),
    origine: M.appliquer(t, S.centre('hanche', c)), borne: BORNES.genou };
  const s = deuxOs(Object.assign({ cible: j.ik.cheville, pole: j.ik.pole }, ch));
  if (s.atteint > 0.05) notes.push('jambe_' + c + ' : cheville à ' + s.atteint.toFixed(2) + ' cm de sa cible');
  art.loc['cuisse_' + c] = M.qNorm(M.qMul(M.qInv(t.q), s.qHaut));
  art.loc['tibia_' + c] = M.qAxe(ch.axe, s.angle);
  art.loc['pied_' + c] = j.ik.pied ? M.qNorm(M.qMul(M.qInv(s.qBas), j.ik.pied)) : [0, 0, 0, 1];
}

module.exports = { poser, BORNES };

'use strict';
// outil.js — le vocabulaire des corrections du lot C1 : importer un JSON de l'app, lire ses poses en articulations, les
// modifier par le poseur et l'IK de la fabrique, réécrire le JSON (aller-retour de la fabrique, importer.js / exporter).
const fs = require('fs');
const path = require('path');
const F = path.join(__dirname, '..', 'fabrique');
const I = require(path.join(F, 'importer.js'));
const P = require(path.join(F, 'pose.js'));
const M = require(path.join(F, 'maths.js'));
const S = require(path.join(F, 'squelette.js'));
const C = require(path.join(F, 'communs.js'));
const { deuxOs } = require(path.join(F, 'ik.js'));
const { DOSSIER_MOUVEMENTS } = require(path.join(F, 'corps.js'));
const { BORNES } = require(path.join(F, 'poseur.js'));

// les centres articulaires d'une pose du monde
function centres(monde) {
  const o = {};
  const ap = (os, c) => M.appliquer(monde[os], c);
  o.rachis = ap('tronc', S.centre('rachis')); o.cou = ap('thorax', S.centre('cou'));
  ['d', 'g'].forEach((c) => {
    o['epaule_' + c] = ap('bras_' + c, S.centre('epaule', c)); o['coude_' + c] = ap('avbp_' + c, S.centre('coude', c));
    o['poignet_' + c] = ap('main_' + c, S.centre('poignet', c)); o['hanche_' + c] = ap('cuisse_' + c, S.centre('hanche', c));
    o['genou_' + c] = ap('tibia_' + c, S.centre('genou', c)); o['cheville_' + c] = ap('pied_' + c, S.centre('cheville', c));
  });
  return o;
}
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, M.dot(M.norm(a), M.norm(b))))) * M.DEG;
// quelques angles lisibles (degrés) : genou, coude (flexion), hanche (180 − (axe du tronc, cuisse)), inclinaison du tronc
// (axe hanche→épaule par rapport à la verticale, + = penché en avant), flexion d'épaule dans le plan sagittal (bras / tronc)
function lire(monde) {
  const c = centres(monde), r = {};
  const mid = (a, b) => M.mul(M.add(a, b), 0.5);
  const H = mid(c.hanche_d, c.hanche_g), E = mid(c.epaule_d, c.epaule_g), up = M.sub(E, H);
  r.tronc_deg = Math.atan2(up[0], up[1]) * M.DEG;                       // + = penché en avant
  const axeT = M.qRot(monde.tronc.q, [0, 1, 0]);
  ['d', 'g'].forEach((s) => {
    r['genou_' + s] = 180 - angle(M.sub(c['hanche_' + s], c['genou_' + s]), M.sub(c['cheville_' + s], c['genou_' + s]));
    r['coude_' + s] = 180 - angle(M.sub(c['epaule_' + s], c['coude_' + s]), M.sub(c['poignet_' + s], c['coude_' + s]));
    r['hanche_' + s] = 180 - angle(axeT, M.sub(c['genou_' + s], c['hanche_' + s]));
    const bras = M.sub(c['coude_' + s], c['epaule_' + s]), th = monde.thorax.q;
    const loc = M.qRot(M.qInv(th), bras);                                // dans le repère du thorax
    r['epaule_flex_' + s] = Math.atan2(loc[0], -loc[1]) * M.DEG;         // + = coude devant
    r['epaule_abd_' + s] = Math.atan2(Math.abs(loc[2]) - 0, Math.hypot(loc[0], loc[1])) * M.DEG;
  });
  r.c = c;
  return r;
}
const f1 = (x) => (Math.round(x * 10) / 10);
function resume(r, cles) { return (cles || Object.keys(r).filter((k) => k !== 'c')).map((k) => k + '=' + f1(r[k])).join(' '); }

function charger(slug) { const tr = I.importerFichier(slug); I.articuler(tr); return tr; }
function ecrire(tr, slug, dossier) {
  tr.modifie = true;
  const texte = I.exporter(tr);
  fs.writeFileSync(path.join(dossier || DOSSIER_MOUVEMENTS, slug + '.json'), texte);
  return texte;
}
// le bras par IK : le point de prise `local` (repère de la main au repos) à `monde`, l'orientation de main gardée (Qm, monde),
// le coude vers `pole` ; l'avant-bras porte la torsion (comme poseur.brasIK)
function brasVers(art, c, W, pole, Qm) {
  const monde = P.cinematique(art), om = monde['omoplate_' + c];
  const ch = { racine: S.centre('epaule', c), haut: S.centre('coude', c), bout: S.centre('poignet', c), axe: S.charniere('coude', c),
    origine: M.appliquer(om, S.centre('epaule', c)), borne: BORNES.coude };
  const s = deuxOs(Object.assign({ cible: W, pole }, ch));
  art.loc['bras_' + c] = M.qNorm(M.qMul(M.qInv(om.q), s.qHaut));
  art.loc['avbp_' + c] = M.qAxe(ch.axe, s.angle);
  const rel = M.qNorm(M.qMul(M.qInv(s.qBas), Qm)), tw = M.torsion(rel, S.axeAvantBras(c));
  art.loc['avbd_' + c] = tw.q; art.loc['main_' + c] = M.qNorm(M.qMul(M.qInv(tw.q), rel));
  return s;
}
function jambeVers(art, c, A, pole, Qp) {
  const monde = P.cinematique(art), t = monde.tronc;
  const ch = { racine: S.centre('hanche', c), haut: S.centre('genou', c), bout: S.centre('cheville', c), axe: S.charniere('genou', c),
    origine: M.appliquer(t, S.centre('hanche', c)), borne: BORNES.genou };
  const s = deuxOs(Object.assign({ cible: A, pole }, ch));
  art.loc['cuisse_' + c] = M.qNorm(M.qMul(M.qInv(t.q), s.qHaut));
  art.loc['tibia_' + c] = M.qAxe(ch.axe, s.angle);
  art.loc['pied_' + c] = M.qNorm(M.qMul(M.qInv(s.qBas), Qp));
  return s;
}
const clone = (a) => JSON.parse(JSON.stringify(a));
// toutes les poses d'un travail : [{nom, art}] (images, puis depart, fin)
function poses(tr) { return tr.art.images.map((a, k) => ({ nom: 'i' + k, k, art: a })).concat([{ nom: 'depart', art: tr.art.depart }, { nom: 'fin', art: tr.art.fin }]); }
// remet les poses articulées dans le travail (monde), prêt pour `ecrire`
function reposer(tr) {
  tr.depart = P.cinematique(tr.art.depart); tr.fin = P.cinematique(tr.art.fin); tr.images = tr.art.images.map(P.cinematique);
}

module.exports = { I, P, M, S, C, centres, lire, resume, charger, ecrire, brasVers, jambeVers, clone, poses, reposer, f1, DOSSIER_MOUVEMENTS };

// LA PRISE (le même calcul que poseur.poserBras / prise) : le point de prise de la main (`communs.prise(main, c)`) sur `monde`,
// l'axe de la prise le long de `axe`, le coude vers `pole` ; le roulis autour de l'axe est cherché pour que le poignet soit le
// plus près de `poignet` (rotation locale main / avant-bras visée, p. ex. celle de la pose d'origine).
function prise(art, c, main, mondePt, axe, pole, poignet, roulis) {
  const pr = C.prise(main, c), cw = S.centre('poignet', c), base = M.qEntre(pr.axeLocal, axe), ax = M.norm(axe);
  const essai = (r) => {
    const Qm = M.qNorm(M.qMul(M.qAxe(ax, r), base));
    const W = M.sub(mondePt, M.qRot(Qm, M.sub(pr.local, cw)));
    const tmp = { racine: art.racine, loc: Object.assign({}, art.loc), miLong: art.miLong };
    const s = brasVers(tmp, c, W, pole, Qm);
    return { r, cout: M.qAngle(tmp.loc['main_' + c], poignet) + 100 * s.atteint, tmp, s };
  };
  let best;
  if (roulis !== undefined) best = essai(roulis);
  else {
    for (let r = -180; r < 180; r += 5) { const e = essai(r); if (!best || e.cout < best.cout) best = e; }
    let lo = best.r - 5, hi = best.r + 5;
    for (let i = 0; i < 30; i++) { const a = lo + (hi - lo) * 0.382, b = lo + (hi - lo) * 0.618; if (essai(a).cout < essai(b).cout) hi = b; else lo = a; }
    best = essai((lo + hi) / 2);
  }
  Object.assign(art.loc, best.tmp.loc);
  return { roulis: best.r, atteint: best.s.atteint, angle: best.s.angle, ecartPoignet: M.qAngle(art.loc['main_' + c], poignet) };
}
// le point de prise d'une main dans le monde (où passe l'axe de ce qu'elle tient)
function pointDePrise(monde, c, main) { return M.appliquer(monde['main_' + c], C.prise(main, c).local); }
module.exports.prise = prise; module.exports.pointDePrise = pointDePrise;

// le pôle du coude par un angle de pivot autour de l'axe épaule → point visé : 0 = vers `ref` (projeté), + = tourné autour de l'axe
function poleTourne(origine, cible, ref, deg) {
  const ax = M.norm(M.sub(cible, origine)), r = M.norm(M.sub(ref, M.mul(ax, M.dot(ref, ax))));
  return M.qRot(M.qAxe(ax, deg), r);
}
module.exports.poleTourne = poleTourne;

// la peau posée (muscles + noyau + main dessinée), pour mesurer un écart à un objet
let _corps = null;
function corps() { if (!_corps) _corps = require(path.join(F, 'corps.js')).lireCorps(); return _corps; }
function peau(monde, main, sansMains) {
  const Pe = require(path.join(F, 'peau.js')), cp = corps();
  const l = ['muscles', 'noyau'].concat(sansMains ? [] : [{ B: 'mains_B', D: 'mains_D', O: 'mains_O' }[main || 'D']]);
  return l.map((n) => ({ n, pts: Pe.poser(cp, n, monde), os: cp.maillages[n].os, poids: cp.maillages[n].poids }));
}
// l'écart (cm) entre l'axe d'une barre (droite parallèle à z par `pt`, |z| ≤ zmax) et la peau, hors des os listés dans `sauf`
// (les mains et avant-bras qui la tiennent) ; < 0 n'existe pas ici : c'est une distance à l'axe, moins le rayon de la barre
function ecartBarre(monde, main, pt, zmax, sauf, rayon) {
  const cp = corps(), exclus = new Set((sauf || []).map((n) => cp.os.indexOf(n)));
  let best = Infinity, ou = null;
  for (const m of peau(monde, main)) m.pts.forEach((v, i) => {
    if (Math.abs(v[2]) > zmax) return;
    const o = m.os[i], w = m.poids[i]; let dom = 0; for (let j = 1; j < 4; j++) if (w[j] > w[dom]) dom = j;
    if (exclus.has(o[dom])) return;
    const d = Math.hypot(v[0] - pt[0], v[1] - pt[1]) - (rayon || 1.4);
    if (d < best) { best = d; ou = cp.os[o[dom]]; }
  });
  return { cm: best, os: ou };
}
module.exports.peau = peau; module.exports.ecartBarre = ecartBarre; module.exports.corps = corps;

const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// slerp de deux quaternions (rotation locale), k ∈ [0, 1]
const qMix = (a, b, k) => M.qNorm(M.slerp(a, M.hemisphere(b, a), k));
// les contrôles de la fabrique sur un JSON (objet) ; `prises` : [{ partie, mains }] (la barre tenue)
function controler(J, prises) { const K = require(path.join(F, 'controles.js')); return K.controler(J, { prises: prises || [] }); }
function pourLeJson(r) { return require(path.join(F, 'controles.js')).pourLeJson(r); }
module.exports.smooth = smooth; module.exports.qMix = qMix; module.exports.controler = controler; module.exports.pourLeJson = pourLeJson;

// écrire le JSON corrigé : les contrôles de la fabrique remplacent ceux de l'ancienne (trace), le bilan garde ses clés et reçoit
// `correction_C1` (ce qui a changé) ; rend le verdict
function finir(tr, slug, o) {
  o = o || {};
  tr.modifie = true;
  const J = JSON.parse(I.exporter(tr));
  const r = controler(J, o.prises);
  J.controles = pourLeJson(r);
  if (o.note) {
    const n = { quoi: o.note };
    if (o.avant && o.cles) {
      const lis = (a) => { const r = lire(P.cinematique(a)); const fa = M.sub(r.c.poignet_d, r.c.coude_d); r.avant_bras_profil_deg = Math.atan2(fa[0], fa[1]) * M.DEG; return r; };
      ['depart', 'fin'].forEach((q) => { const A = lis(o.avant.art[q]), B = lis(tr.art[q]); n[q] = {}; o.cles.forEach((k) => { n[q][k] = [f1(A[k]), f1(B[k])]; }); });
      n.lecture = '[avant, après] ; degrés';
    }
    J.bilan = Object.assign({}, J.bilan || {}, { correction_C1: n });
  }
  if (o.derogations) J.derogations = o.derogations;
  const texte = JSON.stringify(J);
  fs.writeFileSync(path.join(o.dossier || DOSSIER_MOUVEMENTS, slug + '.json'), texte);
  console.log((r.ok ? 'OK    ' : 'ÉCHEC ') + slug + (r.echecs.length ? ' : ' + r.echecs.map((e) => e.nom + '=' + e.valeur + ' ' + (e.ou || '')).join(' ; ') : ''));
  return r;
}
module.exports.finir = finir;

// l'écart (cm) entre l'axe d'une barre et la peau des SEULS os listés (p. ex. les tibias), |z| ≤ zmax
function ecartBarreOs(monde, main, pt, zmax, seuls, rayon) {
  const cp = corps(), garde = new Set(seuls.map((n) => cp.os.indexOf(n)));
  let best = Infinity;
  for (const m of peau(monde, main, true)) m.pts.forEach((v, i) => {
    if (Math.abs(v[2]) > zmax) return;
    const o = m.os[i], w = m.poids[i]; let dom = 0; for (let j = 1; j < 4; j++) if (w[j] > w[dom]) dom = j;
    if (!garde.has(o[dom])) return;
    const d = Math.hypot(v[0] - pt[0], v[1] - pt[1]) - (rayon || 1.4); if (d < best) best = d;
  });
  return best;
}
// tourner le tronc (racine) de `deg` autour de z (+ = penché en avant) autour du point `pivot` (monde), puis le translater de `dt`
function bougerTronc(art, deg, pivot, dt) {
  const q = M.qAxe([0, 0, 1], -deg), r = art.racine;
  const nq = M.qNorm(M.qMul(q, r.q)), nt = M.add(M.add(pivot, M.qRot(q, M.sub(r.t, pivot))), dt || [0, 0, 0]);
  art.racine = { q: nq, t: nt };
}
// re-poser les deux jambes : chevilles et pieds gardés où ils sont dans `mondeRef`, le genou vers son pôle d'origine
function jambesFixes(art, mondeRef) {
  ['d', 'g'].forEach((c) => {
    const A = M.appliquer(mondeRef['tibia_' + c], S.centre('cheville', c)), Qp = mondeRef['pied_' + c].q;
    const H = M.appliquer(mondeRef.tronc, S.centre('hanche', c)), K = M.appliquer(mondeRef['tibia_' + c], S.centre('genou', c));
    const ax = M.norm(M.sub(A, H)), v = M.sub(K, H), pole = M.norm(M.sub(v, M.mul(ax, M.dot(v, ax))));
    jambeVers(art, c, A, pole, Qp);
  });
}
// re-poser les deux bras sur leurs points de prise (monde), axe de prise `axe(c)`, pôle et poignet de la pose `ref`
function brasSurPrise(art, ref, main, points, axe) {
  const mr = P.cinematique(ref), out = {};
  ['d', 'g'].forEach((c) => {
    const sh = M.appliquer(mr['omoplate_' + c], S.centre('epaule', c)), el = M.appliquer(mr['avbp_' + c], S.centre('coude', c));
    const g = points[c], ax = M.norm(M.sub(g, sh)), v = M.sub(el, sh);
    let pole = M.sub(v, M.mul(ax, M.dot(v, ax))); if (M.len(pole) < 1e-3) pole = [1, 0, 0];
    out[c] = prise(art, c, main, g, axe(c), M.norm(pole), ref.loc['main_' + c]);
  });
  return out;
}
module.exports.ecartBarreOs = ecartBarreOs; module.exports.bougerTronc = bougerTronc; module.exports.jambesFixes = jambesFixes; module.exports.brasSurPrise = brasSurPrise;

// re-poser les deux bras avec chaque MAIN gardée telle quelle dans le monde (position et orientation de `ref`) : seuls le bras et
// l'avant-bras bougent (mains posées sur un appui fixe : barres de dips…) ; le coude vers son pôle d'origine (ou `poles[c]`)
function brasMainFixe(art, ref, poles) {
  const mr = P.cinematique(ref), out = {};
  ['d', 'g'].forEach((c) => {
    const W = M.appliquer(mr['main_' + c], S.centre('poignet', c)), Qm = mr['main_' + c].q;
    const sh = M.appliquer(P.cinematique(art)['omoplate_' + c], S.centre('epaule', c)), el = M.appliquer(mr['avbp_' + c], S.centre('coude', c));
    const ax = M.norm(M.sub(W, sh)), v = M.sub(el, sh);
    const pole = (poles && poles[c]) || M.norm(M.sub(v, M.mul(ax, M.dot(v, ax))));
    out[c] = brasVers(art, c, W, pole, Qm);
  });
  return out;
}
module.exports.brasMainFixe = brasMainFixe;

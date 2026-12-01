#!/usr/bin/env node
'use strict';
// dips.js — lot C1, priorité 2 : les 4 dips triceps (JUGE.json).
// Consigne : de 50 % à la Fin, inclinaison du tronc ramenée de 34° à ≤ 15°, coudes vers l'arrière (extension d'épaule ~45°,
// coude ~90°), jambes sous le corps ou un peu derrière ; dips_torse (≈ 30°) reste penché et doit se distinguer de profil.
// Source : Fitness Volt (triceps : buste surtout droit, jambes sous soi ou un peu derrière ; torse : penché en avant).
//
// Méthode : pour chaque image, r = (inclinaison d'origine du buste) / (celle de la Fin), borné à [0, 1] (0 au départ, droit) :
//   - le buste se redresse de r·(L_fin − 13°) autour du milieu des épaules, qui recule de 6 cm et monte de 4 cm (× q, la part du
//     pli du coude d'origine entre le départ et la Fin : les épaules ne bougent que quand les coudes plient) — choisi
//     par recherche sur la Fin : coude 90°, extension d'épaule ~50°, poignet ≤ 18° d'inclinaison cubitale (rapport C1) ;
//   - les cuisses sont refléchies pour que chaque genou reste à son x d'origine (les jambes restent sous le corps) ;
//   - les mains ne bougent pas (position et orientation d'origine sur les barres) ; bras et avant-bras par l'IK de la fabrique ;
//   - le matériel qui suit le corps suit : l'élastique sous les genoux (pistes genou_*), le plateau sous les genoux (assisté :
//     sa hauteur suit celle des genoux), le disque pendu à la ceinture (lestés : suit le bassin).
const O = require('./outil.js');
const { M, P, S, C } = O;
const PAR = { cible: 13, dx: -6, dy: 4 };
const SLUGS = ['dips_triceps', 'dips_triceps_elastique', 'dips_triceps_assiste', 'dips_triceps_lestes'];

function poseCorrigee(art, r, q, Lfin) {
  const m0 = P.cinematique(art), L0 = O.lire(m0), c0 = L0.c;
  const Sm = M.mul(M.add(c0.epaule_d, c0.epaule_g), 0.5);
  const a = O.clone(art);
  O.bougerTronc(a, -r * (Lfin - PAR.cible), Sm, [PAR.dx * q, PAR.dy * q, 0]);
  // chaque cuisse : la flexion qui garde le genou à son x d'origine
  ['d', 'g'].forEach((c) => {
    const base = a.loc['cuisse_' + c];
    const kx = (f) => { a.loc['cuisse_' + c] = M.qNorm(M.qMul(C.cuisse(c, { flexion: f }), base)); return O.centres(P.cinematique(a))['genou_' + c][0]; };
    let lo = -10, hi = 60; const x0 = c0['genou_' + c][0];
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (kx(mid) < x0) lo = mid; else hi = mid; }
    kx((lo + hi) / 2);
  });
  O.brasMainFixe(a, art);
  return a;
}

function corriger(slug) {
  const tr = O.charger(slug), Lf = O.lire(P.cinematique(tr.art.fin)), Lfin = Lf.tronc_deg, Cdep = O.lire(P.cinematique(tr.art.depart)).coude_d;
  const avant = { images: tr.art.images.slice(), depart: tr.art.depart, fin: tr.art.fin };
  const borne = (x) => Math.min(1, Math.max(0, x));
  const faire = (art) => {
    const L = O.lire(P.cinematique(art)), r = borne(L.tronc_deg / Lfin), q = borne((L.coude_d - Cdep) / (Lf.coude_d - Cdep));
    return r < 1e-6 ? art : poseCorrigee(art, r, q, Lfin);
  };
  tr.art.images = tr.art.images.map(faire); tr.art.depart = faire(tr.art.depart); tr.art.fin = faire(tr.art.fin);
  // le matériel qui suit le corps
  const pis = tr.meta.pistes, suivre = (nom, f) => {
    if (!pis[nom]) return;
    pis[nom].images = pis[nom].images.map((v, i) => f(v, avant.images[i], tr.art.images[i]));
    pis[nom].depart = f(pis[nom].depart, avant.depart, tr.art.depart); pis[nom].fin = f(pis[nom].fin, avant.fin, tr.art.fin);
  };
  const r2 = (v) => v.map(M.r2);
  ['d', 'g'].forEach((c) => suivre('genou_' + c, (v, a0, a1) => r2(M.add(v, M.sub(O.centres(P.cinematique(a1))['genou_' + c], O.centres(P.cinematique(a0))['genou_' + c])))));
  suivre('plateau', (v, a0, a1) => { const g = (a) => { const k = O.centres(P.cinematique(a)); return (k.genou_d[1] + k.genou_g[1]) / 2; }; return r2([v[0], v[1] + g(a1) - g(a0), v[2]]); });
  suivre('disque', (v, a0, a1) => { const t0 = P.cinematique(a0).tronc, t1 = P.cinematique(a1).tronc; return r2(M.appliquer(t1, M.qRot(M.qInv(t0.q), M.sub(v, t0.t)))); });
  O.reposer(tr);
  return tr;
}
module.exports = { corriger, PAR, SLUGS };
if (require.main === module) {
  (process.argv.slice(2).length ? process.argv.slice(2) : SLUGS).forEach((s) => {
    const avant = O.charger(s), tr = corriger(s);
    O.finir(tr, s, { avant, cles: ['tronc_deg', 'coude_d', 'epaule_flex_d', 'hanche_d', 'genou_d'],
      note: 'Lot C1 (JUGE.json, priorité 2) : buste redressé (≤ 15° de 50 % à la Fin, au lieu de ~31°), épaules reculées de 6 cm et montées de 4 cm en bas : coudes vers l\'arrière (extension ~50°, coude ~90°) ; genoux gardés sous le corps ; mains sur les barres, départ inchangé. Les autres clés du bilan sont d\'avant la correction.' });
  });
}

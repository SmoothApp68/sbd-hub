#!/usr/bin/env node
'use strict';
// militaires.js — lot C1, priorité 1 : les 5 développés militaires à la barre (JUGE.json).
// Consigne : au départ (bouton Départ et bas de la boucle), avancer les coudes sous la barre, avant-bras verticaux de profil,
// barre sur l'avant des épaules ; la Fin ne change pas. Source : StrongLifts (coudes presque sous la barre, avant-bras verticaux).
//
// Méthode (aller-retour de la fabrique) : importer le JSON, décomposer chaque pose (modèle articulé), puis, pour chaque image,
// p = la hauteur de la barre d'origine entre le bas et le haut (0 → 1) et f(p) = 1 − smoothstep(0 ; 0,6 ; p) :
//   - la barre (piste) bouge de Δ·f(p) (Δ = le décalage du bas, choisi par slug ; le haut ne bouge pas) ;
//   - chaque main reprend SON point de prise d'origine décalé du même Δ·f(p) (la main reste sur la barre comme avant) ;
//   - le bras est reposé par l'IK de la fabrique (prise : axe de la barre, roulis cherché) avec un pôle du coude et un poignet
//     visé qui vont de ceux de l'origine (f = 0) à ceux du départ corrigé (f = 1 : avant-bras vertical, extension du poignet `ext`).
//   Où f(p) = 0 (le haut de la boucle, la Fin), la pose d'origine est gardée telle quelle.
// Le choix de Δ, du pivot du coude et de `ext` par slug : chercher.js (table dans RAPPORT C1) ; écrit dans PARAMS.
const O = require('./outil.js');
const { M, P, C, S } = O;

// dx, dy : décalage de la barre au bas (cm) ; sw : pivot du coude autour de l'axe épaule → prise (degrés) ; ext : extension
// du poignet visée au départ (degrés). Voir le rapport : bornés par « barre sur l'avant des épaules » (écart barre-peau ≤ ~2,5 cm).
const PARAMS = {
  developpe_militaire_barre: { dx: 0, dy: 5, sw: 10, ext: 50 },
  developpe_militaire_debout_barre: { dx: 0, dy: 5, sw: 10, ext: 50 },
  developpe_militaire_barre_elastique: { dx: 0, dy: 5, sw: 10, ext: 50 },
  developpe_militaire_assis_barre: { dx: -2, dy: 6, sw: 5, ext: 40 },
  developpe_militaire_machine_smith: { dx: 0, dy: 6, sw: 5, ext: 40 }
};

function corriger(slug, o) {
  o = o || {};
  const par = Object.assign({}, PARAMS[slug], o.params || {});
  const tr = O.charger(slug);
  const piste = tr.meta.pistes.barre, y0 = piste.depart[1], y1 = piste.fin[1];
  const D = [par.dx, par.dy];
  const f = (p) => 1 - O.smooth(0, 0.6, p);
  const pDe = (b) => Math.min(1, Math.max(0, (b[1] - y0) / (y1 - y0)));
  const deplace = (b) => { const k = f(pDe(b)); return [M.r2(b[0] + D[0] * k), M.r2(b[1] + D[1] * k)]; };
  const vise = { d: C.poignet('d', { extension: par.ext }), g: C.poignet('g', { extension: par.ext }) };

  const traiter = (art, b) => {
    const p = pDe(b), k = f(p);
    if (k < 1e-6) return art;                                   // le haut : la pose d'origine
    const m0 = P.cinematique(art), a = O.clone(art);
    for (const c of ['d', 'g']) {
      const s = c === 'g' ? -1 : 1;
      const g0 = O.pointDePrise(m0, c, 'D'), g = [g0[0] + D[0] * k, g0[1] + D[1] * k, g0[2]];
      const sh = M.appliquer(P.cinematique(a)['omoplate_' + c], S.centre('epaule', c));
      const ax = M.norm(M.sub(g, sh)), el0 = M.sub(M.appliquer(m0['avbp_' + c], S.centre('coude', c)), sh);
      const pole0 = M.norm(M.sub(el0, M.mul(ax, M.dot(el0, ax))));
      const pole1 = O.poleTourne(sh, g, [0, -1, 0], s * par.sw);
      const pole = M.norm(M.add(M.mul(pole0, 1 - k), M.mul(pole1, k)));
      O.prise(a, c, 'D', g, [0, 0, s], pole, O.qMix(art.loc['main_' + c], vise[c], k));
    }
    return a;
  };
  tr.art.images = tr.art.images.map((a, i) => traiter(a, piste.images[i]));
  tr.art.depart = traiter(tr.art.depart, piste.depart);
  tr.art.fin = traiter(tr.art.fin, piste.fin);
  piste.images = piste.images.map(deplace); piste.depart = deplace(piste.depart); piste.fin = deplace(piste.fin);
  O.reposer(tr);
  return { tr, par };
}

module.exports = { PARAMS, corriger };
if (require.main === module) {
  const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PARAMS);
  slugs.forEach((s) => {
    const avant = O.charger(s), { tr, par } = corriger(s);
    O.finir(tr, s, { prises: [{ partie: 'barre', mains: ['main_d', 'main_g'] }], avant, cles: ['coude_d', 'epaule_flex_d', 'epaule_abd_d', 'avant_bras_profil_deg'],
      note: 'Lot C1 (JUGE.json, priorité 1) : coudes avancés sous la barre au départ, avant-bras verticaux ; barre ' + (par.dx ? 'avancée de ' + par.dx + ' cm et ' : '') +
        'relevée de ' + par.dy + ' cm au bas (pour rester sur l\'avant des épaules), poignet en extension ' + par.ext + '° ; Fin inchangée. Les autres clés du bilan sont d\'avant la correction.' });
  });
}

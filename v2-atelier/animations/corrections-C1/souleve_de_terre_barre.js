#!/usr/bin/env node
'use strict';
// souleve_de_terre_barre.js — lot C1, priorité 1 (défaut manqué par R1, JUGE.json).
// Consigne : départ (i0 et retour en bas) : hanches relevées de ~5 cm, genou de 74° vers ~60°, flexion de hanche de 130° vers
// 110-115°, dos plat, épaules juste devant la barre, barre au tibia sur le milieu du pied ; supprimer l'écrasement du ventre sur
// les cuisses. Fin inchangée. Source : Stronger by Science (soulevé conventionnel : ~100-110° de flexion de hanche, ~50-60° de
// genou ; amplitudes de la tirée).
// Paramètres (recherche : charniere.js + rapport C1) : hanches +4 cm, buste (ligne hanches → épaules) 4° plus penché, pli du
// rachis fléchi de 14° (le bas du dos s'aplatit, le bassin se redresse) ; bras aussi tendus qu'au départ d'origine.
const O = require('./outil.js');
const Ch = require('./charniere.js');
const { M, P } = O;

const PARAMS = { dx: 0, dy: 4, dth: 10, del: 14 };

function corriger(slug, par) {
  par = Object.assign({}, PARAMS, par || {});
  const tr = O.charger(slug), piste = tr.meta.pistes.barre, y0 = piste.depart[1], y1 = piste.fin[1];
  const kDe = (b) => 1 - O.smooth(0, 0.55, (b[1] - y0) / (y1 - y0));
  const axe = (c) => [0, 0, c === 'd' ? 1 : -1];
  // la distance épaule → prise au bas, corrigée (bras plus tendus d'autant), pour les images du bas
  const dep0 = tr.art.depart, m0 = P.cinematique(dep0);
  const pts0 = { d: O.pointDePrise(m0, 'd', 'D'), g: O.pointDePrise(m0, 'g', 'D') };
  const libre = Ch.poser(dep0, par, 1, { pts: pts0, main: 'D', axe });
  const gain = Ch.distBras(P.cinematique(libre), pts0) - Ch.distBras(m0, pts0);
  const traiter = (art, b) => {
    const k = kDe(b), m = P.cinematique(art), pts = { d: O.pointDePrise(m, 'd', 'D'), g: O.pointDePrise(m, 'g', 'D') };
    return Ch.poser(art, par, k, { pts, main: 'D', axe, cibleDist: Ch.distBras(m, pts) + gain * k });
  };
  tr.art.images = tr.art.images.map((a, i) => traiter(a, piste.images[i]));
  tr.art.depart = traiter(tr.art.depart, piste.depart); tr.art.fin = traiter(tr.art.fin, piste.fin);
  O.reposer(tr);
  return { tr, par };
}
module.exports = { corriger, PARAMS };
if (require.main === module) {
  const s = 'souleve_de_terre_barre', avant = O.charger(s), { tr } = corriger(s);
  O.finir(tr, s, { prises: [{ partie: 'barre', mains: ['main_d', 'main_g'] }], avant, cles: ['genou_d', 'hanche_d', 'tronc_deg', 'coude_d'],
    note: 'Lot C1 (JUGE.json, priorité 1, défaut manqué par R1) : départ et retour en bas : hanches relevées de 4 cm, buste 4° plus penché, ' +
      'bas du dos aplati (pli du rachis 14°) pour sortir le ventre des cuisses ; barre, pieds et Fin inchangés. Les autres clés du bilan sont d\'avant la correction.' });
}

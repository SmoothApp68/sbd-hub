#!/usr/bin/env node
'use strict';
// souleves_au_sol.js — lot C1, priorité 2 : soulevé de terre barre hex et kettlebell (JUGE.json). Même méthode que
// souleve_de_terre_barre.js (charniere.js) : au bas (départ), le bassin recule et monte, le buste se penche un peu plus, le bas
// du dos s'aplatit (pli du rachis), les jambes sont reposées par l'IK (chevilles fixes), les mains restent sur les poignées ou
// l'anse (IK de la prise, bras aussi tendus qu'à l'origine : la hauteur du bassin est cherchée par bissection) ; la correction
// s'éteint en montant (k = 1 − smoothstep(0 ; 0,55 ; hauteur relative de la charge)) ; le haut ne change pas.
// Paramètres : recherche sur la pose de départ (rapport C1).
const O = require('./outil.js');
const Ch = require('./charniere.js');
const { M, P } = O;

const CONF = {
  souleve_de_terre_barre_hex: { piste: 'barre', D: { dx: -14, dy: 0, dth: 14, del: 10 },
    note: 'Lot C1 (JUGE.json, priorité 2) : départ et retour en bas : hanches reculées de 14 cm et relevées (genou ~107° → ~81°), buste un peu plus penché, bas du dos aplati (pli du rachis 10°) ; poignées, disques et Fin inchangés.' },
  souleve_terre_kettlebell: { piste: 'kb', D: { dx: -10, dy: 0, dth: 10, del: 10 },
    note: 'Lot C1 (JUGE.json, priorité 2) : départ (bas) : hanches reculées de 10 cm et relevées (genou ~95° → ~75°, hanches au-dessus des genoux), bas du dos aplati (pli du rachis 10°) ; kettlebell au sol, Fin inchangée.',
    // le contact du haut (bras tendus en V sur le côté de la poitrine, images 26 à 35) est d'avant C1 et hors de la consigne
    // (la Fin ne change pas) : la dérogation d'origine, posée au plafond de 3 cm (leçon 2), est ramenée à la mesure du volume
    derogations: [{ controle: 'bras_dans_corps_cm', jusqua_cm: 1.9, raison: 'en haut, bras tendus en V vers l’anse tenue à deux mains : le haut du bras s’appuie sur le côté de la poitrine (1,87 cm mesurés par le corps plein, contact de tissus mous, modèle rigide) ; d’avant le lot C1, hors de sa consigne (Fin inchangée) ; un pivot du coude de 10 à 30° ne le fait pas passer sous 1,4 cm. Contre-mesure : à reprendre avec l’écart des mains sur l’anse.' }] }
};

function corriger(slug) {
  const cf = CONF[slug], tr = O.charger(slug), pi = tr.meta.pistes[cf.piste];
  const y0 = pi.depart[1], y1 = pi.fin[1];
  const kDe = (v) => 1 - O.smooth(0, 0.55, (v[1] - y0) / (y1 - y0));
  const traiter = (art, v) => {
    const k = kDe(v), m = P.cinematique(art);
    const pts = { d: O.pointDePrise(m, 'd', 'D'), g: O.pointDePrise(m, 'g', 'D') };
    const axe = (c) => M.qRot(m['main_' + c].q, O.C.prise('D', c).axeLocal);
    return Ch.poser(art, cf.D, k, { pts, main: 'D', axe, cibleDist: Ch.distBras(m, pts) });
  };
  tr.art.images = tr.art.images.map((a, i) => traiter(a, pi.images[i]));
  tr.art.depart = traiter(tr.art.depart, pi.depart); tr.art.fin = traiter(tr.art.fin, pi.fin);
  O.reposer(tr);
  return tr;
}
module.exports = { CONF, corriger };
if (require.main === module) {
  (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CONF)).forEach((s) => {
    const avant = O.charger(s), tr = corriger(s);
    O.finir(tr, s, { avant, cles: ['genou_d', 'hanche_d', 'tronc_deg', 'coude_d'], note: CONF[s].note + ' Les autres clés du bilan sont d\'avant la correction.', derogations: CONF[s].derogations });
  });
}

#!/usr/bin/env node
'use strict';
// pieds.js — lot C1, s'il reste du temps : les 4 animations dont un pied est détaché de la cheville (CONCEPTION §7 (a) :
// rowing_elastique 5,1 cm, gainage_tape_epaule 3,1, poirier et poirier_contre_mur 2,6). L'aller-retour articulé de la fabrique
// les recolle : chaque pose est décomposée (rotation de chaque os gardée) puis rendue par la cinématique directe, le pied
// remis au centre de sa cheville. Rien d'autre ne change ; le rapport C1 dit de combien chaque pied a bougé.
const O = require('./outil.js');
const { M, P } = O;
const SLUGS = ['rowing_elastique', 'gainage_tape_epaule', 'poirier', 'poirier_contre_mur'];

function corriger(slug) { const tr = O.charger(slug); O.reposer(tr); return tr; }
// le déplacement maximal d'un os entre l'origine et la pose recollée (cm), et où
function deplacement(tr) {
  let pire = { cm: 0 };
  ['depart', 'fin'].concat(tr.images.map((_, k) => k)).forEach((k) => {
    const a = typeof k === 'number' ? tr.images[k] : tr[k], b = typeof k === 'number' ? P.cinematique(tr.art.images[k]) : P.cinematique(tr.art[k]);
    Object.keys(b).forEach((n) => { const d = M.len(M.sub(a[n].t, b[n].t)); if (d > pire.cm) pire = { cm: d, os: n, ou: k }; });
  });
  return pire;
}
module.exports = { corriger, deplacement, SLUGS };
if (require.main === module) {
  (process.argv.slice(2).length ? process.argv.slice(2) : SLUGS).forEach((s) => {
    const avant = O.charger(s), d = deplacement(avant), tr = corriger(s);
    console.log(s, 'résidu de la décomposition', avant.residus.centre_cm.toFixed(2), 'cm ; os le plus déplacé', d.os, d.cm.toFixed(2), 'cm (', d.ou, ')');
    O.finir(tr, s, { note: 'Lot C1 : pied recollé à sa cheville (résidu de ' + avant.residus.centre_cm.toFixed(2) + ' cm à l\'import) par l\'aller-retour articulé de la fabrique ; aucune rotation changée.' });
  });
}

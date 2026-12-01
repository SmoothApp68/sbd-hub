'use strict';
// recettes/developpe_couche_barre.js — développé couché à la barre, banc plat.
// Technique : allongé, cambrure (pli du rachis en extension de 12°), pieds au sol (genoux à ~93°) ; la barre part au-dessus
// des épaules (x = −52,4) et descend en oblique vers le bas de la poitrine (x = −40,4) ; coudes à ~60° du tronc en bas ;
// poignets en extension de 15°, inclinés de 17° vers le cubitus en haut. Le tronc et les jambes sont fixes ; les bras sont reposés à chaque
// image par IK sur la barre. Les valeurs reprennent celles de l'animation de l'app (relevées par l'import, 01/12/2026).
const C = require('../communs.js');
const M = require('../maths.js');
const { textes } = require('./textes.js');

const BARRE = [[-52.37, 113.97], [-40.37, 70.25]];
const MI_PRISE = 33.2;
const POLE_COUDE = [[0.647, -0.243, 0.723], [0.160, -0.940, 0.302]];
const POIGNET = [{ extension: 15.53, inclinaison: -17.24 }, { extension: 14.29, inclinaison: 1 }];
const CHEVILLE = [23.98, 7.07, 29.96], PIED = { rotation: 10.38 }, POLE_GENOU = [0.564, 0.581, 0.587];

const t = C.etapesClassiques({ pauseDepart: 0.4, aller: 1.0, pauseFin: 0.4, retour: 0.75 });
const barre = (p) => M.lerp(BARRE[0], BARRE[1], p);

module.exports = Object.assign(textes('developpe_couche_barre'), {
  main: 'D',
  dur: 2.55, N: 48, instants: t.instants, etapes: t.etapes, annonces: [],
  cibles(p) {
    const b = barre(p), pc = M.norm(M.lerp(POLE_COUDE[0], POLE_COUDE[1], p)), bras = {}, jambes = {};
    ['d', 'g'].forEach((c) => {
      const s = c === 'g' ? -1 : 1, pr = C.prise('D', c);
      bras[c] = { prise: { local: pr.local, axeLocal: pr.axeLocal, monde: [b[0], b[1], s * MI_PRISE], axe: [0, 0, s], pole: [pc[0], pc[1], s * pc[2]],
        poignet: C.poignet(c, C.LO(POIGNET[0], POIGNET[1], p)) } };
      jambes[c] = { ik: { cheville: [CHEVILLE[0], CHEVILLE[1], s * CHEVILLE[2]], pied: C.pied(c, PIED), pole: [POLE_GENOU[0], POLE_GENOU[1], s * POLE_GENOU[2]] } };
    });
    return { racine: { q: C.tronc({ inclinaison: -78.84 }), t: [84.43, 35.99, 0] }, rachis: C.rachis({ flexion: -12 }), bras, jambes };
  },
  pistes(p) { return { barre: barre(p) }; },
  materiel: [{ type: 'sol' }, { type: 'banc', forme: 'plat', haut: 43, x0: -82.4, x1: 22 }, { type: 'barre', longueur: 212, milieu: 40, disques: { rayon: 22.5, z: 82 }, suit: { piste: 'barre' } }],
  barres: [{ partie: 'barre', mains: ['main_d', 'main_g'] }],
  camera: { cible: [-20.37, 44, 0], dist: 580 }
});

'use strict';
// recettes/squat_barre.js — squat barre basse (barre sur les deltoïdes arrière, sous l'épine de l'omoplate).
// Technique : la barre descend à la VERTICALE du milieu du pied (x = 6,06 cm) ; le buste se penche dès le début (16° debout,
// 50° en bas) ; pieds fixes, pointes à 20° vers le dehors, genoux poussés vers le dehors dans l'axe des pieds ; les mains
// tiennent la barre, coudes en arrière, le haut du corps solidaire du tronc. Chaque image est reposée : le tronc est placé
// par la barre (ancre), les jambes par IK des hanches aux chevilles fixes, les mains par IK sur la barre.
// Les valeurs reprennent celles de l'animation de l'app (relevées par l'import, 01/12/2026).
const C = require('../communs.js');
const M = require('../maths.js');
const { textes } = require('./textes.js');

const BARRE_X = 6.06, BARRE_Y = [137.05, 84.85];
const BARRE_DANS_LE_TRONC = [-17.06, 136.76, 0];       // le point de la barre, au repos du tronc
const INCLINAISON = [15.95, 49.65], TETE = [-8.42, -17.94];
const CHEVILLE = [-0.02, 7.06, 21.97], PIED = { rotation: 20.38 };
const POLE_GENOU = [[0.737, 0.042, 0.674], [0.707, 0.621, 0.337]];
const POLE_COUDE_TRONC = [-0.448, -0.621, -0.643];      // les coudes en arrière et en bas, dans le repère du tronc
const MI_PRISE = 36.53;                                 // demi-écart des mains sur la barre (cm)

const t = C.etapesClassiques({ pauseDepart: 0.4, aller: 1.1, pauseFin: 0.4, retour: 0.65 });

function barre(p) { return [BARRE_X, C.L(BARRE_Y[0], BARRE_Y[1], p), 0]; }

module.exports = Object.assign(textes('squat_barre'), {
  main: 'B',
  dur: 2.55, N: 48, instants: t.instants, etapes: t.etapes, annonces: [],
  cibles(p) {
    const q = C.tronc({ inclinaison: C.L(INCLINAISON[0], INCLINAISON[1], p) }), b = barre(p), bras = {}, jambes = {};
    ['d', 'g'].forEach((c) => {
      const s = c === 'g' ? -1 : 1, pr = C.prise('B', c), pc = M.qRot(q, POLE_COUDE_TRONC);
      bras[c] = { prise: { local: pr.local, axeLocal: pr.axeLocal, monde: [b[0], b[1], s * MI_PRISE], axe: [0, 0, s], pole: [pc[0], pc[1], s * pc[2]], poignet: C.poignet(c, { extension: 0.66, inclinaison: -7.72 }) } };
      const pg = M.lerp(POLE_GENOU[0], POLE_GENOU[1], p);
      jambes[c] = { ik: { cheville: [CHEVILLE[0], CHEVILLE[1], s * CHEVILLE[2]], pied: C.pied(c, PIED), pole: [pg[0], pg[1], s * pg[2]] } };
    });
    return { racine: { q, ancre: { local: BARRE_DANS_LE_TRONC, monde: b } }, tete: C.tete({ flexion: C.L(TETE[0], TETE[1], p) }),
      omoplates: { d: C.omoplate('d', { retraction: -15 }), g: C.omoplate('g', { retraction: -15 }) }, bras, jambes };
  },
  pistes(p) { const b = barre(p); return { barre: [b[0], b[1]] }; },
  materiel: [{ type: 'sol' }, { type: 'repere', x: BARRE_X }, { type: 'barre', longueur: 212, milieu: 36, disques: { rayon: 22.5, z: 82 }, suit: { piste: 'barre' } }],
  barres: [{ partie: 'barre', mains: ['main_d', 'main_g'] }],
  camera: { cible: [-2, 86, 0], dist: 597 }
});

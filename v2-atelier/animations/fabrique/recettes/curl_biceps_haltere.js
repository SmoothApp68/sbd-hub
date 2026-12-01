'use strict';
// recettes/curl_biceps_haltere.js — curl biceps aux haltères, debout, les deux bras ensemble.
// Technique : coudes le long du corps et immobiles, montée par la seule flexion du coude, de la prise neutre (marteau) en bas à la
// supination en haut ; genoux à peine déverrouillés. Les angles sont ANATOMIQUES (communs.js) ; ils reprennent ceux de
// l'animation de l'app (relevés par l'import, 01/12/2026) : coude de −8° (repos du corps) à 111°, avant-bras de −112° à +8°.
// La supination vient TÔT (1 − (1 − p)², les trois quarts faits à mi-course), comme dans l'animation de l'app.
const C = require('../communs.js');
const { textes } = require('./textes.js');

const DEPART = { bras: { flexion: 3.06, abduction: 2.07, rotation: 12.51 }, coude: -8.1, avantBras: -111.95, poignet: { extension: 0.37, inclinaison: -3.87 } };
const FIN = { bras: { flexion: -0.45, abduction: 2.62, rotation: 3.02 }, coude: 110.96, avantBras: 8.13, poignet: { extension: 0.09, inclinaison: -0.97 } };
const JAMBE = { cuisse: { flexion: 4.71, abduction: 0.53 }, genou: 9.84, cheville: { dorsale: 5.11, inversion: 0.57 } };

const t = C.etapesClassiques({ pauseDepart: 0.4, aller: 1.0, pauseFin: 0.4, retour: 1.3 });

module.exports = Object.assign(textes('curl_biceps_haltere'), {
  main: 'D',
  dur: 3.0999999999999996, N: 62, instants: t.instants, etapes: t.etapes,
  annonces: [{ de: 1.4, a: 1.8, texte: 'Serre', instant: 'fin' }],
  cibles(p) {
    const bras = {}, jambes = {};
    ['d', 'g'].forEach((c) => {
      bras[c] = { angles: { bras: C.bras(c, C.LO(DEPART.bras, FIN.bras, p)), coude: C.L(DEPART.coude, FIN.coude, p), avantBras: C.L(DEPART.avantBras, FIN.avantBras, 1 - (1 - p) * (1 - p)),
        poignet: C.poignet(c, C.LO(DEPART.poignet, FIN.poignet, p)) } };
      jambes[c] = { angles: { cuisse: C.cuisse(c, JAMBE.cuisse), genou: JAMBE.genou, cheville: C.pied(c, JAMBE.cheville) } };
    });
    return { racine: { q: [0, 0, 0, 1], t: [0, -0.17, 0] }, bras, jambes };
  },
  // la prise d'un haltère dans la main « D », au repos (point et orientation de la poignée dans le repère de la main)
  materiel: [{ type: 'sol' },
    { type: 'haltere', id: 'haltere_d', poignee: 14, rayon: 7, epaisseur: 5, suit: { os: 'main_d' }, position: [5.7, 77.41, 27.36], quaternion: [-0.03092, -0.05447, 0.11568, 0.99131] },
    { type: 'haltere', id: 'haltere_g', poignee: 14, rayon: 7, epaisseur: 5, suit: { os: 'main_g' }, position: [5.7, 77.41, -27.36], quaternion: [-0.11568, 0.99131, 0.03092, -0.05447] }],
  prises: [{ os: 'main_d', partie: 'haltere_d' }, { os: 'main_g', partie: 'haltere_g' }]
});
